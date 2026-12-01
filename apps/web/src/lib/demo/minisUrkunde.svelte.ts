/**
 * Daten für die Urkunden (Entscheidung 28.11., Issue #146). Sehen dürfen sie
 * wie das Dankesblatt die eigene Familie und die Leitung mit Recht am Plan.
 * Aufnahme und Jubiläum gibt es für aktive Minis (nicht „in Vorbereitung“),
 * den Abschied nach einem bestätigten Abschied.
 */
import { volleJahre, type UrkundeAnlass, type UrkundeDaten } from '../minis/urkunde';
import { dankesblattDaten, ersterDienst } from './minisAbschied.svelte';
import { alleMinis, darfPlanFuehren, istMeinKind, jetztLokal } from './minisAktionen.svelte';
import { einsaetzeAlle } from './minisAnwesenheit.svelte';
import { demo } from './zustand.svelte';

/** Tag der Aufnahme: zuletzt „nicht mehr in Vorbereitung“, sonst der erste Dienst. */
function aufnahmeTag(kindId: string): string | undefined {
	const v = demo.minisMerkmalVerlauf.findLast(
		(x) => x.miniId === kindId && x.art === 'inVorbereitung' && !x.wert
	);
	return v?.am.slice(0, 10) ?? ersterDienst(kindId);
}

const aktivUndFertig = (kindId: string) =>
	alleMinis().some((m) => m.id === kindId) && !demo.minisMerkmale[kindId]?.inVorbereitung;

/** Welche Anlässe es für dieses Kind gibt (leer = keine Urkunde). */
export function urkundenAnlaesse(kindId: string): UrkundeAnlass[] {
	if (!istMeinKind(kindId) && !darfPlanFuehren()) return [];
	return [
		...(aktivUndFertig(kindId) ? (['aufnahme', 'jubilaeum'] as const) : []),
		...(dankesblattDaten(kindId) ? (['abschied'] as const) : [])
	];
}

/** Jahre als Mini bis heute (mindestens 1), Vorschlag fürs Jubiläum. */
export function miniJahre(kindId: string): number {
	const ab = aufnahmeTag(kindId);
	return ab ? volleJahre(ab, jetztLokal().slice(0, 10)) : 1;
}

/** Daten der Urkunde oder `null` (kein Recht, Anlass passt nicht). */
export function urkundeDaten(
	kindId: string,
	anlass: UrkundeAnlass,
	jahre?: number
): UrkundeDaten | null {
	if (!urkundenAnlaesse(kindId).includes(anlass)) return null;
	if (anlass === 'abschied') {
		const d = dankesblattDaten(kindId)!;
		return { anlass, name: d.name, zeitraum: d.zeitraum, dienste: d.dienste };
	}
	const mini = alleMinis().find((m) => m.id === kindId)!;
	const dienste = einsaetzeAlle().get(kindId)?.da ?? 0;
	if (anlass === 'aufnahme') {
		const seit = aufnahmeTag(kindId);
		return { anlass, name: mini.name, dienste, ...(seit ? { seit } : {}) };
	}
	return { anlass, name: mini.name, dienste, jahre: jahre ?? miniJahre(kindId) };
}
