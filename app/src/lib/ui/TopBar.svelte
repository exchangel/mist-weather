<script lang="ts">
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { goToPage } from '#lib/state/pager.svelte.ts';
	import { weather } from '#lib/state/weather.svelte.ts';
	import Bubble from './Bubble.svelte';
	import PlaceSwitcher from './PlaceSwitcher.svelte';

	const alertCount = $derived(weather.alerts.length);
</script>

<header>
	<!-- The app name doubles as the way to the about page. -->
	<a class="brand press" href={resolve('/about')} aria-label={t('nav.about')}>
		<img src="/icon.svg" alt="" width="30" height="30" />
		<span class="name">mist</span>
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
	header {
		display: flex;
		align-items: center;
		gap: 8px;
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

	.brand img {
		border-radius: 50%;
		box-shadow: 0 2px 6px rgb(0 40 80 / 0.3);
	}

	.name {
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: -0.01em;
	}

	nav {
		display: flex;
		flex: none;
		gap: 6px;
		margin-left: auto;
	}
</style>
