<script lang="ts">
	import type { Occurrence } from '#lib/activities.ts';
	import type { AirQuality } from '#lib/api/airQuality.ts';
	import type { Forecast } from '#lib/api/forecast.ts';
	import { hour } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { hourIndex, max, min } from '#lib/insights/series.ts';

	let {
		forecast,
		airQuality,
		dayStart,
		windowStart = $bindable(),
		windowHours,
		occurrences,
		now
	}: {
		forecast: Forecast;
		airQuality: AirQuality | null;
		/** Index of the first hour shown. */
		dayStart: number;
		/** Index of the first hour inside the selection window. */
		windowStart: number;
		windowHours: number;
		occurrences: Occurrence[];
		now: number;
	} = $props();

	const HOURS = 24;
	const PANEL_H = 54;
	const LEFT = 30;

	let width = $state(320);
	let dragging = false;

	const h = $derived(forecast.hourly);
	const idx = $derived(
		Array.from({ length: HOURS }, (_, k) => dayStart + k).filter((i) => i < h.time.length)
	);
	const plotW = $derived(width - LEFT);
	const col = $derived(plotW / HOURS);
	const x = (k: number) => LEFT + (k + 0.5) * col;

	const aq = $derived.by(() => {
		if (!airQuality || idx.length === 0) return null;
		const j = hourIndex(airQuality.time, h.time[idx[0]]);
		if (j < 0) return null;
		const values = idx.map((_, k) => airQuality.aqi[j + k] ?? NaN);
		return values.some(Number.isFinite) ? values : null;
	});

	type Series = { key: string; values: number[]; kind: 'line' | 'bar'; cls: string };
	type Panel = { id: string; label: string; unit: string; series: Series[]; floor?: number };

	const panels = $derived.by(() => {
		const pick = (values: number[]) => idx.map((i) => values[i]);
		const list: Panel[] = [
			{
				id: 'temp',
				label: t('timeline.temperature'),
				unit: '°',
				series: [
					{ key: t('timeline.feelsLike'), values: pick(h.apparent), kind: 'line', cls: 's1' },
					{ key: t('timeline.actual'), values: pick(h.temperature), kind: 'line', cls: 's2' },
					{ key: t('timeline.dewPoint'), values: pick(h.dewPoint), kind: 'line', cls: 's3' }
				]
			},
			{
				id: 'precip',
				label: t('timeline.precipitation'),
				unit: 'mm',
				floor: 0,
				series: [
					{
						key: t('home.rain'),
						values: idx.map((i) => (h.snowfall[i] > 0 ? 0 : h.precipitation[i])),
						kind: 'bar',
						cls: 's1'
					},
					{
						key: t('home.snow'),
						values: idx.map((i) => (h.snowfall[i] > 0 ? h.precipitation[i] : 0)),
						kind: 'bar',
						cls: 's3'
					}
				]
			},
			{
				id: 'wind',
				label: t('timeline.wind'),
				unit: 'km/h',
				floor: 0,
				series: [
					{ key: t('home.windMean'), values: pick(h.windSpeed), kind: 'line', cls: 's1' },
					{ key: t('home.gusts'), values: pick(h.windGusts), kind: 'line', cls: 's3 dashed' }
				]
			},
			{
				id: 'sun',
				label: t('timeline.sunshine'),
				unit: 'min',
				floor: 0,
				series: [{ key: '', values: idx.map((i) => h.sunshine[i] / 60), kind: 'bar', cls: 'sun' }]
			}
		];
		if (max(pick(h.uv)) >= 1) {
			list.push({
				id: 'uv',
				label: t('timeline.uv'),
				unit: '',
				floor: 0,
				series: [{ key: '', values: pick(h.uv), kind: 'line', cls: 's2' }]
			});
		}
		if (aq) {
			list.push({
				id: 'aqi',
				label: t('timeline.aqi'),
				unit: '',
				floor: 0,
				series: [{ key: '', values: aq, kind: 'line', cls: 's1' }]
			});
		}
		return list;
	});

	function scale(p: Panel) {
		const all = p.series.flatMap((s) => s.values);
		let lo = p.floor ?? Math.floor(min(all));
		let hi = Math.ceil(max(all));
		if (!Number.isFinite(lo)) lo = 0;
		if (!Number.isFinite(hi) || hi <= lo) hi = lo + 1;
		if (p.series.some((s) => s.kind === 'bar')) hi = Math.max(hi, p.id === 'sun' ? 60 : 1);
		return {
			lo,
			hi,
			y: (v: number) => 4 + ((hi - v) / (hi - lo)) * (PANEL_H - 8)
		};
	}

	function linePath(values: number[], y: (v: number) => number): string {
		let d = '';
		values.forEach((v, k) => {
			if (!Number.isFinite(v)) return;
			d += `${d && Number.isFinite(values[k - 1]) ? 'L' : 'M'}${x(k).toFixed(1)},${y(v).toFixed(1)}`;
		});
		return d;
	}

	const nowX = $derived.by(() => {
		const offset = (now - h.time[dayStart]) / 3600;
		return offset >= 0 && offset < HOURS ? LEFT + offset * col : null;
	});

	const total = $derived(panels.length * (PANEL_H + 22));
	const winK = $derived(windowStart - dayStart);
	const bands = $derived(
		occurrences
			.map((o) => {
				const a = hourIndex(h.time, o.start);
				const b = hourIndex(h.time, o.end - 1);
				return {
					o,
					from: (a < 0 ? -1 : a) - dayStart,
					to: (b < 0 ? h.time.length : b + 1) - dayStart
				};
			})
			.filter((b) => b.to > 0 && b.from < HOURS)
	);

	function moveTo(clientX: number, target: HTMLElement) {
		const rect = target.getBoundingClientRect();
		const k = Math.floor((clientX - rect.left - LEFT) / col - windowHours / 2 + 0.5);
		const clamped = Math.max(0, Math.min(HOURS - windowHours, k));
		windowStart = Math.min(dayStart + clamped, h.time.length - windowHours);
	}

	function onKey(event: KeyboardEvent) {
		const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		if (!step) return;
		event.preventDefault();
		windowStart = Math.max(0, Math.min(h.time.length - windowHours, windowStart + step));
	}
</script>

<div
	class="timeline"
	bind:clientWidth={width}
	role="slider"
	tabindex="0"
	aria-label={t('timeline.window')}
	aria-valuemin={0}
	aria-valuemax={h.time.length - windowHours}
	aria-valuenow={windowStart}
	aria-valuetext={hour(h.time[windowStart], forecast.timezone) + ':00'}
	onkeydown={onKey}
	onpointerdown={(e) => {
		dragging = true;
		e.currentTarget.setPointerCapture(e.pointerId);
		moveTo(e.clientX, e.currentTarget);
	}}
	onpointermove={(e) => dragging && moveTo(e.clientX, e.currentTarget)}
	onpointerup={() => (dragging = false)}
	onpointercancel={() => (dragging = false)}
>
	<svg {width} height={total + 30} aria-hidden="true">
		{#each bands as b (b.o.activity.id + b.o.start)}
			{@const x0 = LEFT + Math.max(0, b.from) * col}
			{@const x1 = LEFT + Math.min(HOURS, b.to) * col}
			<rect class="activity" x={x0} y="0" width={x1 - x0} height={total} />
			<text class="activity-label" x={x0 + 4} y={total - 4}>{b.o.activity.label}</text>
		{/each}

		{#each panels as p, n (p.id)}
			{@const s = scale(p)}
			<g transform="translate(0 {n * (PANEL_H + 22) + 16})">
				<text class="label" x={LEFT} y="-4">{p.label}{p.unit ? ` (${p.unit})` : ''}</text>
				{#each p.series.filter((x) => x.key) as series, m (series.key)}
					<text class="key" x={width - 4 - (p.series.length - 1 - m) * 74} y="-4">
						<tspan class="dot {series.cls}">■</tspan>
						{series.key}
					</text>
				{/each}
				<line class="grid" x1={LEFT} x2={width} y1={PANEL_H - 4} y2={PANEL_H - 4} />
				<text class="tick" x={LEFT - 4} y="10">{s.hi}</text>
				<text class="tick" x={LEFT - 4} y={PANEL_H - 2}>{s.lo}</text>
				{#if s.lo < 0 && s.hi > 0 && s.y(0) - 10 > 12 && PANEL_H - 2 - s.y(0) > 12}
					<line class="zero" x1={LEFT} x2={width} y1={s.y(0)} y2={s.y(0)} />
					<text class="tick" x={LEFT - 4} y={s.y(0) + 3}>0</text>
				{/if}
				{#each p.series as series (series.cls + series.key)}
					{#if series.kind === 'line'}
						<path class="line {series.cls}" d={linePath(series.values, s.y)} />
					{:else}
						{#each series.values as v, k (k)}
							{#if v > 0}
								<rect
									class="bar {series.cls}"
									x={x(k) - col / 2 + 1}
									y={s.y(v)}
									width={Math.max(1, col - 2)}
									height={Math.max(2, PANEL_H - 4 - s.y(v))}
									rx="2"
								/>
							{/if}
						{/each}
					{/if}
				{/each}
			</g>
		{/each}

		{#each idx as i, k (i)}
			{#if k % 3 === 0}
				<text class="tick x" x={x(k)} y={total + 14}>{hour(h.time[i], forecast.timezone)}</text>
			{/if}
		{/each}

		{#if nowX !== null}
			<line class="now" x1={nowX} x2={nowX} y1="0" y2={total} />
			<text class="now-label" x={nowX} y={total + 28}>{t('home.now')}</text>
		{/if}

		{#if winK + windowHours > 0 && winK < HOURS}
			<rect
				class="window"
				x={LEFT + Math.max(0, winK) * col}
				y="0"
				width={(Math.min(HOURS, winK + windowHours) - Math.max(0, winK)) * col}
				height={total}
				rx="6"
			/>
		{/if}
	</svg>
</div>

<style>
	.timeline {
		/* Horizontal drags move the window; vertical ones still scroll the page. */
		touch-action: pan-y;
		user-select: none;
		cursor: ew-resize;
		border-radius: 8px;
	}

	svg {
		display: block;
	}

	.label {
		fill: var(--plate-soft);
		font-size: 12px;
		font-weight: 600;
	}

	.key {
		fill: var(--plate-soft);
		font-size: 11px;
		text-anchor: end;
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

	.zero {
		stroke: var(--plate-soft);
		stroke-opacity: 0.45;
	}

	.dashed {
		stroke-dasharray: 5 3;
	}

	.now {
		stroke: var(--plate-ink);
		stroke-width: 1.5;
		stroke-dasharray: 2 3;
	}

	.now-label {
		fill: var(--plate-ink);
		font-size: 11px;
		font-weight: 700;
		text-anchor: middle;
	}

	.line {
		fill: none;
		stroke-width: 2;
		stroke-linejoin: round;
	}

	.s1 {
		stroke: var(--series-1);
		fill: var(--series-1);
	}

	.s2 {
		stroke: var(--series-2);
		fill: var(--series-2);
	}

	.s3 {
		stroke: var(--series-3);
		fill: var(--series-3);
	}

	.line.s1,
	.line.s2,
	.line.s3 {
		fill: none;
	}

	.bar {
		stroke: none;
	}

	.sun {
		fill: var(--sun);
	}

	.activity {
		fill: rgb(255 255 255 / 0.1);
	}

	.activity-label {
		fill: var(--series-1);
		font-size: 10px;
		font-weight: 600;
	}

	.window {
		fill: var(--series-1);
		fill-opacity: 0.12;
		stroke: var(--series-1);
		stroke-width: 2;
	}
</style>
