<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Activity } from '#lib/activities.ts';
	import { hasAlertFeed, SEVERITIES } from '#lib/api/alerts/index.ts';
	import { weekdayNames } from '#lib/format.ts';
	import { LANGUAGES, t, type Language } from '#lib/i18n/index.svelte.ts';
	import { disablePush, enablePush, pushSupport } from '#lib/push/client.ts';
	import { pushPreferences } from '#lib/push/sync.svelte.ts';
	import {
		activePlace,
		placeName,
		places,
		removePlace,
		renamePlace,
		selectPlace
	} from '#lib/state/places.svelte.ts';
	import { applyLanguage, settings } from '#lib/state/settings.svelte.ts';
	import Icon from '#lib/ui/Icon.svelte';
	import MadeBy from '#lib/ui/MadeBy.svelte';
	import PlaceSearch from '#lib/ui/PlaceSearch.svelte';
	import ActivityEditor from '#lib/ui/settings/ActivityEditor.svelte';

	const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', de: 'Deutsch', tr: 'Türkçe' };

	let adding = $state(false);
	let renaming = $state<string | null>(null);
	let renameValue = $state('');
	let editing = $state<Activity | null>(null);
	let pushBusy = $state(false);
	let pushError = $state('');

	const support = pushSupport();
	const place = $derived(activePlace());

	function setLanguage(value: string) {
		settings.language = value === 'device' ? null : (value as Language);
		applyLanguage();
	}

	function newActivity(): Activity {
		return {
			id: crypto.randomUUID(),
			label: '',
			days: [],
			start: '07:00',
			end: '08:00',
			notify: 'off',
			minutesBefore: 60,
			eveningTime: '20:00'
		};
	}

	function saveActivity(a: Activity) {
		const i = settings.activities.findIndex((x) => x.id === a.id);
		if (i >= 0) settings.activities[i] = a;
		else settings.activities.push(a);
		editing = null;
	}

	async function togglePush() {
		pushBusy = true;
		pushError = '';
		try {
			if (settings.notifications) {
				await disablePush();
				settings.notifications = false;
			} else {
				const prefs = pushPreferences();
				if (!prefs) return;
				settings.notifications = await enablePush(prefs);
				if (!settings.notifications) pushError = t('notifications.denied');
			}
		} catch {
			pushError = t('notifications.failed');
		} finally {
			pushBusy = false;
		}
	}
</script>

<main>
	<h1>{t('nav.settings')}</h1>

	<section class="card">
		<h2>{t('settings.language')}</h2>
		<select
			value={settings.language ?? 'device'}
			onchange={(e) => setLanguage(e.currentTarget.value)}
			aria-label={t('settings.language')}
		>
			<option value="device">{t('settings.deviceLanguage')}</option>
			{#each LANGUAGES as lang (lang)}
				<option value={lang}>{LANGUAGE_NAMES[lang]}</option>
			{/each}
		</select>
	</section>

	<section class="card" id="places">
		<h2>{t('places.title')}</h2>
		<ul class="list">
			{#each places.list as p (p.id)}
				<li>
					{#if renaming === p.id}
						<form
							class="rename"
							onsubmit={(e) => {
								e.preventDefault();
								renamePlace(p.id, renameValue);
								renaming = null;
							}}
						>
							<input bind:value={renameValue} aria-label={t('places.rename')} maxlength="40" />
							<button class="btn ghost" type="submit">{t('common.save')}</button>
						</form>
					{:else}
						<label class="choice">
							<input
								type="radio"
								name="active-place"
								checked={p.id === place?.id}
								onchange={() => selectPlace(p.id)}
							/>
							<span>
								{placeName(p)}
								{#if p.region && !p.gps}<span class="small">{p.region}</span>{/if}
							</span>
						</label>
						<div class="row-actions">
							{#if !p.gps}
								<button
									class="icon-btn"
									aria-label={t('places.rename')}
									onclick={() => {
										renaming = p.id;
										renameValue = p.name;
									}}
								>
									<Icon name="edit" size={18} />
								</button>
							{/if}
							<button
								class="icon-btn"
								aria-label={t('places.remove')}
								onclick={() => removePlace(p.id)}
							>
								<Icon name="trash" size={18} />
							</button>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
		{#if adding}
			<PlaceSearch onDone={() => (adding = false)} />
		{:else}
			<button class="btn ghost" onclick={() => (adding = true)}>
				<Icon name="plus" size={18} />{t('places.add')}
			</button>
		{/if}
	</section>

	<section class="card">
		<h2>{t('settings.detailsPage')}</h2>
		<label class="toggle">
			<input type="checkbox" bind:checked={settings.showAllCards} />
			<span>{t('settings.showAllCards')}</span>
		</label>
		<p class="small">{t('settings.showAllCardsHint')}</p>
	</section>

	<section class="card" id="activities">
		<h2>{t('activities.title')}</h2>
		<p class="small">{t('activities.intro')}</p>
		<ul class="list">
			{#each settings.activities as a (a.id)}
				<li>
					{#if editing?.id === a.id}
						<ActivityEditor activity={a} onSave={saveActivity} onCancel={() => (editing = null)} />
					{:else}
						<div class="activity">
							<strong>{a.label}</strong>
							<span class="muted">
								{a.days.map((d) => weekdayNames()[d]).join(', ')}, {a.start}–{a.end}
							</span>
						</div>
						<div class="row-actions">
							<button
								class="icon-btn"
								aria-label={t('activities.edit')}
								onclick={() => (editing = a)}
							>
								<Icon name="edit" size={18} />
							</button>
							<button
								class="icon-btn"
								aria-label={t('activities.remove')}
								onclick={() =>
									(settings.activities = settings.activities.filter((x) => x.id !== a.id))}
							>
								<Icon name="trash" size={18} />
							</button>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
		{#if editing && !settings.activities.some((a) => a.id === editing?.id)}
			<ActivityEditor activity={editing} onSave={saveActivity} onCancel={() => (editing = null)} />
		{:else if !editing}
			<button class="btn ghost" onclick={() => (editing = newActivity())}>
				<Icon name="plus" size={18} />{t('activities.add')}
			</button>
		{/if}
	</section>

	<section class="card" id="notifications">
		<h2>{t('notifications.title')}</h2>
		{#if support === 'ready'}
			<p class="muted">{t('notifications.intro')}</p>
			<button
				class="btn"
				class:ghost={settings.notifications}
				onclick={togglePush}
				disabled={pushBusy}
			>
				{settings.notifications ? t('notifications.turnOff') : t('notifications.turnOn')}
			</button>
			{#if pushError}<p class="warn" role="alert">{pushError}</p>{/if}
			{#if hasAlertFeed(place?.countryCode)}
				<label>
					<span class="muted">{t('notifications.alertLevel')}</span>
					<select bind:value={settings.alertMinSeverity}>
						{#each SEVERITIES as s (s)}
							<option value={s}>{t(`alerts.severity.${s}`)}</option>
						{/each}
					</select>
				</label>
			{/if}
			<p class="small">{t('notifications.placeNote')}</p>
		{:else if support === 'needsInstall'}
			<p>{t('notifications.installIntro')}</p>
			<ol class="steps">
				<li>{t('notifications.installStep1')}</li>
				<li>{t('notifications.installStep2')}</li>
				<li>{t('notifications.installStep3')}</li>
			</ol>
		{:else if support === 'unsupported'}
			<p class="muted">{t('notifications.unsupported')}</p>
		{:else}
			<p class="muted">{t('notifications.unconfigured')}</p>
		{/if}
	</section>

	<p class="foot"><a href={resolve('/about')}>{t('nav.about')}</a></p>
	<MadeBy />
</main>

<style>
	.btn {
		justify-self: start;
		gap: 8px;
	}

	label {
		display: grid;
		gap: 4px;
	}

	.list li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		min-height: 52px;
		border-top: 1px solid var(--line);
	}

	.list li:has(form) {
		display: block;
		padding: 10px 0;
	}

	.choice {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 0 10px;
		min-width: 0;
		overflow-wrap: anywhere;
		cursor: pointer;
	}

	.choice input {
		flex: none;
		width: 18px;
		min-height: 0;
		height: 18px;
		margin: 0;
		accent-color: var(--accent);
	}

	.activity {
		display: grid;
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.row-actions {
		display: flex;
	}

	.rename {
		display: flex;
		gap: 8px;
	}

	.toggle {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
	}

	.steps {
		margin: 0;
		padding-left: 1.3em;
	}

	.warn {
		color: var(--warn);
	}
</style>
