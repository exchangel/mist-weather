<script lang="ts">
	import { onMount } from 'svelte';
	import { clock as clockTime } from '#lib/format.ts';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { clock } from '#lib/state/clock.svelte.ts';
	import { goToPage } from '#lib/state/pager.svelte.ts';
	import { activePlace, hasGpsPlace, locateDevice, places } from '#lib/state/places.svelte.ts';
	import { weather } from '#lib/state/weather.svelte.ts';
	import DetailsPage from '#lib/ui/details/DetailsPage.svelte';
	import HomePage from '#lib/ui/home/HomePage.svelte';
	import HumidityPage from '#lib/ui/humidity/HumidityPage.svelte';
	import Pager from '#lib/ui/Pager.svelte';
	import PlaceSearch from '#lib/ui/PlaceSearch.svelte';
	import TopBar from '#lib/ui/TopBar.svelte';
	import AnkaraWelcome from '#lib/ui/AnkaraWelcome.svelte';

	let locating = $state(false);

	onMount(() => {
		// Ask for the device location once, on first launch; afterwards only refresh it.
		if (!places.askedForLocation && places.list.length === 0) {
			locating = true;
			void locateDevice(true, i18n.language).finally(() => (locating = false));
		} else if (hasGpsPlace()) {
			void locateDevice(false, i18n.language);
		}
		// Notifications open the app at /#alerts or /#timeline.
		const anchor = location.hash.slice(1);
		if (anchor === 'alerts' || anchor === 'timeline') {
			history.replaceState(null, '', '/');
			goToPage('details', anchor);
		}
	});

	const place = $derived(activePlace());
	const f = $derived(weather.forecast);
</script>

{#if !place}
	<main class="welcome">
		<div class="glass card">
			<h1>mist</h1>
			<p class="muted">{t('welcome.intro')}</p>
			{#if locating}
				<p role="status">{t('places.locating')}</p>
			{:else}
				<PlaceSearch />
			{/if}
		</div>
	</main>
{:else}
	{#snippet status()}
		{#if weather.status === 'offline'}
			<p class="status" role="status">
				{weather.fetchedAt
					? t('status.offline', { time: clockTime(weather.fetchedAt / 1000, f?.timezone ?? 'UTC') })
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

	<TopBar />
	<Pager pages={[home, humidity, details]} />
	<AnkaraWelcome {place} />
{/if}

<style>
	.welcome {
		display: grid;
		place-items: center;
		min-height: 100dvh;
		padding: var(--gutter);
	}

	.card {
		display: grid;
		gap: 14px;
		width: min(100%, 440px);
		padding: 24px 20px;
	}

	h1 {
		font-size: 2.4rem;
		font-weight: 300;
		letter-spacing: -0.02em;
	}

	.status {
		padding: 8px 14px;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.18);
		color: var(--warn);
		font-size: 0.9rem;
		text-align: center;
	}
</style>
