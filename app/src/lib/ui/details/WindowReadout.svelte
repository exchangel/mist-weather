<script lang="ts">
	import { degrees, duration, number, signedDegrees } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { dewPointBand } from '#lib/physics/comfort.ts';
	import type { WindowSummary } from '#lib/insights/windowSummary.ts';

	let { summary }: { summary: WindowSummary } = $props();

	const SUN_ROUND_MIN = 10;

	const s = $derived(summary);
	const bandLow = $derived(t(`comfort.${dewPointBand(s.dewPointMin)}`));
	const bandHigh = $derived(t(`comfort.${dewPointBand(s.dewPointMax)}`));
	const feelsDelta = $derived(
		s.yesterday
			? (s.apparentMin + s.apparentMax - s.yesterday.apparentMin - s.yesterday.apparentMax) / 2
			: null
	);
</script>

<dl class="readout">
	<div>
		<dt>{t('window.feelsLike')}</dt>
		<dd class="num">
			{Math.round(s.apparentMin) === Math.round(s.apparentMax)
				? degrees(s.apparentMin)
				: `${degrees(s.apparentMin)} … ${degrees(s.apparentMax)}`}
		</dd>
	</div>
	<div>
		<dt>{t('window.gusts')}</dt>
		<dd class="num">{number(s.gustMax)} km/h</dd>
	</div>
	<div>
		<dt>{t('window.precipitation')}</dt>
		<dd class="num">
			{t('window.precipValue', {
				mm: number(s.precipitation, 1),
				chance: number(s.precipitationProbability)
			})}
		</dd>
	</div>
	{#if s.snowfall > 0}
		<div>
			<dt>{t('window.snow')}</dt>
			<dd class="num">{number(s.snowfall, 1)} cm</dd>
		</div>
	{/if}
	<div>
		<dt>{t('window.sunshine')}</dt>
		<dd class="num">
			{t('home.about', {
				value: duration(Math.round(s.sunshineMinutes / SUN_ROUND_MIN) * SUN_ROUND_MIN * 60)
			})}
		</dd>
	</div>
	{#if s.uvMax >= 1}
		<div>
			<dt>{t('window.uv')}</dt>
			<dd class="num">{number(s.uvMax)}</dd>
		</div>
	{/if}
	{#if Number.isFinite(s.aqiMax)}
		<div>
			<dt>{t('window.aqi')}</dt>
			<dd class="num">{number(s.aqiMax)}</dd>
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
		{t('window.yesterday', {
			feels: signedDegrees(feelsDelta),
			mm: number(s.yesterday.precipitation, 1),
			gusts: number(s.yesterday.gustMax)
		})}
	</p>
{/if}

<style>
	.readout {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
		gap: 10px 16px;
		margin: 0;
	}

	dt {
		color: var(--ink-faint);
		font-size: 0.85rem;
	}

	dd {
		margin: 0;
		font-weight: 600;
	}

	.warn dd {
		color: var(--warn);
	}

	.line {
		margin-top: 12px;
	}
</style>
