<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import EinladungsLink from '#lib/components/gruppe/EinladungsLink.svelte';
	import KindZuordnenDialog from '#lib/components/gruppe/KindZuordnenDialog.svelte';
	import {
		darfGruppeVerwalten,
		gruppePerId,
		ich,
		sichtbareGruppen
	} from '#lib/demo/auswahl.svelte.ts';
	import {
		ausGruppeNehmen,
		demo,
		einladungErneuern,
		glRechtFehlt,
		nichtMehrDabei,
		wechselVorschlagen,
		wechselZurueckziehen
	} from '#lib/demo/zustand.svelte.ts';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import { ohneElternKontoSetzen } from '#lib/demo/papierAktionen.svelte.ts';
	import { kindLoeschen } from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { mitgliedEntscheidetSelbst } from '#lib/verwaltung/einwilligung.ts';
	import { istGueltig } from '#lib/verwaltung/gruppen.ts';
	import { alterText, type Kind } from '#lib/verwaltung/modell.ts';
	import { istAdmin, istVerwaltung } from '#lib/verwaltung/rechte.ts';
	import { alterAm } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * ⋯-Menü am Kopf des Stammblatts (Paket 3): Wechsel vorschlagen, Einladungs-
	 * Link, aus der Gruppe nehmen, „nicht mehr dabei“. Verwaltet wird die erste
	 * Gruppe des Kindes, die man verwalten darf. Ein Kind ohne Gruppe
	 * („Nicht zugeordnet“) sehen nur Verantwortliche und Admin: Für sie gibt es
	 * nur „Einer Gruppe zuordnen…“ (Follow-up A), den Link und „nicht mehr
	 * dabei“, denn Wechsel und Herausnehmen brauchen eine Gruppe. Ein
	 * gesperrtes Kind („nicht mehr dabei“ gemeldet) bekommt gar kein Menü mehr
	 * (Follow-up B). Nur Verantwortliche und Admin bekommen zusätzlich
	 * „Löschen…“ (Paket 5a, Spez. §5), danach liegt das Kind im Papierkorb.
	 * Nur der Admin schaltet „Ohne Eltern-Konto“ ein oder aus (Paket 5b Task 5,
	 * Spez. §1). Ein volljähriges Mitglied mit eigenem Konto bekommt keinen
	 * Eltern-Link mehr (`einladungErneuern` gäbe `null`). Eingeschränkte Rechte
	 * (Paket 5b Task 6) blenden Wechsel, Eltern-Link („Kinder aufnehmen“) und
	 * Herausnehmen aus; bleibt nichts übrig, gibt es kein Menü. Die Verwaltung
	 * kommt über „Protokoll ansehen“ zum Kind-Protokoll (Paket 6).
	 */
	let { kind, stichtag }: { kind: Kind; stichtag: string } = $props();

	const uid = $props.id();
	const gruppeId = $derived(kind.gruppen.find((g) => darfGruppeVerwalten(g)));
	const gruppe = $derived(gruppeId ? gruppePerId(gruppeId) : undefined);
	const darf = $derived(
		kind.status === 'aktiv' &&
			(gruppe !== undefined || (kind.gruppen.length === 0 && istVerwaltung(ich())))
	);
	const offenerWechsel = $derived(demo.wechsel.find((w) => w.kindId === kind.id));
	const ziele = $derived(demo.gruppen.filter((g) => !kind.gruppen.includes(g.id)));
	const einladung = $derived(
		demo.einladungen.find((e) => e.kindId === kind.id && (e.art ?? 'eltern') === 'eltern')
	);
	const einladungGueltig = $derived(
		einladung ? !einladung.eingeloest && istGueltig(einladung.erstellt, stichtag) : false
	);

	let wechselOffen = $state(false);
	let linkOffen = $state(false);
	let ausGruppeOffen = $state(false);
	let nichtMehrOffen = $state(false);
	let zuordnenOffen = $state(false);
	let loeschenOffen = $state(false);
	let ohneKontoOffen = $state(false);
	const verwaltung = $derived(istVerwaltung(ich()));
	const admin = $derived(istAdmin(ich()));
	const ohneKontoAn = $derived(kind.ohneElternKonto !== undefined);
	// Einschalten nur ohne Eltern (und nicht bei einem eigenen Konto des Kindes).
	const ohneKontoMoeglich = $derived(
		admin && (ohneKontoAn || (kind.eltern.length === 0 && kind.selbst === undefined))
	);
	// Eingeschränkte Rechte (Paket 5b Task 6): gesperrte Einträge stehen nicht im Menü.
	const darfWechsel = $derived(!glRechtFehlt('wechsel'));
	const darfHerausnehmen = $derived(!glRechtFehlt('herausnehmen'));
	const elternLink = $derived(
		!mitgliedEntscheidetSelbst(kind, stichtag) && !glRechtFehlt('aufnehmen')
	);

	// Wechsel: vorgeschlagen wird die Gruppe, in deren Altersbereich das Kind passt.
	let ziel = $state('');
	let zielVersucht = $state(false);
	const zielFehler = $derived(zielVersucht && !ziel ? 'Bitte wähle eine Gruppe.' : undefined);

	function wechselOeffnen() {
		const alter = kind.geburtsdatum ? alterAm(kind.geburtsdatum, stichtag) : undefined;
		const passend =
			alter === undefined
				? undefined
				: ziele.find((g) => g.alterVon <= alter && alter <= g.alterBis);
		ziel = passend?.id ?? (ziele.length === 1 ? ziele[0].id : '');
		zielVersucht = false;
		wechselOffen = true;
	}

	function wechselPruefen(): boolean {
		zielVersucht = true;
		if (ziel) return true;
		document.querySelector<HTMLInputElement>(`#ziele-${uid} input`)?.focus();
		return false;
	}

	function vorschlagen() {
		if (!gruppe) return;
		const name = gruppePerId(ziel)?.name ?? ziel;
		if (wechselVorschlagen(kind.id, gruppe.id, ziel, stichtag))
			melden(`Wechsel vorgeschlagen. Die Leitung der Gruppe ${name} nimmt an.`);
		else melden('Der Wechsel ist so nicht möglich.');
	}

	function zurueckziehen() {
		if (offenerWechsel && wechselZurueckziehen(offenerWechsel.id)) melden('Wechsel zurückgezogen.');
	}

	function linkErzeugen() {
		const ersetzt = einladungGueltig;
		if (einladungErneuern(kind.id, stichtag) === null) return;
		melden(ersetzt ? 'Neuer Link erstellt. Der alte gilt nicht mehr.' : 'Link erstellt.');
		// Der Dialog bleibt offen und zeigt gleich den neuen Link.
		linkOffen = true;
	}

	const nachher = (): Promise<void> => goto(resolve('/leitung/gruppe#kinder' as '/leitung/gruppe'));

	async function herausnehmen() {
		// Vorher merken: Danach ist das Kind nicht mehr in der Gruppe, `gruppe` wird leer.
		const g = gruppe;
		if (!g || !ausGruppeNehmen(kind.id, g.id, stichtag)) return;
		melden(`${kind.vorname} ist nicht mehr in der Gruppe ${g.name}.`);
		await nachher();
	}

	async function nichtMehr() {
		const vorname = kind.vorname;
		if (!nichtMehrDabei(kind.id, gruppe?.id ?? '', stichtag)) {
			melden(`${vorname} ist schon als nicht mehr dabei gemeldet.`);
			return;
		}
		melden(`${vorname} ist als nicht mehr dabei gemeldet.`);
		await nachher();
	}

	function ohneKontoUmschalten() {
		const an = !ohneKontoAn;
		if (!ohneElternKontoSetzen(kind.id, an, stichtag)) {
			melden('Das war nicht möglich.');
			return;
		}
		melden(an ? 'Ohne Eltern-Konto ist eingeschaltet.' : 'Ohne Eltern-Konto ist ausgeschaltet.');
	}

	async function loeschen() {
		const vorname = kind.vorname;
		if (!kindLoeschen(kind.id, stichtag)) {
			melden('Das war nicht möglich.');
			return;
		}
		melden(`${vorname} ist im Papierkorb.`);
		await goto(resolve('/leitung/gruppe'));
	}

	const eintraege = $derived([
		...(!gruppe ? [{ text: 'Einer Gruppe zuordnen…', aktion: () => (zuordnenOffen = true) }] : []),
		...(darfWechsel && gruppe && !offenerWechsel && ziele.length
			? [{ text: 'In andere Gruppe wechseln…', aktion: wechselOeffnen }]
			: []),
		...(darfWechsel && gruppe && offenerWechsel && offenerWechsel.vonGruppe === gruppe.id
			? [{ text: 'Wechsel zurückziehen', aktion: zurueckziehen }]
			: []),
		...(elternLink
			? [{ text: 'Einladungs-Link für die Eltern', aktion: () => (linkOffen = true) }]
			: []),
		...(ohneKontoMoeglich
			? [
					{
						text: ohneKontoAn ? 'Ohne Eltern-Konto ausschalten…' : 'Ohne Eltern-Konto einschalten…',
						aktion: () => (ohneKontoOffen = true)
					}
				]
			: []),
		// Paket 6: Kind-Protokoll, nur für die Verwaltung.
		...(verwaltung
			? [
					{
						text: 'Protokoll ansehen',
						aktion: () =>
							goto(
								resolve(
									`/leitung/verwaltung/protokoll?kind=${encodeURIComponent(kind.id)}` as '/leitung/verwaltung/protokoll'
								)
							)
					}
				]
			: []),
		...(darfHerausnehmen && gruppe
			? [{ text: 'Aus der Gruppe nehmen', aktion: () => (ausGruppeOffen = true) }]
			: []),
		...(darfHerausnehmen
			? [{ text: 'Nicht mehr dabei melden', aktion: () => (nichtMehrOffen = true), gefahr: true }]
			: []),
		...(verwaltung
			? [{ text: 'Löschen…', aktion: () => (loeschenOffen = true), gefahr: true }]
			: [])
	]);
</script>

{#if darf}
	{#if eintraege.length}<MehrMenue bezeichnung={kind.vorname} {eintraege} />{/if}

	{#if !gruppe}
		<KindZuordnenDialog {kind} gruppen={sichtbareGruppen()} {stichtag} bind:offen={zuordnenOffen} />
	{/if}

	<Bestaetigung
		bind:offen={wechselOffen}
		rueckmeldung="senden"
		titel="{kind.vorname} in andere Gruppe wechseln"
		bestaetigenText="Wechsel vorschlagen"
		pruefen={wechselPruefen}
		onbestaetigen={vorschlagen}
	>
		<p class="absatz">
			Die Leitung der neuen Gruppe nimmt den Wechsel an. Bis dahin sieht sie nur Vorname,
			Nachnamen-Initial und Alter.
		</p>
		<fieldset
			id="ziele-{uid}"
			class="ziele"
			aria-describedby={zielFehler ? `ziele-${uid}-fehler` : undefined}
		>
			<legend>Neue Gruppe</legend>
			{#each ziele as g (g.id)}
				<label class="ziel" class:gewaehlt={ziel === g.id}>
					<input type="radio" name="ziel-{uid}" value={g.id} bind:group={ziel} />
					<span class="ziel-name">{g.symbol ? `${g.symbol} ` : ''}{g.name}</span>
					<span class="ziel-alter">{alterText(g)}</span>
				</label>
			{/each}
			{#if zielFehler}<span class="fehler" id="ziele-{uid}-fehler">{zielFehler}</span>{/if}
		</fieldset>
	</Bestaetigung>

	<Bestaetigung
		bind:offen={linkOffen}
		rueckmeldung="erzeugen"
		titel="Einladungs-Link für die Eltern"
		bestaetigenText={einladungGueltig ? 'Neuen Link erstellen' : 'Link erstellen'}
		abbrechenText="Schließen"
		onbestaetigen={linkErzeugen}
	>
		{#if einladung && einladungGueltig}
			<p class="absatz">
				Damit tragen die Eltern Notfallkarte, Erlaubnisse und Abholung von {kind.vorname} selbst ein.
				Ein neuer Link ersetzt den alten sofort.
			</p>
			<EinladungsLink code={einladung.code} erstellt={einladung.erstellt} />
		{:else if einladung?.eingeloest}
			<p class="absatz">
				Die Eltern haben den Link schon benutzt. Brauchen sie einen neuen, erzeug ihn hier.
			</p>
		{:else}
			<p class="absatz">
				{einladung ? 'Der letzte Link ist abgelaufen.' : 'Es gibt noch keinen Link.'} Mit dem Link tragen
				die Eltern Notfallkarte, Erlaubnisse und Abholung von {kind.vorname} selbst ein. Er gilt 14 Tage.
			</p>
		{/if}
	</Bestaetigung>

	{#if gruppe}
		<Bestaetigung
			bind:offen={ausGruppeOffen}
			rueckmeldung="verlassen"
			titel="{kind.vorname} aus der Gruppe {gruppe.name} nehmen?"
			bestaetigenText="Aus der Gruppe nehmen"
			onbestaetigen={herausnehmen}
		>
			{#if kind.gruppen.length === 1}
				{kind.vorname} ist dann in keiner Gruppe mehr und steht bei den Verantwortlichen unter „Nicht
				zugeordnet“.
			{:else}
				{kind.vorname} bleibt in der Gruppe {kind.gruppen
					.filter((g) => g !== gruppe.id)
					.map((g) => gruppenName(g))
					.join(', ')}.
			{/if}
		</Bestaetigung>
	{/if}

	<Bestaetigung
		bind:offen={nichtMehrOffen}
		rueckmeldung="verlassen"
		titel="{kind.vorname} nicht mehr dabei?"
		bestaetigenText="Nicht mehr dabei melden"
		gefaehrlich
		onbestaetigen={nichtMehr}
	>
		{#if gruppe && kind.gruppen.length > 1}
			{kind.vorname} ist auch bei {kind.gruppen
				.filter((g) => g !== gruppe.id)
				.map((g) => gruppenName(g))
				.join(', ')}. Nur aus der Gruppe {gruppe.name} nehmen?
		{:else}
			{kind.vorname} ist danach für die Leitung gesperrt. Die Verantwortlichen bekommen eine Löschanfrage.
			Gelöscht wird erst nach ihrer Bestätigung.
		{/if}
	</Bestaetigung>

	{#if ohneKontoMoeglich}
		<Bestaetigung
			bind:offen={ohneKontoOffen}
			rueckmeldung="speichern"
			titel={ohneKontoAn ? 'Ohne Eltern-Konto ausschalten?' : 'Ohne Eltern-Konto einschalten?'}
			bestaetigenText={ohneKontoAn ? 'Ausschalten' : 'Einschalten'}
			onbestaetigen={ohneKontoUmschalten}
		>
			{#if ohneKontoAn}
				Die Gruppenleitung kann das Stammblatt dann nicht mehr bearbeiten. Hochgeladene Erklärungen
				bleiben.
			{:else}
				Die Gruppenleitung pflegt dann das Stammblatt von {kind.vorname}, Zustimmungen kommen als
				unterschriebene Erklärung.
			{/if}
		</Bestaetigung>
	{/if}

	{#if verwaltung}
		<Bestaetigung
			bind:offen={loeschenOffen}
			rueckmeldung="loeschen"
			titel="{kind.vorname} löschen?"
			bestaetigenText="Löschen"
			gefaehrlich
			onbestaetigen={loeschen}
		>
			{kind.vorname} wird gelöscht. Der Admin kann das 30 Tage lang wiederherstellen.
		</Bestaetigung>
	{/if}
{/if}

<style>
	.absatz {
		margin: 0 0 var(--abstand-3);
	}
	.ziele {
		margin: 0;
		padding: 0;
		border: none;
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
		font-size: var(--text-mittel);
		color: var(--text);
	}
	.ziel {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		min-height: 48px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text);
		cursor: pointer;
	}
	.ziel.gewaehlt {
		border-color: var(--akzent);
		box-shadow: inset 0 0 0 1px var(--akzent);
	}
	.ziel input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.ziel:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.ziel-name {
		font-weight: 700;
	}
	.ziel-alter {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fehler {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
</style>
