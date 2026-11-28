/**
 * Wind chill (JAG/TI, used by DWD and Environment Canada).
 * Only defined for T <= 10 °C and wind > 4.8 km/h; returns null outside that range.
 */
export function windChill(t: number, windKmh: number): number | null {
	if (t > 10 || windKmh <= 4.8) return null;
	const v = windKmh ** 0.16;
	return 13.12 + 0.6215 * t - 11.37 * v + 0.3965 * t * v;
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
export type Compass = (typeof COMPASS)[number];

export function compassPoint(degrees: number): Compass {
	return COMPASS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];
}
