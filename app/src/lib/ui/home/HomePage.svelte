<script lang="ts">
	import type { Forecast } from '#lib/api/forecast.ts';
	import { number } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { deltaToYesterday, notableChanges, type Change } from '#lib/insights/compareYesterday.ts';
	import { hourIndex } from '#lib/insights/series.ts';
	import HourStrip from './HourStrip.svelte';
	import Orb from './Orb.svelte';
	import SunCard from './SunCard.svelte';

	let { forecast, now }: { forecast: Forecast; now: number } = $props();

	const i = $derived(hourIndex(forecast.hourly.time, now));
	// The orb already covers the felt temperature, so the summary line names other changes.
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
	<Orb
		apparent={forecast.hourly.apparent[i]}
		temperature={forecast.hourly.temperature[i]}
		apparentDelta={deltaToYesterday(forecast, forecast.hourly.apparent, now)}
		temperatureDelta={deltaToYesterday(forecast, forecast.hourly.temperature, now)}
	/>

	<p class="summary">
		{#if changes.length}
			{changes.map(describe).join('. ')}.
		{:else}
			{t('changes.none')}
		{/if}
	</p>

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
