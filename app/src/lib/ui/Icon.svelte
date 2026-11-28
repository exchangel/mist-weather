<script lang="ts" module>
	const PATHS = {
		info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-5M12 8h.01',
		settings: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',
		warning: 'M12 3 2 20h20L12 3zM12 10v4M12 17h.01',
		back: 'M15 5l-7 7 7 7',
		close: 'M6 6l12 12M18 6 6 18',
		plus: 'M12 5v14M5 12h14',
		locate: 'M12 2 4 20l8-4 8 4z',
		trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
		edit: 'M4 20h4L19 9l-4-4L4 16v4z'
	} as const;

	export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
	let { name, size = 20 }: { name: IconName; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
	<path d={PATHS[name]} />
</svg>

<style>
	svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
