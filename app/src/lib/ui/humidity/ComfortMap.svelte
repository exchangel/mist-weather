<script lang="ts">
	import type { Forecast } from '#lib/api/forecast.ts';
	import { degrees, hour } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { max, min } from '#lib/insights/series.ts';

	let {
		forecast,
		start,
		hours = 24
	}: { forecast: Forecast; start: number; hours?: number } = $props();

	// Commonly cited comfort region for still air indoors and out; an approximation, not a standard.
	const COMFORT = { tMin: 18, tMax: 25, tdMin: 5, tdMax: 15 };
	const DOT_EVERY = 3;
	const H = 260;
	const PAD = { top: 10, right: 10, bottom: 30, left: 34 };

	let width = $state(320);

	const h = $derived(forecast.hourly);
	const idx = $derived(
		Array.from({ length: hours }, (_, k) => start + k).filter((i) => i < h.time.length)
	);
	const ts = $derived(idx.map((i) => h.temperature[i]));
	const tds = $derived(idx.map((i) => h.dewPoint[i]));
	const xLo = $derived(Math.floor(Math.min(-5, min(ts) - 3) / 5) * 5);
	const xHi = $derived(Math.ceil(Math.max(30, max(ts) + 3) / 5) * 5);
	const yLo = $derived(Math.floor(Math.min(-10, min(tds) - 3) / 5) * 5);
	const yHi = $derived(Math.ceil(Math.max(22, max(tds) + 3) / 5) * 5);

	const x = (v: number) => PAD.left + ((v - xLo) / (xHi - xLo)) * (width - PAD.left - PAD.right);
	const y = (v: number) => PAD.top + ((yHi - v) / (yHi - yLo)) * (H - PAD.top - PAD.bottom);

	// Dew point can never exceed temperature: everything above the diagonal is impossible air.
	const impossible = $derived(
		`M${x(xLo)},${y(xLo)} L${x(Math.min(xHi, yHi))},${y(Math.min(xHi, yHi))} L${x(xLo)},${y(yHi)} Z`
	);
	const comfort = $derived(
		`M${x(COMFORT.tMin)},${y(COMFORT.tdMin)} L${x(COMFORT.tMax)},${y(COMFORT.tdMin)} L${x(COMFORT.tMax)},${y(COMFORT.tdMax)} L${x(COMFORT.tMin)},${y(COMFORT.tdMax)} Z`
	);
	const route = $derived(
		idx.map((_, k) => `${k ? 'L' : 'M'}${x(ts[k]).toFixed(1)},${y(tds[k]).toFixed(1)}`).join('')
	);
	// Where each corner of the map sits; labels are placed in data coordinates.
	const zones = $derived([
		{ key: 'saturated', t: xLo + 2, td: Math.min(yHi - 8, xLo + 14), anchor: 'start' },
		{ key: 'coldDry', t: xLo + 2, td: yLo + 2, anchor: 'start' },
		{ key: 'hotDry', t: xHi - 1, td: yLo + 2, anchor: 'end' },
		{ key: 'muggy', t: xHi - 1, td: Math.min(yHi - 3, 21), anchor: 'end' }
	]);
	const ZONE_KEYS = ['saturated', 'coldDry', 'hotDry', 'muggy', 'raw'] as const;

	const xTicks = $derived(Array.from({ length: (xHi - xLo) / 10 + 1 }, (_, k) => xLo + k * 10));
	const yTicks = $derived(Array.from({ length: (yHi - yLo) / 10 + 1 }, (_, k) => yLo + k * 10));
</script>

<div class="plate">
	<div bind:clientWidth={width}>
		<svg {width} height={H} role="img" aria-label={t('humidity.mapLabel')}>
			<clipPath id="comfort-plot">
				<rect
					x={PAD.left}
					y={PAD.top}
					width={width - PAD.left - PAD.right}
					height={H - PAD.top - PAD.bottom}
				/>
			</clipPath>
			<path class="impossible" d={impossible} clip-path="url(#comfort-plot)" />
			<path class="comfort" d={comfort} />
			<text class="zone" x={x((COMFORT.tMin + COMFORT.tMax) / 2)} y={y(COMFORT.tdMax) - 6}>
				{t('humidity.comfortZone')}
			</text>

			{#each xTicks as v (v)}
				<line class="grid" x1={x(v)} x2={x(v)} y1={PAD.top} y2={H - PAD.bottom} />
				<text class="tick" x={x(v)} y={H - PAD.bottom + 14}>{degrees(v)}</text>
			{/each}
			{#each yTicks as v (v)}
				<line class="grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} />
				<text class="tick y" x={PAD.left - 6} y={y(v) + 4}>{degrees(v)}</text>
			{/each}
			<text class="axis" x={width - PAD.right} y={H - 2}>{t('humidity.temperature')} →</text>
			<text class="axis y-axis" x={PAD.left + 6} y={PAD.top + 12}>
				↑ {t('humidity.dewPoint')}
			</text>

			{#each zones as z (z.key)}
				<text class="corner" x={x(z.t)} y={y(z.td)} text-anchor={z.anchor}>
					{t(`humidity.zones.${z.key}.label`)}
				</text>
			{/each}

			<path class="route" d={route} />
			{#each idx as i, k (i)}
				{#if k > 0 && k % DOT_EVERY === 0}
					<circle class="step" cx={x(ts[k])} cy={y(tds[k])} r="3" />
				{/if}
			{/each}
			{#if idx.length > 1}
				{@const last = idx.length - 1}
				<text class="hour" x={x(ts[last]) + 6} y={y(tds[last]) + 14}>
					{hour(h.time[idx[last]], forecast.timezone)}:00
				</text>
			{/if}
			<circle class="now" cx={x(ts[0])} cy={y(tds[0])} r="6" />
			<text class="hour strong" x={x(ts[0]) + 9} y={y(tds[0]) - 8}>{t('humidity.now')}</text>
		</svg>
	</div>
</div>
<p class="faint">{t('humidity.mapHint')}</p>
<ul class="zones">
	{#each ZONE_KEYS as key (key)}
		<li>
			<strong>{t(`humidity.zones.${key}.label`)}</strong>
			{t(`humidity.zones.${key}.text`)}
		</li>
	{/each}
</ul>

<style>
	svg {
		display: block;
		overflow: visible;
	}

	.impossible {
		fill: var(--plate-soft);
		fill-opacity: 0.1;
	}

	.comfort {
		fill: rgb(46 139 58 / 0.18);
		stroke: var(--series-1);
		stroke-dasharray: 4 3;
		stroke-opacity: 0.6;
	}

	.zone {
		fill: var(--plate-soft);
		font-size: 11px;
		text-anchor: middle;
	}

	.grid {
		stroke: var(--plate-grid);
	}

	.tick {
		fill: var(--plate-soft);
		font-size: 11px;
		text-anchor: middle;
	}

	.tick.y {
		text-anchor: end;
	}

	.axis {
		fill: var(--plate-soft);
		font-size: 11px;
		text-anchor: end;
	}

	.y-axis {
		text-anchor: start;
	}

	.route {
		fill: none;
		stroke: var(--series-1);
		stroke-width: 2;
		stroke-linejoin: round;
	}

	.step {
		fill: var(--series-1);
		stroke: #fff;
		stroke-width: 2;
	}

	.now {
		fill: var(--series-2);
		stroke: #fff;
		stroke-width: 2;
	}

	.hour {
		fill: var(--plate-soft);
		font-size: 11px;
	}

	.hour.strong {
		font-weight: 700;
		fill: var(--plate-ink);
	}

	.corner {
		fill: var(--plate-soft);
		font-size: 10.5px;
		font-style: italic;
	}

	p {
		margin-top: 6px;
	}

	.zones {
		display: grid;
		gap: 6px;
		margin: 4px 0 0;
		padding-left: 1.1em;
		font-size: 0.92rem;
	}
</style>
