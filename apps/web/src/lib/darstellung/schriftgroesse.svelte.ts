/*
 * Schriftgröße (User 24.12.): normal, groß oder sehr groß für die ganze App.
 * `data-schrift` am <html> setzt `--schrift` (tokens.css); das PostCSS-Plugin
 * `schriftGroesse` rechnet jede Schriftgröße damit. Gespeichert nur auf diesem
 * Gerät, `static/theme-start.js` setzt das Attribut schon vor dem ersten Bild.
 */
export const SCHRIFT_SCHLUESSEL = 'jh.schrift';
export const SCHRIFTGROESSEN = ['normal', 'gross', 'sehr-gross'] as const;
export type Schriftgroesse = (typeof SCHRIFTGROESSEN)[number];
export const SCHRIFT_NAME: Record<Schriftgroesse, string> = {
	normal: 'Normal',
	gross: 'Groß',
	'sehr-gross': 'Sehr groß'
};

function laden(): Schriftgroesse {
	try {
		const roh = localStorage.getItem(SCHRIFT_SCHLUESSEL);
		return SCHRIFTGROESSEN.find((g) => g === roh) ?? 'normal';
	} catch {
		return 'normal';
	}
}

let wahl = $state(laden());

export const schriftgroesse = (): Schriftgroesse => wahl;

export function schriftgroesseSetzen(g: Schriftgroesse): void {
	wahl = g;
	try {
		if (g === 'normal') localStorage.removeItem(SCHRIFT_SCHLUESSEL);
		else localStorage.setItem(SCHRIFT_SCHLUESSEL, g);
	} catch {
		/* nur für die Sitzung */
	}
}

export function schriftgroesseAnwenden(
	g: Schriftgroesse,
	el: HTMLElement = document.documentElement
): void {
	if (g === 'normal') delete el.dataset.schrift;
	else el.dataset.schrift = g;
}
