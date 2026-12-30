/**
 * Feste Schlüssel für Zeilen in Formularen (Phasen, Schritte, Rollen …), damit
 * sie beim Verschieben ihre Eingaben behalten. Angefangenes bringt seine
 * Schlüssel vom letzten Mal mit, darum hält `schluesselFreihalten` sie frei.
 */
let letzter = 0;

export const neuerSchluessel = (): number => ++letzter;

export function schluesselFreihalten(werte: unknown): void {
	if (!werte || typeof werte !== 'object') return;
	const s = (werte as { schluessel?: unknown }).schluessel;
	if (typeof s === 'number') letzter = Math.max(letzter, s);
	for (const w of Object.values(werte)) schluesselFreihalten(w);
}
