<script lang="ts">
	import { onMount } from 'svelte';
	import { clock as clockTime, dayAndTime } from '#lib/format.ts';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { clock } from '#lib/state/clock.svelte.ts';
	import { goToPage } from '#lib/state/pager.svelte.ts';
	import { activePlace, hasGpsPlace, locateDevice, places } from '#lib/state/places.svelte.ts';
	import { weather } from '#lib/state/weather.svelte.ts';
	import DetailsPage from '#lib/ui/details/DetailsPage.svelte';
	import HomePage from '#lib/ui/home/HomePage.svelte';
	import HumidityPage from '#lib/ui/humidity/HumidityPage.svelte';
	import MadeBy from '#lib/ui/MadeBy.svelte';
	import Pager from '#lib/ui/Pager.svelte';
	import PlaceSearch from '#lib/ui/PlaceSearch.svelte';
	import AnkaraWelcome from '#lib/ui/AnkaraWelcome.svelte';

	let locating = $state(false);

	onMount(() => {
		// ask for the device location once, on first launch; afterwards only refresh it.
		if (!places.askedForLocation && places.list.length === 0) {
			locating = true;
			void locateDevice(true, i18n.language).finally(() => (locating = false));
		} else if (hasGpsPlace()) {
			void locateDevice(false, i18n.language);
		}
		// notifications open the app at /#alerts or /#timeline.
		const anchor = location.hash.slice(1);
		if (anchor === 'alerts' || anchor === 'timeline') {
			history.replaceState(null, '', '/');
			goToPage('details', anchor);
		}
	});

	const place = $derived(activePlace());
	const f = $derived(weather.forecast);

	/** the time alone for today, with the date when the forecast is older. */
	function fetchedLabel(at: number): string {
		const zone = f?.timezone ?? 'UTC';
		return clock.now - at < 12 * 3600 ? clockTime(at, zone) : dayAndTime(at, zone);
	}
</script>

{#if !place}
	<main>
		<div class="card welcome">
			<h1>mist</h1>
			<p class="muted">{t('welcome.intro')}</p>
			{#if locating}
				<p role="status">{t('places.locating')}</p>
			{:else}
				<PlaceSearch />
			{/if}
		</div>
		<MadeBy />
	</main>
{:else}
	{#snippet status()}
		{#if weather.status === 'offline'}
			<p class="status" role="status">
				{weather.fetchedAt
					? t('status.offline', { time: fetchedLabel(weather.fetchedAt / 1000) })
					: t('status.noData')}
			</p>
		{:else if !f}
			<p class="status" role="status">{t('status.loading')}</p>
		{/if}
	{/snippet}

	{#snippet home()}
		{@render status()}
		{#if f}<HomePage forecast={f} now={clock.now} />{/if}
	{/snippet}

	{#snippet humidity()}
		{#if f}<HumidityPage forecast={f} now={clock.now} />{/if}
	{/snippet}

	{#snippet details()}
		{#if f}
			<DetailsPage
				forecast={f}
				airQuality={weather.airQuality}
				alerts={weather.alerts}
				normals={weather.normals}
				normalsProgress={weather.normalsProgress}
				countryCode={place.countryCode}
				now={clock.now}
			/>
		{/if}
	{/snippet}

	<Pager pages={[home, humidity, details]} />
	<AnkaraWelcome {place} />
{/if}

<style>
	/* in line with the box above it */
	main > :global(.made) {
		width: min(100%, 460px);
		margin-inline: auto;
	}

	.welcome {
		gap: 16px;
		width: min(100%, 460px);
		margin: 0 auto;
		padding: 20px 16px;
		background: var(--pastel);
	}

	.status {
		padding: 8px 12px;
		border: 1.5px solid var(--warn);
		border-radius: var(--radius);
		color: var(--warn);
		font-size: 13px;
	}
</style>
