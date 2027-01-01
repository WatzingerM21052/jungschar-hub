/**
 * Fahrgemeinschaften bei Aktionen (Entscheidung 0050): Familien bieten Plätze an
 * oder suchen welche und machen sich den Rest selbst aus. Dieselben Regeln am
 * Gerät und am Server.
 */
import { telefonGueltig } from './verwaltung/abholung';

export type FahrtArt = 'biete' | 'suche';
export type FahrtEingabe = {
	art: FahrtArt;
	plaetze: number;
	name: string;
	ort: string;
	telefon: string;
};
/** `kind` steht nur bei der eigenen Fahrt. */
export type Fahrt = FahrtEingabe & { kind: string };

export const FAHRT_GRENZEN = { plaetze: 8, name: 60, ort: 80, telefon: 30 } as const;
const G = FAHRT_GRENZEN;

/** Geprüft und getrimmt, `null` bei falscher Eingabe. Der Ort darf leer sein. */
export function fahrtGeprueft(x: unknown): FahrtEingabe | null {
	const e = x as Record<keyof FahrtEingabe, unknown> | null;
	if (!e || (e.art !== 'biete' && e.art !== 'suche')) return null;
	const { plaetze } = e;
	if (typeof plaetze !== 'number' || !Number.isInteger(plaetze)) return null;
	if (plaetze < 1 || plaetze > G.plaetze) return null;
	if (typeof e.name !== 'string' || typeof e.ort !== 'string' || typeof e.telefon !== 'string')
		return null;
	const [name, ort, telefon] = [e.name.trim(), e.ort.trim(), e.telefon.trim()];
	if (!name || name.length > G.name || ort.length > G.ort) return null;
	if (telefon.length > G.telefon || !telefonGueltig(telefon)) return null;
	return { art: e.art, plaetze, name, ort, telefon };
}
