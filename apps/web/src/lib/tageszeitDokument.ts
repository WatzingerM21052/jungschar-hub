import { TAGESZEITEN, tageszeitJetzt, type Tageszeit } from '#lib/tageszeit.ts';

/**
 * Paket 2 „Tageszeit überall“ (Designplan 29.11.): Die Tageszeit steht als
 * `data-tageszeit` am <html>. Die Theme-Ebene in `tokens.css` leitet daraus
 * Seitenhimmel und Szenenton ab; spätere Themes (Hell, Dunkel, System)
 * ersetzen nur diese Farbtabelle. Die Uhr schaut jede Minute nach.
 */
export function tageszeitAmDokument(
	el: HTMLElement = document.documentElement,
	uhr: () => Date = () => new Date()
): () => void {
	const setzen = () => {
		const zeit = tageszeitJetzt(uhr());
		if (el.dataset.tageszeit !== zeit) el.dataset.tageszeit = zeit;
	};
	setzen();
	const takt = setInterval(setzen, 60_000);
	return () => clearInterval(takt);
}

/**
 * Szenen (Dorf, Lagerplatz, Jahreswechsel) folgen derselben Uhr: Sie lesen
 * `data-tageszeit` am <html> und hören auf Änderungen. Gibt das Aufräumen zurück.
 */
export function tageszeitBeobachten(
	melden: (zeit: Tageszeit) => void,
	el: HTMLElement = document.documentElement
): () => void {
	const lesen = () => {
		const z = el.dataset.tageszeit;
		if (z && (TAGESZEITEN as readonly string[]).includes(z)) melden(z as Tageszeit);
	};
	lesen();
	const beobachter = new MutationObserver(lesen);
	beobachter.observe(el, { attributes: true, attributeFilter: ['data-tageszeit'] });
	return () => beobachter.disconnect();
}
