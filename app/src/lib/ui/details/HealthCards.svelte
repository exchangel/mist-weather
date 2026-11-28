<script lang="ts">
	import type { AirQuality } from '#lib/api/airQuality.ts';
	import type { Forecast } from '#lib/api/forecast.ts';
	import { clock, number } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import {
		aqiCategory,
		pollenPeaks,
		uvCategory,
		uvProtectionWindow
	} from '#lib/insights/health.ts';
	import { hourIndex, max } from '#lib/insights/series.ts';

	let {
		show,
		forecast,
		airQuality,
		dayStart,
		now
	}: {
		show: { uv: boolean; airQuality: boolean; pollen: boolean };
		forecast: Forecast;
		airQuality: AirQuality | null;
		/** Index of today's first hour in the forecast. */
		dayStart: number;
		now: number;
	} = $props();

	const h = $derived(forecast.hourly);
	const dayTimes = $derived(h.time.slice(dayStart, dayStart + 24));
	const dayUv = $derived(h.uv.slice(dayStart, dayStart + 24));
	const uvMax = $derived(max(dayUv));
	const uvWindow = $derived(uvProtectionWindow(dayTimes, dayUv));

	const aqNow = $derived(airQuality ? hourIndex(airQuality.time, now) : -1);
	const aqDay = $derived(airQuality ? hourIndex(airQuality.time, h.time[dayStart]) : -1);
	const pollen = $derived(
		airQuality && aqDay >= 0 ? pollenPeaks(airQuality, aqDay, aqDay + 24) : []
	);
</script>

{#if show.uv}
	<section class="glass tray">
		<h2>{t('uv.title')}</h2>
		<p class="value">
			<strong class="num">{number(uvMax)}</strong>
			<span>{t(`uv.category.${uvCategory(uvMax)}`)}</span>
		</p>
		<p>{t(`uv.advice.${uvCategory(uvMax)}`)}</p>
		{#if uvWindow}
			<p class="muted num">
				{t('uv.window', {
					from: clock(uvWindow.from, forecast.timezone),
					to: clock(uvWindow.to, forecast.timezone)
				})}
			</p>
		{/if}
		<p class="faint">{t('uv.source')}</p>
	</section>
{/if}

{#if show.airQuality && airQuality && aqNow >= 0}
	<section class="glass tray">
		<h2>{t('aqi.title')}</h2>
		<p class="value">
			<strong class="num">{number(airQuality.aqi[aqNow])}</strong>
			<span>{t(`aqi.category.${aqiCategory(airQuality.aqi[aqNow])}`)}</span>
		</p>
		<dl>
			<div>
				<dt class="faint">PM2.5</dt>
				<dd class="num">{number(airQuality.pm25[aqNow])} µg/m³</dd>
			</div>
			<div>
				<dt class="faint">PM10</dt>
				<dd class="num">{number(airQuality.pm10[aqNow])} µg/m³</dd>
			</div>
			<div>
				<dt class="faint">{t('aqi.todayMax')}</dt>
				<dd class="num">{number(max(airQuality.aqi.slice(aqDay, aqDay + 24)))}</dd>
			</div>
		</dl>
		<p class="faint">{t('aqi.source')}</p>
	</section>
{/if}

{#if show.pollen && pollen.length}
	<section class="glass tray">
		<h2>{t('pollen.title')}</h2>
		<ul>
			{#each pollen as p (p.type)}
				<li data-level={p.level}>
					<span>{t(`pollen.type.${p.type}`)}</span>
					<span class="level">{t(`pollen.level.${p.level}`)}</span>
					<span class="faint num">{number(p.peak)} /m³</span>
				</li>
			{/each}
		</ul>
		<p class="faint">{t('pollen.source')}</p>
	</section>
{/if}

<style>
	.tray {
		display: grid;
		gap: 8px;
		padding: 14px 16px;
	}

	.value {
		display: flex;
		align-items: baseline;
		gap: 10px;
	}

	.value strong {
		font-size: 2.2rem;
		font-weight: 300;
		line-height: 1;
	}

	.value span {
		font-weight: 600;
	}

	dl {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 24px;
		margin: 0;
	}

	dd {
		margin: 0;
		font-weight: 600;
	}

	ul {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		grid-template-columns: 1fr auto auto;
		gap: 12px;
		align-items: baseline;
	}

	li[data-level='high'] .level {
		color: var(--warn);
		font-weight: 700;
	}
</style>
