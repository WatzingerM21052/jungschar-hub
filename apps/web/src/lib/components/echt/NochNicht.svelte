<script lang="ts">
	import { resolve } from '$app/paths';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { goto } from '$app/navigation';

	/* Seite, die der Server noch nicht speichert (Entscheidung 0015). Im Menü steht sie nicht. */
</script>

<svelte:head><title>Noch nicht verfügbar · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Noch nicht verfügbar" />
<Leer
	bild="wegweiser"
	titel="Diese Seite gibt es noch nicht"
	text="Hier könnte die App deine Eingaben noch nicht speichern."
/>
<Knopf onclick={() => goto(resolve('/'))}>Zur Startseite</Knopf>
