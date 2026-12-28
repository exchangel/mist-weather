<script lang="ts">
	import type { OfficialAlert } from '#lib/api/alerts/index.ts';
	import { dayAndTime } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { alerts, timezone }: { alerts: OfficialAlert[]; timezone: string } = $props();
</script>

<section class="card" id="alerts" tabindex="-1">
	<h2>{t('alerts.title')}</h2>
	{#each alerts as a (a.id)}
		<!-- most warnings are minor; the headline is enough until someone wants the full text. -->
		<details class="alert" data-severity={a.severity}>
			<summary>
				<span class="head">
					<span class="level">{t(`alerts.severity.${a.severity}`)}</span>
					<span class="headline">{a.headline}</span>
					<span class="small">
						{t('alerts.valid', {
							from: dayAndTime(a.onset, timezone),
							to: Number.isFinite(a.expires)
								? dayAndTime(a.expires, timezone)
								: t('alerts.untilFurther')
						})}
					</span>
				</span>
			</summary>
			<p class="text">{a.description}</p>
			{#if a.instruction}<p class="text muted">{a.instruction}</p>{/if}
			<p class="small">{t('alerts.source', { source: a.source })}</p>
		</details>
	{/each}
</section>

<style>
	.card {
		gap: 0;
	}

	.card h2 {
		margin-bottom: 10px;
	}

	.head {
		display: grid;
		gap: 2px;
		padding: 4px 0;
	}

	.level {
		color: var(--warn);
		font-weight: 500;
	}

	.alert[data-severity='minor'] .level {
		color: var(--ink-soft);
	}

	.headline {
		font-size: 14px;
		font-weight: 500;
	}

	.text {
		padding-bottom: 10px;
		white-space: pre-line;
	}

	details > .small {
		padding-bottom: 12px;
	}
</style>
