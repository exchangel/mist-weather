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
	</div>
</header>

<style>
	/* Fixed, full-width frosted bar from the very top (under the status bar), like an iOS
	   navigation bar: content scrolls softly underneath and it stays on every page. */
	header {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 30;
		padding: calc(env(safe-area-inset-top) + 6px) var(--gutter) 8px;
		border-bottom: 1px solid rgb(255 255 255 / 0.28);
		background: rgb(18 70 120 / 0.32);
		-webkit-backdrop-filter: blur(16px) saturate(140%);
		backdrop-filter: blur(16px) saturate(140%);
	}

	.bar {
		display: flex;
		align-items: center;
		gap: 10px;
		max-width: 560px;
		margin: 0 auto;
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
