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
	<!-- The app name doubles as the way to the about page. -->
	<a class="brand press" href={resolve('/about')} aria-label={t('nav.about')}>
		<Logo />
	</a>
	<PlaceSwitcher />
	<nav>
		<Bubble
			glyph="warning"
			glow={alertCount > 0}
			label={alertCount > 0 ? t('alerts.badge', { count: alertCount }) : t('alerts.none')}
			onclick={() => goToPage('details', 'alerts')}
		>
			{#if alertCount > 0}<span class="num">{alertCount}</span>{/if}
		</Bubble>
		<Bubble glyph="settings" label={t('nav.settings')} href={resolve('/settings')} />
	</nav>
</header>

<style>
	/* Its own frosted strip keeps the controls visible on light skies; lifted above the cards
	   so nothing on the page can sit over it and swallow taps. */
	header {
		position: relative;
		z-index: 20;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px 6px 6px 12px;
		border: 1px solid rgb(255 255 255 / 0.45);
		border-radius: 999px;
		background: rgb(18 70 120 / 0.3);
		-webkit-backdrop-filter: blur(12px);
		backdrop-filter: blur(12px);
	}

	.brand {
		display: flex;
		flex: none;
		align-items: center;
		gap: 6px;
		padding-right: 8px;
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
