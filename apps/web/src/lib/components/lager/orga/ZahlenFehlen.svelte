<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import { lagerKueche, lagerKuecheLaden } from '#lib/echt/lager.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';

	/* Echte Konten: Ohne Zahlen vom Server steht das hier, nie eine 0 oder „keine Allergie“ (0017). */
	let { aktionId, was }: { aktionId: string; was: string } = $props();
	const stand = $derived(lagerKueche(aktionId));
</script>

{#if geraet.echt && stand.stand === 'laedt'}
	<div role="status"><Ladegeruest /></div>
{:else if geraet.echt && stand.stand === 'fehler'}
	<InfoBox art="fehlt" titel="Zahlen aus den Anmeldungen fehlen">
		{stand.text}
		{was}
		<Knopf onclick={() => void lagerKuecheLaden(aktionId)}>Noch einmal versuchen</Knopf>
	</InfoBox>
{/if}
