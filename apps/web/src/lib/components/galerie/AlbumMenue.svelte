<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import AlbumFormular from './AlbumFormular.svelte';
	import {
		sichtbarkeitKinder,
		sichtbarkeitKurz,
		type Album,
		type Sichtbarkeit
	} from '#lib/demo/galerie.ts';
	import {
		brauchtAktion,
		loeschen,
		sichtbarkeitSetzen,
		waehlbareStufen,
		type Erledigt
	} from '#lib/galerie.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * ⋯-Menü eines Albums für die Leitung (User 30.11.): „Wer darf es sehen?“
	 * als Auswahl im Menü, dazu Bearbeiten und Löschen. Sichtbarkeit wirkt
	 * sofort mit Rückgängig (Spez. §4.1); nur „Öffentlich“ und Löschen fragen
	 * nach. Gleich auf der Galerie und auf der Albumseite.
	 */
	let {
		album,
		ongeloescht
	}: {
		album: Album;
		/** Nach dem Löschen, z. B. zurück zur Galerie. */
		ongeloescht?: () => void;
	} = $props();

	let oeffentlichOffen = $state(false);
	let formularOffen = $state(false);
	/** Erst ab dem ersten Öffnen, sonst lädt jedes Album der Liste ein Formular mit. */
	let formularDa = $state(false);
	let formularStufe = $state<Sichtbarkeit | undefined>();
	let loeschenOffen = $state(false);

	function bearbeiten(stufe?: Sichtbarkeit) {
		formularStufe = stufe;
		formularDa = true;
		formularOffen = true;
	}
	/** Meldet, was geklappt hat, sonst kommt der Grund zurück. */
	function fertig(e: Erledigt, text: string): string | undefined {
		if (e.fehler !== undefined) return e.fehler;
		melden(text, e.umkehr ? { rueckgaengig: e.umkehr } : {});
	}
	async function waehlen(neu: Sichtbarkeit) {
		if (neu === album.sichtbarkeit) return;
		if (neu === 'oeffentlich') {
			oeffentlichOffen = true;
			return;
		}
		// Erst die Aktion sagt, wer dabei war: im Formular dazu wählen.
		if (brauchtAktion(neu, album.aktion)) return bearbeiten(neu);
		const grund = await uebernehmen(neu);
		if (grund) melden(grund);
	}
	const uebernehmen = async (neu: Sichtbarkeit) =>
		fertig(
			await sichtbarkeitSetzen(album, neu),
			`„${album.titel}“ ist jetzt sichtbar für: ${sichtbarkeitKurz(neu)}.`
		);
	async function weg() {
		const titel = album.titel;
		const grund = fertig(await loeschen(album.id), `„${titel}“ gelöscht.`);
		if (!grund) ongeloescht?.();
		return grund;
	}
</script>

<MehrMenue
	bezeichnung={album.titel}
	abschnitte={[
		{
			abschnitt: 'Wer darf es sehen?',
			wahl: waehlbareStufen().map((st) => ({
				text: st.titel,
				gewaehlt: album.sichtbarkeit === st.id,
				aktion: () => waehlen(st.id)
			}))
		}
	]}
	eintraege={[
		{ text: 'Bearbeiten', aktion: () => bearbeiten() },
		{ text: 'Album löschen', gefahr: true, aktion: () => (loeschenOffen = true) }
	]}
/>

<Bestaetigung
	bind:offen={oeffentlichOffen}
	rueckmeldung="oeffentlich"
	titel="„{album.titel}“ öffentlich machen?"
	bestaetigenText="Ja, öffentlich"
	gefaehrlich
	absenden={() => uebernehmen('oeffentlich')}
>
	<InfoBox art="achtung" titel="Öffentlich heißt: für alle im Internet">
		{sichtbarkeitKinder('oeffentlich')} Alle anderen werden automatisch ausgeblendet.
	</InfoBox>
</Bestaetigung>

{#if formularDa}
	<AlbumFormular bind:offen={formularOffen} {album} stufe={formularStufe} />
{/if}

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="„{album.titel}“ löschen?"
	bestaetigenText="Ja, löschen"
	gefaehrlich
	rueckmeldung="loeschen"
	absenden={weg}
>
	Das Album{album.anzahl ? ` mit ${mehrzahl(album.anzahl, 'Foto', 'Fotos')}` : ''} verschwindet für alle.
	Gleich danach kannst du es noch rückgängig machen.
</Bestaetigung>
