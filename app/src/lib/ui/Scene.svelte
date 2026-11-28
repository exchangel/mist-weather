<script lang="ts">
	import { sceneStyle, type Scene } from '#lib/scenes.ts';

	let { scene }: { scene: Scene } = $props();

	const style = $derived(sceneStyle(scene));

	$effect(() => {
		const root = document.documentElement.style;
		root.setProperty('--glass-shade', String(style.glassShade));
		root.setProperty('--bar', style.bar);
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', style.bar);
	});
</script>

<div class="scene" style:background={style.background} aria-hidden="true"></div>

<style>
	/* Overshoots the viewport so no strip of page background shows under the home indicator. */
	.scene {
		position: fixed;
		inset: -120px 0;
		z-index: -1;
	}
</style>
