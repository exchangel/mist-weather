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

type Stops = [top: string, middle: string, bottom: string];

const CLEAR_DAY: Record<Season, Stops> = {
	spring: ['#78c4ec', '#4aa3d9', '#3486c4'],
	summer: ['#5fb6ea', '#3c98d6', '#2b7fc2'],
	autumn: ['#6fa9d4', '#4b8bbf', '#3a72a6'],
	winter: ['#7fb0d6', '#5a92c0', '#447aa8']
};
// Rain is greyer and heavier than cloud; snow brightens towards the ground.
const DAY: Record<Exclude<Sky, 'clear'>, Stops> = {
	cloudy: ['#8da6bc', '#7590a8', '#5f7c97'],
	rain: ['#6d7c8c', '#566575', '#44515f'],
	snow: ['#93aac0', '#a3b6c9', '#bccbda']
};
const NIGHT: Record<Sky, Stops> = {
	clear: ['#0b1a3a', '#14295a', '#1f3b78'],
	cloudy: ['#1c2738', '#243246', '#2d3d54'],
	rain: ['#151d29', '#1c2633', '#232f3e'],
	snow: ['#0b1a3a', '#1b3563', '#58739e']
};
// Where daylight falls in from: the left in spring, overhead in summer, the right in autumn.
const LIGHT: Record<Season, string> = {
	spring:
		'radial-gradient(ellipse 110% 55% at 0% -5%, rgb(255 250 215 / 0.75), rgb(255 245 200 / 0.2) 40%, transparent 65%)',
	summer:
		'radial-gradient(ellipse 130% 55% at 50% -8%, rgb(255 236 150 / 0.85), rgb(255 214 110 / 0.3) 38%, transparent 62%)',
	autumn:
		'radial-gradient(ellipse 110% 55% at 100% -5%, rgb(255 210 150 / 0.7), rgb(255 185 120 / 0.2) 40%, transparent 65%)',
	winter: 'radial-gradient(ellipse 120% 45% at 50% -8%, rgb(255 255 255 / 0.45), transparent 60%)'
};
export interface SceneStyle {
	background: string;
	/** Neutral shade behind glass so white text stays readable on light skies. */
	glassShade: number;
	/**
	 * Solid colour for the top bar, the page background and the browser theme. iOS paints the
	 * strip under the status bar from it, so all three must match for a seamless top edge.
	 */
	bar: string;
}

// Darkens a hex colour towards deep blue by `t` (0–1).
function deepen(hex: string, t: number): string {
	const deep = [11, 42, 74];
	const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
	return (
		'#' +
		rgb
			.map((v, i) =>
				Math.round(v * (1 - t) + deep[i] * t)
					.toString(16)
					.padStart(2, '0')
			)
			.join('')
	);
}

export function sceneStyle(s: Scene): SceneStyle {
	const stops =
		s.daypart === 'night' ? NIGHT[s.sky] : s.sky === 'clear' ? CLEAR_DAY[s.season] : DAY[s.sky];
	const layers: string[] = [];
	if (s.daypart === 'day' && s.sky === 'clear') layers.push(LIGHT[s.season]);
	layers.push(`linear-gradient(180deg, ${stops[0]} 0%, ${stops[1]} 55%, ${stops[2]} 100%)`);
	return {
		background: layers.join(', '),
		glassShade:
			s.daypart === 'night' ? 0 : s.sky === 'snow' ? 0.16 : s.sky === 'clear' ? 0.04 : 0.1,
		bar: deepen(stops[0], 0.3)
	};
}
