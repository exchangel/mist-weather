<script lang="ts">
	import { searchPlaces, type Place } from '#lib/api/geocoding.ts';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { addPlace, locateDevice } from '#lib/state/places.svelte.ts';
	import Icon from './Icon.svelte';

	let { onDone }: { onDone?: () => void } = $props();

	const DEBOUNCE_MS = 300;
	const MIN_CHARS = 2;

	let query = $state('');
	let results = $state<Place[]>([]);
	let message = $state('');
	let locating = $state(false);

	$effect(() => {
		const q = query.trim();
		if (q.length < MIN_CHARS) {
			results = [];
			message = '';
			return;
		}
		const controller = new AbortController();
		const search = async () => {
			try {
				results = await searchPlaces(q, i18n.language, controller.signal);
				message = results.length ? '' : t('places.noResults');
			} catch {
				if (!controller.signal.aborted) message = t('places.searchFailed');
			}
		};
		const timer = setTimeout(() => void search(), DEBOUNCE_MS);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	function pick(p: Place) {
		addPlace(p);
		query = '';
		onDone?.();
	}

	async function useLocation() {
		locating = true;
		const result = await locateDevice(true, i18n.language);
		locating = false;
		if (result === 'ok') onDone?.();
		else message = t(`places.locate.${result}`);
	}
</script>

<div class="search">
	<label class="visually-hidden" for="place-query">{t('places.search')}</label>
	<input
		id="place-query"
		type="search"
		placeholder={t('places.search')}
		autocomplete="off"
		bind:value={query}
	/>
	<button class="pill" onclick={useLocation} disabled={locating}>
		<Icon name="locate" size={18} />
		{locating ? t('places.locating') : t('places.useLocation')}
	</button>

	{#if results.length}
		<ul>
			{#each results as r (`${r.latitude},${r.longitude}`)}
				<li>
					<button onclick={() => pick(r)}>
						<strong>{r.name}</strong>
						<span class="faint">{[r.region, r.country].filter(Boolean).join(', ')}</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
	{#if message}<p class="muted" role="status">{message}</p>{/if}
</div>

<style>
	.search {
		display: grid;
		gap: 10px;
	}

	input {
		width: 100%;
		min-height: 44px;
		padding: 0 16px;
		border: 1px solid var(--glass-edge);
		border-radius: 999px;
		background: var(--field);
		box-shadow: inset 0 1px 3px rgb(0 40 80 / 0.12);
	}

	.pill {
		justify-self: start;
	}

	ul {
		display: grid;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	ul button {
		display: grid;
		width: 100%;
		padding: 10px 14px;
		border: 0;
		border-radius: var(--radius-inner);
		background: var(--band);
		text-align: left;
		cursor: pointer;
	}
</style>
