// Magnus formula over water, coefficients from Sonntag (1990) as used by WMO/DWD.
const A = 6.112;
const B = 17.62;
const C = 243.12;

/** Saturation vapour pressure in hPa for air temperature in °C. */
export function saturationVapourPressure(t: number): number {
	return A * Math.exp((B * t) / (C + t));
}

export function vapourPressure(t: number, relativeHumidity: number): number {
	return (saturationVapourPressure(t) * relativeHumidity) / 100;
}

export function dewPoint(t: number, relativeHumidity: number): number {
	const gamma = Math.log(relativeHumidity / 100) + (B * t) / (C + t);
	return (C * gamma) / (B - gamma);
}

/** Grams of water vapour per cubic metre of air. */
export function absoluteHumidity(t: number, dewPointC: number): number {
	return (216.7 * saturationVapourPressure(dewPointC)) / (t + 273.15);
}

/** Relative humidity indoors once outdoor air is warmed to `indoorT` without adding moisture. */
export function indoorRelativeHumidity(outdoorDewPoint: number, indoorT: number): number {
	return Math.min(
		100,
		(100 * saturationVapourPressure(outdoorDewPoint)) / saturationVapourPressure(indoorT)
	);
}

/**
 * Same as `indoorRelativeHumidity`, plus water released indoors (people, cooking, laundry) given
 * in grams per cubic metre. Values above 100 % cannot exist: the excess condenses on cold surfaces.
 */
export function indoorRelativeHumidityWithMoisture(
	outdoorDewPoint: number,
	indoorT: number,
	addedGramsPerM3: number
): number {
	const added = (addedGramsPerM3 * (indoorT + 273.15)) / 216.7;
	const e = saturationVapourPressure(outdoorDewPoint) + added;
	return Math.min(100, (100 * e) / saturationVapourPressure(indoorT));
}

/** Airing out only removes moisture when the outside air holds less of it. */
export function airingLowersHumidity(outdoorDewPoint: number, indoorDewPoint: number): boolean {
	return outdoorDewPoint < indoorDewPoint;
}
