<script module lang="ts">
	import {
		kinderLangeOhneGruppe,
		volljaehrigeOhneKonto
	} from '#lib/demo/hinweisAktionen.svelte.ts';
	import { offeneUebergabe as offenerAntrag } from '#lib/demo/uebergabeAktionen.svelte.ts';
	import {
		ich as angemeldet,
		kindPerId as kindZu,
		offeneAufloesungen as aufloesungenOffen,
		offeneLoeschanfragen as loeschanfragenOffen,
		ungeseheneMassenHinweise as massenHinweise
	} from '#lib/demo/auswahl.svelte.ts';
	import { istVerwaltung as verwaltet } from '#lib/verwaltung/rechte.ts';

	/** Filter im Teil „Anfragen“ (Rework P12c, E-P12c-2). */
	export type AnfragenFilter =
		'alle' | 'loeschen' | 'aufloesen' | 'uebergabe' | 'massen' | 'hinweise';

	/**
	 * Zahlen je Art, eine Quelle für den Reiter „Anfragen (n)“ und die
	 * Filterleiste. `alle` zählt Hinweise nicht mit (E-P12c-3); Massen-Löschungen
	 * und Hinweise gelten nur der Verwaltung.
	 */
	export function anfragenZahlen(heute: string): Record<AnfragenFilter, number> {
		const verwaltung = verwaltet(angemeldet());
		const loeschen = loeschanfragenOffen().filter((a) => kindZu(a.kindId)).length;
		const aufloesen = aufloesungenOffen().length;
		const massen = verwaltung ? massenHinweise(heute).length : 0;
		// Paket 7: ein offener Antrag auf Admin-Übergabe zählt als Anfrage.
		const uebergabe = offenerAntrag() ? 1 : 0;
		const hinweise = verwaltung
			? kinderLangeOhneGruppe(heute).length + volljaehrigeOhneKonto(heute).length
			: 0;
		return {
			alle: loeschen + aufloesen + massen + uebergabe,
			loeschen,
			aufloesen,
			uebergabe,
			massen,
			hinweise
		};
	}
</script>

<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import HinweiseVerwaltung from '#lib/components/verwaltung/HinweiseVerwaltung.svelte';
	import UebergabeVerwalten from '#lib/components/verwaltung/UebergabeVerwalten.svelte';
	import { offeneUebergabe } from '#lib/demo/uebergabeAktionen.svelte.ts';
	import {
		gruppePerId,
		ich,
		kindPerId,
		offeneAufloesungen,
		offeneLoeschanfragen,
		ungeseheneMassenHinweise
	} from '#lib/demo/auswahl.svelte.ts';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import {
		aufloesungBestaetigen,
		aufloesungWiederherstellen,
		aufloesungZurueckziehen,
		loeschanfrageAblehnen,
		loeschanfrageBestaetigen,
		massenHinweisGesehen
	} from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		BEGRUENDUNG_MAX,
		BEGRUENDUNG_MIN,
		begruendungFehler,
		loeschanfrageUeberfaellig,
		loeschFrist
	} from '#lib/verwaltung/loeschen.ts';
	import type {
		Aufloesungsanfrage,
		AufloesungsWahl,
		Kind,
		Loeschanfrage,
		Papierkorbeintrag
	} from '#lib/verwaltung/modell.ts';
	import { istAdmin, istVerwaltung } from '#lib/verwaltung/rechte.ts';
	import { AUFLOESUNG_ANDERE_GRUPPEN, aufloesungFolgen } from '#lib/verwaltung/gruppen.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Teil „Anfragen“ der Verwaltung (Paket 5a, Spez. §2.3, §5): Löschanfragen
	 * (die überfälligen zuerst), Anfragen zum Auflösen einer Gruppe und
	 * Hinweise auf Massen-Löschungen. Löschen und Bestätigen gehen nur mit
	 * Rückfrage, Seltenes (Ablehnen, Doch behalten, Zurückziehen) steht im
	 * ⋯-Menü. Auflösungen bestätigt nur der Admin.
	 *
	 * Darunter der Abschnitt „Hinweise“ (Paket 5b Task 7): zählt nicht bei
	 * „Anfragen ({n})“ und steht auch, wenn keine Anfrage offen ist. Damit es
	 * keine zwei Abschnitte „Hinweise“ gibt, heißen die Massen-Löschungen
	 * (sie zählen als Anfrage) hier „Massen-Löschungen“.
	 *
	 * Paket 7: Abschnitt „Admin-Übergabe“ (`UebergabeVerwalten`), auch ohne
	 * offenen Antrag, damit Verantwortliche ihn beantragen können.
	 *
	 * Rework P12c (E-P12c-2/3): Filterleiste mit allen Arten und Zahl, auch
	 * leere Filter sind wählbar und sagen kurz „Keine …“. „Alle“ zeigt alles
	 * wie bisher; Hinweise sind ein eigener, abgesetzter Filter.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const uid = $props.id();
	const admin = $derived(istAdmin(ich()));
	const verwaltung = $derived(istVerwaltung(ich()));

	type LoeschZeile = { anfrage: Loeschanfrage; kind: Kind; ueberfaellig: boolean };
	const loeschZeilen = $derived(
		offeneLoeschanfragen()
			.flatMap((anfrage): LoeschZeile[] => {
				const kind = kindPerId(anfrage.kindId);
				return kind
					? [{ anfrage, kind, ueberfaellig: loeschanfrageUeberfaellig(anfrage, heute) }]
					: [];
			})
			// Überfällige zuerst, sonst wie gestellt (sort ist stabil).
			.sort((a, b) => Number(b.ueberfaellig) - Number(a.ueberfaellig))
	);
	const aufloesungen = $derived(offeneAufloesungen());
	// Hinweise gelten nur Verantwortlichen und Admin (global constraints „Massen-Löschung“).
	const hinweise = $derived(verwaltung ? ungeseheneMassenHinweise(heute) : []);
	// Paket 7: Ein offener Antrag auf Admin-Übergabe zählt als Anfrage (eigener Abschnitt unten).
	const leer = $derived(
		loeschZeilen.length === 0 &&
			aufloesungen.length === 0 &&
			hinweise.length === 0 &&
			!offeneUebergabe()
	);

	// --- Filterleiste (Rework P12c) -----------------------------------------------
	let filter = $state<AnfragenFilter>('alle');
	const zahlen = $derived(anfragenZahlen(heute));
	const filterOptionen = $derived<{ id: AnfragenFilter; label: string; abgesetzt?: boolean }[]>([
		{ id: 'alle', label: `Alle (${zahlen.alle})` },
		{ id: 'loeschen', label: `Löschanfragen (${zahlen.loeschen})` },
		{ id: 'aufloesen', label: `Auflösungen (${zahlen.aufloesen})` },
		// Admin-Übergaben, Massen-Löschungen und Hinweise sieht nur die Verwaltung.
		...(verwaltung
			? [
					{ id: 'uebergabe' as const, label: `Übergaben (${zahlen.uebergabe})` },
					{ id: 'massen' as const, label: `Massen-Löschungen (${zahlen.massen})` },
					{ id: 'hinweise' as const, label: `Hinweise (${zahlen.hinweise})`, abgesetzt: true }
				]
			: [])
	]);

	const kinderText = (n: number) => (n === 1 ? '1 Kind' : `${n} Kindern`);
	const gruppenText = (k: Kind) => k.gruppen.map((g) => gruppenName(g)).join(', ') || 'ohne Gruppe';
	const grundText = (a: Loeschanfrage) =>
		a.grund === 'eltern'
			? 'Eltern beantragen die Löschung'
			: `${a.vonName} meldet: nicht mehr dabei`;
	const gruppeName = (id: string) => gruppePerId(id)?.name ?? gruppenName(id);

	/**
	 * Die Wahl als kurzer Satz, z. B. „Kinder → Adler“. Der Pfeil ist ein Icon
	 * (Rework P1), Screenreader hören stattdessen das Wort in `verbindung`.
	 */
	function wahlZiel(wahl: AufloesungsWahl): { verbindung: string; ziel: string } {
		if (wahl.art === 'verschieben') return { verbindung: 'zu', ziel: gruppeName(wahl.zielGruppe) };
		if (wahl.art === 'herausnehmen') return { verbindung: 'zu', ziel: 'Nicht zugeordnet' };
		return { verbindung: ':', ziel: 'nicht mehr dabei' };
	}

	// --- Löschanfragen ---------------------------------------------------------
	let gewaehlt = $state<LoeschZeile>();
	let loeschenOffen = $state(false);
	let ablehnenOffen = $state(false);
	let behaltenOffen = $state(false);

	let begruendung = $state('');
	let versucht = $state(false);
	const begruendungFehlerText = $derived(versucht ? begruendungFehler(begruendung) : undefined);

	function waehle(z: LoeschZeile, oeffnen: () => void) {
		gewaehlt = z;
		oeffnen();
	}

	function ablehnenOeffnen(z: LoeschZeile) {
		begruendung = '';
		versucht = false;
		waehle(z, () => (ablehnenOffen = true));
	}

	function ablehnenPruefen(): boolean {
		versucht = true;
		if (begruendungFehler(begruendung)) {
			document.getElementById(`begruendung-${uid}`)?.focus();
			return false;
		}
		return true;
	}

	function loeschen() {
		if (!gewaehlt) return;
		const vorname = gewaehlt.kind.vorname;
		const endgueltig = gewaehlt.anfrage.grund === 'eltern';
		if (loeschanfrageBestaetigen(gewaehlt.anfrage.id, heute))
			melden(endgueltig ? `${vorname} ist endgültig gelöscht.` : `${vorname} ist im Papierkorb.`);
		else melden('Das war nicht möglich.');
	}

	function ablehnen() {
		if (!gewaehlt) return;
		if (loeschanfrageAblehnen(gewaehlt.anfrage.id, heute, begruendung))
			melden('Abgelehnt. Die Familie sieht die Begründung bei „Mein Kind“.');
		else melden('Das war nicht möglich.');
	}

	function behalten() {
		if (!gewaehlt) return;
		const vorname = gewaehlt.kind.vorname;
		if (loeschanfrageAblehnen(gewaehlt.anfrage.id, heute))
			melden(`${vorname} ist wieder entsperrt.`);
		else melden('Das war nicht möglich.');
	}

	const loeschEintraege = (z: LoeschZeile) => [
		z.anfrage.grund === 'eltern'
			? { text: 'Ablehnen…', aktion: () => ablehnenOeffnen(z) }
			: { text: 'Doch behalten', aktion: () => waehle(z, () => (behaltenOffen = true)) }
	];

	// --- Auflösungen -----------------------------------------------------------
	let aufloesung = $state<Aufloesungsanfrage>();
	let bestaetigenOffen = $state(false);

	const anzahlKinder = (gruppeId: string) =>
		demo.kinder.filter((k) => k.gruppen.includes(gruppeId)).length;
	const nurIn = (gruppeId: string) =>
		demo.kinder.filter((k) => k.gruppen.length === 1 && k.gruppen[0] === gruppeId).length;

	/** Die Folgen wie im Dialog „Gruppe auflösen“ (GruppeAufloesen.svelte). */
	function folgen(a: Aufloesungsanfrage): string {
		const ziel = a.wahl.art === 'verschieben' ? gruppeName(a.wahl.zielGruppe) : undefined;
		return aufloesungFolgen(a.wahl.art, ziel ? anzahlKinder(a.gruppeId) : nurIn(a.gruppeId), ziel);
	}

	function bestaetigen() {
		if (!aufloesung) return;
		const name = gruppeName(aufloesung.gruppeId);
		if (aufloesungBestaetigen(aufloesung.id, heute)) melden(`Gruppe ${name} aufgelöst.`);
		else melden('Das war nicht möglich.');
	}

	function zurueckziehen(a: Aufloesungsanfrage) {
		const kopie = $state.snapshot(a);
		if (aufloesungZurueckziehen(a.id))
			melden('Anfrage zurückgezogen.', { rueckgaengig: () => aufloesungWiederherstellen(kopie) });
		else melden('Das war nicht möglich.');
	}

	const darfZurueckziehen = (a: Aufloesungsanfrage) => a.vonId === ich().id || verwaltung;

	// --- Massen-Hinweise -------------------------------------------------------
	const hinweisText = (h: Papierkorbeintrag) =>
		`${h.vonName} hat die Gruppe ${h.gruppe?.name ?? ''} samt ${kinderText(h.kinder.length)} gelöscht (${datumText(h.geloeschtAm)}).`;

	function gesehen(id: string) {
		if (!massenHinweisGesehen(id)) melden('Das war nicht möglich.');
	}
</script>

<div class="filter">
	<Umschalter bezeichnung="Art der Anfrage" optionen={filterOptionen} bind:wert={filter} />
</div>

{#snippet massenAbschnitt()}
	<section aria-labelledby="hinweise-{uid}">
		<h2 id="hinweise-{uid}">Massen-Löschungen</h2>
		<ul class="liste">
			{#each hinweise as h (h.id)}
				<li class="zeile hinweis">
					<p class="satz">
						{hinweisText(h)}
					</p>
					<div class="knoepfe">
						<ErfolgKnopf art="gelesen" ansage="Zur Kenntnis genommen" onaktion={() => gesehen(h.id)}
							>Zur Kenntnis genommen</ErfolgKnopf
						>
					</div>
				</li>
			{/each}
		</ul>
	</section>
{/snippet}

{#snippet loeschAbschnitt()}
	<section aria-labelledby="loeschen-{uid}">
		<h2 id="loeschen-{uid}">Löschanfragen</h2>
		<ul class="liste">
			{#each loeschZeilen as z (z.anfrage.id)}
				{@const frist = loeschFrist(z.anfrage)}
				<li class="zeile">
					<div class="text">
						<strong>{z.kind.vorname} {z.kind.nachname}</strong>
						<span class="info">{gruppenText(z.kind)}</span>
						<span class="info">{grundText(z.anfrage)} · {datumText(z.anfrage.datum)}</span>
						{#if z.anfrage.grund === 'eltern'}
							<div class="marken">
								<span class="info" class:vorbei={heute > frist}
									>{heute > frist
										? `Frist war am ${datumText(frist)}`
										: `Frist bis ${datumText(frist)}`}</span
								>
								{#if z.ueberfaellig}
									<span class="marke warnung">seit über 2 Wochen offen</span>
								{/if}
							</div>
						{/if}
					</div>
					<div class="knoepfe">
						<Knopf
							variante="gefahr"
							aria-label="Löschen: {z.kind.vorname} {z.kind.nachname}"
							onclick={() => waehle(z, () => (loeschenOffen = true))}>Löschen</Knopf
						>
						<MehrMenue
							bezeichnung="Löschanfrage {z.kind.vorname} {z.kind.nachname}"
							eintraege={loeschEintraege(z)}
						/>
					</div>
				</li>
			{/each}
		</ul>
	</section>
{/snippet}

{#snippet aufloesAbschnitt()}
	<section aria-labelledby="aufloesen-{uid}">
		<h2 id="aufloesen-{uid}">Gruppe auflösen</h2>
		<ul class="liste">
			{#each aufloesungen as a (a.id)}
				{@const wahl = wahlZiel(a.wahl)}
				<li class="zeile">
					<div class="text">
						<strong>{a.vonName} möchte {gruppeName(a.gruppeId)} auflösen</strong>
						<span class="info"
							>Kinder <Icon name="chevron-right" groesse="1em" /><span class="unsichtbar"
								>{wahl.verbindung}</span
							>
							{wahl.ziel} · {datumText(a.datum)}</span
						>
						{#if !admin}<span class="info">Wartet auf den Admin.</span>{/if}
					</div>
					<div class="knoepfe">
						{#if admin}
							<Knopf
								aria-label="Bestätigen: {gruppeName(a.gruppeId)} auflösen"
								onclick={() => {
									aufloesung = a;
									bestaetigenOffen = true;
								}}>Bestätigen</Knopf
							>
						{/if}
						{#if darfZurueckziehen(a)}
							<MehrMenue
								bezeichnung="Auflösung {gruppeName(a.gruppeId)}"
								eintraege={[{ text: 'Zurückziehen', aktion: () => zurueckziehen(a) }]}
							/>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	</section>
{/snippet}

{#if filter === 'alle'}
	{#if leer}
		<Leer titel="Keine offenen Anfragen" />
	{:else}
		<div class="anfragen">
			{#if hinweise.length}{@render massenAbschnitt()}{/if}
			{#if loeschZeilen.length}{@render loeschAbschnitt()}{/if}
			{#if aufloesungen.length}{@render aufloesAbschnitt()}{/if}
		</div>
	{/if}

	<UebergabeVerwalten stichtag={heute} />

	<div class="hinweise-abstand"><HinweiseVerwaltung stichtag={heute} /></div>
{:else if filter === 'loeschen'}
	{#if loeschZeilen.length}
		<div class="anfragen">{@render loeschAbschnitt()}</div>
	{:else}
		<p class="leer-satz">Keine Löschanfragen.</p>
	{/if}
{:else if filter === 'aufloesen'}
	{#if aufloesungen.length}
		<div class="anfragen">{@render aufloesAbschnitt()}</div>
	{:else}
		<p class="leer-satz">Keine Gruppenauflösungen.</p>
	{/if}
{:else if filter === 'uebergabe'}
	<!-- „Übergabe beantragen…“ bleibt auch ohne offenen Antrag erreichbar. -->
	{#if !offeneUebergabe()}<p class="leer-satz">Keine offene Admin-Übergabe.</p>{/if}
	<UebergabeVerwalten stichtag={heute} />
{:else if filter === 'massen'}
	{#if hinweise.length}
		<div class="anfragen">{@render massenAbschnitt()}</div>
	{:else}
		<p class="leer-satz">Keine Massen-Löschungen.</p>
	{/if}
{:else if zahlen.hinweise}
	<HinweiseVerwaltung stichtag={heute} />
{:else}
	<p class="leer-satz">Keine Hinweise.</p>
{/if}

{#if gewaehlt}
	{#key gewaehlt.anfrage.id}
		<Bestaetigung
			bind:offen={loeschenOffen}
			rueckmeldung="loeschen"
			titel="{gewaehlt.kind.vorname} löschen?"
			bestaetigenText={gewaehlt.anfrage.grund === 'eltern' ? 'Endgültig löschen' : 'Löschen'}
			gefaehrlich
			onbestaetigen={loeschen}
		>
			{#if gewaehlt.anfrage.grund === 'eltern'}
				Die Familie hat das verlangt. Alle Daten sind sofort weg, niemand kann sie zurückholen.
			{:else}
				{gewaehlt.kind.vorname} wird gelöscht. Der Admin kann das 30 Tage lang wiederherstellen.
			{/if}
		</Bestaetigung>

		<Bestaetigung
			bind:offen={ablehnenOffen}
			rueckmeldung="ablehnen"
			titel="Löschanfrage ablehnen"
			bestaetigenText="Ablehnen"
			pruefen={ablehnenPruefen}
			onbestaetigen={ablehnen}
		>
			<div class="inhalt">
				<p>
					{gewaehlt.kind.vorname} wird nicht gelöscht. Die Familie sieht eure Begründung bei „Mein Kind“.
				</p>
				<Feld
					id="begruendung-{uid}"
					label="Begründung für die Familie"
					pflicht
					hilfe="{begruendung.trim()
						.length}/{BEGRUENDUNG_MAX} Zeichen (mindestens {BEGRUENDUNG_MIN})"
					fehler={begruendungFehlerText}
				>
					{#snippet children(a)}
						<textarea {...a} maxlength={BEGRUENDUNG_MAX} bind:value={begruendung}></textarea>
					{/snippet}
				</Feld>
			</div>
		</Bestaetigung>

		<Bestaetigung
			bind:offen={behaltenOffen}
			rueckmeldung="bewahren"
			titel="{gewaehlt.kind.vorname} behalten?"
			bestaetigenText="Doch behalten"
			onbestaetigen={behalten}
		>
			{gewaehlt.kind.vorname} wird entsperrt und steht dann unter ‚Nicht zugeordnet‘.
		</Bestaetigung>
	{/key}
{/if}

{#if aufloesung && admin}
	{#key aufloesung.id}
		<Bestaetigung
			bind:offen={bestaetigenOffen}
			rueckmeldung="verlassen"
			titel="Gruppe {gruppeName(aufloesung.gruppeId)} auflösen?"
			bestaetigenText="Auflösen"
			gefaehrlich
			onbestaetigen={bestaetigen}
		>
			<p class="absatz">
				Die Gruppe {gruppeName(aufloesung.gruppeId)} wird aufgelöst. {folgen(aufloesung)}
			</p>
			<p class="absatz">{AUFLOESUNG_ANDERE_GRUPPEN}</p>
		</Bestaetigung>
	{/key}
{/if}

<style>
	.filter {
		min-width: 0;
		margin-bottom: var(--abstand-4);
	}
	.leer-satz {
		margin: 0 0 var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		color: var(--text-leise);
		max-width: 760px;
	}
	.hinweise-abstand {
		margin-top: var(--abstand-5);
	}
	.hinweise-abstand:empty {
		display: none;
	}
	.anfragen {
		display: grid;
		gap: var(--abstand-5);
		max-width: 760px;
	}
	section {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		min-height: 64px;
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-3);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.zeile.hinweis {
		background: var(--warnung-flaeche);
	}
	.text {
		flex: 1 1 240px;
		min-width: 0;
		display: grid;
		gap: var(--abstand-1);
	}
	.satz {
		flex: 1 1 240px;
		min-width: 0;
		margin: 0;
	}
	.info {
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.info.vorbei {
		color: var(--warnung);
		font-weight: 700;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-2);
		align-items: center;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	.marke.warnung {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.knoepfe {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		margin-left: auto;
	}
	.inhalt {
		display: grid;
		gap: var(--abstand-3);
	}
	.inhalt p,
	.absatz {
		margin: 0;
	}
	.absatz + .absatz {
		margin-top: var(--abstand-2);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
