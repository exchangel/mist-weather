import type { AirQuality } from '../api/airQuality';
import type { Forecast } from '../api/forecast';
import { combinedTier, tierOf, type NormalTables, type Tier } from '../climate/percentiles';
import { iceRisks, type IceRisk } from '../physics/ice';
import { calendarSlot } from '../time';
import { ICE } from './thresholds';
import { hourIndex, max, min, slice, sum } from './series';

export interface WindowStats {
	apparentMin: number;
	apparentMax: number;
	gustMax: number;
	precipitation: number;
	precipitationProbability: number;
	snowfall: number;
	sunshineMinutes: number;
	uvMax: number;
	aqiMax: number;
	dewPointMin: number;
	dewPointMax: number;
	iceRisks: IceRisk[];
}

export interface WindowSummary extends WindowStats {
	yesterday: WindowStats | null;
	climate: { apparent: Tier | null; wind: Tier | null } | null;
}

export function iceRisksAt(f: Forecast, i: number): IceRisk[] {
	const h = f.hourly;
	const n = ICE.recentPrecipitationHours;
	return iceRisks({
		surfaceTemperature: h.surfaceTemperature[i],
		dewPoint: h.dewPoint[i],
		rain: h.rain[i],
		precipitation: h.precipitation[i],
		recentPrecipitation: sum(slice(h.precipitation, i - n, n)),
		cloudCover: h.cloudCover[i],
		windSpeed: h.windSpeed[i]
	});
}

function stats(f: Forecast, aq: AirQuality | null, start: number, hours: number): WindowStats {
	const h = f.hourly;
	const s = (values: number[]) => slice(values, start, hours);
	const risks = new Set<IceRisk>();
	for (let i = start; i < start + hours && i < h.time.length; i++) {
		for (const r of iceRisksAt(f, i)) risks.add(r);
	}
	let aqiMax = NaN;
	if (aq) {
		const j = hourIndex(aq.time, h.time[start]);
		if (j >= 0) aqiMax = max(slice(aq.aqi, j, hours));
	}
	return {
		apparentMin: min(s(h.apparent)),
		apparentMax: max(s(h.apparent)),
		gustMax: max(s(h.windGusts)),
		precipitation: sum(s(h.precipitation)),
		precipitationProbability: max(s(h.precipitationProbability)),
		snowfall: sum(s(h.snowfall)),
		sunshineMinutes: sum(s(h.sunshine)) / 60,
		uvMax: max(s(h.uv)),
		aqiMax,
		dewPointMin: min(s(h.dewPoint)),
		dewPointMax: max(s(h.dewPoint)),
		iceRisks: [...risks]
	};
}

function climateTiers(f: Forecast, normals: NormalTables, start: number, hours: number) {
	const apparent: Tier[] = [];
	const wind: Tier[] = [];
	for (let i = start; i < start + hours && i < f.hourly.time.length; i++) {
		const { day, hour } = calendarSlot(f.hourly.time[i], f.timezone);
		const a = tierOf(normals.apparent, day, hour, f.hourly.apparent[i]);
		const w = tierOf(normals.windSpeed, day, hour, f.hourly.windSpeed[i]);
		if (a) apparent.push(a);
		if (w) wind.push(w);
	}
	return { apparent: combinedTier(apparent), wind: combinedTier(wind) };
}

/** Everything the details page says about a selected span of hours. No time recommendation. */
export function summarizeWindow(
	f: Forecast,
	aq: AirQuality | null,
	normals: NormalTables | undefined,
	from: number,
	hours: number
): WindowSummary | null {
	const start = hourIndex(f.hourly.time, from);
	if (start < 0) return null;
	return {
		...stats(f, aq, start, hours),
		yesterday: start >= 24 ? stats(f, aq, start - 24, hours) : null,
		climate: normals ? climateTiers(f, normals, start, hours) : null
	};
}
