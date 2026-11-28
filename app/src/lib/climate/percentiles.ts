import type { NormalVariable } from '../api/archive';

export const CUTPOINTS = [0.1, 0.3, 0.7, 0.9] as const;
export const DAYS = 366;
export const HOURS = 24;
/** Reference set is the same hour within ±7 calendar days across all years. */
export const DAY_WINDOW = 7;

export type NormalTables = Record<NormalVariable, Float32Array>;

export type Tier = 'muchBelow' | 'below' | 'normal' | 'above' | 'muchAbove';
const TIERS: Tier[] = ['muchBelow', 'below', 'normal', 'above', 'muchAbove'];

const MONTH_START = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];

/** Day index on a leap-year calendar, so Feb 29 has its own slot and Mar 1 is always 60. */
export function calendarDay(month: number, day: number): number {
	return MONTH_START[month - 1] + day - 1;
}

export function quantile(sorted: ArrayLike<number>, p: number): number {
	const pos = (sorted.length - 1) * p;
	const lo = Math.floor(pos);
	const hi = Math.ceil(pos);
	return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/**
 * Builds a cutpoint table from values already bucketed by calendar day and local hour.
 * Layout: [(day * HOURS + hour) * CUTPOINTS.length + k].
 */
export function buildTable(buckets: number[][]): Float32Array {
	const table = new Float32Array(DAYS * HOURS * CUTPOINTS.length).fill(NaN);
	for (let day = 0; day < DAYS; day++) {
		for (let hour = 0; hour < HOURS; hour++) {
			const pool: number[] = [];
			for (let d = -DAY_WINDOW; d <= DAY_WINDOW; d++) {
				const bucket = buckets[((day + d + DAYS) % DAYS) * HOURS + hour];
				if (bucket) pool.push(...bucket);
			}
			if (pool.length === 0) continue;
			pool.sort((a, b) => a - b);
			const base = (day * HOURS + hour) * CUTPOINTS.length;
			CUTPOINTS.forEach((p, k) => (table[base + k] = quantile(pool, p)));
		}
	}
	return table;
}

export function tierOf(table: Float32Array, day: number, hour: number, value: number): Tier | null {
	const base = (day * HOURS + hour) * CUTPOINTS.length;
	if (Number.isNaN(table[base]) || Number.isNaN(value)) return null;
	let i = 0;
	while (i < CUTPOINTS.length && value >= table[base + i]) i++;
	return TIERS[i];
}

/** Collapses several hourly tiers into one by averaging their ordinal position. */
export function combinedTier(tiers: Tier[]): Tier | null {
	if (tiers.length === 0) return null;
	const mean = tiers.reduce((s, t) => s + TIERS.indexOf(t), 0) / tiers.length;
	return TIERS[Math.round(mean)];
}
