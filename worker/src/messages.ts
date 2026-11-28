import type { IceRisk } from '../../app/src/lib/physics/ice';
import type { WindowStats } from '../../app/src/lib/insights/windowSummary';

type Language = 'en' | 'de' | 'tr';

const TEXT: Record<
	Language,
	{
		summary: (s: { feels: string; gusts: string; mm: string; chance: string }) => string;
		ice: string;
		risks: Record<IceRisk, string>;
		until: string;
	}
> = {
	en: {
		summary: (s) => `Feels ${s.feels}, gusts up to ${s.gusts} km/h, ${s.mm} mm (${s.chance} %).`,
		ice: 'Ice risk',
		risks: { freezingRain: 'freezing rain', blackIce: 'black ice', frost: 'hoar frost' },
		until: 'until'
	},
	de: {
		summary: (s) => `Gefühlt ${s.feels}, Böen bis ${s.gusts} km/h, ${s.mm} mm (${s.chance} %).`,
		ice: 'Glättegefahr',
		risks: { freezingRain: 'gefrierender Regen', blackIce: 'Glatteis', frost: 'Reif' },
		until: 'bis'
	},
	tr: {
		summary: (s) =>
			`Hissedilen ${s.feels}, ani rüzgar en fazla ${s.gusts} km/sa, ${s.mm} mm (%${s.chance}).`,
		ice: 'Buzlanma riski',
		risks: { freezingRain: 'donan yağmur', blackIce: 'gizli buz', frost: 'kırağı' },
		until: '–'
	}
};

function lang(language: string): Language {
	return language === 'de' || language === 'tr' ? language : 'en';
}

function deg(n: number): string {
	return `${Math.round(n)}°`.replace('-', '−');
}

function fmt(language: string, n: number, digits = 0): string {
	return new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(n);
}

export function timeRange(language: string, timeZone: string, start: number, end: number): string {
	const day = new Intl.DateTimeFormat(language, { timeZone, weekday: 'short' }).format(
		start * 1000
	);
	const clock = new Intl.DateTimeFormat(language, {
		timeZone,
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	});
	return `${day} ${clock.format(start * 1000)}–${clock.format(end * 1000)}`;
}

export function activityMessage(language: string, s: WindowStats): string {
	const t = TEXT[lang(language)];
	const feels =
		Math.round(s.apparentMin) === Math.round(s.apparentMax)
			? deg(s.apparentMin)
			: `${deg(s.apparentMin)}…${deg(s.apparentMax)}`;
	let body = t.summary({
		feels,
		gusts: fmt(language, s.gustMax),
		mm: fmt(language, s.precipitation, 1),
		chance: fmt(
			language,
			Number.isFinite(s.precipitationProbability) ? s.precipitationProbability : 0
		)
	});
	if (s.iceRisks.length) body += ` ${t.ice}: ${s.iceRisks.map((r) => t.risks[r]).join(', ')}.`;
	return body;
}

export function alertValidity(
	language: string,
	timeZone: string,
	onset: number,
	expires: number
): string {
	const f = new Intl.DateTimeFormat(language, {
		timeZone,
		weekday: 'short',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	});
	return Number.isFinite(expires)
		? `${f.format(onset * 1000)} ${TEXT[lang(language)].until} ${f.format(expires * 1000)}`
		: f.format(onset * 1000);
}
