/**
 * „Bitte erledigen“ der Startseite und des Leitungsraums als gemeinsame
 * Quelle (Rework P5): Startseite, Leitungsraum und Glocke rufen dieselben
 * Funktionen auf, damit Aufgaben überall gleich lauten und gleich
 * verschwinden. Liest den Demo-Zustand, darum in einem `$derived` aufrufen.
 */
import { familienInfos, familienPostBriefe, gelesenVon, istGelesen } from '../post/meine.svelte';
import { geraet } from '../testraum/art';
import { infoAufgaben, kindAufgaben, type Aufgabe as StartAufgabe } from '../aufgaben';
import { formatTag, formatUhrzeit, mehrzahl } from '../format';
import { offeneRueckmeldungen } from '../echt/feedback.svelte';
import { serverGalerie } from '../echt/galerie.svelte';
import { serverUebergabe } from '../echt/uebergabe.svelte';
import { ankommend } from '../echt/wechsel.svelte';
import { wechselTag } from '../testraum/wechsel';
import { funde } from '../fundbuero.svelte';
import { aufgaben, tagPlus, type Aufgabe as LeitungsAufgabe } from '../leitung';
import { erledigenSchluessel, type Erledigen } from '../minis/leitung';
import {
	istJahreswechselZeit,
	jahreswechselVorschlaege,
	WECHSEL_ERINNERN_TAGE,
	wechselUeberfaellig
} from '../verwaltung/gruppen';
import { loeschanfrageUeberfaellig } from '../verwaltung/loeschen';
import type { GlRecht } from '../verwaltung/modell';
import { darfMinisFuehren, hatGlRecht, istAdmin, istVerwaltung } from '../verwaltung/rechte';
import {
	eigeneGruppen,
	eingehendeWechsel,
	ich,
	offeneAufloesungen,
	offeneLoeschanfragen,
	ungeseheneMassenHinweise,
	wartendeAnmeldungen
} from './auswahl.svelte';
import { istKindVonPerson } from '../verwaltung/doppelrolle';
import { eigeneKinder, istElternKonto, kinderDesKontos, meineKinder } from './familie.svelte';
import { gruppenName } from './gruppenNamen.svelte';
import { minisErledigen } from './minisErledigen.svelte';
import { kinderLangeOhneGruppe, volljaehrigeOhneKonto } from './hinweisAktionen.svelte';
import { loeschbaresArchiv } from './protokollAktionen.svelte';
import {
	darfUebergabeBestaetigen,
	laufendeUebergabeFuerAdmin,
	offeneUebergabe
} from './uebergabeAktionen.svelte';
import { offeneStunden } from './listenJetzt.svelte';
import { istGruppenstunde } from './wochenplan.svelte';
import { demo } from './zustand.svelte';

/** Infos an die eigene Familie samt Gruppen und Gelesenem, wie `infoAufgaben` sie braucht. */
function infoLage(gruppen: string[]): Parameters<typeof infoAufgaben> {
	const infos = familienInfos(gruppen);
	return [infos, infos.map((i) => i.gruppe), gelesenVon('info', infos)];
}

/**
 * „Bitte erledigen“ der Startseite (Eltern, Jugendliche, Mitglieder): nur
 * Pflichten. Dringendes (Notfallkarte, Design-Runde D1) steht ganz vorne,
 * sonst bleibt die Reihenfolge (stabile Sortierung). `kindFilter` ist der
 * Kinder-Filter der Eltern (`demo.kind`, null = alle Kinder).
 */
export function startAufgaben(heute: string, kindFilter: string | null = null): StartAufgabe[] {
	const kinder = eigeneKinder().filter((k) => !kindFilter || k.id === kindFilter);
	const vollKinder = meineKinder().filter((k) => !kindFilter || k.id === kindFilter);
	// P9a (E-P9a-1): kein „Mini-Dienst zusagen“ mehr, eingeteilt heißt: man kommt.
	return [
		...(demo.rolle === 'jugend' ? [] : infoAufgaben(...infoLage(kinder.flatMap((k) => k.gruppen)))),
		// Block F1: ungelesene Elternbriefe (wie Infos, nicht für Jugendliche).
		...(demo.rolle === 'jugend' ? [] : briefAufgaben()),
		...kindAufgaben(vollKinder, istElternKonto(), heute)
	].sort((a, b) => Number(!!b.dringend) - Number(!!a.dringend));
}

/** Wochen voraus, in denen eine Gruppenstunde ohne Programm als offen gilt (wie `Wochenplan`). */
export const PROGRAMM_WOCHEN = 4;

/** Bereiche, nach denen der Leitungsraum bündelt und die Aufgaben-Seite filtert (H9). */
export type AufgabenBereich =
	'gruppen' | 'stunden' | 'minis' | 'verwaltung' | 'uebergabe' | 'fundbuero' | 'galerie';

/**
 * Eine einzelne offene Sache (H9): „Anwesenheit eintragen · Füchse, 27. Nov.“.
 * `art` ist die ID der gebündelten Zeile in `aufgaben()`. Aus dieser Liste
 * zählt `leitungsraumAufgaben`, damit Leitungsraum, Glocke und Aufgaben-Seite
 * nie verschiedene Zahlen zeigen.
 */
export type EinzelAufgabe = {
	id: string;
	art: string;
	bereich: AufgabenBereich;
	titel: string;
	/** Worum es genau geht: Name, Gruppe, Datum. */
	unter: string;
	pfad: string;
	dringend?: boolean;
};

const kindName = (id: string): string => {
	const k = demo.kinder.find((x) => x.id === id);
	return k ? `${k.vorname} ${k.nachname}` : 'Kind nicht mehr da';
};
const wann = (iso: string): string => `${formatTag(iso)}, ${formatUhrzeit(iso)}`;
const tag = (iso: string): string => formatTag(iso.length === 10 ? `${iso}T12:00` : iso);

/** Alles, was für die angemeldete Leitungsperson offen ist, jede Sache einzeln, Dringendes zuerst. */
export function leitungsEinzelAufgaben(heute: string): EinzelAufgabe[] {
	// Person ohne Leitungsrolle (z. B. nach `rolleNehmen`): keine Leitungsaufgaben,
	// und `ich()` wäre undefiniert (Review K1).
	if (!demo.personen.some((p) => p.id === demo.ichId)) return [];
	const person = ich();
	const verwaltung = istVerwaltung(person);
	/*
	 * Anwesenheit, Programm, Anmeldungen, Wechsel-Anfragen und Jahreswechsel nur
	 * für die eigenen Gruppen (Paket 3, Task 4): Verantwortliche/Admin sollen
	 * nicht an fremde Gruppenstunden erinnert werden.
	 *
	 * Paket 5b Task 6: Was eine eingeschränkte GL nicht darf, steht nicht hier.
	 * Wie `glRechtFehlt`, aber unabhängig von der wirkenden Rolle: Die Glocke
	 * fragt das auch auf Seiten des Familienbereichs ab (GL zugleich Elternteil).
	 */
	const eigeneIds = eigeneGruppen().map((g) => g.id);
	const darf = (recht: GlRecht) => hatGlRecht(person, recht);
	const liste: EinzelAufgabe[] = [];

	// Paket 7: Admin-Übergabe.
	const uebergabe = offeneUebergabe();
	const laeuft = laufendeUebergabeFuerAdmin();
	if (laeuft)
		liste.push({
			id: `uebergabe-laeuft:${laeuft.id}`,
			art: 'uebergabe-laeuft',
			bereich: 'uebergabe',
			titel: 'Admin-Übergabe ansehen',
			unter: 'Ein Antrag läuft',
			pfad: '/leitung/verwaltung#anfragen',
			dringend: true
		});
	if (uebergabe && darfUebergabeBestaetigen(uebergabe, heute))
		liste.push({
			id: `uebergabe-bestaetigen:${uebergabe.id}`,
			art: 'uebergabe-bestaetigen',
			bereich: 'uebergabe',
			titel: 'Admin-Übergabe bestätigen',
			unter: 'Ein Antrag wartet auf dich',
			pfad: '/leitung/verwaltung#anfragen'
		});

	if (darf('anwesenheit'))
		for (const t of offeneStunden(eigeneIds, heute))
			liste.push({
				id: `anwesenheit:${t.id}`,
				art: 'anwesenheit',
				bereich: 'gruppen',
				titel: 'Anwesenheit eintragen',
				unter: `${t.titel} · ${tag(t.start)}`,
				pfad: '/leitung/gruppe'
			});
	if (darf('planen')) {
		const ende = tagPlus(heute, PROGRAMM_WOCHEN * 7);
		const ohne = demo.termine
			.filter(
				(t) =>
					eigeneIds.includes(t.gruppe) &&
					t.start.slice(0, 10) >= heute &&
					t.start.slice(0, 10) < ende &&
					!t.programm &&
					istGruppenstunde(t)
			)
			.sort((a, b) => a.start.localeCompare(b.start));
		for (const t of ohne)
			liste.push({
				id: `programm:${t.id}`,
				art: 'programm',
				bereich: 'stunden',
				titel: 'Programm planen',
				unter: `${t.titel} · ${wann(t.start)}`,
				pfad: `/kalender?termin=${t.id}`
			});
	}
	if (darf('aufnehmen'))
		for (const a of eigeneIds.flatMap((id) => wartendeAnmeldungen(id)))
			liste.push({
				id: `anmeldungen:${a.id}`,
				art: 'anmeldungen',
				bereich: 'gruppen',
				titel: 'Anmeldung bestätigen',
				unter: `${a.vorname} ${a.nachname} · ${gruppenName(a.gruppeId)}`,
				pfad: '/leitung/gruppe#aufnehmen',
				dringend: true
			});
	if (darf('wechsel')) {
		// `eingehendeWechsel()` liefert für Verantwortliche/Admin bewusst alle Anfragen;
		// die Erinnerung bleibt auf die eigenen Gruppen beschränkt.
		for (const w of eingehendeWechsel().filter((x) => eigeneIds.includes(x.nachGruppe)))
			liste.push({
				id: `wechsel:${w.id}`,
				art: 'wechsel',
				bereich: 'gruppen',
				titel: 'Wechsel-Anfrage beantworten',
				unter: `${kindName(w.kindId)} · zu ${gruppenName(w.nachGruppe)}`,
				pfad: '/leitung/gruppe#aufnehmen',
				dringend: wechselUeberfaellig(w, heute)
			});
		if (geraet.echt)
			for (const w of eigeneIds.flatMap(ankommend))
				liste.push({
					id: `wechsel:${w.id}`,
					art: 'wechsel',
					bereich: 'gruppen',
					titel: 'Wechsel-Anfrage beantworten',
					unter: `${w.vorname} ${w.nachname} · zu ${gruppenName(w.nach)}`,
					pfad: `/leitung/gruppe?gruppe=${w.nach}#jahreswechsel`,
					dringend: tagPlus(wechselTag(w), WECHSEL_ERINNERN_TAGE) <= heute
				});
		// Kinder mit schon offenem Wechsel zählen beim Jahreswechsel nicht mehr mit.
		if (istJahreswechselZeit(heute))
			for (const id of eigeneIds)
				for (const { kind } of jahreswechselVorschlaege(demo.kinder, demo.gruppen, id, heute))
					if (!demo.wechsel.some((w) => w.kindId === kind.id))
						liste.push({
							id: `jahreswechsel:${id}:${kind.id}`,
							art: 'jahreswechsel',
							bereich: 'gruppen',
							titel: 'Jahreswechsel vorbereiten',
							unter: `${kind.vorname} ${kind.nachname} wächst aus ${gruppenName(id)} heraus`,
							pfad: '/leitung/gruppe#jahreswechsel'
						});
	}

	/*
	 * P0b: Den Minis-Plan führen nur Minis-Verantwortliche und die Verwaltung.
	 * F1 (#146): dieselbe Liste wie „Bitte erledigen“ auf /leitung/minis.
	 */
	if (darfMinisFuehren(person)) for (const e of minisErledigen()) liste.push(minisAufgabe(e));

	for (const f of funde()?.filter((x) => x.gemeldet) ?? []) {
		liste.push({
			id: `fund:${f.id}`,
			art: 'fund',
			bereich: 'fundbuero',
			titel: 'Fundstück übergeben',
			unter: f.was,
			pfad: '/fundbuero'
		});
	}

	if (geraet.echt && serverGalerie()?.fotos)
		for (const a of serverGalerie()?.alben ?? [])
			if (a.offen)
				liste.push({
					id: `fotos:${a.id}`,
					art: 'fotos',
					bereich: 'galerie',
					titel: 'Fotos freigeben',
					unter: `${a.titel} · ${mehrzahl(a.offen, 'Foto', 'Fotos')}`,
					pfad: `/galerie/${a.id}`
				});

	// Dasselbe vom Server (Entscheidung 0056): Was ich darf, steht schon dabei.
	const amServer = serverUebergabe().antrag;
	if (amServer?.widersprechen || amServer?.bestaetigen)
		liste.push({
			id: `uebergabe-server:${amServer.id}`,
			art: amServer.widersprechen ? 'uebergabe-laeuft' : 'uebergabe-bestaetigen',
			bereich: 'uebergabe',
			titel: amServer.widersprechen ? 'Admin-Übergabe ansehen' : 'Admin-Übergabe bestätigen',
			unter: amServer.widersprechen ? 'Ein Antrag läuft' : 'Ein Antrag wartet auf dich',
			pfad: '/leitung/verwaltung#anfragen',
			dringend: amServer.widersprechen
		});

	// Nur Admin und Verantwortliche bekommen welche vom Server (Entscheidung 0026).
	for (const r of offeneRueckmeldungen())
		liste.push({
			id: `rueckmeldung:${r.id}`,
			art: 'rueckmeldungen',
			bereich: 'verwaltung',
			titel: 'Rückmeldung lesen',
			unter: `${r.betreff} · von ${r.name}`,
			pfad: '/leitung/verwaltung#rueckmeldungen'
		});

	/*
	 * Paket 5a: Löschanfragen und Massen-Löschungs-Hinweise nur für
	 * Verantwortliche und Admin, Auflösungen bestätigen nur der Admin.
	 * Paket 5b Task 7: Hinweise zu Kindern ohne Gruppe und Volljährigen.
	 */
	if (verwaltung) {
		const anfragen = '/leitung/verwaltung#anfragen';
		for (const a of offeneLoeschanfragen()) {
			const spaet = loeschanfrageUeberfaellig(a, heute);
			liste.push({
				id: `loeschanfragen:${a.id}`,
				art: spaet ? 'loeschanfragen-ueberfaellig' : 'loeschanfragen',
				bereich: 'verwaltung',
				titel: 'Löschantrag bearbeiten',
				unter: `${kindName(a.kindId)} · ${spaet ? 'überfällig, ' : ''}seit ${tag(a.datum)}`,
				pfad: anfragen,
				dringend: spaet
			});
		}
		if (istAdmin(person))
			for (const a of offeneAufloesungen())
				liste.push({
					id: `aufloesungen:${a.id}`,
					art: 'aufloesungen',
					bereich: 'verwaltung',
					titel: 'Gruppe auflösen bestätigen',
					unter: `${gruppenName(a.gruppeId)} · von ${a.vonName}`,
					pfad: anfragen
				});
		for (const p of ungeseheneMassenHinweise(heute))
			liste.push({
				id: `massen-hinweise:${p.id}`,
				art: 'massen-hinweise',
				bereich: 'verwaltung',
				titel: 'Massen-Löschung ansehen',
				unter: `${mehrzahl(p.kinder.length, 'Kind', 'Kinder')} · von ${p.vonName}`,
				pfad: anfragen
			});
		for (const k of kinderLangeOhneGruppe(heute))
			liste.push({
				id: `ohne-gruppe-lange:${k.id}`,
				art: 'ohne-gruppe-lange',
				bereich: 'gruppen',
				titel: 'Kind einer Gruppe zuteilen',
				unter: `${k.vorname} ${k.nachname} · seit 3 Monaten ohne Gruppe`,
				pfad: anfragen
			});
		for (const k of volljaehrigeOhneKonto(heute))
			liste.push({
				id: `volljaehrig-ohne-konto:${k.id}`,
				art: 'volljaehrig-ohne-konto',
				bereich: 'verwaltung',
				titel: 'Eigenes Konto anbieten',
				unter: `${k.vorname} ${k.nachname} ist volljährig`,
				pfad: anfragen
			});
		// Paket 6: löschbares Protokoll-Archiv, für alle außer dem Admin 0. Eine Sache.
		const alt = loeschbaresArchiv(heute);
		if (alt > 0)
			liste.push({
				id: 'protokoll-archiv',
				art: 'protokoll-archiv',
				bereich: 'verwaltung',
				titel: 'Protokoll-Archiv aufräumen',
				unter: mehrzahl(alt, 'alter Eintrag', 'alte Einträge'),
				pfad: '/leitung/verwaltung/protokoll#archiv'
			});
	}
	return liste.sort((a, b) => Number(!!b.dringend) - Number(!!a.dringend));
}

const MINIS_ART: Record<Erledigen['art'], { art: string; titel: string }> = {
	wartet: { art: 'vertretung', titel: 'Vertretung bestätigen' },
	ohne: { art: 'frei', titel: 'Vertretung finden' },
	werWarDa: { art: 'wer-war-da', titel: 'Wer war da? eintragen' },
	extra: { art: 'extra-meldungen', titel: 'Extra-Dienst bestätigen' },
	extraAbsprung: { art: 'extra-absprung', titel: 'Extra-Dienst neu besetzen' },
	gewand: { art: 'gewand', titel: 'Größeres Gewand suchen' },
	abschied: { art: 'abschied', titel: 'Abschied entscheiden' }
};

/** Wer und wann, je nach Art der Sache. */
function minisUnter(e: Erledigen): string {
	if ('vertretung' in e) {
		const { von, uebernimmt } = e.vertretung;
		const wer =
			e.art === 'wartet' && uebernimmt
				? `${kindName(uebernimmt)} für ${kindName(von)}`
				: `Für ${kindName(von)}`;
		return `${wer} · ${wann(e.gottesdienst.start)}`;
	}
	if (e.art === 'werWarDa') return `${e.gottesdienst.titel} · ${wann(e.gottesdienst.start)}`;
	if ('gottesdienst' in e) return `${kindName(e.miniId)} · ${wann(e.gottesdienst.start)}`;
	return kindName(e.miniId);
}

function minisAufgabe(e: Erledigen): EinzelAufgabe {
	return {
		id: `minis:${erledigenSchluessel(e)}`,
		...MINIS_ART[e.art],
		bereich: 'minis',
		unter: minisUnter(e),
		pfad: '/leitung/minis',
		dringend: e.art === 'wartet'
	};
}

/**
 * „Bitte erledigen“ des Leitungsraums für die angemeldete Leitungsperson,
 * gleiche Sachen in einer Zeile gebündelt (Klassisch, Glocke). Gezählt wird
 * aus `leitungsEinzelAufgaben`.
 */
export function leitungsraumAufgaben(heute: string): LeitungsAufgabe[] {
	const einzeln = leitungsEinzelAufgaben(heute);
	const von = (art: string) => einzeln.filter((a) => a.art === art);
	const anzahl = (art: string) => von(art).length;
	return aufgaben({
		uebergabeLaeuft: anzahl('uebergabe-laeuft') > 0,
		uebergabeBestaetigen: anzahl('uebergabe-bestaetigen') > 0,
		// P9a: Vertretungen statt Tausche und freier Dienste.
		wartend: anzahl('vertretung'),
		frei: anzahl('frei'),
		werWarDa: anzahl('wer-war-da'),
		extraMeldungen: anzahl('extra-meldungen'),
		extraAbsprung: anzahl('extra-absprung'),
		gewand: anzahl('gewand'),
		abschied: anzahl('abschied'),
		fundGemeldet: anzahl('fund'),
		fotos: anzahl('fotos'),
		rueckmeldungen: anzahl('rueckmeldungen'),
		anwesenheitOffen: anzahl('anwesenheit'),
		programmFehlt: anzahl('programm'),
		anmeldungenWartend: anzahl('anmeldungen'),
		wechselOffen: anzahl('wechsel'),
		wechselPfad: von('wechsel')[0]?.pfad,
		wechselUeberfaellig: von('wechsel').filter((a) => a.dringend).length,
		jahreswechsel: anzahl('jahreswechsel'),
		loeschanfragen: anzahl('loeschanfragen'),
		loeschanfragenUeberfaellig: anzahl('loeschanfragen-ueberfaellig'),
		aufloesungen: anzahl('aufloesungen'),
		massenHinweise: anzahl('massen-hinweise'),
		ohneGruppeLange: anzahl('ohne-gruppe-lange'),
		volljaehrigOhneKonto: anzahl('volljaehrig-ohne-konto'),
		// Der Satz nennt die Zahl der Einträge, gezählt wird eine Sache.
		protokollLoeschbar: anzahl('protokoll-archiv') ? loeschbaresArchiv(heute) : 0
	});
}

/**
 * GL zugleich Elternteil (Entscheidung 30.10.): die Familien-Aufgaben des
 * eigenen Eltern-Kontos, für den Abschnitt „Meine Kinder“ im Leitungsraum und
 * für die Glocke. Ungelesene Infos der Gruppen der eigenen Kinder
 * (`kinderDesKontos`) und die Aufgaben zu den Kindern, Dringendes zuerst.
 * Ohne Eltern-Konto leer.
 */
export function elternAufgabenDerLeitung(heute: string): StartAufgabe[] {
	if (demo.hauptrolle !== 'leitung') return [];
	const kinder = demo.kinder.filter((k) => istKindVonPerson(k, demo.ichId, demo.konten));
	// Kinder echter Konten stehen nie im Demo-Speicher, ihre Post kommt vom Server.
	if (kinder.length === 0 && !geraet.echt) return [];
	return [
		...infoAufgaben(...infoLage(kinderDesKontos().flatMap((k) => k.gruppen))),
		...kindAufgaben(kinder, true, heute)
	].sort((a, b) => Number(!!b.dringend) - Number(!!a.dringend));
}

/** „Elternbrief lesen“ für jeden ungelesenen Brief an die eigene Familie (Block F1). */
function briefAufgaben(): StartAufgabe[] {
	return familienPostBriefe()
		.filter((b) => !istGelesen('brief', b.id))
		.map((b) => ({
			id: `brief:${b.id}`,
			text: 'Neuen Elternbrief lesen',
			unter: b.titel,
			pfad: `/neuigkeiten/brief/${b.id}`
		}));
}
