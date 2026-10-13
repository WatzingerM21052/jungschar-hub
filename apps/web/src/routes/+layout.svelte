<script lang="ts">
	import '@fontsource/dm-sans/400.css';
	import '@fontsource/dm-sans/500.css';
	import '@fontsource/dm-sans/700.css';
	import '@fontsource/dm-serif-display/400.css';
	import '#lib/design/tokens.css';
	import favicon from '#lib/assets/favicon.svg';
	import AppRahmen from '#lib/components/AppRahmen.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Jungschar-Hub</title>
</svelte:head>

<AppRahmen>
	{@render children()}
</AppRahmen>
