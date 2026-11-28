import { DRYING } from '../insights/thresholds';

export type DryingTier = 'poor' | 'fair' | 'good' | 'veryGood';
const TIERS: DryingTier[] = ['poor', 'fair', 'good', 'veryGood'];

export interface DryingHour {
	et0: number;
	vpd: number;
	precipitation: number;
	precipitationProbability: number;
}

/**
 * Outdoor drying over a span of hours. ET0 (Penman-Monteith) already folds in sun and wind;
 * VPD adds how thirsty the air itself is. Rain risk then caps the result.
 */
export function dryingTier(hours: DryingHour[]): DryingTier | null {
	const valid = hours.filter((h) => !Number.isNaN(h.et0) && !Number.isNaN(h.vpd));
	if (valid.length === 0) return null;

	const rain = valid.reduce((s, h) => s + (h.precipitation || 0), 0);
	const rainChance = Math.max(...valid.map((h) => h.precipitationProbability || 0));
	if (rain > DRYING.rainPoorMm || rainChance >= DRYING.rainProbabilityPoor) return 'poor';

	const mean = (f: (h: DryingHour) => number) => valid.reduce((s, h) => s + f(h), 0) / valid.length;
	const score =
		mean((h) => h.et0) / DRYING.referenceEt0MmPerHour + mean((h) => h.vpd) / DRYING.referenceVpdKpa;

	let tier = DRYING.tierScores.filter((t) => score >= t).length;
	if (rainChance >= DRYING.rainProbabilityPenalty) tier = Math.max(0, tier - 1);
	return TIERS[tier];
}
