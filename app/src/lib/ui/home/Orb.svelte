<script lang="ts">
	import { degrees, signedDegrees } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let {
		apparent,
		temperature,
		apparentDelta,
		temperatureDelta
	}: {
		apparent: number;
		temperature: number;
		apparentDelta: number | null;
		temperatureDelta: number | null;
	} = $props();

	function comparison(delta: number | null, key: 'feels' | 'is'): string {
		if (delta === null) return '';
		const d = Math.round(delta);
		if (d === 0) return t(`home.${key}Same`);
		return t(`home.${key}${d > 0 ? 'Warmer' : 'Colder'}`, { n: Math.abs(d) });
	}
</script>

<div class="hero">
	<div class="orb">
		<span class="label">{t('home.feelsLike')}</span>
		<span class="value num">{degrees(apparent)}</span>
	</div>
	<p class="delta">{comparison(apparentDelta, 'feels')}</p>
	<p class="actual muted">
		{t('home.actual', { value: degrees(temperature) })}
		{#if temperatureDelta !== null}
			<span class="faint">({signedDegrees(temperatureDelta)} {t('home.vsYesterday')})</span>
		{/if}
	</p>
</div>

<style>
	.hero {
		display: grid;
		justify-items: center;
		gap: 6px;
		padding: 8px 0 4px;
		text-align: center;
	}

	/* The one loud element: an Aero glass bubble holding the feels-like temperature. */
	.orb {
		position: relative;
		display: grid;
		place-content: center;
		width: min(64vw, 236px);
		aspect-ratio: 1;
		border-radius: 50%;
		background:
			radial-gradient(circle at 50% 120%, var(--aurora-cyan), transparent 60%),
			radial-gradient(circle at 30% 25%, var(--glass-shine), var(--glass) 60%);
		border: 1px solid var(--glass-edge);
		box-shadow:
			inset 0 -18px 40px rgb(43 179 214 / 0.25),
			inset 0 2px 0 var(--glass-shine),
			var(--glass-shadow);
		-webkit-backdrop-filter: blur(14px);
		backdrop-filter: blur(14px);
	}

	.orb::before {
		content: '';
		position: absolute;
		top: 6%;
		left: 17%;
		width: 66%;
		height: 38%;
		border-radius: 50%;
		background: linear-gradient(180deg, rgb(255 255 255 / 0.75), rgb(255 255 255 / 0));
		pointer-events: none;
	}

	.label {
		position: relative;
		color: var(--ink-soft);
		font-size: 0.95rem;
	}

	.value {
		position: relative;
		font-size: clamp(4.2rem, 22vw, 5.6rem);
		font-weight: 300;
		line-height: 1;
		letter-spacing: -0.03em;
	}

	.delta {
		font-size: 1.2rem;
		font-weight: 600;
	}

	@media (prefers-color-scheme: dark) {
		.orb::before {
			background: linear-gradient(180deg, rgb(200 235 255 / 0.22), rgb(200 235 255 / 0));
		}
	}

	@media (prefers-reduced-transparency: reduce) {
		.orb {
			background: var(--glass-solid);
			-webkit-backdrop-filter: none;
			backdrop-filter: none;
		}
	}
</style>
