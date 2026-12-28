import { NOTIFY_LEAD_MINUTES, type Activity } from '../../app/src/lib/activities';
import { SEVERITIES, type Severity } from '../../app/src/lib/api/alerts/types';
import { handleApi, isApiPath } from './api';
import { runCron } from './cron';
import type { Env } from './env';
import { removeSubscriber, saveSubscriber, type Subscriber } from './store';

const MAX_BODY_BYTES = 16 * 1024;
const MAX_ACTIVITIES = 20;
const COORD_STEP = 0.05;
const LANGUAGES = ['en', 'de', 'tr'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

class BadRequest extends Error {}

function check(condition: unknown, message: string): asserts condition {
	if (!condition) throw new BadRequest(message);
}

function isTimeZone(value: unknown): value is string {
	if (typeof value !== 'string') return false;
	try {
		new Intl.DateTimeFormat('en', { timeZone: value });
		return true;
	} catch {
		return false;
	}
}

function parseActivity(raw: unknown): Activity {
	const a = raw as Partial<Activity>;
	check(typeof a.id === 'string' && a.id.length <= 64, 'activity id');
	check(typeof a.label === 'string' && a.label.length <= 40, 'activity label');
	check(
		Array.isArray(a.days) && a.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
		'activity days'
	);
	check(typeof a.start === 'string' && TIME.test(a.start), 'activity start');
	check(typeof a.end === 'string' && TIME.test(a.end), 'activity end');
	check(a.notify === 'off' || a.notify === 'before' || a.notify === 'evening', 'activity notify');
	check(
		(NOTIFY_LEAD_MINUTES as readonly number[]).includes(a.minutesBefore as number),
		'activity lead'
	);
	check(typeof a.eveningTime === 'string' && TIME.test(a.eveningTime), 'activity evening');
	return {
		id: a.id,
		label: a.label,
		days: a.days,
		start: a.start,
		end: a.end,
		notify: a.notify,
		minutesBefore: a.minutesBefore!,
		eveningTime: a.eveningTime
	};
}

function round(v: number): number {
	return Number((Math.round(v / COORD_STEP) * COORD_STEP).toFixed(2));
}

export function parseSubscriber(body: unknown): Subscriber {
	const b = body as Record<string, unknown>;
	const sub = b.subscription as
		{ endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | undefined;
	check(typeof sub?.endpoint === 'string' && sub.endpoint.startsWith('https://'), 'endpoint');
	check(typeof sub.keys?.p256dh === 'string' && typeof sub.keys.auth === 'string', 'keys');
	check(typeof b.latitude === 'number' && Math.abs(b.latitude) <= 90, 'latitude');
	check(typeof b.longitude === 'number' && Math.abs(b.longitude) <= 180, 'longitude');
	check(
		b.countryCode === null || (typeof b.countryCode === 'string' && b.countryCode.length === 2),
		'country'
	);
	check(isTimeZone(b.timezone), 'timezone');
	check(typeof b.language === 'string' && LANGUAGES.includes(b.language), 'language');
	check(Array.isArray(b.activities) && b.activities.length <= MAX_ACTIVITIES, 'activities');
	check((SEVERITIES as readonly unknown[]).includes(b.alertMinSeverity), 'severity');
	return {
		endpoint: sub.endpoint,
		p256dh: sub.keys.p256dh,
		auth: sub.keys.auth,
		// the client already rounds; rounding again means precise positions never get stored.
		latitude: round(b.latitude),
		longitude: round(b.longitude),
		countryCode: b.countryCode,
		timezone: b.timezone,
		language: b.language,
		activities: b.activities.map(parseActivity),
		alertMin: b.alertMinSeverity as Severity
	};
}

function cors(env: Env): Record<string, string> {
	return {
		'Access-Control-Allow-Origin': env.APP_ORIGIN,
		'Access-Control-Allow-Methods': 'PUT, DELETE, OPTIONS',
		'Access-Control-Allow-Headers': 'content-type',
		'Access-Control-Max-Age': '86400',
		Vary: 'Origin'
	};
}

async function readJson(request: Request): Promise<unknown> {
	const text = await request.text();
	check(text.length <= MAX_BODY_BYTES, 'body too large');
	try {
		return JSON.parse(text);
	} catch {
		throw new BadRequest('invalid json');
	}
}

async function handle(request: Request, env: Env): Promise<Response> {
	const { pathname } = new URL(request.url);
	if (pathname !== '/subscription') return new Response(null, { status: 404 });
	if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
	if (request.headers.get('Origin') !== env.APP_ORIGIN) return new Response(null, { status: 403 });

	if (request.method === 'PUT') {
		await saveSubscriber(
			env.DB,
			parseSubscriber(await readJson(request)),
			Math.floor(Date.now() / 1000)
		);
		return new Response(null, { status: 204 });
	}
	if (request.method === 'DELETE') {
		const { endpoint } = (await readJson(request)) as { endpoint?: unknown };
		check(typeof endpoint === 'string', 'endpoint');
		await removeSubscriber(env.DB, endpoint);
		return new Response(null, { status: 204 });
	}
	return new Response(null, { status: 405 });
}

export default {
	async fetch(request, env): Promise<Response> {
		if (isApiPath(new URL(request.url).pathname)) return handleApi(request, env);
		let response: Response;
		try {
			response = await handle(request, env);
		} catch (error) {
			response =
				error instanceof BadRequest
					? new Response(error.message, { status: 400 })
					: new Response(null, { status: 500 });
		}
		for (const [k, v] of Object.entries(cors(env))) response.headers.set(k, v);
		return response;
	},

	async scheduled(_controller, env, ctx): Promise<void> {
		ctx.waitUntil(runCron(env));
	}
} satisfies ExportedHandler<Env>;
