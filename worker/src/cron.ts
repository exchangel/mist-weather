import {
	occurrencesBetween,
	zonedTime,
	type Activity,
	type Occurrence
} from '../../app/src/lib/activities';
import { fetchBrightSkyAlerts } from '../../app/src/lib/api/alerts/brightSky';
import { severityRank, type OfficialAlert } from '../../app/src/lib/api/alerts/types';
import { fetchForecast, type Forecast } from '../../app/src/lib/api/forecast';
import { summarizeWindow } from '../../app/src/lib/insights/windowSummary';
import type { PushPayload } from '../../app/src/lib/push/payload';
import { localTime } from '../../app/src/lib/time';
import type { Env } from './env';
import { activityMessage, alertValidity, timeRange } from './messages';
import { sendPush } from './push';
import {
	allSubscribers,
	claim,
	pruneSent,
	release,
	removeSubscriber,
	type Subscriber
} from './store';

// Cron runs every 10 minutes; looking back twice that tolerates one delayed or skipped run.
const LOOKBACK_S = 20 * 60;
const DAY = 86400;
const KEEP_SENT_S = 8 * DAY;
const ACTIVITY_TTL_S = 2 * 3600;
const ALERT_TTL_S = 12 * 3600;

function minutesOf(hhmm: string): number {
	const [h, m] = hhmm.split(':').map(Number);
	return h * 60 + m;
}

/** When the notification for an occurrence should go out. */
export function sendTime(o: Occurrence, timeZone: string): number | null {
	const a = o.activity;
	if (a.notify === 'before') return o.start - a.minutesBefore * 60;
	if (a.notify === 'evening') {
		const eve = localTime(o.start - DAY, timeZone);
		return zonedTime(eve.year, eve.month, eve.day, minutesOf(a.eveningTime), timeZone);
	}
	return null;
}

/** Occurrences whose notification time fell inside the lookback window. */
export function dueOccurrences(
	activities: Activity[],
	now: number,
	timeZone: string
): Occurrence[] {
	return activities.flatMap((a) =>
		occurrencesBetween(a, now, now + 2 * DAY, timeZone).filter((o) => {
			const at = sendTime(o, timeZone);
			return at !== null && at > now - LOOKBACK_S && at <= now;
		})
	);
}

class Cache<T> {
	private entries = new Map<string, Promise<T>>();
	get(key: string, load: () => Promise<T>): Promise<T> {
		let hit = this.entries.get(key);
		if (!hit) {
			hit = load();
			this.entries.set(key, hit);
		}
		return hit;
	}
}

interface Run {
	env: Env;
	now: number;
	forecasts: Cache<Forecast>;
	alerts: Cache<OfficialAlert[]>;
}

/** Sends once per key; a push-service error releases the key so the next run retries. */
async function deliver(
	run: Run,
	sub: Subscriber,
	key: string,
	payload: PushPayload,
	ttl: number
): Promise<'sent' | 'gone' | 'skipped'> {
	const db = run.env.DB;
	if (!(await claim(db, sub.endpoint, key, run.now))) return 'skipped';
	const res = await sendPush(
		sub,
		payload,
		{
			publicKey: run.env.VAPID_PUBLIC_KEY,
			privateKey: run.env.VAPID_PRIVATE_KEY,
			subject: run.env.VAPID_SUBJECT
		},
		ttl
	);
	if (res.status === 404 || res.status === 410) return 'gone';
	if (!res.ok) {
		await release(db, sub.endpoint, key);
		return 'skipped';
	}
	return 'sent';
}

async function notifyActivities(run: Run, sub: Subscriber): Promise<boolean> {
	for (const o of dueOccurrences(sub.activities, run.now, sub.timezone)) {
		const f = await run.forecasts.get(`${sub.latitude},${sub.longitude}`, () =>
			fetchForecast(sub.latitude, sub.longitude)
		);
		const hours = Math.max(1, Math.ceil((o.end - o.start) / 3600));
		const summary = summarizeWindow(f, null, undefined, o.start, hours);
		if (!summary) continue;
		const result = await deliver(
			run,
			sub,
			`slot:${o.activity.id}:${o.start}`,
			{
				title: `${o.activity.label}, ${timeRange(sub.language, sub.timezone, o.start, o.end)}`,
				body: activityMessage(sub.language, summary),
				tag: `slot:${o.activity.id}`,
				path: '/#timeline'
			},
			ACTIVITY_TTL_S
		);
		if (result === 'gone') return false;
	}
	return true;
}

async function notifyAlerts(run: Run, sub: Subscriber): Promise<boolean> {
	if (sub.countryCode !== 'DE') return true;
	const language = sub.language === 'de' ? 'de' : 'en';
	const alerts = await run.alerts.get(`${sub.latitude},${sub.longitude},${language}`, () =>
		fetchBrightSkyAlerts(sub.latitude, sub.longitude, language)
	);
	for (const a of alerts) {
		if (a.expires <= run.now || severityRank(a.severity) < severityRank(sub.alertMin)) continue;
		const result = await deliver(
			run,
			sub,
			`alert:${a.id}`,
			{
				title: a.headline,
				body: `${alertValidity(sub.language, sub.timezone, a.onset, a.expires)}. ${a.source}`,
				tag: `alert:${a.id}`,
				path: '/#alerts'
			},
			ALERT_TTL_S
		);
		if (result === 'gone') return false;
	}
	return true;
}

export async function runCron(env: Env, now = Math.floor(Date.now() / 1000)): Promise<void> {
	const run: Run = { env, now, forecasts: new Cache(), alerts: new Cache() };
	const subscribers = await allSubscribers(env.DB);
	await Promise.all(
		subscribers.map(async (sub) => {
			try {
				const alive = (await notifyActivities(run, sub)) && (await notifyAlerts(run, sub));
				// The push service no longer knows this endpoint: forget the subscriber entirely.
				if (!alive) await removeSubscriber(env.DB, sub.endpoint);
			} catch (error) {
				console.error('notification run failed', error instanceof Error ? error.message : error);
			}
		})
	);
	await pruneSent(env.DB, now - KEEP_SENT_S);
}
