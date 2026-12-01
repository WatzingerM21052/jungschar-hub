<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import {
		sichtbarkeiten,
		sichtbarkeitKinder,
		sichtbarkeitKurz,
		type Album,
		type Sichtbarkeit
	} from '#lib/demo/galerie.ts';
	import { albumLoeschen, albumSichtbarkeit, albumUmbenennen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * ⋯-Menü eines Albums für die Leitung (User 30.11.): „Wer darf es sehen?“
	 * als Auswahl im Menü, dazu Umbenennen und Löschen. Sichtbarkeit wirkt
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
	let umbenennenOffen = $state(false);
	let loeschenOffen = $state(false);
	let neuerTitel = $state('');
	let titelFehler = $state('');

	function waehlen(neu: Sichtbarkeit) {
		if (neu === album.sichtbarkeit) return;
		if (neu === 'oeffentlich') {
			oeffentlichOffen = true;
			return;
		}
		uebernehmen(neu);
	}
	function uebernehmen(neu: Sichtbarkeit) {
		const umkehr = albumSichtbarkeit(album.id, neu);
		if (umkehr)
			melden(`„${album.titel}“ ist jetzt sichtbar für: ${sichtbarkeitKurz(neu)}.`, {
				rueckgaengig: umkehr
			});
	}
	function umbenennen() {
		const umkehr = albumUmbenennen(album.id, neuerTitel);
		if (umkehr) melden('Album umbenannt.', { rueckgaengig: umkehr });
	}
	function loeschen() {
		const titel = album.titel;
		const umkehr = albumLoeschen(album.id);
		if (!umkehr) return;
		melden(`„${titel}“ gelöscht.`, { rueckgaengig: umkehr });
		ongeloescht?.();
	}
</script>

<MehrMenue
	bezeichnung={album.titel}
	abschnitte={[
		{
			abschnitt: 'Wer darf es sehen?',
			wahl: sichtbarkeiten.map((st) => ({
				text: st.titel,
				gewaehlt: album.sichtbarkeit === st.id,
				aktion: () => waehlen(st.id)
			}))
		}
	]}
	eintraege={[
		{
			text: 'Umbenennen',
			aktion: () => {
				neuerTitel = album.titel;
				titelFehler = '';
				umbenennenOffen = true;
			}
		},
		{ text: 'Album löschen', gefahr: true, aktion: () => (loeschenOffen = true) }
	]}
/>

<Bestaetigung
	bind:offen={oeffentlichOffen}
	rueckmeldung="oeffentlich"
	titel="„{album.titel}“ öffentlich machen?"
	bestaetigenText="Ja, öffentlich"
	gefaehrlich
	onbestaetigen={() => uebernehmen('oeffentlich')}
>
	<InfoBox art="achtung" titel="Öffentlich heißt: für alle im Internet">
		{sichtbarkeitKinder('oeffentlich')} Alle anderen werden automatisch ausgeblendet.
	</InfoBox>
</Bestaetigung>

<Bestaetigung
	bind:offen={umbenennenOffen}
	titel="Album umbenennen"
	bestaetigenText="Speichern"
	rueckmeldung="speichern"
	pruefen={() => {
		titelFehler = neuerTitel.trim() ? '' : 'Das Album braucht einen Namen.';
		return !titelFehler;
	}}
	onbestaetigen={umbenennen}
>
	<Feld id="album-titel-{album.id}" label="Name" pflicht fehler={titelFehler || undefined}>
		{#snippet children(a)}
			<input {...a} type="text" maxlength="50" bind:value={neuerTitel} autocomplete="off" />
		{/snippet}
	</Feld>
</Bestaetigung>

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="„{album.titel}“ löschen?"
	bestaetigenText="Ja, löschen"
	gefaehrlich
	rueckmeldung="loeschen"
	onbestaetigen={loeschen}
>
	Das Album mit {album.anzahl} Fotos verschwindet für alle Familien. Gleich danach kannst du es noch rückgängig
	machen.
</Bestaetigung>
