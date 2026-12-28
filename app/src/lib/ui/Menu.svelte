<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { goToPage, pager, PAGES, type PageName } from '#lib/state/pager.svelte.ts';

	const home = $derived(page.route.id === '/');

	function open(name: PageName) {
		goToPage(name);
		if (!home) void goto(resolve('/'));
	}
</script>

{#snippet icon(name: PageName)}
	<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
		{#if name === 'home'}
			<circle cx="12" cy="12" r="4.2" /><path
				d="M12 3V5M12 19V21M3 12H5M19 12H21M5.6 5.6L7 7M17 17L18.4 18.4M5.6 18.4L7 17M17 7L18.4 5.6"
			/>
		{:else if name === 'humidity'}
			<path d="M12 3.5C16 8.5 18 11.4 18 14.4A6 6 0 0 1 6 14.4C6 11.4 8 8.5 12 3.5Z" />
		{:else}
			<path d="M4 6.5H20M4 12H20M4 17.5H14" />
		{/if}
	</svg>
{/snippet}

<div class="menu-bar">
	<nav class="menu" aria-label={t('pages.nav')}>
		{#each PAGES as name, i (name)}
			<button
				aria-current={home && pager.current === i ? 'page' : undefined}
				onclick={() => open(name)}
			>
				{@render icon(name)}
				{t(`pages.${name}`)}
			</button>
		{/each}
		<a href={resolve('/settings')} aria-current={home ? undefined : 'page'}>
			<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
				<path d="M4 7H13M17 7H20M15 5V9M4 17H7M11 17H20M9 15V19" />
			</svg>
			{t('nav.settings')}
		</a>
	</nav>
</div>
