<script lang="ts">
	import { scenePhoto, type Scene } from '#lib/scenes.ts';

	let { scene, blurred }: { scene: Scene; blurred: boolean } = $props();

	const photo = $derived(scenePhoto(scene));
</script>

<div class="scene" class:blurred class:night={scene.daypart === 'night'} aria-hidden="true">
	{#if photo}
		<div class="photo" style:background-image="url('/scenes/{photo}.jpg')"></div>
	{/if}
	<div class="scrim"></div>
	<div class="flare"></div>
	<div class="bubbles">
		<i style="--x: 74%; --y: 86%; --s: 64px"></i>
		<i style="--x: 88%; --y: 80%; --s: 26px"></i>
		<i style="--x: 6%; --y: 90%; --s: 38px"></i>
	</div>
</div>

<style>
	.scene {
		position: fixed;
		inset: 0;
		z-index: -1;
		overflow: hidden;
		background: linear-gradient(180deg, var(--sky-top), var(--sky-low));
	}

	.photo {
		position: absolute;
		inset: -40px;
		background-position: center;
		background-size: cover;
		transition: filter 0.5s ease;
	}

	/* The other pages keep the mood of the photo but not its detail. */
	.blurred .photo {
		filter: blur(26px) saturate(1.25);
	}

	/* Keeps white text readable on bright skies without hiding the photo. */
	.scrim {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			180deg,
			rgb(0 40 80 / 0.28) 0%,
			rgb(0 40 80 / 0.08) 40%,
			rgb(0 40 80 / 0.3) 100%
		);
	}

	.night .scrim {
		background: rgb(0 15 40 / 0.35);
	}

	.flare {
		position: absolute;
		top: -120px;
		left: -120px;
		width: 420px;
		height: 420px;
		background: radial-gradient(
			circle,
			rgb(255 255 255 / 0.55) 0%,
			rgb(255 255 255 / 0.18) 22%,
			transparent 60%
		);
		pointer-events: none;
	}

	.night .flare,
	.blurred .flare {
		opacity: 0.3;
	}

	.bubbles i {
		position: absolute;
		left: var(--x);
		top: var(--y);
		width: var(--s);
		height: var(--s);
		border: 1px solid rgb(255 255 255 / 0.6);
		border-radius: 50%;
		background: radial-gradient(
			circle at 32% 28%,
			rgb(255 255 255 / 0.85) 0 8%,
			rgb(255 255 255 / 0.12) 30%,
			rgb(120 200 255 / 0.15) 70%,
			rgb(255 255 255 / 0.35) 100%
		);
	}

	.blurred .bubbles {
		opacity: 0;
	}
</style>
