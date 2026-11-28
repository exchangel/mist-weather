import { describe, expect, it } from 'vitest';
import {
	buildTable,
	calendarDay,
	combinedTier,
	CUTPOINTS,
	DAYS,
	HOURS,
	quantile,
	tierOf
} from './percentiles';

describe('percentiles', () => {
	it('interpolates quantiles linearly', () => {
		const xs = [0, 10, 20, 30, 40];
		expect(quantile(xs, 0)).toBe(0);
		expect(quantile(xs, 0.5)).toBe(20);
		expect(quantile(xs, 0.1)).toBe(4);
		expect(quantile(xs, 1)).toBe(40);
	});

	it('uses a leap-year calendar', () => {
		expect(calendarDay(1, 1)).toBe(0);
		expect(calendarDay(2, 29)).toBe(59);
		expect(calendarDay(3, 1)).toBe(60);
		expect(calendarDay(12, 31)).toBe(365);
	});

	it('builds a table from neighbouring days and classifies values', () => {
		const buckets: number[][] = Array.from({ length: DAYS * HOURS }, () => []);
		// Values 0..99 at noon on day 100 only; neighbours within ±7 days see them too.
		for (let v = 0; v < 100; v++) buckets[100 * HOURS + 12].push(v);
		const table = buildTable(buckets);

		const base = (105 * HOURS + 12) * CUTPOINTS.length;
		expect(table[base]).toBeCloseTo(9.9, 5);
		expect(table[base + 3]).toBeCloseTo(89.1, 5);

		expect(tierOf(table, 105, 12, 5)).toBe('muchBelow');
		expect(tierOf(table, 105, 12, 20)).toBe('below');
		expect(tierOf(table, 105, 12, 50)).toBe('normal');
		expect(tierOf(table, 105, 12, 80)).toBe('above');
		expect(tierOf(table, 105, 12, 95)).toBe('muchAbove');
		expect(tierOf(table, 120, 12, 50)).toBeNull();
	});

	it('wraps the window around the new year', () => {
		const buckets: number[][] = Array.from({ length: DAYS * HOURS }, () => []);
		buckets[365 * HOURS].push(1, 2, 3);
		const table = buildTable(buckets);
		expect(Number.isNaN(table[3 * HOURS * CUTPOINTS.length])).toBe(false);
	});

	it('combines tiers by their average', () => {
		expect(combinedTier(['normal', 'above', 'muchAbove'])).toBe('above');
		expect(combinedTier([])).toBeNull();
	});
});
