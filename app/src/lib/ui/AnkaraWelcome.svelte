<script lang="ts" module>
	import { get, set } from 'idb-keyval';
	import { SvelteSet } from 'svelte/reactivity';

	const KEY = 'easter:ankara';
	// shown once per place, ever: closing it is remembered across launches.
	const dismissed = new SvelteSet<string>();
	let loaded = $state(false);

	void get<string[]>(KEY)
		.then((ids) => ids?.forEach((id) => dismissed.add(id)))
		.catch(() => undefined)
		.finally(() => (loaded = true));
</script>

<script lang="ts">
	import { isAnkara } from '#lib/easter.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import Icon from './Icon.svelte';
	import type { SavedPlace } from '#lib/state/places.svelte.ts';

	let { place }: { place: SavedPlace } = $props();

	const open = $derived(loaded && isAnkara(place) && !dismissed.has(place.id));

	function close() {
		dismissed.add(place.id);
		void set(KEY, [...dismissed]).catch(() => undefined);
	}
</script>

{#if open}
	<div class="backdrop" role="presentation" onclick={close}>
		<div
			class="card welcome"
			role="dialog"
			aria-modal="true"
			aria-labelledby="ankara-title"
			tabindex="-1"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.key === 'Escape' && close()}
		>
			<button class="icon-btn close" aria-label={t('common.close')} onclick={close}>
				<Icon name="close" />
			</button>
			<img src="/easter/ankara.png" alt="" width="128" height="91" />
			<h2 id="ankara-title">{t('easter.ankara')}</h2>
		</div>
	</div>
{/if}

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: grid;
		place-items: center;
		padding: var(--gutter);
		background: rgb(0 0 0 / 0.4);
	}

	.welcome {
		position: relative;
		justify-items: center;
		gap: 14px;
		width: min(100%, 320px);
		padding: 44px 20px 22px;
		background: var(--pastel);
	}

	/* the photo is small on purpose, its pixels stay crisp when scaled up. */
	img {
		width: 256px;
		height: auto;
		border: var(--border);
		border-radius: var(--radius);
		image-rendering: pixelated;
	}

	.close {
		position: absolute;
		top: 0;
		right: 0;
	}
</style>
