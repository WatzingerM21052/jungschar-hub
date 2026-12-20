/**
 * Satz der Elternbriefe (Block F1): Bausteintext in Blöcke zerlegen. Absätze
 * trennt eine Leerzeile; eine Zeile nur aus **fett** wird Zwischentitel,
 * Zeilen mit „- “ werden eine Liste. Platzhalter sind schon getrennt, damit
 * die Darstellung offene markieren kann.
 */
import { fuellen, type PlatzhalterId, type PlatzhalterWerte } from './platzhalter';

export type Stueck =
	| { text: string; fett?: true }
	| { platzhalter: PlatzhalterId; wert: string | undefined; fett?: true };
export type Zeile = Stueck[];
export type Block =
	| { art: 'titel'; zeile: Zeile }
	| { art: 'absatz'; zeilen: Zeile[] }
	| { art: 'liste'; punkte: Zeile[] };

/** Eine Zeile: `**…**` schaltet fett, Platzhalter werden Stücke. */
export function zeile(text: string, werte: PlatzhalterWerte): Zeile {
	const stuecke: Zeile = [];
	text.split('**').forEach((teil, i) => {
		if (!teil) return;
		const fett = i % 2 === 1;
		for (const t of fuellen(teil, werte)) stuecke.push(fett ? { ...t, fett: true } : t);
	});
	return stuecke;
}

const TITEL = /^\*\*[^*]+\*\*$/;
const PUNKT = /^- +/;

export function satz(text: string, werte: PlatzhalterWerte): Block[] {
	const bloecke: Block[] = [];
	for (const roh of text.replace(/\r/g, '').split(/\n\s*\n/)) {
		const zeilen = roh.split('\n').map((z) => z.trim());
		let absatz: Zeile[] = [];
		let liste: Zeile[] = [];
		const abschliessen = () => {
			if (absatz.length) bloecke.push({ art: 'absatz', zeilen: absatz });
			if (liste.length) bloecke.push({ art: 'liste', punkte: liste });
			absatz = [];
			liste = [];
		};
		for (const z of zeilen) {
			if (!z) continue;
			if (TITEL.test(z)) {
				abschliessen();
				bloecke.push({ art: 'titel', zeile: zeile(z.slice(2, -2), werte) });
			} else if (PUNKT.test(z)) {
				if (absatz.length) {
					bloecke.push({ art: 'absatz', zeilen: absatz });
					absatz = [];
				}
				liste.push(zeile(z.replace(PUNKT, ''), werte));
			} else {
				if (liste.length) {
					bloecke.push({ art: 'liste', punkte: liste });
					liste = [];
				}
				absatz.push(zeile(z, werte));
			}
		}
		abschliessen();
	}
	return bloecke;
}

/** Reiner Text eines Blocks (für Tests und Vorlesen), Offene als `{Name}`. */
export function blockText(b: Block): string {
	const z = (x: Zeile) =>
		x.map((s) => ('text' in s ? s.text : (s.wert ?? `{${s.platzhalter}}`))).join('');
	if (b.art === 'titel') return z(b.zeile);
	if (b.art === 'absatz') return b.zeilen.map(z).join('\n');
	return b.punkte.map((p) => `- ${z(p)}`).join('\n');
}
