import { TAGESZEITEN, tageszeitJetzt, type Tageszeit } from '#lib/tageszeit.ts';
import { dunkel, dunkelUm } from '#lib/darstellung/modus.svelte.ts';
import { festeZeit, uhrTageszeit } from '#lib/darstellung/uhr.svelte.ts';

/**
 * Dunkel (Runde 7.12.): Im dunklen Modus zeigen alle Landschaften und Szenen
 * ihre Nachtfassung, damit Bilder und Grund zusammenpassen und nicht grelle
 * Tagbilder auf dunklem Grund stehen. Umgekehrt ist im hellen Modus immer Tag
 * (24.12.): Eine Nacht in hellen Farben sah nur ausgebleicht aus.
 */
export const szenenZeit = (zeit: Tageszeit, istDunkel: boolean): Tageszeit =>
	istDunkel ? 'nacht' : zeit === 'nacht' ? 'vormittag' : zeit;

/**
 * Welche Szene gerade zu sehen ist. Fragt auch, ob es zu dieser Zeit dunkel
 * wird: Sonst blitzte um 21 Uhr der Tag auf, bis der Modus nachzieht.
 */
export const szeneJetzt = (zeit: Tageszeit = uhrTageszeit()): Tageszeit =>
	szenenZeit(zeit, dunkel() || dunkelUm(zeit));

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
		// Beim Drucken gilt das Licht aus `lib/drucken.svelte.ts`.
		if (el.dataset.druck !== undefined) return;
		const jetzt = festeZeit() ?? tageszeitJetzt(uhr());
		const zeit = szenenZeit(jetzt, el.dataset.modus === 'dunkel' || dunkelUm(jetzt));
		if (el.dataset.tageszeit !== zeit) el.dataset.tageszeit = zeit;
	};
	setzen();
	const takt = setInterval(setzen, 60_000);
	// Hell/Dunkel umgeschaltet: sofort die passende Szene.
	const beobachter =
		typeof MutationObserver === 'function' && typeof Node === 'function' && el instanceof Node
			? new MutationObserver(setzen)
			: undefined;
	beobachter?.observe(el, { attributes: true, attributeFilter: ['data-modus'] });
	return () => {
		clearInterval(takt);
		beobachter?.disconnect();
	};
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
