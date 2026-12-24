/**
 * Jahreszeiten der Landschaft (24.12.): blühende Bäume im Frühling, buntes
 * Laub im Herbst, Schnee im Winter. Der Sommer ist die Landschaft, wie sie
 * immer war. Die Ebenen gibt es je Jahreszeit als eigene Dateien, Verläufe
 * und Kulissen färbt `saisonFarbe` um. Dieselbe Funktion nimmt der Zeichner
 * (`tools/bildwelt/landschaft-kit.mjs`), damit alles zusammenpasst.
 */
import { mische } from './kit.ts';

export const SAISONEN = ['fruehling', 'sommer', 'herbst', 'winter'] as const;
export type Saison = (typeof SAISONEN)[number];

/** Jahreszeit eines Tages („2026-12-24“): Herbst ab Mitte September, Winter ab Advent. */
export function saisonAm(tag: string): Saison {
	const t = tag.slice(5, 10);
	if (t >= '12-01' || t < '03-01') return 'winter';
	if (t < '06-01') return 'fruehling';
	return t < '09-15' ? 'sommer' : 'herbst';
}

/** Übersetzt Grüntöne in die Jahreszeit; alle anderen Farben bleiben. `tief`: dunkle Nachtfarben. */
export function saisonFarbe(hex: string, saison: Saison, tief = false): string {
	if (saison === 'sommer' || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
	const [a, b, c] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
	const max = Math.max(a, b, c);
	const min = Math.min(a, b, c);
	const l = (max + min) / 2;
	const d = max - min;
	if (d < 0.035) return hex;
	const ton =
		(max === a ? ((b - c) / d + 6) % 6 : max === b ? (c - a) / d + 2 : (a - b) / d + 4) * 60;
	if (ton < 58 || ton > 196) return hex;
	if (tief) {
		if (saison === 'winter') return mische(hex, '#54698a', 0.5);
		return saison === 'herbst' ? mische(hex, '#4f3a1a', 0.35) : hex;
	}
	if (l < 0.2) return hex;
	if (saison === 'winter')
		return mische(hex, '#e6eef6', l > 0.55 ? 0.84 : Math.max(0.12, 0.84 - (0.55 - l) * 2.6));
	if (ton > 168) return hex;
	if (saison === 'herbst')
		return mische(
			hex,
			l > 0.62 ? '#e3cd84' : l > 0.42 ? '#b99a48' : '#6d5f2e',
			ton > 140 ? 0.24 : 0.42
		);
	return mische(hex, l > 0.6 ? '#c4ec8a' : '#8fd05a', 0.32);
}

/* Bäume und Dächer der Kulissen: eigene Farben statt bloßer Umfärbung. */
const EIGEN: Partial<Record<Saison, Record<string, readonly [farbe: string, anteil: number]>>> = {
	fruehling: {
		baum: ['#efb6c8', 0.85],
		baumLicht: ['#fde6ee', 0.85],
		baumSchatten: ['#d58ea9', 0.75]
	},
	herbst: {
		baum: ['#cf7a2e', 0.85],
		baumLicht: ['#eeb04e', 0.85],
		baumSchatten: ['#a9501f', 0.8],
		gehoelz: ['#c98a3a', 0.6]
	},
	winter: {
		tanne: ['#48707f', 0.4],
		tanneLicht: ['#edf3f8', 0.7],
		waldFern: ['#6d93a0', 0.55],
		baum: ['#dde7f0', 0.85],
		baumLicht: ['#f8fbfd', 0.9],
		baumSchatten: ['#b3c4d3', 0.85],
		dach: ['#eef4f9', 0.72],
		dachLicht: ['#fbfdfe', 0.8],
		dachFern: ['#eef4f9', 0.7]
	}
};

/** Farben einer Kulisse (Dorf, Lagerplatz) in der Jahreszeit. */
export function landInSaison<T extends Record<string, string>>(
	land: T,
	saison: Saison,
	tief = false
): T {
	if (saison === 'sommer') return land;
	return Object.fromEntries(
		Object.entries(land).map(([k, v]) => {
			const e = EIGEN[saison]?.[k];
			return [k, e ? mische(v, e[0], tief ? e[1] * 0.35 : e[1]) : saisonFarbe(v, saison, tief)];
		})
	) as T;
}
