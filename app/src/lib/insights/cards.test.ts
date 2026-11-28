import { expect, it } from 'vitest';
import { visibleCards, type CardSignals } from './cards';

const calm: CardSignals = {
	alerts: 0,
	uvMax: 1,
	aqiMax: 18,
	pollenHigh: false,
	gustMax: 20,
	iceRisk: false,
	snowDepth: 0,
	hasAirQuality: true
};

it('keeps calm days short', () => {
	expect(visibleCards(calm, false)).toEqual(['timeline', 'laundry']);
});

it('puts alerts and health cards first when they matter', () => {
	expect(visibleCards({ ...calm, alerts: 1, uvMax: 6, iceRisk: true }, false)).toEqual([
		'alerts',
		'uv',
		'timeline',
		'windIce',
		'laundry'
	]);
});

it('shows every card with data when asked', () => {
	expect(visibleCards(calm, true)).toEqual([
		'uv',
		'airQuality',
		'pollen',
		'timeline',
		'windIce',
		'laundry'
	]);
	expect(visibleCards({ ...calm, hasAirQuality: false }, true)).not.toContain('pollen');
});
