<script lang="ts">
	import { minisKinder } from '#lib/echt/minis.svelte.ts';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { idsSortiert, nachRolleUndName } from '#lib/minis/sortierung.ts';
	import { tick } from 'svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import { teamDerWoche } from '#lib/demo/minisAnwesenheit.svelte.ts';
	import { dieseWoche, minisDerWoche } from '#lib/minis/leitung.ts';
	import { ohnePatron, patroneVorschlagen, teamName } from '#lib/demo/minisPatrone.svelte.ts';
	import FuehrerscheinDialog from './FuehrerscheinDialog.svelte';
	import { teamFarbe, teamsJetzt, teamUebersicht } from '#lib/minis/wochenband.ts';
	import { dranText } from '#lib/minis/zuletzt.ts';
	import { miniName } from '#lib/minis/namen.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import VorDienstEinstellung from './VorDienstEinstellung.svelte';
	import AbschiedDialog from './AbschiedDialog.svelte';
	import MinisStatus from './MinisStatus.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import TeamDialog from './TeamDialog.svelte';
	import SakristeiDialog from './SakristeiDialog.svelte';
	import { urkundenAnlaesse } from '#lib/demo/minisUrkunde.svelte.ts';
	import { beiEhemaligen, sakristeiJetzt } from '#lib/demo/minisSakristei.svelte.ts';
	import { bestandNachGroesse } from '#lib/minis/sakristei.ts';
	import {
		aenderbareWochen,
		miniInVeroeffentlichtesTeam,
		wocheAenderbar
	} from '#lib/demo/minisPlanAendern.svelte.ts';
	import GewandFehltDialog from './GewandFehltDialog.svelte';
	import AbwesendDialog from './AbwesendDialog.svelte';
	import { wochenDerAusgabe } from '#lib/minis/katalog.ts';
	import type { TeamZeile } from '#lib/minis/wochenband.ts';
	import {
		abschiedFolgenJetzt,
		dankesblattDaten,
		darfVerabschieden,
		ehemalige,
		hoertAuf,
		kommtZurueck,
		offeneAbschiede,
		verabschieden
	} from '#lib/demo/minisAbschied.svelte.ts';
	import { abschiedFolgenText, tagMonat } from '#lib/minis/abschied.ts';
	import { gewandSetzen, vorDienstTextSetzen } from '#lib/demo/minisGewand.svelte.ts';
	import {
		GEWAND_MAX_ZEICHEN,
		GEWAND_MESSHINWEIS,
		GEWAND_VORSCHLAEGE,
		gewandGleich,
		gewandNormal,
		gewandText
	} from '#lib/minis/gewand.ts';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import {
		alleGottesdienste,
		alleMinis,
		alleMinisMitEhemaligen,
		darfPlanFuehren,
		ersatzVorschau,
		zeitraumEintragen,
		zeitraumLoeschen
	} from '#lib/demo/minisAktionen.svelte.ts';
	import {
		geschwisterLoesen,
		geschwisterVerbinden,
		geschwisterVon,
		handVerbunden,
		merkmalSetzen,
		type Merkmal
	} from '#lib/demo/minisPlanAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		minisZahl,
		teamNummern,
		wochenEnde,
		wochenHinweise,
		type Mini
	} from '#lib/minis/dienstwochen.ts';
	import { dranJetzt, einsaetzeJetzt } from '#lib/demo/minisAnwesenheit.svelte.ts';
	import {
		diensteJahrText,
		dienstZaehlung,
		durchschnitt,
		nichtDaText,
		vergleich,
		vergleichWort,
		type Vergleich
	} from '#lib/minis/gerechtigkeit.ts';
	import type { IconName } from '#lib/icons.ts';
	import { istVerwaltung } from '#lib/verwaltung/rechte.ts';

	/*
	 * Reiter „Minis“ im Leitungsraum (Rework P9b, Spez. §3): alle Minis mit
	 * ihren Merkmalen (Obermini, in Vorbereitung), Geschwistern und Zeiten, in
	 * denen sie nicht können. Merkmale gelten sofort, mit Rückgängig in der
	 * Meldung. Jede Aktion prüft selbst, ob das Konto den Plan führen darf.
	 */
	const uid = $props.id();
	const heute = demoStichtag(tagSchluessel(new Date()));

	/*
	 * Gerechtigkeit (P9f1, Spez. §2): je fixem Mini ein Balken mit den
	 * Diensten der letzten 12 Monate, relativ zum Höchstwert, mit feiner
	 * Markierung für den Durchschnitt. Wort und Icon sagen dasselbe wie der
	 * Balken. Sortierbar nach Name oder „seltener zuerst“.
	 */
	const zaehlung = $derived(einsaetzeJetzt());
	const dienste = $derived(dienstZaehlung(zaehlung));
	const schnitt = $derived(durchschnitt(dienste, alleMinis()));
	const hoechst = $derived(
		Math.max(
			1,
			...alleMinis()
				.filter((m) => !m.inVorbereitung)
				.map((m) => dienste.get(m.id) ?? 0)
		)
	);
	const vergleichIcon: Record<Vergleich, IconName> = {
		seltener: 'arrow-down',
		schnitt: 'equal',
		oefter: 'arrow-up'
	};
	type Sortierung = 'name' | 'seltener';
	let sortierung = $state<Sortierung>('name');
	const prozent = (n: number) => `${Math.round((n / hoechst) * 100)}%`;

	const minis = $derived(
		[...alleMinis()].sort(
			(a, b) =>
				(sortierung === 'seltener'
					? Number(!!a.inVorbereitung) - Number(!!b.inVorbereitung) ||
						(dienste.get(a.id) ?? 0) - (dienste.get(b.id) ?? 0)
					: nachRolleUndName(a, b)) || a.name.localeCompare(b.name, 'de')
		)
	);
	// P9f2b §3.3: Namen auch für Ehemalige.
	const namen = $derived(new Map(alleMinisMitEhemaligen().map((m) => [m.id, m.name])));
	const name = (id: string) => miniName(namen, id);
	const oberminis = $derived(minis.filter((m) => m.obermini).length);
	const vorbereitung = $derived(minis.filter((m) => m.inVorbereitung).length);
	const zaehlerRest = $derived(
		`, davon ${oberminis} ${oberminis === 1 ? 'Obermini' : 'Oberminis'} und ${vorbereitung} in Vorbereitung`
	);
	const liste = (ids: readonly string[]) =>
		ids.length < 2 ? ids.join('') : `${ids.slice(0, -1).join(', ')} und ${ids.at(-1)}`;

	const geschwister = (id: string) => geschwisterVon(id).filter((x) => x !== id);
	/** Geschwister über das gemeinsame Eltern-Konto (lassen sich hier nicht trennen). */
	function kontoGeschwister(id: string): string[] {
		const kontoVon = (x: string) => minisKinder().find((k) => k.id === x)?.eltern[0];
		const konto = kontoVon(id);
		if (!konto) return [];
		return minis.filter((m) => m.id !== id && kontoVon(m.id) === konto).map((m) => m.id);
	}
	const zeitraeumeVon = (id: string) =>
		demo.zeitraeume.filter((z) => z.miniId === id).sort((a, b) => a.von.localeCompare(b.von));
	const tagKurz = (tag: string) => formatTag(`${tag}T12:00`);

	const merkmalText: Record<Merkmal, string> = {
		obermini: 'Obermini',
		inVorbereitung: 'in Vorbereitung'
	};
	function merkmal(m: Mini, welches: Merkmal, wert: boolean) {
		const anderes = welches === 'obermini' ? m.inVorbereitung : m.obermini;
		if (wert && anderes) {
			melden(
				welches === 'obermini'
					? `${m.name} ist in Vorbereitung und kann darum kein Obermini sein.`
					: `${m.name} ist Obermini und kann darum nicht in Vorbereitung sein.`
			);
			return;
		}
		const umkehr = merkmalSetzen(m.id, welches, wert);
		if (umkehr)
			melden(
				wert
					? `${m.name} ist jetzt ${merkmalText[welches]}.`
					: `${m.name} ist nicht mehr ${merkmalText[welches]}.`,
				{ rueckgaengig: umkehr }
			);
	}

	// P9f2b §4.2: Klick auf den Namen (auch bei Ehemaligen) öffnet den Verlauf.
	const verlaufPfad = (id: string) => resolve('/leitung/minis/verlauf/[kind]', { kind: id });

	function eintraege(m: Mini) {
		return [
			m.obermini
				? { text: 'Kein Obermini mehr', aktion: () => merkmal(m, 'obermini', false) }
				: { text: 'Als Obermini markieren', aktion: () => merkmal(m, 'obermini', true) },
			m.inVorbereitung
				? { text: 'Nicht mehr in Vorbereitung', aktion: () => merkmal(m, 'inVorbereitung', false) }
				: { text: 'In Vorbereitung setzen', aktion: () => merkmal(m, 'inVorbereitung', true) },
			...(m.inVorbereitung
				? [{ text: 'Mini-Führerschein', aktion: () => goto(verlaufPfad(m.id)) }]
				: []),
			{ text: 'Geschwister verbinden …', aktion: () => verbindenOeffnen(m.id) },
			...(handVerbunden(m.id)
				? [{ text: 'Geschwister-Verbindung lösen', aktion: () => loesen(m.id), gefahr: true }]
				: []),
			{ text: 'Abwesenheiten', aktion: () => zeitOeffnen(m.id) },
			{ text: 'Gewandgröße ändern', aktion: () => gewandOeffnen(m.id) },
			{ text: 'Verlauf', aktion: () => goto(verlaufPfad(m.id)) },
			// Entscheidung 28.11.: Urkunde zu Aufnahme, Jubiläum oder Abschied.
			...(urkundenAnlaesse(m.id).length
				? [
						{
							text: 'Urkunde drucken',
							aktion: () => goto(resolve('/minis/urkunde/[kind]', { kind: m.id }))
						}
					]
				: []),
			...abschiedEintraege(m.id)
		];
	}

	/*
	 * Abschied (P9f2b §3.2/§3.3): „Verabschieden …“ für aktive Minis ohne
	 * Abschied; mit bestätigtem Abschied, dessen Tag noch kommt, „Kommt
	 * zurück …“. Hat die Familie schon gemeldet, entscheidet die Leitung in
	 * „Bitte erledigen“. Ehemalige stehen eingeklappt unter der Liste.
	 */
	function abschiedEintraege(id: string) {
		if (darfVerabschieden(id))
			return [{ text: 'Verabschieden …', aktion: () => abschiedOeffnen(id) }];
		if (demo.minisMerkmale[id]?.ausgeschieden)
			return [{ text: 'Kommt zurück …', aktion: () => zurueckFragen(id) }];
		return [];
	}
	const gemeldet = $derived(new Set(offeneAbschiede().map((a) => a.miniId)));
	const ehemaligeListe = $derived(
		[...ehemalige()].sort((a, b) => a.name.localeCompare(b.name, 'de'))
	);
	let ehemaligeAuf = $state(false);
	let abschiedMini = $state('');
	let abschiedOffen = $state(false);
	let abschiedNr = $state(0);
	function abschiedOeffnen(id: string) {
		abschiedMini = id;
		abschiedNr += 1;
		abschiedOffen = true;
	}
	function folgenText(id: string, ab: string): string | null {
		const f = abschiedFolgenJetzt(id, ab);
		return f ? abschiedFolgenText(name(id), f) : null;
	}
	function verabschiedenSpeichern(id: string, ab: string): boolean {
		const umkehr = verabschieden(id, ab);
		if (umkehr)
			melden(
				ab > heute ? `${name(id)} hört ab ${tagMonat(ab)} auf.` : `${name(id)} ist verabschiedet.`,
				{ rueckgaengig: umkehr }
			);
		return !!umkehr;
	}
	let zurueckOffen = $state(false);
	let zurueckMini = $state('');
	function zurueckFragen(id: string) {
		zurueckMini = id;
		zurueckOffen = true;
	}
	function zurueckHolen() {
		const umkehr = kommtZurueck(zurueckMini);
		if (umkehr) melden(`${name(zurueckMini)} ist wieder dabei.`, { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}

	/*
	 * Gewandgröße (P9f2b §1.1, P9f2c): Freitext mit Vorschlägen im Dialog
	 * (mittel). Leer = „nicht bekannt“. Unverändert (ohne Groß/Klein und
	 * Leerzeichen): Hinweis statt stillem Knopf.
	 */
	let gewandOffen = $state(false);
	let gewandMini = $state('');
	let gewandWahl = $state('');
	let gewandFehler = $state('');
	const gewandJetzt = (id: string) => demo.minisMerkmale[id]?.gewand;
	function gewandOeffnen(id: string) {
		gewandMini = id;
		const g = gewandJetzt(id);
		gewandWahl = g ?? '';
		gewandFehler = '';
		gewandOffen = true;
	}
	function gewandPruefen(): boolean {
		const g = gewandJetzt(gewandMini);
		const neu = gewandNormal(gewandWahl);
		gewandFehler =
			neu.length > GEWAND_MAX_ZEICHEN
				? `Höchstens ${GEWAND_MAX_ZEICHEN} Zeichen.`
				: (neu === '' ? g === undefined : gewandGleich(g, neu))
					? 'Das ist schon die eingetragene Größe.'
					: '';
		return !gewandFehler;
	}
	function gewandSpeichern() {
		const roh = gewandNormal(gewandWahl);
		const wahl = roh === '' ? null : roh;
		const umkehr = gewandSetzen(gewandMini, wahl);
		if (umkehr)
			melden(`Gewandgröße von ${name(gewandMini)}: ${gewandText(wahl ?? undefined)}.`, {
				rueckgaengig: umkehr
			});
		else melden('Das war nicht möglich.');
	}

	// Einstellung „Vor dem Dienst“ (P9f2b §1.2).
	function vorDienstSpeichern(t: string | null): boolean {
		const umkehr = vorDienstTextSetzen(t);
		if (umkehr)
			melden(t === null ? 'Standardtext gilt wieder.' : 'Gespeichert.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
		return !!umkehr;
	}

	let vorDienstOffen = $state(false);
	let scheinOffen = $state(false);
	// Detail-Dialog je Mini (Wunschliste 30.11.).
	let detailId = $state<string | null>(null);
	let detailOffen = $state(false);
	const detailMini = $derived(detailId ? minis.find((x) => x.id === detailId) : undefined);
	function detailOeffnen(id: string) {
		detailId = id;
		detailOffen = true;
	}

	// Geschwister verbinden: Auswahl eines anderen Minis.
	let verbindenOffen = $state(false);
	let verbindenMini = $state('');
	let partner = $state('');
	let partnerFehlt = $state(false);
	const partnerAuswahl = $derived(
		minis.filter((m) => m.id !== verbindenMini && !geschwister(verbindenMini).includes(m.id))
	);
	function verbindenOeffnen(id: string) {
		verbindenMini = id;
		partner = '';
		partnerFehlt = false;
		verbindenOffen = true;
	}
	function verbindenPruefen() {
		partnerFehlt = !partner;
		return !partnerFehlt;
	}
	function verbinden() {
		const umkehr = geschwisterVerbinden(verbindenMini, partner);
		if (umkehr)
			melden(`${name(verbindenMini)} und ${name(partner)} sind jetzt als Geschwister verbunden.`, {
				rueckgaengig: umkehr
			});
	}
	function loesen(id: string) {
		const umkehr = geschwisterLoesen(id);
		if (umkehr) melden(`Verbindung von ${name(id)} gelöst.`, { rueckgaengig: umkehr });
	}

	// „Wann kann {Name} nicht?“: Zeiträume eintragen und löschen.
	let zeitOffen = $state(false);
	let zeitMini = $state('');
	let von = $state('');
	let bis = $state('');
	let zeitFehler = $state('');
	const gottesdienste = $derived(alleGottesdienste());
	const vorschau = $derived(von && bis && zeitMini ? ersatzVorschau(zeitMini, von, bis) : []);
	function zeitOeffnen(id: string) {
		zeitMini = id;
		von = '';
		bis = '';
		zeitFehler = '';
		loeschenFrage = null;
		zeitOffen = true;
	}
	function zeitPruefen(): boolean {
		zeitFehler =
			!von || !bis
				? 'Bitte „von“ und „bis“ ausfüllen.'
				: von > bis
					? '„Bis“ darf nicht vor „von“ liegen.'
					: '';
		return !zeitFehler;
	}
	function zeitEintragen() {
		const ersatz = vorschau.length;
		const umkehr = zeitraumEintragen(zeitMini, von, bis);
		if (umkehr)
			melden(
				ersatz
					? `Eingetragen. Für ${ersatz === 1 ? '1 Gottesdienst' : `${ersatz} Gottesdienste`} wird Ersatz gesucht.`
					: 'Eingetragen.',
				{ rueckgaengig: umkehr }
			);
	}
	// Löschen fragt direkt in der Zeile nach: Ein Rückgängig in der Meldung wäre
	// hinter dem offenen Dialog nicht erreichbar (Fix-Runde W4).
	let loeschenFrage = $state<string | null>(null);
	function zeitLoeschen(id: string) {
		loeschenFrage = null;
		if (zeitraumLoeschen(id)) melden('Zeitraum gelöscht.');
	}

	/*
	 * Karten „mehr Leben“ (P9f2c Teil B): Teamfarbe (Team der laufenden oder
	 * nächsten eigenen Woche), „Zuletzt dran“ mit dem nächsten Dienst
	 * (Nachschliff: ersetzt das Wochenband, das ohne Legende unklar war),
	 * Gruppen Obermini → Minis → Neulinge (nur bei „Nach Name“), rechts der
	 * Überblick.
	 */
	const veroeffentlicht = $derived(demo.dienstwochen.filter((w) => w.veroeffentlicht));
	/*
	 * Team-Nummern einmal je Darstellung statt je Karte (Review #145): wie
	 * `teamDerWoche` je Ausgabe gezählt; bei überlappenden Ausgaben gilt wie
	 * dort die erste (darum rückwärts eingetragen).
	 */
	const teamNr = $derived(
		new Map(
			[...demo.ausgaben]
				.reverse()
				.flatMap((a) => [...teamNummern(wochenDerAusgabe(a, veroeffentlicht))])
		)
	);
	const teams = $derived(teamsJetzt(heute, veroeffentlicht, (w) => teamNr.get(w.id)));
	const teamVon = (id: string) => teams.get(id);
	const dran = $derived(dranJetzt());
	// Das Datum bricht nie mitten durch („So.,“ / „22. Nov.“): geschützte Leerzeichen.
	const tagFest = (start: string) => formatTag(start).replaceAll(' ', '\u00a0');
	const initiale = (n: string) => n.trim().charAt(0).toLocaleUpperCase('de');
	// Svelte kürzt Leerraum an Blockrändern: Trenner als Ausdruck.
	const TRENNER = ' · ';

	type Gruppe = { id: string; titel?: string; minis: Mini[] };
	const gruppen = $derived.by((): Gruppe[] => {
		if (sortierung !== 'name') return [{ id: 'alle', minis }];
		return [
			{ id: 'obermini', titel: 'Obermini', minis: minis.filter((m) => m.obermini) },
			{
				id: 'minis',
				titel: 'Minis',
				minis: minis.filter((m) => !m.obermini && !m.inVorbereitung)
			},
			{ id: 'neu', titel: 'Neulinge', minis: minis.filter((m) => m.inVorbereitung) }
		].filter((g) => g.minis.length);
	});

	// Überblick: diese Woche, Teams, „Fällt auf“.
	const diese = $derived(dieseWoche(veroeffentlicht, heute));
	const dieseTeam = $derived(diese && !diese.alle ? teamDerWoche(diese) : undefined);
	const dieseMinis = $derived(
		diese && !diese.alle
			? idsSortiert(minisDerWoche(diese, gottesdienste, demo.vertretungen), minis)
			: []
	);
	const teamZeilen = $derived(teamUebersicht(veroeffentlicht, teamDerWoche, heute));
	const teamNrn = $derived(teamZeilen.map((t) => t.nr));
	function patroneFuellen() {
		const umkehr = patroneVorschlagen(teamNrn);
		if (umkehr) melden('Jedes Team hat jetzt einen Patron.', { rueckgaengig: umkehr });
	}
	const gewandFehlt = $derived(minis.filter((m) => !demo.minisMerkmale[m.id]?.gewand).length);
	const abwesendListe = $derived(
		demo.zeitraeume
			.filter((z) => z.von <= heute && heute <= z.bis && minis.some((m) => m.id === z.miniId))
			.map((z) => ({ id: z.miniId, name: name(z.miniId), von: z.von, bis: z.bis }))
			.sort((a, b) => a.name.localeCompare(b.name, 'de') || a.von.localeCompare(b.von))
	);
	const abwesendJetzt = $derived(new Set(abwesendListe.map((e) => e.id)).size);

	/*
	 * Überblick klickbar (P9f2c, Issue #145): Namen öffnen die Aktionen des
	 * Minis, eine Team-Zeile den Dialog „Team N“, die Zeilen in „Fällt auf“
	 * einen Dialog mit den Betroffenen. Nie zwei Dialoge übereinander.
	 */
	/*
	 * Team-Dialog: live aus dem Plan (nach „Verschieben“ sofort aktuell).
	 * Mitglieder aus der ersten noch änderbaren Woche des Teams, sonst aus der
	 * laufenden. Team-Nummern zählen je Ausgabe: nur Wochen derselben Ausgabe.
	 */
	let teamOffen = $state(false);
	let teamAuswahl = $state<{ nr: number; ausgabeId: string } | null>(null);
	function teamOeffnen(t: TeamZeile) {
		const ausgabe = demo.ausgaben.find((a) => t.beginn >= a.beginn && t.beginn <= a.ende);
		if (!ausgabe) return;
		teamAuswahl = { nr: t.nr, ausgabeId: ausgabe.id };
		teamOffen = true;
	}
	const teamWahl = $derived.by(() => {
		if (!teamAuswahl) return null;
		const { nr, ausgabeId } = teamAuswahl;
		const ausgabe = demo.ausgaben.find((a) => a.id === ausgabeId);
		if (!ausgabe) return null;
		const teamWochen = wochenDerAusgabe(ausgabe, veroeffentlicht).filter(
			(w) => !w.alle && wochenEnde(w.beginn) >= heute && teamDerWoche(w) === nr
		);
		const quelle = teamWochen.find((w) => wocheAenderbar(w)) ?? teamWochen[0];
		const mitglieder = idsSortiert(quelle?.minis ?? [], minis).map((id) => {
			const m = minis.find((x) => x.id === id);
			return { id, name: name(id), obermini: !!m?.obermini, neu: !!m?.inVorbereitung };
		});
		const aenderbar = aenderbareWochen(ausgabeId).filter((w) => !w.alle);
		const andere = [
			...new Set(aenderbar.map((w) => teamDerWoche(w)).filter((x): x is number => !!x))
		]
			.filter((x) => x !== nr)
			.sort((a, b) => a - b);
		return {
			nr,
			ausgabeId,
			mitglieder,
			hinweise: quelle ? wochenHinweise({ minis: quelle.minis }, minis) : [],
			wochen: teamWochen.slice(0, 4).map((w) => ({ beginn: w.beginn, laeuft: w.beginn <= heute })),
			verschieben:
				planFuehren && aenderbar.length && andere.length
					? { andere, ab: aenderbar[0].beginn, bis: ausgabe.ende }
					: null
		};
	});
	const planFuehren = $derived(darfPlanFuehren());
	const teamVerschieben = (kindId: string, ziel: number) =>
		teamAuswahl ? miniInVeroeffentlichtesTeam(kindId, teamAuswahl.ausgabeId, ziel) : null;

	// Sakristei (Entscheidung 28.11.): Überblick je Größe in der Seitenleiste, Pflege im Dialog.
	let sakristeiOffen = $state(false);
	const sakristei = $derived(bestandNachGroesse(sakristeiJetzt()));
	const sakristeiFrei = $derived(sakristei.reduce((n, z) => n + z.frei, 0));
	const sakristeiGesamt = $derived(sakristei.reduce((n, z) => n + z.gesamt, 0));
	const gewandBeiEhemaligen = $derived(beiEhemaligen().length);
	const sakristeiMinis = $derived(
		minis
			.map((m) => ({ id: m.id, name: m.name }))
			.sort((a, b) => a.name.localeCompare(b.name, 'de'))
	);

	// „Gewandgröße fehlt“: Liste beim Öffnen festhalten (Zeilen bleiben nach dem Speichern).
	let gewandListeOffen = $state(false);
	let gewandListe = $state<{ id: string; name: string }[]>([]);
	function gewandListeOeffnen() {
		gewandListe = minis
			.filter((m) => !demo.minisMerkmale[m.id]?.gewand)
			.map((m) => ({ id: m.id, name: m.name }));
		gewandListeOffen = true;
	}
	function gewandDirekt(id: string, eingabe: string): string | null {
		const roh = gewandNormal(eingabe);
		if (!roh) return 'Bitte eine Größe eintragen.';
		if (roh.length > GEWAND_MAX_ZEICHEN) return `Höchstens ${GEWAND_MAX_ZEICHEN} Zeichen.`;
		if (gewandGleich(gewandJetzt(id), roh)) return null;
		return gewandSetzen(id, roh) ? null : 'Das war nicht möglich.';
	}

	let abwesendOffen = $state(false);
	async function abwesenheitenVon(id: string) {
		abwesendOffen = false;
		await tick();
		zeitOeffnen(id);
	}
	let ehemaligeTeil = $state<HTMLElement>();
	async function ehemaligeZeigen() {
		ehemaligeAuf = true;
		await tick();
		ehemaligeTeil?.scrollIntoView({ block: 'start' });
	}

	// „Zur Verwaltung“ nur, wenn das Konto die Verwaltung auch öffnen darf.
	const verwaltung = $derived(demo.rolle === 'leitung' && istVerwaltung(ich()));
</script>

{#snippet karte(m: Mini)}
	{@const team = teamVon(m.id)}
	{@const farbe = teamFarbe(team)}
	{@const gewand = demo.minisMerkmale[m.id]?.gewand}
	<!--
		Wunschliste 30.11.: Die Karte zeigt nur Name, Team und Gewand. Ein Klick
		öffnet den Detail-Dialog mit Diensten, Zeiten, Geschwistern und Verlauf.
	-->
	<li
		class="zeile kompakt"
		class:obermini={m.obermini}
		class:neu={m.inVorbereitung}
		style:--team={farbe.farbe}
		style:--team-hell={farbe.hell}
	>
		<span class="avatar" aria-hidden="true">{initiale(m.name)}</span>
		<div class="wer">
			<button
				type="button"
				class="name oeffnen"
				aria-haspopup="dialog"
				onclick={() => detailOeffnen(m.id)}>{m.name}</button
			>
			<span class="unter"
				>{#if team}Team {team}{TRENNER}{/if}<span class:fehlt={!gewand}
					>Gewand: {gewandText(gewand)}</span
				></span
			>
			<!-- Ausnahme: ein bevorstehender Abschied bleibt auf der Karte sichtbar. -->
			{#if hoertAuf(m.id)}
				<span class="abschied"
					><MinisStatus ton="wartet" text="Hört auf ab {tagMonat(hoertAuf(m.id)!)}" /></span
				>
			{:else if gemeldet.has(m.id)}
				<span class="abschied"><MinisStatus ton="wartet" text="Abschied gemeldet" /></span>
			{/if}
		</div>
		<span class="menue-platz"><MehrMenue bezeichnung={m.name} eintraege={eintraege(m)} /></span>
	</li>
{/snippet}

{#snippet details(m: Mini)}
	{@const g = geschwister(m.id)}
	{@const zeiten = zeitraeumeVon(m.id).length}
	{@const n = dienste.get(m.id) ?? 0}
	{@const nichtDa = zaehlung.get(m.id)?.nichtDa ?? 0}
	{@const v = vergleich(n, schnitt)}
	<div class="detail">
		{#if m.obermini || m.inVorbereitung || hoertAuf(m.id) || gemeldet.has(m.id)}
			<span class="marken">
				{#if m.obermini}<span class="marke obermini"
						><Icon name="shield-check" groesse="0.95em" /> Obermini</span
					>{/if}
				{#if m.inVorbereitung}<span class="marke vorbereitung">+ in Vorbereitung</span>{/if}
				{#if hoertAuf(m.id)}
					<MinisStatus ton="wartet" text="Hört auf ab {tagMonat(hoertAuf(m.id)!)}" />
				{:else if gemeldet.has(m.id)}
					<MinisStatus ton="wartet" text="Abschied gemeldet" />
				{/if}
			</span>
		{/if}
		<dl class="fakten">
			{#if !m.inVorbereitung}
				<div>
					<dt>Dienste</dt>
					<dd class="gerecht">
						<span class="balken" aria-hidden="true"
							><span class="fuellung ist-{v}" style:width={prozent(n)}></span><span
								class="mittel"
								style:left={prozent(schnitt)}
							></span></span
						>
						<span class="dienste">{diensteJahrText(n)}</span>
						<span class="vergleich ist-{v}"
							><Icon name={vergleichIcon[v]} groesse="0.95em" />{vergleichWort[v]}</span
						>
						{#if nichtDa > 0}<span class="nicht-da">{nichtDaText(nichtDa)}</span>{/if}
					</dd>
				</div>
			{/if}
			<div>
				<dt>Dran</dt>
				<dd class="zuletzt">{dranText(dran.get(m.id), tagFest)}</dd>
			</div>
			<div>
				<dt>Abwesend</dt>
				<dd>
					{zeiten === 0
						? 'keine Abwesenheit eingetragen'
						: zeiten === 1
							? '1 Abwesenheit'
							: `${zeiten} Abwesenheiten`}
				</dd>
			</div>
			{#if g.length}
				<div>
					<dt>Geschwister</dt>
					<dd>
						{liste(g.map(name))}{handVerbunden(m.id) ? ' (von Hand verbunden)' : ''}
					</dd>
				</div>
			{/if}
		</dl>
		<a class="verlauf-link" href={verlaufPfad(m.id)} aria-label="Verlauf von {m.name}"
			>Verlauf ansehen <Icon name="chevron-right" groesse="1em" /></a
		>
	</div>
{/snippet}

<!--
	Reiter „Minis“ vor dem Tageshimmel (P9f2c Teil B): links die Karten, rechts
	(am Handy darüber) der Überblick. Alles steht auf Glas.
-->
<div class="minis-rahmen">
	<div class="minis-flaeche">
		<aside class="ueberblick" aria-label="Überblick">
			{#if diese}
				<section
					class="glas-karte dran"
					aria-labelledby="dran-{uid}"
					style:--team={teamFarbe(dieseTeam).farbe}
				>
					<h2 class="ueberzeile" id="dran-{uid}">Diese Woche dran</h2>
					{#if diese.alle}
						<p class="gross">Woche für alle</p>
					{:else}
						<p class="gross">
							<span class="punkt" aria-hidden="true"></span>{dieseTeam
								? teamName(dieseTeam)
								: minisZahl(dieseMinis.length)}
						</p>
						{#if dieseMinis.length}
							<ul class="marken-liste" aria-label="Minis dieser Woche">
								{#each dieseMinis as id (id)}
									{@const mini = minis.find((x) => x.id === id)}
									<li>
										{#if mini}
											<MehrMenue bezeichnung={mini.name} eintraege={eintraege(mini)} links>
												{#snippet ausloeserInhalt()}
													<Namensmarke
														vorname={name(id)}
														farbe={teamFarbe(dieseTeam).farbe}
														groesse={24}
														obermini={!!mini.obermini}
													/>
												{/snippet}
											</MehrMenue>
										{:else}
											<Namensmarke
												vorname={name(id)}
												farbe={teamFarbe(dieseTeam).farbe}
												groesse={24}
											/>
										{/if}
									</li>
								{/each}
							</ul>
						{/if}
					{/if}
				</section>
			{/if}
			{#if teamZeilen.length}
				<section class="glas-karte teams-karte" aria-labelledby="teams-{uid}">
					<h2 class="karten-titel" id="teams-{uid}">Teams</h2>
					<ul class="reihen">
						{#each teamZeilen as t (t.nr)}
							<li style:--team={teamFarbe(t.nr).farbe}>
								<button
									type="button"
									class="reihe-knopf"
									aria-haspopup="dialog"
									onclick={() => teamOeffnen(t)}
								>
									<span class="wer-team"
										><span class="punkt" aria-hidden="true"></span><b>{teamName(t.nr)}</b><span
											class="anzahl"
											><span class="trenner">{TRENNER}</span>{minisZahl(t.anzahl)}</span
										></span
									>
									<span class="wann" class:jetzt={t.laeuft}
										>{t.laeuft ? 'diese Woche' : tagKurz(t.beginn)}<Icon
											name="chevron-right"
											groesse={16}
										/></span
									>
								</button>
							</li>
						{/each}
					</ul>
					{#if darfPlanFuehren() && ohnePatron(teamNrn).length}
						<button type="button" class="link-knopf" onclick={patroneFuellen}
							>Patrone vorschlagen</button
						>
					{/if}
				</section>
			{/if}
			<section class="glas-karte auffaellig" aria-labelledby="auffaellig-{uid}">
				<h2 class="karten-titel" id="auffaellig-{uid}">Fällt auf</h2>
				{#if gewandFehlt || abwesendJetzt || ehemaligeListe.length}
					<ul class="reihen">
						{#if gewandFehlt}
							<li>
								<button
									type="button"
									class="reihe-knopf"
									aria-haspopup="dialog"
									onclick={gewandListeOeffnen}
									><span>Gewandgröße fehlt</span><b>{gewandFehlt}</b></button
								>
							</li>
						{/if}
						{#if abwesendJetzt}
							<li>
								<button
									type="button"
									class="reihe-knopf"
									aria-haspopup="dialog"
									onclick={() => (abwesendOffen = true)}
									><span>Abwesenheit aktuell</span><b>{abwesendJetzt}</b></button
								>
							</li>
						{/if}
						{#if ehemaligeListe.length}
							<li>
								<span>Ehemalige</span>
								<button type="button" class="link-knopf" onclick={ehemaligeZeigen}
									>{ehemaligeListe.length} ansehen</button
								>
							</li>
						{/if}
					</ul>
				{:else}
					<p class="leise-text">Gerade nichts.</p>
				{/if}
			</section>
			<section class="glas-karte sakristei-karte" aria-labelledby="sakristei-{uid}">
				<h2 class="karten-titel" id="sakristei-{uid}">Sakristei</h2>
				<p class="leise-text">
					{sakristeiGesamt} Gewänder, {sakristeiFrei} frei{#if gewandBeiEhemaligen}, {gewandBeiEhemaligen}
						noch bei Ehemaligen{/if}
				</p>
				<ul class="groessen" aria-label="Frei je Größe">
					{#each sakristei as z (z.groesse)}
						<li class:leer={z.frei === 0}><b>{z.groesse}</b> {z.frei} frei</li>
					{/each}
				</ul>
				<button
					type="button"
					class="link-knopf"
					aria-haspopup="dialog"
					onclick={() => (sakristeiOffen = true)}>Bestand ansehen und pflegen</button
				>
			</section>
			<!-- User 30.11.: „Vor dem Dienst“ als Dialog hinter einem schlanken Knopf statt als Block unten. -->
			<button
				type="button"
				class="glas-karte vor-dienst-knopf"
				aria-haspopup="dialog"
				onclick={() => (vorDienstOffen = true)}
				><Icon name="einstellungen" groesse={18} /><span
					><b>Vor dem Dienst</b><span class="leise-text">Karte für die Familien anpassen</span
					></span
				><Icon name="chevron-right" groesse={18} /></button
			>
			{#if darfPlanFuehren()}
				<button
					type="button"
					class="glas-karte vor-dienst-knopf"
					aria-haspopup="dialog"
					onclick={() => (scheinOffen = true)}
					><Icon name="sparkles" groesse={18} /><span
						><b>Mini-Führerschein</b><span class="leise-text">Punkte für Neulinge anpassen</span
						></span
					><Icon name="chevron-right" groesse={18} /></button
				>
			{/if}
		</aside>

		<section class="alle" aria-label="Alle Minis">
			<div class="glas-karte werkzeugleiste">
				<p class="zaehler">
					<strong>{minisZahl(minis.length)}</strong>{zaehlerRest}
				</p>
				<p class="gezaehlt">
					<Icon name="circle-info" groesse={18} />
					<span>Letzte 12 Monate. Wo abgehakt wurde, zählt, wer da war.</span>
				</p>
				<div class="sortierung" role="group" aria-label="Sortieren">
					<button
						type="button"
						class="pille"
						aria-pressed={sortierung === 'name'}
						onclick={() => (sortierung = 'name')}>Nach Name</button
					>
					<button
						type="button"
						class="pille"
						aria-pressed={sortierung === 'seltener'}
						onclick={() => (sortierung = 'seltener')}>Seltener zuerst</button
					>
				</div>
			</div>

			{#each gruppen as gr (gr.id)}
				{#if gr.titel}
					<h2 class="gruppe" id="gruppe-{gr.id}-{uid}">
						{#if gr.id === 'obermini'}<Icon
								name="shield-check"
								groesse={14}
							/>{/if}{gr.titel}{TRENNER}{gr.minis.length}
					</h2>
				{/if}
				<ul
					class="liste"
					aria-labelledby={gr.titel ? `gruppe-${gr.id}-${uid}` : undefined}
					aria-label={gr.titel ? undefined : 'Alle Minis'}
				>
					{#each gr.minis as m (m.id)}{@render karte(m)}{/each}
				</ul>
			{/each}

			{#if ehemaligeListe.length}
				<div class="glas-karte ehemalige" bind:this={ehemaligeTeil}>
					<Zeile
						titel="Ehemalige ({ehemaligeListe.length})"
						aufgeklappt={ehemaligeAuf}
						onclick={() => (ehemaligeAuf = !ehemaligeAuf)}
					/>
					{#if ehemaligeAuf}
						<ul class="liste ehemalige-liste" aria-label="Ehemalige">
							{#each ehemaligeListe as m (m.id)}
								<li class="zeile ehemalig">
									<span class="avatar" aria-hidden="true">{initiale(m.name)}</span>
									<div class="wer">
										<a class="name" href={verlaufPfad(m.id)} aria-label="Verlauf von {m.name}"
											>{m.name}</a
										>
										<span class="marken"><MinisStatus ton="gut" text="Ehemalige*r Mini" /></span>
									</div>
									<MehrMenue
										bezeichnung={m.name}
										eintraege={[
											{ text: 'Verlauf', aktion: () => goto(verlaufPfad(m.id)) },
											...(dankesblattDaten(m.id)
												? [
														{
															text: 'Urkunde drucken',
															aktion: () => goto(resolve('/minis/danke/[kind]', { kind: m.id }))
														}
													]
												: []),
											{ text: 'Kommt zurück …', aktion: () => zurueckFragen(m.id) }
										]}
									/>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
			{/if}

			<InfoBox>
				{#if verwaltung}
					Neue Minis kommen über die Kinder-Verwaltung dazu: Kind anlegen bzw. der Gruppe „Minis“
					zuordnen.
					<a href={resolve('/leitung/verwaltung')}>Zur Verwaltung</a>
				{:else}
					Neue Minis trägt die Jungschar-Verwaltung ein (Gruppe „Minis“).
				{/if}
			</InfoBox>
		</section>
	</div>
</div>

<FuehrerscheinDialog bind:offen={scheinOffen} />
<Bestaetigung
	bind:offen={vorDienstOffen}
	titel="Vor dem Dienst"
	groesse="gross"
	icon="einstellungen"
	erklaerung="Diese Karte sehen die Familien ab dem Sonntag vor ihrer Dienstwoche, mit Gewandgröße und Obermini."
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	<VorDienstEinstellung text={demo.minisVorDienstText} onspeichern={vorDienstSpeichern} />
</Bestaetigung>

{#if detailMini}
	{@const dTeam = teamVon(detailMini.id)}
	<Bestaetigung
		bind:offen={detailOffen}
		titel={detailMini.name}
		groesse="mittel"
		icon="user"
		erklaerung="{dTeam ? `Team ${dTeam}${TRENNER}` : ''}Gewand: {gewandText(
			demo.minisMerkmale[detailMini.id]?.gewand
		)}"
		abbrechen={false}
		bestaetigenText="Fertig"
		onbestaetigen={() => {}}
	>
		{@render details(detailMini)}
	</Bestaetigung>
{/if}

{#if teamWahl}
	<TeamDialog
		bind:offen={teamOffen}
		nr={teamWahl.nr}
		farbe={teamFarbe(teamWahl.nr).farbe}
		mitglieder={teamWahl.mitglieder}
		hinweise={teamWahl.hinweise}
		wochen={teamWahl.wochen}
		verschieben={teamWahl.verschieben}
		onverschieben={teamVerschieben}
	/>
{/if}
<GewandFehltDialog
	bind:offen={gewandListeOffen}
	minis={gewandListe}
	gewand={gewandJetzt}
	onspeichern={gewandDirekt}
/>
<SakristeiDialog bind:offen={sakristeiOffen} minis={sakristeiMinis} />
<AbwesendDialog bind:offen={abwesendOffen} eintraege={abwesendListe} onoeffnen={abwesenheitenVon} />

{#if abschiedMini}
	{@const id = abschiedMini}
	{#key abschiedNr}
		<AbschiedDialog
			bind:offen={abschiedOffen}
			name={name(id)}
			fuer="leitung"
			{heute}
			folgen={(ab) => folgenText(id, ab)}
			onmelden={(e) => verabschiedenSpeichern(id, e.ab)}
		/>
	{/key}
{/if}

<Bestaetigung
	bind:offen={zurueckOffen}
	rueckmeldung="aufnehmen"
	titel="{name(zurueckMini)} kommt zurück?"
	bestaetigenText="Kommt zurück"
	onbestaetigen={zurueckHolen}
>
	{name(zurueckMini)} ist wieder aktiver Mini. Die Einteilungen im Plan kommen nicht automatisch zurück.
</Bestaetigung>

<Bestaetigung
	bind:offen={gewandOffen}
	rueckmeldung="gewand"
	titel="Gewandgröße von {name(gewandMini)}"
	groesse="mittel"
	icon="shirt"
	erklaerung={GEWAND_MESSHINWEIS}
	bestaetigenText="Speichern"
	pruefen={gewandPruefen}
	onbestaetigen={gewandSpeichern}
>
	<div class="felder">
		<Feld
			id="gewand-groesse"
			label="Größe"
			hilfe="Länge in cm, Größe oder Nummer, z. B. 140, M oder 2. Leer lassen = nicht bekannt."
			fehler={gewandFehler}
		>
			{#snippet children(a)}
				<Auswahlfeld
					{...a}
					vorschlaege={GEWAND_VORSCHLAEGE}
					listeName="Gewandgrößen"
					maxlength={GEWAND_MAX_ZEICHEN}
					placeholder="nicht bekannt"
					bind:wert={gewandWahl}
					oneingabe={() => (gewandFehler = '')}
				/>
			{/snippet}
		</Feld>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={verbindenOffen}
	rueckmeldung="verbinden"
	titel="Geschwister von {name(verbindenMini)} verbinden"
	groesse="mittel"
	icon="users"
	bestaetigenText="Verbinden"
	pruefen={verbindenPruefen}
	onbestaetigen={verbinden}
>
	<div class="felder">
		<p class="dialog-text">
			Geschwister dienen im selben Team. Mit gemeinsamem Eltern-Konto passiert das von selbst.
		</p>
		<div class="feld">
			<span aria-hidden="true">Geschwister</span>
			<Klappwahl
				aria-label="Geschwister"
				art="feld"
				wert={partner}
				platzhalter="Bitte wählen"
				optionen={partnerAuswahl.map((p) => ({ wert: p.id, text: p.name }))}
				aria-invalid={partnerFehlt ? 'true' : undefined}
				onwahl={(w) => {
					partner = w;
					partnerFehlt = false;
				}}
			/>
			{#if partnerFehlt}<p class="fehler" role="alert">Bitte wähl ein Geschwister.</p>{/if}
		</div>
		{#if kontoGeschwister(verbindenMini).length}
			<InfoBox>
				Mit {liste(kontoGeschwister(verbindenMini).map(name))} über das Eltern-Konto verbunden. Das lässt
				sich hier nicht trennen.
			</InfoBox>
		{/if}
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={zeitOffen}
	rueckmeldung="kalender"
	titel="Abwesenheiten von {name(zeitMini)}"
	groesse="mittel"
	icon="calendar-x"
	bestaetigenText="Eintragen"
	pruefen={zeitPruefen}
	onbestaetigen={zeitEintragen}
>
	<div class="felder">
		{#if zeitraeumeVon(zeitMini).length}
			<ul class="zeitraeume">
				{#each zeitraeumeVon(zeitMini) as z (z.id)}
					{@const zeitraum = `${tagKurz(z.von)} bis ${tagKurz(z.bis)}`}
					<li>
						<span>{zeitraum}</span>
						{#if loeschenFrage === z.id}
							<span class="nachfrage" role="group" aria-label="Abwesenheit {zeitraum} löschen?">
								<strong>Wirklich löschen?</strong>
								<ErfolgKnopf
									dauer={0}
									ansage="Gelöscht"
									variante="gefahr"
									aria-label="Abwesenheit {zeitraum} löschen"
									onaktion={() => zeitLoeschen(z.id)}>Löschen</ErfolgKnopf
								>
								<Knopf variante="leise" onclick={() => (loeschenFrage = null)}>Abbrechen</Knopf>
							</span>
						{:else}
							<button
								type="button"
								class="icon-knopf"
								aria-label="Abwesenheit {zeitraum} löschen …"
								onclick={() => (loeschenFrage = z.id)}><Icon name="x" groesse={18} /></button
							>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="dialog-text">Noch keine Abwesenheit eingetragen.</p>
		{/if}
		<div class="von-bis">
			<label class="feld">
				<span>Von</span>
				<input id="von-{uid}" type="date" bind:value={von} min={heute} />
			</label>
			<label class="feld">
				<span>Bis</span>
				<input type="date" bind:value={bis} min={von || heute} />
			</label>
		</div>
		{#if zeitFehler}<p class="fehler" role="alert">{zeitFehler}</p>{/if}
		{#if vorschau.length}
			<InfoBox art="achtung" titel="Dafür wird Ersatz gesucht">
				<ul class="ersatz">
					{#each vorschau as v (v.id)}
						{@const gd = gottesdienste.find((x) => x.id === v.gottesdienstId)}
						{#if gd}<li>{formatTag(gd.start)} · {formatUhrzeit(gd.start)} · {gd.titel}</li>{/if}
					{/each}
				</ul>
			</InfoBox>
		{/if}
	</div>
</Bestaetigung>

<style>
	.anzahl {
		white-space: nowrap;
	}
	/*
	 * Fläche „mehr Leben“ (P9f2c Teil B): Karten links, Überblick rechts ab
	 * 960 px Inhaltsbreite, darunter am Handy eine Spalte (Überblick zuerst).
	 */
	.minis-rahmen {
		container-type: inline-size;
	}
	.minis-flaeche {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-4);
		align-items: start;
	}
	/*
	 * Am Handy (schmaler Inhalt) bleibt der Überblick kurz: „Teams“ und „Fällt
	 * auf“ werden je eine Reihe kleiner Pillen (klickbar, 44 px).
	 */
	@container (max-width: 959.98px) {
		.teams-karte,
		.auffaellig {
			padding: var(--abstand-2) var(--abstand-3);
		}
		.teams-karte .karten-titel,
		.auffaellig .karten-titel {
			font-family: var(--schrift-text);
			font-size: var(--text-ueberzeile);
			font-weight: 700;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			color: var(--akzent-dunkel);
		}
		.teams-karte .reihen,
		.auffaellig .reihen {
			display: flex;
			flex-wrap: wrap;
			gap: var(--abstand-1) var(--abstand-2);
		}
		.auffaellig .reihen li {
			flex-direction: row-reverse;
			justify-content: flex-end;
			gap: var(--abstand-1);
			min-height: 44px;
			padding: 0 var(--abstand-3);
			border: 1px solid var(--farbe-linie);
			border-radius: var(--radius-pille);
			background: var(--flaeche);
		}
		.teams-karte .reihen li {
			min-height: 44px;
			border: 1px solid var(--farbe-linie);
			border-radius: var(--radius-pille);
			background: var(--flaeche);
		}
		.teams-karte .reihe-knopf {
			gap: var(--abstand-2);
			padding: 0 var(--abstand-3);
			border-radius: var(--radius-pille);
		}
		.auffaellig .reihen li:has(.reihe-knopf) {
			padding: 0;
		}
		.auffaellig .reihe-knopf {
			flex-direction: row-reverse;
			justify-content: flex-end;
			gap: var(--abstand-1);
			padding: 0 var(--abstand-3);
			border-radius: var(--radius-pille);
		}
		.auffaellig .reihen li:has(.link-knopf) {
			flex-direction: row;
			padding-right: var(--abstand-1);
		}
		.dran .gross {
			font-size: 20px;
			margin-bottom: var(--abstand-1);
		}
	}
	@container (min-width: 960px) {
		.minis-flaeche {
			grid-template-columns: minmax(0, 1fr) 300px;
		}
		.ueberblick {
			grid-column: 2;
			grid-row: 1;
		}
		.alle {
			grid-column: 1;
			grid-row: 1;
		}
	}
	.alle {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.ueberblick {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	/* Glas: fast deckend vor dem Tageshimmel (Kontrast geprüft in tageszeit.spec.ts). */
	.glas-karte {
		box-sizing: border-box;
		min-width: 0;
		padding: var(--abstand-3) var(--abstand-4);
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-gross);
		background: var(--glas);
		box-shadow: 0 14px 30px -24px rgba(11, 74, 80, 0.55);
	}
	.karten-titel {
		margin: 0 0 var(--abstand-1);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 20px;
		color: var(--text);
	}
	.dran {
		background: linear-gradient(
			160deg,
			var(--glas),
			color-mix(in srgb, var(--flaeche-zart) 94%, transparent)
		);
	}
	.gross {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 2px 0 var(--abstand-2);
		font-family: var(--schrift-anzeige);
		font-size: 24px;
		line-height: 1.1;
		color: var(--text);
	}
	.punkt {
		flex: none;
		display: inline-block;
		width: 12px;
		height: 12px;
		border-radius: var(--radius-pille);
		background: var(--team, var(--team-ohne));
	}
	.marken-liste {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-klein);
	}
	.reihen {
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-mittel);
	}
	.reihen li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		min-height: 36px;
		border-top: 1px solid var(--farbe-linie);
		color: var(--text);
	}
	.reihen li:first-child {
		border-top: none;
	}
	/* Ganze Zeile als Knopf (44 px), ohne Bewegung beim Zeigen. */
	.reihe-knopf {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.reihe-knopf:is(:hover, :focus-visible) {
		color: var(--akzent-dunkel);
	}
	.reihe-knopf:is(:hover, :focus-visible) > span:first-child {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.wer-team {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.wann {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		color: var(--text-leise);
	}
	.wann.jetzt {
		color: var(--akzent-dunkel);
		font-weight: 700;
	}
	.wann {
		white-space: nowrap;
	}
	@container (min-width: 960px) {
		/* Schmale Spalte: die Anzahl steht unter dem Namen des Teams. */
		.wer-team {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			align-items: center;
			row-gap: 0;
			padding-block: 6px;
			line-height: 1.35;
		}
		.anzahl {
			grid-column: 2;
			color: var(--text-leise);
		}
		.trenner {
			display: none;
		}
	}
	.link-knopf {
		min-height: 44px;
		padding: 0 var(--abstand-1);
		border: 0;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.link-knopf:is(:hover, :focus-visible) {
		color: var(--akzent-dunkel);
	}
	.leise-text {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.werkzeugleiste {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.zaehler {
		margin: 0;
	}
	.abschied {
		flex-basis: 100%;
	}
	.ehemalige {
		padding: var(--abstand-1) var(--abstand-2);
	}
	.ehemalige-liste {
		margin: var(--abstand-2) 0;
	}
	.gezaehlt {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-2);
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.gezaehlt :global(svg) {
		flex-shrink: 0;
		margin-top: 1px;
		color: var(--akzent-dunkel);
	}
	.sortierung {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-3);
	}
	.pille {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.pille:hover {
		border-color: var(--akzent);
	}
	.pille[aria-pressed='true'] {
		background: var(--navigation);
		border-color: var(--navigation);
		color: var(--flaeche);
	}
	/* Gerechtigkeit (P9f1, Spez. §2): Balken, Zahl, Wort mit Icon. */
	.gerecht {
		flex-basis: 100%;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-2);
		font-size: var(--text-mittel);
	}
	.balken {
		position: relative;
		flex: 0 0 120px;
		height: 8px;
		border-radius: var(--radius-pille);
		background: var(--zweit-flaeche);
		overflow: visible;
	}
	.fuellung {
		position: absolute;
		inset: 0 auto 0 0;
		border-radius: var(--radius-pille);
		background: var(--akzent);
	}
	.fuellung.ist-seltener {
		background: var(--akzent-dunkel);
	}
	.fuellung.ist-oefter {
		background: var(--hinweis-text);
	}
	.mittel {
		position: absolute;
		top: -3px;
		bottom: -3px;
		width: 2px;
		margin-left: -1px;
		background: var(--text);
		border-radius: 1px;
	}
	.dienste {
		color: var(--text);
	}
	.vergleich {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		font-weight: 700;
		background: var(--zweit-flaeche);
		color: var(--text-leise);
	}
	.vergleich.ist-seltener {
		background: var(--flaeche-zart);
		color: var(--akzent-dunkel);
	}
	.vergleich.ist-oefter {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.nicht-da {
		color: var(--text-leise);
		font-size: var(--text-etikett);
	}
	/* Gruppenüberschrift als Glas-Pille: auch vor dem Nachthimmel lesbar. */
	.gruppe {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin: var(--abstand-3) 0 var(--abstand-1);
		padding: 4px var(--abstand-3);
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-pille);
		background: var(--glas);
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent-dunkel);
	}
	.gruppe :global(svg) {
		color: var(--obermini-gold);
	}
	.liste {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	@container (min-width: 620px) {
		.liste {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	/*
	 * Karte je Mini: Teamfarbe als Rand links und im Avatar, Obermini mit
	 * goldenem Ring, Neulinge gestrichelt. Kein Hover-Transform.
	 */
	.zeile {
		display: grid;
		grid-template-columns: 40px minmax(0, 1fr) auto;
		align-items: start;
		gap: var(--abstand-2) var(--abstand-3);
		box-sizing: border-box;
		min-width: 0;
		padding: var(--abstand-3) var(--abstand-1) var(--abstand-3) var(--abstand-3);
		border: 1px solid var(--glas-rand);
		border-left: 5px solid var(--team, var(--team-ohne));
		border-radius: var(--radius-gross);
		background: var(--glas);
		box-shadow: 0 8px 20px -16px rgba(11, 74, 80, 0.5);
	}
	/* Kompakte Karte (Wunschliste 30.11.): ganze Karte öffnet die Details. */
	.zeile.kompakt {
		position: relative;
		align-items: center;
		transition: border-color 0.15s ease;
	}
	.zeile.kompakt:hover {
		border-top-color: var(--akzent);
		border-right-color: var(--akzent);
		border-bottom-color: var(--akzent);
	}
	button.oeffnen {
		font: inherit;
		font-weight: 700;
		padding: 0;
		border: none;
		background: none;
		color: var(--text);
		text-align: start;
		cursor: pointer;
	}
	button.oeffnen::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
	}
	button.oeffnen:focus-visible {
		outline: none;
	}
	.zeile.kompakt:has(button.oeffnen:focus-visible) {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.menue-platz {
		position: relative;
		z-index: 1;
	}
	.detail {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.fakten {
		margin: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.fakten > div {
		display: grid;
		grid-template-columns: 7.5em minmax(0, 1fr);
		gap: var(--abstand-3);
		align-items: baseline;
		padding-bottom: var(--abstand-2);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.fakten dt {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.fakten dd {
		margin: 0;
	}
	.verlauf-link {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		font-weight: 700;
	}
	.zeile.neu {
		border-left-style: dashed;
		border-left-color: var(--obermini-gold);
	}
	.avatar {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		margin-top: 2px;
		border-radius: var(--radius-pille);
		background: radial-gradient(
			circle at 30% 30%,
			var(--team-hell, var(--team-ohne-hell)),
			var(--team, var(--team-ohne))
		);
		color: #ffffff;
		font-weight: 700;
		font-size: var(--text-lesen);
	}
	.obermini .avatar {
		box-shadow:
			0 0 0 2px var(--flaeche),
			0 0 0 4px var(--obermini-gold);
	}
	.neu .avatar {
		box-sizing: border-box;
		border: 2px dashed var(--obermini-gold);
		background: var(--flaeche);
		color: var(--vorschlag-text);
	}
	.wer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px var(--abstand-2);
		min-width: 0;
	}
	.name {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	a.name {
		/* Ziel mindestens 44 px, ohne die Zeile höher zu machen als nötig. */
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-block: -10px;
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 3px;
	}
	a.name:is(:hover, :focus-visible) {
		color: var(--akzent);
		text-decoration-color: currentColor;
	}
	.marken {
		display: inline-flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
	}
	.marke.obermini {
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.marke.vorbereitung {
		background: var(--zweit-flaeche);
		color: var(--text-leise);
	}
	.unter {
		flex-basis: 100%;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.unter .fehlt {
		color: var(--hinweis-text);
		font-weight: 700;
	}
	/* „Zuletzt dran“ (ersetzt das Wochenband): eine ruhige Textzeile. */
	.zuletzt {
		flex-basis: 100%;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	/* Knopf „Vor dem Dienst“ unter der Sakristei (User 30.11.). */
	.vor-dienst-knopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 56px;
		font: inherit;
		text-align: start;
		color: var(--text);
		cursor: pointer;
	}
	.vor-dienst-knopf > span {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	.vor-dienst-knopf :global(svg) {
		flex: none;
		color: var(--akzent);
	}
	.vor-dienst-knopf:hover {
		border-color: var(--akzent);
	}
	.ueberzeile {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent-dunkel);
	}
	.leise {
		flex-basis: 100%;
		color: var(--text-leise);
		font-size: var(--text-mittel);
		overflow-wrap: anywhere;
	}
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-weight: 700;
		color: var(--text);
		min-width: 0;
	}
	.von-bis {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
	}
	input[type='date'] {
		font: inherit;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
	.dialog-text {
		margin: 0;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 700;
	}
	.zeitraeume {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.zeitraeume li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		color: var(--text);
		border-top: 1px solid var(--farbe-linie);
	}
	.zeitraeume li:first-child {
		border-top: none;
	}
	.nachfrage {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--abstand-1) var(--abstand-2);
	}
	.icon-knopf {
		min-width: 44px;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: none;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.icon-knopf:hover,
	.icon-knopf:focus-visible {
		background: var(--zweit-flaeche);
		color: var(--text);
	}
	.ersatz {
		margin: 0;
		padding-left: 1.2em;
	}
	.groessen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-3);
		margin: var(--abstand-2) 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-klein);
	}
	.groessen li.leer {
		color: var(--text-leise);
	}
</style>
