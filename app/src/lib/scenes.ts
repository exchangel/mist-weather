import type { Forecast } from './api/forecast';
import { hourIndex } from './insights/series';
import { localTime } from './time';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type Daypart = 'day' | 'night';
export type Sky = 'clear' | 'cloudy' | 'rain' | 'snow';
export interface Scene {
	season: Season;
	daypart: Daypart;
	sky: Sky;
}

const CLOUDY_FROM = 60;
const RAIN_FROM_MM = 0.1;
const NORTH: Season[] = [
	'winter',
	'winter',
	'spring',
	'spring',
	'spring',
	'summer',
	'summer',
	'summer',
	'autumn',
	'autumn',
	'autumn',
	'winter'
];
const FLIP: Record<Season, Season> = {
	winter: 'summer',
	summer: 'winter',
	spring: 'autumn',
	autumn: 'spring'
};

export function seasonOf(month: number, latitude: number): Season {
	const s = NORTH[month - 1];
	return latitude < 0 ? FLIP[s] : s;
}

export function sceneAt(f: Forecast | null, now: number, latitude: number): Scene {
	const fallback: Scene = {
		season: seasonOf(new Date(now * 1000).getMonth() + 1, latitude),
		daypart: 'day',
		sky: 'clear'
	};
	if (!f) return fallback;
	const i = hourIndex(f.hourly.time, now);
	if (i < 0) return fallback;
	const h = f.hourly;
	const sky: Sky =
		h.snowfall[i] > 0
			? 'snow'
			: h.precipitation[i] >= RAIN_FROM_MM
				? 'rain'
				: h.cloudCover[i] >= CLOUDY_FROM
					? 'cloudy'
					: 'clear';
	return {
		season: seasonOf(localTime(now, f.timezone).month, latitude),
		daypart: h.isDay[i] === 0 ? 'night' : 'day',
		sky
	};
}

/**
 * Photos live in static/scenes as `<season|any>-<daypart>-<sky>.jpg` (optionally `-wide` for
 * landscape screens). Not every combination needs one: lookup falls back from the exact match
 * to a season-neutral photo, then to a clear sky.
 */
export function sceneCandidates(s: Scene): string[] {
	return [
		`${s.season}-${s.daypart}-${s.sky}`,
		`any-${s.daypart}-${s.sky}`,
		`${s.season}-${s.daypart}-clear`,
		`any-${s.daypart}-clear`,
		`${s.season}-day-clear`,
		'summer-day-clear'
	];
}

export function scenePhoto(s: Scene, available: ReadonlySet<string>): string | null {
	return sceneCandidates(s).find((key) => available.has(key)) ?? null;
}
