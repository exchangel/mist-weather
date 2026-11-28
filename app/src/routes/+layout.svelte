<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { i18n } from '#lib/i18n/index.svelte.ts';
	import { watchPushPreferences } from '#lib/push/sync.svelte.ts';
	import { clock, startClock } from '#lib/state/clock.svelte.ts';
	import { activePlace, loadPlaces } from '#lib/state/places.svelte.ts';
	import { loadSettings, saveSettings } from '#lib/state/settings.svelte.ts';
	import { loadWeather, weather } from '#lib/state/weather.svelte.ts';
	import { sceneAt } from '#lib/scenes.ts';
	import { pager } from '#lib/state/pager.svelte.ts';
	import Scene from '#lib/ui/Scene.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let ready = $state(false);

	onMount(() => {
		void Promise.all([loadSettings(), loadPlaces()]).then(() => (ready = true));
		const stopClock = startClock();
		const refresh = () => {
			const place = activePlace();
			if (document.visibilityState === 'visible' && place) void loadWeather(place, i18n.language);
		};
		document.addEventListener('visibilitychange', refresh);
		return () => {
			stopClock();
			document.removeEventListener('visibilitychange', refresh);
		};
	});

	$effect(() => {
		if (ready) void saveSettings();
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

<Scene
	scene={sceneAt(weather.forecast, clock.now, activePlace()?.latitude ?? 50)}
	blurred={page.route.id !== '/' || pager.current > 0}
/>

{#if ready}
	{@render children()}
{/if}
