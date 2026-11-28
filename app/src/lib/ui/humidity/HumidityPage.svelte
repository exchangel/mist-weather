<script lang="ts">
	import type { Forecast } from '#lib/api/forecast.ts';
	import { degrees, number } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { hourIndex } from '#lib/insights/series.ts';
	import { dewPointBand } from '#lib/physics/comfort.ts';
	import {
		absoluteHumidity,
		airingLowersHumidity,
		dewPoint,
		indoorRelativeHumidity
	} from '#lib/physics/humidity.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import ComfortMap from './ComfortMap.svelte';
	import DewPointChart from './DewPointChart.svelte';

	let { forecast, now }: { forecast: Forecast; now: number } = $props();

	// Indoor air is assumed to sit mid-range; a hygrometer reading would be better but is optional.
	const TYPICAL_INDOOR_RH = 50;
	const INDOOR_DRY_BELOW = 30;
	const INDOOR_DAMP_ABOVE = 60;

	const i = $derived(hourIndex(forecast.hourly.time, now));
	const temp = $derived(forecast.hourly.temperature[i]);
	const td = $derived(forecast.hourly.dewPoint[i]);
	const rh = $derived(forecast.hourly.humidity[i]);
	const indoorRh = $derived(indoorRelativeHumidity(td, settings.indoorTemperature));
	const indoorTd = $derived(dewPoint(settings.indoorTemperature, TYPICAL_INDOOR_RH));
	const indoorFeel = $derived(
		indoorRh < INDOOR_DRY_BELOW ? 'dry' : indoorRh > INDOOR_DAMP_ABOVE ? 'damp' : 'fine'
	);

	function stepIndoor(delta: number) {
		settings.indoorTemperature = Math.min(26, Math.max(16, settings.indoorTemperature + delta));
	}
</script>

<h1>{t('humidity.title')}</h1>

{#if i >= 0}
	<section class="glass tray now">
		<div class="big">
			<span class="faint">{t('humidity.dewPoint')}</span>
			<strong class="num">{degrees(td)}</strong>
			<span>{t(`comfort.${dewPointBand(td)}`)}</span>
		</div>
		<dl>
			<div>
				<dt class="faint">{t('humidity.relative')}</dt>
				<dd class="num">{number(rh)} %</dd>
			</div>
			<div>
				<dt class="faint">{t('humidity.absolute')}</dt>
				<dd class="num">{number(absoluteHumidity(temp, td), 1)} g/m³</dd>
			</div>
		</dl>
		<p class="faint">{t('humidity.absoluteHint', { g: number(absoluteHumidity(temp, td), 1) })}</p>
	</section>

	<section class="glass tray">
		<h2>{t('humidity.next48')}</h2>
		<DewPointChart {forecast} start={i} />
	</section>

	<section class="glass tray">
		<h2>{t('humidity.mapTitle')}</h2>
		<ComfortMap {forecast} start={i} />
	</section>

	<section class="glass tray" id="indoor">
		<h2>{t('humidity.indoorTitle')}</h2>
		<div class="stepper">
			<button class="pill" aria-label={t('humidity.cooler')} onclick={() => stepIndoor(-1)}>
				−
			</button>
			<span class="num">{t('humidity.heatedTo', { t: degrees(settings.indoorTemperature) })}</span>
			<button class="pill" aria-label={t('humidity.warmer')} onclick={() => stepIndoor(1)}>
				+
			</button>
		</div>
		<p class="result">
			{t('humidity.indoorResult', { rh: number(indoorRh), t: degrees(settings.indoorTemperature) })}
		</p>
		<p class="muted">{t(`humidity.indoor.${indoorFeel}`)}</p>
	</section>

	<section class="glass tray">
		<h2>{t('humidity.airingTitle')}</h2>
		<p>
			{airingLowersHumidity(td, indoorTd) ? t('humidity.airingHelps') : t('humidity.airingAdds')}
		</p>
		<p class="faint">
			{t('humidity.airingAssumption', {
				rh: TYPICAL_INDOOR_RH,
				t: degrees(settings.indoorTemperature),
				td: degrees(indoorTd)
			})}
		</p>
	</section>
{/if}

<style>
	h1 {
		padding: 6px 4px 0;
		font-size: 1.25rem;
	}

	.tray {
		display: grid;
		gap: 10px;
		padding: 14px 16px;
	}

	.now {
		grid-template-columns: auto 1fr;
		align-items: center;
		column-gap: 20px;
	}

	.now p {
		grid-column: 1 / -1;
	}

	.big {
		display: grid;
	}

	.big strong {
		font-size: 2.6rem;
		font-weight: 300;
		line-height: 1.05;
	}

	dl {
		display: grid;
		gap: 6px;
		margin: 0;
	}

	dd {
		margin: 0;
		font-size: 1.1rem;
		font-weight: 600;
	}

	.stepper {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.stepper .pill {
		width: 40px;
		justify-content: center;
		padding: 0;
		font-size: 1.2rem;
	}

	.result {
		font-size: 1.15rem;
		font-weight: 600;
	}
</style>
