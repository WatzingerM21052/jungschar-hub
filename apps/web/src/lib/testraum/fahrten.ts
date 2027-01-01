/** Fahrgemeinschaften am Server (Entscheidung 0050). Nie am Gerät gespeichert. */
import type { Fahrt, FahrtEingabe } from '../fahrten';
import { ruf } from './konto';

export type FahrtenStand = { darf: string[]; fahrten: Fahrt[] };
const fahrten = <T>(pfad: string, daten: unknown) => ruf<T>(pfad, daten, 'fahrten');
export const fahrtenHolen = (aktion: string) => fahrten<FahrtenStand>('', { aktion });
export const amServerFahrt = (aktion: string, kind: string, fahrt: FahrtEingabe) =>
	fahrten<{ ok: true }>('/speichern', { aktion, kind, fahrt });
export const amServerFahrtLoeschen = (aktion: string, kind: string) =>
	fahrten<{ ok: true }>('/loeschen', { aktion, kind });
