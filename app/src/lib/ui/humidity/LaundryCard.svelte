<script lang="ts">
	import type { Forecast } from '#lib/api/forecast.ts';
	import { weekday } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { DRYING } from '#lib/insights/thresholds.ts';
	import { dryingTier } from '#lib/physics/drying.ts';
	import { goToPage } from '#lib/state/pager.svelte.ts';
	import { localTime } from '#lib/time.ts';

	let { forecast, now }: { forecast: Forecast; now: number } = $props();

	const h = $derived(forecast.hourly);
	// After the drying day is over, look at tomorrow instead.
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

<section class="glass tray">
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
	<p class="muted">
		{t('laundry.indoor')}
		<button class="link" onclick={() => goToPage('humidity', 'indoor')}>
			{t('laundry.indoorLink')}
		</button>
	</p>
</section>

<style>
	.tray {
		display: grid;
		gap: 10px;
		padding: 14px 16px;
	}

	.scale {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.scale li {
		padding: 6px 4px;
		border-radius: 999px;
		background: var(--band);
		color: var(--ink-faint);
		font-size: 0.85rem;
		text-align: center;
	}

	.scale li[aria-current='true'] {
		background: var(--cta);
		color: #fff;
		font-weight: 700;
	}

	.link {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		text-decoration: underline;
		cursor: pointer;
	}
</style>
