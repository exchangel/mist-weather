<script lang="ts" module>
	import { SUN_STEPS_MINUTES } from '#lib/insights/thresholds.ts';

	export type SunTier = 0 | 1 | 2 | 3;

	export function sunTier(minutes: number): SunTier {
		return SUN_STEPS_MINUTES.filter((s) => minutes >= s).length as SunTier;
	}
</script>

<script lang="ts">
	import type { Forecast } from '#lib/api/forecast.ts';
	import { duration, hour } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { forecast, now }: { forecast: Forecast; now: number } = $props();

	// Cloud forecasts are uncertain, so sunshine is shown in coarse steps rather than minutes.
	const ROUND_TO_S = 15 * 60;

	const d = $derived(forecast.daily);
	const day = $derived(
		Math.max(
			0,
			d.time.findLastIndex((x) => x <= now)
		)
	);
	const sunrise = $derived(d.sunrise[day]);
	const sunset = $derived(d.sunset[day]);
	const hours = $derived(
		forecast.hourly.time
			.map((time, i) => ({ time, minutes: forecast.hourly.sunshine[i] / 60 }))
			.filter((x) => x.time + 3600 > sunrise && x.time < sunset)
	);
	const sunshine = $derived(Math.round(d.sunshine[day] / ROUND_TO_S) * ROUND_TO_S);
	const tierNames = ['none', 'little', 'some', 'plenty'] as const;
</script>

<section class="glass tray">
	<div class="stats">
		<div>
			<span class="faint">{t('home.daylight')}</span>
			<strong class="num">{duration(d.daylight[day])}</strong>
		</div>
		<div>
			<span class="faint">{t('home.sunshine')}</span>
			<strong class="num">
				{sunshine > 0 ? t('home.about', { value: duration(sunshine) }) : t('home.noSun')}
			</strong>
		</div>
	</div>

	{#if hours.length}
		<ol class="strip" aria-label={t('home.sunByHour')}>
			{#each hours as h (h.time)}
				{@const tier = sunTier(h.minutes)}
				<li
					class="t{tier}"
					title="{hour(h.time, forecast.timezone)}: {t(`sun.${tierNames[tier]}`)}"
				>
					<span class="visually-hidden">
						{hour(h.time, forecast.timezone)}: {t(`sun.${tierNames[tier]}`)}
					</span>
				</li>
			{/each}
		</ol>
		<div class="ends faint num" aria-hidden="true">
			<span>{hour(hours[0].time, forecast.timezone)}</span>
			<span>{hour(hours[hours.length - 1].time, forecast.timezone)}</span>
		</div>
		<ul class="legend faint">
			{#each tierNames as name, i (name)}
				<li><i class="t{i}"></i>{t(`sun.${name}`)}</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.tray {
		padding: 14px 16px;
	}

	.stats {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin-bottom: 12px;
	}

	.stats div {
		display: grid;
	}

	.stats strong {
		font-size: 1.15rem;
		font-weight: 600;
	}

	.strip {
		display: flex;
		gap: 2px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.strip li {
		flex: 1;
		height: 18px;
		border-radius: 4px;
	}

	.t0 {
		background: rgb(255 255 255 / 0.22);
	}

	.t1 {
		background: rgb(240 180 40 / 0.35);
	}

	.t2 {
		background: rgb(240 170 30 / 0.65);
	}

	.t3 {
		background: var(--sun);
	}

	.ends {
		display: flex;
		justify-content: space-between;
		margin-top: 2px;
		font-size: 0.8rem;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 14px;
		margin: 8px 0 0;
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
		height: 10px;
		border-radius: 3px;
	}
</style>
