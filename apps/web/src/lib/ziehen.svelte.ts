/**
 * Ziehen am Griff (E2c, seit Block F gemeinsam für Rezept- und Brief-Editor).
 *
 * Maus, Finger und Stift: Die gezogene Zeile tauscht mit der Nachbarin, sobald
 * der Zeiger über deren Mitte kommt. Getauscht werden die Werte im Array, die
 * Zeilen selbst wandern über ihren Schlüssel (`animate:flip`), darum bleiben
 * Fokus und Auswahl heil. Tastatur: Pfeil hoch/runter am Griff verschiebt, der
 * Fokus wandert mit, eine Live-Ansage nennt die neue Stelle.
 *
 * Die Liste muss ein `<ol>` (oder ein anderes Element) sein, dessen direkte
 * Kinder die Zeilen in Reihenfolge sind; der Griff sitzt irgendwo in der Zeile.
 */
import { tick } from 'svelte';

export type Zieher = {
	/** Index der gerade gezogenen Zeile, sonst `null`. */
	readonly gezogen: number | null;
	/** Senkrechter Versatz der gezogenen Zeile zum Zeiger (px). */
	readonly zugY: number;
	/** Text für eine `aria-live`-Region. */
	readonly ansage: string;
	/** FLIP-Dauer für Zeile `i` (die gezogene gleitet nicht, sie klebt am Zeiger). */
	dauer(i: number): number;
	runter(e: PointerEvent, i: number): void;
	taste(e: KeyboardEvent, i: number): void;
	/** Programmatisch verschieben (z. B. aus einem Menü), gibt den neuen Index. */
	schieben(i: number, d: number): number;
};

const still = () =>
	typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** FLIP-Dauer für Listen, die gezogen werden (0 bei „weniger Bewegung“). */
export const ZIEH_DAUER = still() ? 0 : 200;

export function zieher(o: {
	/** Das (reaktive) Array, dessen Einträge getauscht werden. */
	liste: () => unknown[];
	/** Wie ein Eintrag in der Ansage heißt, z. B. „Zutat“. */
	name: string;
	/** Griff der Zeile `i` finden, damit der Fokus nach dem Verschieben mitwandert. */
	griff: (i: number) => HTMLElement | null | undefined;
	/** Nach jeder Änderung der Reihenfolge (z. B. zum Speichern). */
	geaendert?: () => void;
}): Zieher {
	let gezogen = $state<number | null>(null);
	let zugY = $state(0);
	let ansage = $state('');

	function schieben(i: number, d: number): number {
		const liste = o.liste();
		const j = i + d;
		if (j < 0 || j >= liste.length) return i;
		[liste[i], liste[j]] = [liste[j], liste[i]];
		ansage = `${o.name} jetzt an Stelle ${j + 1} von ${liste.length}.`;
		o.geaendert?.();
		return j;
	}

	async function fokus(i: number) {
		await tick();
		o.griff(i)?.focus();
	}

	function runter(e: PointerEvent, start: number) {
		if (e.button !== 0) return;
		const griff = e.currentTarget as HTMLElement;
		const listeEl = griff.closest('ol, ul, [data-zieh-liste]');
		if (!listeEl) return;
		e.preventDefault();
		let i = start;
		gezogen = i;
		// Lage ohne laufende Animationen (offsetTop), sonst zappeln die Zeilen.
		const zeile = (n: number) => listeEl.children[n] as HTMLElement | undefined;
		const oben = () => listeEl.getBoundingClientRect().top;
		const mitte = (n: number) => {
			const z = zeile(n);
			return z ? oben() + z.offsetTop + z.offsetHeight / 2 : NaN;
		};
		const griffAbstand = e.clientY - (oben() + (zeile(i)?.offsetTop ?? 0));
		const bewegen = (ev: PointerEvent) => {
			while (i > 0 && ev.clientY < mitte(i - 1)) i = schieben(i, -1);
			while (i < o.liste().length - 1 && ev.clientY > mitte(i + 1)) i = schieben(i, 1);
			gezogen = i;
			zugY = ev.clientY - griffAbstand - (oben() + (zeile(i)?.offsetTop ?? 0));
		};
		const ende = () => {
			gezogen = null;
			zugY = 0;
			window.removeEventListener('pointermove', bewegen);
			window.removeEventListener('pointerup', ende);
			window.removeEventListener('pointercancel', ende);
			void fokus(i);
		};
		// Am Fenster horchen: Die Zeile wandert im DOM, ein Pointer-Capture am
		// Griff ginge dabei verloren.
		window.addEventListener('pointermove', bewegen);
		window.addEventListener('pointerup', ende);
		window.addEventListener('pointercancel', ende);
	}

	function taste(e: KeyboardEvent, i: number) {
		const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
		if (!d) return;
		e.preventDefault();
		void fokus(schieben(i, d));
	}

	return {
		get gezogen() {
			return gezogen;
		},
		get zugY() {
			return zugY;
		},
		get ansage() {
			return ansage;
		},
		dauer: (i) => (gezogen === i ? 0 : ZIEH_DAUER),
		runter,
		taste,
		schieben
	};
}
