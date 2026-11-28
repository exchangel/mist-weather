import { expect, it } from 'vitest';
import { parseSubscriber } from './index';

const valid = {
	subscription: {
		endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
		keys: { p256dh: 'BCVx', auth: 'BTBZ' }
	},
	latitude: 52.5234,
	longitude: 13.4114,
	countryCode: 'DE',
	timezone: 'Europe/Berlin',
	language: 'de',
	activities: [
		{
			id: 'a',
			label: 'Run',
			days: [0, 2],
			start: '07:00',
			end: '08:00',
			notify: 'before',
			minutesBefore: 60,
			eveningTime: '20:00'
		}
	],
	alertMinSeverity: 'moderate'
};

it('accepts a valid subscription and coarsens the position', () => {
	const s = parseSubscriber(valid);
	expect(s.latitude).toBe(52.5);
	expect(s.longitude).toBe(13.4);
	expect(s.activities[0].days).toEqual([0, 2]);
});

it('rejects malformed input', () => {
	expect(() => parseSubscriber({ ...valid, timezone: 'Mars/Base' })).toThrow('timezone');
	expect(() => parseSubscriber({ ...valid, language: 'fr' })).toThrow('language');
	expect(() =>
		parseSubscriber({ ...valid, subscription: { ...valid.subscription, endpoint: 'http://x' } })
	).toThrow('endpoint');
	expect(() =>
		parseSubscriber({ ...valid, activities: [{ ...valid.activities[0], start: '25:00' }] })
	).toThrow('activity start');
});
