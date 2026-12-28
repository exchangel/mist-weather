<script lang="ts">
	import type { Forecast } from '#lib/api/forecast.ts';
	import { clock, degrees, number, weekday } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { max } from '#lib/insights/series.ts';
	import { iceRisksAt } from '#lib/insights/windowSummary.ts';
	import type { IceRisk } from '#lib/physics/ice.ts';
	import { compassPoint, windChill } from '#lib/physics/wind.ts';

	let { forecast, start }: { forecast: Forecast; start: number } = $props();

	const AHEAD = 24;

	const h = $derived(forecast.hourly);
	const chill = $derived(windChill(h.temperature[start], h.windSpeed[start]));
	const gustMax = $derived(max(h.windGusts.slice(start, start + AHEAD)));

	// first hour each risk appears within the next day.
	const risks = $derived.by(() => {
		const first: [IceRisk, number][] = [];
		for (let i = start; i < Math.min(start + AHEAD, h.time.length); i++) {
			for (const r of iceRisksAt(forecast, i)) {
				if (!first.some(([seen]) => seen === r)) first.push([r, h.time[i]]);
			}
		}
		return first;
	});
</script>

<section class="card">
	<h2>{t('windIce.title')}</h2>
	<dl>
		<div>
			<dt class="small">{t('windIce.wind')}</dt>
			<dd>
				{number(h.windSpeed[start])} km/h {t(`compass.${compassPoint(h.windDirection[start])}`)}
			</dd>
		</div>
		<div>
			<dt class="small">{t('windIce.gusts')}</dt>
			<dd>{number(h.windGusts[start])} km/h</dd>
		</div>
		<div>
			<dt class="small">{t('windIce.gustsToday')}</dt>
			<dd>{number(gustMax)} km/h</dd>
		</div>
		{#if chill !== null}
			<div>
				<dt class="small">{t('windIce.chill')}</dt>
				<dd>{degrees(chill)}</dd>
			</div>
		{/if}
		{#if h.snowDepth[start] > 0}
			<div>
				<dt class="small">{t('windIce.snowDepth')}</dt>
				<dd>{number(h.snowDepth[start] * 100)} cm</dd>
			</div>
		{/if}
		{#if Number.isFinite(h.freezingLevel[start])}
			<div>
				<dt class="small">{t('windIce.freezingLevel')}</dt>
				<dd>{number(Math.round(h.freezingLevel[start] / 50) * 50)} m</dd>
			</div>
		{/if}
	</dl>

	{#if risks.length}
		<ul class="risks">
			{#each risks as [risk, time] (risk)}
				<li>
					<strong>{t(`ice.${risk}`)}</strong>
					<span>
						{t('windIce.from', {
							time: `${weekday(time, forecast.timezone)} ${clock(time, forecast.timezone)}`
						})}
					</span>
					<p class="muted">{t(`ice.explain.${risk}`)}</p>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="muted">{t('windIce.noIce')}</p>
	{/if}
</section>

<style>
	dl {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
		gap: 10px 16px;
		margin: 0;
	}

	.risks {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.risks li {
		padding: 10px 0;
		border-top: 1px solid var(--line);
	}
</style>
