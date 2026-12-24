/**
 * Glocke (Rework P5, Spez. §4): Meldungen des angemeldeten Benutzerkontos
 * lesen und als gelesen markieren. Gespeicherte Meldungen (Neues) kommen aus
 * `demo.meldungen`, Aufgaben und Infos werden aus demselben Zustand
 * abgeleitet wie „Bitte erledigen“ (`aufgabenJetzt.svelte.ts`): Erledigtes
 * verschwindet von selbst. Liest den Demo-Zustand, darum im `$derived`.
 *
 * `melden`, `meldungenEntfernen` und die Empfänger-Helfer stehen in
 * `zustand.svelte.ts` (die Aktionen dort melden, ohne Kreisimport) und
 * werden hier mit angeboten.
 */
import { briefeFuerGruppen } from '../elternbriefe/pruefung';
import { briefTitel } from './elternbriefeAktionen.svelte';
import type { Aufgabe } from '../aufgaben';
import { tagSchluessel } from '../kalender';
import { aufgabeAlsMeldung, gelesenSchluessel, zusammenfuehren, type Meldung } from '../meldungen';
import {
	elternAufgabenDerLeitung,
	leitungsraumAufgaben,
	startAufgaben
} from './aufgabenJetzt.svelte';
import { navRolle } from './bereich.svelte';
import { minisErinnerungen, vortagErinnerungen } from '../minis/erinnerung';
import { eigeneKinder, kinderDesKontos, meineMiniIds } from './familie.svelte';
import { gruppenName } from './gruppenNamen.svelte';
import { lokalIso } from './minis';
import { alleGottesdienste } from './minisAktionen.svelte';
import { terminErinnerungen } from '../benachrichtigung/modell';
import { benachrichtigung, meineErinnerungsTermine } from './benachrichtigung.svelte';
import { minisErinnerung } from './minisErinnerung.svelte';
import { meineVortagTermine } from './minisExtras.svelte';
import { demo, demoJetzt, gelesenMerken, meineKennung, meineKennungen } from './zustand.svelte';

export {
	familienKennungenDerGruppe,
	kennungenFuerTermin,
	melden,
	meldungenEntfernen
} from './zustand.svelte';

/** Aufgaben-Pfade, die Anfragen sind (Verwaltung, Aufnehmen in die Gruppe). */
const istAnfrage = (pfad: string) =>
	pfad.startsWith('/leitung/verwaltung') || pfad === '/leitung/gruppe#aufnehmen';

/**
 * Abgeleitete Meldungen der wirkenden Rolle (`navRolle()`). Leitung: die
 * Leitungsraum-Aufgaben. Sonst: die Infos der eigenen Gruppen (auch
 * gelesene, damit sie als gelesen stehen bleiben; ID `info:<infoId>` wie auf
 * der Infos-Seite, Zeit = Sendezeit) und die übrigen Aufgaben der
 * Startseite (seit P9a ohne Mini-Dienste). Aufgaben gelten ab Tagesbeginn. Dazu die
 * Erinnerungen an Mini-Dienste (P9e).
 */
function abgeleitet(jetzt: Date): Meldung[] {
	const heute = tagSchluessel(jetzt);
	const ab = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate()).toISOString();
	if (navRolle() === 'leitung')
		return [
			// GL zugleich Elternteil (Review W1): Infos und Aufgaben der eigenen Familie.
			...familienMeldungen(
				kinderDesKontos().flatMap((k) => k.gruppen),
				elternAufgabenDerLeitung(heute),
				ab
			),
			...leitungsraumAufgaben(heute).map((a) =>
				aufgabeAlsMeldung(a, istAnfrage(a.pfad) ? 'anfrage' : 'aufgabe', ab)
			)
		];
	// Wie `startAufgaben`: Jugendliche und Mitglieder bekommen keine Infos.
	const gruppen = demo.rolle === 'jugend' ? [] : eigeneKinder().flatMap((k) => k.gruppen);
	return [
		...familienMeldungen(gruppen, startAufgaben(heute), ab),
		// P9e: Erinnerungen an die eigenen Mini-Dienste (ohne Namen).
		...minisErinnerungen({
			wochen: demo.dienstwochen,
			gottesdienste: alleGottesdienste(),
			vertretungen: demo.vertretungen,
			miniIds: meineMiniIds(),
			einstellung: minisErinnerung(),
			jetzt: lokalIso(jetzt)
		}),
		// F3 (#146): dazu bestätigte Extra-Dienste und Proben mit „Kommt“.
		...vortagErinnerungen(meineVortagTermine(), lokalIso(jetzt), minisErinnerung())
	];
}

/**
 * Infos der `gruppen` (auch gelesene, damit sie als gelesen stehen bleiben;
 * ID `info:<infoId>` wie auf der Infos-Seite, Zeit = Sendezeit, eigene
 * Infos nicht) und die übrigen Familien-Aufgaben als Aufgaben (P9a: kein
 * „Zusagen“ mehr). Die Info-Aufgaben aus `aufgaben` fallen weg.
 */
function familienMeldungen(gruppen: string[], aufgaben: Aufgabe[], ab: string): Meldung[] {
	const ich = meineKennungen();
	const infos: Meldung[] = demo.infos
		.filter((i) => gruppen.includes(i.gruppe) && !(i.vonId && ich.includes(i.vonId)))
		.map((i) => ({
			id: `info:${i.id}`,
			art: 'info',
			text: `Neue Info der ${gruppenName(i.gruppe)}: ${i.betreff}`,
			pfad: `/mehr/infos#${i.id}`,
			zeit: i.zeit
		}));
	// Block F1: Elternbriefe wie Infos (auch gelesene, eigene nicht).
	const briefe: Meldung[] = briefeFuerGruppen(demo.elternbriefe, gruppen)
		.filter((b) => !ich.includes(b.verschickt!.vonId))
		.map((b) => ({
			id: `brief:${b.id}`,
			art: 'info',
			text: `Neuer Elternbrief: ${briefTitel(b)}`,
			pfad: `/neuigkeiten/brief/${b.id}`,
			zeit: b.verschickt!.zeit
		}));
	const uebrige = aufgaben
		.filter((a) => !a.id.startsWith('info:') && !a.id.startsWith('brief:'))
		.map((a) => aufgabeAlsMeldung(a, 'aufgabe', ab));
	return [...infos, ...briefe, ...uebrige];
}

/** Alle Meldungen des angemeldeten Benutzerkontos, neueste zuerst, höchstens 30 Tage alt. */
export function meineMeldungen(jetzt: Date = demoJetzt()): Meldung[] {
	const e = benachrichtigung();
	const leitung = navRolle() === 'leitung';
	// Nur die Glocke wird still: Aufgaben und Neuigkeiten stehen weiter auf ihren Seiten.
	const gewuenscht = (m: Meldung) =>
		(m.art !== 'info' || e.neuigkeiten) &&
		(!leitung || m.art !== 'anfrage' || e.anfragen) &&
		(!leitung || m.art !== 'aufgabe' || e.aufgaben);
	return zusammenfuehren(
		demo.meldungen,
		[...abgeleitet(jetzt), ...terminErinnerungen(meineErinnerungsTermine(), e, jetzt)],
		meineKennungen(),
		jetzt
	).filter(gewuenscht);
}

/** Gelesene Meldungs-IDs des angemeldeten Benutzerkontos. */
export function gelesenListe(): string[] {
	return demo.gelesenJe[meineKennung()] ?? [];
}

/**
 * Meldungen als gelesen merken. Bei Aufgaben mit Anzahl ersetzt
 * `<id>@<anzahl>` den älteren Stand derselben Aufgabe (Review W2).
 */
function merken(liste: Meldung[]): void {
	const ersetzt = new Set(liste.filter((m) => m.anzahl !== undefined).map((m) => `${m.id}@`));
	const kennung = meineKennung();
	const alt = demo.gelesenJe[kennung];
	if (alt && ersetzt.size)
		demo.gelesenJe[kennung] = alt.filter((g) => ![...ersetzt].some((p) => g.startsWith(p)));
	gelesenMerken(liste.map(gelesenSchluessel));
}

/** Eine Meldung als gelesen markieren (bei `info:<id>` gilt die Info auch auf der Infos-Seite). */
export function meldungGelesen(id: string): void {
	const m = meineMeldungen().find((x) => x.id === id);
	if (m) merken([m]);
	else gelesenMerken([id]);
}

/**
 * Gelesen-Stand erledigter Aufgaben vergessen (Nachkontrolle P5): Einträge
 * `aufgabe:<id>` bzw. `aufgabe:<id>@<n>` des angemeldeten Benutzerkontos,
 * deren Basis-ID nicht in `aktiveIds` steht, fallen weg. Kommt die Aufgabe
 * später wieder, ist sie ungelesen. Idempotent, schreibt nur bei Änderung
 * (die Glocke ruft das aus einem `$effect`). `aktiveIds` muss die
 * ungefilterte Liste sein (`meineMeldungen()`, ohne Kinder- oder Ansichtsfilter).
 */
export function erledigteAufgabenVergessen(aktiveIds: string[]): void {
	const kennung = meineKennung();
	const alt = demo.gelesenJe[kennung];
	if (!alt) return;
	const basis = (g: string) => g.replace(/@\d+$/, '');
	const neu = alt.filter((g) => !g.startsWith('aufgabe:') || aktiveIds.includes(basis(g)));
	if (neu.length !== alt.length) demo.gelesenJe[kennung] = neu;
}

/** Alle gerade sichtbaren Meldungen als gelesen markieren. */
export function alleGelesen(): void {
	merken(meineMeldungen());
}
