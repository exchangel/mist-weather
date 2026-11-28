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

	// First hour each risk appears within the next day.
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

<section class="glass tray">
	<h2>{t('windIce.title')}</h2>
	<dl>
		<div>
			<dt class="faint">{t('windIce.wind')}</dt>
			<dd class="num">
				{number(h.windSpeed[start])} km/h {t(`compass.${compassPoint(h.windDirection[start])}`)}
			</dd>
		</div>
		<div>
			<dt class="faint">{t('windIce.gusts')}</dt>
			<dd class="num">{number(h.windGusts[start])} km/h</dd>
		</div>
		<div>
			<dt class="faint">{t('windIce.gustsToday')}</dt>
			<dd class="num">{number(gustMax)} km/h</dd>
		</div>
		{#if chill !== null}
			<div>
				<dt class="faint">{t('windIce.chill')}</dt>
				<dd class="num">{degrees(chill)}</dd>
			</div>
		{/if}
		{#if h.snowDepth[start] > 0}
			<div>
				<dt class="faint">{t('windIce.snowDepth')}</dt>
				<dd class="num">{number(h.snowDepth[start] * 100)} cm</dd>
			</div>
		{/if}
		{#if Number.isFinite(h.freezingLevel[start])}
			<div>
				<dt class="faint">{t('windIce.freezingLevel')}</dt>
				<dd class="num">{number(Math.round(h.freezingLevel[start] / 50) * 50)} m</dd>
			</div>
		{/if}
	</dl>

	{#if risks.length}
		<ul class="risks">
			{#each risks as [risk, time] (risk)}
				<li>
					<strong>{t(`ice.${risk}`)}</strong>
					<span class="num">
						{t('windIce.from', {
							time: `${weekday(time, forecast.timezone)} ${clock(time, forecast.timezone)}`
						})}
					</span>
					<p class="muted">{t(`ice.explain.${risk}`)}</p>
				</li>
			{/each}
		</ul>
		<p class="faint">{t('windIce.caveat')}</p>
	{:else}
		<p class="muted">{t('windIce.noIce')}</p>
	{/if}
</section>

<style>
	.tray {
		display: grid;
		gap: 12px;
		padding: 14px 16px;
	}

	dl {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
		gap: 10px 16px;
		margin: 0;
	}

	dd {
		margin: 0;
		font-weight: 600;
	}

	.risks {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.risks li {
		padding: 10px 12px;
		border-left: 4px solid var(--series-3);
		border-radius: var(--radius-inner);
		background: var(--band);
	}

	.risks span {
		margin-left: 6px;
		color: var(--ink-soft);
	}
</style>
