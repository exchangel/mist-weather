import { getJson, query } from './http';

export interface Place {
	name: string;
	region?: string;
	country?: string;
	countryCode?: string;
	latitude: number;
	longitude: number;
}

interface RawResult {
	name: string;
	latitude: number;
	longitude: number;
	country?: string;
	country_code?: string;
	admin1?: string;
}

export async function searchPlaces(
	name: string,
	language: string,
	signal?: AbortSignal
): Promise<Place[]> {
	const url =
		'https://geocoding-api.open-meteo.com/v1/search?' +
		query({ name, count: 8, language, format: 'json' });
	const raw = await getJson<{ results?: RawResult[] }>(url, signal);
	return (raw.results ?? []).map((r) => ({
		name: r.name,
		region: r.admin1,
		country: r.country,
		countryCode: r.country_code,
		latitude: r.latitude,
		longitude: r.longitude
	}));
}

// Coarse boxes are enough to pick the alert provider for a GPS fix without a reverse-geocoding call.
const COUNTRY_BOXES: Record<string, [south: number, west: number, north: number, east: number]> = {
	DE: [47.27, 5.87, 55.06, 15.04],
	TR: [35.81, 25.66, 42.11, 44.82]
};

export function guessCountry(lat: number, lon: number): string | undefined {
	for (const [code, [s, w, n, e]] of Object.entries(COUNTRY_BOXES)) {
		if (lat >= s && lat <= n && lon >= w && lon <= e) return code;
	}
	return undefined;
}
