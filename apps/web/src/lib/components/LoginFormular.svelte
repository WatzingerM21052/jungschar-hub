<script lang="ts">
	import { einloggen, fehlerText } from '#lib/testraum/konto.ts';
	import Feld from './Feld.svelte';
	import Knopf from './Knopf.svelte';

	/* E-Mail und Passwort (Entscheidung 0007). `onfertig` bekommt die E-Mail des Kontos. */
	let { onfertig }: { onfertig: (email: string) => Promise<string | void> } = $props();

	const uid = $props.id();
	let email = $state('');
	let passwort = $state('');
	let fehler = $state('');
	let beschaeftigt = $state(false);

	async function absenden(e: SubmitEvent) {
		e.preventDefault();
		if (beschaeftigt) return;
		fehler = email.trim() && passwort ? '' : 'Bitte gib E-Mail und Passwort ein.';
		if (fehler) return;
		beschaeftigt = true;
		const ergebnis = await einloggen(email, passwort);
		if (ergebnis.art === 'ok') {
			passwort = '';
			fehler = (await onfertig(ergebnis.email)) ?? '';
		} else fehler = fehlerText(ergebnis);
		beschaeftigt = false;
	}
</script>

<form onsubmit={absenden} novalidate>
	<Feld id="{uid}-email" label="E-Mail" pflicht>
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
	<Feld id="{uid}-passwort" label="Passwort" pflicht fehler={fehler || undefined}>
		{#snippet children(attribute)}
			<input
				{...attribute}
				type="password"
				autocomplete="current-password"
				maxlength="200"
				bind:value={passwort}
			/>
		{/snippet}
	</Feld>
	<Knopf variante="haupt" type="submit" disabled={beschaeftigt}
		>{beschaeftigt ? 'Einen Moment …' : 'Einloggen'}</Knopf
	>
</form>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		width: 100%;
		max-width: 420px;
	}
	form :global(.feld) {
		width: 100%;
	}
</style>
