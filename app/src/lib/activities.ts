import { localTime, utcOffset } from './time';

export type NotifyMode = 'off' | 'before' | 'evening';
export const NOTIFY_LEAD_MINUTES = [30, 60, 120] as const;

export interface Activity {
	id: string;
	label: string;
	/** 0 = Monday … 6 = Sunday */
	days: number[];
	start: string;
	end: string;
	notify: NotifyMode;
	minutesBefore: (typeof NOTIFY_LEAD_MINUTES)[number];
	eveningTime: string;
}

export interface Occurrence {
	activity: Activity;
	start: number;
	end: number;
}

const DAY = 86400;

function minutesOf(hhmm: string): number {
	const [h, m] = hhmm.split(':').map(Number);
	return h * 60 + m;
}

/** Unix time of a wall-clock moment in `timeZone`. */
export function zonedTime(
	year: number,
	month: number,
	day: number,
	minutes: number,
	timeZone: string
): number {
	const naive = Date.UTC(year, month - 1, day, 0, minutes) / 1000;
	// Second pass corrects for an offset change between the guess and the target (DST days).
	const first = naive - utcOffset(naive, timeZone);
	return naive - utcOffset(first, timeZone);
}

export function occurrencesBetween(
	activity: Activity,
	from: number,
	to: number,
	timeZone: string
): Occurrence[] {
	const out: Occurrence[] = [];
	const startMin = minutesOf(activity.start);
	let endMin = minutesOf(activity.end);
	if (endMin <= startMin) endMin += 24 * 60;

	// Start a day early so a slot that began yesterday and is still running is included.
	for (let t = from - DAY; t < to + DAY; t += DAY) {
		const d = localTime(t, timeZone);
		if (!activity.days.includes(d.weekday)) continue;
		const start = zonedTime(d.year, d.month, d.day, startMin, timeZone);
		const end = zonedTime(d.year, d.month, d.day, endMin, timeZone);
		if (end > from && start < to) out.push({ activity, start, end });
	}
	return out;
}

export function upcoming(
	activities: Activity[],
	now: number,
	timeZone: string,
	horizonDays: number
): Occurrence[] {
	return activities
		.flatMap((a) => occurrencesBetween(a, now, now + horizonDays * DAY, timeZone))
		.sort((a, b) => a.start - b.start);
}
