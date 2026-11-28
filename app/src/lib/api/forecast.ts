import { getJson, query } from './http';

// API variable name -> field name used throughout the app.
const HOURLY = {
	temperature_2m: 'temperature',
	apparent_temperature: 'apparent',
	dew_point_2m: 'dewPoint',
	relative_humidity_2m: 'humidity',
	precipitation: 'precipitation',
	precipitation_probability: 'precipitationProbability',
	rain: 'rain',
	snowfall: 'snowfall',
	snow_depth: 'snowDepth',
	wind_speed_10m: 'windSpeed',
	wind_gusts_10m: 'windGusts',
	wind_direction_10m: 'windDirection',
	cloud_cover: 'cloudCover',
	uv_index: 'uv',
	soil_temperature_0cm: 'surfaceTemperature',
	freezing_level_height: 'freezingLevel',
	vapour_pressure_deficit: 'vpd',
	et0_fao_evapotranspiration: 'et0',
	sunshine_duration: 'sunshine',
	is_day: 'isDay'
} as const;

const DAILY = {
	sunrise: 'sunrise',
	sunset: 'sunset',
	daylight_duration: 'daylight',
	sunshine_duration: 'sunshine',
	uv_index_max: 'uvMax',
	wind_gusts_10m_max: 'gustsMax',
	snowfall_sum: 'snowfallSum',
	apparent_temperature_min: 'apparentMin',
	apparent_temperature_max: 'apparentMax'
} as const;

export type HourlyField = (typeof HOURLY)[keyof typeof HOURLY];
export type DailyField = (typeof DAILY)[keyof typeof DAILY];

/** Times are unix seconds; render them with `timezone`, not the device zone. */
export interface Forecast {
	timezone: string;
	hourly: { time: number[] } & Record<HourlyField, number[]>;
	daily: { time: number[] } & Record<DailyField, number[]>;
}

interface RawForecast {
	timezone: string;
	hourly: Record<string, (number | null)[]>;
	daily: Record<string, (number | null)[]>;
}

export const FORECAST_DAYS = 7;

export async function fetchForecast(lat: number, lon: number): Promise<Forecast> {
	const url =
		'https://api.open-meteo.com/v1/forecast?' +
		query({
			latitude: lat.toFixed(3),
			longitude: lon.toFixed(3),
			hourly: Object.keys(HOURLY).join(','),
			daily: Object.keys(DAILY).join(','),
			past_days: 1,
			forecast_days: FORECAST_DAYS,
			timezone: 'auto',
			timeformat: 'unixtime'
		});
	const raw = await getJson<RawForecast>(url);
	return {
		timezone: raw.timezone,
		hourly: remap(raw.hourly, HOURLY),
		daily: remap(raw.daily, DAILY)
	};
}

// Missing values become NaN so charts leave gaps and arithmetic never sees null.
export function remap<M extends Record<string, string>>(
	source: Record<string, (number | null)[]>,
	names: M
): { time: number[] } & Record<M[keyof M], number[]> {
	const out: Record<string, number[]> = { time: source.time as number[] };
	for (const [api, field] of Object.entries(names)) {
		out[field] = (source[api] ?? source.time.map(() => null)).map((v) => v ?? NaN);
	}
	return out as { time: number[] } & Record<M[keyof M], number[]>;
}
