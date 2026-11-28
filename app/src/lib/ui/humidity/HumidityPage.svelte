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

	// Indoor air is assumed to sit mid-range; a hygrometer reading would be better but is optional.
	const TYPICAL_INDOOR_RH = 50;
	const INDOOR_MIN_T = 10;
	const INDOOR_MAX_T = 30;
	// Relative humidity is what room hygrometers show, so indoors it is the clearer number.
	const INDOOR_STEPS: [limit: number, feel: 'dry' | 'fine' | 'damp' | 'wet'][] = [
		[30, 'dry'],
		[60, 'fine'],
		[80, 'damp'],
		[Infinity, 'wet']
	];
	const TIP_COUNT = 4;

	const i = $derived(hourIndex(forecast.hourly.time, now));
	const temp = $derived(forecast.hourly.temperature[i]);
	const td = $derived(forecast.hourly.dewPoint[i]);
	const rh = $derived(forecast.hourly.humidity[i]);
	const indoorRh = $derived(indoorRelativeHumidity(td, settings.indoorTemperature));
	const indoorTd = $derived(dewPoint(settings.indoorTemperature, TYPICAL_INDOOR_RH));
	const indoorFeel = $derived(INDOOR_STEPS.find(([limit]) => indoorRh < limit)![1]);
	const tips = $derived(indoorFeel === 'dry' ? 'dry' : indoorFeel === 'fine' ? null : 'damp');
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
			<strong class="num">{number(indoorRh)} %</strong>
			<div>
				<span>{t('humidity.indoorLabel')}</span>
				<span class="faint">{t('humidity.indoorIdeal')}</span>
			</div>
		</div>
		<p>{t(`humidity.indoor.${indoorFeel}`)}</p>
		{#if tips}
			<div class="tips">
				<h3>{t(`humidity.tips.${tips}.title`)}</h3>
				<ul>
					{#each Array.from({ length: TIP_COUNT }, (_, n) => n + 1) as n (n)}
						<li>{t(`humidity.tips.${tips}.${n}`)}</li>
					{/each}
				</ul>
			</div>
		{/if}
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

	<LaundryCard {forecast} {now} />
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

	.slider {
		display: grid;
		gap: 6px;
	}

	.slider input {
		width: 100%;
		accent-color: #1f88c9;
	}

	.reading {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.reading strong {
		font-size: 2.6rem;
		font-weight: 300;
		line-height: 1;
	}

	.reading div {
		display: grid;
	}

	.tips {
		padding: 10px 14px;
		border: 1px solid rgb(255 255 255 / 0.22);
		border-radius: var(--radius-inner);
		background: rgb(255 255 255 / 0.08);
	}

	.tips h3 {
		margin-bottom: 4px;
		font-size: 0.98rem;
	}

	.tips ul {
		display: grid;
		gap: 4px;
		margin: 0;
		padding-left: 1.1em;
	}
</style>
