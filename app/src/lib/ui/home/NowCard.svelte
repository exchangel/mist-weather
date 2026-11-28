<script lang="ts">
	import { clock, degrees } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let {
		apparent,
		temperature,
		yesterdayApparent,
		yesterdayTime,
		timezone,
		changes
	}: {
		apparent: number;
		temperature: number;
		yesterdayApparent: number | null;
		yesterdayTime: number;
		timezone: string;
		/** Other notable differences to yesterday, already worded. */
		changes: string | null;
	} = $props();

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
