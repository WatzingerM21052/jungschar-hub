import { asset } from '$app/paths';
import type { BildArt } from './demo/rezepte';

/** Ein fertiges Bild zum Auswählen (`BildAuswahl.svelte`); `bild` ist die Adresse für `src`. */
export type BildVorlage<T extends string = string> = { id: T; name: string; bild: string };

/**
 * Bildwelt (Phase 4): welche Illustration zu welchem Inhalt gehört. Die
 * Dateien liegen unter `static/bilder/` und entstehen mit
 * `tools/bildwelt/bilder.mjs` (eigene Grafik nach
 * `docs/design/art-direction.md`). Die Funktionen liefern den Pfad
 * für `asset()`; unbekannte Inhalte bekommen das Ersatzbild ihrer Familie.
 *
 * Später können echte, freigegebene Fotos dieselben Flächen füllen (Brief §4):
 * Dann kommt der Pfad aus den Daten, und diese Zuordnung ist nur noch Ersatz.
 */
/** Titelbilder für Aktionen, wählbar im Formular. */
export const aktionsMotive = [
	{ id: 'wandern', name: 'Wandern', datei: 'aktionen/aktion' },
	{ id: 'tierpark', name: 'Tierpark', datei: 'aktionen/herbstausflug' },
	{ id: 'baden', name: 'Badetag', datei: 'alben/album' },
	{ id: 'zeltlager', name: 'Zeltlager', datei: 'aktionen/lager-2027' },
	{ id: 'lagerfeuer', name: 'Lagerfeuer', datei: 'alben/lager-2026' },
	{ id: 'fest', name: 'Fest', datei: 'alben/start' },
	{ id: 'erntedank', name: 'Erntedank', datei: 'alben/erntedank' },
	{ id: 'sternsingen', name: 'Sternsingen', datei: 'aktionen/sternsingen-2027' }
] as const;
export type AktionsMotiv = (typeof aktionsMotive)[number]['id'];
const alben = ['erntedank', 'start', 'lager-2026'] as const;
const abzeichen = [
	'lager-1',
	'sternsingen',
	'rallye',
	'herbstwerkstatt',
	'martinsfest',
	'tierpark'
] as const;

/** Gegenstände im Fundbüro, für die es eine Illustration gibt. */
export const fundBilder = ['flasche', 'kappe', 'schuh', 'jacke', 'federpennal'] as const;
export type FundBild = (typeof fundBilder)[number];

/**
 * Motive für Leerzustände: Lagerfeuer (nichts zu tun), Lichtung (noch nichts
 * da), Wegweiser (hier geht es nicht weiter). Seit D2 die Vignette gleichen Namens.
 * D3 (Minis, Designbild §9.2 „Bilder zeigen die Lage selbst“): leerer Kalender
 * (nichts geplant) und Kalender mit Haken (alles erledigt).
 */
export type LeerBild = Extract<
	Vignette,
	'lagerfeuer' | 'lichtung' | 'wegweiser' | 'kalender-leer' | 'kalender-erledigt'
>;

const kennt = <T extends string>(liste: readonly T[], id: string): id is T =>
	(liste as readonly string[]).includes(id);

/** Titelbild einer Aktion (3:2), ohne Motiv die Wanderung. */
export function aktionsBild(motiv?: AktionsMotiv) {
	const { datei } = aktionsMotive.find((m) => m.id === motiv) ?? aktionsMotive[0];
	return `bilder/${datei}.svg` as const;
}

export const aktionsVorlagen = (): BildVorlage<AktionsMotiv>[] =>
	aktionsMotive.map((m) => ({ id: m.id, name: m.name, bild: asset(aktionsBild(m.id)) }));

/** Cover eines Albums (16:10), sonst eine Lichtung. */
export function albumBild(id: string) {
	return `bilder/alben/${kennt(alben, id) ? id : 'album'}.svg` as const;
}

/** Motive für eigene Abzeichen (Katalog der Leitung) mit Namen fürs Auswahlfeld. */
export const abzeichenMotive: readonly { id: (typeof abzeichen)[number]; name: string }[] = [
	{ id: 'lager-1', name: 'Zelt' },
	{ id: 'sternsingen', name: 'Stern' },
	{ id: 'rallye', name: 'Kompass' },
	{ id: 'herbstwerkstatt', name: 'Blatt' },
	{ id: 'martinsfest', name: 'Laterne' },
	{ id: 'tierpark', name: 'Fuchs' }
];

/** Aufnäher eines Abzeichens, sonst der leere Platz. */
export function abzeichenBild(id: string) {
	return `bilder/abzeichen/${kennt(abzeichen, id) ? id : 'frei'}.svg` as const;
}

/** Illustration eines Fundstücks, sonst die Fundkiste. */
export function fundBild(bild: string | undefined) {
	return `bilder/fundstuecke/${bild && kennt(fundBilder, bild) ? bild : 'sonst'}.svg` as const;
}

export function leerBild(bild: LeerBild) {
	return vignetteBild(bild);
}

/**
 * Vignetten (D2, Designbild §4): ein Motiv auf einer Bodeninsel, 160 × 160,
 * freigestellt. Die Seite setzt die Kachel dahinter und bindet sie mit
 * `alt=""` ein (Dekoration).
 */
export const vignetten = [
	'zelt',
	'wegweiser',
	'lagerfeuer',
	'leuchter',
	'weihrauchfass',
	'altarglocke',
	'vortragekreuz',
	'gewand',
	'kalenderblatt',
	'kalender-dran',
	'kalender-erledigt',
	'kalender-leer',
	'kirche',
	'lichtung'
] as const;
export type Vignette = (typeof vignetten)[number];

export function vignetteBild(name: Vignette) {
	return `bilder/vignetten/${name}.svg` as const;
}

/** Szenen (D2): breit 1312 × 300, schmal 390 × 96 fürs Handy, beide mit `slice`. */
/** Titelbilder der Übersicht „Entdecken“ (Design-Audit F6: beide Übersichten mit Bildkarten). */
export const bereichBilder = {
	galerie: 'bilder/briefe/foto.svg',
	ideen: 'bilder/bereiche/ideen.svg',
	fundbuero: 'bilder/bereiche/fundbuero.svg',
	archiv: 'bilder/briefe/jahr.svg'
} as const;
export type Szene = 'kirchweg' | 'kirchweg-schmal';

export function szeneBild(name: Szene) {
	return `bilder/szenen/${name}.svg` as const;
}

/**
 * Rezepte (E2c, 16:10): ein Gericht auf dem Lagertisch je Art, erzeugt mit
 * `tools/bildwelt/bilder.mjs`. Bis eigene Fotos mit dem Server kommen.
 */
export function rezeptBildPfad(art: BildArt) {
	return `bilder/rezepte/${art}.svg` as const;
}
