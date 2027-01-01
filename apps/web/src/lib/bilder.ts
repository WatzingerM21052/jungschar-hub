import { asset } from '$app/paths';
import { aktionsMotive, type AktionsMotiv } from './aktionsMotive';
import type { BildArt } from './demo/rezepte';
import { bildAdresse, istEigenesBild, type EigenesBild } from './eigenesBild';
import { fundBilder, type FundBild } from './fundBilder';
import { motivAus } from './gruppe/symbol';
import { API } from './testraum/verbindung';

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
/** Titelbilder für Aktionen und Alben, wählbar im Formular. */
export { aktionsMotive, type AktionsMotiv };
const alben = ['erntedank', 'start', 'lager-2026'] as const;
const abzeichen = [
	'lager-1',
	'sternsingen',
	'rallye',
	'herbstwerkstatt',
	'martinsfest',
	'tierpark',
	'lagerfeuer',
	'gipfel',
	'fisch',
	'ball',
	'gitarre',
	'kochtopf',
	'buch',
	'herz',
	'kerze',
	'schneeflocke'
] as const;

/** Gegenstände im Fundbüro, für die es eine Illustration gibt. */
export { fundBilder, type FundBild };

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

/** Adresse für `src`, egal ob Vorlage oder eigenes Bild (Entscheidung 0028). */
export const bildSrc = (bild: string, groesse: 'klein' | 'gross' = 'klein'): string =>
	istEigenesBild(bild)
		? `${API}/api${bildAdresse(bild, groesse)}`
		: asset(bild as Parameters<typeof asset>[0]);

/** Lädt ein eigenes Bild nicht (offline, gelöscht), steht dort eine Vorlage statt einer Lücke. */
export function bildErsetzen(e: Event) {
	const img = e.target;
	if (!(img instanceof HTMLImageElement) || !img.src.includes('/api/bilder/')) return;
	if (img.src.endsWith(RUND)) {
		img.src = abzeichenSrc('');
		return;
	}
	img.src = bildSrc(img.classList.contains('eigenes-foto') ? fundBild(undefined) : aktionsBild());
	img.classList.remove('eigenes-foto');
}

/** Titelbild einer Aktion (3:2), ohne Motiv die Wanderung. */
export function aktionsBild(motiv?: AktionsMotiv | EigenesBild) {
	if (istEigenesBild(motiv)) return motiv;
	const { datei } = aktionsMotive.find((m) => m.id === motiv) ?? aktionsMotive[0];
	return `bilder/${datei}.svg` as const;
}

export const aktionsVorlagen = (): BildVorlage<AktionsMotiv>[] =>
	aktionsMotive.map((m) => ({ id: m.id, name: m.name, bild: bildSrc(aktionsBild(m.id)) }));

/** Bilder fürs Fundbüro. „Anderes“ ist der Turnbeutel und wird nicht gespeichert. */
const FUND_NAME: Record<FundBild, string> = {
	flasche: 'Flasche',
	kappe: 'Kappe',
	schuh: 'Schuh',
	jacke: 'Jacke',
	federpennal: 'Pennal'
};
export const fundVorlagen = (): BildVorlage<FundBild | 'sonst'>[] =>
	[...fundBilder, 'sonst' as const].map((id) => ({
		id,
		name: id === 'sonst' ? 'Anderes' : FUND_NAME[id],
		bild: bildSrc(fundBild(id))
	}));

/** Cover eines Albums: das gewählte Bild, sonst das zur Kennung (Testversion), sonst der Badetag. */
export function albumBild({ id, bild }: { id: string; bild?: AktionsMotiv | EigenesBild }) {
	if (bild) return aktionsBild(bild);
	return `bilder/alben/${kennt(alben, id) ? id : 'album'}.svg` as const;
}

/** Motive für eigene Abzeichen (Katalog der Leitung) mit Namen fürs Auswahlfeld. */
export const abzeichenMotive: readonly { id: (typeof abzeichen)[number]; name: string }[] = [
	{ id: 'lager-1', name: 'Zelt' },
	{ id: 'sternsingen', name: 'Stern' },
	{ id: 'rallye', name: 'Kompass' },
	{ id: 'herbstwerkstatt', name: 'Blatt' },
	{ id: 'martinsfest', name: 'Laterne' },
	{ id: 'tierpark', name: 'Fuchs' },
	{ id: 'lagerfeuer', name: 'Lagerfeuer' },
	{ id: 'gipfel', name: 'Gipfel' },
	{ id: 'fisch', name: 'Fisch' },
	{ id: 'ball', name: 'Ball' },
	{ id: 'gitarre', name: 'Gitarre' },
	{ id: 'kochtopf', name: 'Kochtopf' },
	{ id: 'buch', name: 'Buch' },
	{ id: 'herz', name: 'Herz' },
	{ id: 'kerze', name: 'Kerze' },
	{ id: 'schneeflocke', name: 'Schneeflocke' }
];

/** Kennzeichen an der Adresse: Ein eigenes Bild wird damit rund wie ein Aufnäher (`+layout.svelte`). */
const RUND = '#rund';
/** Adresse eines Aufnähers für `src`, auch für ein eigenes Bild. */
export const abzeichenSrc = (motiv: string): string =>
	istEigenesBild(motiv) ? bildSrc(motiv) + RUND : bildSrc(abzeichenBild(motiv));
export const abzeichenVorlagen = (): BildVorlage[] =>
	abzeichenMotive.map((m) => ({ ...m, bild: abzeichenSrc(m.id) }));

/** Bild einer Gruppe, `undefined` bei Emoji oder Buchstabe. */
export function gruppenBild(symbol: string): string | undefined {
	const motiv = istEigenesBild(symbol) ? symbol : motivAus(symbol);
	return motiv && abzeichenSrc(motiv);
}

/** Aufnäher eines Abzeichens, sonst der leere Platz. */
export function abzeichenBild(id: string) {
	return `bilder/abzeichen/${kennt(abzeichen, id) ? id : 'frei'}.svg` as const;
}

/** Illustration eines Fundstücks, sonst die Fundkiste. */
export function fundBild(bild: string | undefined) {
	if (istEigenesBild(bild)) return bild;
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
