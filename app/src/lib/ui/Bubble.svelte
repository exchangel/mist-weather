<script lang="ts" module>
	export type BubbleGlyph = 'settings' | 'warning';
</script>

<script lang="ts">
	import type { ResolvedPathname } from '$app/types';
	import type { Snippet } from 'svelte';

	let {
		glyph,
		label,
		href,
		glow = false,
		onclick,
		children
	}: {
		glyph: BubbleGlyph;
		label: string;
		href?: ResolvedPathname;
		glow?: boolean;
		onclick?: () => void;
		children?: Snippet;
	} = $props();

	const TEETH = [0, 45, 90, 135, 180, 225, 270, 315];
</script>

{#snippet icon()}
	<svg viewBox="0 0 24 24" aria-hidden="true">
		{#if glyph === 'settings'}
			{#each TEETH as a (a)}
				<rect x="10.4" y="2.6" width="3.2" height="4.4" rx="1" transform="rotate({a} 12 12)" />
			{/each}
			<circle cx="12" cy="12" r="6.6" />
			<circle class="hole" cx="12" cy="12" r="2.6" />
		{:else}
			<path
				d="M12 3.2c.6 0 1.1.3 1.4.8l7.6 13.6c.6 1.1-.2 2.4-1.4 2.4H4.4c-1.2 0-2-1.3-1.4-2.4L10.6 4c.3-.5.8-.8 1.4-.8z"
			/>
			<rect class="hole" x="11" y="8.4" width="2" height="6" rx="1" />
			<circle class="hole" cx="12" cy="16.9" r="1.2" />
		{/if}
	</svg>
	{@render children?.()}
{/snippet}

{#if href}
	<a class="bubble press" {href} aria-label={label}>{@render icon()}</a>
{:else}
	<button class="bubble press" class:glow aria-label={label} {onclick}>{@render icon()}</button>
{/if}

<style>
	/* A glossy glass marble: blue body, bright rim, white highlight on top. */
	.bubble {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		min-width: 40px;
		height: 40px;
		padding: 0 9px;
		border: 1px solid rgb(255 255 255 / 0.85);
		border-radius: 999px;
		background:
			radial-gradient(ellipse 80% 55% at 50% 8%, rgb(255 255 255 / 0.85), transparent 70%),
			radial-gradient(circle at 50% 120%, #7fe0ff, #1f88c9 60%, #0d5f9c);
		box-shadow:
			inset 0 -3px 6px rgb(0 40 90 / 0.35),
			0 3px 10px rgb(0 40 80 / 0.3);
		color: #fff;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
		transition:
			transform 0.25s var(--spring),
			box-shadow 0.3s;
	}

	.bubble:active {
		transform: scale(0.92);
	}

	svg {
		width: 20px;
		height: 20px;
		fill: #fff;
		filter: drop-shadow(0 1px 1px rgb(0 40 90 / 0.45));
	}

	.hole {
		fill: #1f88c9;
	}

	.glow {
		box-shadow:
			inset 0 -3px 6px rgb(0 40 90 / 0.35),
			0 0 0 3px rgb(255 255 255 / 0.35),
			0 0 18px 4px var(--warn-glow);
	}
</style>
