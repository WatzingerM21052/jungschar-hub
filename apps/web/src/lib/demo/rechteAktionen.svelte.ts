/**
 * Rechte einschränken (Paket 5b Task 2, Spez. §1, Entscheidung des
 * Projektinitiators 23.10.: alle GL-Aktionen einzeln, nur der Admin). Eigenes
 * Modul, damit `zustand.svelte.ts` schlank bleibt: Es importiert selbst nie
 * `auswahl.svelte.ts` oder eines der `*Aktionen.svelte.ts`-Module, die
 * Aktionen hier dürfen beides importieren.
 */
import { ich } from './auswahl.svelte';
import { demo, protokollieren } from './zustand.svelte';
import { istAdmin } from '../verwaltung/rechte';
import { GL_RECHTE, type GlRecht } from '../verwaltung/modell';

/** Nur der Admin, in der Leitungsansicht (global constraints: „Rechte einschränken“ nur der Admin). */
function nurAdmin(): boolean {
	return demo.rolle === 'leitung' && istAdmin(ich());
}

/** Reihenfolge aller gültigen GL-Rechte, wie `GL_RECHTE` sie für die Oberfläche vorgibt. */
const alleRechte: readonly GlRecht[] = GL_RECHTE.map((r) => r.recht);

/**
 * Nur der Admin entzieht einer GL einzelne Aktionen (Spez. §1, Entscheidung
 * 23.10.: Ansehen bleibt immer erlaubt). Ziel muss eine Person mit
 * `stufe === 'gl'` sein, nicht man selbst. Ein unbekannter Wert in `entzogen`
 * ergibt `false`, nichts ändert sich. Doppelte werden zusammengefasst, die
 * gespeicherte Liste ist immer wie `GL_RECHTE` sortiert (nicht wie
 * eingegeben). Eine leere Liste entfernt `eingeschraenkt` wieder. Ändert sich
 * nichts, gibt es `false` ohne Protokoll.
 */
export function rechteSetzen(personId: string, entzogen: GlRecht[]): boolean {
	if (!nurAdmin()) return false;
	if (personId === ich().id) return false;
	const person = demo.personen.find((p) => p.id === personId);
	if (!person || person.stufe !== 'gl') return false;
	if (!entzogen.every((r) => (alleRechte as GlRecht[]).includes(r))) return false;

	const neu = alleRechte.filter((r) => entzogen.includes(r));
	const vorher = person.eingeschraenkt ?? [];
	if (neu.length === vorher.length && neu.every((r, i) => r === vorher[i])) return false;

	person.eingeschraenkt = neu.length > 0 ? [...neu] : undefined;
	const titel = (r: GlRecht) => GL_RECHTE.find((x) => x.recht === r)?.titel ?? r;
	protokollieren('rechte-geaendert', {
		zielPersonId: personId,
		aenderung: neu.length ? `eingeschränkt: ${neu.map(titel).join(', ')}` : 'alle Rechte'
	});
	return true;
}
