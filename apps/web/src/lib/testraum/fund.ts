/** Fundbüro am Server (Entscheidung 0023). */
import type { FundDaten } from '../demo/zustand.svelte';
import type { Fundstueck } from '../demo/fundbuero';
import { holen, ruf } from './konto';

export type ServerFund = Fundstueck & {
	gemeldet: boolean;
	vonMir: boolean;
	/** Nur für die Leitung: wer sich wann gemeldet hat, in Millisekunden. */
	meldungen?: { name: string; am: number }[];
};
/** Ausgetragen. `von` und `meldungen` bekommt nur die Leitung, die Meldungen ein Jahr lang. */
export type ServerErledigt = Omit<Fundstueck, 'bild'> & {
	art: 'abgeholt' | 'weitergegeben';
	am: number;
	vonMir: boolean;
	von?: string;
	meldungen?: { name: string; am: number }[];
};
export type ServerFunde = { leitung: boolean; fundstuecke: ServerFund[] };

const anFund = (pfad: string, daten: unknown) => ruf<unknown>(pfad, daten, 'fundbuero');
export const fundeHolen = () => holen<ServerFunde>('/fundbuero');
export const fundArchivHolen = () => holen<{ erledigt: ServerErledigt[] }>('/fundbuero/archiv');
export const fundSenden = (id: string, neu: boolean, d: FundDaten) =>
	anFund('/speichern', { ...d, id, neu });
/** `null` hängt das Stück wieder auf. */
export const fundWegSenden = (id: string, weg: 'abgeholt' | 'weitergegeben' | 'geloescht' | null) =>
	anFund('/weg', { id, weg });
export const fundMeldungSenden = (id: string, ja: boolean) => anFund('/melden', { id, ja });
