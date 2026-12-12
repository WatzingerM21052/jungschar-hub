/**
 * Farben des Lagerplatzes auf der Fußzeile der Familienseiten
 * (`Wiesenkulisse`) je Tageszeit – Landschafts-Runde Paket 3, 5.12.
 * Gleiche Machart wie das Dorf der Leitung (`dorf.ts`): tagsüber kräftige
 * Grundtöne mit dem Szenenton der Tageszeit gemischt, nachts eine eigene
 * mondhelle Palette, in der Zelttüren und Feuer warm leuchten.
 */
import type { Tageszeit } from '#lib/tageszeit.ts';
import { mische } from './kit.ts';

const TAG = {
	fern: '#d3e6d4',
	waldFern: '#a9cbb0',
	mitte: '#c6deba',
	vorne: '#b6d4a2',
	kante: '#f3f8ea',
	weg: '#ead9b8',
	baum: '#94b98a',
	baumLicht: '#b2d0a0',
	baumSchatten: '#7fa67a',
	tanne: '#7fa88d',
	tanneLicht: '#99bca2',
	stamm: '#9a7f66',
	zelt: '#f3e3bf',
	zeltSchatten: '#dcc390',
	zeltTuer: '#6f9a95',
	zeltKlappe: '#e8d3a2',
	zelt2: '#eab09a',
	zelt2Schatten: '#d18f76',
	schild: '#c9a676',
	schildKante: '#ead7b0',
	stein: '#b9bfb4',
	linie: '#9a7f66',
	zaun: '#b39d80',
	gras: '#8fb27c'
};
export type LagerLand = typeof TAG;

const NACHT: LagerLand = {
	fern: '#b4bedb',
	waldFern: '#97a4c9',
	mitte: '#a6b2d3',
	vorne: '#9aa8cb',
	kante: '#e2e7f4',
	weg: '#b7c1dc',
	baum: '#8c9abf',
	baumLicht: '#9eabcc',
	baumSchatten: '#7f8db4',
	tanne: '#8492b9',
	tanneLicht: '#95a2c6',
	stamm: '#7a87ab',
	zelt: '#c3c9e0',
	zeltSchatten: '#a9b1d0',
	zeltTuer: '#ffd98a',
	zeltKlappe: '#b6bed9',
	zelt2: '#bcaecb',
	zelt2Schatten: '#a194b7',
	schild: '#9aa4c4',
	schildKante: '#c3cae0',
	stein: '#a3adcb',
	linie: '#7a87ab',
	zaun: '#8f9cc0',
	gras: '#8e9bc0'
};

export type LagerFarben = {
	land: LagerLand;
	/** Feuer brennt, Zelte und Lichterkette leuchten (Abend, Nacht). */
	leuchten: boolean;
	/** Glühwürmchen (nur nachts). */
	nacht: boolean;
};

function getoent(ton: string, anteil: number, extra: Partial<LagerLand> = {}): LagerLand {
	const land = Object.fromEntries(
		Object.entries(TAG).map(([k, v]) => [k, anteil ? mische(v, ton, anteil) : v])
	) as LagerLand;
	return { ...land, ...extra };
}

export const LAGER: Record<Tageszeit, LagerFarben> = {
	morgen: { land: getoent('#f2b9a6', 0.16), leuchten: false, nacht: false },
	vormittag: { land: getoent('#ffffff', 0), leuchten: false, nacht: false },
	nachmittag: { land: getoent('#f3d48c', 0.1), leuchten: false, nacht: false },
	abend: {
		land: getoent('#c88a9e', 0.2, { zeltTuer: '#ffd07a' }),
		leuchten: true,
		nacht: false
	},
	nacht: { land: NACHT, leuchten: true, nacht: true }
};

/**
 * Nacht im dunklen Modus (Sichtung 8.12.): Die mondhelle Nacht ist für den
 * hellen Seitengrund gemacht und leuchtete auf dem Nachtblau blass-lila.
 * Hier dieselben Töne tief ins Nachtblau gemischt; Zelttüren bleiben warm.
 */
export const NACHT_DUNKEL: LagerLand = {
	...(Object.fromEntries(
		Object.entries(NACHT).map(([k, v]) => [k, mische(v, '#13262a', 0.62)])
	) as LagerLand),
	zeltTuer: '#f2c46e'
};

/**
 * Tiefe Nacht mit Farbe (Entwurf „Tageszeit überall“, 12.12.): dunkelgrüne
 * Wiese und Wald statt Nachtblau-Grau, warme Zelte, passend zum Dorf
 * (`dorf.ts`, NACHT_TIEF) und zum Seitenhimmel.
 */
export const LAGER_TIEF: LagerLand = {
	fern: '#1d3b3c',
	waldFern: '#14302a',
	mitte: '#1f4232',
	vorne: '#1c3c2c',
	kante: '#36584a',
	weg: '#4f4a3e',
	baum: '#1b3b2b',
	baumLicht: '#265036',
	baumSchatten: '#122a20',
	tanne: '#132c27',
	tanneLicht: '#1c3a31',
	stamm: '#3a2f27',
	zelt: '#6b6150',
	zeltSchatten: '#544b3d',
	zeltTuer: '#f2c46e',
	zeltKlappe: '#5f5646',
	zelt2: '#7a4d42',
	zelt2Schatten: '#613c33',
	schild: '#5a4a36',
	schildKante: '#776448',
	stein: '#3e4a48',
	linie: '#3a2f27',
	zaun: '#504537',
	gras: '#27503a'
};

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/**
 * Alle Farben als CSS-Eigenschaften (`--l-…`) für das Stil-Attribut des
 * Lagerplatzes; `dunkel` nimmt nachts die tiefe Palette.
 */
export function lagerStil(zeit: Tageszeit, dunkel = false, tief = false): string {
	const nachtDunkel = tief ? LAGER_TIEF : NACHT_DUNKEL;
	const land = dunkel && zeit === 'nacht' ? nachtDunkel : LAGER[zeit].land;
	return Object.entries(land)
		.map(([k, v]) => `--l-${kebab(k)}: ${v}`)
		.join('; ');
}
