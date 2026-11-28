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
 * Photos in static/scenes, named `<season|any>-<daypart>-<sky>.jpg`. Not every combination needs
 * its own photo: lookup falls back from the exact match to a season-neutral one, then to clear sky.
 */
export const SCENE_PHOTOS: Record<string, { author: string; license: string; source: string }> = {
	'spring-day-clear': {
		author: 'Roman Eisele',
		license: 'CC BY-SA 4.0',
		source:
			'https://commons.wikimedia.org/wiki/File:Rottenburg_a.N._-_Wurmlingen_-_Kapellenberg_-_Ansicht_von_OSO_im_April_mit_Gegenlicht.jpg'
	},
	'summer-day-clear': {
		author: 'Dietmar Rabich',
		license: 'CC BY-SA 4.0',
		source: 'https://commons.wikimedia.org/wiki/File:Neumagen-Dhron,_Mosel_--_2015_--_7555.jpg'
	},
	'autumn-day-clear': {
		author: 'Roman Eisele',
		license: 'CC BY-SA 4.0',
		source:
			'https://commons.wikimedia.org/wiki/File:Beilstein_-_Maad_-_Schmidbachtal_mit_altem_Feldweg_am_Nonnenwald_im_November.jpg'
	},
	'winter-day-clear': {
		author: 'Peter Cooper Jr.',
		license: 'CC0',
		source: 'https://commons.wikimedia.org/wiki/File:Blue,_White,_and_Evergreen.jpg'
	},
	'winter-day-snow': {
		author: 'Александр Байдуков',
		license: 'CC BY-SA 4.0',
		source: 'https://commons.wikimedia.org/wiki/File:Forest_Fairy_Tale.jpg'
	},
	'any-day-cloudy': {
		author: 'Dietmar Rabich',
		license: 'CC BY-SA 4.0',
		source:
			'https://commons.wikimedia.org/wiki/File:Borkum,_Oldmann%27s_Olde_D%C3%BCne_--_2020_--_2749.jpg'
	},
	'any-day-rain': {
		author: 'W.carter',
		license: 'CC0',
		source: 'https://commons.wikimedia.org/wiki/File:Rain_on_grass_at_Holma_3.jpg'
	},
	'any-night-clear': {
		author: 'Anil Öztas',
		license: 'CC BY 4.0',
		source:
			'https://commons.wikimedia.org/wiki/File:Bischofswiesen_(DE),_Watzmann_--_2024_--_0048.jpg'
	},
	'winter-night-clear': {
		author: 'Uoaei1',
		license: 'CC BY-SA 4.0',
		source: 'https://commons.wikimedia.org/wiki/File:Kleinarl_J%C3%A4gersee_20180209.jpg'
	}
};

const LICENSE_URLS: Record<string, string> = {
	CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
	'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
	'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/'
};

export function licenseUrl(license: string): string | undefined {
	return LICENSE_URLS[license];
}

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

export function scenePhoto(s: Scene): string | null {
	return sceneCandidates(s).find((key) => key in SCENE_PHOTOS) ?? null;
}
