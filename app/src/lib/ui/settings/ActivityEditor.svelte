<script lang="ts">
	import { NOTIFY_LEAD_MINUTES, type Activity } from '#lib/activities.ts';
	import { weekdayNames } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let {
		activity,
		onSave,
		onCancel
	}: { activity: Activity; onSave: (a: Activity) => void; onCancel: () => void } = $props();

	// edit a copy so cancelling leaves the saved activity untouched.
	// svelte-ignore state_referenced_locally
	let draft = $state(structuredClone($state.snapshot(activity)));
	const valid = $derived(
		draft.label.trim().length > 0 && draft.days.length > 0 && draft.start !== draft.end
	);

	function toggleDay(d: number) {
		draft.days = draft.days.includes(d)
			? draft.days.filter((x) => x !== d)
			: [...draft.days, d].sort();
	}
</script>

<form
	class="editor"
	onsubmit={(e) => {
		e.preventDefault();
		if (valid) onSave({ ...draft, label: draft.label.trim() });
	}}
>
	<label>
		<span>{t('activities.label')}</span>
		<input
			bind:value={draft.label}
			placeholder={t('activities.labelHint')}
			maxlength="30"
			required
		/>
	</label>

	<fieldset>
		<legend>{t('activities.days')}</legend>
		<div class="days">
			{#each weekdayNames() as name, d (d)}
				<button
					type="button"
					class="day"
					aria-pressed={draft.days.includes(d)}
					onclick={() => toggleDay(d)}
				>
					{name}
				</button>
			{/each}
		</div>
	</fieldset>

	<div class="times">
		<label>
			<span>{t('activities.start')}</span>
			<input type="time" bind:value={draft.start} required />
		</label>
		<label>
			<span>{t('activities.end')}</span>
			<input type="time" bind:value={draft.end} required />
		</label>
	</div>

	<label>
		<span>{t('activities.notify')}</span>
		<select bind:value={draft.notify}>
			<option value="off">{t('activities.notifyOff')}</option>
			<option value="before">{t('activities.notifyBefore')}</option>
			<option value="evening">{t('activities.notifyEvening')}</option>
		</select>
	</label>
	{#if draft.notify === 'before'}
		<label>
			<span>{t('activities.lead')}</span>
			<select bind:value={draft.minutesBefore}>
				{#each NOTIFY_LEAD_MINUTES as m (m)}
					<option value={m}>{t('activities.minutesBefore', { m })}</option>
				{/each}
			</select>
		</label>
	{:else if draft.notify === 'evening'}
		<label>
			<span>{t('activities.eveningAt')}</span>
			<input type="time" bind:value={draft.eveningTime} />
		</label>
	{/if}

	<div class="actions">
		<button type="button" class="btn ghost" onclick={onCancel}>{t('common.cancel')}</button>
		<button type="submit" class="btn" disabled={!valid}>{t('common.save')}</button>
	</div>
</form>

<style>
	.editor {
		display: grid;
		gap: 12px;
	}

	label {
		display: grid;
		gap: 4px;
	}

	label > span,
	legend {
		color: var(--ink-soft);
		font-size: 13px;
	}

	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
	}

	.days {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		margin-top: 4px;
		border: var(--border);
		border-radius: var(--radius);
		overflow: hidden;
	}

	.day {
		min-height: 44px;
		padding: 0;
		border: 0;
		background: var(--surface);
		color: inherit;
		font: 500 12px/1 var(--text);
		cursor: pointer;
	}

	.day + .day {
		border-left: 1px solid var(--line);
	}

	.day[aria-pressed='true'] {
		background: var(--pastel);
	}

	.times {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}
</style>
