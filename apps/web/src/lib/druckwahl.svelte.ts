/*
 * Wie gedruckt wird (H8, 23.12.): sparsam in Schwarz-Weiß (Standard) oder
 * bunt mit Bild, bei Gruppenstunden dazu mit den Anleitungen der Spiele. Die
 * Wahl aus dem Druckdialog bleibt auf dem Gerät und gilt auch für Strg+P.
 */
export const DRUCK_SCHLUESSEL = 'jh.druck';
export type DruckFarbe = 'sw' | 'bunt';
export type StundeUmfang = 'ablauf' | 'spiele';

const STANDARD = { farbe: 'sw' as DruckFarbe, stunde: 'ablauf' as StundeUmfang };

function laden(): typeof STANDARD {
	try {
		const roh = JSON.parse(localStorage.getItem(DRUCK_SCHLUESSEL) ?? '{}') as Record<
			string,
			unknown
		> | null;
		return {
			farbe: roh?.farbe === 'bunt' ? 'bunt' : 'sw',
			stunde: roh?.stunde === 'spiele' ? 'spiele' : 'ablauf'
		};
	} catch {
		return { ...STANDARD };
	}
}

export const druckWahl = $state(laden());

export function druckWahlSetzen(neu: Partial<typeof STANDARD>): void {
	Object.assign(druckWahl, neu);
	try {
		localStorage.setItem(DRUCK_SCHLUESSEL, JSON.stringify(druckWahl));
	} catch {
		/* nur für die Sitzung */
	}
}
