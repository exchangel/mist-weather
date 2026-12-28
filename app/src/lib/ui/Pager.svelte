<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onMount, tick } from 'svelte';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { clearPageRequest, pager, PAGES } from '#lib/state/pager.svelte.ts';
	import MadeBy from './MadeBy.svelte';

	let { pages }: { pages: Snippet[] } = $props();

	let track: HTMLDivElement;

	function scrollToPage(i: number, smooth = true) {
		track.scrollTo({ left: i * track.clientWidth, behavior: smooth ? 'smooth' : 'instant' });
	}

	// back from the settings: open the page that was open before
	onMount(() => scrollToPage(pager.current, false));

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
			<div class="column">
				{@render page()}
				<MadeBy />
			</div>
		</section>
	{/each}
</div>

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

	/* one column on a phone, two or three next to each other on a wide screen */
	.column {
		columns: 3 340px;
		column-gap: 14px;
		max-width: 1240px;
		margin: 0 auto;
		padding: calc(var(--bar) + 16px) var(--gutter)
			calc(var(--menu) + env(safe-area-inset-bottom) + 14px);
	}

	.column > :global(*) {
		margin-bottom: 14px;
		break-inside: avoid;
	}

	.column > :global(h1),
	.column > :global(p),
	.column > :global(.made) {
		column-span: all;
	}
</style>
