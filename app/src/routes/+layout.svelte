<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { i18n } from '#lib/i18n/index.svelte.ts';
	import { watchPushPreferences } from '#lib/push/sync.svelte.ts';
	import { clock, startClock } from '#lib/state/clock.svelte.ts';
	import { activePlace, loadPlaces } from '#lib/state/places.svelte.ts';
	import { loadSettings, saveSettings } from '#lib/state/settings.svelte.ts';
	import { loadWeather, weather } from '#lib/state/weather.svelte.ts';
	import { skyAt } from '#lib/sky.ts';
	import TopBar from '#lib/ui/TopBar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const REFRESH_MS = 5 * 60 * 1000;

	let ready = $state(false);

	onMount(() => {
		void Promise.all([loadSettings(), loadPlaces()]).then(() => (ready = true));
		const stopClock = startClock();
		const refresh = () => {
			const place = activePlace();
			if (document.visibilityState === 'visible' && place) void loadWeather(place, i18n.language);
		};
		document.addEventListener('visibilitychange', refresh);
		window.addEventListener('online', refresh);
		// an app left open for hours would show an old forecast
		const timer = setInterval(refresh, REFRESH_MS);
		return () => {
			clearInterval(timer);
			window.removeEventListener('online', refresh);
			stopClock();
			document.removeEventListener('visibilitychange', refresh);
		};
	});

	$effect(() => {
		if (ready) void saveSettings();
	});

	$effect(() => {
		const sky = skyAt(weather.forecast, clock.now);
		if (sky) document.documentElement.dataset.sky = sky;
		else delete document.documentElement.dataset.sky;
	});

	watchPushPreferences();

	$effect(() => {
		const place = activePlace();
		if (ready && place) void loadWeather(place, i18n.language);
	});
</script>

<svelte:head>
	<title>mist</title>
</svelte:head>

{#if ready}
	<TopBar />
	{@render children()}
{/if}
