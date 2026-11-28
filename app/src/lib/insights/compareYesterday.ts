import type { Forecast } from '../api/forecast';
import { COMPARE_HOURS, NOTABLE_CHANGE } from './thresholds';
import { hourIndex, max, mean, slice, sum } from './series';

const HOURS_PER_DAY = 24;

/** Difference to the same hour yesterday, from the same model run (`past_days=1`). */
export function deltaToYesterday(f: Forecast, values: number[], now: number): number | null {
	const i = hourIndex(f.hourly.time, now);
	if (i < HOURS_PER_DAY) return null;
	const d = values[i] - values[i - HOURS_PER_DAY];
	return Number.isFinite(d) ? d : null;
}

export type ChangeKind = keyof typeof NOTABLE_CHANGE;

export interface Change {
	kind: ChangeKind;
	today: number;
	yesterday: number;
	delta: number;
}

/** The one or two most noticeable differences over the next few hours versus the same hours yesterday. */
export function notableChanges(f: Forecast, now: number, limit = 2): Change[] {
	const i = hourIndex(f.hourly.time, now);
	if (i < HOURS_PER_DAY) return [];
	const h = f.hourly;
	const span = (values: number[], offset: number) => slice(values, i - offset, COMPARE_HOURS);

	const measures: Record<ChangeKind, (offset: number) => number> = {
		apparent: (o) => mean(span(h.apparent, o)),
		gusts: (o) => max(span(h.windGusts, o)),
		precipitation: (o) => sum(span(h.precipitation, o)),
		dewPoint: (o) => mean(span(h.dewPoint, o)),
		cloudCover: (o) => mean(span(h.cloudCover, o))
	};

	return (Object.keys(measures) as ChangeKind[])
		.map((kind) => {
			const today = measures[kind](0);
			const yesterday = measures[kind](HOURS_PER_DAY);
			return { kind, today, yesterday, delta: today - yesterday };
		})
		.filter((c) => Number.isFinite(c.delta) && Math.abs(c.delta) >= NOTABLE_CHANGE[c.kind])
		.sort(
			(a, b) =>
				Math.abs(b.delta) / NOTABLE_CHANGE[b.kind] - Math.abs(a.delta) / NOTABLE_CHANGE[a.kind]
		)
		.slice(0, limit);
}
