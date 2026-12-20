/**
 * „Bitte erledigen“ der Startseite und des Leitungsraums als gemeinsame
 * Quelle (Rework P5): Startseite, Leitungsraum und Glocke rufen dieselben
 * Funktionen auf, damit Aufgaben überall gleich lauten und gleich
 * verschwinden. Liest den Demo-Zustand, darum in einem `$derived` aufrufen.
 */
import { briefIstGelesen, briefTitel, familienBriefe } from './elternbriefeAktionen.svelte';
import { infoAufgaben, kindAufgaben, type Aufgabe as StartAufgabe } from '../aufgaben';
import { anwesenheitOffen, aufgaben, type Aufgabe as LeitungsAufgabe } from '../leitung';
import type { Erledigen } from '../minis/leitung';
import {
	istJahreswechselZeit,
	jahreswechselVorschlaege,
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
import { minisErledigen } from './minisErledigen.svelte';
import { kinderLangeOhneGruppe, volljaehrigeOhneKonto } from './hinweisAktionen.svelte';
import { loeschbaresArchiv } from './protokollAktionen.svelte';
import {
	darfUebergabeBestaetigen,
	laufendeUebergabeFuerAdmin,
	offeneUebergabe
} from './uebergabeAktionen.svelte';
import { demo, gelesenInfos } from './zustand.svelte';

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
		...(demo.rolle === 'jugend'
			? []
			: infoAufgaben(
					demo.infos,
					kinder.flatMap((k) => k.gruppen),
					gelesenInfos()
				)),
		// Block F1: ungelesene Elternbriefe (wie Infos, nicht für Jugendliche).
		...(demo.rolle === 'jugend' ? [] : briefAufgaben()),
		...kindAufgaben(vollKinder, istElternKonto(), heute)
	].sort((a, b) => Number(!!b.dringend) - Number(!!a.dringend));
}

/** „Bitte erledigen“ des Leitungsraums für die angemeldete Leitungsperson. */
export function leitungsraumAufgaben(heute: string): LeitungsAufgabe[] {
	// Person ohne Leitungsrolle (z. B. nach `rolleNehmen`): keine Leitungsaufgaben,
	// und `ich()` wäre undefiniert (Review K1).
	if (!demo.personen.some((p) => p.id === demo.ichId)) return [];
	/*
	 * Anwesenheit, Anmeldungen, Wechsel-Anfragen und Jahreswechsel nur für die
	 * eigenen Gruppen (Paket 3, Task 4): Verantwortliche/Admin sollen nicht an
	 * fremde Gruppenstunden erinnert werden. Kinder mit schon offenem Wechsel
	 * zählen beim Jahreswechsel nicht mehr mit.
	 */
	const eigeneIds = eigeneGruppen().map((g) => g.id);
	const offenEigene = anwesenheitOffen(demo.termine, demo.anwesenheit, eigeneIds, heute).length;
	const anmeldungenEigene = eigeneIds.reduce(
		(summe, id) => summe + wartendeAnmeldungen(id).length,
		0
	);
	// `eingehendeWechsel()` liefert für Verantwortliche/Admin bewusst alle Anfragen;
	// die Erinnerung bleibt auf die eigenen Gruppen beschränkt.
	const wechselEigen = eingehendeWechsel().filter((w) => eigeneIds.includes(w.nachGruppe));
	const wechselUeberfaelligAnzahl = wechselEigen.filter((w) =>
		wechselUeberfaellig(w, heute)
	).length;
	const jahreswechselAnzahl = istJahreswechselZeit(heute)
		? eigeneIds.reduce(
				(summe, id) =>
					summe +
					jahreswechselVorschlaege(demo.kinder, demo.gruppen, id, heute).filter(
						({ kind }) => !demo.wechsel.some((w) => w.kindId === kind.id)
					).length,
				0
			)
		: 0;

	/*
	 * Paket 5a: Löschanfragen, Auflösungen und Massen-Löschungs-Hinweise nur für
	 * Verantwortliche und Admin, Auflösungen bestätigen nur der Admin.
	 * Überfällige Löschanträge stehen in einer eigenen, dringenden Zeile.
	 */
	const person = ich();
	const verwaltung = istVerwaltung(person);
	// P0b: Den Minis-Plan führen nur Minis-Verantwortliche und die Verwaltung.
	const minisPlan = darfMinisFuehren(person);
	const loeschUeberfaellig = verwaltung
		? offeneLoeschanfragen().filter((a) => loeschanfrageUeberfaellig(a, heute)).length
		: 0;
	const loeschUebrige = verwaltung ? offeneLoeschanfragen().length - loeschUeberfaellig : 0;

	// Paket 5b Task 6: Was eine eingeschränkte GL nicht darf, steht nicht hier.
	// Wie `glRechtFehlt`, aber unabhängig von der wirkenden Rolle: Die Glocke
	// fragt das auch auf Seiten des Familienbereichs ab (GL zugleich Elternteil).
	const fehlt = (recht: GlRecht) => !!person && !hatGlRecht(person, recht);
	const ohneAnwesenheit = fehlt('anwesenheit');
	const ohneAufnehmen = fehlt('aufnehmen');
	const ohneWechsel = fehlt('wechsel');

	// Paket 7: Admin-Übergabe.
	const uebergabeOffen = offeneUebergabe();

	/*
	 * F1 (#146): Minis-Zahlen aus derselben Liste wie „Bitte erledigen“ auf
	 * /leitung/minis, damit die Summe überall gleich ist.
	 */
	const minis = minisPlan ? minisErledigen() : [];
	const anzahl = (...arten: Erledigen['art'][]) =>
		minis.filter((e) => arten.includes(e.art)).length;

	return aufgaben({
		uebergabeLaeuft: !!laufendeUebergabeFuerAdmin(),
		uebergabeBestaetigen: !!uebergabeOffen && darfUebergabeBestaetigen(uebergabeOffen, heute),
		// P9a: Vertretungen statt Tausche und freier Dienste.
		wartend: anzahl('wartet'),
		frei: anzahl('ohne'),
		werWarDa: anzahl('werWarDa'),
		extraMeldungen: anzahl('extra'),
		extraAbsprung: anzahl('extraAbsprung'),
		gewand: anzahl('gewand'),
		abschied: anzahl('abschied'),
		fundGemeldet: demo.fundGemeldet.length,
		anwesenheitOffen: ohneAnwesenheit ? 0 : offenEigene,
		anmeldungenWartend: ohneAufnehmen ? 0 : anmeldungenEigene,
		wechselOffen: ohneWechsel ? 0 : wechselEigen.length,
		wechselUeberfaellig: ohneWechsel ? 0 : wechselUeberfaelligAnzahl,
		jahreswechsel: ohneWechsel ? 0 : jahreswechselAnzahl,
		loeschanfragen: loeschUebrige,
		loeschanfragenUeberfaellig: loeschUeberfaellig,
		aufloesungen: verwaltung && istAdmin(person) ? offeneAufloesungen().length : 0,
		massenHinweise: verwaltung ? ungeseheneMassenHinweise(heute).length : 0,
		// Paket 5b Task 7: Hinweise, beide Selektoren sind für GL leer.
		ohneGruppeLange: verwaltung ? kinderLangeOhneGruppe(heute).length : 0,
		volljaehrigOhneKonto: verwaltung ? volljaehrigeOhneKonto(heute).length : 0,
		// Paket 6: löschbares Protokoll-Archiv, für alle außer dem Admin 0.
		protokollLoeschbar: loeschbaresArchiv(heute)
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
	if (kinder.length === 0) return [];
	return [
		...infoAufgaben(
			demo.infos,
			kinderDesKontos().flatMap((k) => k.gruppen),
			gelesenInfos()
		),
		...kindAufgaben(kinder, true, heute)
	].sort((a, b) => Number(!!b.dringend) - Number(!!a.dringend));
}

/** „Elternbrief lesen“ für jeden ungelesenen Brief an die eigene Familie (Block F1). */
function briefAufgaben(): StartAufgabe[] {
	return familienBriefe()
		.filter((b) => !briefIstGelesen(b.id))
		.map((b) => ({
			id: `brief:${b.id}`,
			text: 'Neuen Elternbrief lesen',
			unter: briefTitel(b),
			pfad: `/neuigkeiten/brief/${b.id}`
		}));
}
