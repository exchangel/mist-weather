import { expect, it } from 'vitest';
import { deltaToYesterday, notableChanges } from './compareYesterday';
import { forecastFixture, T0 } from './fixtures';

const now = T0 + 30 * 3600 + 900;

it('compares with the same hour yesterday', () => {
	const f = forecastFixture({ temperature: (i) => i / 2 });
	expect(deltaToYesterday(f, f.hourly.temperature, now)).toBe(12);
});

it('has nothing to compare on the first day', () => {
	const f = forecastFixture();
	expect(deltaToYesterday(f, f.hourly.temperature, T0 + 3600)).toBeNull();
});

it('picks the most noticeable changes first', () => {
	const f = forecastFixture({
		apparent: (i) => (i >= 24 ? -2 : 3),
		windGusts: (i) => (i >= 24 ? 40 : 20),
		dewPoint: (i) => (i >= 24 ? 1 : 0)
	});
	const changes = notableChanges(f, now);
	expect(changes.map((c) => c.kind)).toEqual(['apparent', 'gusts']);
	expect(changes[0].delta).toBe(-5);
});

it('stays quiet when today is like yesterday', () => {
	expect(notableChanges(forecastFixture(), now)).toEqual([]);
});
