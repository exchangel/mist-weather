import { i18n, t } from './i18n/index.svelte';

const MINUS = '−';

export function round(n: number): string {
	const r = Math.round(n);
	return (r < 0 ? MINUS : '') + Math.abs(r);
}

export function degrees(n: number): string {
	return Number.isFinite(n) ? `${round(n)}°` : '–';
}

export function signedDegrees(n: number): string {
	const r = Math.round(n);
	return `${r > 0 ? '+' : r < 0 ? MINUS : '±'}${Math.abs(r)}°`;
}

export function number(n: number, digits = 0): string {
	if (!Number.isFinite(n)) return '–';
	return new Intl.NumberFormat(i18n.language, {
		maximumFractionDigits: digits,
		minimumFractionDigits: digits
	})
		.format(n)
		.replace('-', MINUS);
}

export function clock(unix: number, timeZone: string): string {
	return new Intl.DateTimeFormat(i18n.language, {
		timeZone,
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).format(unix * 1000);
}

export function hour(unix: number, timeZone: string): string {
	return new Intl.DateTimeFormat(i18n.language, { timeZone, hour: '2-digit', hourCycle: 'h23' })
		.format(unix * 1000)
		.replace(/\D/g, '');
}

export function weekday(unix: number, timeZone: string, style: 'short' | 'long' = 'short'): string {
	return new Intl.DateTimeFormat(i18n.language, { timeZone, weekday: style }).format(unix * 1000);
}

export function dayAndTime(unix: number, timeZone: string): string {
	return new Intl.DateTimeFormat(i18n.language, {
		timeZone,
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).format(unix * 1000);
}

export function duration(seconds: number): string {
	const total = Math.round(seconds / 60);
	const h = Math.floor(total / 60);
	const m = total % 60;
	if (h === 0) return t('units.minutes', { m });
	if (m === 0) return t('units.hours', { h });
	return t('units.hoursMinutes', { h, m });
}

export function weekdayNames(): string[] {
	// 2024-01-01 was a Monday.
	return Array.from({ length: 7 }, (_, i) =>
		new Intl.DateTimeFormat(i18n.language, { weekday: 'short', timeZone: 'UTC' }).format(
			Date.UTC(2024, 0, 1 + i)
		)
	);
}
