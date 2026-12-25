<script lang="ts">
	import { resolve } from '$app/paths';
	import Leer from '#lib/components/Leer.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';

	/* Gelöscht oder falscher Link: ein Hinweis mit Rückweg statt eines Fehlers. */
	let { titel, text }: { titel: string; text: string } = $props();
</script>

<svelte:head><title>{titel} · Jungschar-Hub</title></svelte:head>
<RueckLink href={resolve('/aktionen')} text="Alle Aktionen" />
<Leer bild="wegweiser" {titel} {text} />
