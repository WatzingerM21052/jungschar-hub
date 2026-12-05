/**
 * Farben der Leitungs-Kulisse (Dorf mit Pfarrkirche und Pfarrheim) je
 * Tageszeit – Landschafts-Runde Paket 2, 5.12. Eine Quelle für alle fünf
 * Tageszeiten, eine Farbe je Ebene (hinten hell und luftig, vorn kräftiger).
 *
 * Tagsüber sind es die bisherigen blassen Töne mit dem Szenenton der
 * Tageszeit gemischt (wie `tokens.css`), nachts eine eigene mondhelle
 * Palette. Lesbarkeit (Test `dorf.spec.ts`): Der Himmel trägt freie Schrift
 * und leise Schrift (≥ 4,5:1), die großen Flächen der Landschaft tragen
 * mindestens normale Schrift (≥ 4,5:1).
 */
import type { Tageszeit } from '#lib/tageszeit.ts';
import { mische } from './kit.ts';

/** Blasse Grundtöne bei Tag (vorher feste Werte in `Kulisse.svelte`). */
const TAG = {
	hochalpen: '#cfdee4',
	hochalpenLicht: '#e7eff2',
	hochschnee: '#fbfdfd',
	alpen: '#d9e6e6',
	alpenLicht: '#eaf2f1',
	schnee: '#f7fbfa',
	fernOben: '#dfecea',
	fernUnten: '#e8f1ef',
	waldFern: '#d3e4e1',
	gehoelz: '#cde0dc',
	mitte: '#d8e8e5',
	vorne: '#c6ddd9',
	weg: '#e2ebe5',
	kante: '#f2f7f5',
	bauFern: '#c4dad6',
	dachFern: '#b6cfcb',
	bau: '#aecbc7',
	bauLicht: '#bcd5d1',
	dach: '#9dbcb8',
	dachLicht: '#b0cbc7',
	tanne: '#a9c7c2',
	tanneLicht: '#bdd6d1',
	baum: '#b2cfca',
	baumLicht: '#c7ddd9',
	baumSchatten: '#a5c4bf',
	stamm: '#a3bbb5',
	uhr: '#e9f1ef',
	tuer: '#93b6b2',
	linie: '#a3bfbb',
	zaun: '#b4d0cc',
	gras: '#b0ccc7',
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
	hochalpen: '#c9d1e8',
	hochalpenLicht: '#dde3f2',
	hochschnee: '#f0f3fa',
	alpen: '#b8c2de',
	alpenLicht: '#cbd3ea',
	schnee: '#e9edf7',
	fernOben: '#adb8d7',
	fernUnten: '#a3afd1',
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
