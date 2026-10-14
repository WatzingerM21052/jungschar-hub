/**
 * Kennzahlen und Aufgaben für den Leitungsbereich. Reine Funktionen, damit
 * sie ohne Browser getestet werden können.
 */
import type { AktionDetail } from './demo/aktionen';
import type { Gottesdienst, Tauschanfrage } from './demo/minis';
import type { KalenderTermin } from './demo/termine';

/** Datum „JJJJ-MM-TT“ plus n Tage. */
export function tagPlus(tag: string, tage: number): string {
	const d = new Date(tag + 'T12:00');
	d.setDate(d.getDate() + tage);
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const t = String(d.getDate()).padStart(2, '0');
	return `${d.getFullYear()}-${m}-${t}`;
}

/** Termine vom Stichtag an sieben Tage lang (Stichtag mitgezählt). */
export function termineDerWoche(termine: KalenderTermin[], stichtag: string): KalenderTermin[] {
	const ende = tagPlus(stichtag, 7);
	return termine
		.filter((t) => t.start.slice(0, 10) >= stichtag && t.start.slice(0, 10) < ende)
		.sort((a, b) => a.start.localeCompare(b.start));
}

/** Dienste ohne eingeteilten Mini, ab dem Stichtag. */
export function freieDienste(
	plan: Gottesdienst[],
	stichtag: string
): { gottesdienst: Gottesdienst; index: number }[] {
	return plan
		.filter((g) => g.start.slice(0, 10) >= stichtag)
		.flatMap((g) => g.dienste.flatMap((d, index) => (d.mini ? [] : [{ gottesdienst: g, index }])));
}

/** Tausche, bei denen sich jemand gemeldet hat und die Bestätigung fehlt. */
export function wartendeTausche(tausch: Tauschanfrage[]): Tauschanfrage[] {
	return tausch.filter((t) => t.uebernimmt);
}

/**
 * Vergangene Gruppenstunden der eigenen Gruppen ohne eingetragene Anwesenheit.
 */
export function anwesenheitOffen(
	termine: KalenderTermin[],
	anwesenheit: Record<string, string[]>,
	eigeneGruppen: string[],
	stichtag: string
): KalenderTermin[] {
	return termine
		.filter(
			(t) =>
				eigeneGruppen.includes(t.gruppe) &&
				t.start.slice(0, 10) < stichtag &&
				!(t.id in anwesenheit)
		)
		.sort((a, b) => b.start.localeCompare(a.start));
}

/** Anmeldungen über alle Aktionen mit offenem Anmeldeschluss. */
export function offeneAnmeldungen(aktionen: AktionDetail[], stichtag: string): number {
	return aktionen
		.filter((a) => a.anmeldeschluss >= stichtag)
		.reduce((summe, a) => summe + a.angemeldet, 0);
}

export type Aufgabe = { id: string; text: string; pfad: string; dringend?: boolean };

/** Aufgabenliste der Übersicht, die dringenden zuerst. */
export function aufgaben(eingabe: {
	wartend: number;
	frei: number;
	fundGemeldet: number;
	anwesenheitOffen?: number;
}): Aufgabe[] {
	const liste: Aufgabe[] = [];
	const offen = eingabe.anwesenheitOffen ?? 0;
	if (offen > 0)
		liste.push({
			id: 'anwesenheit',
			text:
				offen === 1
					? 'Anwesenheit für 1 Gruppenstunde eintragen'
					: `Anwesenheit für ${offen} Gruppenstunden eintragen`,
			pfad: '/leitung/gruppen'
		});
	if (eingabe.wartend > 0)
		liste.push({
			id: 'tausch',
			text:
				eingabe.wartend === 1
					? '1 Tausch wartet auf Bestätigung'
					: `${eingabe.wartend} Tausche warten auf Bestätigung`,
			pfad: '/leitung/minis',
			dringend: true
		});
	if (eingabe.frei > 0)
		liste.push({
			id: 'frei',
			text:
				eingabe.frei === 1
					? '1 Mini-Dienst ist noch frei'
					: `${eingabe.frei} Mini-Dienste sind noch frei`,
			pfad: '/leitung/minis'
		});
	if (eingabe.fundGemeldet > 0)
		liste.push({
			id: 'fund',
			text:
				eingabe.fundGemeldet === 1
					? '1 Fundstück übergeben'
					: `${eingabe.fundGemeldet} Fundstücke übergeben`,
			pfad: '/fundbuero'
		});
	// Dringendes zuerst, sonst Reihenfolge wie oben.
	return liste.sort((a, b) => Number(!!b.dringend) - Number(!!a.dringend));
}
