import type { Forecast, HourlyField } from '../api/forecast';

export const T0 = Date.UTC(2026, 0, 14) / 1000;

/** A flat 3-day forecast starting at T0, with selected fields overridden per hour. */
export function forecastFixture(
	overrides: Partial<Record<HourlyField, (hour: number) => number>> = {}
): Forecast {
	const n = 72;
	const time = Array.from({ length: n }, (_, i) => T0 + i * 3600);
	const base: Record<HourlyField, number> = {
		temperature: 5,
		apparent: 3,
		dewPoint: 0,
		humidity: 70,
		precipitation: 0,
		precipitationProbability: 0,
		rain: 0,
		snowfall: 0,
		snowDepth: 0,
		windSpeed: 10,
		windGusts: 20,
		windDirection: 270,
		cloudCover: 50,
		uv: 0,
		surfaceTemperature: 4,
		freezingLevel: 1000,
		vpd: 0.2,
		et0: 0.05,
		sunshine: 0,
		isDay: 1
	};
	const hourly = { time } as Forecast['hourly'];
	for (const key of Object.keys(base) as HourlyField[]) {
		const fn = overrides[key];
		hourly[key] = time.map((_, i) => (fn ? fn(i) : base[key]));
	}
	return { timezone: 'UTC', hourly, daily: { time: [] } as unknown as Forecast['daily'] };
}
