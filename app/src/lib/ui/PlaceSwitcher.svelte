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
		<ul id="place-list" class="places">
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
						{#if place.region && !place.gps}<span class="small">{place.region}</span>{/if}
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
		min-width: 0;
		padding-left: 10px;
		border-left: 1px solid var(--line);
	}

	.current {
		display: flex;
		align-items: center;
		gap: 4px;
		max-width: 100%;
		min-height: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: 600 18px/1.1 var(--head);
		letter-spacing: -0.02em;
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

	.chev.open {
		transform: rotate(180deg);
	}

	.places {
		position: absolute;
		top: calc(100% + 6px);
		left: 0;
		width: 260px;
		max-height: 60dvh;
		margin: 0;
		padding: 0;
		overflow-y: auto;
		list-style: none;
		border: var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}

	li + li {
		border-top: 1px solid var(--line);
	}

	li button,
	li a {
		display: flex;
		flex-direction: column;
		justify-content: center;
		width: 100%;
		min-height: 48px;
		padding: 8px 14px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	li button[aria-current='true'] {
		background: var(--pastel);
	}

	/* the list would run over the edge of a small phone */
	@media (max-width: 420px) {
		.places {
			position: fixed;
			top: calc(var(--bar) + 6px);
			left: var(--gutter);
			right: var(--gutter);
			width: auto;
		}
	}
</style>
