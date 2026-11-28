<script lang="ts">
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { activePlace, placeName, places, selectPlace } from '#lib/state/places.svelte.ts';

	let open = $state(false);
	const active = $derived(activePlace());
</script>

<div class="switcher">
	<button
		class="current"
		aria-expanded={open}
		aria-controls="place-list"
		onclick={() => (open = !open)}
	>
		<span>{active ? placeName(active) : ''}</span>
		<svg class="chev" class:open viewBox="0 0 24 24" aria-hidden="true">
			<path d="m6 9 6 6 6-6" />
		</svg>
	</button>

	{#if open}
		<ul id="place-list" class="glass list">
			{#each places.list as place (place.id)}
				<li>
					<button
						aria-current={place.id === active?.id}
						onclick={() => {
							selectPlace(place.id);
							open = false;
						}}
					>
						{placeName(place)}
						{#if place.region && !place.gps}<span class="faint">{place.region}</span>{/if}
					</button>
				</li>
			{/each}
			<li><a href={resolve('/settings#places')}>{t('places.manage')}</a></li>
		</ul>
	{/if}
</div>

<style>
	.switcher {
		position: relative;
		flex: 1;
		min-width: 0;
	}

	.current {
		display: flex;
		align-items: center;
		gap: 6px;
		max-width: 100%;
		padding: 6px 4px;
		border: 0;
		background: none;
		font-family: var(--font-brand);
		font-size: 1.3rem;
		font-weight: 700;
		line-height: 1;
		text-shadow: inherit;
		cursor: pointer;
	}

	.current span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	svg {
		flex: none;
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}

	.chev {
		transition: transform 0.2s;
	}

	.chev.open {
		transform: rotate(180deg);
	}

	.list {
		position: absolute;
		z-index: 10;
		top: calc(100% + 6px);
		left: 0;
		min-width: 240px;
		margin: 0;
		padding: 8px;
		list-style: none;
		border: 1px solid var(--glass-edge);
		border-radius: var(--radius-inner);
		background: var(--glass-solid);
		box-shadow: var(--glass-shadow);
	}

	.list button,
	.list a {
		display: flex;
		flex-direction: column;
		width: 100%;
		padding: 10px 12px;
		border: 0;
		border-radius: 10px;
		background: none;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}

	.list button[aria-current='true'] {
		background: var(--band);
		font-weight: 600;
	}
</style>
