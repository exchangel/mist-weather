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
		/** Other notable differences to yesterday, already worded. */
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

<section class="glass now">
	<div class="main">
		<span class="label">{t('home.feelsLike')}</span>
		<span class="value num">{degrees(apparent)}</span>
	</div>
	<dl>
		<div>
			<dt>{t('home.air')}</dt>
			<dd class="num">{degrees(temperature)}</dd>
		</div>
		{#if yesterdayApparent !== null}
			<div>
				<dt>{t('home.yesterdayAt', { time: clock(yesterdayTime, timezone) })}</dt>
				<dd class="num">{t('home.felt', { value: degrees(yesterdayApparent) })}</dd>
			</div>
		{/if}
	</dl>
	{#if parts.length}
		<!-- Air + each effect = felt, in whole degrees that match the numbers above. -->
		<div class="why" role="group" aria-label={t('home.why')}>
			<span class="term">
				<strong class="num">{degrees(temperature)}</strong>
				<small>{t('home.parts.air')}</small>
			</span>
			{#each parts as p (p.kind)}
				<span class="term">
					<strong class="num">{signedDegrees(p.degrees)}</strong>
					<small>{partLabel(p.kind, p.degrees)}</small>
				</span>
			{/each}
			<span class="term result">
				<strong class="num">= {degrees(apparent)}</strong>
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
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: 4px 20px;
		padding: 16px 18px;
	}

	.main {
		display: grid;
	}

	.label {
		color: var(--ink-soft);
	}

	.value {
		font-size: 4.2rem;
		font-weight: 300;
		line-height: 1;
		letter-spacing: -0.03em;
	}

	dl {
		display: grid;
		gap: 8px;
		margin: 0;
		padding-left: 18px;
		border-left: 1px solid var(--hairline);
	}

	dt {
		color: var(--ink-faint);
		font-size: 0.88rem;
	}

	dd {
		margin: 0;
		font-size: 1.15rem;
		font-weight: 600;
	}

	.why {
		grid-column: 1 / -1;
		display: flex;
		justify-content: space-between;
		gap: 10px;
		margin-top: 10px;
		padding: 10px 12px;
		border-radius: var(--radius-inner);
		background: rgb(255 255 255 / 0.1);
	}

	.term {
		display: grid;
		line-height: 1.15;
	}

	.term strong {
		font-size: 1.1rem;
		font-weight: 600;
	}

	.term small {
		color: var(--ink-faint);
		font-size: 0.8rem;
	}

	.result {
		text-align: right;
	}

	.verdict {
		grid-column: 1 / -1;
		margin-top: 8px;
		padding-top: 10px;
		border-top: 1px solid var(--hairline);
		font-size: 1.1rem;
		font-weight: 600;
	}

	.changes {
		grid-column: 1 / -1;
		color: var(--ink-soft);
	}
</style>
