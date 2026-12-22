/**
 * Farben des Seitenhimmels je Tageszeit (Tageszeit überall, 12.12.): eine
 * Quelle für `Seitenhimmel.svelte`. Hell trägt jede Stufe des Verlaufs dunkle
 * und leise Schrift (≥ 4,5:1, Test `seitenhimmel.spec.ts`), weil Datums- und
 * Hinweiszeilen überall auf dem Himmel stehen können. Die Farbe kommt aus
 * Morgen- und Abendrot, Sonne, Wolken und der Landschaft unten. Dunkel ist
 * immer die tiefe Nacht, die unten in den Seitengrund übergeht.
 */
import type { Tageszeit } from '#lib/tageszeit.ts';

export type SeitenHimmel = {
	oben: string;
	mitte: string;
	unten: string;
	gestirn: string;
	/** Sonne bzw. Mond in der Szene 1440 × 900 (breit). */
	x: number;
	y: number;
	/** Lage am Handy: Der sichtbare Ausschnitt ist dort nur etwa x 510 bis 930. */
	xHandy: number;
};

export const SEITENHIMMEL: Record<Tageszeit, SeitenHimmel> = {
	morgen: {
		oben: '#f8d6c4',
		mitte: '#fbe4d6',
		unten: '#fdf3ec',
		gestirn: '#ffd2a8',
		x: 160,
		y: 330,
		xHandy: 590
	},
	vormittag: {
		oben: '#c3e2f4',
		mitte: '#dbeef8',
		unten: '#f1f8fb',
		gestirn: '#fff0bf',
		/* Zwischen Titel (links) und Knöpfen (rechts), nie hinter der Schrift. */
		x: 800,
		y: 96,
		xHandy: 860
	},
	nachmittag: {
		oben: '#c6e1f1',
		mitte: '#ecefdf',
		unten: '#fcf5e6',
		gestirn: '#ffe3a0',
		x: 1260,
		y: 150,
		xHandy: 850
	},
	abend: {
		oben: '#f8d7c4',
		mitte: '#f9dfcf',
		unten: '#fcede4',
		gestirn: '#ffbf86',
		x: 1290,
		y: 330,
		xHandy: 860
	},
	/* Nacht im hellen Modus: mondhell, mit Sternen und Sichel. */
	nacht: {
		oben: '#d3dcf2',
		mitte: '#e0e6f5',
		unten: '#eef1f9',
		gestirn: '#fbf6e6',
		x: 1250,
		y: 120,
		xHandy: 860
	}
};

/** Dunkel: echte Nacht, unten in den Seitengrund des Themes. */
export const SEITENHIMMEL_DUNKEL: SeitenHimmel = {
	oben: '#0a1530',
	mitte: 'color-mix(in oklab, #152a4e 70%, var(--hintergrund))',
	unten: 'var(--hintergrund)',
	gestirn: '#fbf3d8',
	x: 1250,
	y: 120,
	xHandy: 860
};

/** CSS-Eigenschaften (`--sh-…`) für das Stil-Attribut des Seitenhimmels. */
/**
 * Am Handy läuft der Untertitel über die ganze Breite: Ein hoch stehendes
 * Gestirn rückt neben den Titel (über den Untertitel), tiefe bleiben am Horizont.
 */
export function gestirnYHandy(y: number): number {
	return y > 200 ? y : 78;
}

export function seitenhimmelStil(zeit: Tageszeit, dunkel: boolean): string {
	const h = dunkel ? SEITENHIMMEL_DUNKEL : SEITENHIMMEL[zeit];
	return [
		`--sh-oben: ${h.oben}`,
		`--sh-mitte: ${h.mitte}`,
		`--sh-unten: ${h.unten}`,
		`--sh-gestirn: ${h.gestirn}`,
		`--sh-x: ${h.x}px`,
		`--sh-y: ${h.y}px`,
		`--sh-x-handy: ${h.xHandy}px`,
		`--sh-y-handy: ${gestirnYHandy(h.y)}px`
	].join('; ');
}
