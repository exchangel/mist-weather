import type { Forecast } from '../api/forecast';
import { hourIndex } from './series';

export type Condition = 'clear' | 'overcast' | 'rain' | 'snow' | 'night';

const OVERCAST_FROM = 70;
const RAIN_FROM_MM = 0.1;

/** Coarse sky state for the background scene. */
export function conditionAt(f: Forecast | null, now: number): Condition {
	if (!f) return 'clear';
	const i = hourIndex(f.hourly.time, now);
	if (i < 0) return 'clear';
	const h = f.hourly;
	if (h.snowfall[i] > 0) return 'snow';
	if (h.precipitation[i] >= RAIN_FROM_MM) return 'rain';
	if (h.isDay[i] === 0) return 'night';
	if (h.cloudCover[i] > OVERCAST_FROM) return 'overcast';
	return 'clear';
}
