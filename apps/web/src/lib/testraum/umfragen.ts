/** Umfragen am Server (Entscheidung 0052). */
import type { Umfrage, UmfrageEingabe } from '../umfragen';
import { holen, ruf } from './konto';

const umfragen = <T>(pfad: string, daten: unknown) => ruf<T>(pfad, daten, 'umfragen');
export const umfragenHolen = () => holen<{ umfragen: Umfrage[] }>('/umfragen');
export const amServerUmfrage = (id: string, umfrage: UmfrageEingabe) =>
	umfragen<{ ok: true }>('/anlegen', { id, umfrage });
export const amServerStimmen = (id: string, antworten: string[]) =>
	umfragen<{ ok: true }>('/stimmen', { id, antworten });
export const amServerUmfrageLoeschen = (id: string) => umfragen<{ ok: true }>('/loeschen', { id });
