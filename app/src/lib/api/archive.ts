import { getJson, query } from './http';

export const NORMAL_VARIABLES = ['apparent', 'windSpeed', 'dewPoint'] as const;
export type NormalVariable = (typeof NORMAL_VARIABLES)[number];

const API_NAMES: Record<NormalVariable, string> = {
	apparent: 'apparent_temperature',
	windSpeed: 'wind_speed_10m',
	dewPoint: 'dew_point_2m'
};

export const NORMAL_FIRST_YEAR = 1995;
export const NORMAL_LAST_YEAR = 2024;
// Five-year chunks keep each ERA5 response small and fast; one 30-year request times out.
const CHUNK_YEARS = 5;

export type ArchiveChunk = { time: number[] } & Record<NormalVariable, (number | null)[]>;

export function archiveChunkUrls(lat: number, lon: number): string[] {
	const urls: string[] = [];
	for (let y = NORMAL_FIRST_YEAR; y <= NORMAL_LAST_YEAR; y += CHUNK_YEARS) {
		const end = Math.min(y + CHUNK_YEARS - 1, NORMAL_LAST_YEAR);
		urls.push(
			'https://archive-api.open-meteo.com/v1/archive?' +
				query({
					latitude: lat.toFixed(2),
					longitude: lon.toFixed(2),
					start_date: `${y}-01-01`,
					end_date: `${end}-12-31`,
					hourly: NORMAL_VARIABLES.map((v) => API_NAMES[v]).join(','),
					timezone: 'auto',
					timeformat: 'unixtime'
				})
		);
	}
	return urls;
}

export async function fetchArchiveChunk(
	url: string
): Promise<{ timezone: string; data: ArchiveChunk }> {
	const raw = await getJson<{ timezone: string; hourly: Record<string, (number | null)[]> }>(url);
	const data = { time: raw.hourly.time as number[] } as ArchiveChunk;
	for (const v of NORMAL_VARIABLES) data[v] = raw.hourly[API_NAMES[v]];
	return { timezone: raw.timezone, data };
}
