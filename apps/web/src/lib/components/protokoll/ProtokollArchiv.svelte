<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import {
		archivEintraege,
		archivHerunterladen,
		archivLoeschen,
		loeschbaresArchiv
	} from '#lib/demo/protokollAktionen.svelte.ts';
	import { herunterladen } from '#lib/herunterladen.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Archiv des Protokolls (Spez. §6.3), nur für den Admin: Einträge älter als
	 * 1 Jahr (auch die über 4 Jahre alten) als JSON-Datei herunterladen. Sind
	 * Einträge älter als 4 Jahre,
	 * fragt ein Hinweis, ob sie gelöscht werden sollen (Rückfrage). Die Seite
	 * zeigt diesen Teil nur dem Admin, die Aktionen prüfen die Rolle selbst.
	 */
	let { stichtag }: { stichtag: string } = $props();

	const uid = $props.id();
	// Gleiche Menge wie in der Datei: alles, was nicht mehr live ist, auch das Löschbare.
	const imArchiv = $derived(archivEintraege(stichtag).length);
	const loeschbar = $derived(loeschbaresArchiv(stichtag));
	let loeschenOffen = $state(false);
	let fehler = $state('');
	// Beim Öffnen festgehalten: Nach dem Löschen blitzt sonst „Diese 0 Einträge“ auf.
	let imDialog = $state(0);

	const eintraegeText = (n: number) => `${n} ${n === 1 ? 'Eintrag' : 'Einträge'}`;

	function archivSpeichern() {
		const json = archivHerunterladen(stichtag);
		if (json === null) {
			melden('Das war nicht möglich.');
			return;
		}
		herunterladen(
			new Blob([json], { type: 'application/json' }),
			`protokoll-archiv-${stichtag}.json`
		);
		melden('Archiv heruntergeladen.');
	}

	function loeschenOeffnen() {
		fehler = '';
		imDialog = loeschbar;
		loeschenOffen = true;
	}

	/** Gibt es inzwischen nichts mehr zu löschen, bleibt der Dialog mit einem Satz offen. */
	function pruefen(): boolean {
		if (loeschbaresArchiv(stichtag) === 0) {
			fehler = 'Es gibt nichts mehr zu löschen.';
			return false;
		}
		return true;
	}

	function loeschen() {
		const n = imDialog;
		if (archivLoeschen(stichtag)) melden(`${eintraegeText(n)} endgültig gelöscht.`);
		else melden('Das war nicht möglich.');
	}
</script>

<section id="archiv" class="archiv" aria-labelledby="{uid}-titel">
	<h2 id="{uid}-titel">Archiv</h2>
	<p>
		Archiv: {eintraegeText(imArchiv)} älter als 1 Jahr. Sie stehen nicht mehr in der Zeitleiste. Einträge
		zu einem Kind zeigt noch das Protokoll des Kindes, alle stehen in der Datei.
	</p>
	<div class="knoepfe">
		<ErfolgKnopf art="herunterladen" zuerst ansage="Heruntergeladen" onaktion={archivSpeichern}
			>Archiv herunterladen (JSON)</ErfolgKnopf
		>
	</div>

	{#if loeschbar > 0}
		<div class="hinweis" role="note">
			<p>
				<strong
					>{loeschbar === 1
						? '1 Eintrag ist älter als 4 Jahre. Er darf gelöscht werden.'
						: `${loeschbar} Einträge sind älter als 4 Jahre. Sie dürfen gelöscht werden.`}</strong
				>
			</p>
			<Knopf variante="gefahr" onclick={loeschenOeffnen}>Löschen…</Knopf>
		</div>
	{/if}
</section>

<Bestaetigung
	bind:offen={loeschenOffen}
	rueckmeldung="loeschen"
	titel="Alte Einträge löschen?"
	bestaetigenText="Endgültig löschen"
	gefaehrlich
	{pruefen}
	onbestaetigen={loeschen}
>
	<p>
		{imDialog === 1
			? 'Dieser 1 Eintrag wird endgültig gelöscht.'
			: `Diese ${imDialog} Einträge werden endgültig gelöscht.`} Vorher das Archiv herunterladen?
	</p>
	<div class="im-dialog">
		<ErfolgKnopf art="herunterladen" zuerst ansage="Heruntergeladen" onaktion={archivSpeichern}
			>Archiv herunterladen (JSON)</ErfolgKnopf
		>
	</div>
	{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
</Bestaetigung>

<style>
	.archiv {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		scroll-margin-top: 16px;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	p {
		margin: 0;
	}
	.archiv > p {
		color: var(--text-leise);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.hinweis {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--warnung-flaeche);
		border: 1.5px solid var(--warnung-rand);
	}
	.im-dialog {
		margin-top: var(--abstand-3);
	}
	.fehler {
		margin-top: var(--abstand-2);
		color: var(--warnung);
		font-weight: 700;
	}
</style>
