<script lang="ts">
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n/index.svelte.ts';
	import Icon from './Icon.svelte';

	let { title }: { title: string } = $props();
</script>

<!-- Same solid fixed bar as the main screen, which also keeps iOS 26's top blur away. -->
<header>
	<div class="bar">
		<a class="back press" href={resolve('/')} aria-label={t('nav.back')}><Icon name="back" /></a>
		<h1>{title}</h1>
	</div>
</header>

<style>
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
		gap: 6px;
		max-width: 640px;
		min-height: 40px;
		margin: 0 auto;
	}

	h1 {
		font-family: var(--font-brand);
		font-size: 1.3rem;
		font-weight: 700;
	}

	.back {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		color: var(--ink);
		transition: transform 0.25s var(--spring);
	}
</style>
