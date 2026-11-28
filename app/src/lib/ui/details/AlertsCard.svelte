<script lang="ts">
	import type { OfficialAlert } from '#lib/api/alerts/index.ts';
	import { dayAndTime } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { alerts, timezone }: { alerts: OfficialAlert[]; timezone: string } = $props();
</script>

<section class="glass tray" id="alerts" tabindex="-1">
	<h2>{t('alerts.title')}</h2>
	{#each alerts as a (a.id)}
		<!-- Most warnings are minor; the headline is enough until someone wants the full text. -->
		<details class="alert" data-severity={a.severity}>
			<summary>
				<span class="level">{t(`alerts.severity.${a.severity}`)}</span>
				<span class="headline">{a.headline}</span>
				<span class="faint num">
					{t('alerts.valid', {
						from: dayAndTime(a.onset, timezone),
						to: Number.isFinite(a.expires)
							? dayAndTime(a.expires, timezone)
							: t('alerts.untilFurther')
					})}
				</span>
			</summary>
			<p class="text">{a.description}</p>
			{#if a.instruction}<p class="text muted">{a.instruction}</p>{/if}
			<p class="faint">{t('alerts.source', { source: a.source })}</p>
		</details>
	{/each}
</section>

<style>
	.tray {
		display: grid;
		gap: 10px;
		padding: 14px 16px;
		scroll-margin-top: 16px;
	}

	.alert {
		border: 1px solid rgb(255 255 255 / 0.4);
		border-left: 4px solid var(--warn);
		border-radius: var(--radius-inner);
		background: rgb(255 255 255 / 0.12);
	}

	.alert[data-severity='severe'],
	.alert[data-severity='extreme'] {
		border-left-color: #ff8a7a;
	}

	summary {
		position: relative;
		display: grid;
		gap: 2px;
		padding: 10px 36px 10px 12px;
		list-style: none;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary::after {
		content: '';
		position: absolute;
		top: 16px;
		right: 14px;
		width: 8px;
		height: 8px;
		border-right: 2px solid currentColor;
		border-bottom: 2px solid currentColor;
		transform: rotate(45deg);
		transition: transform 0.25s var(--spring);
	}

	details[open] summary::after {
		transform: rotate(225deg);
	}

	.level {
		color: var(--warn);
		font-size: 0.85rem;
		font-weight: 700;
	}

	.headline {
		font-weight: 600;
	}

	.text {
		padding: 0 12px 8px;
		white-space: pre-line;
	}

	details > .faint {
		padding: 0 12px 10px;
	}
</style>
