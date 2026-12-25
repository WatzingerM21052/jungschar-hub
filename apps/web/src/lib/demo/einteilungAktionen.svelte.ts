/**
 * Einteilung auf Zeit aus einer Aktion (Paket 5b Task 3, Spez. §1): Die
 * Verwaltung teilt eine GL für die Dauer einer Aktion (ein Termin in
 * `demo.termine` mit `gruppe: 'aktion'` und angemeldeten Kindern in `fuer`)
 * ein, damit sie die angemeldeten Kinder sieht, auch wenn sie nicht zu ihren
 * eigenen Gruppen gehören (`darfKindSehen`, `verwaltung/rechte.ts`). Eigenes
 * Modul, damit `zustand.svelte.ts` schlank bleibt: Es importiert selbst nie
 * `auswahl.svelte.ts` oder eines der `*Aktionen.svelte.ts`-Module, die
 * Aktionen hier dürfen beides importieren.
 */
import { neueKennung } from '../kennung';
import { ich } from './auswahl.svelte';
import { demo, protokollieren } from './zustand.svelte';
import { istVerwaltung } from '../verwaltung/rechte';
import { tagPlus } from '../leitung';
import type { Einteilung } from '../verwaltung/modell';
import type { KalenderTermin } from './termine';

/** Verantwortliche oder Admin, nur in der Leitungsansicht. */
function darfVerwalten(): boolean {
	return demo.rolle === 'leitung' && istVerwaltung(ich());
}

/**
 * Aktionen, die man noch einteilen kann (Paket 5b Task 3): Termine mit
 * `gruppe: 'aktion'` und angemeldeten Kindern (`fuer`), deren letzter Tag
 * (`(ende ?? start).slice(0, 10)`) am oder nach dem Stichtag liegt. Sortiert
 * nach Beginn. Reine Selektion, kein Rechte-Check: Die Oberfläche zeigt die
 * Liste nur der Verwaltung, `einteilungAnlegen` prüft die Rolle selbst.
 */
export function einteilbareAktionen(stichtag: string): KalenderTermin[] {
	return demo.termine
		.filter(
			(t) =>
				t.gruppe === 'aktion' &&
				(t.fuer?.length ?? 0) > 0 &&
				(t.ende ?? t.start).slice(0, 10) >= stichtag
		)
		.sort((a, b) => a.start.localeCompare(b.start));
}

/** Vorlauf einer Einteilung in Tagen (Paket 5c): Standard und Höchstwert. */
export const VORLAUF_STANDARD = 7;
export const VORLAUF_MAX = 30;

/** Ganze Zahl von 0 bis `VORLAUF_MAX`. */
export function vorlaufGueltig(tage: number): boolean {
	return Number.isInteger(tage) && tage >= 0 && tage <= VORLAUF_MAX;
}

/**
 * Nur die Verwaltung teilt eine GL zu einer Aktion ein (Paket 5b Task 3): Die
 * Zielperson muss existieren und `stufe === 'gl'` sein (die Verwaltung sieht
 * ohnehin alles, eine Einteilung wäre dort wirkungslos). Der Termin muss eine
 * Aktion mit `fuer` sein, es darf noch keine Einteilung derselben Person zu
 * derselben Aktion geben. Die Kinder werden beim Anlegen kopiert (nur IDs,
 * die es in `demo.kinder` gibt) — spätere Anmeldungen zur Aktion kommen nicht
 * automatisch dazu, die Oberfläche bietet dafür „Neu einteilen“ (entfernen
 * und neu anlegen) im Menü. Unbekannte Person/Termin, falsche Rolle, ein
 * Termin ohne `fuer`, eine Verantwortliche/Admin als Ziel oder eine doppelte
 * Einteilung ergeben `null`, ohne etwas zu ändern.
 *
 * Vorlauf (Paket 5c): Die Einteilung gilt schon `vorlaufTage` Tage vor dem
 * Start der Aktion, zur Vorbereitung. Eine ganze Zahl von 0 bis 30, Standard
 * 7; alles andere ergibt `null`. `von` enthält den Vorlauf bereits.
 */
export function einteilungAnlegen(
	personId: string,
	terminId: string,
	vorlaufTage: number = VORLAUF_STANDARD
): string | null {
	if (!darfVerwalten()) return null;
	if (!vorlaufGueltig(vorlaufTage)) return null;
	const person = demo.personen.find((p) => p.id === personId);
	if (!person || person.stufe !== 'gl') return null;
	const termin = demo.termine.find((t) => t.id === terminId);
	if (!termin || termin.gruppe !== 'aktion' || !termin.fuer || termin.fuer.length === 0)
		return null;
	if (demo.einteilungen.some((e) => e.personId === personId && e.aktionId === terminId))
		return null;

	const einteilung: Einteilung = {
		id: neueKennung('e'),
		personId,
		kinder: termin.fuer.filter((id) => demo.kinder.some((k) => k.id === id)),
		von: tagPlus(termin.start.slice(0, 10), -vorlaufTage),
		bis: (termin.ende ?? termin.start).slice(0, 10),
		aktionId: terminId,
		vorlaufTage
	};
	demo.einteilungen.push(einteilung);
	protokollieren('einteilung-angelegt', { zielPersonId: personId });
	return einteilung.id;
}

/**
 * Nur die Verwaltung entfernt eine Einteilung wieder (Paket 5b Task 3).
 * Protokolliert wird vor dem Entfernen (global constraints). Unbekannte `id`
 * ergibt `false`.
 */
export function einteilungEntfernen(einteilungId: string): boolean {
	if (!darfVerwalten()) return false;
	const index = demo.einteilungen.findIndex((e) => e.id === einteilungId);
	if (index < 0) return false;
	const { personId } = demo.einteilungen[index];
	protokollieren('einteilung-entfernt', { zielPersonId: personId });
	demo.einteilungen.splice(index, 1);
	return true;
}

/** Alle Einteilungen einer Person, unabhängig vom Stichtag. */
export function einteilungenVon(personId: string): Einteilung[] {
	return demo.einteilungen.filter((e) => e.personId === personId);
}

/**
 * Die eigenen Einteilungen (`ich()`), die am Stichtag gelten, mit dem
 * zugehörigen Termin (falls er noch existiert). Reine Ansicht, kein
 * Rechte-Check: Das eigene Zugeteiltsein ansehen ist immer erlaubt.
 */
export function meineAktivenEinteilungen(
	stichtag: string
): { einteilung: Einteilung; termin: KalenderTermin | undefined }[] {
	return einteilungenVon(ich().id)
		.filter((e) => e.von <= stichtag && stichtag <= e.bis)
		.map((einteilung) => ({
			einteilung,
			termin: demo.termine.find((t) => t.id === einteilung.aktionId)
		}));
}
