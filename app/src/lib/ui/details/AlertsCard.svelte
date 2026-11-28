<script lang="ts">
	import type { OfficialAlert } from '#lib/api/alerts/index.ts';
	import { dayAndTime } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { alerts, timezone }: { alerts: OfficialAlert[]; timezone: string } = $props();
</script>

<section class="glass tray" id="alerts" tabindex="-1">
	<h2>{t('alerts.title')}</h2>
	{#each alerts as a (a.id)}
		<article class="alert" data-severity={a.severity}>
			<p class="level">{t(`alerts.severity.${a.severity}`)}</p>
			<h3>{a.headline}</h3>
			<p class="faint num">
				{t('alerts.valid', {
					from: dayAndTime(a.onset, timezone),
					to: Number.isFinite(a.expires)
						? dayAndTime(a.expires, timezone)
						: t('alerts.untilFurther')
				})}
			</p>
			<p class="text">{a.description}</p>
			{#if a.instruction}<p class="text muted">{a.instruction}</p>{/if}
			<p class="faint">{t('alerts.source', { source: a.source })}</p>
		</article>
	{/each}
</section>

<style>
	.tray {
		display: grid;
		gap: 12px;
		padding: 14px 16px;
		scroll-margin-top: 16px;
	}

	.alert {
		display: grid;
		gap: 6px;
		padding: 12px 14px;
		border-left: 4px solid var(--warn);
		border-radius: var(--radius-inner);
		background: var(--warn-bg);
	}

	.alert[data-severity='minor'] {
		border-left-color: #d9a400;
	}

	.alert[data-severity='severe'],
	.alert[data-severity='extreme'] {
		border-left-color: #c0262d;
	}

	.level {
		font-weight: 700;
		color: var(--warn);
	}

	h3 {
		font-size: 1rem;
	}

	.text {
		white-space: pre-line;
	}
</style>
