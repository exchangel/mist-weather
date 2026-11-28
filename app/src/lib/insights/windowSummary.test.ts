import { expect, it } from 'vitest';
import { forecastFixture, T0 } from './fixtures';
import { summarizeWindow } from './windowSummary';

it('summarises a window and the same window yesterday', () => {
	const f = forecastFixture({
		apparent: (i) => (i >= 24 ? i - 30 : 10),
		precipitation: (i) => (i === 31 ? 1.5 : 0),
		sunshine: (i) => (i === 32 ? 1800 : 0)
	});
	const s = summarizeWindow(f, null, undefined, T0 + 30 * 3600, 3)!;
	expect(s.apparentMin).toBe(0);
	expect(s.apparentMax).toBe(2);
	expect(s.precipitation).toBe(1.5);
	expect(s.sunshineMinutes).toBe(30);
	expect(s.yesterday!.apparentMax).toBe(10);
	expect(s.climate).toBeNull();
	expect(Number.isNaN(s.aqiMax)).toBe(true);
});

it('reports ice risk inside the window', () => {
	const f = forecastFixture({
		surfaceTemperature: () => -1,
		precipitation: (i) => (i === 40 ? 0.3 : 0)
	});
	expect(summarizeWindow(f, null, undefined, T0 + 41 * 3600, 2)!.iceRisks).toContain('blackIce');
});

it('returns null outside the forecast', () => {
	expect(summarizeWindow(forecastFixture(), null, undefined, T0 - 7200, 2)).toBeNull();
});
