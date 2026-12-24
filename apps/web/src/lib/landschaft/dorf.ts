/**
 * Farben der Leitungs-Kulisse (Dorf mit Pfarrkirche und Pfarrheim) je
 * Tageszeit – Landschafts-Runde Paket 2, 5.12. Eine Quelle für alle fünf
 * Tageszeiten, eine Farbe je Ebene (hinten hell und luftig, vorn kräftiger).
 *
 * Tagsüber ein lebendiges Dorf (cremefarbene Häuser, Terrakotta-Dächer,
 * grüne Wiesen) mit dem Szenenton der Tageszeit gemischt, nachts nur
 * leicht dämmrig getönt: Das Dorf bleibt grün wie die Landschaft der Familien. Lesbarkeit (Test `dorf.spec.ts`): Der Himmel trägt freie Schrift
 * und leise Schrift (≥ 4,5:1), die großen Flächen der Landschaft tragen
 * mindestens normale Schrift (≥ 4,5:1).
 */
import type { Tageszeit } from '#lib/tageszeit.ts';
import { mische } from './kit.ts';
import { landInSaison, type Saison } from './saison.ts';

/** Grundtöne bei Tag (12.12., User: „grün und farbig und froh wie bei den Familien“ statt blass). */
const TAG = {
	hochalpen: '#9fbdd6',
	hochalpenLicht: '#c7dbea',
	hochschnee: '#fbfdfe',
	alpen: '#9cc7b6',
	alpenLicht: '#c0e0d2',
	schnee: '#f6faf9',
	fernOben: '#a6d49a',
	fernUnten: '#97cc8c',
	waldFern: '#74b27e',
	gehoelz: '#86c08a',
	mitte: '#a3d585',
	vorne: '#8fca6f',
	weg: '#f0dcb0',
	kante: '#f5faea',
	bauFern: '#f1e4cc',
	dachFern: '#d28f6c',
	bau: '#f6ecd8',
	bauLicht: '#fffaef',
	dach: '#c0654a',
	dachLicht: '#d9805d',
	tanne: '#5f9f72',
	tanneLicht: '#7fb98c',
	baum: '#7cb86a',
	baumLicht: '#a2d385',
	baumSchatten: '#62a05a',
	stamm: '#94704f',
	uhr: '#f7f1e2',
	tuer: '#8a5f42',
	linie: '#9c7f5f',
	zaun: '#b0916c',
	gras: '#77b05f',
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
		himmel: ['#eaf5f8', '#d9eef5', '#c8e6f0'],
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
		himmel: ['#e8eaf3', '#e4e4f0', '#e9e0e8'],
		land: getoent('#5b6aa8', 0.22),
		gestirn: '#fbf6e6',
		sonne: { x: 62, y: 176, r: 19 },
		fenster: '#ffd98a',
		leuchten: true,
		nacht: true,
		wolken: false,
		voegel: false
	}
};

/**
 * Tiefe Nacht für den dunklen Modus (Entwurf 12.12.): dunkle, aber farbige
 * Wiesen und Wälder unter dem Nachthimmel, warme Häuser, keine Graufilter.
 * Freie Schrift ist hier hell (Test `dorf.spec.ts`).
 */
export const NACHT_TIEF: DorfLand = {
	hochalpen: '#26385e',
	hochalpenLicht: '#34497a',
	hochschnee: '#b8c6e2',
	alpen: '#22384f',
	alpenLicht: '#2f4a63',
	schnee: '#a7b7d0',
	fernOben: '#1d3b3c',
	fernUnten: '#1a3834',
	waldFern: '#14302a',
	gehoelz: '#1a3830',
	mitte: '#1f4232',
	vorne: '#1c3c2c',
	weg: '#4f4a3e',
	kante: '#36584a',
	bauFern: '#444a5c',
	dachFern: '#5b3d38',
	bau: '#535a6a',
	bauLicht: '#636a7a',
	dach: '#6a3d34',
	dachLicht: '#7d4a3e',
	tanne: '#132c27',
	tanneLicht: '#1c3a31',
	baum: '#1b3b2b',
	baumLicht: '#265036',
	baumSchatten: '#122a20',
	stamm: '#3a2f27',
	uhr: '#e2dcc6',
	tuer: '#36271f',
	linie: '#4a4036',
	zaun: '#504537',
	gras: '#27503a',
	wolke: '#34446a'
};

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Alle Farben als CSS-Eigenschaften (`--k-…`) für das Stil-Attribut der Kulisse. */
export function dorfStil(zeit: Tageszeit, tief = false, saison: Saison = 'sommer'): string {
	const f = DORF[zeit];
	const werte: Record<string, string> = {
		...landInSaison(tief ? NACHT_TIEF : f.land, saison, tief),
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
