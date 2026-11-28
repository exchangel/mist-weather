import { getJson, query } from './http';

export interface Locality {
	name: string;
	region?: string;
	countryCode?: string;
}

interface Raw {
	city?: string;
	locality?: string;
	principalSubdivision?: string;
	countryCode?: string;
}

/** Names a GPS position. BigDataCloud's client endpoint is free and needs no key. */
export async function reverseGeocode(
	lat: number,
	lon: number,
	language: string
): Promise<Locality | null> {
	const raw = await getJson<Raw>(
		'https://api.bigdatacloud.net/data/reverse-geocode-client?' +
			query({ latitude: lat.toFixed(3), longitude: lon.toFixed(3), localityLanguage: language })
	);
	const name = raw.city || raw.locality;
	if (!name) return null;
	return {
		name,
		region: raw.principalSubdivision || undefined,
		countryCode: raw.countryCode || undefined
	};
}
