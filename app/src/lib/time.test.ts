import { expect, it } from 'vitest';
import { calendarSlot, localTime, utcOffset } from './time';

it('reads wall-clock time in a zone', () => {
	// 2024-07-01T10:00Z is noon in Berlin (CEST) and 13:00 in Istanbul.
	const t = Date.UTC(2024, 6, 1, 10) / 1000;
	expect(localTime(t, 'Europe/Berlin')).toMatchObject({ hour: 12, day: 1, month: 7, weekday: 0 });
	expect(localTime(t, 'Europe/Istanbul').hour).toBe(13);
});

it('tracks daylight saving offsets', () => {
	expect(utcOffset(Date.UTC(2024, 0, 15) / 1000, 'Europe/Berlin')).toBe(3600);
	expect(utcOffset(Date.UTC(2024, 6, 15) / 1000, 'Europe/Berlin')).toBe(7200);
});

it('maps to calendar slots', () => {
	expect(calendarSlot(Date.UTC(2023, 2, 1, 12) / 1000, 'UTC')).toEqual({ day: 60, hour: 12 });
});
