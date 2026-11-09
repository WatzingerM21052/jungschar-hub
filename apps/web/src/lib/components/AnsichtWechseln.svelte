<script lang="ts">
	import RollenSchalter from './RollenSchalter.svelte';

	/*
	 * Dialog „Ansicht wechseln (Testversion)“ aus dem Profilmenü (Rework P4,
	 * Spez. §3.3). Muster `Bestaetigung.svelte`, aber ohne Bestätigen: Die Wahl
	 * im Rollenschalter wechselt sofort, der Dialog schließt, und man landet auf
	 * der Startseite des Kontos. Im Echtbetrieb gibt es ihn nicht.
	 */
	let {
		offen = $bindable(false),
		ongeschlossen
	}: {
		offen?: boolean;
		/** Nach jedem Schließen, z. B. um den Fokus zurück aufs Profilbild zu setzen. */
		ongeschlossen?: () => void;
	} = $props();

	let dialog = $state<HTMLDialogElement>();
	const uid = $props.id();
	const titelId = `wechseln-${uid}`;

	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) dialog.showModal();
		if (!offen && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	class="wechseln"
	aria-labelledby={titelId}
	onclose={() => {
		// Esc bzw. Zurück-Geste schließen am Zustand vorbei (Ergänzung T2, 3).
		if (dialog?.open) return;
		offen = false;
		ongeschlossen?.();
	}}
	onclick={(e) => {
		// Klick auf den abgedunkelten Hintergrund schließt den Dialog.
		if (e.target === dialog) offen = false;
	}}
>
	<div class="inhalt">
		<h2 id={titelId}>Ansicht wechseln (Testversion)</h2>
		<p class="text">
			Probier aus, wie andere Kontoarten die App sehen. Die Wahl gilt sofort, du landest auf der
			Startseite des Kontos.
		</p>
		{#if offen}
			<RollenSchalter ongewechselt={() => (offen = false)} />
		{/if}
		<div class="knoepfe">
			<button type="button" onclick={() => (offen = false)}>Schließen</button>
		</div>
	</div>
</dialog>

<style>
	dialog {
		border: none;
		padding: 0;
		border-radius: var(--radius-gross);
		width: min(440px, calc(100vw - 32px));
		max-height: calc(100dvh - 32px);
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	dialog::backdrop {
		background: rgba(11, 40, 42, 0.45);
		backdrop-filter: blur(2px);
	}
	@media (prefers-reduced-motion: no-preference) {
		dialog[open] {
			animation: auf 0.18s ease-out;
		}
	}
	@keyframes auf {
		from {
			opacity: 0;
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
		margin: 0;
		color: var(--text-leise);
		line-height: 1.55;
	}
	.knoepfe {
		display: flex;
		justify-content: flex-end;
	}
	/* Wie `Knopf.svelte` (B1 §5): 44 px, Hover nur als Farbe. */
	button {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	button:is(:hover, :active) {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
</style>
