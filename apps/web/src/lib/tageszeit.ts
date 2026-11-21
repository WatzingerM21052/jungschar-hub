/**
 * Tageszeit und Himmel (P9f2c Teil B, Design „mehr Leben“): Die Minis-Seiten
 * stehen vor einer festen Landschaft (Hügel, Kirche, Weg, Bäume), nur der
 * Himmel und das Licht folgen der lokalen Uhrzeit. Alle Farben der Szene
 * stehen hier, damit `tageszeit.spec.ts` die Lesbarkeit prüfen kann: Inhalt
 * liegt auf Glas (`--glas`, Weiß mit `GLAS_DECKKRAFT`), und das bleibt auch
 * über dem dunkelsten Ton jeder Tageszeit AA-lesbar.
 */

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

/** Farben der Landschaft; die Formen bleiben immer gleich. */
export type LandFarben = {
	fern: string;
	mitte: string;
	nah: string;
	weg: string;
	baum: string;
	tanne: string;
	kirche: string;
	fenster: string;
	gestirn: string;
	wolke: string;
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

const TAG_LAND: LandFarben = {
	fern: '#d6ebe4',
	mitte: '#bfdcd3',
	nah: '#b4d6cc',
	weg: '#eef6f2',
	baum: '#86b9ad',
	tanne: '#97c4b9',
	kirche: '#a9cfc5',
	fenster: '#eaf4f0',
	gestirn: '#ffe7a6',
	wolke: '#ffffff'
};

export const HIMMEL: Record<Tageszeit, Himmel> = {
	morgen: {
		himmel: [
			[0, '#a8c6e4'],
			[0.16, '#f3c9c3'],
			[0.3, '#fbe6d2'],
			[0.5, '#f2f6f3'],
			[1, '#dfeee8']
		],
		land: {
			...TAG_LAND,
			fern: '#e5efe9',
			mitte: '#cde4dc',
			nah: '#c4ddd3',
			weg: '#f6efe6',
			baum: '#93bfb2',
			tanne: '#a3c9bd',
			kirche: '#b9d3cb',
			fenster: '#fbe6d2',
			gestirn: '#ffe2b5'
		},
		nacht: false,
		wolken: true,
		dunkelster: '#93bfb2'
	},
	vormittag: {
		himmel: [
			[0, '#9fd0e6'],
			[0.3, '#cfe8ef'],
			[0.5, '#eef6f4'],
			[1, '#e3f0eb']
		],
		land: TAG_LAND,
		nacht: false,
		wolken: true,
		dunkelster: '#86b9ad'
	},
	nachmittag: {
		himmel: [
			[0, '#7fbbe0'],
			[0.25, '#c9e4f0'],
			[0.5, '#f1f7f4'],
			[1, '#deede6']
		],
		land: {
			...TAG_LAND,
			fern: '#dcece5',
			mitte: '#c4ded5',
			nah: '#b8d8cd',
			baum: '#8fbfb2',
			tanne: '#9cc7ba',
			gestirn: '#fff1c4'
		},
		nacht: false,
		wolken: true,
		dunkelster: '#7fbbe0'
	},
	abend: {
		himmel: [
			[0, '#34557c'],
			[0.16, '#8a8fb3'],
			[0.3, '#e7b08c'],
			[0.42, '#f6dcc2'],
			[0.6, '#f5efe6'],
			[1, '#ecebe2']
		],
		land: {
			fern: '#d8c6c4',
			mitte: '#e3d9c8',
			nah: '#d8cdb8',
			weg: '#f1dfcb',
			baum: '#a59d8c',
			tanne: '#b3a998',
			kirche: '#6f7f96',
			fenster: '#ffd59a',
			gestirn: '#ffd59a',
			wolke: '#f6dcc2'
		},
		nacht: false,
		wolken: false,
		dunkelster: '#34557c'
	},
	nacht: {
		himmel: [
			[0, '#0f1f3d'],
			[0.5, '#1c3557'],
			[1, '#25465a']
		],
		land: {
			fern: '#203d55',
			mitte: '#1a3448',
			nah: '#162e42',
			weg: '#3a5873',
			baum: '#142a3c',
			tanne: '#183246',
			kirche: '#1d3a50',
			fenster: '#ffd98a',
			gestirn: '#f4efd9',
			wolke: '#2a4664'
		},
		nacht: true,
		wolken: false,
		dunkelster: '#0f1f3d'
	}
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
