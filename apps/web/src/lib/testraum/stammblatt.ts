import type { Erlaubnisse, Kontaktperson } from '../verwaltung/modell';
import { ruf } from './konto';

/* Stammblatt am Server (Entscheidung 0040): Erlaubnisse, Abholung und Hinweis. */
export type Blatt = {
	erlaubnisse: Erlaubnisse;
	/** Wie viele Personen abholen dürfen. Die Namen kommen bei der Leitung erst auf Tipp. */
	abholer: number;
	/** Nur für die Familie gleich dabei. */
	abholung?: Kontaktperson[];
	stand: number;
	hinweis: string;
	hinweisStand: number;
	darf: { erlaubnisse: boolean; abholung: boolean; hinweis: boolean };
};
const blatt = <T>(pfad: string, daten: unknown) => ruf<T>(pfad, daten, 'stammblatt');
export const blattHolen = (id: string) => blatt<Blatt>('', { id });
/** Nur auf ausdrücklichen Tipp aufrufen: Jeder Blick der Leitung steht im Protokoll. */
export const abholungHolen = (id: string) =>
	blatt<{ abholung: Kontaktperson[] }>('/abholung', { id });
export const blattSpeichern = (d: {
	id: string;
	stand: number;
	erlaubnisse?: Erlaubnisse;
	abholung: Kontaktperson[];
}) => blatt<{ stand: number }>('/speichern', d);
export const hinweisSpeichern = (d: { id: string; stand: number; hinweis: string }) =>
	blatt<{ stand: number }>('/hinweis', d);
