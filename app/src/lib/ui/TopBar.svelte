<script lang="ts">
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { goToPage } from '#lib/state/pager.svelte.ts';
	import { weather } from '#lib/state/weather.svelte.ts';
	import Icon from './Icon.svelte';
	import PlaceSwitcher from './PlaceSwitcher.svelte';

	const alertCount = $derived(weather.alerts.length);
</script>

<header>
	<PlaceSwitcher />
	<nav>
		{#if alertCount > 0}
			<button
				class="badge"
				aria-label={t('alerts.badge', { count: alertCount })}
				onclick={() => goToPage('details', 'alerts')}
			>
				<Icon name="warning" size={18} />
				<span class="num">{alertCount}</span>
			</button>
		{/if}
		<a class="icon" href={resolve('/about')} aria-label={t('nav.about')}><Icon name="info" /></a>
		<a class="icon" href={resolve('/settings')} aria-label={t('nav.settings')}>
			<Icon name="settings" />
		</a>
	</nav>
</header>

<style>
	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
	}

	nav {
		display: flex;
		align-items: center;
		gap: 4px;
	}

	.icon {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 50%;
		color: var(--ink);
	}

	.badge {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		height: 32px;
		padding: 0 10px;
		border: 1px solid rgb(255 180 120 / 0.6);
		border-radius: 999px;
		background: var(--warn-bg);
		color: var(--warn);
		font-weight: 700;
		cursor: pointer;
	}
</style>
