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
export type ServerFunde = { leitung: boolean; fundstuecke: ServerFund[] };

const anFund = (pfad: string, daten: unknown) => ruf<unknown>(pfad, daten, 'fundbuero');
export const fundeHolen = () => holen<ServerFunde>('/fundbuero');
export const fundSenden = (id: string, neu: boolean, d: FundDaten) =>
	anFund('/speichern', { ...d, id, neu });
/** `null` hängt das Stück wieder auf. */
export const fundWegSenden = (id: string, weg: 'abgeholt' | 'geloescht' | null) =>
	anFund('/weg', { id, weg });
export const fundMeldungSenden = (id: string, ja: boolean) => anFund('/melden', { id, ja });
