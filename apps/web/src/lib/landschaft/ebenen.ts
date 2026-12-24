/**
 * Ebenen der Startseiten-Landschaft (Rework P6, Spez. §4, Brief §4.1): eine
 * zusammenhängende Welt vom Himmel bis zu den Erdschichten, hinter dem Inhalt
 * der Startseite und über ihre ganze Scrollhöhe.
 *
 * **Phase 4 tauscht hier nur die Grafiken:** die Dateien unter
 * `static/landschaft/` ersetzen (SVG oder WebP mit transparentem Hintergrund,
 * Art Direction in `docs/design/art-direction.md`) und bei Bedarf
 * `bild`, `hoehe` und `versatz` anpassen. `Landschaft.svelte` bleibt gleich.
 *
 * Maße in px. Himmel und Wiese sind Farbverläufe in `Landschaft.svelte`, die
 * Wiese beginnt an der Unterkante der letzten oberen Ebene.
 */
import type { ThemeId } from '#lib/darstellung/themes.svelte.ts';
import { saisonFarbe, type Saison } from './saison.ts';

type EbenenDatei = `ebene-${'wolken' | 'huegel' | 'wald' | 'lager' | 'boden'}.svg`;
/** Welten mit eigenen Ebenen (Themes-Hintergründe 6.12., `tools/bildwelt/landschaft-themes.mjs`). */
export const EIGENE_WELTEN = [
	'klar',
	'bento',
	'kirchenjahr',
	'abenteuer',
	'zelt',
	'alm',
	'hofkirchen',
	'wiese'
] as const;
export type EigeneWelt = (typeof EIGENE_WELTEN)[number];
/** Die Wolken teilen sich alle Welten, darum gibt es sie nur einmal. */
type SaisonDatei = `ebene-${'huegel' | 'wald' | 'lager' | 'boden'}.svg`;
export type EbenenBild =
	| EbenenDatei
	| `${EigeneWelt}/ebene-${'huegel' | 'wald' | 'lager' | 'boden' | 'licht'}.svg`
	// Frühling, Herbst und Winter (24.12.); der Sommer liegt ohne Ordner.
	| `${SaisonOrdner}/${SaisonDatei}`
	| `${SaisonOrdner}/${EigeneWelt}/${SaisonDatei}`;
type SaisonOrdner = Exclude<Saison, 'sommer'>;

export type Ebene = {
	id: 'wolken' | 'huegel' | 'wald' | 'lager' | 'boden';
	/**
	 * Datei unter `static/landschaft/`. Der Typ nennt die vorhandenen Dateien
	 * (`asset()` prüft sie); wer in Phase 4 auf WebP wechselt, passt ihn mit an.
	 */
	bild: EbenenBild;
	/** Woran die Ebene hängt: am oberen oder am unteren Rand der Seite. */
	anker: 'oben' | 'unten';
	/** Abstand vom Anker. */
	versatz: number;
	hoehe: number;
	/** Nahtlos kachelbar: wiederholt sich in der Breite. Sonst mittig, einmal. */
	kachel: boolean;
	/**
	 * Parallax-Weg in px über den ganzen Scrollweg. Oben verankerte Ebenen
	 * sinken um diesen Wert (fern = viel), unten verankerte steigen von diesem
	 * Wert auf 0. `0` = steht still.
	 */
	tiefe: number;
	/** Abweichende Maße unter 960 px. */
	handy?: { versatz: number; hoehe: number };
};

/** Von hinten nach vorn. */
export const ebenen: Ebene[] = [
	{
		id: 'wolken',
		bild: 'ebene-wolken.svg',
		anker: 'oben',
		versatz: 0,
		hoehe: 200,
		kachel: false,
		tiefe: 70,
		handy: { versatz: 0, hoehe: 160 }
	},
	{
		id: 'huegel',
		bild: 'ebene-huegel.svg',
		anker: 'oben',
		versatz: 96,
		hoehe: 190,
		kachel: true,
		tiefe: 36,
		handy: { versatz: 92, hoehe: 140 }
	},
	{
		id: 'wald',
		bild: 'ebene-wald.svg',
		anker: 'oben',
		versatz: 170,
		hoehe: 250,
		kachel: true,
		tiefe: 14,
		handy: { versatz: 142, hoehe: 190 }
	},
	{
		id: 'lager',
		bild: 'ebene-lager.svg',
		anker: 'unten',
		versatz: 84,
		hoehe: 300,
		kachel: false,
		tiefe: 28,
		handy: { versatz: 64, hoehe: 250 }
	},
	{
		id: 'boden',
		bild: 'ebene-boden.svg',
		anker: 'unten',
		versatz: 0,
		hoehe: 96,
		kachel: true,
		tiefe: 0,
		handy: { versatz: 0, hoehe: 76 }
	}
];

/** Unterkante der letzten oberen Ebene: Dort beginnt die Wiese. */
export function wieseAb(liste: readonly Ebene[], handy: boolean): number {
	return Math.max(
		0,
		...liste
			.filter((e) => e.anker === 'oben' && e.id !== 'wolken')
			.map((e) => {
				const m = handy && e.handy ? e.handy : e;
				return m.versatz + m.hoehe;
			})
	);
}

const hatEigeneWelt = (t: ThemeId): t is EigeneWelt =>
	(EIGENE_WELTEN as readonly string[]).includes(t);

/**
 * Ebenen für ein Theme: Welten mit eigenen Grafiken tauschen Hügel, Waldrand,
 * Lagerplatz und Boden aus (die Wolken teilen sich alle). Maße und Parallax
 * bleiben gleich; ohne eigene Welt bleibt es der Wald.
 */
export function ebenenFuer(t: ThemeId, saison: Saison = 'sommer'): Ebene[] {
	const ordner = [saison !== 'sommer' && saison, hatEigeneWelt(t) && t].filter(Boolean);
	if (!ordner.length) return ebenen;
	return ebenen.map((e) =>
		e.id === 'wolken' ? e : { ...e, bild: [...ordner, e.bild].join('/') as EbenenBild }
	);
}

/**
 * Warme Fenster für Abend und Nacht (liegt über dem Ton, mit den Maßen des
 * Lagerplatzes). Der Wald hat keine Fenster, also keine Lichtebene.
 */
export const lichtFuer = (t: ThemeId): EbenenBild | null =>
	hatEigeneWelt(t) ? `${t}/ebene-licht.svg` : null;

/** Wiese unter dem Waldrand je Welt (Verlauf und Lichtflecken). */
export type Wiese = { oben: string; mitte: string; unten: string; licht: string };
const WALD_WIESE: Wiese = {
	oben: '#b9d6a8',
	mitte: '#aed09d',
	unten: '#a6cb96',
	licht: 'rgba(217, 228, 176, 0.7)'
};
const WIESEN: Record<EigeneWelt, Wiese> = {
	alm: { oben: '#bfe0a6', mitte: '#b3d89a', unten: '#a8d18e', licht: 'rgba(226, 240, 190, 0.7)' },
	zelt: { oben: '#b4d39e', mitte: '#a8cc93', unten: '#9ec58a', licht: 'rgba(214, 228, 170, 0.7)' },
	hofkirchen: {
		oben: '#c3dea9',
		mitte: '#b4d59d',
		unten: '#a8cd92',
		licht: 'rgba(224, 234, 180, 0.7)'
	},
	klar: { oben: '#c4e3b2', mitte: '#b4d9a3', unten: '#a8d197', licht: 'rgba(222, 240, 205, 0.7)' },
	bento: {
		oben: '#9cc489',
		mitte: '#90bb7e',
		unten: '#84b274',
		licht: 'rgba(190, 214, 150, 0.55)'
	},
	kirchenjahr: {
		oben: '#c6e0ac',
		mitte: '#b6d79f',
		unten: '#a9ce93',
		licht: 'rgba(226, 236, 186, 0.7)'
	},
	abenteuer: {
		oben: '#c8d2a2',
		mitte: '#bbc794',
		unten: '#aebb88',
		licht: 'rgba(236, 228, 186, 0.65)'
	},
	wiese: { oben: '#d2ecb0', mitte: '#c2e49e', unten: '#b4dc90', licht: 'rgba(255, 240, 190, 0.6)' }
};
export function wieseFuer(t: ThemeId, saison: Saison = 'sommer'): Wiese {
	const w = hatEigeneWelt(t) ? WIESEN[t] : WALD_WIESE;
	if (saison === 'sommer') return w;
	return {
		oben: saisonFarbe(w.oben, saison),
		mitte: saisonFarbe(w.mitte, saison),
		unten: saisonFarbe(w.unten, saison),
		licht: saison === 'winter' ? 'rgba(255, 255, 255, 0.6)' : w.licht
	};
}
