<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import { galerieLaden, serverGalerie } from '#lib/echt/galerie.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { fotosSchalten } from '#lib/testraum/fotos.ts';
	import { fehlerText } from '#lib/testraum/konto.ts';

	/*
	 * Schalter „Fotos in Alben“ (Entscheidung 0029), nur für Admins. Solange er
	 * aus ist, lädt niemand Fotos hoch, und Familien sehen keine.
	 */
	let { offen = $bindable(false) }: { offen?: boolean } = $props();
	const an = $derived(!!serverGalerie()?.fotos);
	/** Bleibt im offenen Dialog stehen, auch wenn sich der Stand gerade ändert. */
	let ein = $state(true);
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) ein = !an;
		warOffen = offen;
	});
	async function schalten() {
		const e = await fotosSchalten(ein);
		if (e.art !== 'ok') return fehlerText(e);
		await galerieLaden();
		melden(ein ? 'Fotos in Alben sind eingeschaltet.' : 'Fotos in Alben sind ausgeschaltet.');
	}
</script>

<Bestaetigung
	bind:offen
	titel={ein ? 'Fotos in Alben einschalten?' : 'Fotos in Alben ausschalten?'}
	bestaetigenText={ein ? 'Einschalten' : 'Ausschalten'}
	gefaehrlich={!ein}
	absenden={schalten}
>
	{#if ein}
		<p>
			Danach kann die Leitung Fotos hochladen. Familien sehen sie, sobald sie freigegeben sind und
			alle markierten Kinder eine Zustimmung haben.
		</p>
		<p>
			<strong>Schalte erst ein, wenn die Datenschutzstelle eurer Diözese zugestimmt hat.</strong>
		</p>
	{:else}
		<p>
			Familien sehen ab sofort keine Fotos mehr, und niemand kann neue hochladen. Gelöscht wird
			nichts.
		</p>
	{/if}
</Bestaetigung>

<style>
	p {
		margin: 0;
	}
	p + p {
		margin-top: var(--abstand-3);
	}
</style>
