<script lang="ts">
	import { eingeloggt } from '#lib/testraum/abgleich.svelte.ts';
	import { einrichten, fehlerText, PASSWORT_MINDESTENS } from '#lib/testraum/konto.ts';
	import { codeLesen } from '#lib/testraum/verbindung.ts';
	import Feld from './Feld.svelte';
	import Knopf from './Knopf.svelte';

	/* Vom Test-Code zum Testkonto (Entscheidung 0007). Noch einmal ausgefüllt, setzt es das Passwort neu. */
	let email = $state('');
	let passwort = $state('');
	let nochmal = $state('');
	let fehler = $state<{ email?: string; passwort?: string; nochmal?: string; alles?: string }>({});
	let beschaeftigt = $state(false);

	async function absenden(e: SubmitEvent) {
		e.preventDefault();
		if (beschaeftigt) return;
		fehler = {
			email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
				? undefined
				: 'Bitte gib eine gültige E-Mail-Adresse ein.',
			passwort:
				[...passwort].length >= PASSWORT_MINDESTENS
					? undefined
					: `Bitte nimm mindestens ${PASSWORT_MINDESTENS} Zeichen.`,
			nochmal: passwort === nochmal ? undefined : 'Die beiden Passwörter sind nicht gleich.'
		};
		if (fehler.email || fehler.passwort || fehler.nochmal) return;
		beschaeftigt = true;
		const ergebnis = await einrichten(email, passwort, codeLesen() ?? '');
		if (ergebnis.art === 'ok') {
			if ((await eingeloggt(ergebnis.email)) === 'ok') return; // Die Seite lädt neu.
			fehler = { alles: 'Dein Browser erlaubt hier kein Speichern.' };
		} else
			fehler = {
				alles: ergebnis.art === 'falsch' ? 'Der Test-Code stimmt nicht mehr.' : fehlerText(ergebnis)
			};
		beschaeftigt = false;
	}
</script>

<form onsubmit={absenden} novalidate>
	<div>
		<h3>Testkonto anlegen</h3>
		<p>
			Mit E-Mail und Passwort brauchst du den Test-Code nicht mehr. Die Testdaten gehören dann
			diesem Konto. Gibt es schon eines, ersetzt du es damit.
		</p>
	</div>
	<Feld id="tk-email" label="E-Mail" pflicht fehler={fehler.email}>
		{#snippet children(attribute)}
			<input
				{...attribute}
				type="email"
				autocomplete="username"
				autocapitalize="none"
				spellcheck="false"
				maxlength="254"
				bind:value={email}
			/>
		{/snippet}
	</Feld>
	<Feld
		id="tk-passwort"
		label="Neues Passwort"
		pflicht
		hilfe="Mindestens {PASSWORT_MINDESTENS} Zeichen, am besten mehrere Wörter."
		fehler={fehler.passwort}
	>
		{#snippet children(attribute)}
			<input
				{...attribute}
				type="password"
				autocomplete="new-password"
				maxlength="200"
				bind:value={passwort}
			/>
		{/snippet}
	</Feld>
	<Feld id="tk-nochmal" label="Passwort wiederholen" pflicht fehler={fehler.nochmal}>
		{#snippet children(attribute)}
			<input
				{...attribute}
				type="password"
				autocomplete="new-password"
				maxlength="200"
				bind:value={nochmal}
			/>
		{/snippet}
	</Feld>
	{#if fehler.alles}<p class="fehler" role="alert">{fehler.alles}</p>{/if}
	<Knopf variante="haupt" type="submit" disabled={beschaeftigt}
		>{beschaeftigt ? 'Einen Moment …' : 'Testkonto anlegen'}</Knopf
	>
</form>

<style>
	form {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-3);
		max-width: 420px;
		margin-top: var(--abstand-3);
		padding-top: var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
	}
	form :global(.feld) {
		width: 100%;
	}
	h3 {
		margin: 0 0 var(--abstand-1);
		font-size: var(--text-h3);
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
	.fehler {
		color: var(--fehler, inherit);
	}
</style>
