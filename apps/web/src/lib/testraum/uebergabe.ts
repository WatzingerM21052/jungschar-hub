/** Admin-Übergabe (Entscheidung 0056). Was jemand darf, sagt und prüft der Server. */
import { holen, mitBeweis, ruf, type Beweis } from './konto';

export type UebergabeStand = {
	antrag: {
		id: string;
		/** Konto, das zusätzlich Admin werden soll. */
		ziel: string;
		zielName: string;
		vonName: string;
		zweitName: string | null;
		/** Zu zweit bestätigt, die 14 Tage laufen. */
		laeuft: boolean;
		/** Läuft er: Ab diesem Tag ist die Person Admin. Sonst verfällt er an diesem Tag. */
		bis: string;
		bestaetigen: boolean;
		zurueckziehen: boolean;
		widersprechen: boolean;
	} | null;
	sperren: { id: string; namen: string[]; bis: string; aufheben: boolean }[];
};
export const uebergabeHolen = () => holen<UebergabeStand>('/leitung/uebergabe');
export const uebergabeBeantragen = (id: string, email: string, beweis: Beweis) =>
	mitBeweis<{ ok: true }>('/uebergabe/beantragen', email, beweis, { id }, 'leitung');
export const uebergabeBestaetigen = (id: string, email: string, beweis: Beweis) =>
	mitBeweis<{ ok: true }>('/uebergabe/bestaetigen', email, beweis, { id }, 'leitung');
export const uebergabeSchritt = (
	was: 'zurueckziehen' | 'widersprechen' | 'sperre-aufheben',
	id: string
) => ruf<{ ok: true }>(`/uebergabe/${was}`, { id }, 'leitung');
