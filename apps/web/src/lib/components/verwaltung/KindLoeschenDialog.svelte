<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { absageText } from '#lib/testraum/kinder.ts';
	import { kindLoeschen, papierkorbHolen, type PapierkorbStand } from '#lib/testraum/papierkorb.ts';
	import { FRIST_HOECHSTENS, istFrist, tageText } from '#lib/verwaltung/fristen.ts';
	import FristFeld from './FristFeld.svelte';

	/*
	 * Ein Kind löschen (Entscheidung 0034). Der Dialog fragt vorher den Server,
	 * welche Frist gilt und ob die Familie es verlangt hat, und schickt genau
	 * das mit. Hat sich etwas geändert, löscht der Server nichts.
	 */
	let { onfertig }: { onfertig: () => Promise<void> } = $props();
	type Kind = { id: string; vorname: string; nachname: string; stand: number };

	const uid = $props.id();
	let offen = $state(false);
	let kind = $state.raw<Kind>();
	let stand = $state.raw<PapierkorbStand>();
	let tage = $state<number | null>();
	const antrag = $derived(stand?.antraege.find((a) => a.id === kind?.id));
	const grund = $derived(antrag ? 'familie' : 'leitung');
	const hoechstens = $derived(antrag?.hoechstens ?? FRIST_HOECHSTENS.leitung);
	const gueltig = $derived(istFrist(tage, 0, hoechstens));

	export async function oeffnen(k: Kind) {
		const s = await papierkorbHolen();
		if (!s) {
			melden('Gerade nicht erreichbar. Versuch es bitte noch einmal.');
			return;
		}
		kind = k;
		stand = s;
		tage = antrag?.tage ?? s.fristen.leitung;
		offen = true;
	}
	async function senden() {
		if (!kind || !istFrist(tage, 0, hoechstens)) return;
		const { id, vorname } = kind;
		const e = await kindLoeschen({ id, stand: kind.stand, grund, tage });
		if (e.art !== 'ok') {
			if (e.art === 'inzwischen-geaendert') await onfertig();
			return absageText(e);
		}
		melden(tage === 0 ? `${vorname} ist endgültig gelöscht.` : `${vorname} ist im Papierkorb.`);
		await onfertig();
	}
</script>

<Bestaetigung
	bind:offen
	titel="{kind?.vorname} {kind?.nachname} löschen?"
	bestaetigenText={tage === 0 ? 'Endgültig löschen' : 'Löschen'}
	gefaehrlich
	pruefen={() => gueltig}
	absenden={senden}
>
	<div class="inhalt">
		{#if antrag}<p>Die Familie hat die Löschung verlangt.</p>{/if}
		{#if tage === 0}
			<p>
				<strong>Alle Daten sind sofort weg</strong>, auch Notfallkarte, Anmeldungen, Anwesenheit und
				Abzeichen. Niemand kann sie zurückholen.
			</p>
		{:else}
			<p>
				{kind?.vorname} verschwindet überall, auch für die Familie.
				{#if gueltig}
					Der Admin kann alles noch {tage === 1 ? 'einen Tag' : `${tageText(tage ?? 0)}`} lang zurückholen,
					auch die Notfallkarte. Danach ist es endgültig weg.
				{/if}
			</p>
		{/if}
		{#if stand?.admin}
			<FristFeld id="frist-{uid}" label="Tage im Papierkorb" bind:tage {hoechstens} mitDatum />
		{/if}
	</div>
</Bestaetigung>

<style>
	.inhalt {
		display: grid;
		gap: var(--abstand-3);
	}
	p {
		margin: 0;
	}
</style>
