import { vapourPressure } from './humidity';

// Steadman's apparent temperature without radiation, as used by the Australian Bureau of
// Meteorology and by Open-Meteo: AT = T + 0.33·e − 0.70·v − 4.00 (e in hPa, v in m/s at 10 m).
const HUMIDITY_FACTOR = 0.33;
const WIND_FACTOR = 0.7;
const OFFSET = 4.0;

export type FeelsPart = { kind: 'wind' | 'humidity'; degrees: number };

/** The two ingredients of the gap between air and felt temperature, in °C. */
export function feelsParts(t: number, relativeHumidity: number, windKmh: number) {
	return {
		wind: -WIND_FACTOR * (windKmh / 3.6),
		// Negative in dry air (evaporation cools the skin), positive once the air turns humid.
		humidity: HUMIDITY_FACTOR * vapourPressure(t, relativeHumidity) - OFFSET
	};
}

/**
 * Whole-degree parts that add up exactly to the difference shown on screen
 * (rounded felt minus rounded air), so the explanation never contradicts the numbers.
 */
export function explainFeels(
	t: number,
	apparent: number,
	relativeHumidity: number,
	windKmh: number
): FeelsPart[] {
	const target = Math.round(apparent) - Math.round(t);
	const raw = feelsParts(t, relativeHumidity, windKmh);
	const parts: FeelsPart[] = [
		{ kind: 'wind', degrees: raw.wind },
		{ kind: 'humidity', degrees: raw.humidity }
	];
	const largest = Math.abs(raw.wind) >= Math.abs(raw.humidity) ? 0 : 1;

	// The provider's value differs slightly from the textbook formula; the larger part absorbs it.
	parts[largest].degrees += apparent - t - (raw.wind + raw.humidity);
	for (const p of parts) p.degrees = Math.round(p.degrees);
	parts[largest].degrees += target - (parts[0].degrees + parts[1].degrees);

	return parts.filter((p) => p.degrees !== 0);
}
