<script lang="ts">
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { goToPage } from '#lib/state/pager.svelte.ts';
	import { activePlace } from '#lib/state/places.svelte.ts';
	import { weather } from '#lib/state/weather.svelte.ts';
	import Icon from './Icon.svelte';
	import Logo from './Logo.svelte';
	import Menu from './Menu.svelte';
	import PlaceSwitcher from './PlaceSwitcher.svelte';

	const alertCount = $derived(weather.alerts.length);
</script>

<header class="top">
	<a class="logo" href={resolve('/')} onclick={() => goToPage('home')}><Logo /></a>
	{#if activePlace()}
		<PlaceSwitcher />
		{#if alertCount > 0}
			<a
				class="alerts"
				href={resolve('/')}
				aria-label={t('alerts.badge', { count: alertCount })}
				onclick={() => goToPage('details', 'alerts')}
			>
				<Icon name="warning" size={18} />{alertCount}
			</a>
		{/if}
		<Menu />
	{/if}
	<span class="version">mi 0.1</span>
</header>

<style>
	/* fixed and opaque: ios blurs the top edge of home screen apps unless it finds
	   a solid fixed box there. */
	.top {
		position: fixed;
		inset: 0 0 auto;
		gap: 10px;
		height: var(--bar);
		padding-top: env(safe-area-inset-top);
	}

	.version {
		margin-left: auto;
	}

	.alerts {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 44px;
		color: var(--warn);
		font-weight: 500;
		text-decoration: none;
	}

	@media (min-width: 820px) {
		.version {
			margin-left: 8px;
		}
	}
</style>
