import { expect, it } from 'vitest';
import { occurrencesBetween, upcoming, zonedTime, type Activity } from './activities';

const run: Activity = {
	id: 'a',
	label: 'Run',
	days: [0, 2, 4],
	start: '07:00',
	end: '08:00',
	notify: 'off',
	minutesBefore: 60,
	eveningTime: '20:00'
};

it('converts wall-clock time across daylight saving', () => {
	expect(zonedTime(2026, 1, 12, 7 * 60, 'Europe/Berlin')).toBe(Date.UTC(2026, 0, 12, 6) / 1000);
	expect(zonedTime(2026, 7, 13, 7 * 60, 'Europe/Berlin')).toBe(Date.UTC(2026, 6, 13, 5) / 1000);
	expect(zonedTime(2026, 7, 13, 7 * 60, 'Europe/Istanbul')).toBe(Date.UTC(2026, 6, 13, 4) / 1000);
});

it('lists weekly occurrences in the location time zone', () => {
	// Monday 2026-01-12 00:00 UTC, one week.
	const from = Date.UTC(2026, 0, 12) / 1000;
	const list = occurrencesBetween(run, from, from + 7 * 86400, 'Europe/Berlin');
	expect(list.map((o) => new Date(o.start * 1000).getUTCDate())).toEqual([12, 14, 16]);
	expect(list[0].end - list[0].start).toBe(3600);
});

it('handles slots that cross midnight', () => {
	const night = { ...run, days: [5], start: '23:00', end: '01:00' };
	const from = Date.UTC(2026, 0, 17, 23, 30) / 1000;
	const [o] = occurrencesBetween(night, from, from + 3600, 'UTC');
	expect(o.end - o.start).toBe(2 * 3600);
});

it('merges and sorts several activities', () => {
	const ride = { ...run, id: 'b', days: [1], start: '18:00', end: '19:00' };
	const from = Date.UTC(2026, 0, 12) / 1000;
	const list = upcoming([ride, run], from, 'UTC', 3);
	expect(list.map((o) => o.activity.id)).toEqual(['a', 'b', 'a']);
});
