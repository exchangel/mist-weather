<script lang="ts">
	import type { Forecast } from '#lib/api/forecast.ts';
	import { weekday } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { DRYING } from '#lib/insights/thresholds.ts';
	import { dryingTier } from '#lib/physics/drying.ts';
	import { localTime } from '#lib/time.ts';

	let { forecast, now }: { forecast: Forecast; now: number } = $props();

	const h = $derived(forecast.hourly);
	// after the drying day is over, look at tomorrow instead.
	const dayIndex = $derived.by(() => {
		const today = forecast.daily.time.findLastIndex((d) => d <= now);
		const late = localTime(now, forecast.timezone).hour >= DRYING.dayEndHour - 2;
		return Math.min(forecast.daily.time.length - 1, today + (late ? 1 : 0));
	});
	const dayStartTime = $derived(forecast.daily.time[dayIndex]);
	const hours = $derived(
		h.time
			.map((time, i) => ({ time, i }))
			.filter(({ time }) => {
				if (time < dayStartTime || time >= dayStartTime + 86400) return false;
				const hr = localTime(time, forecast.timezone).hour;
				return hr >= DRYING.dayStartHour && hr < DRYING.dayEndHour && time + 3600 > now;
			})
			.map(({ i }) => ({
				et0: h.et0[i],
				vpd: h.vpd[i],
				precipitation: h.precipitation[i],
				precipitationProbability: h.precipitationProbability[i]
			}))
	);
	const tier = $derived(dryingTier(hours));
	const isToday = $derived(forecast.daily.time[dayIndex] <= now);
	const steps = ['poor', 'fair', 'good', 'veryGood'] as const;
</script>

<section class="card">
	<h2>{t('laundry.title')}</h2>
	{#if tier}
		<p class="muted">
			{isToday
				? t('laundry.today')
				: t('laundry.on', { day: weekday(dayStartTime, forecast.timezone, 'long') })}
		</p>
		<ol class="scale" aria-label={t('laundry.scale')}>
			{#each steps as step (step)}
				<li aria-current={step === tier}>{t(`laundry.tier.${step}`)}</li>
			{/each}
		</ol>
		<p>{t(`laundry.explain.${tier}`)}</p>
	{/if}
</section>

<style>
	.scale {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		margin: 0;
		padding: 0;
		list-style: none;
		border: var(--border);
		border-radius: var(--radius);
		overflow: hidden;
	}

	.scale li {
		display: grid;
		place-items: center;
		min-height: 36px;
		padding: 4px 2px;
		color: var(--ink-soft);
		font-size: 12px;
		line-height: 1.2;
		text-align: center;
	}

	.scale li + li {
		border-left: 1px solid var(--line);
	}

	.scale li[aria-current='true'] {
		background: var(--pastel);
		color: var(--ink);
		font-weight: 500;
	}
</style>
