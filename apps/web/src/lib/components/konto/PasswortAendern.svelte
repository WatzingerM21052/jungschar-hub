<script lang="ts">
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		faktorHolen,
		fehlerText,
		passwortAendern,
		passwortForm,
		PASSWORT_MINDESTENS
	} from '#lib/testraum/konto.ts';

	/* Passwort des eingeloggten Kontos ändern. Danach sind alle anderen Geräte ausgeloggt. */
	let { email, fertig }: { email: string; fertig?: () => void } = $props();

	const uid = $props.id();
	let dialog = $state<HTMLDialogElement>();
	let offen = $state(false);
	let mitCode = $state(false);
	let alt = $state('');
	let code = $state('');
	let neu = $state('');
	let nochmal = $state('');
	type Felder = 'alt' | 'code' | 'neu' | 'nochmal' | 'alles';
	let fehler = $state<Partial<Record<Felder, string>>>({});
	let beschaeftigt = $state(false);
	let nichtDa = $state(false);

	async function oeffnen() {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const faktor = await faktorHolen();
		beschaeftigt = false;
		nichtDa = !faktor;
		if (!faktor) return;
		mitCode = faktor.aktiv;
		offen = true;
		dialog?.showModal();
	}
	function geschlossen() {
		offen = false;
		alt = code = neu = nochmal = '';
		fehler = {};
	}

	async function absenden(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		fehler = {
			alt: alt ? undefined : 'Bitte gib dein aktuelles Passwort ein.',
			code: !mitCode || code.trim() ? undefined : 'Bitte gib den Code ein.',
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
		const e = await passwortAendern(email, alt, neu, mitCode ? code : undefined);
		beschaeftigt = false;
		if (e.art === 'ok') {
			dialog?.close();
			melden('Passwort geändert. Andere Geräte sind ausgeloggt.');
			fertig?.();
		} else if (e.art === 'falsch') fehler = { alt: 'Dein Passwort stimmt nicht.' };
		else if (e.art === 'code-falsch' || e.art === 'code-verbraucht')
			fehler = { code: fehlerText(e) };
		else fehler = { alles: fehlerText(e) };
	}
</script>

<div class="inhalt">
	<span class="etikett">Passwort ändern</span>
	<span class="leise" role="status"
		>{nichtDa
			? 'Das geht gerade nicht. Prüfe deine Verbindung oder logg dich neu ein.'
			: 'Danach sind alle anderen Geräte ausgeloggt. Passkeys gelten weiter.'}</span
	>
</div>
<Knopf disabled={beschaeftigt} onclick={() => void oeffnen()}>Passwort ändern</Knopf>

<dialog bind:this={dialog} aria-labelledby="{uid}-titel" onclose={geschlossen}>
	{#if offen}
		<form class="blatt" onsubmit={absenden} novalidate>
			<h2 id="{uid}-titel">Passwort ändern</h2>
			<!-- Damit der Passwortmanager weiß, zu welchem Konto das Passwort gehört. -->
			<input
				class="unsichtbar"
				type="email"
				autocomplete="username"
				value={email}
				tabindex="-1"
				readonly
				aria-hidden="true"
			/>
			<Feld id="{uid}-alt" label="Aktuelles Passwort" pflicht fehler={fehler.alt}>
				{#snippet children(a)}
					<input
						{...a}
						type="password"
						autocomplete="current-password"
						maxlength="200"
						bind:value={alt}
					/>
				{/snippet}
			</Feld>
			{#if mitCode}
				<Feld
					id="{uid}-code"
					label="Code aus der App oder Notfallcode"
					pflicht
					fehler={fehler.code}
				>
					{#snippet children(a)}
						<input
							{...a}
							type="text"
							autocomplete="one-time-code"
							autocapitalize="characters"
							spellcheck="false"
							maxlength="20"
							bind:value={code}
						/>
					{/snippet}
				</Feld>
			{/if}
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
			{#if fehler.alles}<p class="fehler" role="alert">{fehler.alles}</p>{/if}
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
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		opacity: 0;
		pointer-events: none;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 700;
	}
</style>
