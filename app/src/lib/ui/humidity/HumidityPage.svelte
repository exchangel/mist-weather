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
	import LaundryCard from './LaundryCard.svelte';

	let { forecast, now }: { forecast: Forecast; now: number } = $props();

	// indoor air is assumed to sit mid-range; a hygrometer reading would be better but is optional.
	const TYPICAL_INDOOR_RH = 50;
	const INDOOR_MIN_T = 10;
	const INDOOR_MAX_T = 30;
	// relative humidity is what room hygrometers show, so indoors it is the clearer number.
	const INDOOR_STEPS: [limit: number, feel: 'dry' | 'fine' | 'damp' | 'wet'][] = [
		[30, 'dry'],
		[60, 'fine'],
		[80, 'damp'],
		[Infinity, 'wet']
	];

	const i = $derived(hourIndex(forecast.hourly.time, now));
	const temp = $derived(forecast.hourly.temperature[i]);
	const td = $derived(forecast.hourly.dewPoint[i]);
	const rh = $derived(forecast.hourly.humidity[i]);
	const indoorRh = $derived(indoorRelativeHumidity(td, settings.indoorTemperature));
	const indoorTd = $derived(dewPoint(settings.indoorTemperature, TYPICAL_INDOOR_RH));
	const indoorFeel = $derived(INDOOR_STEPS.find(([limit]) => indoorRh < limit)![1]);
</script>

<h1>{t('humidity.title')}</h1>

{#if i >= 0}
	<div class="cards">
		<section class="card now">
			<div>
				<span class="small">{t('humidity.dewPoint')}</span>
				<strong class="big">{degrees(td)}</strong>
				<span>{t(`comfort.${dewPointBand(td)}`)}</span>
			</div>
			<dl>
				<div>
					<dt class="small">{t('humidity.relative')}</dt>
					<dd>{number(rh)} %</dd>
				</div>
				<div>
					<dt class="small">{t('humidity.absolute')}</dt>
					<dd>{number(absoluteHumidity(temp, td), 1)} g/m³</dd>
				</div>
			</dl>
			<p class="small">
				{t('humidity.absoluteHint', { g: number(absoluteHumidity(temp, td), 1) })}
			</p>
		</section>

		<section class="card">
			<h2>{t('humidity.next48')}</h2>
			<DewPointChart {forecast} start={i} />
		</section>

		<section class="card">
			<h2>{t('humidity.mapTitle')}</h2>
			<ComfortMap {forecast} start={i} />
		</section>

		<section class="card" id="indoor">
			<h2>{t('humidity.indoorTitle')}</h2>
			<label class="slider">
				<span>{t('humidity.heatedTo', { t: degrees(settings.indoorTemperature) })}</span>
				<input
					type="range"
					min={INDOOR_MIN_T}
					max={INDOOR_MAX_T}
					step="1"
					bind:value={settings.indoorTemperature}
				/>
			</label>
			<div class="reading">
				<strong class="big">{number(indoorRh)} %</strong>
				<div>
					<span>{t('humidity.indoorLabel')}</span>
					<span class="small">{t('humidity.indoorIdeal')}</span>
				</div>
			</div>
			<p>{t(`humidity.indoor.${indoorFeel}`)}</p>
		</section>

		<section class="card">
			<h2>{t('humidity.airingTitle')}</h2>
			<p>
				{airingLowersHumidity(td, indoorTd) ? t('humidity.airingHelps') : t('humidity.airingAdds')}
			</p>
			<p class="small">
				{t('humidity.airingAssumption', {
					rh: TYPICAL_INDOOR_RH,
					t: degrees(settings.indoorTemperature),
					td: degrees(indoorTd)
				})}
			</p>
		</section>

		<LaundryCard {forecast} {now} />
	</div>
{/if}

<style>
	.now {
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		column-gap: 20px;
		background: var(--pastel);
	}

	.now p {
		grid-column: 1 / -1;
	}

	.now > div {
		display: grid;
	}

	.now .small,
	.now dt {
		color: var(--ink);
	}

	dl {
		display: grid;
		gap: 6px;
		margin: 0;
	}

	.slider {
		display: grid;
		gap: 6px;
	}

	.slider input {
		height: 44px;
	}

	.reading {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.reading div {
		display: grid;
	}
</style>
