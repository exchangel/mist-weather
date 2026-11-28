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

	const LEFT = 28;
	const BAR_H = 56;
	const WIND_H = 70;
	const AXIS_H = 16;
	const WIND_STEP = 20;

	let width = $state(300);
	let selected = $state<number | null>(null);

	const h = $derived(forecast.hourly);
	const idx = $derived(
		Array.from({ length: hours }, (_, k) => start + k).filter((i) => i < h.time.length)
	);
	const plotW = $derived(width - 16);
	const col = $derived((plotW - LEFT) / idx.length);
	const cx = (k: number) => LEFT + (k + 0.5) * col;

	const totalPrecip = $derived(sum(idx.map((i) => h.precipitation[i])));
	const dry = $derived(totalPrecip === 0);
	const hasSnow = $derived(idx.some((i) => h.snowfall[i] > 0));
	const maxChance = $derived(max(idx.map((i) => h.precipitationProbability[i])));
	const precipTop = $derived(Math.max(1, Math.ceil(max(idx.map((i) => h.precipitation[i])))));
	const wettest = $derived(
		idx.reduce((best, i, k) => (h.precipitation[i] > h.precipitation[idx[best]] ? k : best), 0)
	);

	const gusts = $derived(idx.map((i) => h.windGusts[i]));
	const windTop = $derived(Math.max(2, Math.ceil(max(gusts) / WIND_STEP)) * WIND_STEP);
	const windTicks = $derived(
		Array.from({ length: windTop / WIND_STEP + 1 }, (_, n) => n * WIND_STEP)
	);
	const gustPeak = $derived(gusts.indexOf(max(gusts)));

	const barY = (v: number) => 4 + (1 - Math.min(v, precipTop) / precipTop) * (BAR_H - 8);
	const windY = (v: number) => 6 + (1 - v / windTop) * (WIND_H - 12);

	function line(values: number[]): string {
		return idx
			.map((i, k) => `${k ? 'L' : 'M'}${cx(k).toFixed(1)},${windY(values[i]).toFixed(1)}`)
			.join('');
	}

	const sel = $derived(selected === null ? null : idx[selected]);
</script>

<section class="glass tray" aria-label={t('home.next24')}>
	<div class="head">
		<h2>{t('home.precipitation')}</h2>
		<p class="faint num">
			{dry
				? t('home.dryShort')
				: t('home.precipSummary', { mm: number(totalPrecip, 1), chance: number(maxChance) })}
		</p>
	</div>

	<div class="plate" bind:clientWidth={width}>
		{#if !dry}
			<svg width={plotW} height={BAR_H} aria-hidden="true">
				<line class="grid" x1={LEFT} x2={plotW} y1={barY(0)} y2={barY(0)} />
				<line class="grid" x1={LEFT} x2={plotW} y1={barY(precipTop)} y2={barY(precipTop)} />
				<text class="tick" x={LEFT - 4} y={barY(precipTop) + 4}>{precipTop}</text>
				<text class="tick" x={LEFT - 4} y={barY(0) + 4}>0</text>
				{#each idx as i, k (i)}
					{#if h.precipitation[i] > 0}
						<rect
							class={h.snowfall[i] > 0 ? 'snow' : 'rain'}
							x={cx(k) - col / 2 + 1}
							y={barY(h.precipitation[i])}
							width={Math.max(1, col - 2)}
							height={Math.max(2, barY(0) - barY(h.precipitation[i]))}
							rx="2"
						/>
					{/if}
				{/each}
				<text class="value" x={cx(wettest)} y={barY(h.precipitation[idx[wettest]]) - 3}>
					{number(h.precipitation[idx[wettest]], 1)}
				</text>
			</svg>
		{:else}
			<!-- Same height as the bars, so the card does not jump between dry and wet days. -->
			<svg width={plotW} height={BAR_H} aria-hidden="true">
				<line class="grid" x1={LEFT} x2={plotW} y1={barY(0)} y2={barY(0)} />
				<text class="tick" x={LEFT - 4} y={barY(0) + 4}>0</text>
			</svg>
		{/if}
		<p class="unit">mm</p>

		<svg width={plotW} height={WIND_H} aria-hidden="true">
			{#each windTicks as v (v)}
				<line class="grid" x1={LEFT} x2={plotW} y1={windY(v)} y2={windY(v)} />
				<text class="tick" x={LEFT - 4} y={windY(v) + 4}>{v}</text>
			{/each}
			<path class="mean" d={line(h.windSpeed)} />
			<path class="gusts" d={line(h.windGusts)} />
			<circle class="peak" cx={cx(gustPeak)} cy={windY(gusts[gustPeak])} r="4" />
			<text class="value" x={cx(gustPeak)} y={windY(gusts[gustPeak]) - 7}>
				{number(gusts[gustPeak])}
			</text>
			{#if selected !== null}
				<line class="cursor" x1={cx(selected)} x2={cx(selected)} y1="0" y2={WIND_H} />
			{/if}
		</svg>
		<p class="unit">km/h</p>

		<svg width={plotW} height={AXIS_H} aria-hidden="true">
			{#each idx as i, k (i)}
				{#if k % 3 === 0}
					<text class="tick x" class:now={k === 0} x={cx(k)} y="12">
						{k === 0 ? t('home.now') : hour(h.time[i], forecast.timezone)}
					</text>
				{/if}
			{/each}
		</svg>

		<div class="hits" style:left="{LEFT + 8}px">
			{#each idx as i, k (i)}
				<button
					style:width="{col}px"
					aria-label={hour(h.time[i], forecast.timezone) + ':00'}
					aria-pressed={selected === k}
					onclick={() => (selected = selected === k ? null : k)}
				></button>
			{/each}
		</div>
	</div>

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
			{#if !dry}
				<li><i class="rain"></i>{t('home.rain')}</li>
				{#if hasSnow}<li><i class="snow"></i>{t('home.snow')}</li>{/if}
			{/if}
			<li><i class="mean"></i>{t('home.windMean')}</li>
			<li><i class="dashed"></i>{t('home.gusts')}</li>
		</ul>
	{/if}
</section>

<style>
	.tray {
		display: grid;
		gap: 10px;
		padding: 14px 16px;
	}

	.head {
		display: grid;
		gap: 2px;
	}

	.plate {
		position: relative;
	}

	svg {
		display: block;
		overflow: visible;
	}

	.unit {
		margin: -2px 0 4px;
		color: var(--plate-soft);
		font-size: 10px;
	}

	.grid {
		stroke: var(--plate-grid);
	}

	.tick {
		fill: var(--plate-soft);
		font-size: 10px;
		text-anchor: end;
	}

	.tick.x {
		text-anchor: middle;
		font-size: 11px;
	}

	.tick.now {
		fill: var(--plate-ink);
		font-weight: 700;
	}

	.value {
		fill: var(--plate-ink);
		font-size: 11px;
		font-weight: 700;
		text-anchor: middle;
	}

	rect.rain {
		fill: var(--series-1);
	}

	rect.snow {
		fill: var(--series-3);
	}

	path {
		fill: none;
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	path.mean {
		stroke: var(--series-2);
	}

	path.gusts {
		stroke: var(--series-3);
		stroke-dasharray: 5 3;
	}

	.peak {
		fill: var(--series-3);
		stroke: #fff;
		stroke-width: 2;
	}

	.cursor {
		stroke: var(--plate-ink);
		stroke-opacity: 0.5;
	}

	.hits {
		position: absolute;
		top: 0;
		bottom: 0;
		display: flex;
	}

	.hits button {
		height: 100%;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	.readout {
		min-height: 24px;
		font-size: 0.92rem;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 14px;
		min-height: 24px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.legend li {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.legend i {
		width: 14px;
		height: 4px;
		border-radius: 2px;
		box-shadow: 0 0 0 1px rgb(255 255 255 / 0.6);
	}

	i.rain {
		background: var(--series-1);
	}

	i.mean {
		background: var(--series-2);
	}

	i.snow {
		background: var(--series-3);
	}

	i.dashed {
		background: repeating-linear-gradient(90deg, var(--series-3) 0 5px, transparent 5px 8px);
	}
</style>
