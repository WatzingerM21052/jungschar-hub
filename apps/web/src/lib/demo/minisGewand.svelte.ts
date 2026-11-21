/**
 * Gewand und Karte „Vor dem Dienst“ in der Testversion (Rework P9f2b, Spez.
 * §1). Die Regeln stehen in `lib/minis/gewand.ts` und `lib/minis/vordienst.ts`;
 * hier nur Zustand, Rechte und Rückgängig. Rechte je Aktion:
 *
 * - `gewandVon`, `offeneGewandMeldung`: eigenes Kind oder Leitung.
 * - `gewandSetzen`, `offeneGewandMeldungen`, `gewandErledigen`,
 *   `vorDienstTextSetzen`: nur die Leitung mit Recht am Minis-Plan.
 * - `gewandMelden`, `gewandZurueckziehen`: nur die Familie des Kindes.
 * - `vorDienstJetzt`: Familie (nie in der Leitungsansicht).
 *
 * Jede Aktion gibt bei Erfolg eine `Umkehr` zurück, sonst `null`. Größen
 * kommen mit Datum in den Verlauf (`minisGewandVerlauf`), erledigte
 * Meldungen bleiben stehen. Glocken-Texte nennen keinen Namen (E-P9e-6).
 */
import type { MiniMerkmale } from './minis';
import type { Dienstwoche } from '../minis/dienstwochen';
import {
	gewandGlockeText,
	gewandOffen,
	istGewandGroesse,
	type GewandErgebnis,
	type GewandMeldung
} from '../minis/gewand';
import {
	oberminisDerWoche,
	VOR_DIENST_MAX,
	VOR_DIENST_STANDARD,
	vorDemDienst,
	vorDienstText
} from '../minis/vordienst';
import { meineMiniIds } from './familie.svelte';
import { alleMinis, darfPlanFuehren, istMeinMini, jetztLokal } from './minisAktionen.svelte';
import { merkmaleSchreiben } from './minisPlanAktionen.svelte';
import {
	demo,
	kennungenFuerKind,
	melden as glockeMelden,
	meldungenEntfernen,
	neueId,
	type Umkehr
} from './zustand.svelte';

const aktiv = (id: string) => alleMinis().some((m) => m.id === id);
const offen = (id: string) =>
	demo.minisGewandMeldungen.find((m) => m.miniId === id && gewandOffen(m));
const glockeId = (meldungId: string) => `minis-gewand:${meldungId}`;

/** Gewandgröße eines Kindes: für die eigene Familie oder die Leitung. */
export function gewandVon(kindId: string): number | undefined {
	if (!istMeinMini(kindId) && !darfPlanFuehren()) return undefined;
	return demo.minisMerkmale[kindId]?.gewand;
}

/** Leitung: Größe setzen (null = nicht bekannt). Neue Größen kommen mit Datum in den Verlauf. */
export function gewandSetzen(kindId: string, groesse: number | null): Umkehr | null {
	if (!darfPlanFuehren() || !aktiv(kindId)) return null;
	if (groesse !== null && !istGewandGroesse(groesse)) return null;
	const alt: MiniMerkmale = { ...(demo.minisMerkmale[kindId] ?? {}) };
	if ((alt.gewand ?? null) === groesse) return null;
	const neu: MiniMerkmale = { ...alt };
	if (groesse === null) delete neu.gewand;
	else neu.gewand = groesse;
	merkmaleSchreiben(kindId, neu);
	const eintrag = groesse === null ? null : { miniId: kindId, am: jetztLokal(), groesse };
	if (eintrag) demo.minisGewandVerlauf.push(eintrag);
	const nachher = JSON.stringify(demo.minisMerkmale[kindId] ?? {});
	return () => {
		if (JSON.stringify(demo.minisMerkmale[kindId] ?? {}) !== nachher) return;
		merkmaleSchreiben(kindId, alt);
		if (!eintrag) return;
		// $state-Proxys: nicht über die Objekt-Identität suchen, sondern über die Felder.
		const i = demo.minisGewandVerlauf.findLastIndex(
			(x) => x.miniId === eintrag.miniId && x.am === eintrag.am && x.groesse === eintrag.groesse
		);
		if (i >= 0) demo.minisGewandVerlauf.splice(i, 1);
	};
}

/** Die offene Meldung „Gewand wird zu klein“ eines Kindes (eigene Familie oder Leitung). */
export function offeneGewandMeldung(kindId: string): GewandMeldung | undefined {
	if (!istMeinMini(kindId) && !darfPlanFuehren()) return undefined;
	return offen(kindId);
}

/** Eine offene Meldung je Kind, nur die eigene Familie. */
export const darfGewandMelden = (kindId: string): boolean => istMeinMini(kindId) && !offen(kindId);

export function gewandMelden(kindId: string): Umkehr | null {
	if (!darfGewandMelden(kindId)) return null;
	const id = neueId('gw');
	const groesse = demo.minisMerkmale[kindId]?.gewand;
	demo.minisGewandMeldungen.push({
		id,
		miniId: kindId,
		am: jetztLokal(),
		...(groesse !== undefined ? { groesse } : {})
	});
	return () => {
		const m = demo.minisGewandMeldungen.find((x) => x.id === id);
		if (m && gewandOffen(m))
			demo.minisGewandMeldungen = demo.minisGewandMeldungen.filter((x) => x.id !== id);
	};
}

export const darfGewandZurueckziehen = (kindId: string): boolean =>
	istMeinMini(kindId) && !!offen(kindId);

/** Familie: offene Meldung zurückziehen (sie ist keine Geschichte und entfällt). */
export function gewandZurueckziehen(kindId: string): Umkehr | null {
	if (!darfGewandZurueckziehen(kindId)) return null;
	const m = offen(kindId)!;
	const kopie = $state.snapshot(m) as GewandMeldung;
	demo.minisGewandMeldungen = demo.minisGewandMeldungen.filter((x) => x.id !== kopie.id);
	return () => {
		if (offen(kindId)) return;
		demo.minisGewandMeldungen.push(kopie);
	};
}

/** Leitung: offene Meldungen aktiver Minis, älteste zuerst. */
export function offeneGewandMeldungen(): GewandMeldung[] {
	if (!darfPlanFuehren()) return [];
	return demo.minisGewandMeldungen
		.filter((m) => gewandOffen(m) && aktiv(m.miniId))
		.sort((a, b) => a.am.localeCompare(b.am));
}

/** Leitung: Meldung schließen, mit neuer Größe oder „Passt noch“; Glocke an die Familie. */
export function gewandErledigen(meldungId: string, e: GewandErgebnis): Umkehr | null {
	if (!darfPlanFuehren()) return null;
	const m = demo.minisGewandMeldungen.find((x) => x.id === meldungId);
	if (!m || !gewandOffen(m) || !aktiv(m.miniId)) return null;
	if (e.ergebnis === 'neu' && !istGewandGroesse(e.groesse)) return null;
	// Gleiche Größe wie bisher ist erlaubt: dann gibt es nichts zurückzunehmen.
	const groesseZurueck = e.ergebnis === 'neu' ? gewandSetzen(m.miniId, e.groesse) : null;
	m.erledigt = { am: jetztLokal(), ...e };
	glockeMelden({
		id: glockeId(m.id),
		art: 'minis',
		text: gewandGlockeText(e),
		pfad: '/minis',
		an: kennungenFuerKind(m.miniId)
	});
	return () => {
		const jetzt = demo.minisGewandMeldungen.find((x) => x.id === meldungId);
		if (!jetzt?.erledigt) return;
		delete jetzt.erledigt;
		groesseZurueck?.();
		meldungenEntfernen(glockeId(meldungId));
	};
}

/** Leitung: Text der Karte „Vor dem Dienst“; null bzw. der Standardtext = Standard. */
export function vorDienstTextSetzen(text: string | null): Umkehr | null {
	if (!darfPlanFuehren()) return null;
	const roh = text?.trim() || null;
	if (roh !== null && roh.length > VOR_DIENST_MAX) return null;
	const t = roh === VOR_DIENST_STANDARD ? null : roh;
	const alt = demo.minisVorDienstText;
	if (t === alt) return null;
	demo.minisVorDienstText = t;
	return () => {
		if (demo.minisVorDienstText === t) demo.minisVorDienstText = alt;
	};
}

export type VorDienstSicht = {
	text: string;
	woche: Dienstwoche;
	kinder: { id: string; gewand?: number }[];
	oberminis: string[];
};

/** Familie: die Karte „Vor dem Dienst“, solange eine eigene Dienstwoche ansteht. */
export function vorDienstJetzt(): VorDienstSicht | undefined {
	if (demo.rolle === 'leitung') return undefined;
	const v = vorDemDienst({
		wochen: demo.dienstwochen,
		vertretungen: demo.vertretungen,
		miniIds: meineMiniIds().filter(aktiv),
		heute: jetztLokal().slice(0, 10)
	});
	if (!v) return undefined;
	return {
		text: vorDienstText(demo.minisVorDienstText),
		woche: v.woche,
		kinder: v.minis.map((id) => {
			const g = demo.minisMerkmale[id]?.gewand;
			return { id, ...(g !== undefined ? { gewand: g } : {}) };
		}),
		oberminis: oberminisDerWoche(v.woche, alleMinis())
	};
}
