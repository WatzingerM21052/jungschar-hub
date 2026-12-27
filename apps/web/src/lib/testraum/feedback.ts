/** Feedback & Kontakt am Server (Entscheidung 0026). */
import type { FeedbackArt } from '../feedback';
import { holen, ruf } from './konto';

export type NeueRueckmeldung = {
	id: string;
	art: FeedbackArt;
	betreff: string;
	nachricht: string;
	seite?: string;
	geraet?: string;
};
export type ServerRueckmeldung = {
	id: string;
	art: FeedbackArt;
	betreff: string;
	nachricht: string;
	/** Muster der Seite, z. B. `/leitung/gruppe/[kind]`, nie mit Kennungen. */
	seite: string | null;
	geraet: string | null;
	/** Zeitpunkte in Millisekunden. */
	am: number;
	erledigt: number | null;
	erledigtVon: string | null;
	name: string;
	email: string;
};
export const rueckmeldungSenden = (d: NeueRueckmeldung) => ruf<unknown>('/senden', d, 'feedback');
export const rueckmeldungErledigen = (id: string, ja: boolean) =>
	ruf<unknown>('/erledigt', { id, ja }, 'feedback');
/** Nur Admin und Verantwortliche bekommen etwas. */
export const rueckmeldungenHolen = () =>
	holen<{ rueckmeldungen: ServerRueckmeldung[] }>('/feedback');
