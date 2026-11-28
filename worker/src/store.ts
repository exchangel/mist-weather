import type { Activity } from '../../app/src/lib/activities';
import type { Severity } from '../../app/src/lib/api/alerts/types';

export interface Subscriber {
	endpoint: string;
	p256dh: string;
	auth: string;
	latitude: number;
	longitude: number;
	countryCode: string | null;
	timezone: string;
	language: string;
	activities: Activity[];
	alertMin: Severity;
}

interface Row {
	endpoint: string;
	p256dh: string;
	auth: string;
	latitude: number;
	longitude: number;
	country_code: string | null;
	timezone: string;
	language: string;
	activities: string;
	alert_min: Severity;
}

export async function saveSubscriber(db: D1Database, s: Subscriber, now: number): Promise<void> {
	await db
		.prepare(
			`INSERT INTO subscriptions
				(endpoint, p256dh, auth, latitude, longitude, country_code, timezone, language, activities, alert_min, updated_at)
			VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
			ON CONFLICT (endpoint) DO UPDATE SET
				p256dh = ?2, auth = ?3, latitude = ?4, longitude = ?5, country_code = ?6,
				timezone = ?7, language = ?8, activities = ?9, alert_min = ?10, updated_at = ?11`
		)
		.bind(
			s.endpoint,
			s.p256dh,
			s.auth,
			s.latitude,
			s.longitude,
			s.countryCode,
			s.timezone,
			s.language,
			JSON.stringify(s.activities),
			s.alertMin,
			now
		)
		.run();
}

export async function removeSubscriber(db: D1Database, endpoint: string): Promise<void> {
	await db.batch([
		db.prepare('DELETE FROM subscriptions WHERE endpoint = ?1').bind(endpoint),
		db.prepare('DELETE FROM sent WHERE endpoint = ?1').bind(endpoint)
	]);
}

export async function allSubscribers(db: D1Database): Promise<Subscriber[]> {
	const { results } = await db.prepare('SELECT * FROM subscriptions').all<Row>();
	return results.map((r) => ({
		endpoint: r.endpoint,
		p256dh: r.p256dh,
		auth: r.auth,
		latitude: r.latitude,
		longitude: r.longitude,
		countryCode: r.country_code,
		timezone: r.timezone,
		language: r.language,
		activities: JSON.parse(r.activities) as Activity[],
		alertMin: r.alert_min
	}));
}

/** Reserves a notification key; false means it was already sent. */
export async function claim(
	db: D1Database,
	endpoint: string,
	key: string,
	now: number
): Promise<boolean> {
	const result = await db
		.prepare('INSERT OR IGNORE INTO sent (endpoint, key, sent_at) VALUES (?1, ?2, ?3)')
		.bind(endpoint, key, now)
		.run();
	return result.meta.changes === 1;
}

export async function release(db: D1Database, endpoint: string, key: string): Promise<void> {
	await db.prepare('DELETE FROM sent WHERE endpoint = ?1 AND key = ?2').bind(endpoint, key).run();
}

export async function pruneSent(db: D1Database, before: number): Promise<void> {
	await db.prepare('DELETE FROM sent WHERE sent_at < ?1').bind(before).run();
}
