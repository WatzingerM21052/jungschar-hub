<script lang="ts">
	import '@fontsource/dm-sans/400.css';
	import '@fontsource/dm-sans/500.css';
	import '@fontsource/dm-sans/700.css';
	import '@fontsource/dm-serif-display/400.css';
	import '#lib/design/tokens.css';
	import { asset } from '$app/paths';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import AppRahmen from '#lib/components/AppRahmen.svelte';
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
{:else}
	<AppRahmen>
		{@render children()}
	</AppRahmen>
{/if}
