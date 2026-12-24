/*
 * Schriften der Themes (Themes-Editor 6.12.): von der App selbst ausgeliefert,
 * kein Google-Server (Datenschutz). Nur lateinische Zeichen (deckt Deutsch
 * mit ä, ö, ü, ß ab), damit das Offline-Paket klein bleibt. Die Dateien lädt
 * der Browser erst, wenn ein Theme die Schrift wirklich braucht.
 *
 * Anzeige-Schriften nur in einem Schnitt: Komponenten setzen Überschriften
 * auf 400, der Browser nimmt dann den nächsten vorhandenen Schnitt.
 * Die Wald-Schriften (DM Sans, DM Serif Display) lädt das Layout.
 */

// Klar, Wald-Bento, Kontrast
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
// Kirchenjahr; Plex auch für Schlicht
import '@fontsource/cormorant-garamond/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
// Wald-Abenteuer
import '@fontsource/patrick-hand/latin-400.css';
// Zeltlager
import '@fontsource/zilla-slab/latin-700.css';
import '@fontsource/nunito-sans/latin-400.css';
import '@fontsource/nunito-sans/latin-700.css';
// Alm; Fraunces auch für Sternenlager
import '@fontsource/fraunces/latin-600.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-700.css';
// Hofkirchen
import '@fontsource/alegreya/latin-700.css';
import '@fontsource/mulish/latin-400.css';
import '@fontsource/mulish/latin-700.css';
// Sonnenwiese
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';

/** Schriftfamilien, die diese Datei lädt (für den Test gegen `themes.css`). */
export const THEME_SCHRIFTEN = [
	'Barlow',
	'Barlow Semi Condensed',
	'Cormorant Garamond',
	'IBM Plex Sans',
	'Patrick Hand',
	'Zilla Slab',
	'Nunito Sans',
	'Fraunces',
	'Source Sans 3',
	'Alegreya',
	'Mulish',
	'Baloo 2',
	'Nunito'
] as const;
