/**
 * Farben der Leitungs-Kulisse (Dorf mit Pfarrkirche und Pfarrheim) je
 * Tageszeit – Landschafts-Runde Paket 2, 5.12. Eine Quelle für alle fünf
 * Tageszeiten, eine Farbe je Ebene (hinten hell und luftig, vorn kräftiger).
 *
 * Tagsüber ein lebendiges Dorf (cremefarbene Häuser, Terrakotta-Dächer,
 * grüne Wiesen) mit dem Szenenton der Tageszeit gemischt, nachts eine
 * eigene mondhelle Palette. Lesbarkeit (Test `dorf.spec.ts`): Der Himmel trägt freie Schrift
 * und leise Schrift (≥ 4,5:1), die großen Flächen der Landschaft tragen
 * mindestens normale Schrift (≥ 4,5:1).
 */
import type { Tageszeit } from '#lib/tageszeit.ts';
import { mische } from './kit.ts';

/** Grundtöne bei Tag (Landschafts-Runde 5.12.: mehr Farbe statt Mint-Blässe). */
const TAG = {
	hochalpen: '#a3b9c9',
	hochalpenLicht: '#c9d7e1',
	hochschnee: '#fbfdfe',
	alpen: '#a8c3bf',
	alpenLicht: '#c6d9d4',
	schnee: '#f6faf9',
	fernOben: '#b5d1b7',
	fernUnten: '#a9caab',
	waldFern: '#8db597',
	gehoelz: '#9cc09f',
	mitte: '#b3d3a3',
	vorne: '#a6cb92',
	weg: '#ecdfc3',
	kante: '#f4f8ec',
	bauFern: '#e9e2d2',
	dachFern: '#c99d84',
	bau: '#f0e9da',
	bauLicht: '#faf6ec',
	dach: '#b9775b',
	dachLicht: '#cf916f',
	tanne: '#7fa88d',
	tanneLicht: '#99bca2',
	baum: '#94b98a',
	baumLicht: '#b2d0a0',
	baumSchatten: '#7fa67a',
	stamm: '#9a7f66',
	uhr: '#f7f1e2',
	tuer: '#8d6b52',
	linie: '#a28b70',
	zaun: '#b39d80',
	gras: '#8fb27c',
	wolke: '#ffffff'
};
export type DorfLand = typeof TAG;

export type DorfFarben = {
	/** Himmel über die ganze Seite: oben (hinter der Überschrift), Mitte, Horizont. */
	himmel: readonly [oben: string, mitte: string, horizont: string];
	land: DorfLand;
	gestirn: string;
	/** Sonne bzw. Mond: Lage im Himmel der Szene (1440 × 560), in den freien Rändern links (x < 120) oder rechts (x > 1310). */
	sonne: { x: number; y: number; r: number };
	fenster: string;
	/** Fenster und Laternen leuchten (Abend, Nacht). */
	leuchten: boolean;
	nacht: boolean;
	wolken: boolean;
	voegel: boolean;
};

/** Tagesfarbe gemischt mit dem Szenenton der Tageszeit. */
function getoent(ton: string, anteil: number): DorfLand {
	return Object.fromEntries(
		Object.entries(TAG).map(([k, v]) => [k, anteil ? mische(v, ton, anteil) : v])
	) as DorfLand;
}

/** Mondhelle Nacht: blau-silbern, hell genug für dunkle Schrift. */
const NACHT: DorfLand = {
	hochalpen: '#aeb9d9',
	hochalpenLicht: '#c8d0e8',
	hochschnee: '#f0f3fa',
	alpen: '#a2aed2',
	alpenLicht: '#b9c3e0',
	schnee: '#e9edf7',
	fernOben: '#9eaacf',
	fernUnten: '#95a2ca',
	waldFern: '#97a4c9',
	gehoelz: '#9ba8cb',
	mitte: '#a1aed0',
	vorne: '#98a6ca',
	weg: '#b7c1dc',
	kante: '#e2e7f4',
	bauFern: '#94a1c6',
	dachFern: '#8794bb',
	bau: '#97a4c8',
	bauLicht: '#a6b2d2',
	dach: '#7b89b1',
	dachLicht: '#8a97bc',
	tanne: '#8492b9',
	tanneLicht: '#95a2c6',
	baum: '#8c9abf',
	baumLicht: '#9eabcc',
	baumSchatten: '#7f8db4',
	stamm: '#7a87ab',
	uhr: '#e4e8f4',
	tuer: '#7584ad',
	linie: '#8391b7',
	zaun: '#8f9cc0',
	gras: '#8e9bc0',
	wolke: '#e6eaf6'
};

export const DORF: Record<Tageszeit, DorfFarben> = {
	morgen: {
		himmel: ['#f6f2ee', '#f9e6dc', '#f6d6c8'],
		land: getoent('#f2b9a6', 0.16),
		gestirn: '#fbd9bb',
		sonne: { x: 64, y: 268, r: 22 },
		fenster: '#f6dc96',
		leuchten: false,
		nacht: false,
		wolken: true,
		voegel: true
	},
	vormittag: {
		himmel: ['#f1f7f6', '#e4f1f3', '#d6ebf0'],
		land: getoent('#ffffff', 0),
		gestirn: '#f8ebc4',
		sonne: { x: 62, y: 150, r: 22 },
		fenster: '#f6dc96',
		leuchten: false,
		nacht: false,
		wolken: true,
		voegel: true
	},
	nachmittag: {
		himmel: ['#f5f5ec', '#f4eedb', '#eee4c4'],
		land: getoent('#f3d48c', 0.1),
		gestirn: '#f8e6b0',
		sonne: { x: 1376, y: 170, r: 24 },
		fenster: '#f6dc96',
		leuchten: false,
		nacht: false,
		wolken: true,
		voegel: false
	},
	abend: {
		himmel: ['#f7efe8', '#f8e3d5', '#f6d8c3'],
		land: getoent('#c88a9e', 0.2),
		gestirn: '#f8c08e',
		sonne: { x: 1378, y: 238, r: 26 },
		fenster: '#ffd07a',
		leuchten: true,
		nacht: false,
		wolken: true,
		voegel: false
	},
	nacht: {
		himmel: ['#e6e9f3', '#dee3f1', '#d8deef'],
		land: NACHT,
		gestirn: '#fbf6e6',
		sonne: { x: 62, y: 176, r: 19 },
		fenster: '#ffd98a',
		leuchten: true,
		nacht: true,
		wolken: false,
		voegel: false
	}
};

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Alle Farben als CSS-Eigenschaften (`--k-…`) für das Stil-Attribut der Kulisse. */
export function dorfStil(zeit: Tageszeit): string {
	const f = DORF[zeit];
	const werte: Record<string, string> = {
		...f.land,
		himmelOben: f.himmel[0],
		himmelMitte: f.himmel[1],
		himmelHorizont: f.himmel[2],
		gestirn: f.gestirn,
		fenster: f.fenster
	};
	return Object.entries(werte)
		.map(([k, v]) => `--k-${kebab(k)}: ${v}`)
		.join('; ');
}
