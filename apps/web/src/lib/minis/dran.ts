/**
 * „Du bist dran“ (Rework P9e, Spez. §1): Zustand der Dienst-Karte und die
 * eigenen Dienste einer Familie. Reine Funktionen, `jetzt` kommt von außen
 * als lokale Zeit „JJJJ-MM-TTTHH:MM“ (wie die Startzeiten im Kalender).
 *
 * Eigene Woche: veröffentlicht und entweder für alle (E-P9e-7) oder mit
 * einem eigenen Mini. Eigener Dienst: `dientBei` nennt einen eigenen Mini
 * (E-P9e-8), in Wochen für alle jeder Gottesdienst der Woche.
 */
import type { PlanGottesdienst } from '../demo/minis';
import { formatTag } from '../format';
import {
	dientBei,
	gottesdiensteDerWoche,
	tagPlus,
	wochenEnde,
	type Dienstwoche,
	type Vertretung
} from './dienstwochen';

export type DranEingabe = {
	wochen: readonly Dienstwoche[];
	gottesdienste: readonly PlanGottesdienst[];
	vertretungen: readonly Vertretung[];
	miniIds: readonly string[];
	/** Lokale Zeit „JJJJ-MM-TTTHH:MM“. */
	jetzt: string;
};

/** Ein Gottesdienst, bei dem ein eigener Mini dient. */
export type EigenerTermin = {
	woche: Dienstwoche;
	gottesdienst: PlanGottesdienst;
	/** false: bestätigte Vertretung in einer fremden Woche. */
	eigeneWoche: boolean;
};

type Gemeinsam = {
	/** Nächster eigener Dienst in einer fremden Woche (bestätigte Vertretung). */
	vertretung?: PlanGottesdienst;
};

export type Dran =
	| ({ zustand: 'keine' } & Gemeinsam)
	| ({
			zustand: 'davor';
			woche: Dienstwoche;
			/** Die eigenen Minis dieser Woche (leer bei „für alle“). */
			minis: string[];
			tageBis: number;
			erster?: PlanGottesdienst;
	  } & Gemeinsam)
	| ({
			zustand: 'laeuft';
			woche: Dienstwoche;
			minis: string[];
			naechster: PlanGottesdienst;
			weitere: PlanGottesdienst[];
	  } & Gemeinsam)
	| ({
			zustand: 'geschafft';
			woche: Dienstwoche;
			minis: string[];
			danach?: Dienstwoche;
	  } & Gemeinsam);

const istEigeneWoche = (w: Dienstwoche, miniIds: readonly string[]) =>
	w.veroeffentlicht && (!!w.alle || w.minis.some((id) => miniIds.includes(id)));

/** Die veröffentlichten eigenen Wochen (auch „für alle“), nach Beginn. */
export function eigeneWochen(
	wochen: readonly Dienstwoche[],
	miniIds: readonly string[]
): Dienstwoche[] {
	if (!miniIds.length) return [];
	return wochen
		.filter((w) => istEigeneWoche(w, miniIds))
		.sort((a, b) => a.beginn.localeCompare(b.beginn));
}

/** Alle eigenen Dienste, auch vergangene, nach Zeit. */
function alleEigenen(e: DranEingabe): EigenerTermin[] {
	if (!e.miniIds.length) return [];
	return e.wochen
		.filter((w) => w.veroeffentlicht)
		.flatMap((woche) =>
			gottesdiensteDerWoche(e.gottesdienste, woche.beginn)
				.filter(
					(g) =>
						!!woche.alle ||
						dientBei(woche, g.id, e.vertretungen).some((id) => e.miniIds.includes(id))
				)
				.map((gottesdienst) => ({
					woche,
					gottesdienst,
					eigeneWoche: istEigeneWoche(woche, e.miniIds)
				}))
		)
		.sort((a, b) => a.gottesdienst.start.localeCompare(b.gottesdienst.start));
}

/** Die kommenden eigenen Dienste (noch nicht begonnen), nach Zeit. */
export function eigeneDienste(e: DranEingabe): EigenerTermin[] {
	return alleEigenen(e).filter((d) => e.jetzt < d.gottesdienst.start);
}

const tageZwischen = (von: string, bis: string) =>
	Math.round((Date.parse(`${bis}T12:00`) - Date.parse(`${von}T12:00`)) / 864e5);

/** Zustand der Dienst-Karte (Spez. §1). */
export function dran(e: DranEingabe): Dran {
	const heute = e.jetzt.slice(0, 10);
	const alle = alleEigenen(e);
	const kommend = alle.filter((d) => e.jetzt < d.gottesdienst.start);
	const fremd = kommend.find((d) => !d.eigeneWoche)?.gottesdienst;
	const gemeinsam: Gemeinsam = fremd ? { vertretung: fremd } : {};

	const eigene = eigeneWochen(e.wochen, e.miniIds);
	const minisIn = (w: Dienstwoche) => w.minis.filter((id) => e.miniIds.includes(id));
	const inWoche = (liste: EigenerTermin[], w: Dienstwoche) =>
		liste.filter((d) => d.woche.id === w.id).map((d) => d.gottesdienst);

	const laufend = eigene.find((w) => w.beginn <= heute && heute <= wochenEnde(w.beginn));
	const naechste = eigene.find((w) => w.beginn > heute);

	if (laufend) {
		const offen = inWoche(kommend, laufend);
		if (offen.length)
			return {
				zustand: 'laeuft',
				woche: laufend,
				minis: minisIn(laufend),
				naechster: offen[0],
				weitere: offen.slice(1),
				...gemeinsam
			};
		if (inWoche(alle, laufend).length)
			return {
				zustand: 'geschafft',
				woche: laufend,
				minis: minisIn(laufend),
				...(naechste ? { danach: naechste } : {}),
				...gemeinsam
			};
	}
	if (naechste) {
		const erster = inWoche(kommend, naechste)[0];
		return {
			zustand: 'davor',
			woche: naechste,
			minis: minisIn(naechste),
			tageBis: tageZwischen(heute, naechste.beginn),
			...(erster ? { erster } : {}),
			...gemeinsam
		};
	}
	return { zustand: 'keine', ...gemeinsam };
}

/** „9:30“ aus „2026-11-22T09:30“. */
export const uhrzeit = (start: string): string =>
	`${Number(start.slice(11, 13))}:${start.slice(14, 16)}`;

/** „heute 9:30“, „morgen 9:30“, sonst „Do., 24. Dez. · 16:00“. */
export function wannText(start: string, heute: string): string {
	const tag = start.slice(0, 10);
	if (tag === heute) return `heute ${uhrzeit(start)}`;
	if (tag === tagPlus(heute, 1)) return `morgen ${uhrzeit(start)}`;
	return `${formatTag(start)} · ${uhrzeit(start)}`;
}

/** „ab morgen“ (1 Tag) bzw. „in 6 Tagen“. */
export const abstandText = (tage: number): string =>
	tage === 1 ? 'ab morgen' : `in ${tage} Tagen`;

/** „Jonas“, „Jonas und Mia“, „Jonas, Mia und Theo“. */
export const und = (namen: readonly string[]): string =>
	namen.length <= 1
		? (namen[0] ?? '')
		: `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`;

/**
 * Überschrift der Karte. `namen`: Vornamen der eigenen Minis der Woche, leer
 * für die du-Anrede (Jugendliche, Mitglieder) und in Wochen für alle.
 */
export function dranTitel(d: Dran, namen: readonly string[]): string {
	switch (d.zustand) {
		case 'keine':
			return 'Nächster Dienst';
		case 'davor':
			return namen.length ? `Nächste Dienstwoche von ${und(namen)}` : 'Nächste Dienstwoche';
		case 'geschafft':
			return 'Für diese Woche geschafft. Danke!';
		case 'laeuft':
			if (d.woche.alle) return 'Diese Woche sind alle Minis gebeten';
			if (!namen.length) return 'Diese Woche bist du dran';
			return namen.length === 1
				? `Diese Woche ist ${namen[0]} dran`
				: `Diese Woche sind ${und(namen)} dran`;
	}
}
