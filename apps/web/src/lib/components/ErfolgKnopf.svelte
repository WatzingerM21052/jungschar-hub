<script lang="ts">
	import { onDestroy, tick, type Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import Knopf from '#lib/components/Knopf.svelte';
	import Rueckmeldung from '#lib/components/Rueckmeldung.svelte';
	import {
		imTest,
		RUECK_ANSAGE,
		RUECK_DAUER,
		RUECK_NEUTRAL,
		wartezeit,
		type RueckArt
	} from '#lib/rueckmeldung.ts';

	/*
	 * „Kein Knopfdruck ohne Rückmeldung“ (User-Wunsch 20.11., P9f2a Task 8;
	 * app-weit seit 28.11.): ein Knopf für leichte, direkte Aktionen. Nach dem
	 * Tipp zeigt er für `dauer` ms eine Rückmeldung, die zur Handlung passt
	 * (`art`, siehe `#lib/rueckmeldung.ts` und `Rueckmeldung.svelte`):
	 * `speichern` (Standard) grüner Haken, `entfernen` ruhig grau und
	 * durchgestrichen, `senden` Papierflieger und Haken, `feiern` Haken mit
	 * wenig Konfetti. Erst danach läuft `onaktion`, die Karte wechselt also
	 * danach in den neuen Zustand. Breite und Höhe bleiben, der Knopf selbst
	 * bewegt sich nie (nur was in ihm liegt). Bei `prefers-reduced-motion:
	 * reduce` gibt es keine Bewegung, der fertige Zustand steht sofort da und
	 * bleibt kürzer. Für Screenreader sagt eine `aria-live`-Zeile `ansage` an;
	 * die Toast-Meldung mit Rückgängig der Seite bleibt zusätzlich.
	 *
	 * `zuerst`: Aktionen, die an den Tipp selbst gebunden sind (Kopieren in die
	 * Zwischenablage, Herunterladen), laufen sofort, die Rückmeldung folgt.
	 * Sonst ginge in manchen Browsern die „Nutzer-Aktivierung“ verloren.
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
		class: klasse,
		art = 'speichern',
		ton,
		ansage,
		dauer,
		zuerst = false,
		pruefen,
		gesperrt = false,
		onlaeuft,
		fokusZiel,
		onaktion,
		children,
		...rest
	}: Omit<HTMLButtonAttributes, 'onclick'> & {
		variante?: Variante;
		/** Welche Rückmeldung zur Handlung passt (Standard: kurzer Haken). */
		art?: RueckArt;
		/** Grün für „geschafft“, neutral für Zurücknehmen; bei Löschen und Zurücknehmen immer neutral. */
		ton?: 'gut' | 'neutral';
		/** Was ein Screenreader nach dem Tipp hört, z. B. „Gemeldet“. */
		ansage?: string;
		/** Länge der Rückmeldung in ms (Standard je Art); 0 = sofort ausführen, ohne Anzeige. */
		dauer?: number;
		/** Erst die Aktion, dann die Rückmeldung (Zwischenablage, Herunterladen). */
		zuerst?: boolean;
		/** Gelingt die Aktion? Ohne Angabe: ja. Bei `false` kein Haken. */
		pruefen?: () => boolean;
		/** Ein Nachbarknopf derselben Zeile zeigt gerade seinen Haken. */
		gesperrt?: boolean;
		/** Haken beginnt (`true`) bzw. ist vorbei (`false`). */
		onlaeuft?: (an: boolean) => void;
		/** Wohin der Fokus nach der Aktion geht, wenn der Knopf verschwindet. */
		fokusZiel?: () => HTMLElement | null | undefined;
		onaktion: () => unknown;
		children: Snippet;
	} = $props();

	const tonWirk = $derived(RUECK_NEUTRAL.includes(art) ? 'neutral' : (ton ?? 'gut'));
	const ms = $derived(dauer ?? (imTest() ? 0 : RUECK_DAUER[art]));
	const ansageText = $derived(ansage ?? RUECK_ANSAGE[art]);

	let erfolgt = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	/** Läuft die Aktion erst nach der Anzeige (also nicht `zuerst`)? */
	let ausstehend = false;

	/**
	 * Aktion ausführen; hatte der Knopf den Fokus und ist er danach verloren
	 * (Knopf abgebaut oder Fokus auf `body`), Fokus aufs Ziel. Setzt die Aktion
	 * den Fokus selbst (z. B. auf die nächste Überschrift), bleibt er dort.
	 */
	async function ausfuehren(el: HTMLElement) {
		const hatteFokus = document.activeElement === el;
		const ziel = fokusZiel?.() ?? el.parentElement?.closest<HTMLElement>('[tabindex="-1"]');
		await onaktion();
		if (!hatteFokus) return;
		await tick();
		const aktiv = document.activeElement;
		const verloren = !aktiv || aktiv === document.body || !aktiv.isConnected;
		if (verloren && ziel?.isConnected) ziel.focus();
	}

	function klick(ev: MouseEvent) {
		const el = ev.currentTarget as HTMLElement;
		// `type="submit"`: Der Knopf übernimmt das Absenden selbst (`onaktion`),
		// damit die Rückmeldung vorher läuft. Enter im Formular löst ebenfalls
		// diesen Klick aus, das native Absenden bleibt deshalb immer aus.
		if (el instanceof HTMLButtonElement && el.type === 'submit') ev.preventDefault();
		if (erfolgt || gesperrt) return;
		if (ms <= 0 || (pruefen && !pruefen())) {
			void ausfuehren(el);
			return;
		}
		ausstehend = !zuerst;
		if (zuerst) void ausfuehren(el);
		erfolgt = true;
		onlaeuft?.(true);
		timer = setTimeout(() => {
			// Zuerst vergessen: Die Aktion kann den Knopf abbauen (onDestroy).
			timer = undefined;
			erfolgt = false;
			onlaeuft?.(false);
			if (ausstehend) {
				ausstehend = false;
				void ausfuehren(el);
			}
		}, wartezeit(ms));
	}

	onDestroy(() => {
		if (timer === undefined) return;
		clearTimeout(timer);
		timer = undefined;
		onlaeuft?.(false);
		if (ausstehend) {
			ausstehend = false;
			onaktion();
		}
	});
</script>

<Knopf
	{variante}
	class={[
		klasse,
		'erfolg-knopf',
		erfolgt && 'erfolgt',
		erfolgt && `erfolg-${tonWirk}`,
		erfolgt && `erfolg-${art}`
	]}
	aria-disabled={erfolgt || gesperrt || undefined}
	{...rest}
	onclick={klick}
>
	<span class="inhalt">{@render children()}</span>
	<Rueckmeldung {art} ton={tonWirk} aktiv={erfolgt} />
</Knopf>
<span class="unsichtbar" aria-live="polite">{erfolgt ? ansageText : ''}</span>

<style>
	:global(.knopf.erfolg-knopf) {
		position: relative;
	}
	.inhalt {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		transition: opacity 0.15s;
	}
	/* Der Text weicht der Fläche; bei „zuruecknehmen“ bleibt er und wird grau. */
	:global(.erfolgt:not(.erfolg-zuruecknehmen)) .inhalt {
		opacity: 0;
	}
	/*
	 * Entfernen: ruhiges Grau statt Farbe. Die Hover-Regeln von `Knopf` greifen
	 * bei `aria-disabled` nicht, deshalb reicht diese Schärfe. Text-leise auf
	 * Grund hat über 5:1 (AA).
	 */
	/* Strich durch den Text, nur so breit wie der Text (plus 4 px je Seite). */
	.inhalt::after {
		content: '';
		position: absolute;
		top: 50%;
		left: -4px;
		right: -4px;
		height: 2px;
		margin-top: -1px;
		border-radius: 1px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left center;
		pointer-events: none;
	}
	:global(.erfolg-zuruecknehmen) .inhalt::after {
		transform: scaleX(1);
		transition: transform 0.4s ease-out 0.1s;
	}
	/* Die Fläche liegt innerhalb des Rands: Rand in derselben Farbe, sonst bleibt z. B. Rot stehen. */
	:global(.knopf.erfolg-knopf.erfolgt.erfolg-gut) {
		border-color: var(--erfolg);
	}
	:global(.knopf.erfolg-knopf.erfolgt.erfolg-neutral:not(.erfolg-zuruecknehmen)) {
		border-color: var(--text-leise);
	}
	:global(.knopf.erfolg-knopf.erfolgt.erfolg-zuruecknehmen) {
		border-color: var(--farbe-linie);
		background: var(--farbe-grund);
		color: var(--text-leise);
	}
	@media (prefers-reduced-motion: reduce) {
		.inhalt,
		:global(.erfolg-zuruecknehmen) .inhalt::after {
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
