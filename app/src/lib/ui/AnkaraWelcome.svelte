<script lang="ts" module>
	import { get, set } from 'idb-keyval';
	import { SvelteSet } from 'svelte/reactivity';

	const KEY = 'easter:ankara';
	// Shown once per place, ever: closing it is remembered across launches.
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
			class="glass card"
			role="dialog"
			aria-modal="true"
			aria-labelledby="ankara-title"
			tabindex="-1"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.key === 'Escape' && close()}
		>
			<button class="close" aria-label={t('common.close')} onclick={close}>×</button>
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
		background: rgb(0 20 40 / 0.35);
	}

	.card {
		display: grid;
		justify-items: center;
		gap: 14px;
		width: min(100%, 320px);
		padding: 28px 20px 22px;
		background: var(--bar);
	}

	/* The photo is deliberately low resolution; keep its pixels crisp when scaled up. */
	img {
		width: 256px;
		height: auto;
		border-radius: 12px;
		image-rendering: pixelated;
	}

	h2 {
		font-family: var(--font-brand);
		font-size: 1.3rem;
		text-align: center;
	}

	.close {
		position: absolute;
		top: 8px;
		right: 10px;
		width: 36px;
		height: 36px;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.18);
		font-size: 1.4rem;
		line-height: 1;
		cursor: pointer;
	}
</style>
