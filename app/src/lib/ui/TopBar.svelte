<script lang="ts">
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { goToPage } from '#lib/state/pager.svelte.ts';
	import { weather } from '#lib/state/weather.svelte.ts';
	import Bubble from './Bubble.svelte';
	import Logo from './Logo.svelte';
	import PlaceSwitcher from './PlaceSwitcher.svelte';

	const alertCount = $derived(weather.alerts.length);
</script>

<header>
	<div class="bar">
		<!-- The app name doubles as the way to the about page. -->
		<a class="brand press" href={resolve('/about')} aria-label={t('nav.about')}>
			<Logo />
		</a>
		<PlaceSwitcher />
		<nav>
			{#if alertCount > 0}
				<Bubble
					glyph="warning"
					label={t('alerts.badge', { count: alertCount })}
					onclick={() => goToPage('details', 'alerts')}
				>
					<span class="num">{alertCount}</span>
				</Bubble>
			{/if}
			<Bubble glyph="settings" label={t('nav.settings')} href={resolve('/settings')} />
		</nav>
	</div>
</header>

<style>
	/* Fixed, opaque bar covering the top edge. iOS 26 blurs the top of home-screen web apps
	   unless it finds a solid fixed box there, so this bar must stay opaque. */
	header {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 30;
		padding: calc(env(safe-area-inset-top) + 6px) var(--gutter) 8px;
		border-bottom: 1px solid rgb(255 255 255 / 0.2);
		background: var(--bar);
	}

	.bar {
		display: flex;
		align-items: center;
		gap: 10px;
		max-width: 560px;
		margin: 0 auto;
	}

	/* Name and place share one typeface and size so they read as one line: "mist | Ankara". */
	.brand {
		display: flex;
		flex: none;
		align-items: center;
		padding-right: 10px;
		border-right: 1px solid var(--hairline);
		color: inherit;
		text-decoration: none;
		transition: transform 0.25s var(--spring);
	}

	nav {
		display: flex;
		flex: none;
		gap: 6px;
		margin-left: auto;
	}
</style>
