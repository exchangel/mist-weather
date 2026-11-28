<script lang="ts">
	import type { Condition } from '#lib/insights/condition.ts';

	let { condition }: { condition: Condition } = $props();
</script>

<!-- Seasonal artwork can hook into data-condition; the base layer is pure gradient. -->
<div class="scene" data-condition={condition} aria-hidden="true">
	<div class="aurora"></div>
	<svg class="flake" viewBox="-50 -50 100 100">
		{#each [0, 60, 120] as angle (angle)}
			<g transform="rotate({angle})">
				<line x1="0" y1="-44" x2="0" y2="44" />
				<line x1="0" y1="-30" x2="-10" y2="-40" />
				<line x1="0" y1="-30" x2="10" y2="-40" />
				<line x1="0" y1="30" x2="-10" y2="40" />
				<line x1="0" y1="30" x2="10" y2="40" />
			</g>
		{/each}
	</svg>
</div>

<style>
	.scene {
		position: fixed;
		inset: 0;
		z-index: -1;
		overflow: hidden;
		background: linear-gradient(180deg, var(--sky-top) 0%, var(--sky-mid) 48%, var(--sky-low) 100%);
	}

	.aurora {
		position: absolute;
		inset: -20% -10% 40% -10%;
		background:
			radial-gradient(ellipse 60% 50% at 18% 30%, var(--aurora-mint), transparent 70%),
			radial-gradient(ellipse 55% 45% at 82% 18%, var(--aurora-lilac), transparent 70%),
			radial-gradient(ellipse 70% 40% at 50% 60%, var(--aurora-cyan), transparent 70%);
		filter: blur(10px);
	}

	.flake {
		position: absolute;
		right: -60px;
		bottom: 12%;
		width: 260px;
		height: 260px;
		opacity: 0.35;
	}

	.flake line {
		stroke: var(--glass-edge);
		stroke-width: 2.5;
		stroke-linecap: round;
	}

	[data-condition='overcast'] .aurora,
	[data-condition='rain'] .aurora {
		opacity: 0.45;
		filter: blur(10px) grayscale(0.5);
	}

	[data-condition='rain'] {
		--sky-top: #a9c6d8;
	}

	[data-condition='snow'] .flake {
		opacity: 0.6;
	}

	/* Text colours follow the system theme, so night only changes the aurora, not the sky. */
	[data-condition='night'] .aurora {
		filter: blur(10px) hue-rotate(25deg) saturate(1.3);
	}
</style>
