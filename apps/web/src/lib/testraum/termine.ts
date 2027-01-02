import type { KalenderTermin } from '../demo/termine';
import { holen } from './konto';

/** Kalender für Familien und Gruppenleitungen am Server (Entscheidung 0036), nur zum Lesen. */
export type TermineStand = {
	termine: (KalenderTermin & { abgesagt?: true })[];
	kinder: { id: string; vorname: string; gruppen: string[] }[];
	gruppen: { id: string; name: string }[];
};
export const termineHolen = () => holen<TermineStand>('/termine');
