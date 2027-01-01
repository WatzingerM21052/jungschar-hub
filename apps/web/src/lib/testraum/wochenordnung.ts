import { apiHolen } from './verbindung';
import { holen, ruf } from './konto';

/* Wochenordnung der Pfarre (Entscheidung 0042): Der Server reicht Liste und PDF nur durch. */
export type NeuerGottesdienst = {
	id: string;
	start: string;
	ende: string | null;
	titel: string;
	ort: string;
};
/** Die neuesten Blätter, das jüngste zuerst. `null`: gerade nicht erreichbar. */
export const blaetterHolen = async (): Promise<string[] | null> =>
	(await holen<{ blaetter: string[] }>('/wochenordnung'))?.blaetter ?? null;
export async function blattHolen(blatt: string): Promise<ArrayBuffer | null> {
	try {
		const r = await apiHolen(`/wochenordnung/pdf?blatt=${encodeURIComponent(blatt)}`, {
			signal: AbortSignal.timeout(30_000)
		});
		return r.ok ? await r.arrayBuffer() : null;
	} catch {
		return null;
	}
}
/** Nur für Minis-Verantwortliche ohne Kalender, alle anderen speichern ihn als Ganzes. */
export const gottesdiensteSenden = (termine: NeuerGottesdienst[]) =>
	ruf<unknown>('/uebernehmen', { termine }, 'wochenordnung');
