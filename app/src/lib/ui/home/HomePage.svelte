<script lang="ts">
	import type { Forecast } from '#lib/api/forecast.ts';
	import { number } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { notableChanges, type Change } from '#lib/insights/compareYesterday.ts';
	import { hourIndex } from '#lib/insights/series.ts';
	import HourStrip from './HourStrip.svelte';
	import NowCard from './NowCard.svelte';
	import SunCard from './SunCard.svelte';

	let { forecast, now }: { forecast: Forecast; now: number } = $props();

	const i = $derived(hourIndex(forecast.hourly.time, now));
	// The card above already compares the felt temperature, so this line names other changes.
	const changes = $derived(
		notableChanges(forecast, now, 3)
			.filter((c) => c.kind !== 'apparent')
			.slice(0, 2)
	);

	function describe(c: Change): string {
		const dir = c.delta > 0 ? 'up' : 'down';
		return t(`changes.${c.kind}.${dir}`, {
			v: number(c.today),
			mm: number(c.today, 1)
		});
	}
</script>

{#if i >= 0}
	<NowCard
		apparent={forecast.hourly.apparent[i]}
		temperature={forecast.hourly.temperature[i]}
		yesterdayApparent={i >= 24 ? forecast.hourly.apparent[i - 24] : null}
		yesterdayTime={forecast.hourly.time[Math.max(0, i - 24)]}
		timezone={forecast.timezone}
	/>

	{#if changes.length}
		<p class="summary">{t('changes.intro')} {changes.map(describe).join(', ')}.</p>
	{/if}

	<HourStrip {forecast} start={i} />
	<SunCard {forecast} {now} />
{/if}

<style>
	.summary {
		max-width: 34ch;
		margin: 0 auto;
		color: var(--ink-soft);
		text-align: center;
		text-wrap: balance;
	}
</style>
