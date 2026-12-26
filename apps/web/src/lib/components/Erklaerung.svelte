<script lang="ts">
	import type { Snippet } from 'svelte';
	import Knopf from './Knopf.svelte';
	import { wortschatz, type Begriff, type BegriffSchluessel } from '../wortschatz';

	/*
	 * ⓘ-Erklärung (Design-Runde B2, Spez. §2.1): ein kleines ⓘ direkt hinter
	 * einem Begriff bzw. Kartentitel öffnet ein natives <dialog> in der Optik
	 * von `Bestaetigung.svelte`. Titel und Text kommen aus dem Wortschatz oder
	 * frei über `titel`/`text` (z. B. Erlaubnis-Satz mit Vornamen). Statt des ⓘ
	 * kann ein eigener Auslöser (Chip, Kachel) den Dialog öffnen. Schließen mit
	 * „Verstanden“, Esc oder Tipp auf den Hintergrund, danach liegt der Fokus
	 * wieder auf dem auslösenden Element.
	 */
	let {
		begriff,
		titel,
		text,
		children,
		ausloeser,
		label,
		offen = $bindable(false)
	}: {
		/** Eintrag aus dem Wortschatz: Titel = name, Text = erklaerung. */
		begriff?: BegriffSchluessel;
		/** Alternativ freier Titel und Text. */
		titel?: string;
		text?: string;
		/** Reicherer Inhalt unter dem Text (z. B. Farblegende). */
		children?: Snippet;
		/** Eigener Auslöser statt ⓘ. Bekommt die öffnende Funktion. */
		ausloeser?: Snippet<[() => void]>;
		/** Sichtbarer Text vor dem ⓘ, z. B. „Farben ⓘ“. */
		label?: string;
		/** Dialog von außen steuern. */
		offen?: boolean;
	} = $props();

	const eintrag = $derived<Begriff | undefined>(begriff ? wortschatz[begriff] : undefined);
	const name = $derived(titel ?? eintrag?.name ?? '');
	const inhalt = $derived(text ?? eintrag?.erklaerung);

	let dialog = $state<HTMLDialogElement>();
	let zurueck: HTMLElement | null = null;
	const uid = $props.id();
	const titelId = `erklaerung-${uid}`;

	function oeffnen() {
		offen = true;
	}

	/*
	 * Klicks im ⓘ und im Dialog nicht weiterreichen: Steht das ⓘ in einem
	 * <summary> (Stammblatt-Abschnitt am Handy), klappt es sonst den Abschnitt auf
	 * oder zu.
	 */
	function abschirmen(el: HTMLElement) {
		const halt = (e: Event) => {
			if (el.closest('summary')) e.preventDefault();
		};
		el.addEventListener('click', halt);
		return () => el.removeEventListener('click', halt);
	}

	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) {
			// Der Auslöser hat beim Öffnen den Fokus (Klick oder Tastatur).
			zurueck = document.activeElement instanceof HTMLElement ? document.activeElement : null;
			dialog.showModal();
		}
		if (!offen && dialog.open) dialog.close();
	});
</script>

<span class="wurzel" {@attach abschirmen}>
	{#if ausloeser}
		{@render ausloeser(oeffnen)}
	{:else if label}
		<button
			type="button"
			class="mit-text"
			aria-haspopup="dialog"
			aria-label={name.includes(label) ? `Was heißt „${name}“?` : `${label}: ${name}`}
			onclick={oeffnen}>{label}</button
		>
	{:else}
		<button
			type="button"
			class="info"
			aria-haspopup="dialog"
			aria-label="Was heißt „{name}“?"
			onclick={oeffnen}
		></button>
	{/if}

	<dialog
		bind:this={dialog}
		class="erklaerung"
		aria-labelledby={titelId}
		onclose={() => {
			if (dialog?.open) return;
			offen = false;
			zurueck?.focus();
			zurueck = null;
		}}
		onclick={(e) => {
			// Tipp auf den abgedunkelten Hintergrund schließt den Dialog.
			if (e.target === dialog) offen = false;
		}}
	>
		<!-- Inhalt nur, solange offen: Geschlossen steht kein Erklärtext im Dokument
		     (sonst fände eine Textsuche auf der Seite den Begriff doppelt). -->
		{#if offen}
			<div class="inhalt">
				<h2 id={titelId}>{name}</h2>
				{#if inhalt}<p class="text">{inhalt}</p>{/if}
				{#if children}<div class="mehr">{@render children()}</div>{/if}
				<div class="knoepfe">
					<Knopf variante="haupt" onclick={() => (offen = false)}>Verstanden</Knopf>
				</div>
			</div>
		{/if}
	</dialog>
</span>

<style>
	/*
	 * Das ⓘ: sichtbar klein, Trefferfläche 44 × 44 px. Das Zeichen kommt aus
	 * CSS, damit es nicht im Text des umgebenden Titels landet.
	 */
	.info {
		flex-shrink: 0;
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 44px;
		margin: -12px -10px;
		padding: 0;
		border: none;
		border-radius: 50%;
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-size: 18px;
		font-weight: 400;
		line-height: 1;
		vertical-align: middle;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.info::before {
		content: 'ⓘ';
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		transition: background-color 0.15s;
	}
	.info:is(:hover, :active)::before {
		background: var(--akzent-hell);
	}
	.wurzel {
		display: contents;
	}
	/* „Farben ⓘ“: Text plus ⓘ, 44 px hoch, ohne Rahmen. */
	.mit-text {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		padding: 0 var(--abstand-2);
		border: none;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.mit-text::after {
		content: 'ⓘ';
		font-weight: 400;
		font-size: 18px;
		line-height: 1;
	}
	.mit-text:is(:hover, :active) {
		background: var(--akzent-hell);
	}
	.info:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: -6px;
	}

	/* Dialog wie `Bestaetigung.svelte`. */
	dialog {
		border: none;
		padding: 0;
		border-radius: var(--radius-gross);
		width: min(440px, calc(100vw - 32px));
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
		text-align: left;
		font-size: 16px;
		font-weight: 400;
		letter-spacing: normal;
		text-transform: none;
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
		color: var(--text);
	}
	.text {
		margin: 0;
		color: var(--text-leise);
		line-height: 1.55;
	}
	.mehr {
		color: var(--text-leise);
		line-height: 1.55;
	}
	.knoepfe {
		display: flex;
		justify-content: flex-end;
		padding-top: var(--abstand-1);
	}
</style>
