import type { Forecast } from './api/forecast';
import { hourIndex } from './insights/series';

export type Sky = 'sun' | 'clouds' | 'rain' | 'snow' | 'night';

const CLOUDY_FROM = 60;
const RAIN_FROM_MM = 0.1;

/** the sky of the current hour. it only picks the accent colour, see app.css. */
export function skyAt(f: Forecast | null, now: number): Sky | undefined {
	const i = f ? hourIndex(f.hourly.time, now) : -1;
	if (!f || i < 0) return undefined;
	const h = f.hourly;
	if (h.snowfall[i] > 0) return 'snow';
	if (h.precipitation[i] >= RAIN_FROM_MM) return 'rain';
	if (h.isDay[i] === 0) return 'night';
	return h.cloudCover[i] >= CLOUDY_FROM ? 'clouds' : 'sun';
}
