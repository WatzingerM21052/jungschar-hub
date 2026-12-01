import {
	tagPlus,
	type Dienstwoche,
	type Gottesdienst,
	type Vertretung,
	type Zeitraum
} from './dienstwochen';
import { meldungOffen, type ExtraDienst, type ExtraTermin } from './extras';
import type { MiniMerkmale } from '../demo/minis';

/*
 * Abschied eines Minis (Rework P9f2b, Spez. §3): Regeln ohne Zustand. Das
 * Kind bleibt in der Gruppe `minis`, nur das Merkmal `ausgeschieden` kommt
 * dazu. `heute` kommt immer von außen (ISO-Tag).
 */

export const ABSCHIED_GRUND_MAX = 200;
export type Ausgeschieden = { am: string; gemeldetVon: 'familie' | 'leitung' };
export type AbschiedStand = 'offen' | 'nachfragen' | 'bestaetigt' | 'doch-nicht';
export type Abschied = {
	id: string;
	miniId: string;
	/** Erster Tag ohne Dienst. */
	ab: string;
	/** Nur die Leitung sieht ihn. */
	grund?: string;
	von: 'familie' | 'leitung';
	gemeldetAm: string;
	stand: AbschiedStand;
	nachgefragtAm?: string;
	entschiedenAm?: string;
	/** „Kommt zurück“: Das Merkmal ist weg, der Abschied bleibt als Geschichte. */
	zurueckAm?: string;
};

const MONATE = [
	'Jänner',
	'Februar',
	'März',
	'April',
	'Mai',
	'Juni',
	'Juli',
	'August',
	'September',
	'Oktober',
	'November',
	'Dezember'
];
const tagVon = (iso: string) => iso.slice(0, 10);

/** Ausgeschieden erst ab dem Tag `am` (davor dient das Kind noch). */
export const istAusgeschieden = (
	m: { ausgeschieden?: Ausgeschieden } | undefined,
	heute: string
): boolean => !!m?.ausgeschieden && m.ausgeschieden.am <= heute;

/** Eingabe „Ab wann?“ und Grund (freiwillig): `null`, wenn alles passt. */
export function abschiedFehler(e: { ab: string; grund?: string }, heute: string): string | null {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(e.ab)) return 'Bitte ein Datum wählen.';
	if (e.ab < heute) return 'Das Datum darf nicht in der Vergangenheit liegen.';
	if ((e.grund ?? '').trim().length > ABSCHIED_GRUND_MAX) return 'Höchstens 200 Zeichen.';
	return null;
}

/** Was ein bestätigter Abschied ab `ab` ändert (IDs). */
export type AbschiedFolgen = {
	/** Veröffentlichte Wochen ab `ab`, in denen das Kind eingeteilt ist. */
	wochen: string[];
	/** Unbestätigte Abmeldungen des Kindes in diesen Wochen (fallen weg). */
	abmeldungen: string[];
	/** Vertretungen ab `ab`, die das Kind übernimmt (wieder offen). */
	uebernahmen: string[];
	/** Extra-Dienste ab `ab` mit offener Meldung des Kindes (fällt weg). */
	extrasOffen: string[];
	/** Extra-Dienste ab `ab`, bei denen das Kind bestätigt ist (Ersatz gesucht). */
	extrasFix: string[];
};

/**
 * Die Folgen eines Abschieds ab `ab`. Bestätigte Abmeldungen bleiben: An
 * ihnen hängt die Einteilung des Ersatz-Minis.
 */
export function abschiedFolgen(e: {
	miniId: string;
	ab: string;
	wochen: readonly Dienstwoche[];
	gottesdienste: readonly Gottesdienst[];
	vertretungen: readonly Vertretung[];
	extras: readonly ExtraDienst[];
	extraTermine: readonly ExtraTermin[];
}): AbschiedFolgen {
	const betroffen = e.wochen.filter((w) => w.veroeffentlicht && w.beginn >= e.ab);
	const wochen = betroffen.filter((w) => w.minis.includes(e.miniId)).map((w) => w.id);
	const ids = new Set(wochen);
	const tag = (gottesdienstId: string) =>
		tagVon(e.gottesdienste.find((g) => g.id === gottesdienstId)?.start ?? '');
	const abmeldungen = e.vertretungen
		.filter((v) => v.von === e.miniId && !v.bestaetigt && ids.has(v.dienstwocheId))
		.map((v) => v.id);
	const uebernahmen = e.vertretungen
		.filter((v) => v.uebernimmt === e.miniId && tag(v.gottesdienstId) >= e.ab)
		.map((v) => v.id);
	const abDemTag = (terminId: string) =>
		tagVon(e.extraTermine.find((t) => t.id === terminId)?.start ?? '') >= e.ab;
	const mit = (fix: boolean) =>
		e.extras
			.filter((x) => abDemTag(x.terminId))
			.filter((x) =>
				x.meldungen.some((m) => m.miniId === e.miniId && (fix ? m.bestaetigt : meldungOffen(m)))
			)
			.map((x) => x.terminId);
	return { wochen, abmeldungen, uebernahmen, extrasOffen: mit(false), extrasFix: mit(true) };
}

/**
 * Der Text im Dialog „Abschied bestätigen?“, ohne Geschlecht. Abmeldungen
 * nennt er nicht; sie gehören zu den Wochen.
 */
export function abschiedFolgenText(name: string, f: AbschiedFolgen): string {
	const n = f.wochen.length;
	const saetze = [
		n
			? `${name} ist noch in ${n} ${n === 1 ? 'Dienstwoche' : 'Dienstwochen'} eingeteilt und wird dort herausgenommen.`
			: `${name} ist in keiner Dienstwoche mehr eingeteilt.`
	];
	const u = f.uebernahmen.length;
	if (u)
		saetze.push(
			u === 1
				? '1 übernommene Vertretung ist wieder offen.'
				: `${u} übernommene Vertretungen sind wieder offen.`
		);
	if (f.extrasOffen.length) saetze.push('Offene Meldungen für Extra-Dienste fallen weg.');
	const x = f.extrasFix.length;
	if (x)
		saetze.push(
			x === 1
				? 'Für 1 bestätigten Extra-Dienst wird Ersatz gesucht.'
				: `Für ${x} bestätigte Extra-Dienste wird Ersatz gesucht.`
		);
	return saetze.join(' ');
}

/** „1. März“: Tag und Monat lang (auch für den Verlauf). */
export function tagMonat(tag: string): string {
	return `${Number(tag.slice(8, 10))}. ${MONATE[Number(tag.slice(5, 7)) - 1]}`;
}

/** Titel in „Bitte erledigen“: „Elias hört auf (ab 1. März)“, beim Nachfragen mit Vorsatz. */
export function abschiedTitel(name: string, ab: string, nachfragen: boolean): string {
	return `${nachfragen ? 'Nachfragen · ' : ''}${name} hört auf (ab ${tagMonat(ab)})`;
}

/** Ab dem Abschied gilt das Kind als verhindert: kein neuer Plan, keine Vertretung. */
export function abschiedsZeitraeume(merkmale: Readonly<Record<string, MiniMerkmale>>): Zeitraum[] {
	return Object.entries(merkmale).flatMap(([miniId, m]) =>
		m.ausgeschieden ? [{ miniId, von: m.ausgeschieden.am, bis: '9999-12-31' }] : []
	);
}

/** „September 2022“. */
export function monatJahr(tag: string): string {
	return `${MONATE[Number(tag.slice(5, 7)) - 1]} ${tag.slice(0, 4)}`;
}

/**
 * Zeitraum auf dem Dankesblatt: vom Monat des ersten Dienstes bis zum Monat
 * vor dem Abschiedstag. Ohne ersten Dienst (oder im selben Monat) nur der
 * letzte Monat.
 */
export function dankZeitraum(e: { erster?: string; ab: string }): string {
	const letzter = tagPlus(e.ab, -1);
	const ende = monatJahr(letzter);
	if (!e.erster || e.erster.slice(0, 7) >= letzter.slice(0, 7)) return ende;
	return `${monatJahr(e.erster)} – ${ende}`;
}
