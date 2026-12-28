<script lang="ts">
	import { NORMAL_FIRST_YEAR, NORMAL_LAST_YEAR } from '#lib/api/archive.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { IMPRESSUM } from '#lib/legal.ts';
	import MadeBy from '#lib/ui/MadeBy.svelte';

	const METHODS = [
		'yesterday',
		'feels',
		'climate',
		'comfort',
		'humidity',
		'ice',
		'drying',
		'health'
	] as const;
</script>

<main>
	<h1>{t('nav.about')}</h1>

	<section class="card">
		<p>{t('about.intro')}</p>
	</section>

	<section class="card">
		<h2>{t('about.methodsTitle')}</h2>
		<div>
			{#each METHODS as m (m)}
				<details>
					<summary>{t(`about.methods.${m}.title`)}</summary>
					<p>{t(`about.methods.${m}.text`, { from: NORMAL_FIRST_YEAR, to: NORMAL_LAST_YEAR })}</p>
				</details>
			{/each}
		</div>
	</section>

	<section class="card">
		<h2>{t('about.limitsTitle')}</h2>
		<p>{t('about.limits')}</p>
	</section>

	<section class="card">
		<h2>{t('about.sourcesTitle')}</h2>
		<ul>
			<li>
				<a href="https://open-meteo.com/" target="_blank" rel="external noopener">
					Open-Meteo.com
				</a>,
				{t('about.sources.openMeteo')}
				(<a
					href="https://creativecommons.org/licenses/by/4.0/"
					target="_blank"
					rel="external noopener"
				>
					CC BY 4.0
				</a>)
			</li>
			<li>{t('about.sources.era5')}</li>
			<li>{t('about.sources.cams')}</li>
			<li>
				{t('about.sources.dwd')}
				<a href="https://brightsky.dev/" target="_blank" rel="external noopener">Bright Sky</a>
			</li>
		</ul>
	</section>

	<section class="card" id="privacy">
		<h2>{t('about.privacyTitle')}</h2>
		<p>{t('about.privacy.device')}</p>
		<p>{t('about.privacy.requests')}</p>
		<p>{t('about.privacy.push')}</p>
		<p>{t('about.privacy.none')}</p>
	</section>

	{#if IMPRESSUM}
		<section class="card" id="impressum">
			<h2>Impressum</h2>
			<address>
				{IMPRESSUM.name}<br />
				{#each IMPRESSUM.address as line (line)}{line}<br />{/each}
				<a href="mailto:{IMPRESSUM.email}">{IMPRESSUM.email}</a>
			</address>
		</section>
	{/if}
	<MadeBy />
</main>

<style>
	details p {
		padding-bottom: 14px;
	}

	ul {
		display: grid;
		gap: 6px;
		margin: 0;
		padding-left: 1.2em;
	}

	address {
		font-style: normal;
	}
</style>
