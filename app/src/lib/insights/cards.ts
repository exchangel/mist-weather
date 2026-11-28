import { AQI_SHOW_ABOVE, UV_PROTECTION_FROM, WIND } from './thresholds';

export type CardId = 'alerts' | 'uv' | 'airQuality' | 'pollen' | 'timeline' | 'windIce' | 'laundry';

export interface CardSignals {
	alerts: number;
	uvMax: number;
	aqiMax: number;
	pollenHigh: boolean;
	gustMax: number;
	iceRisk: boolean;
	snowDepth: number;
	/** Whether air-quality data exists for this place at all. */
	hasAirQuality: boolean;
}

// Display order is importance order.
const RULES: [CardId, (s: CardSignals) => boolean][] = [
	['alerts', (s) => s.alerts > 0],
	['uv', (s) => s.uvMax >= UV_PROTECTION_FROM],
	['airQuality', (s) => s.aqiMax > AQI_SHOW_ABOVE],
	['pollen', (s) => s.pollenHigh],
	['timeline', () => true],
	['windIce', (s) => s.gustMax >= WIND.showGustsFromKmh || s.iceRisk || s.snowDepth > 0],
	['laundry', () => true]
];

/** Cards for the details page; quiet days produce a short page unless the user wants everything. */
export function visibleCards(s: CardSignals, showAll: boolean): CardId[] {
	return RULES.filter(([id, show]) => {
		if (!showAll) return show(s);
		if (id === 'alerts') return s.alerts > 0;
		if (id === 'airQuality' || id === 'pollen') return s.hasAirQuality;
		return true;
	}).map(([id]) => id);
}
