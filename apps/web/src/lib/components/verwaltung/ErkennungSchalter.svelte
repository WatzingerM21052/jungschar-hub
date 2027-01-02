<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { erkennungSchalten } from '#lib/testraum/erkennung.ts';
	import { fehlerText } from '#lib/testraum/konto.ts';

	/* Schalter „Fotos zum Erkennen“ (Entscheidung 0037), nur für Admins. */
	let {
		offen = $bindable(false),
		an,
		ongeaendert
	}: { offen?: boolean; an: boolean; ongeaendert: () => Promise<void> } = $props();
	/** Bleibt im offenen Dialog stehen, auch wenn sich der Stand gerade ändert. */
	let ein = $state(true);
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) ein = !an;
		warOffen = offen;
	});
	async function schalten() {
		const e = await erkennungSchalten(ein);
		if (e.art !== 'ok') return fehlerText(e);
		await ongeaendert();
		melden(
			ein ? 'Fotos zum Erkennen sind eingeschaltet.' : 'Fotos zum Erkennen sind ausgeschaltet.'
		);
	}
</script>

<Bestaetigung
	bind:offen
	titel={ein ? 'Fotos zum Erkennen einschalten?' : 'Fotos zum Erkennen ausschalten?'}
	bestaetigenText={ein ? 'Einschalten' : 'Ausschalten'}
	gefaehrlich={!ein}
	absenden={schalten}
>
	{#if ein}
		<p>
			Familien können dann ein Foto ihres Kindes hochladen. Nur die Gruppenleitung sieht es, beim
			Abhaken und in der Kinderliste.
		</p>
		<p>
			<strong>Schalte erst ein, wenn die Datenschutzstelle eurer Diözese zugestimmt hat.</strong>
		</p>
	{:else}
		<p>Niemand sieht die Fotos mehr. Gelöscht wird nichts.</p>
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
