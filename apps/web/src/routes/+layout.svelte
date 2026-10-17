<script lang="ts">
	import '@fontsource/dm-sans/400.css';
	import '@fontsource/dm-sans/500.css';
	import '@fontsource/dm-sans/700.css';
	import '@fontsource/dm-serif-display/400.css';
	import '#lib/design/tokens.css';
	import { asset, resolve } from '$app/paths';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import AppRahmen from '#lib/components/AppRahmen.svelte';
	import { sitzung } from '#lib/demo/sitzung.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Sanfte Seitenübergänge, wo der Browser View Transitions kann.
	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		return new Promise((fertig) => {
			document.startViewTransition(async () => {
				fertig();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={asset('icons/favicon.png')} />
	<link rel="apple-touch-icon" href={asset('icons/apple-touch-icon.png')} />
	<link rel="manifest" href={asset('manifest.webmanifest')} />
	<meta name="theme-color" content="#0b4a50" />
	<title>Jungschar-Hub</title>
</svelte:head>

{#if page.route.id === '/anmelden'}
	{@render children()}
{:else if !sitzung.angemeldet}
	<!--
		Ohne Anmeldung erreichbar ist nur /hilfe (Wächter in +layout.ts). Ohne
		Anmeldung macht der volle Rahmen (Rollen-Umschalter, Abmelden, Konto)
		keinen Sinn und zeigt sonst eine veraltete Identität (K-2, Review Task 2).
	-->
	<main id="inhalt" class="schlank" tabindex="-1">
		{@render children()}
		<a class="zur-anmeldung" href={resolve('/anmelden')}>Zur Anmeldung</a>
	</main>
{:else}
	<AppRahmen>
		{@render children()}
	</AppRahmen>
{/if}

<style>
	.schlank {
		min-height: 100vh;
		min-height: 100dvh;
		max-width: 1180px;
		margin: 0 auto;
		padding: 16px 16px 32px;
		display: flex;
		flex-direction: column;
		gap: 24px;
		background: var(--hintergrund);
		outline: none;
	}
	.zur-anmeldung {
		align-self: center;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 0 22px;
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--akzent);
		font-weight: 700;
		text-decoration: none;
	}
	.zur-anmeldung:hover {
		background: var(--farbe-petrol-100);
	}
	@media (min-width: 960px) {
		.schlank {
			padding: 32px 40px 48px;
		}
	}
</style>
