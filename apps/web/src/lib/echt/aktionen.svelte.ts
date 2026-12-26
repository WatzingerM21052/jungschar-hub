import {
	aktionenHolen,
	amServerAbmelden,
	amServerAnmelden,
	anmeldeAbsage,
	type AktionenStand
} from '../testraum/aktionen';

/*
 * Aktionen und eigene Anmeldungen des echten Kontos (Entscheidung 0016). Kinder
 * kommen nie in den Demo-Speicher: Der würde sie als Inhalt mitspeichern.
 */
const stand = $state<{ wert: AktionenStand | null }>({ wert: null });

/** Nur die jüngste Anfrage zählt: Eine verspätete Antwort überschreibt nie einen neueren Stand. */
let anfrage = 0;
export async function aktionenLaden(): Promise<boolean> {
	const diese = ++anfrage;
	const neu = await aktionenHolen();
	if (neu && diese === anfrage) stand.wert = neu;
	return neu !== null;
}
/** `null`: noch nicht geladen oder nicht erreichbar. */
export const serverAktionen = (): AktionenStand | null => stand.wert;
export const serverZahl = (aktionId: string): number =>
	stand.wert?.aktionen.find((a) => a.id === aktionId)?.angemeldet ?? 0;

async function aendern(aktionId: string, kindId: string, an: boolean): Promise<string | undefined> {
	const e = await (an ? amServerAnmelden : amServerAbmelden)(aktionId, kindId);
	// Andere melden sich auch an: danach immer den ganzen Stand holen.
	await aktionenLaden();
	return anmeldeAbsage(e);
}
export const serverAnmelden = (aktionId: string, kindId: string) => aendern(aktionId, kindId, true);
export const serverAbmelden = (aktionId: string, kindId: string) =>
	aendern(aktionId, kindId, false);
/** Nur für Tests. */
export function serverAktionenSetzen(wert: AktionenStand | null): void {
	anfrage++;
	stand.wert = wert;
}
