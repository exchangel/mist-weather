<script lang="ts">
	import type { Snippet } from 'svelte';
	import { tick } from 'svelte';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { clearPageRequest, pager, PAGES } from '#lib/state/pager.svelte.ts';

	let { pages }: { pages: Snippet[] } = $props();

	let track: HTMLDivElement;

	function scrollToPage(i: number) {
		track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
	}

	$effect(() => {
		const observer = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (e.isIntersecting) pager.current = Number((e.target as HTMLElement).dataset.index);
				}
			},
			{ root: track, threshold: 0.6 }
		);
		for (const el of track.children) observer.observe(el);
		return () => observer.disconnect();
	});

	$effect(() => {
		const request = pager.request;
		if (!request) return;
		clearPageRequest();
		scrollToPage(request.page);
		if (request.anchor) {
			void tick().then(() => {
				const el = document.getElementById(request.anchor!);
				el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
				el?.focus({ preventScroll: true });
			});
		}
	});
</script>

<div class="track" bind:this={track}>
	{#each pages as page, i (i)}
		<section class="page" data-index={i} aria-label={t(`pages.${PAGES[i]}`)}>
			<div class="column">{@render page()}</div>
		</section>
	{/each}
</div>

<nav class="dots glass" aria-label={t('pages.nav')}>
	{#each PAGES as name, i (name)}
		<button
			aria-label={t(`pages.${name}`)}
			aria-current={pager.current === i ? 'page' : undefined}
			onclick={() => scrollToPage(i)}
		></button>
	{/each}
</nav>

<style>
	.track {
		display: flex;
		height: 100dvh;
		overflow-x: auto;
		overflow-y: hidden;
		scroll-snap-type: x mandatory;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
	}

	.track::-webkit-scrollbar {
		display: none;
	}

	.page {
		flex: 0 0 100%;
		height: 100%;
		overflow-y: auto;
		scroll-snap-align: start;
		scroll-snap-stop: always;
		overscroll-behavior-y: contain;
	}

	.column {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 14px;
		max-width: 560px;
		margin: 0 auto;
		padding: calc(env(safe-area-inset-top) + 74px) var(--gutter)
			calc(env(safe-area-inset-bottom) + 72px);
	}

	.dots {
		position: fixed;
		left: 50%;
		bottom: calc(env(safe-area-inset-bottom) + 14px);
		display: flex;
		gap: 4px;
		padding: 6px 8px;
		border-radius: 999px;
		transform: translateX(-50%);
	}

	.dots button {
		width: 28px;
		height: 28px;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	.dots button::after {
		content: '';
		display: block;
		width: 8px;
		height: 8px;
		margin: auto;
		border-radius: 50%;
		background: var(--ink-faint);
		opacity: 0.5;
		transition:
			width 0.2s,
			opacity 0.2s;
	}

	.dots button[aria-current='page']::after {
		width: 20px;
		border-radius: 4px;
		background: var(--accent);
		opacity: 1;
	}
</style>
