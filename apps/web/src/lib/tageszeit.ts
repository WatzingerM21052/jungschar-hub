/**
 * Tageszeit und Himmel (P9f2c Teil B, Design „mehr Leben“): Die Minis-Seiten
 * stehen vor einer festen Landschaft (Hügel, Kirche, Weg, Bäume), nur der
 * Himmel und das Licht folgen der lokalen Uhrzeit. Alle Farben der Szene
 * stehen hier, damit `tageszeit.spec.ts` die Lesbarkeit prüfen kann: Inhalt
 * liegt auf Glas (`--glas`, Weiß mit `GLAS_DECKKRAFT`), und das bleibt auch
 * über dem dunkelsten Ton jeder Tageszeit AA-lesbar.
 */

import { mische } from '#lib/landschaft/kit.ts';

export const TAGESZEITEN = ['morgen', 'vormittag', 'nachmittag', 'abend', 'nacht'] as const;
export type Tageszeit = (typeof TAGESZEITEN)[number];

/** Deckkraft des Glases (`--glas` in `tokens.css`), geprüft in `tageszeit.spec.ts`. */
export const GLAS_DECKKRAFT = 0.94;

/**
 * Grenzen in lokaler Zeit: Morgen ab 5, Vormittag ab 9, Nachmittag ab 12,
 * Abend ab 17, Nacht ab 21 Uhr.
 */
export function tageszeitVon(stunde: number, minute = 0): Tageszeit {
	const m = stunde * 60 + minute;
	if (m < 5 * 60) return 'nacht';
	if (m < 9 * 60) return 'morgen';
	if (m < 12 * 60) return 'vormittag';
	if (m < 17 * 60) return 'nachmittag';
	if (m < 21 * 60) return 'abend';
	return 'nacht';
}

export const tageszeitJetzt = (jetzt: Date): Tageszeit =>
	tageszeitVon(jetzt.getHours(), jetzt.getMinutes());

/**
 * Grundfarben der Landschaft je Tageszeit; die Formen bleiben immer gleich.
 * Licht- und Schattentöne mischt `vollesLand` daraus (Teil C).
 */
export type LandBasis = {
	/** Ganz hinten: Alpenkette und Schnee darauf, davor der Dunst am Horizont. */
	alpen: string;
	schnee: string;
	dunst: string;
	fern: string;
	mitte: string;
	/** Felder auf dem mittleren Hügel (Streifen im Wechsel mit `mitte`). */
	feld: string;
	nah: string;
	/** Lichtkante auf den Kämmen und Lichtseite der Bäume. */
	licht: string;
	weg: string;
	baum: string;
	tanne: string;
	stamm: string;
	kirche: string;
	dach: string;
	fenster: string;
	gestirn: string;
	wolke: string;
};

/** Alle Farben der Szene: Grundfarben plus gemischte Licht- und Schattentöne. */
export type LandFarben = LandBasis & {
	fernWald: string;
	hecke: string;
	baumLicht: string;
	baumSchatten: string;
	tanneLicht: string;
	kircheLicht: string;
	wegRand: string;
	wolkeSchatten: string;
};

export type Himmel = {
	/** Verlauf von oben (0) nach unten (1). */
	himmel: readonly (readonly [offset: number, farbe: string])[];
	land: LandFarben;
	/** Sonne (Tag) oder Mond mit Sternen (Nacht). */
	nacht: boolean;
	/** Wolken am Tag, Vögel nur am Vormittag. */
	wolken: boolean;
	/** Der dunkelste Ton der Szene (für den Kontrast-Test). */
	dunkelster: string;
};

/** Relative Leuchtdichte nach WCAG. */
export function leuchtdichte(hex: string): number {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function vollesLand(b: LandBasis, nacht: boolean): LandFarben {
	// Schatten gehen am Tag ins kühle Grün, nachts ins Blau der Nacht.
	const schatten = nacht ? '#0c1a2c' : '#4f7d76';
	return {
		...b,
		fernWald: mische(b.tanne, b.fern, 0.45),
		hecke: mische(b.baum, b.mitte, 0.25),
		baumLicht: mische(b.baum, b.licht, nacht ? 0.25 : 0.42),
		baumSchatten: mische(b.baum, schatten, nacht ? 0.3 : 0.16),
		tanneLicht: mische(b.tanne, b.licht, nacht ? 0.22 : 0.38),
		kircheLicht: mische(b.kirche, b.licht, nacht ? 0.3 : 0.55),
		wegRand: mische(b.weg, b.nah, 0.55),
		wolkeSchatten: mische(b.wolke, b.dunst, 0.55)
	};
}

function himmel(
	stopps: Himmel['himmel'],
	basis: LandBasis,
	nacht: boolean,
	wolken: boolean
): Himmel {
	const land = vollesLand(basis, nacht);
	const alle = [...stopps.map(([, f]) => f), ...Object.values(land)];
	const dunkelster = alle.reduce((a, f) => (leuchtdichte(f) < leuchtdichte(a) ? f : a));
	return { himmel: stopps, land, nacht, wolken, dunkelster };
}

const TAG: LandBasis = {
	alpen: '#c9dde3',
	schnee: '#f7fbfc',
	dunst: '#e6f2f0',
	fern: '#d2e6df',
	mitte: '#bcdbc9',
	feld: '#d3e3b8',
	nah: '#a6cdb4',
	licht: '#f4fbf2',
	weg: '#f1f3e8',
	baum: '#7db29f',
	tanne: '#8dbcaa',
	stamm: '#8f8a78',
	kirche: '#a9cfc5',
	dach: '#cfb0a2',
	fenster: '#eaf4f0',
	gestirn: '#ffe7a6',
	wolke: '#ffffff'
};

export const HIMMEL: Record<Tageszeit, Himmel> = {
	morgen: himmel(
		[
			[0, '#a8c6e4'],
			[0.16, '#f3c9c3'],
			[0.3, '#fbe6d2'],
			[0.5, '#f2f6f3'],
			[1, '#dfeee8']
		],
		{
			...TAG,
			alpen: '#d6dbe6',
			schnee: '#fdf0ea',
			dunst: '#f7e6da',
			fern: '#e0ebe6',
			mitte: '#c8e0d2',
			feld: '#e0e6c6',
			nah: '#b5d6c1',
			licht: '#fff3e2',
			weg: '#f6efe6',
			baum: '#93bfb2',
			tanne: '#a3c9bd',
			stamm: '#a39484',
			kirche: '#b9d3cb',
			dach: '#dcbcae',
			fenster: '#fbe6d2',
			gestirn: '#ffe2b5'
		},
		false,
		true
	),
	vormittag: himmel(
		[
			[0, '#9fd0e6'],
			[0.3, '#cfe8ef'],
			[0.5, '#eef6f4'],
			[1, '#e3f0eb']
		],
		TAG,
		false,
		true
	),
	nachmittag: himmel(
		[
			[0, '#7fbbe0'],
			[0.25, '#c9e4f0'],
			[0.5, '#f1f7f4'],
			[1, '#deede6']
		],
		{
			...TAG,
			alpen: '#c3d6e0',
			schnee: '#fcfbf3',
			dunst: '#eef3e4',
			fern: '#d8e8e0',
			mitte: '#c2dcc8',
			feld: '#dde2b4',
			nah: '#adcfb3',
			licht: '#fcf8e0',
			baum: '#86b79f',
			tanne: '#96c2ad',
			dach: '#cfa892',
			gestirn: '#fff1c4'
		},
		false,
		true
	),
	abend: himmel(
		[
			[0, '#34557c'],
			[0.16, '#8a8fb3'],
			[0.3, '#e7b08c'],
			[0.42, '#f6dcc2'],
			[0.6, '#f5efe6'],
			[1, '#ecebe2']
		],
		{
			alpen: '#b8acc0',
			schnee: '#f8d9c4',
			dunst: '#f4dcc6',
			fern: '#d8c6c4',
			mitte: '#e3d9c8',
			feld: '#ead8b8',
			nah: '#d8cdb8',
			licht: '#ffdcb0',
			weg: '#f1dfcb',
			baum: '#a59d8c',
			tanne: '#b3a998',
			stamm: '#8f8072',
			kirche: '#6f7f96',
			dach: '#b98a7c',
			fenster: '#ffd59a',
			gestirn: '#ffd59a',
			wolke: '#f6dcc2'
		},
		false,
		false
	),
	nacht: himmel(
		[
			[0, '#0f1f3d'],
			[0.5, '#1c3557'],
			[1, '#25465a']
		],
		{
			alpen: '#284460',
			schnee: '#557590',
			dunst: '#2b4a62',
			fern: '#203d55',
			mitte: '#1a3448',
			feld: '#1f3b4e',
			nah: '#162e42',
			licht: '#47708c',
			weg: '#3a5873',
			baum: '#142a3c',
			tanne: '#183246',
			stamm: '#13283a',
			kirche: '#1d3a50',
			dach: '#22394f',
			fenster: '#ffd98a',
			gestirn: '#f4efd9',
			wolke: '#2a4664'
		},
		true,
		false
	)
};

const WOCHENTAG = new Intl.DateTimeFormat('de-AT', { weekday: 'long' });
const uhr = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;

/** „1¾ Std.“, „20 Min.“: unter einer Stunde in Minuten, sonst in Viertelstunden. */
function dauerText(minuten: number): string {
	if (minuten < 60) return `${minuten} Min.`;
	const viertel = Math.round(minuten / 15);
	const ganze = Math.floor(viertel / 4);
	const rest = ['', '¼', '½', '¾'][viertel % 4];
	return `${ganze}${rest} Std.`;
}

/** Ein Gottesdienst gilt ab Beginn eine Stunde lang als „läuft“. */
const DAUER_MIN = 60;
/** Bis so lange vorher steht „in … Gottesdienst“ im Kopf. */
const VORHER_MIN = 180;

/**
 * Zeile über dem Titel der Minis-Seiten: „Sonntag, 9:40 · Gottesdienst
 * läuft“ bzw. „Sonntag, 7:45 · in 1¾ Std. Gottesdienst“. Nur wenn gerade
 * einer läuft oder bald einer beginnt, sonst `null` (die Zeile fällt weg).
 * `start` ist lokale Zeit ohne Zone (z. B. `2026-11-22T09:30`).
 */
export function kontextZeile(
	jetzt: Date,
	gottesdienste: readonly { start: string }[]
): string | null {
	const t = jetzt.getTime();
	let laeuft = false;
	let bald: number | null = null;
	for (const g of gottesdienste) {
		const beginn = new Date(g.start).getTime();
		const minuten = Math.round((beginn - t) / 60_000);
		if (minuten <= 0 && minuten > -DAUER_MIN) laeuft = true;
		else if (minuten > 0 && minuten <= VORHER_MIN && (bald === null || minuten < bald))
			bald = minuten;
	}
	const wann = `${WOCHENTAG.format(jetzt)}, ${uhr(jetzt)}`;
	if (laeuft) return `${wann} · Gottesdienst läuft`;
	if (bald !== null) return `${wann} · in ${dauerText(bald)} Gottesdienst`;
	return null;
}
