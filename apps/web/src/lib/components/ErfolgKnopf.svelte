<script lang="ts">
	import { onDestroy, tick, type Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import Knopf from '#lib/components/Knopf.svelte';
	import Rueckmeldung from '#lib/components/Rueckmeldung.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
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
	 * `absenden` (26.12.) wie im Dialog `Bestaetigung`: Der Server muss erst Ja
	 * sagen, dann kommen Haken und `onaktion`. Bei Nein erscheint sein Text.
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
		absenden,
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
		/** Schickt an den Server. Ergebnis: Fehlertext, oder nichts, wenn es geklappt hat. */
		absenden?: () => Promise<string | undefined>;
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
	/** Der Server hat noch nicht geantwortet. */
	let wartet = $state(false);
	let abgebaut = false;

	/**
	 * Aktion ausführen; hatte der Knopf den Fokus und ist er danach verloren
	 * (Knopf abgebaut oder Fokus auf `body`), Fokus aufs Ziel. Setzt die Aktion
	 * den Fokus selbst (z. B. auf die nächste Überschrift), bleibt er dort.
	 */
	function vorbereiten(el: HTMLElement) {
		const hatteFokus = document.activeElement === el;
		const ziel = fokusZiel?.() ?? el.parentElement?.closest<HTMLElement>('[tabindex="-1"]');
		return async () => {
			await onaktion();
			if (!hatteFokus) return;
			await tick();
			const aktiv = document.activeElement;
			const verloren = !aktiv || aktiv === document.body || !aktiv.isConnected;
			if (verloren && ziel?.isConnected) ziel.focus();
		};
	}

	/** Wartet auf das Ja des Servers. */
	async function angenommen(senden: () => Promise<string | undefined>): Promise<boolean> {
		wartet = true;
		onlaeuft?.(true);
		const fehler = await senden().catch(() => 'Das hat nicht geklappt. Versuche es noch einmal.');
		wartet = false;
		onlaeuft?.(false);
		if (fehler) melden(fehler);
		return !fehler;
	}

	async function klick(ev: MouseEvent) {
		const el = ev.currentTarget as HTMLElement;
		// `type="submit"`: Der Knopf übernimmt das Absenden selbst (`onaktion`),
		// damit die Rückmeldung vorher läuft. Enter im Formular löst ebenfalls
		// diesen Klick aus, das native Absenden bleibt deshalb immer aus.
		if (el instanceof HTMLButtonElement && el.type === 'submit') ev.preventDefault();
		if (erfolgt || gesperrt || wartet) return;
		const ausfuehren = vorbereiten(el);
		const geht = !pruefen || pruefen();
		// `onaktion` meldet hier schon den Erfolg, ohne den Server läuft sie nie.
		if (absenden && !geht) return void melden('Das war nicht möglich.');
		if (absenden && !(await angenommen(absenden))) return;
		// Mit der Antwort kann die Zeile schon den neuen Stand zeigen, ohne diesen Knopf.
		if (ms <= 0 || !geht || abgebaut) {
			void ausfuehren();
			return;
		}
		ausstehend = !zuerst;
		if (zuerst) void ausfuehren();
		erfolgt = true;
		onlaeuft?.(true);
		timer = setTimeout(() => {
			// Zuerst vergessen: Die Aktion kann den Knopf abbauen (onDestroy).
			timer = undefined;
			erfolgt = false;
			onlaeuft?.(false);
			if (ausstehend) {
				ausstehend = false;
				void ausfuehren();
			}
		}, wartezeit(ms));
	}

	onDestroy(() => {
		abgebaut = true;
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
	aria-disabled={erfolgt || gesperrt || wartet || undefined}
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
	/* Der Text weicht der Szene. */
	:global(.erfolgt) .inhalt {
		opacity: 0;
	}
	/* Die Fläche liegt innerhalb des Rands: Rand in derselben Farbe, sonst bleibt z. B. Rot stehen. */
	:global(.knopf.erfolg-knopf.erfolgt.erfolg-gut) {
		border-color: var(--erfolg);
	}
	:global(.knopf.erfolg-knopf.erfolgt.erfolg-neutral) {
		border-color: var(--text-leise);
	}
	@media (prefers-reduced-motion: reduce) {
		.inhalt {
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
