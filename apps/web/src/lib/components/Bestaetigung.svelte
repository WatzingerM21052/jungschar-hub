<script lang="ts">
	import type { Snippet } from 'svelte';

	/*
	 * Bestätigungsdialog für verbindliche Aktionen (Ich kann nicht, Vertretung, Anmeldung …).
	 * Nutzt das native <dialog>: Fokus bleibt im Dialog, Escape bricht ab.
	 *
	 * D1 (Spez. §3.2, Designbild §5.1): Am PC 480 px breit und mittig, der
	 * Hauptknopf rechts, Abbrechen links daneben. Am Handy (unter 600 px) ein
	 * Blatt unten mit Griffleiste (nur Dekoration, keine Wischgeste) und
	 * Knöpfen in voller Breite, Hauptknopf oben. Bei langem Inhalt scrollt nur
	 * die Mitte, Titel und Knöpfe bleiben stehen.
	 *
	 * Bewusste Abwägung zur Reihenfolge: Im DOM steht Abbrechen vor Bestätigen
	 * (bestehende Tests halten). Am Handy dreht `column-reverse` nur die
	 * Anzeige, die Tab-Reihenfolge läuft dort also von unten nach oben. Am
	 * Touch-Gerät ohne Tastatur zählt die Sichtfolge; für Tastatur- und
	 * Screenreader-Nutzer ist „Abbrechen“ zuerst der sichere Standard.
	 */
	let {
		offen = $bindable(false),
		titel,
		bestaetigenText = 'Bestätigen',
		abbrechenText = 'Abbrechen',
		gefaehrlich = false,
		pruefen,
		onbestaetigen,
		children,
		fuss
	}: {
		offen?: boolean;
		titel: string;
		bestaetigenText?: string;
		abbrechenText?: string;
		gefaehrlich?: boolean;
		/** Gibt false zurück, wenn die Eingaben im Dialog nicht passen: Er bleibt dann offen. */
		pruefen?: () => boolean;
		onbestaetigen: () => void;
		children?: Snippet;
		/** P9f1: eine Zeile über den Knöpfen, die beim Scrollen stehen bleibt (z. B. „4 von 5 da“). */
		fuss?: Snippet;
	} = $props();

	let dialog = $state<HTMLDialogElement>();
	const uid = $props.id();
	const titelId = `dialog-${uid}`;

	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) dialog.showModal();
		if (!offen && dialog.open) dialog.close();
	});

	function bestaetigen() {
		if (pruefen && !pruefen()) return;
		offen = false;
		onbestaetigen();
	}
</script>

<dialog
	bind:this={dialog}
	aria-labelledby={titelId}
	onclose={() => {
		// Das close-Ereignis kommt verzögert. Ist der Dialog inzwischen wieder offen
		// (schnelles Abbrechen und erneut Öffnen), darf es ihn nicht schließen.
		if (!dialog?.open) offen = false;
	}}
	onclick={(e) => {
		// Klick auf den abgedunkelten Hintergrund schließt den Dialog.
		if (e.target === dialog) offen = false;
	}}
>
	<div class="inhalt">
		<span class="griff" aria-hidden="true"></span>
		<h2 id={titelId}>{titel}</h2>
		{#if children}<div class="text">{@render children()}</div>{/if}
		{#if fuss}<div class="fuss">{@render fuss()}</div>{/if}
		<div class="knoepfe">
			<button type="button" class="abbrechen" onclick={() => (offen = false)}
				>{abbrechenText}</button
			>
			<button type="button" class="bestaetigen" class:gefaehrlich onclick={bestaetigen}
				>{bestaetigenText}</button
			>
		</div>
	</div>
</dialog>

<style>
	dialog {
		border: none;
		padding: 0;
		border-radius: var(--radius-gross);
		width: min(480px, calc(100vw - 32px));
		max-width: calc(100vw - 32px);
		max-height: calc(100dvh - 32px);
		overflow: hidden;
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	dialog::backdrop {
		background: rgba(11, 40, 42, 0.45);
		backdrop-filter: blur(2px);
	}
	/* Bewegung nur am Dialog selbst und ohne `transform`; bei reduced motion keine. */
	@media (prefers-reduced-motion: no-preference) {
		dialog[open] {
			animation: auf 0.18s ease-out;
		}
	}
	@keyframes auf {
		from {
			opacity: 0;
			translate: 0 8px;
			scale: 0.98;
		}
	}
	@keyframes hoch {
		from {
			translate: 0 100%;
		}
	}
	/* Titel und Knöpfe bleiben stehen, nur `.text` scrollt. */
	.inhalt {
		box-sizing: border-box;
		max-height: inherit;
		padding: var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.griff {
		display: none;
	}
	h2 {
		flex-shrink: 0;
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	.text {
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		color: var(--text-leise);
		line-height: 1.55;
	}
	.fuss {
		flex-shrink: 0;
		padding-top: var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
	}
	.knoepfe {
		flex-shrink: 0;
		display: flex;
		gap: var(--abstand-2);
		justify-content: flex-end;
		flex-wrap: wrap;
		padding-top: var(--abstand-1);
	}
	/* Handy: Blatt unten, Knöpfe in voller Breite, Hauptknopf oben (nur Anzeige). */
	@media (max-width: 599px) {
		dialog {
			margin: auto auto 0;
			width: 100%;
			max-width: 100%;
			max-height: 85dvh;
			border-radius: var(--radius-gross) var(--radius-gross) 0 0;
		}
		@media (prefers-reduced-motion: no-preference) {
			dialog[open] {
				animation: hoch 0.2s ease-out;
			}
		}
		.inhalt {
			padding: var(--abstand-2) var(--abstand-4)
				calc(var(--abstand-4) + env(safe-area-inset-bottom, 0px));
		}
		.griff {
			display: block;
			flex-shrink: 0;
			width: 40px;
			height: 4px;
			margin: 0 auto var(--abstand-1);
			border-radius: var(--radius-pille);
			background: var(--farbe-linie);
		}
		.knoepfe {
			flex-direction: column-reverse;
			flex-wrap: nowrap;
		}
		.knoepfe button {
			width: 100%;
		}
	}
	/* Wie `Knopf.svelte` (B1 §5): 44 px, Hover/Aktiv nur als Farbe. */
	button {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.abbrechen {
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
	}
	.bestaetigen {
		border: none;
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.bestaetigen.gefaehrlich {
		background: var(--warnung);
	}
	.abbrechen:is(:hover, :active):not(:disabled) {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.bestaetigen:is(:hover, :active):not(:disabled) {
		background: var(--akzent-dunkel);
	}
	.bestaetigen.gefaehrlich:is(:hover, :active):not(:disabled) {
		background: var(--warnung-dunkel);
	}
</style>
