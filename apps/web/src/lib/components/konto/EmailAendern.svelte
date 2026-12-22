<script lang="ts">
	import Feld from '#lib/components/Feld.svelte';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * „E-Mail ändern“ als Attrappe (Rework P13, Entscheidung E4): Schritt 1 fragt
	 * die neue Adresse ab, Schritt 2 zeigt sie groß und fragt „Stimmt diese
	 * Adresse?“. Es gibt keinen Bestätigungsklick an die neue Adresse; die alte
	 * bekommt im Echtbetrieb eine Warnung mit „Das war nicht ich“. In der
	 * Testversion wird nichts geändert und kein Passwort abgefragt.
	 */
	let {
		offen = $bindable(false),
		aktuell,
		leitung = false
	}: {
		offen?: boolean;
		/** Die Adresse, die heute zum Konto gehört. */
		aktuell: string;
		/** Leitungskonten bestätigen im Echtbetrieb zusätzlich mit dem zweiten Faktor (E3). */
		leitung?: boolean;
	} = $props();

	const uid = $props.id();
	const titelId = `email-${uid}`;

	let dialog = $state<HTMLDialogElement>();
	let schritt = $state<'eingabe' | 'rueckfrage'>('eingabe');
	let neu = $state('');
	let fehler = $state('');

	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) {
			schritt = 'eingabe';
			neu = '';
			fehler = '';
			dialog.showModal();
		}
		if (!offen && dialog.open) dialog.close();
	});

	const adresse = $derived(neu.trim());

	function weiter(e: SubmitEvent) {
		e.preventDefault();
		// Bewusst einfache Prüfung: Ob es die Adresse gibt, zeigt erst die Rückfrage.
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)) {
			fehler = 'Bitte gib eine vollständige E-Mail-Adresse ein.';
			return;
		}
		if (adresse.toLowerCase() === aktuell.toLowerCase()) {
			fehler = 'Das ist schon deine Adresse.';
			return;
		}
		fehler = '';
		schritt = 'rueckfrage';
	}

	function bestaetigen() {
		offen = false;
		melden('Testversion: Deine Adresse bleibt, wie sie ist.');
	}
</script>

<dialog
	bind:this={dialog}
	aria-labelledby={titelId}
	onclose={() => {
		if (!dialog?.open) offen = false;
	}}
	onclick={(e) => {
		// Klick auf den abgedunkelten Hintergrund schließt den Dialog.
		if (e.target === dialog) offen = false;
	}}
>
	{#if !offen}
		<!-- geschlossen: nichts im Dokument -->
	{:else if schritt === 'eingabe'}
		<form class="inhalt" onsubmit={weiter} novalidate>
			<h2 id={titelId}>E-Mail ändern</h2>
			<p class="leise">Aktuell: <strong>{aktuell}</strong></p>
			<Feld id="email-neu-{uid}" label="Neue E-Mail-Adresse" {fehler} pflicht>
				{#snippet children(a)}
					<input {...a} type="email" autocomplete="off" inputmode="email" bind:value={neu} />
				{/snippet}
			</Feld>
			<p class="leise">
				Im Echtbetrieb bestätigst du hier mit deinem aktuellen Passwort{leitung
					? ' und dem zweiten Faktor'
					: ''}. In der Testversion wird beides nicht abgefragt.
			</p>
			<div class="knoepfe">
				<button type="button" class="neben" onclick={() => (offen = false)}>Abbrechen</button>
				<button type="submit" class="haupt">Weiter</button>
			</div>
		</form>
	{:else}
		<div class="inhalt">
			<h2 id={titelId}>Stimmt diese Adresse?</h2>
			<p class="gross">{adresse}</p>
			<p class="leise">
				An diese Adresse gehen künftig alle Nachrichten zu deinem Konto. Deine alte Adresse bekommt
				eine Warnung mit dem Link „Das war nicht ich“.
			</p>
			<div class="knoepfe">
				<button type="button" class="neben" onclick={() => (schritt = 'eingabe')}
					>Nein, korrigieren</button
				>
				<button type="button" class="haupt" onclick={bestaetigen}>Ja, stimmt</button>
			</div>
		</div>
	{/if}
</dialog>

<style>
	dialog {
		border: none;
		padding: 0;
		border-radius: var(--radius-gross);
		width: min(460px, calc(100vw - 32px));
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	dialog::backdrop {
		background: rgba(11, 40, 42, 0.45);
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
	p {
		margin: 0;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	/* Die neue Adresse groß, damit ein Tippfehler auffällt. */
	.gross {
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-size: var(--text-h2);
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--abstand-2);
		padding-top: var(--abstand-1);
	}
	/* Wie `Knopf.svelte`: 44 px, Hover nur als Farbe. */
	button {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.neben {
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
	}
	.neben:hover {
		border-color: var(--akzent);
	}
	.haupt {
		border: 1.5px solid var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.haupt:hover {
		background: var(--akzent-dunkel);
		border-color: var(--akzent-dunkel);
	}
</style>
