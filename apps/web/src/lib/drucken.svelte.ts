import { flushSync } from 'svelte';

/**
 * Wird gerade gedruckt? Dann entstehen die Druckblätter (`DruckBlatt.svelte`),
 * und Stammblätter zeigen ihre Abschnitte offen wie am PC. Die Notfallkarte
 * gehört nicht dazu: Sie kommt nur aufs Papier, wenn sie vorher bewusst
 * geöffnet wurde.
 *
 * Am Bildschirm ändert sich dabei nichts. Dass Papier immer hell ist, regelt
 * das CSS allein (`nurBildschirm.ts` neben der Vite-Konfiguration).
 */
export const druck = $state({ an: false });

export function druckBeobachten(): () => void {
	const vor = () => flushSync(() => (druck.an = true));
	const nach = () => (druck.an = false);
	window.addEventListener('beforeprint', vor);
	window.addEventListener('afterprint', nach);
	return () => {
		nach();
		window.removeEventListener('beforeprint', vor);
		window.removeEventListener('afterprint', nach);
	};
}
