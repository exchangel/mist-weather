import { remap } from './forecast';
import { getJson, query } from './http';

export const POLLEN_TYPES = ['alder', 'birch', 'grass', 'mugwort', 'olive', 'ragweed'] as const;
export type PollenType = (typeof POLLEN_TYPES)[number];

const HOURLY = {
	european_aqi: 'aqi',
	pm2_5: 'pm25',
	pm10: 'pm10',
	...Object.fromEntries(POLLEN_TYPES.map((p) => [`${p}_pollen`, p]))
} as Record<string, 'aqi' | 'pm25' | 'pm10' | PollenType>;

export type AirQuality = { time: number[] } & Record<
	'aqi' | 'pm25' | 'pm10' | PollenType,
	number[]
>;

/** CAMS Europe; outside its domain every value is NaN. */
export async function fetchAirQuality(lat: number, lon: number): Promise<AirQuality> {
	const url =
		'https://air-quality-api.open-meteo.com/v1/air-quality?' +
		query({
			latitude: lat.toFixed(3),
			longitude: lon.toFixed(3),
			hourly: Object.keys(HOURLY).join(','),
			past_days: 1,
			forecast_days: 5,
			timezone: 'auto',
			timeformat: 'unixtime'
		});
	const raw = await getJson<{ hourly: Record<string, (number | null)[]> }>(url);
	return remap(raw.hourly, HOURLY);
}
