<script lang="ts">
	import Bestaetigen from './Bestaetigen.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		nachweiseHolen,
		passwortAendern,
		passwortForm,
		PASSWORT_MINDESTENS,
		type Nachweise
	} from '#lib/testraum/konto.ts';

	/* Passwort des eingeloggten Kontos ändern. Danach sind alle anderen Geräte ausgeloggt. */
	let { email, fertig }: { email: string; fertig?: () => void } = $props();

	const uid = $props.id();
	let dialog = $state<HTMLDialogElement>();
	let offen = $state(false);
	let nachweise = $state<Nachweise | null>(null);
	let bestaetigung = $state<Bestaetigen>();
	let alt = $state('');
	let neu = $state('');
	let nochmal = $state('');
	let fehler = $state<{ neu?: string; nochmal?: string }>({});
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
		alt = neu = nochmal = '';
		fehler = {};
	}

	async function absenden(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		fehler = {
			neu:
				[...neu].length < PASSWORT_MINDESTENS
					? `Bitte nimm mindestens ${PASSWORT_MINDESTENS} Zeichen.`
					: passwortForm(neu) === passwortForm(alt)
						? 'Das ist dein aktuelles Passwort. Bitte nimm ein anderes.'
						: undefined,
			nochmal: neu === nochmal ? undefined : 'Die beiden Passwörter sind nicht gleich.'
		};
		if (Object.values(fehler).some(Boolean)) return;
		beschaeftigt = true;
		// Zuerst das Gerät fragen: iPhones erlauben das nur kurz nach dem Tipp.
		const beweis = await bestaetigung?.holen();
		const e = beweis && (await passwortAendern(email, beweis, neu));
		beschaeftigt = false;
		if (!e) return;
		if (e.art === 'ok') {
			dialog?.close();
			melden('Passwort geändert. Andere Geräte sind ausgeloggt.');
			fertig?.();
		} else bestaetigung?.absage(e);
	}
</script>

<div class="inhalt">
	<span class="etikett">Passwort ändern</span>
	<span class="leise" role="status"
		>{nichtDa
			? 'Das geht gerade nicht. Prüfe deine Verbindung oder logg dich neu ein.'
			: 'Mit einem Passkey geht das auch, wenn du das alte vergessen hast. Danach sind alle anderen Geräte ausgeloggt.'}</span
	>
</div>
<Knopf disabled={beschaeftigt} onclick={() => void oeffnen()}>Passwort ändern</Knopf>

<dialog bind:this={dialog} aria-labelledby="{uid}-titel" onclose={geschlossen}>
	{#if offen}
		<form class="blatt" onsubmit={absenden} novalidate>
			<h2 id="{uid}-titel">Passwort ändern</h2>
			<Bestaetigen
				bind:this={bestaetigung}
				{email}
				aktion="passwort"
				passkeys={nachweise?.passkeys}
				mitCode={nachweise?.aktiv}
				label="Aktuelles Passwort"
				bind:passwort={alt}
			/>
			<Feld
				id="{uid}-neu"
				label="Neues Passwort"
				hilfe="Mindestens {PASSWORT_MINDESTENS} Zeichen, am besten mehrere Wörter."
				pflicht
				fehler={fehler.neu}
			>
				{#snippet children(a)}
					<input
						{...a}
						type="password"
						autocomplete="new-password"
						maxlength="200"
						bind:value={neu}
					/>
				{/snippet}
			</Feld>
			<Feld id="{uid}-nochmal" label="Neues Passwort wiederholen" pflicht fehler={fehler.nochmal}>
				{#snippet children(a)}
					<input
						{...a}
						type="password"
						autocomplete="new-password"
						maxlength="200"
						bind:value={nochmal}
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
