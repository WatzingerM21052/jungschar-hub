/**
 * Zahlen und Listen für den Leitungsraum (H9, 23.12.2026), eine Quelle für
 * alle Ansichten. Liest den Demo-Zustand, darum in einem `$derived` aufrufen.
 * Was es nicht gibt (kein Lager, keine Anwesenheit eingetragen), ist `null`
 * und nie „0 %“.
 */
import { tagPlus } from '../leitung';
import { istJungscharLeitung } from '../verwaltung/rechte';
import type { Verwaltungsgruppe } from '../verwaltung/modell';
import { aktionen } from './aktionen';
import { ich, kinderDerGruppe, sichtbareGruppen } from './auswahl.svelte';
import { planStand } from './lagerplan';
import { darfLagerSehen, lagerAktionen } from './lagerplanAktionen.svelte';
import type { KalenderTermin } from './termine';
import { istGruppenstunde } from './wochenplan.svelte';
import { demo } from './zustand.svelte';

/** Wochen, über die die Anwesenheit gerechnet wird. */
const WOCHEN = 4;

export type Anwesenheit = {
	prozent: number;
	/** Je Woche, älteste zuerst; `null` = in der Woche nichts eingetragen. */
	wochen: (number | null)[];
};

/**
 * Anwesenheit der letzten vier Wochen: anwesende Kinder durch Kinder der
 * Gruppe, über alle Stunden mit eingetragener Liste. Kinder, die nicht mehr in
 * der Gruppe sind, zählen auf keiner Seite. Leere Listen gelten als nicht
 * eingetragen. `null`, wenn nichts eingetragen ist.
 */
export function anwesenheitVierWochen(gruppen: string[], heute: string): Anwesenheit | null {
	const summen = Array.from({ length: WOCHEN }, () => ({ da: 0, alle: 0 }));
	for (const t of demo.termine) {
		const tag = t.start.slice(0, 10);
		const liste = demo.anwesenheit[t.id];
		if (!liste?.length || !gruppen.includes(t.gruppe) || tag >= heute) continue;
		const woche = summen.findIndex(
			(_, i) =>
				tag >= tagPlus(heute, -7 * (WOCHEN - i)) && tag < tagPlus(heute, -7 * (WOCHEN - 1 - i))
		);
		if (woche < 0) continue;
		const kinder = kinderDerGruppe(t.gruppe);
		summen[woche].alle += kinder.length;
		summen[woche].da += kinder.filter((k) => liste.includes(k.id)).length;
	}
	const alle = summen.reduce((n, s) => n + s.alle, 0);
	if (alle === 0) return null;
	const anteil = (da: number, von: number) => Math.round((da / von) * 100);
	return {
		prozent: anteil(
			summen.reduce((n, s) => n + s.da, 0),
			alle
		),
		wochen: summen.map((s) => (s.alle ? anteil(s.da, s.alle) : null))
	};
}

/** Verschiedene Kinder in den Gruppen, die die Person sieht. */
export function kinderAnzahl(): number {
	const gruppen = sichtbareGruppen().map((g) => g.id);
	return demo.kinder.filter(
		(k) => k.status === 'aktiv' && k.gruppen.some((id) => gruppen.includes(id))
	).length;
}

/** Aktionen mit offener Anmeldung, die nächste zuerst. */
export function offeneAktionen(heute: string): { id: string; titel: string; angemeldet: number }[] {
	return aktionen
		.filter((a) => a.anmeldeschluss >= heute)
		.sort((a, b) => a.anmeldeschluss.localeCompare(b.anmeldeschluss))
		.map(({ id, titel, angemeldet }) => ({ id, titel, angemeldet }));
}

export type LagerStand = {
	id: string;
	titel: string;
	belegt: number;
	bloecke: number;
	todosOffen: number;
	todos: number;
};

/** Lager mit Programm, wenn die Person sie sehen darf. */
export function lagerStaende(): LagerStand[] {
	if (!darfLagerSehen()) return [];
	return lagerAktionen().map((a) => {
		const { belegt, alle } = planStand(demo.lagerplaene[a.id]);
		const todos = demo.lagerorga[a.id]?.todos ?? [];
		return {
			id: a.id,
			titel: a.titel,
			belegt,
			bloecke: alle,
			todosOffen: todos.filter((t) => !t.erledigt).length,
			todos: todos.length
		};
	});
}

/** Kommende Termine: reine Minis-Verantwortliche nur Pfarre und Minis (F4), ohne Abgesagtes. */
export function kommendeTermine(heute: string): KalenderTermin[] {
	const nurMinis = !istJungscharLeitung(ich());
	return demo.termine
		.filter(
			(t) =>
				t.start.slice(0, 10) >= heute &&
				!demo.abgesagt.includes(t.id) &&
				(!nurMinis || t.gruppe === 'pfarre' || t.gruppe === 'minis')
		)
		.sort((a, b) => a.start.localeCompare(b.start));
}

export type GruppenStand = {
	gruppe: Verwaltungsgruppe;
	kinder: number;
	/** Nächste Gruppenstunde. */
	naechste: KalenderTermin | null;
	/** Letzte Stunde ohne eingetragene Anwesenheit, wenn die jüngste offen ist. */
	letzteOffen: KalenderTermin | null;
	/** Gab es überhaupt schon eine Stunde? */
	hatVergangene: boolean;
	anwesenheit: Anwesenheit | null;
};

/** Der Stand jeder Gruppe, die nächste Stunde zuerst, Gruppen ohne Termin am Schluss. */
export function gruppenStaende(heute: string): GruppenStand[] {
	return sichtbareGruppen()
		.map((gruppe): GruppenStand => {
			const stunden = demo.termine
				.filter((t) => t.gruppe === gruppe.id && istGruppenstunde(t))
				.sort((a, b) => a.start.localeCompare(b.start));
			const vergangen = stunden.filter((t) => t.start.slice(0, 10) < heute);
			const letzte = vergangen.at(-1);
			return {
				gruppe,
				kinder: kinderDerGruppe(gruppe.id).length,
				naechste: stunden.find((t) => t.start.slice(0, 10) >= heute) ?? null,
				letzteOffen: letzte && !(letzte.id in demo.anwesenheit) ? letzte : null,
				hatVergangene: vergangen.length > 0,
				anwesenheit: anwesenheitVierWochen([gruppe.id], heute)
			};
		})
		.sort((a, b) => (a.naechste?.start ?? '9').localeCompare(b.naechste?.start ?? '9'));
}

/** Große Zahlen kurz: „1,2 Tsd.“ */
export const zahlKurz = (n: number): string =>
	n < 1000
		? String(n)
		: `${(n / 1000).toLocaleString('de-AT', { maximumFractionDigits: n < 10_000 ? 1 : 0 })} Tsd.`;

/** Zähler an Zeilen und Filtern: ab 100 „99+“. */
export const zaehler = (n: number): string => (n > 99 ? '99+' : String(n));
