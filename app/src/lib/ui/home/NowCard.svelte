<script lang="ts">
	import { clock, degrees, number, signedDegrees } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { explainFeels } from '#lib/physics/feelsLike.ts';

	let {
		apparent,
		temperature,
		humidity,
		windSpeed,
		yesterdayApparent,
		yesterdayTime,
		timezone,
		changes
	}: {
		apparent: number;
		temperature: number;
		humidity: number;
		windSpeed: number;
		yesterdayApparent: number | null;
		yesterdayTime: number;
		timezone: string;
		/** other notable differences to yesterday, already worded. */
		changes: string | null;
	} = $props();

	const parts = $derived(explainFeels(temperature, apparent, humidity, windSpeed));

	function partLabel(kind: 'wind' | 'humidity', value: number): string {
		if (kind === 'wind') return t('home.parts.wind', { v: number(windSpeed) });
		return t(value < 0 ? 'home.parts.dry' : 'home.parts.humid');
	}

	const delta = $derived(
		yesterdayApparent === null ? null : Math.round(apparent - yesterdayApparent)
	);
</script>

<section class="card now">
	<div class="main">
		<span class="label">{t('home.feelsLike')}</span>
		<span class="big">{degrees(apparent)}</span>
	</div>
	<dl>
		<div>
			<dt>{t('home.air')}</dt>
			<dd>{degrees(temperature)}</dd>
		</div>
		{#if yesterdayApparent !== null}
			<div>
				<dt>{t('home.yesterdayAt', { time: clock(yesterdayTime, timezone) })}</dt>
				<dd>{t('home.felt', { value: degrees(yesterdayApparent) })}</dd>
			</div>
		{/if}
	</dl>
	{#if parts.length}
		<!-- air + each effect = felt, in whole degrees that match the numbers above. -->
		<div class="why" role="group" aria-label={t('home.why')}>
			<span class="term">
				<strong>{degrees(temperature)}</strong>
				<small>{t('home.parts.air')}</small>
			</span>
			{#each parts as p (p.kind)}
				<span class="term">
					<strong>{signedDegrees(p.degrees)}</strong>
					<small>{partLabel(p.kind, p.degrees)}</small>
				</span>
			{/each}
			<span class="term result">
				<strong>= {degrees(apparent)}</strong>
				<small>{t('home.parts.felt')}</small>
			</span>
		</div>
	{/if}
	{#if delta !== null}
		<p class="verdict">
			{delta === 0
				? t('home.feelsSame')
				: t(delta > 0 ? 'home.feelsWarmer' : 'home.feelsColder', { n: Math.abs(delta) })}
		</p>
	{/if}
	<p class="changes">{changes ?? t('changes.none')}</p>
</section>

<style>
	.now {
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 12px 20px;
		padding: 16px;
		background: var(--pastel);
	}

	.main {
		display: grid;
		gap: 4px;
	}

	.big {
		font-size: 72px;
	}

	dl {
		display: grid;
		gap: 6px;
		margin: 0;
		padding-left: 20px;
		border-left: var(--border);
	}

	.now dt,
	.term small {
		color: var(--ink);
	}

	.why,
	.verdict,
	.changes {
		grid-column: 1 / -1;
	}

	.why {
		display: flex;
		justify-content: space-between;
		gap: 10px;
		padding: 10px 0;
		border-block: 1px solid var(--ink);
	}

	.term {
		display: grid;
		line-height: 1.3;
	}

	.term small {
		font-size: 11px;
	}

	.result {
		text-align: right;
	}

	.verdict {
		font: 600 20px/1.2 var(--head);
		letter-spacing: -0.02em;
	}
</style>
