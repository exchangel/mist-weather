<script lang="ts">
	import { resolve } from '$app/paths';
	import { upcoming, type Occurrence } from '#lib/activities.ts';
	import type { AirQuality } from '#lib/api/airQuality.ts';
	import type { Forecast } from '#lib/api/forecast.ts';
	import type { NormalTables } from '#lib/climate/normals.ts';
	import { clock as clockTime, weekday } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { hourIndex } from '#lib/insights/series.ts';
	import { summarizeWindow } from '#lib/insights/windowSummary.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import Timeline from './Timeline.svelte';
	import WindowReadout from './WindowReadout.svelte';

	let {
		forecast,
		airQuality,
		normals,
		normalsProgress,
		now
	}: {
		forecast: Forecast;
		airQuality: AirQuality | null;
		normals: NormalTables | undefined;
		normalsProgress: number | null;
		now: number;
	} = $props();

	const WIDTHS = [1, 2, 3, 6, 12, 24];
	const LIST_LIMIT = 4;

	const h = $derived(forecast.hourly);
	const days = $derived(
		forecast.daily.time.map((time) => ({ time, start: hourIndex(h.time, time) }))
	);
	const today = $derived(
		Math.max(
			0,
			forecast.daily.time.findLastIndex((d) => d <= now)
		)
	);
	const nowIndex = $derived(hourIndex(h.time, now));

	let day = $state(-1);
	let windowStart = $state(-1);

	// Start on today with the window at the current hour; the user takes over from there.
	$effect.pre(() => {
		if (day < 0 && nowIndex >= 0) {
			day = today;
			windowStart = nowIndex;
		}
	});

	const hours = $derived(settings.windowHours);
	const occurrences = $derived(
		upcoming(settings.activities, h.time[0], forecast.timezone, forecast.daily.time.length + 1)
	);
	const next = $derived(occurrences.filter((o) => o.end > now).slice(0, LIST_LIMIT));
	const summary = $derived(
		windowStart >= 0
			? summarizeWindow(forecast, airQuality, normals, h.time[windowStart], hours)
			: null
	);

	function dayLabel(n: number): string {
		if (n === today - 1) return t('timeline.yesterday');
		if (n === today) return t('timeline.today');
		return weekday(forecast.daily.time[n], forecast.timezone);
	}

	const MORNING_HOUR = 8;

	function selectDay(n: number) {
		day = n;
		const offset = windowStart - days[n].start;
		if (offset < 0 || offset >= 24) {
			windowStart = n === today ? nowIndex : days[n].start + MORNING_HOUR;
		}
	}

	function setWidth(w: number) {
		settings.windowHours = w;
		windowStart = Math.min(windowStart, h.time.length - w);
	}

	function jumpTo(o: Occurrence) {
		const start = hourIndex(h.time, o.start);
		if (start < 0) return;
		const n = days.findLastIndex((d) => d.start <= start);
		day = n;
		settings.windowHours = Math.max(1, Math.min(24, Math.ceil((o.end - o.start) / 3600)));
		windowStart = start;
	}
</script>

<section class="glass tray" id="timeline">
	<h2>{t('timeline.title')}</h2>

	<div class="chips" role="group" aria-label={t('timeline.day')}>
		{#each days as d, n (d.time)}
			{#if n >= today - 1 && d.start >= 0}
				<button class="pill small" aria-pressed={n === day} onclick={() => selectDay(n)}>
					{dayLabel(n)}
				</button>
			{/if}
		{/each}
	</div>

	{#if day >= 0}
		<Timeline
			{forecast}
			{airQuality}
			dayStart={days[day].start}
			bind:windowStart
			windowHours={hours}
			{occurrences}
		/>
	{/if}

	<div class="chips widths" role="group" aria-label={t('timeline.width')}>
		<span class="faint">{t('timeline.width')}</span>
		{#each WIDTHS as w (w)}
			<button class="pill small" aria-pressed={w === hours} onclick={() => setWidth(w)}>
				{t('timeline.hours', { count: w })}
			</button>
		{/each}
	</div>

	{#if summary}
		<div class="readout">
			<h3>
				{weekday(h.time[windowStart], forecast.timezone, 'long')},
				{clockTime(h.time[windowStart], forecast.timezone)}–{clockTime(
					h.time[windowStart] + hours * 3600,
					forecast.timezone
				)}
			</h3>
			<WindowReadout {summary} />
			{#if !normals && normalsProgress !== null}
				<p class="faint">
					{t('timeline.normalsLoading', { pct: Math.round(normalsProgress * 100) })}
				</p>
			{/if}
		</div>
	{/if}

	<div class="activities">
		<h3>{t('activities.title')}</h3>
		{#if next.length}
			<ul>
				{#each next as o (o.activity.id + o.start)}
					<li>
						<button onclick={() => jumpTo(o)}>
							<strong>{o.activity.label}</strong>
							<span class="muted num">
								{weekday(o.start, forecast.timezone)}
								{clockTime(o.start, forecast.timezone)}–{clockTime(o.end, forecast.timezone)}
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="muted">
				{t('activities.empty')}
				<a href={resolve('/settings#activities')}>{t('activities.add')}</a>
			</p>
		{/if}
	</div>
</section>

<style>
	.tray {
		display: grid;
		gap: 12px;
		padding: 14px 16px;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}

	.pill.small {
		min-height: 32px;
		padding: 0 12px;
		font-size: 0.9rem;
	}

	.readout {
		display: grid;
		gap: 10px;
		padding-top: 12px;
		border-top: 1px solid var(--hairline);
	}

	h3 {
		font-size: 1rem;
	}

	.activities {
		padding-top: 12px;
		border-top: 1px solid var(--hairline);
	}

	.activities ul {
		display: grid;
		gap: 6px;
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}

	.activities button {
		display: flex;
		justify-content: space-between;
		gap: 8px;
		width: 100%;
		padding: 10px 12px;
		border: 1px solid var(--glass-edge);
		border-radius: var(--radius-inner);
		background: var(--band);
		text-align: left;
		cursor: pointer;
	}

	.activities p {
		margin-top: 6px;
	}
</style>
