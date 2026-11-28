<script lang="ts">
	import type { Forecast } from '#lib/api/forecast.ts';
	import { hour, number } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { max, sum } from '#lib/insights/series.ts';

	let {
		forecast,
		start,
		hours = 24
	}: { forecast: Forecast; start: number; hours?: number } = $props();

	const PRECIP_SCALE_MM = 4;
	const BAR_H = 44;
	const WIND_H = 48;
	const GAP = 2;

	let width = $state(320);
	let selected = $state<number | null>(null);

	const h = $derived(forecast.hourly);
	const idx = $derived(
		Array.from({ length: hours }, (_, k) => start + k).filter((i) => i < h.time.length)
	);
	const col = $derived(width / idx.length);
	const windMax = $derived(Math.max(30, max(idx.map((i) => h.windGusts[i]))));
	const totalPrecip = $derived(sum(idx.map((i) => h.precipitation[i])));
	const dry = $derived(totalPrecip === 0);
	const maxChance = $derived(max(idx.map((i) => h.precipitationProbability[i])));
	const maxGust = $derived(max(idx.map((i) => h.windGusts[i])));

	function windY(v: number): number {
		return WIND_H - 4 - (v / windMax) * (WIND_H - 10);
	}

	function line(values: number[]): string {
		return idx.map((i, k) => `${k ? 'L' : 'M'}${(k + 0.5) * col},${windY(values[i])}`).join('');
	}

	const sel = $derived(selected === null ? null : idx[selected]);
</script>

<section class="glass tray" aria-label={t('home.next24')}>
	<div class="plot" bind:clientWidth={width}>
		<div class="head">
			<h2>{t('home.precipitation')}</h2>
			<span class="muted num">
				{dry
					? t('home.dry')
					: t('home.precipSummary', { mm: number(totalPrecip, 1), chance: number(maxChance) })}
			</span>
		</div>
		{#if !dry}
			<svg {width} height={BAR_H} aria-hidden="true">
				<line class="base" x1="0" x2={width} y1={BAR_H - 0.5} y2={BAR_H - 0.5} />
				{#each idx as i, k (i)}
					{@const mm = h.precipitation[i]}
					{#if mm > 0}
						{@const bh = Math.max(
							3,
							(Math.min(mm, PRECIP_SCALE_MM) / PRECIP_SCALE_MM) * (BAR_H - 4)
						)}
						<rect
							x={k * col + GAP / 2}
							y={BAR_H - bh}
							width={Math.max(1, col - GAP)}
							height={bh}
							rx="3"
							class={h.snowfall[i] > 0 ? 'snow' : 'rain'}
						/>
					{/if}
				{/each}
			</svg>
			<ul class="legend faint">
				<li><i class="rain"></i>{t('home.rain')}</li>
				<li><i class="snow"></i>{t('home.snow')}</li>
			</ul>
		{/if}

		<div class="head wind-head">
			<h2>{t('home.wind')}</h2>
			<span class="muted num">{t('home.gustsUpTo', { v: number(maxGust) })}</span>
		</div>
		<svg {width} height={WIND_H} aria-hidden="true">
			<path class="gusts" d={line(h.windGusts)} />
			<path class="mean" d={line(h.windSpeed)} />
		</svg>

		<svg class="axis" {width} height="18" aria-hidden="true">
			{#each idx as i, k (i)}
				{#if k % 3 === 0}
					<text x={(k + 0.5) * col} y="13">{hour(h.time[i], forecast.timezone)}</text>
				{/if}
			{/each}
		</svg>

		<div class="hits">
			{#each idx as i, k (i)}
				<button
					style:width="{col}px"
					aria-label={hour(h.time[i], forecast.timezone) + ':00'}
					aria-pressed={selected === k}
					onclick={() => (selected = selected === k ? null : k)}
				></button>
			{/each}
		</div>
		{#if selected !== null}
			<div class="cursor" style:left="{(selected + 0.5) * col}px"></div>
		{/if}
	</div>

	<div class="foot">
		{#if sel !== null}
			<p class="readout num">
				<strong>{hour(h.time[sel], forecast.timezone)}:00</strong>
				{t('home.readout', {
					mm: number(h.precipitation[sel], 1),
					chance: number(h.precipitationProbability[sel]),
					wind: number(h.windSpeed[sel]),
					gusts: number(h.windGusts[sel])
				})}
			</p>
		{:else}
			<ul class="legend faint">
				<li><i class="mean"></i>{t('home.windMean')}</li>
				<li><i class="gusts"></i>{t('home.gusts')}</li>
			</ul>
		{/if}
	</div>
</section>

<style>
	.tray {
		padding: 14px 16px 12px;
	}

	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 8px;
		margin-bottom: 6px;
		font-size: 0.92rem;
	}

	.head h2 {
		font-size: 1rem;
	}

	.wind-head {
		margin-top: 12px;
	}

	.plot {
		position: relative;
	}

	svg {
		display: block;
		overflow: visible;
	}

	.base {
		stroke: var(--hairline);
	}

	rect.rain,
	i.rain {
		fill: var(--series-1);
		background: var(--series-1);
	}

	rect.snow,
	i.snow {
		fill: var(--series-3);
		background: var(--series-3);
	}

	path {
		fill: none;
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	path.mean {
		stroke: var(--series-1);
	}

	path.gusts {
		stroke: var(--series-2);
	}

	i.mean {
		background: var(--series-1);
	}

	i.gusts {
		background: var(--series-2);
	}

	.axis text {
		fill: var(--ink-faint);
		font-size: 11px;
		text-anchor: middle;
	}

	.hits {
		position: absolute;
		inset: 0 0 18px 0;
		z-index: 2;
		display: flex;
	}

	.hits button {
		height: 100%;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	.cursor {
		position: absolute;
		top: 0;
		bottom: 18px;
		width: 1px;
		background: var(--ink-faint);
		pointer-events: none;
	}

	.foot {
		min-height: 24px;
		margin-top: 4px;
	}

	.readout {
		font-size: 0.92rem;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 14px;
		margin: 4px 0 0;
		padding: 0;
		list-style: none;
	}

	.legend li {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.legend i {
		width: 12px;
		height: 4px;
		border-radius: 2px;
	}
</style>
