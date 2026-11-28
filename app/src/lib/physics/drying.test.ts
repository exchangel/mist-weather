import { expect, it } from 'vitest';
import { dryingTier, type DryingHour } from './drying';

const hours = (h: Partial<DryingHour>, n = 9): DryingHour[] =>
	Array.from({ length: n }, () => ({
		et0: 0,
		vpd: 0,
		precipitation: 0,
		precipitationProbability: 0,
		...h
	}));

it('rates a warm breezy summer day as very good', () => {
	expect(dryingTier(hours({ et0: 0.4, vpd: 1.8 }))).toBe('veryGood');
});

it('rates a grey winter day as poor', () => {
	expect(dryingTier(hours({ et0: 0.02, vpd: 0.1 }))).toBe('poor');
});

it('rates a mild spring day in between', () => {
	expect(dryingTier(hours({ et0: 0.15, vpd: 0.6 }))).toBe('good');
	expect(dryingTier(hours({ et0: 0.1, vpd: 0.3 }))).toBe('fair');
});

it('lets rain risk override drying power', () => {
	expect(dryingTier(hours({ et0: 0.4, vpd: 1.8, precipitationProbability: 60 }))).toBe('poor');
	expect(dryingTier(hours({ et0: 0.4, vpd: 1.8, precipitationProbability: 35 }))).toBe('good');
});

it('returns null without data', () => {
	expect(dryingTier(hours({ et0: NaN }))).toBeNull();
});
