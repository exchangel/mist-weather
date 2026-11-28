<script lang="ts">
	import { sceneStyle, type Scene } from '#lib/scenes.ts';

	let { scene }: { scene: Scene } = $props();

	const style = $derived(sceneStyle(scene));

	$effect(() => {
		document.documentElement.style.setProperty('--glass-tint', String(style.glassTint));
	});
</script>

<div class="scene" style:background={style.background} aria-hidden="true"></div>

<style>
	.scene {
		position: fixed;
		inset: 0;
		z-index: -1;
	}
</style>
