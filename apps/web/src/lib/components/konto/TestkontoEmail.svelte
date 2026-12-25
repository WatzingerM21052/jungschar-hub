<script lang="ts">
	import Bestaetigen from './Bestaetigen.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { kontoUmbenannt } from '#lib/testraum/abgleich.svelte.ts';
	import { kontoLaden } from '#lib/testraum/kontoStand.svelte.ts';
	import {
		emailAendern,
		emailForm,
		fehlerText,
		nachweiseHolen,
		type Nachweise
	} from '#lib/testraum/konto.ts';

	/* E-Mail des Testkontos ändern (Entscheidung 0014). Danach sind alle anderen Geräte ausgeloggt. */
	let { email, fertig }: { email: string; fertig?: () => void } = $props();

	const uid = $props.id();
	let dialog = $state<HTMLDialogElement>();
	let offen = $state(false);
	let nachweise = $state<Nachweise | null>(null);
	let bestaetigung = $state<Bestaetigen>();
	let neu = $state('');
	let fehler = $state('');
	let beschaeftigt = $state(false);
	let nichtDa = $state(false);

	async function oeffnen() {
		if (beschaeftigt) return;
		beschaeftigt = true;
		nachweise = await nachweiseHolen();
		beschaeftigt = false;
		nichtDa = !nachweise;
		if (nichtDa) return;
		offen = true;
		dialog?.showModal();
	}
	function geschlossen() {
		offen = false;
		neu = fehler = '';
	}

	async function absenden(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		fehler = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(neu.trim())
			? 'Bitte gib eine gültige E-Mail-Adresse ein.'
			: emailForm(neu) === email
				? 'Das ist schon die aktuelle Adresse.'
				: '';
		if (fehler) return;
		beschaeftigt = true;
		// Zuerst das Gerät fragen: iPhones erlauben das nur kurz nach dem Tipp.
		const beweis = await bestaetigung?.holen();
		const e = beweis && (await emailAendern(email, beweis, neu));
		beschaeftigt = false;
		if (!e) return;
		if (e.art === 'ok') {
			dialog?.close();
			kontoUmbenannt(e.daten.email);
			void kontoLaden();
			melden('E-Mail geändert. Andere Geräte sind ausgeloggt.');
			fertig?.();
		} else if (e.art === 'email-vergeben') fehler = 'Zu dieser E-Mail gibt es schon ein Konto.';
		else if (e.art === 'kein-zutritt') fehler = fehlerText(e);
		else bestaetigung?.absage(e);
	}
</script>

<div class="inhalt">
	<span class="etikett">E-Mail des Testkontos</span>
	<span>{email}</span>
	<span class="leise" role="status"
		>{nichtDa
			? 'Das geht gerade nicht. Prüfe deine Verbindung oder logg dich neu ein.'
			: 'Damit loggst du dich ein. Nach dem Ändern sind alle anderen Geräte ausgeloggt.'}</span
	>
</div>
<Knopf disabled={beschaeftigt} onclick={() => void oeffnen()}>Adresse ändern</Knopf>

<dialog bind:this={dialog} aria-labelledby="{uid}-titel" onclose={geschlossen}>
	{#if offen}
		<form class="blatt" onsubmit={absenden} novalidate>
			<h2 id="{uid}-titel">E-Mail des Testkontos ändern</h2>
			<Bestaetigen
				bind:this={bestaetigung}
				{email}
				aktion="email"
				passkeys={nachweise?.passkeys}
				mitCode={nachweise?.aktiv}
			/>
			<Feld
				id="{uid}-neu"
				label="Neue E-Mail"
				hilfe="Nimm eine, die dir gehört. Dein echtes Konto braucht später eine andere."
				pflicht
				{fehler}
			>
				{#snippet children(a)}
					<input
						{...a}
						type="email"
						autocomplete="off"
						autocapitalize="none"
						spellcheck="false"
						maxlength="254"
						bind:value={neu}
					/>
				{/snippet}
			</Feld>
			<div class="knoepfe">
				<Knopf onclick={() => dialog?.close()}>Abbrechen</Knopf>
				<Knopf variante="haupt" type="submit" disabled={beschaeftigt}
					>{beschaeftigt ? 'Einen Moment …' : 'Speichern'}</Knopf
				>
			</div>
		</form>
	{/if}
</dialog>

<style>
	.inhalt {
		flex: 1 1 220px;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.etikett {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	dialog {
		border: none;
		padding: 0;
		border-radius: var(--radius-gross);
		width: min(480px, calc(100vw - 32px));
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	dialog::backdrop {
		background: rgba(11, 40, 42, 0.45);
	}
	.blatt {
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
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--abstand-2);
	}
</style>
