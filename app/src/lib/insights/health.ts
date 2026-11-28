import { POLLEN_TYPES, type AirQuality, type PollenType } from '../api/airQuality';
import { AQI_STEPS, POLLEN_LEVELS, UV_PROTECTION_FROM, UV_STEPS } from './thresholds';

export type UvCategory = 'low' | 'moderate' | 'high' | 'veryHigh' | 'extreme';
const UV_CATEGORIES: UvCategory[] = ['low', 'moderate', 'high', 'veryHigh', 'extreme'];

export function uvCategory(uv: number): UvCategory {
	return UV_CATEGORIES[UV_STEPS.filter((s) => uv >= s).length];
}

/** First and last hour (unix) with UV at or above the protection threshold, or null. */
export function uvProtectionWindow(
	times: number[],
	uv: number[]
): { from: number; to: number } | null {
	const hours = times.filter((_, i) => uv[i] >= UV_PROTECTION_FROM);
	return hours.length ? { from: hours[0], to: hours[hours.length - 1] + 3600 } : null;
}

export type AqiCategory = 'good' | 'fair' | 'moderate' | 'poor' | 'veryPoor' | 'extremelyPoor';
const AQI_CATEGORIES: AqiCategory[] = [
	'good',
	'fair',
	'moderate',
	'poor',
	'veryPoor',
	'extremelyPoor'
];

export function aqiCategory(aqi: number): AqiCategory {
	return AQI_CATEGORIES[AQI_STEPS.filter((s) => aqi > s).length];
}

export type PollenLevel = 'none' | 'low' | 'moderate' | 'high';

export function pollenLevel(type: PollenType, grains: number): PollenLevel {
	const l = POLLEN_LEVELS[type];
	if (!(grains > 0)) return 'none';
	if (grains >= l.high) return 'high';
	if (grains >= l.moderate) return 'moderate';
	return 'low';
}

export interface PollenPeak {
	type: PollenType;
	peak: number;
	level: PollenLevel;
}

/** Peak per pollen type over an index range, strongest relative to its scale first. */
export function pollenPeaks(aq: AirQuality, from: number, to: number): PollenPeak[] {
	return POLLEN_TYPES.map((type) => {
		const values = aq[type].slice(from, to).filter(Number.isFinite);
		const peak = values.length ? Math.max(...values) : NaN;
		return { type, peak, level: pollenLevel(type, peak) };
	})
		.filter((p) => p.level !== 'none')
		.sort((a, b) => b.peak / POLLEN_LEVELS[b.type].high - a.peak / POLLEN_LEVELS[a.type].high);
}
