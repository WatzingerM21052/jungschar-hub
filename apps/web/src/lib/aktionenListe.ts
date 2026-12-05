/**
 * Suche, Filter und Sortierung der Aktionen-Liste (User 5.12.: „falls mal
 * 1000 Einträge werden“, Regel „jede Größe passt“). Rein und testbar, die
 * Seite reicht Status, Beginn und „eigene Kinder dabei“ als Funktionen herein.
 */
import type { AktionDetail, AnmeldeStatus } from '#lib/demo/aktionen.ts';

export type AktionenFilter = 'alle' | 'offen' | 'warteliste' | 'beendet' | 'angemeldet';
export type AktionenSortierung = 'datum' | 'frist' | 'name';

export const FILTER_TEXT: Record<AktionenFilter, string> = {
	alle: 'Alle',
	offen: 'Anmeldung offen',
	warteliste: 'Warteliste',
	beendet: 'Anmeldung beendet',
	angemeldet: 'Angemeldet'
};

export const SORTIERUNG_TEXT: Record<AktionenSortierung, string> = {
	datum: 'Nächste zuerst',
	frist: 'Anmeldeschluss',
	name: 'Name A–Z'
};

/** Höchstens so viele Karten auf einmal, dann wird geblättert. */
export const AKTIONEN_PRO_SEITE = 30;

const klein = (s: string) => s.toLocaleLowerCase('de-AT').normalize('NFD').replace(/\p{M}/gu, '');

export function aktionenFiltern(
	liste: readonly AktionDetail[],
	wahl: { suche: string; filter: AktionenFilter; sortierung: AktionenSortierung },
	hilfe: {
		status: (a: AktionDetail) => AnmeldeStatus;
		beginn: (a: AktionDetail) => string | undefined;
		dabei: (a: AktionDetail) => boolean;
	}
): AktionDetail[] {
	const worte = klein(wahl.suche).split(/\s+/).filter(Boolean);
	const passt = (a: AktionDetail) => {
		if (worte.length) {
			const text = klein([a.titel, a.kurz, a.ort, a.fuer, a.zeitraum].join(' '));
			if (!worte.every((w) => text.includes(w))) return false;
		}
		const s = hilfe.status(a);
		switch (wahl.filter) {
			case 'offen':
				return s === 'offen' || s === 'fast-voll';
			case 'warteliste':
				return s === 'warteliste';
			case 'beendet':
				return s === 'geschlossen';
			case 'angemeldet':
				return hilfe.dabei(a);
			default:
				return true;
		}
	};
	const schluessel = (a: AktionDetail): string =>
		wahl.sortierung === 'name'
			? klein(a.titel)
			: wahl.sortierung === 'frist'
				? a.anmeldeschluss
				: (hilfe.beginn(a) ?? a.anmeldeschluss);
	return liste
		.filter(passt)
		.sort(
			(x, y) =>
				schluessel(x).localeCompare(schluessel(y), 'de-AT') ||
				x.titel.localeCompare(y.titel, 'de-AT')
		);
}
