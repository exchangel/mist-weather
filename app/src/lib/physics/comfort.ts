export type DewPointBand = 'veryDry' | 'dry' | 'comfortable' | 'humid' | 'muggy' | 'oppressive';

// Upper bounds in °C. Empirical scale, not a physical law (explained on the about page).
export const DEW_POINT_BANDS: ReadonlyArray<{ band: DewPointBand; below: number }> = [
	{ band: 'veryDry', below: 0 },
	{ band: 'dry', below: 10 },
	{ band: 'comfortable', below: 16 },
	{ band: 'humid', below: 18 },
	{ band: 'muggy', below: 21 },
	{ band: 'oppressive', below: Infinity }
];

export function dewPointBand(td: number): DewPointBand {
	return DEW_POINT_BANDS.find((b) => td < b.below)!.band;
}
