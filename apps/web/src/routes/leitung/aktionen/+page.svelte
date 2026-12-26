<script lang="ts">
	import { onMount } from 'svelte';
	import AnmeldungenFehlen from '#lib/components/aktionen/AnmeldungenFehlen.svelte';
	import KuecheReiter from '#lib/components/KuecheReiter.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import Anmeldeleitstand from '#lib/components/leitung/Anmeldeleitstand.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { aktionenLaden, serverAktionen } from '#lib/echt/aktionen.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	onMount(() => {
		if (geraet.echt) void aktionenLaden();
	});
</script>

<svelte:head
	><title>{wortschatz.anmeldungenKueche.name} · Leitung · Jungschar-Hub</title></svelte:head
>

<SeitenKopf
	titel={wortschatz.anmeldungenKueche.name}
	untertitel={geraet.echt
		? 'Wer kommt mit, und wer steht auf der Warteliste?'
		: 'Wer kommt mit, und was muss die Küche wissen?'}
/>
<KuecheReiter aktuell="anmeldungen" />
{#if geraet.echt && !serverAktionen()}
	<AnmeldungenFehlen />
{:else if alleAktionen().length > 0}
	<Anmeldeleitstand />
{:else}
	<Leer
		bild="lichtung"
		titel="Noch keine Aktion"
		text="Sobald es eine Aktion mit Anmeldung gibt, siehst du hier, wer mitkommt."
	/>
{/if}
