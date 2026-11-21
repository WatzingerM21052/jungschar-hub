/**
 * Verlauf je Mini in der Testversion (Rework P9f2b, Spez. §4): baut die
 * `VerlaufDaten` aus dem Zustand und prüft die Rechte. Die Regeln stehen in
 * `lib/minis/verlauf.ts`.
 *
 * - Die Leitung mit Recht am Minis-Plan sieht jeden Mini, auch Ehemalige.
 * - Eine Familie sieht nur das eigene Kind, auch nach dem Abschied
 *   (`istMeinKind`), nie ein fremdes.
 */
import {
	verlauf,
	verlaufSumme,
	type VerlaufDaten,
	type VerlaufEintrag,
	type VerlaufSumme
} from '../minis/verlauf';
import { gottesdiensteAus } from './minis';
import { istEhemalig } from './minisAbschied.svelte';
import {
	alleMinisMitEhemaligen,
	darfPlanFuehren,
	istMeinKind,
	jetztLokal
} from './minisAktionen.svelte';
import { demo } from './zustand.svelte';

export const darfVerlaufSehen = (kindId: string): boolean =>
	darfPlanFuehren() || istMeinKind(kindId);

/** Alle Daten für den Verlauf, auch abgesagte Termine (die tragen dort „abgesagt“). */
function verlaufDaten(): VerlaufDaten {
	return {
		jetzt: jetztLokal(),
		wochen: demo.dienstwochen,
		gottesdienste: gottesdiensteAus(demo.termine),
		vertretungen: demo.vertretungen,
		vertretungenZurueck: demo.minisVertretungenZurueck,
		anwesenheiten: demo.minisAnwesenheit,
		extras: demo.minisExtras,
		extraTermine: demo.termine
			.filter((t) => t.extra)
			.map((t) => ({ id: t.id, start: t.start, titel: t.titel, ort: t.ort })),
		abgesagt: demo.abgesagt,
		proben: demo.termine.flatMap((t) =>
			t.probe ? [{ id: t.id, start: t.start, titel: t.titel, ort: t.ort, art: t.probe }] : []
		),
		probenAntworten: demo.minisProbenAntworten,
		ferienAbfragen: demo.minisFerienAbfragen,
		gewandVerlauf: demo.minisGewandVerlauf,
		gewandMeldungen: demo.minisGewandMeldungen,
		merkmalVerlauf: demo.minisMerkmalVerlauf,
		abschiede: demo.minisAbschiede
	};
}

export type VerlaufSicht = {
	name: string;
	eintraege: VerlaufEintrag[];
	summe: VerlaufSumme;
	ehemalig: boolean;
};

/** Der Verlauf eines Minis, oder `null` (unbekannt oder nicht erlaubt). */
export function verlaufJetzt(kindId: string): VerlaufSicht | null {
	if (!darfVerlaufSehen(kindId)) return null;
	const mini = alleMinisMitEhemaligen().find((m) => m.id === kindId);
	if (!mini) return null;
	const d = verlaufDaten();
	return {
		name: mini.name,
		eintraege: verlauf(kindId, d),
		summe: verlaufSumme(kindId, d),
		ehemalig: istEhemalig(kindId)
	};
}
