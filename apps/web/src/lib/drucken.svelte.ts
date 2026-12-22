import { flushSync } from 'svelte';

/*
 * Papier ist immer hell (Design-Audit, H-DRU-02): Vor dem Drucken wechselt die
 * App auf Hell und Vormittag, danach zurück. Sonst käme aus dem Dunkelmodus
 * oder abends helle Schrift auf weißes Papier, weil Browser Flächen meist
 * nicht mitdrucken. Solange `data-druck` steht, lässt `tageszeitAmDokument`
 * die Tageszeit in Ruhe. Was auf Papier fehlt, regelt `AppRahmen.svelte`.
 */
/**
 * Wird gerade gedruckt? Stammblätter zeigen ihre Abschnitte dann offen wie am
 * PC. Die Notfallkarte gehört nicht dazu: Sie kommt nur aufs Papier, wenn sie
 * vorher bewusst geöffnet wurde.
 */
export const druck = $state({ an: false });

export function druckHell(el: HTMLElement = document.documentElement): () => void {
	let vorher: { modus?: string; zeit?: string } | null = null;
	const vor = () => {
		if (vorher) return;
		vorher = { modus: el.dataset.modus, zeit: el.dataset.tageszeit };
		el.dataset.druck = '';
		delete el.dataset.modus;
		el.dataset.tageszeit = 'vormittag';
		flushSync(() => (druck.an = true));
	};
	const nach = () => {
		if (!vorher) return;
		if (vorher.modus) el.dataset.modus = vorher.modus;
		if (vorher.zeit) el.dataset.tageszeit = vorher.zeit;
		vorher = null;
		delete el.dataset.druck;
		druck.an = false;
	};
	window.addEventListener('beforeprint', vor);
	window.addEventListener('afterprint', nach);
	return () => {
		nach();
		window.removeEventListener('beforeprint', vor);
		window.removeEventListener('afterprint', nach);
	};
}
