/** Gruppenwechsel am Server (Entscheidung 0039). */
import type { WechselGruppe } from '../gruppe/wechselQuelle';
import { tagSchluessel } from '../kalender';
import { holen, ruf } from './konto';

export type ServerWechsel = {
	id: string;
	kind: string;
	von: string;
	nach: string;
	/** Zeitpunkt in Millisekunden. */
	am: number;
	vonName: string;
	vorname: string;
	nachname: string;
	alter: number | null;
};
/** Der Tag des Vorschlags, JJJJ-MM-TT. */
export const wechselTag = (w: ServerWechsel): string => tagSchluessel(new Date(w.am));
export type WechselStand = { gruppen: WechselGruppe[]; wechsel: ServerWechsel[] };

export const wechselHolen = () => holen<WechselStand>('/wechsel');
export const amServerVorschlagen = (d: { kind: string; von: string; nach: string }) =>
	ruf<unknown>('/vorschlagen', d, 'wechsel');
export const amServerWechsel = (was: 'annehmen' | 'ablehnen' | 'zurueckziehen', id: string) =>
	ruf<unknown>(`/${was}`, { id }, 'wechsel');
