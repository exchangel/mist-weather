import { calendarDay } from './climate/percentiles';

export interface LocalTime {
	year: number;
	month: number;
	day: number;
	hour: number;
	minute: number;
	weekday: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat {
	let f = formatters.get(timeZone);
	if (!f) {
		f = new Intl.DateTimeFormat('en-US', {
			timeZone,
			hourCycle: 'h23',
			year: 'numeric',
			month: 'numeric',
			day: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
			weekday: 'short'
		});
		formatters.set(timeZone, f);
	}
	return f;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Wall-clock fields of a unix time in a given zone. `weekday` is 0 for Monday. */
export function localTime(unixSeconds: number, timeZone: string): LocalTime {
	const parts: Record<string, string> = {};
	for (const p of formatter(timeZone).formatToParts(unixSeconds * 1000)) parts[p.type] = p.value;
	return {
		year: +parts.year,
		month: +parts.month,
		day: +parts.day,
		hour: +parts.hour,
		minute: +parts.minute,
		weekday: WEEKDAYS.indexOf(parts.weekday)
	};
}

/** Offset of `timeZone` from UTC in seconds at the given instant. */
export function utcOffset(unixSeconds: number, timeZone: string): number {
	const t = localTime(unixSeconds, timeZone);
	const asUtc = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute) / 1000;
	return asUtc - Math.floor(unixSeconds / 60) * 60;
}

export function calendarSlot(unixSeconds: number, timeZone: string): { day: number; hour: number } {
	const t = localTime(unixSeconds, timeZone);
	return { day: calendarDay(t.month, t.day), hour: t.hour };
}
