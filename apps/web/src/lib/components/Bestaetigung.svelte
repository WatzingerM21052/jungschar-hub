<script lang="ts">
	import type { Snippet } from 'svelte';

	/*
	 * Bestätigungsdialog für verbindliche Aktionen (Dienst zusagen, Tausch, Anmeldung …).
	 * Nutzt das native <dialog>: Fokus bleibt im Dialog, Escape bricht ab.
	 */
	let {
		offen = $bindable(false),
		titel,
		bestaetigenText = 'Bestätigen',
		abbrechenText = 'Abbrechen',
		gefaehrlich = false,
		pruefen,
		onbestaetigen,
		children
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
		<h2 id={titelId}>{titel}</h2>
		{#if children}<div class="text">{@render children()}</div>{/if}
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
		width: min(440px, calc(100vw - 32px));
		background: var(--flaeche);
		color: var(--text);
		box-shadow: 0 24px 60px rgba(11, 74, 80, 0.25);
	}
	dialog::backdrop {
		background: rgba(11, 40, 42, 0.45);
		backdrop-filter: blur(2px);
	}
	dialog[open] {
		animation: auf 0.18s ease-out;
	}
	@keyframes auf {
		from {
			opacity: 0;
			transform: translateY(8px) scale(0.98);
		}
	}
	.inhalt {
		padding: var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	.text {
		color: var(--text-leise);
		line-height: 1.55;
	}
	.knoepfe {
		display: flex;
		gap: var(--abstand-2);
		justify-content: flex-end;
		flex-wrap: wrap;
		padding-top: var(--abstand-1);
	}
	/* Wie `Knopf.svelte` (B1 §5): 44 px, Hover/Aktiv nur als Farbe. */
	button {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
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
