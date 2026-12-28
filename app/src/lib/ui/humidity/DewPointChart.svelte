<script lang="ts">
	import type { Forecast } from '#lib/api/forecast.ts';
	import { degrees, hour, weekday } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { DEW_POINT_BANDS } from '#lib/physics/comfort.ts';
	import { max, min } from '#lib/insights/series.ts';

	let {
		forecast,
		start,
		hours = 48
	}: { forecast: Forecast; start: number; hours?: number } = $props();

	// a spread this small means fog, dew or frost can form.
	const NEAR_SATURATION = 2;
	const H = 190;
	const PAD = { top: 8, right: 8, bottom: 22, left: 30 };

	let width = $state(320);
	let selected = $state<number | null>(null);

	const h = $derived(forecast.hourly);
	const idx = $derived(
		Array.from({ length: hours }, (_, k) => start + k).filter((i) => i < h.time.length)
	);
	const lo = $derived(Math.floor((min(idx.map((i) => h.dewPoint[i])) - 2) / 5) * 5);
	const hi = $derived(Math.ceil((max(idx.map((i) => h.temperature[i])) + 2) / 5) * 5);
	const plotW = $derived(width - PAD.left - PAD.right);
	const col = $derived(plotW / idx.length);

	const x = (k: number) => PAD.left + (k + 0.5) * col;
	const y = (v: number) => PAD.top + ((hi - v) / (hi - lo)) * (H - PAD.top - PAD.bottom);

	function path(values: number[]): string {
		return idx
			.map((i, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(values[i]).toFixed(1)}`)
			.join('');
	}

	const bands = $derived(
		DEW_POINT_BANDS.map((b, n) => ({
			...b,
			from: n === 0 ? -Infinity : DEW_POINT_BANDS[n - 1].below,
			shade: n / (DEW_POINT_BANDS.length - 1)
		})).filter((b) => b.below > lo && b.from < hi)
	);

	const ticks = $derived(
		Array.from({ length: Math.floor((hi - lo) / 5) + 1 }, (_, k) => lo + k * 5)
	);

	function pick(event: MouseEvent) {
		// measure the inner element: the plate's own padding is not part of the plot.
		const rect = (event.currentTarget as HTMLElement).firstElementChild!.getBoundingClientRect();
		const k = Math.floor((event.clientX - rect.left - PAD.left) / col);
		selected = k >= 0 && k < idx.length && k !== selected ? k : null;
	}

	function step(event: KeyboardEvent) {
		const d = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		if (!d) return;
		event.preventDefault();
		selected = Math.max(0, Math.min(idx.length - 1, (selected ?? -1) + d));
	}
</script>

<div
	class="chart plate"
	role="slider"
	tabindex="0"
	aria-label={t('humidity.chartLabel')}
	aria-valuemin={0}
	aria-valuemax={idx.length - 1}
	aria-valuenow={selected ?? 0}
	onclick={pick}
	onkeydown={step}
>
	<div bind:clientWidth={width}>
		<svg {width} height={H} aria-hidden="true">
			{#each bands as b (b.band)}
				{@const top = y(Math.min(b.below, hi))}
				{@const bottom = y(Math.max(b.from, lo))}
				<rect
					x={PAD.left}
					y={top}
					width={plotW}
					height={bottom - top}
					fill="var(--series-3)"
					fill-opacity={0.03 + b.shade * 0.14}
				/>
				{#if bottom - top > 14}
					<text class="band" x={width - PAD.right - 4} y={top + 12}>{t(`comfort.${b.band}`)}</text>
				{/if}
			{/each}

			{#each idx as i, k (i)}
				{#if h.temperature[i] - h.dewPoint[i] <= NEAR_SATURATION}
					<rect
						class="near"
						x={x(k) - col / 2}
						y={PAD.top}
						width={col}
						height={H - PAD.top - PAD.bottom}
					/>
				{/if}
			{/each}

			{#each ticks as v (v)}
				<line class="grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} />
				<text class="tick" x={PAD.left - 6} y={y(v) + 4}>{degrees(v)}</text>
			{/each}

			{#each idx as i, k (i)}
				{@const hr = hour(h.time[i], forecast.timezone)}
				{#if hr === '00'}
					<line
						class="day"
						x1={x(k) - col / 2}
						x2={x(k) - col / 2}
						y1={PAD.top}
						y2={H - PAD.bottom}
					/>
					{#if x(k) - x(0) > 36}
						<text class="tick x day-name" x={x(k)} y={H - 6}>
							{weekday(h.time[i], forecast.timezone)}
						</text>
					{/if}
				{:else if x(k) - x(0) > 28 && Number(hr) % 6 === 0}
					<text class="tick x" x={x(k)} y={H - 6}>{hr}</text>
				{/if}
			{/each}

			<path class="temp" d={path(h.temperature)} />
			<path class="dew" d={path(h.dewPoint)} />

			{#each [{ cls: 'temp', v: h.temperature[idx[0]] }, { cls: 'dew', v: h.dewPoint[idx[0]] }] as p (p.cls)}
				<circle class={p.cls} cx={x(0)} cy={y(p.v)} r="3.5" />
				<text class="label" x={x(0) + 7} y={y(p.v) + (p.cls === 'temp' ? -6 : 14)}>
					{degrees(p.v)}
				</text>
			{/each}
			<text class="tick x now" x={x(0)} y={H - 6}>{t('home.now')}</text>

			{#if selected !== null}
				<line class="cursor" x1={x(selected)} x2={x(selected)} y1={PAD.top} y2={H - PAD.bottom} />
				<circle class="temp" cx={x(selected)} cy={y(h.temperature[idx[selected]])} r="4" />
				<circle class="dew" cx={x(selected)} cy={y(h.dewPoint[idx[selected]])} r="4" />
			{/if}
		</svg>
	</div>
</div>

<div class="foot">
	{#if selected !== null}
		{@const i = idx[selected]}
		<p>
			<strong>
				{weekday(h.time[i], forecast.timezone)}
				{hour(h.time[i], forecast.timezone)}:00
			</strong>
			{t('humidity.readout', {
				t: degrees(h.temperature[i]),
				td: degrees(h.dewPoint[i]),
				spread: degrees(h.temperature[i] - h.dewPoint[i])
			})}
		</p>
	{:else}
		<ul class="legend small">
			<li><i class="temp"></i>{t('humidity.temperature')}</li>
			<li><i class="dew"></i>{t('humidity.dewPoint')}</li>
			<li><i class="near"></i>{t('humidity.nearSaturation')}</li>
		</ul>
	{/if}
</div>

<style>
	.chart {
		cursor: crosshair;
		border-radius: 8px;
	}

	svg {
		display: block;
	}

	.grid {
		stroke: var(--line);
	}

	.day {
		stroke: var(--ink-soft);
		stroke-dasharray: 2 3;
		stroke-opacity: 0.6;
	}

	.tick {
		fill: var(--ink-soft);
		font-size: 11px;
		text-anchor: end;
	}

	.tick.x {
		text-anchor: middle;
	}

	.day-name {
		font-weight: 500;
	}

	.band {
		fill: var(--ink-soft);
		font-size: 11px;
		text-anchor: end;
	}

	rect.near,
	i.near {
		fill: var(--ink-soft);
		fill-opacity: 0.14;
		background: var(--line);
	}

	path {
		fill: none;
		stroke-width: 2;
		stroke-linejoin: round;
	}

	path.temp,
	circle.temp {
		stroke: var(--series-2);
	}

	path.dew,
	circle.dew {
		stroke: var(--series-3);
	}

	circle {
		fill: var(--surface);
		stroke-width: 2;
	}

	.label {
		fill: var(--ink);
		font-size: 11px;
		font-weight: 500;
	}

	.now {
		fill: var(--ink);
		font-weight: 500;
	}

	.cursor {
		stroke: var(--ink-soft);
	}

	i.temp {
		background: var(--series-2);
	}

	i.dew {
		background: var(--series-3);
	}

	.foot {
		min-height: 26px;
		margin-top: 6px;
		font-size: 13px;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 14px;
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
		width: 12px;
		height: 4px;
		border-radius: 2px;
	}

	.legend i.near {
		height: 10px;
	}
</style>
