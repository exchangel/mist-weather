<script lang="ts" module>
	import { assets } from '$app/manifest';

	const FOLDER = 'scenes/';
	// Scene key -> URL, for whatever photos have been dropped into static/scenes.
	const FILES = new Map(
		assets
			.map((a) => (a.path as string).replace(/^\//, ''))
			.filter((p) => p.startsWith(FOLDER) && /\.(jpe?g|webp)$/.test(p))
			.map((p) => [p.slice(FOLDER.length).replace(/\.\w+$/, ''), `/${p}`])
	);
	const KEYS = new Set([...FILES.keys()].filter((k) => !k.endsWith('-wide')));

	// White text has to stay readable on the tinted pages, so the photo colour is pulled towards deep blue.
	const DEEP: [number, number, number] = [22, 78, 128];

	function mix(a: number[], b: number[], t: number): string {
		return `rgb(${a.map((v, i) => Math.round(v * (1 - t) + b[i] * t)).join(' ')})`;
	}

	/** Average colour of an image, read from a tiny downscaled copy. */
	function averageColour(src: string): Promise<number[]> {
		return new Promise((resolve, reject) => {
			const img = new Image();
			img.onload = () => {
				const canvas = document.createElement('canvas');
				canvas.width = canvas.height = 8;
				const ctx = canvas.getContext('2d')!;
				ctx.drawImage(img, 0, 0, 8, 8);
				const px = ctx.getImageData(0, 0, 8, 8).data;
				const sum = [0, 0, 0];
				for (let i = 0; i < px.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += px[i + c];
				resolve(sum.map((v) => v / (px.length / 4)));
			};
			img.onerror = reject;
			img.src = src;
		});
	}
</script>

<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { scenePhoto, type Scene } from '#lib/scenes.ts';

	let { scene, muted }: { scene: Scene; muted: boolean } = $props();

	const landscape = new MediaQuery('(orientation: landscape)');
	const key = $derived(scenePhoto(scene, KEYS));
	const src = $derived(
		key ? (landscape.current && FILES.get(`${key}-wide`)) || FILES.get(key) : undefined
	);

	let tint = $state<string | null>(null);

	$effect(() => {
		if (!src) {
			tint = null;
			return;
		}
		let current = true;
		averageColour(src)
			.then((c) => {
				if (current) tint = `linear-gradient(180deg, ${mix(c, DEEP, 0.7)}, ${mix(c, DEEP, 0.45)})`;
			})
			.catch(() => (tint = null));
		return () => (current = false);
	});
</script>

<div class="scene" class:night={scene.daypart === 'night'} aria-hidden="true">
	<div class="tint" style:background={tint}></div>
	{#if src}
		<div class="photo" class:hidden={muted} style:background-image="url('{src}')"></div>
	{/if}
	<div class="flare"></div>
</div>

<style>
	.scene {
		position: fixed;
		inset: 0;
		z-index: -1;
		overflow: hidden;
	}

	.tint {
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, var(--sky-top), var(--sky-low));
		transition: background 0.6s ease;
	}

	.photo {
		position: absolute;
		inset: 0;
		background-position: center;
		background-size: cover;
		transition: opacity 0.5s ease;
	}

	/* A light veil keeps white text readable on bright photos. */
	.photo::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			180deg,
			rgb(0 40 80 / 0.25),
			rgb(0 40 80 / 0.05) 45%,
			rgb(0 40 80 / 0.25)
		);
	}

	/* The other pages keep the photo's colour but not its detail. */
	.photo.hidden {
		opacity: 0;
	}

	.flare {
		position: absolute;
		top: -140px;
		left: -140px;
		width: 460px;
		height: 460px;
		background: radial-gradient(
			circle,
			rgb(255 255 255 / 0.4) 0%,
			rgb(255 255 255 / 0.12) 24%,
			transparent 60%
		);
		pointer-events: none;
	}

	.night .flare {
		opacity: 0.25;
	}
</style>
