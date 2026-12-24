import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
import { zeitAm, type Zeit } from '#lib/minis/kirchenjahr.ts';

/**
 * Themes (Themes-Editor, Entwurf 6.12.): zwölf Farbkleider für die ganze App.
 * Die Werte stehen in `design/tokens.css` (Wald) und `design/themes.css`.
 * Die Wahl gilt für dieses Gerät (`localStorage`), ohne Speicher nur für die
 * Sitzung. Sie steht als `data-theme` am <html>; damit beim Laden nichts
 * aufblitzt, setzt `static/theme-start.js` sie schon vor dem ersten Bild.
 *
 * Das Theme „Kirchenjahr“ braucht die Zeit des Kirchenjahrs: Sie steht als
 * `data-kirchenzeit` am <html> und wird für den nächsten Start mitgespeichert.
 */
export type ThemeGruppe = 'favorit' | 'ruhig' | 'neu';

type Eintrag = {
	id: string;
	name: string;
	kurz: string;
	text: string;
	gruppe: ThemeGruppe;
	/** Farbe der Navigation, auch für `theme-color` (Browserleiste am Handy). */
	leiste: string;
	/** Wie `leiste`, im Dunkeln (Hell/Dunkel 7.12.): helle Leisten werden dunkel (`design/dunkel.css`). */
	leisteDunkel: string;
	/** Vier Farben für das Muster in der Liste: Navigation, Akzent, Zweitfarbe, Grund. */
	muster: readonly [string, string, string, string];
};

export const THEMES = [
	{
		id: 'wald',
		leiste: '#0b4a50',
		leisteDunkel: '#0b4a50',
		name: 'Wald',
		kurz: 'Petrol, weich und ruhig',
		text: 'Das bekannte Farbkleid: Jungschar-Petrol, Pfarr-Ocker, weiche Ecken und die Serifen-Überschrift.',
		gruppe: 'favorit',
		muster: ['#0b4a50', '#007883', '#f1e7d2', '#fdc638']
	},
	{
		id: 'klar',
		leiste: '#ffffff',
		leisteDunkel: '#173134',
		name: 'Klar',
		kurz: 'Sachlich, hell, viel Übersicht',
		text: 'Helle Navigation, schmale Schrift, kleinere Ecken. Wirkt wie ein gutes Werkzeug, ideal am PC.',
		gruppe: 'favorit',
		muster: ['#ffffff', '#007883', '#d3ecee', '#15282a']
	},
	{
		id: 'bento',
		leiste: '#15282a',
		leisteDunkel: '#15282a',
		name: 'Wald-Bento',
		kurz: 'Dunkel, kräftig, große Titel',
		text: 'Schwarzgrüne Navigation mit gelber Markierung, Titel in Großbuchstaben und randlose Kacheln mit Blatt-Ecke.',
		gruppe: 'favorit',
		muster: ['#15282a', '#007883', '#fdc638', '#eef3f1']
	},
	{
		id: 'kirchenjahr',
		leiste: '#fbfcfc',
		leisteDunkel: '#1e3221',
		name: 'Kirchenjahr',
		kurz: 'Farbe der liturgischen Zeit',
		text: 'Ruhig wie ein Messbuch, mit feinen Linien. Die Akzentfarbe wechselt mit dem Kirchenjahr: violett, grün, gold oder rot.',
		gruppe: 'favorit',
		muster: ['#5b3a8a', '#2f6b3a', '#d4a72c', '#a32a26']
	},
	{
		id: 'abenteuer',
		leiste: '#2b3a2f',
		leisteDunkel: '#2b3a2f',
		name: 'Wald-Abenteuer',
		kurz: 'Schatzkarte und Handschrift',
		text: 'Kartenpapier mit feinem Raster, Waldgrün und Rost, Überschriften in Handschrift. Gefällt den Kindern.',
		gruppe: 'favorit',
		muster: ['#2b3a2f', '#2e5e4e', '#b4521d', '#f2ead6']
	},
	{
		id: 'zelt',
		leiste: '#23361f',
		leisteDunkel: '#23361f',
		name: 'Zeltlager',
		kurz: 'Waldgrün, Lagerfeuer, Zeltnaht',
		text: 'Tiefes Waldgrün auf Zeltplanen-Muster, ein Funke Lagerfeuer-Orange und Karten mit gestrichelter Zeltnaht.',
		gruppe: 'neu',
		muster: ['#23361f', '#2f5d2a', '#c0501a', '#f2c14e']
	},
	{
		id: 'alm',
		leiste: '#12304f',
		leisteDunkel: '#12304f',
		name: 'Alm',
		kurz: 'Enzianblau und Bergkamm',
		text: 'Enzianblau, Almgrün und ein Bergkamm hinter dem Seitenkopf.',
		gruppe: 'neu',
		muster: ['#12304f', '#1d4e89', '#3d7a3a', '#f5c542']
	},
	{
		id: 'hofkirchen',
		leiste: '#1f4a2a',
		leisteDunkel: '#1f4a2a',
		name: 'Hofkirchen',
		kurz: 'Wappen-Rot und -Grün',
		text: 'Die Farben aus dem Gemeindewappen: Navigation in Grün, Akzent in Rot, oben der Wappen-Streifen, Karten mit Urkunden-Rahmen.',
		gruppe: 'neu',
		muster: ['#1f4a2a', '#a32a26', '#ffffff', '#3b7a3f']
	},
	{
		id: 'wiese',
		leiste: '#3a1f5c',
		leisteDunkel: '#3a1f5c',
		name: 'Sonnenwiese',
		kurz: 'Sticker, Sonne, bunt',
		text: 'Alles wie Sticker im Heft: dicke Kontur, harter Schatten, die Sonne in der Ecke. Für alle, die es lustig mögen.',
		gruppe: 'neu',
		muster: ['#3a1f5c', '#c0265f', '#ffd23f', '#2bb673']
	},
	{
		id: 'schlicht',
		leiste: '#ffffff',
		leisteDunkel: '#171c25',
		name: 'Schlicht',
		kurz: 'Grau und Tintenblau, ohne Bilder',
		text: 'Zurückhaltend und elegant: ruhige Grautöne, nur Tintenblau als Akzent und hinten eine zarte Hügellinie statt der Landschaft.',
		gruppe: 'ruhig',
		muster: ['#ffffff', '#23457a', '#e3e9f3', '#7b8592']
	},
	{
		id: 'kontrast',
		leiste: '#000000',
		leisteDunkel: '#000000',
		name: 'Kontrast',
		kurz: 'Besonders gut lesbar',
		text: 'Schwarz auf Weiß, deutliche Ränder und etwas größere Schrift. Hilft bei Sehschwäche und am Handy in der prallen Sonne.',
		gruppe: 'ruhig',
		muster: ['#000000', '#003c96', '#ffd400', '#ffffff']
	},
	{
		id: 'sternenlager',
		leiste: '#1a2150',
		leisteDunkel: '#0f1538',
		name: 'Sternenlager',
		kurz: 'Nachtblau und Laternengelb',
		text: 'Wie ein Abend am Lagerplatz: tiefes Nachtblau, warmes Laternenlicht und kleine Sterne in der Navigation.',
		gruppe: 'neu',
		muster: ['#1a2150', '#3a45a0', '#ffc65c', '#f3f4fb']
	}
] as const satisfies readonly Eintrag[];

export type ThemeId = (typeof THEMES)[number]['id'];
export const THEME_IDS: readonly ThemeId[] = THEMES.map((t) => t.id);
export const STANDARD_THEME: ThemeId = 'wald';

export const THEME_SCHLUESSEL = 'jh.theme';
export const KIRCHENZEIT_SCHLUESSEL = 'jh.kirchenzeit';

const istTheme = (wert: unknown): wert is ThemeId =>
	typeof wert === 'string' && (THEME_IDS as readonly string[]).includes(wert);

function laden(): ThemeId {
	try {
		const roh = localStorage.getItem(THEME_SCHLUESSEL);
		if (istTheme(roh)) return roh;
	} catch {
		/* kein Speicher: Standard */
	}
	return STANDARD_THEME;
}

/* Einmal beim Laden des Moduls gelesen: nie während der Darstellung schreiben. */
let gewaehlt = $state<ThemeId>(laden());

/** Das gewählte Theme. */
export function theme(): ThemeId {
	return gewaehlt;
}

export function themeEintrag(id: ThemeId = theme()) {
	return THEMES.find((t) => t.id === id)!;
}

export function themeSetzen(id: ThemeId): void {
	if (!istTheme(id)) return;
	gewaehlt = id;
	try {
		if (id === STANDARD_THEME) localStorage.removeItem(THEME_SCHLUESSEL);
		else localStorage.setItem(THEME_SCHLUESSEL, id);
	} catch {
		/* nur für die Sitzung */
	}
}

/** Für Tests: zurück zum Standard, Speicher leer. */
export function themeZuruecksetzen(): void {
	gewaehlt = STANDARD_THEME;
	try {
		localStorage.removeItem(THEME_SCHLUESSEL);
	} catch {
		/* egal */
	}
}

/** Zeit des Kirchenjahrs am Tag `jetzt` (lokales Datum). */
export function kirchenzeitAm(jetzt: Date): Zeit {
	const zwei = (n: number) => String(n).padStart(2, '0');
	return zeitAm(`${jetzt.getFullYear()}-${zwei(jetzt.getMonth() + 1)}-${zwei(jetzt.getDate())}`);
}

/**
 * Schreibt Theme und Kirchenzeit an das <html> und hält sie aktuell: das
 * Theme bei jeder Wahl (über den Effekt im Layout), die Kirchenzeit stündlich.
 * Gibt das Aufräumen zurück.
 */
export function themeAmDokument(
	el: HTMLElement = document.documentElement,
	uhr: () => Date = demoJetzt
): () => void {
	const zeit = () => {
		const z = kirchenzeitAm(uhr());
		if (el.dataset.kirchenzeit !== z) el.dataset.kirchenzeit = z;
		try {
			localStorage.setItem(KIRCHENZEIT_SCHLUESSEL, z);
		} catch {
			/* egal */
		}
	};
	zeit();
	const takt = setInterval(zeit, 3_600_000);
	return () => clearInterval(takt);
}

/** Setzt `data-theme` am <html>; im Layout in einem Effekt, damit es der Wahl folgt. */
export function themeAnwenden(id: ThemeId, el: HTMLElement = document.documentElement): void {
	if (el.dataset.theme !== id) el.dataset.theme = id;
}
