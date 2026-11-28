<script lang="ts">
	import { resolve } from '$app/paths';
	import { NORMAL_FIRST_YEAR, NORMAL_LAST_YEAR } from '#lib/api/archive.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { IMPRESSUM } from '#lib/legal.ts';
	import { licenseUrl, SCENE_PHOTOS } from '#lib/scenes.ts';
	import Icon from '#lib/ui/Icon.svelte';

	const METHODS = [
		'yesterday',
		'climate',
		'comfort',
		'humidity',
		'ice',
		'drying',
		'health'
	] as const;
</script>

<main>
	<header>
		<a class="back" href={resolve('/')} aria-label={t('nav.back')}><Icon name="back" /></a>
		<h1>{t('nav.about')}</h1>
	</header>

	<section class="glass tray">
		<p>{t('about.intro')}</p>
	</section>

	<section class="glass tray">
		<h2>{t('about.methodsTitle')}</h2>
		{#each METHODS as m (m)}
			<h3>{t(`about.methods.${m}.title`)}</h3>
			<p>{t(`about.methods.${m}.text`, { from: NORMAL_FIRST_YEAR, to: NORMAL_LAST_YEAR })}</p>
		{/each}
	</section>

	<section class="glass tray">
		<h2>{t('about.limitsTitle')}</h2>
		<p>{t('about.limits')}</p>
	</section>

	<section class="glass tray">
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

	<section class="glass tray" id="photos">
		<h2>{t('about.photosTitle')}</h2>
		<p class="faint">{t('about.photosNote')}</p>
		<ul>
			{#each Object.values(SCENE_PHOTOS) as photo (photo.source)}
				<li>
					<a href={photo.source} target="_blank" rel="external noopener">{photo.author}</a>,
					{#if licenseUrl(photo.license)}
						<a href={licenseUrl(photo.license)} target="_blank" rel="external noopener">
							{photo.license}
						</a>
					{:else}
						{photo.license}
					{/if}
				</li>
			{/each}
		</ul>
	</section>

	<section class="glass tray" id="privacy">
		<h2>{t('about.privacyTitle')}</h2>
		<p>{t('about.privacy.device')}</p>
		<p>{t('about.privacy.requests')}</p>
		<p>{t('about.privacy.push')}</p>
		<p>{t('about.privacy.none')}</p>
	</section>

	{#if IMPRESSUM}
		<section class="glass tray" id="impressum">
			<h2>Impressum</h2>
			<address>
				{IMPRESSUM.name}<br />
				{#each IMPRESSUM.address as line (line)}{line}<br />{/each}
				<a href="mailto:{IMPRESSUM.email}">{IMPRESSUM.email}</a>
			</address>
		</section>
	{/if}
</main>

<style>
	main {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 14px;
		max-width: 640px;
		margin: 0 auto;
		padding: max(env(safe-area-inset-top), 12px) var(--gutter)
			calc(env(safe-area-inset-bottom) + 32px);
	}

	header {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	h1 {
		font-size: 1.25rem;
	}

	h3 {
		margin-top: 6px;
		font-size: 1rem;
	}

	.back {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		color: var(--ink);
	}

	.tray {
		display: grid;
		gap: 8px;
		padding: 16px 18px;
		line-height: 1.55;
	}

	p {
		max-width: 68ch;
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
