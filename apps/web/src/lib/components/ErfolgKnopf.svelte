<script lang="ts">
	import { onDestroy, tick, type Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import Knopf from '#lib/components/Knopf.svelte';
	import { icons } from '#lib/icons.ts';

	/*
	 * „Kein Knopfdruck ohne Rückmeldung“ (User-Wunsch 20.11., P9f2a Task 8):
	 * ein Knopf für leichte, direkte Aktionen. Nach dem Tipp blendet er für
	 * `dauer` ms in einen Erfolgszustand – Fläche in Grün (`--erfolg`, bei
	 * `ton="neutral"` ein ruhiges Grau), Text blendet aus, der Haken aus dem
	 * Icon-Satz zeichnet sich ein – und erst danach läuft `onaktion`, die Karte
	 * wechselt also danach in den neuen Zustand. Breite und Höhe bleiben, keine
	 * Skalierung, kein Hüpfen (nur Deckkraft und Strich). Bei
	 * `prefers-reduced-motion: reduce` gibt es keine Übergänge, der Haken steht
	 * sofort da und bleibt kürzer. Für Screenreader sagt eine `aria-live`-Zeile
	 * `ansage` an; die Toast-Meldung mit Rückgängig der Seite bleibt zusätzlich.
	 *
	 * Review W2 (Block D):
	 * - Erst prüfen, dann der Haken: `pruefen` sagt, ob die Aktion gelingt.
	 *   Wenn nicht, gibt es keinen Haken; `onaktion` läuft sofort und die
	 *   Seite meldet „Das war nicht möglich.“.
	 * - Verschwindet der Knopf mitten im Haken (Wegnavigieren, Reiter), wird
	 *   der Timer aufgeräumt und die Aktion sofort ausgeführt: Der Tipp war
	 *   schon geprüft und als gelungen angezeigt, er geht nicht verloren.
	 * - `onlaeuft` sagt der Zeile Bescheid, damit sie die Nachbarknöpfe
	 *   sperrt (`gesperrt`), solange der Haken läuft.
	 * Review K6: Hatte der Knopf den Fokus und verschwindet er danach, kommt
	 * der Fokus auf `fokusZiel` (sonst den nächsten Vorfahren mit
	 * `tabindex="-1"`, z. B. die Karte), nicht auf `body`.
	 *
	 * In Unit-Tests (`import.meta.env.MODE === 'test'`) ist die Dauer 0: Die
	 * Aktion läuft sofort, bestehende Tests warten nicht. Komponententests der
	 * Animation geben `dauer` ausdrücklich mit.
	 */
	type Variante = 'haupt' | 'neben' | 'leise' | 'gefahr';
	let {
		variante = 'neben',
		ton = 'gut',
		ansage,
		dauer = import.meta.env.MODE === 'test' ? 0 : 1000,
		pruefen,
		gesperrt = false,
		onlaeuft,
		fokusZiel,
		onaktion,
		children,
		...rest
	}: Omit<HTMLButtonAttributes, 'onclick'> & {
		variante?: Variante;
		/** Grün für „geschafft“, neutral für Zurücknehmen (z. B. „Zurückziehen“). */
		ton?: 'gut' | 'neutral';
		/** Was ein Screenreader nach dem Tipp hört, z. B. „Gemeldet“. */
		ansage: string;
		/** Länge des Erfolgszustands in ms; 0 = sofort ausführen, ohne Anzeige. */
		dauer?: number;
		/** Gelingt die Aktion? Ohne Angabe: ja. Bei `false` kein Haken. */
		pruefen?: () => boolean;
		/** Ein Nachbarknopf derselben Zeile zeigt gerade seinen Haken. */
		gesperrt?: boolean;
		/** Haken beginnt (`true`) bzw. ist vorbei (`false`). */
		onlaeuft?: (an: boolean) => void;
		/** Wohin der Fokus nach der Aktion geht, wenn der Knopf verschwindet. */
		fokusZiel?: () => HTMLElement | null | undefined;
		onaktion: () => void;
		children: Snippet;
	} = $props();

	let erfolgt = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	const HAKEN = icons.check[0] as string;

	const ruhig = () =>
		typeof window !== 'undefined' &&
		!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

	/** Aktion ausführen; hatte der Knopf den Fokus und ist er danach weg, Fokus aufs Ziel. */
	async function ausfuehren(el: HTMLElement) {
		const hatteFokus = document.activeElement === el;
		const ziel = fokusZiel?.() ?? el.parentElement?.closest<HTMLElement>('[tabindex="-1"]');
		onaktion();
		if (!hatteFokus) return;
		await tick();
		const weg = !el.isConnected || document.activeElement === document.body;
		if (weg && ziel?.isConnected) ziel.focus();
	}

	function klick(ev: MouseEvent) {
		const el = ev.currentTarget as HTMLElement;
		if (erfolgt || gesperrt) return;
		if (dauer <= 0 || (pruefen && !pruefen())) {
			void ausfuehren(el);
			return;
		}
		erfolgt = true;
		onlaeuft?.(true);
		// Ohne Bewegung: kurz den fertigen Haken zeigen, dann weiter.
		const ms = ruhig() ? Math.min(dauer, 500) : dauer;
		timer = setTimeout(() => {
			// Zuerst vergessen: Die Aktion kann den Knopf abbauen (onDestroy).
			timer = undefined;
			erfolgt = false;
			onlaeuft?.(false);
			void ausfuehren(el);
		}, ms);
	}

	onDestroy(() => {
		if (timer === undefined) return;
		clearTimeout(timer);
		timer = undefined;
		onlaeuft?.(false);
		onaktion();
	});
</script>

<Knopf
	{variante}
	class={['erfolg-knopf', erfolgt && 'erfolgt', erfolgt && `erfolg-${ton}`]}
	aria-disabled={erfolgt || gesperrt || undefined}
	{...rest}
	onclick={klick}
>
	<span class="inhalt">{@render children()}</span>
	<span class="haken" aria-hidden="true">
		<svg
			width="22"
			height="22"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2.5"
			stroke-linecap="round"
			stroke-linejoin="round"><path d={HAKEN} pathLength="1" /></svg
		>
	</span>
</Knopf>
<span class="unsichtbar" aria-live="polite">{erfolgt ? ansage : ''}</span>

<style>
	:global(.knopf.erfolg-knopf) {
		position: relative;
		overflow: hidden;
	}
	.inhalt {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		transition: opacity 0.15s;
	}
	/* Liegt über dem ganzen Knopf: Fläche und Haken, zuerst unsichtbar. */
	.haken {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: inherit;
		background: var(--erfolg);
		/* Weiß auf --erfolg bzw. --text-leise: beide über 6:1 (Review K5). */
		color: var(--akzent-text);
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.2s ease-out;
	}
	.haken path {
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 0.35s ease-out 0.15s;
	}
	:global(.erfolgt) .inhalt {
		opacity: 0;
	}
	:global(.erfolgt) .haken {
		opacity: 1;
	}
	:global(.erfolgt) .haken path {
		stroke-dashoffset: 0;
	}
	:global(.erfolg-neutral) .haken {
		background: var(--text-leise);
	}
	@media (prefers-reduced-motion: reduce) {
		.inhalt,
		.haken,
		.haken path {
			transition: none;
		}
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
</style>
