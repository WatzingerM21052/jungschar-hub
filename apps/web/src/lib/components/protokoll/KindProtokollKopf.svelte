<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import {
		freigabeKonten,
		kindProtokollFreigeben,
		kindProtokollSchicken,
		kindProtokollZuruecknehmen,
		kontoDarfKindProtokoll
	} from '#lib/demo/protokollAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { herunterladen } from '#lib/herunterladen.ts';
	import { kindProtokollPdf, kindProtokollZeilen } from '#lib/verwaltung/protokollPdf.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Kopf des Kind-Protokolls (Spez. §6.2): erklärt, dass hier alles zum Kind
	 * steht (auch aus dem Archiv), gibt das Protokoll für Konten der Familie
	 * frei (Hauptaktion), nimmt die Freigabe zurück (⋯-Menü, mit Rückfrage)
	 * und lädt es als PDF herunter. Ein Kind, das es nicht mehr gibt, hat
	 * nur den Erklärsatz (Freigabe und PDF brauchen das Kind).
	 */
	let { kindId, kindName, stichtag }: { kindId: string; kindName: string; stichtag: string } =
		$props();

	const uid = $props.id();
	const kind = $derived(demo.kinder.find((k) => k.id === kindId));
	const vorname = $derived(kind?.vorname ?? kindName.split(' ')[0]);
	const konten = $derived(kind ? freigabeKonten(kind, stichtag) : []);
	const freigabe = $derived(kind?.protokollFreigabe);
	// Nur Konten, die das Protokoll gerade wirklich sehen dürfen (z. B. nicht
	// mehr die Eltern, wenn eine Jugendliche „Nur Zustimmungen“ gewählt hat).
	const wirksameNamen = $derived(
		kind && freigabe
			? freigabe.kontoIds
					.filter((id) => kontoDarfKindProtokoll(kind, id, stichtag))
					.map((id) => demo.konten.find((k) => k.id === id)?.name ?? id)
			: []
	);

	let freigebenOffen = $state(false);
	let gewaehlt = $state<string[]>([]);
	let fehler = $state('');
	let zuruecknehmenOffen = $state(false);
	let zuruecknehmenFehler = $state('');
	let erstellt = $state(false);

	function freigebenOeffnen() {
		const bisher = freigabe?.kontoIds.filter((id) => konten.some((k) => k.kontoId === id)) ?? [];
		gewaehlt = bisher.length ? bisher : konten.map((k) => k.kontoId);
		fehler = '';
		freigebenOffen = true;
	}

	function pruefen(): boolean {
		if (gewaehlt.length === 0) {
			fehler = 'Wähle mindestens ein Konto.';
			return false;
		}
		return true;
	}

	function freigeben() {
		if (kindProtokollFreigeben(kindId, gewaehlt, stichtag)) {
			melden(`Das Protokoll von ${vorname} ist für die Familie freigegeben.`);
		} else {
			melden('Das war nicht möglich.');
		}
	}

	function zuruecknehmenOeffnen() {
		zuruecknehmenFehler = '';
		zuruecknehmenOffen = true;
	}

	/** Ist die Freigabe inzwischen schon weg, bleibt der Dialog mit einem Satz offen. */
	function zuruecknehmenPruefen(): boolean {
		if (!kind?.protokollFreigabe) {
			zuruecknehmenFehler = 'Die Freigabe ist schon zurückgenommen.';
			return false;
		}
		return true;
	}

	function zuruecknehmen() {
		if (kindProtokollZuruecknehmen(kindId)) melden('Freigabe zurückgenommen.');
		else melden('Das war nicht möglich.');
	}

	async function pdfHerunterladen() {
		if (!kind || erstellt) return;
		erstellt = true;
		try {
			const eintraege = kindProtokollSchicken(kindId);
			if (!eintraege) {
				melden('Das war nicht möglich.');
				return;
			}
			const zeilen = kindProtokollZeilen(
				`${kind.vorname} ${kind.nachname}`,
				eintraege,
				{ am: stichtag, vonName: ich()?.name ?? '' },
				gruppenName
			);
			const blob = await kindProtokollPdf(zeilen);
			herunterladen(blob, `protokoll-${kind.vorname.toLowerCase()}-${stichtag}.pdf`);
			melden(`Das Protokoll von ${vorname} ist als PDF heruntergeladen.`);
		} catch {
			melden('Das PDF konnte nicht erstellt werden.');
		} finally {
			erstellt = false;
		}
	}
</script>

<section class="kopf" aria-labelledby="{uid}-titel">
	<div class="oben">
		<div class="text">
			<h2 id="{uid}-titel">Protokoll von {kind ? `${kind.vorname} ${kind.nachname}` : kindName}</h2>
			<p>Alle gespeicherten Einträge zu {vorname}, auch aus dem Archiv.</p>
		</div>
		{#if freigabe}
			<MehrMenue
				bezeichnung="Protokoll von {vorname}"
				eintraege={[
					{
						text: 'Freigabe zurücknehmen',
						aktion: zuruecknehmenOeffnen,
						gefahr: true
					}
				]}
			/>
		{/if}
	</div>

	{#if kind}
		<div class="freigabe">
			{#if freigabe && wirksameNamen.length}
				<p class="status">
					<span class="haken" aria-hidden="true"><Icon name="check" groesse={14} /></span>
					Freigegeben für {wirksameNamen.join(', ')} seit {datumText(freigabe.am)}
				</p>
			{:else if freigabe && konten.length === 0}
				<p class="leise">
					Die Freigabe wirkt derzeit für niemand, {vorname} hat kein verbundenes Konto.
				</p>
			{:else if freigabe}
				<p class="leise">Die Freigabe wirkt derzeit für niemand.</p>
			{:else if konten.length === 0}
				<p class="leise">{vorname} hat kein verbundenes Konto.</p>
			{/if}
		</div>

		<div class="knoepfe">
			{#if konten.length}
				<Knopf variante="haupt" onclick={freigebenOeffnen}>Für die Familie freigeben…</Knopf>
			{/if}
			<Knopf onclick={pdfHerunterladen} disabled={erstellt} aria-busy={erstellt}>
				{#if erstellt}<svg class="pdf-laeuft" viewBox="0 0 16 18" aria-hidden="true"
						><path d="M2.5 1.5h7l4 4v11h-11Z" /><path class="zeile z1" d="M5 8h6" /><path
							class="zeile z2"
							d="M5 11h6"
						/><path class="zeile z3" d="M5 14h4" /></svg
					>{/if}{erstellt ? 'Wird erstellt…' : 'Als PDF herunterladen'}
			</Knopf>
		</div>
		<p class="leise klein">
			Testversion: Die Datei wird nur heruntergeladen, es geht keine Mail hinaus.
		</p>
	{/if}
</section>

{#if kind}
	<Bestaetigung
		bind:offen={freigebenOffen}
		rueckmeldung="senden"
		titel="Protokoll von {vorname} freigeben?"
		bestaetigenText="Freigeben"
		{pruefen}
		onbestaetigen={freigeben}
	>
		<p>
			Die Familie sieht dann im Konto alle Einträge zu {vorname}. Du kannst die Freigabe jederzeit
			zurücknehmen.
		</p>
		<fieldset class="konten" aria-describedby={fehler ? `${uid}-fehler` : undefined}>
			<legend>Für welche Konten?</legend>
			{#each konten as k (k.kontoId)}
				<label class="konto">
					<input
						type="checkbox"
						value={k.kontoId}
						bind:group={gewaehlt}
						onchange={() => (fehler = '')}
					/>
					{k.name}
				</label>
			{/each}
		</fieldset>
		{#if fehler}<p class="fehler" id="{uid}-fehler" role="alert">{fehler}</p>{/if}
	</Bestaetigung>

	<Bestaetigung
		bind:offen={zuruecknehmenOffen}
		rueckmeldung="zurueckziehen"
		titel="Freigabe zurücknehmen?"
		bestaetigenText="Zurücknehmen"
		gefaehrlich
		pruefen={zuruecknehmenPruefen}
		onbestaetigen={zuruecknehmen}
	>
		<p>Die Familie sieht das Protokoll von {vorname} dann nicht mehr.</p>
		{#if zuruecknehmenFehler}<p class="fehler" role="alert">{zuruecknehmenFehler}</p>{/if}
	</Bestaetigung>
{/if}

<style>
	.kopf {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		border: 1.5px solid var(--akzent-hell);
	}
	.oben {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: var(--abstand-3);
	}
	.text {
		min-width: 0;
	}
	h2 {
		margin: 0 0 var(--abstand-1);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	p {
		margin: 0;
	}
	.text p,
	.leise {
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-klein);
	}
	.status {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-1) var(--abstand-3) var(--abstand-1) var(--abstand-1);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.haken {
		display: inline-grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: var(--text-klein);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.konten {
		margin: var(--abstand-3) 0 0;
		padding: 0;
		border: none;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	legend {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-weight: 700;
		color: var(--text);
	}
	.konto {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 44px;
		color: var(--text);
		cursor: pointer;
	}
	.konto input {
		width: 22px;
		height: 22px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.fehler {
		margin-top: var(--abstand-1);
		color: var(--warnung);
		font-weight: 700;
	}
	/* Solange das PDF entsteht: ein Blatt, auf dem sich Zeile für Zeile schreibt. */
	.pdf-laeuft {
		width: 1.1em;
		height: 1.1em;
		margin-right: 0.4em;
		vertical-align: -0.15em;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.pdf-laeuft .zeile {
		stroke-dasharray: 6;
		stroke-dashoffset: 6;
		animation: pdf-schreiben 1.2s ease-in-out infinite;
	}
	.pdf-laeuft .z2 {
		animation-delay: 0.2s;
	}
	.pdf-laeuft .z3 {
		animation-delay: 0.4s;
	}
	@keyframes pdf-schreiben {
		40%,
		70% {
			stroke-dashoffset: 0;
		}
		100% {
			stroke-dashoffset: -6;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pdf-laeuft .zeile {
			animation: none;
			stroke-dashoffset: 0;
		}
	}
</style>
