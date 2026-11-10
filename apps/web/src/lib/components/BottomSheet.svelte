<script lang="ts">
	import type { Snippet } from 'svelte';

	/*
	 * Bottom Sheet am Handy (Rework P6, Spez. §5): die gemeinsame Hülle für
	 * Profilmenü (P4), Glocke (P5) und die Aufgaben-Liste der Startseite.
	 * Modaler `<dialog>` am unteren Rand, höchstens 85 dvh, der Inhalt scrollt
	 * intern. Schließen über Esc bzw. die Zurück-Geste, einen Tipp auf den
	 * abgedunkelten Hintergrund oder Wischen nach unten am Griff ab 80 px.
	 *
	 * Der Zustand gehört dem Aufrufer: `offen` öffnet und schließt, alles andere
	 * meldet nur `onschliessen`. Inhalt steht nur im Dokument, solange das Sheet
	 * offen ist (kein versteckter Kontoname, keine doppelten Texte).
	 */
	let {
		offen,
		onschliessen,
		id,
		klasse,
		ariaLabel,
		ariaLabelledby,
		ariaDescribedby,
		kopf,
		children
	}: {
		offen: boolean;
		onschliessen: () => void;
		id?: string;
		/** Zusätzliche Klasse am `<dialog>`, z. B. für Tests. */
		klasse?: string;
		ariaLabel?: string;
		ariaLabelledby?: string;
		ariaDescribedby?: string;
		/** Steht unter dem Griff im Ziehbereich (z. B. der Kopf des Profilmenüs). */
		kopf?: Snippet;
		children: Snippet;
	} = $props();

	let sheet = $state<HTMLDialogElement>();

	$effect(() => {
		if (!sheet) return;
		if (offen && !sheet.open) sheet.showModal();
		if (!offen && sheet.open) sheet.close();
	});

	// Wischen nach unten am Griff bzw. Kopf schließt ab 80 px.
	let zugStart: number | null = null;
	let zug = $state(0);
	function ziehenStart(e: PointerEvent) {
		zugStart = e.clientY;
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
	}
	function ziehen(e: PointerEvent) {
		if (zugStart !== null) zug = Math.max(0, e.clientY - zugStart);
	}
	function ziehenEnde() {
		if (zugStart === null) return;
		const weit = zug >= 80;
		zugStart = null;
		zug = 0;
		if (weit) onschliessen();
	}
</script>

<dialog
	bind:this={sheet}
	{id}
	class={['bottom-sheet', klasse]}
	aria-label={ariaLabel}
	aria-labelledby={ariaLabelledby}
	aria-describedby={ariaDescribedby}
	oncancel={() => onschliessen()}
	onclose={() => {
		// Esc bzw. Zurück-Geste schließen am Zustand vorbei. Das Ereignis kommt
		// verzögert: Ist das Sheet schon wieder offen, nichts tun.
		if (!sheet?.open && offen) onschliessen();
	}}
	onclick={(e) => {
		// Tippen auf den abgedunkelten Hintergrund schließt.
		if (e.target === sheet) onschliessen();
	}}
>
	{#if offen}
		<div class="panel" style:translate={zug ? `0 ${zug}px` : undefined}>
			<!-- Nur eine Geste zusätzlich: Esc, Zurück und der Hintergrund schließen ebenso. -->
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="zieh"
				onpointerdown={ziehenStart}
				onpointermove={ziehen}
				onpointerup={ziehenEnde}
				onpointercancel={ziehenEnde}
			>
				<span class="griff" aria-hidden="true"></span>
				{#if kopf}{@render kopf()}{/if}
			</div>
			{@render children()}
		</div>
	{/if}
</dialog>

<style>
	/* Unten, höchstens 85 dvh, Inhalt scrollt intern. */
	.bottom-sheet {
		margin: auto auto 0;
		width: min(100%, 560px);
		max-width: 100%;
		max-height: 85dvh;
		padding: 0;
		border: 0;
		background: transparent;
		overflow: visible;
	}
	.bottom-sheet::backdrop {
		background: rgba(11, 40, 42, 0.45);
	}
	.panel {
		box-sizing: border-box;
		max-height: 85dvh;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 0 var(--abstand-4) calc(var(--abstand-4) + env(safe-area-inset-bottom, 0px));
		border-radius: var(--radius-gross) var(--radius-gross) 0 0;
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	.zieh {
		touch-action: none;
		cursor: grab;
		padding-bottom: var(--abstand-1);
	}
	.griff {
		display: block;
		width: 40px;
		height: 4px;
		margin: var(--abstand-2) auto var(--abstand-1);
		border-radius: var(--radius-pille);
		background: var(--farbe-linie);
	}
	/* Nur das Panel fährt kurz hoch, keine Klickziele; ohne Bewegung bei reduced motion. */
	@media (prefers-reduced-motion: no-preference) {
		.bottom-sheet[open] .panel {
			animation: hoch 0.2s ease-out;
		}
	}
	@keyframes hoch {
		from {
			translate: 0 100%;
		}
	}
</style>
