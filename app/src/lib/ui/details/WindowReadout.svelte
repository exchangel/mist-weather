<script lang="ts">
	import { degrees, duration, number } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { dewPointBand } from '#lib/physics/comfort.ts';
	import type { WindowSummary } from '#lib/insights/windowSummary.ts';

	let { summary }: { summary: WindowSummary } = $props();

	const SUN_ROUND_MIN = 10;

	const s = $derived(summary);
	const sunMinutes = $derived(Math.round(s.sunshineMinutes / SUN_ROUND_MIN) * SUN_ROUND_MIN);
	const bandLow = $derived(t(`comfort.${dewPointBand(s.dewPointMin)}`));
	const bandHigh = $derived(t(`comfort.${dewPointBand(s.dewPointMax)}`));
	const feelsDelta = $derived(
		s.yesterday
			? Math.round(
					(s.apparentMin + s.apparentMax - s.yesterday.apparentMin - s.yesterday.apparentMax) / 2
				)
			: null
	);
</script>

<dl class="readout">
	<div>
		<dt>{t('window.feelsLike')}</dt>
		<dd>
			{Math.round(s.apparentMin) === Math.round(s.apparentMax)
				? degrees(s.apparentMin)
				: `${degrees(s.apparentMin)} … ${degrees(s.apparentMax)}`}
		</dd>
	</div>
	<div>
		<dt>{t('window.gusts')}</dt>
		<dd>{number(s.gustMax)} km/h</dd>
	</div>
	<div>
		<dt>{t('window.precipitation')}</dt>
		<dd>
			{t('window.precipValue', {
				mm: number(s.precipitation, 1),
				chance: number(s.precipitationProbability)
			})}
		</dd>
	</div>
	{#if s.snowfall > 0}
		<div>
			<dt>{t('window.snow')}</dt>
			<dd>{number(s.snowfall, 1)} cm</dd>
		</div>
	{/if}
	<div>
		<dt>{t('window.sunshine')}</dt>
		<dd>
			{sunMinutes > 0 ? t('home.about', { value: duration(sunMinutes * 60) }) : t('home.noSun')}
		</dd>
	</div>
	{#if s.uvMax >= 1}
		<div>
			<dt>{t('window.uv')}</dt>
			<dd>{number(s.uvMax)}</dd>
		</div>
	{/if}
	{#if Number.isFinite(s.aqiMax)}
		<div>
			<dt>{t('window.aqi')}</dt>
			<dd>{number(s.aqiMax)}</dd>
		</div>
	{/if}
	<div>
		<dt>{t('window.air')}</dt>
		<dd>{bandLow === bandHigh ? bandLow : `${bandLow} … ${bandHigh}`}</dd>
	</div>
	{#if s.iceRisks.length}
		<div class="warn">
			<dt>{t('window.ice')}</dt>
			<dd>{s.iceRisks.map((r) => t(`ice.${r}`)).join(', ')}</dd>
		</div>
	{/if}
</dl>

{#if s.climate?.apparent || s.climate?.wind}
	<p class="line">
		{t('window.climateIntro')}
		{[
			s.climate.apparent && t(`climate.apparent.${s.climate.apparent}`),
			s.climate.wind && t(`climate.wind.${s.climate.wind}`)
		]
			.filter(Boolean)
			.join(', ')}.
	</p>
{/if}

{#if feelsDelta !== null && s.yesterday}
	<p class="line muted">
		{t(`window.yesterday.${feelsDelta > 0 ? 'colder' : feelsDelta < 0 ? 'warmer' : 'same'}`, {
			n: Math.abs(feelsDelta),
			mm: number(s.yesterday.precipitation, 1),
			gusts: number(s.yesterday.gustMax)
		})}
	</p>
{/if}

<style>
	.readout {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(115px, 1fr));
		gap: 10px 16px;
		margin: 0;
	}

	.warn dd {
		color: var(--warn);
	}
</style>
