<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import EinladungsLink from '#lib/components/gruppe/EinladungsLink.svelte';
	import ErkennungsFoto from '#lib/components/meinkind/ErkennungsFoto.svelte';
	import FotosDialog from '#lib/components/meinkind/FotosDialog.svelte';
	import { tagPlus } from '#lib/leitung.ts';
	import {
		demo,
		einwilligen,
		elternteilEinladen,
		loeschungBeantragen,
		sichtbarkeitSetzen,
		widerrufen
	} from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		mitgliedEntscheidetSelbst,
		widerrufLaeuftBis,
		widerrufWirksamAb,
		type MeinKindRechte
	} from '#lib/verwaltung/einwilligung.ts';
	import { erkennungSeiten } from '#lib/verwaltung/erkennungsfoto.ts';
	import {
		fotoAnmerkungen,
		fotoStand,
		fotosWirksam,
		fotosZusammenfassung
	} from '#lib/verwaltung/fotos.ts';
	import { istGueltig } from '#lib/verwaltung/gruppen.ts';
	import type { FotoSeite, Kind, PapierArt } from '#lib/verwaltung/modell.ts';
	import { papierZustimmung } from '#lib/verwaltung/papier.ts';
	import { alterAm, datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Einwilligungen und Rechte (Paket 4, Spez. §4.2, §4.3, §4.5): Stand je
	 * Einwilligung mit Datum, Widerrufen und erneut Einwilligen, eine Zeile
	 * „Fotos“ mit der Zusammenfassung und dem Dialog dazu (Design-Runde D2), für
	 * Jugendliche „Was sehen deine Eltern?“, für Eltern „Zweites Elternteil
	 * einladen“, für alle „Löschung beantragen“.
	 * Wer was ändern darf, kommt aus `rechte` (dieselbe Regel wie im Zustand).
	 */
	let {
		kind,
		stichtag,
		rechte,
		istSelbst,
		istEltern,
		fotosInErstKarte = false
	}: {
		kind: Kind;
		stichtag: string;
		rechte: MeinKindRechte;
		/** Das angemeldete Konto ist das Kind selbst (Jugendliche, Mitglied ab 18). */
		istSelbst: boolean;
		/** Das angemeldete Konto ist ein Elternkonto. */
		istEltern: boolean;
		/**
		 * Die Erst-Karte „Kurz zum Datenschutz“ steht gerade über dem Stammblatt
		 * und hat die Foto-Zeile (Re-Review D2): Dann fehlt sie hier, damit es zu
		 * jedem Zeitpunkt genau eine Stelle mit „Ändern“ gibt.
		 */
		fotosInErstKarte?: boolean;
	} = $props();

	const e = $derived(kind.einwilligung);
	const volljaehrig = $derived(mitgliedEntscheidetSelbst(kind, stichtag));
	const alter = $derived(kind.geburtsdatum ? alterAm(kind.geburtsdatum, stichtag) : undefined);
	// 14–17 mit eigenem Konto: eigene Foto-Seite und die Sichtbarkeit (Spez. §4.3).
	const jugendlich = $derived(!!kind.selbst && alter !== undefined && alter >= 14 && alter <= 17);
	const laeuftBis = $derived(widerrufLaeuftBis(e, stichtag));
	const name = $derived(istSelbst ? 'dich' : kind.vorname);

	/** Letzter Tag, an dem die Notfallkarte bei laufendem Widerruf noch sichtbar ist. */
	const letzterTag = (wirksamAb: string) => datumText(tagPlus(wirksamAb, -1));

	// Fotos (seit 20.12. eine Zustimmung): eine Zeile mit dem Stand, darunter die Anmerkungen.
	// Ändern darf das Kind selbst seine eigene Seite, Eltern die Eltern-Seite,
	// solange sie Einwilligungen ändern dürfen (dieselbe Regel wie `fotosSetzen`).
	const fotoAnm = $derived(fotoAnmerkungen(kind, stichtag));
	const fotosText = $derived(
		fotoStand(kind, stichtag) === 'offen'
			? 'Noch nicht gewählt'
			: fotosZusammenfassung(fotosWirksam(kind, stichtag), fotoAnm.length > 0)
	);
	const fotoSeite = $derived<FotoSeite | undefined>(
		istSelbst && kind.selbst ? 'selbst' : istEltern && rechte.einwilligungen ? 'eltern' : undefined
	);
	let fotosOffen = $state(false);
	// Aus dem Elternbrief („Zur Foto-Zustimmung“, `?fotos`): Dialog gleich offen.
	// Danach fällt `?fotos` aus der Adresse, damit Neuladen ihn nicht erneut öffnet.
	onMount(() => {
		if (!page.url.searchParams.has('fotos')) return;
		if (fotoSeite) fotosOffen = true;
		replaceState(resolve('/mehr/kinder/[kind]', { kind: kind.id }), page.state);
	});
	// Foto zum Erkennen (D5): nur wer für diese Seite mitentscheidet (z. B. nicht
	// die Eltern eines Mitglieds ab 18 mit eigenem Konto).
	const erkennungSeite = $derived(
		fotoSeite && erkennungSeiten(kind, stichtag).includes(fotoSeite) ? fotoSeite : undefined
	);

	let widerrufOffen = $state(false);
	const vorschau = $derived(widerrufWirksamAb(kind.id, demo.termine, stichtag));

	function oeffneWiderruf() {
		widerrufOffen = true;
	}

	function widerrufBestaetigen() {
		const ergebnis = widerrufen(kind.id, 'gesundheit', stichtag, demo.termine);
		if (!ergebnis) return;
		if (ergebnis.titel)
			melden(`Widerrufen. Die Notfallkarte bleibt bis ${letzterTag(ergebnis.wirksamAb)} sichtbar.`);
		else melden('Widerrufen.');
	}

	function zustimmen(art: 'datenschutz' | 'gesundheit') {
		if (einwilligen(kind.id, art, stichtag)) melden('Danke, eingewilligt.');
	}

	// Kommt die Zustimmung aus einer Papier-Erklärung (Paket 5b, Spez. §4.4),
	// steht „✓ Papier, {Datum}“ statt des normalen Datums (der Haken ist ein Icon,
	// Rework P1). Einwilligen oder Widerrufen hier löst die Papier-Quelle ab.
	function papierStand(art: PapierArt): string | undefined {
		const n = papierZustimmung(kind, art);
		return n ? `Papier, ${datumText(n.datum)}` : undefined;
	}

	// Stand einer Einwilligung mit Widerruf, als Zeile.
	function stand(eintrag: { am: string; widerrufenAm?: string } | undefined): string {
		if (!eintrag) return 'Nicht eingewilligt';
		if (eintrag.widerrufenAm) return `Widerrufen am ${datumText(eintrag.widerrufenAm)}`;
		return `Eingewilligt am ${datumText(eintrag.am)}`;
	}
	const gesundheitPapier = $derived(!laeuftBis && papierStand('gesundheit') !== undefined);
	const gesundheitStand = $derived(
		laeuftBis
			? `Widerrufen am ${datumText(e.gesundheit!.widerrufenAm!)}. Die Notfallkarte bleibt bis ${letzterTag(laeuftBis)} sichtbar.`
			: (papierStand('gesundheit') ?? stand(e.gesundheit))
	);

	// Sichtbarkeit für die Eltern (nur das Kind selbst, 14–17).
	const sichtbarkeit = $derived(kind.sichtbarFuerEltern ?? 'alles');
	function sichtbarkeitAendern(wert: 'alles' | 'zustimmungen') {
		if (sichtbarkeitSetzen(kind.id, wert, stichtag))
			melden(
				wert === 'alles'
					? 'Deine Eltern sehen wieder alles.'
					: 'Deine Eltern sehen jetzt nur noch Zustimmungen.'
			);
	}

	// Zweites Elternteil einladen (nur Eltern).
	const einladung = $derived(
		demo.einladungen.find(
			(x) =>
				x.kindId === kind.id &&
				(x.art ?? 'eltern') === 'eltern' &&
				!x.eingeloest &&
				istGueltig(x.erstellt, stichtag)
		)
	);
	function einladen() {
		if (elternteilEinladen(kind.id, stichtag)) melden('Neuer Einladungs-Link erstellt.');
	}

	// Löschung beantragen.
	const loeschanfrage = $derived(demo.loeschanfragen.find((l) => l.kindId === kind.id));
	let loeschenOffen = $state(false);
	const uid = $props.id();

	// Abgelehnte Löschanfrage (Paket 5a, Spez. §5): Datum des Antrags (ältere
	// Einträge ohne `antragVom`: Tag der Ablehnung) und Begründung ohne
	// doppelten Schlusspunkt im Satz.
	const ablehnung = $derived(
		kind.loeschAblehnung
			? {
					vom: datumText(kind.loeschAblehnung.antragVom ?? kind.loeschAblehnung.am),
					grund: kind.loeschAblehnung.begruendung.replace(/\.$/, '')
				}
			: undefined
	);
</script>

<div class="rechte">
	{#if jugendlich && istSelbst}
		<section class="block" aria-labelledby="sicht-{uid}">
			<div class="titelzeile">
				<h3 id="sicht-{uid}">Was sehen deine Eltern?</h3>
				<Erklaerung begriff="elternSicht" />
			</div>
			<Umschalter
				bezeichnung="Was sehen deine Eltern?"
				optionen={[
					{ id: 'alles', label: 'Alles' },
					{ id: 'zustimmungen', label: 'Nur Zustimmungen' }
				]}
				bind:wert={() => sichtbarkeit, sichtbarkeitAendern}
			/>
			<p class="leise">
				{#if sichtbarkeit === 'alles'}
					Deine Eltern sehen dein Stammblatt und die Notfallkarte und können sie mit dir pflegen.
				{:else}
					Deine Eltern sehen nur noch Erlaubnisse und Einwilligungen, die sie geben müssen.
					Stammblatt und Notfallkarte pflegst du allein.
				{/if}
			</p>
		</section>
	{/if}

	<section class="block" aria-labelledby="einw-{uid}">
		<h3 id="einw-{uid}">Einwilligungen</h3>
		{#if !rechte.einwilligungen && istSelbst}
			<p class="leise">Datenschutz und Gesundheitsdaten bestätigen deine Eltern.</p>
		{/if}
		<ul class="zeilen">
			<li>
				<div class="was">
					<strong>Datenschutzinfo</strong>
					<span class="stand"
						>{#if e.datenschutz && papierStand('datenschutz')}<Icon name="check" groesse="1em" />
						{/if}{e.datenschutz
							? (papierStand('datenschutz') ?? `Bestätigt am ${datumText(e.datenschutz)}`)
							: 'Noch nicht bestätigt'}</span
					>
				</div>
			</li>

			<li>
				<div class="was">
					<strong>Gesundheitsdaten (Notfallkarte)</strong>
					<span class="stand" class:laeuft={!!laeuftBis}
						>{#if gesundheitPapier}<Icon name="check" groesse="1em" />
						{/if}{gesundheitStand}</span
					>
				</div>
				{#if rechte.einwilligungen}
					{#if e.gesundheit && !e.gesundheit.widerrufenAm}
						<Knopf
							variante="leise"
							aria-label="Gesundheitsdaten widerrufen"
							onclick={oeffneWiderruf}>Widerrufen…</Knopf
						>
					{:else}
						<ErfolgKnopf
							art="einwilligen"
							ansage="Eingewilligt"
							aria-label="{e.gesundheit ? 'Erneut einwilligen' : 'Einwilligen'}: Gesundheitsdaten"
							onaktion={() => zustimmen('gesundheit')}
							>{e.gesundheit ? 'Erneut einwilligen' : 'Einwilligen'}</ErfolgKnopf
						>
					{/if}
				{/if}
			</li>

			{#if !fotosInErstKarte}
				<li id="fotos">
					<div class="was">
						<strong>Fotos</strong>
						<span class="stand">{fotosText}</span>
						{#each fotoAnm as a (a.seite)}
							<span class="leise klein anmerkung">„{a.text}“</span>
						{/each}
						{#if jugendlich}
							<span class="leise klein"
								>Es gilt, wenn {istSelbst ? 'du und deine Eltern' : `${kind.vorname} und du`} beide zustimmen.</span
							>
						{/if}
					</div>
					{#if fotoSeite}
						<Knopf aria-label="Fotos ändern" onclick={() => (fotosOffen = true)}>Ändern</Knopf>
					{/if}
				</li>
			{/if}
		</ul>
	</section>

	{#if erkennungSeite}
		<section class="block" aria-labelledby="erkennung-{uid}" id="foto-erkennen">
			<h3 id="erkennung-{uid}">Foto zum Erkennen</h3>
			<ErkennungsFoto {kind} {stichtag} seite={erkennungSeite} {istSelbst} />
		</section>
	{/if}

	{#if istEltern && !volljaehrig}
		<section class="block" aria-labelledby="einladen-{uid}">
			<h3 id="einladen-{uid}">Zweites Elternteil</h3>
			<p class="leise">
				Mit dem Link sieht und pflegt das zweite Elternteil {kind.vorname} genauso wie du. Der Link gilt
				14 Tage und lässt sich einmal einlösen.
			</p>
			{#if einladung}
				<EinladungsLink code={einladung.code} erstellt={einladung.erstellt} />
				<div class="aktion">
					<ErfolgKnopf
						art="erzeugen"
						ansage="Neuer Link erstellt"
						variante="leise"
						onaktion={einladen}>Neuen Link erstellen</ErfolgKnopf
					>
				</div>
			{:else}
				<div class="aktion">
					<ErfolgKnopf art="senden" ansage="Einladung erstellt" onaktion={einladen}
						>Zweites Elternteil einladen</ErfolgKnopf
					>
				</div>
			{/if}
		</section>
	{/if}

	<section class="block" aria-labelledby="loeschen-{uid}">
		<h3 id="loeschen-{uid}">Daten löschen</h3>
		{#if loeschanfrage}
			<p class="leise">
				Löschung beantragt am {datumText(loeschanfrage.datum)}. Die Verantwortlichen bestätigen sie
				innerhalb eines Monats. Bis dahin bleibt alles, wie es ist.
			</p>
			<!-- Spez. §5: Angebot vor dem Löschen, den Abenteuer-Pass zu sichern. -->
			<p class="pass"><a href={resolve('/mehr/pass')}>Abenteuer-Pass vorher sichern</a></p>
		{:else}
			{#if ablehnung}
				<InfoBox>
					{#if istSelbst}
						Deine Löschanfrage vom {ablehnung.vom} wurde nicht umgesetzt. Begründung: {ablehnung.grund}.
						Bei Fragen melde dich bei der Jungschar-Leitung. Du kannst dich auch bei der
						Datenschutzbehörde beschweren oder gerichtlich dagegen vorgehen.
					{:else}
						Deine Löschanfrage vom {ablehnung.vom} wurde nicht umgesetzt. Begründung: {ablehnung.grund}.
						Bei Fragen melde dich bei der Jungschar-Leitung. Du kannst dich auch bei der
						Datenschutzbehörde beschweren oder gerichtlich dagegen vorgehen.
					{/if}
				</InfoBox>
			{/if}
			<p class="leise">
				Alle Daten über {name} werden gelöscht, wenn die Verantwortlichen den Antrag bestätigen.
			</p>
			<div class="aktion">
				<Knopf variante="gefahr" onclick={() => (loeschenOffen = true)}>Löschung beantragen</Knopf>
			</div>
		{/if}
	</section>
</div>

{#if fotoSeite}
	<FotosDialog {kind} {stichtag} seite={fotoSeite} bind:offen={fotosOffen} />
{/if}

<Bestaetigung
	bind:offen={widerrufOffen}
	rueckmeldung="zurueckziehen"
	titel="Gesundheitsdaten widerrufen?"
	bestaetigenText="Widerrufen"
	gefaehrlich
	onbestaetigen={widerrufBestaetigen}
>
	{#if vorschau.titel}
		<p>
			Die Notfallkarte bleibt bis Ende von {vorschau.titel} ({letzterTag(vorschau.datum)}) für die
			Lagerleitung sichtbar, damit {kind.vorname} sicher versorgt ist.
		</p>
		<p>
			Danach ist sie ausgeblendet. {istSelbst ? 'Du darfst' : `${kind.vorname} darf`} trotzdem überall
			mitmachen.
		</p>
	{:else}
		<p>
			Die Notfallkarte ist ab sofort ausgeblendet. {istSelbst
				? 'Du darfst'
				: `${kind.vorname} darf`}
			trotzdem überall mitmachen.
		</p>
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={loeschenOffen}
	rueckmeldung="senden"
	titel="Löschung beantragen?"
	bestaetigenText="Löschung beantragen"
	gefaehrlich
	onbestaetigen={() => {
		if (loeschungBeantragen(kind.id, stichtag)) melden('Löschung beantragt.');
	}}
>
	Die Verantwortlichen bekommen die Anfrage und bestätigen sie innerhalb eines Monats. Bis dahin
	bleibt alles, wie es ist.
</Bestaetigung>

<style>
	.rechte {
		display: grid;
		gap: var(--abstand-4);
		max-width: 760px;
	}
	.block {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.block + .block {
		padding-top: var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
	}
	h3 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.zeilen {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.zeilen li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.zeilen li:first-child {
		border-top: none;
		padding-top: 2px;
	}
	.was {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		flex: 1 1 220px;
		min-width: 0;
	}
	.stand {
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.stand.laeuft {
		color: var(--vorschlag-text);
		font-weight: 700;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-klein);
	}
	.aktion {
		display: flex;
	}
	.pass a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--akzent);
		font-weight: 700;
		text-underline-offset: 3px;
	}
	p {
		margin: 0 0 var(--abstand-2);
	}
	.rechte p {
		margin: 0;
	}
</style>
