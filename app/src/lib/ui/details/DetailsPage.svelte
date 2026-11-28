<script lang="ts">
	import { EXTERNAL_ALERT_PAGES, type OfficialAlert } from '#lib/api/alerts/index.ts';
	import type { AirQuality } from '#lib/api/airQuality.ts';
	import type { Forecast } from '#lib/api/forecast.ts';
	import type { NormalTables } from '#lib/climate/normals.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { visibleCards } from '#lib/insights/cards.ts';
	import { pollenPeaks } from '#lib/insights/health.ts';
	import { hourIndex, max } from '#lib/insights/series.ts';
	import { iceRisksAt } from '#lib/insights/windowSummary.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import AlertsCard from './AlertsCard.svelte';
	import HealthCards from './HealthCards.svelte';
	import LaundryCard from './LaundryCard.svelte';
	import TimelineCard from './TimelineCard.svelte';
	import WindIceCard from './WindIceCard.svelte';

	let {
		forecast,
		airQuality,
		alerts,
		normals,
		normalsProgress,
		countryCode,
		now
	}: {
		forecast: Forecast;
		airQuality: AirQuality | null;
		alerts: OfficialAlert[];
		normals: NormalTables | undefined;
		normalsProgress: number | null;
		countryCode: string | undefined;
		now: number;
	} = $props();

	const AHEAD = 24;

	const h = $derived(forecast.hourly);
	const i = $derived(hourIndex(h.time, now));
	const todayStart = $derived(
		hourIndex(h.time, forecast.daily.time[forecast.daily.time.findLastIndex((d) => d <= now)])
	);
	const ahead = (values: number[]) => values.slice(i, i + AHEAD);

	const aqStart = $derived(airQuality ? hourIndex(airQuality.time, now) : -1);
	const hasAirQuality = $derived(
		!!airQuality &&
			aqStart >= 0 &&
			airQuality.aqi.slice(aqStart, aqStart + AHEAD).some(Number.isFinite)
	);

	const cards = $derived(
		visibleCards(
			{
				alerts: alerts.length,
				uvMax: max(h.uv.slice(todayStart, todayStart + 24)),
				aqiMax: hasAirQuality ? max(airQuality!.aqi.slice(aqStart, aqStart + AHEAD)) : NaN,
				pollenHigh:
					hasAirQuality &&
					pollenPeaks(airQuality!, aqStart, aqStart + AHEAD).some((p) => p.level === 'high'),
				gustMax: max(ahead(h.windGusts)),
				iceRisk: Array.from({ length: AHEAD }, (_, k) => i + k)
					.filter((k) => k < h.time.length)
					.some((k) => iceRisksAt(forecast, k).length > 0),
				snowDepth: h.snowDepth[i],
				hasAirQuality
			},
			settings.showAllCards
		)
	);
	const external = $derived(countryCode ? EXTERNAL_ALERT_PAGES[countryCode] : undefined);
</script>

<h1>{t('details.title')}</h1>

{#if i >= 0}
	{#if cards.includes('alerts')}
		<AlertsCard {alerts} timezone={forecast.timezone} />
	{/if}

	<HealthCards
		show={{
			uv: cards.includes('uv'),
			airQuality: cards.includes('airQuality'),
			pollen: cards.includes('pollen')
		}}
		{forecast}
		{airQuality}
		dayStart={todayStart}
		{now}
	/>

	<TimelineCard {forecast} {airQuality} {normals} {normalsProgress} {now} />

	{#if cards.includes('windIce')}
		<WindIceCard {forecast} start={i} />
	{/if}

	<LaundryCard {forecast} {now} />

	{#if external}
		<p class="external faint">
			{t('alerts.external')}
			<a href={external.url} target="_blank" rel="external noopener">{external.name}</a>
		</p>
	{/if}
{/if}

<style>
	h1 {
		padding: 6px 4px 0;
		font-size: 1.25rem;
	}

	.external {
		padding: 0 4px;
	}
</style>
