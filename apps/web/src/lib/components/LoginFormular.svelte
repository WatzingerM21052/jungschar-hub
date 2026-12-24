<script lang="ts">
	import { tick } from 'svelte';
	import {
		codeOffen,
		codeSenden,
		codeVergessen,
		einloggen,
		fehlerText
	} from '#lib/testraum/konto.ts';
	import Feld from './Feld.svelte';
	import Knopf from './Knopf.svelte';

	/*
	 * E-Mail und Passwort (Entscheidung 0007), danach bei eingeschaltetem zweitem
	 * Faktor der Code (0008). `onfertig` bekommt die E-Mail des Kontos.
	 */
	let { onfertig }: { onfertig: (email: string) => Promise<string | void> } = $props();

	const uid = $props.id();
	let email = $state('');
	let passwort = $state('');
	let fehler = $state('');
	let beschaeftigt = $state(false);

	let schritt = $state<'passwort' | 'code'>(codeOffen() ? 'code' : 'passwort');
	let mitNotfall = $state(false);
	let code = $state('');
	let codeFeld = $state<HTMLInputElement>();

	async function zeigen(neu: 'passwort' | 'code', notfall = false) {
		schritt = neu;
		mitNotfall = notfall;
		code = '';
		fehler = '';
		await tick();
		codeFeld?.focus();
	}
	async function codeAbsenden(e: SubmitEvent) {
		e.preventDefault();
		if (beschaeftigt) return;
		fehler = code.trim() ? '' : 'Bitte gib den Code ein.';
		if (fehler) return;
		beschaeftigt = true;
		const ergebnis = await codeSenden(code);
		if (ergebnis.art === 'ok') fehler = (await onfertig(ergebnis.email)) ?? '';
		else if (ergebnis.art !== 'code') {
			if (ergebnis.art === 'abgelaufen') await zeigen('passwort');
			fehler = fehlerText(ergebnis);
		}
		beschaeftigt = false;
	}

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
		} else if (ergebnis.art === 'code') {
			passwort = '';
			await zeigen('code');
		} else fehler = fehlerText(ergebnis);
		beschaeftigt = false;
	}
</script>

{#if schritt === 'code'}
	<form onsubmit={codeAbsenden} novalidate>
		{#key mitNotfall}
			<Feld
				id="{uid}-code"
				label={mitNotfall ? 'Notfallcode' : 'Code aus deiner Code-App'}
				hilfe={mitNotfall
					? 'Einer deiner aufgehobenen Codes, zum Beispiel ABCD-EFGH-JKLM. Jeder gilt nur einmal.'
					: 'Sechs Ziffern, alle 30 Sekunden neu.'}
				pflicht
				fehler={fehler || undefined}
			>
				{#snippet children(attribute)}
					<input
						{...attribute}
						bind:this={codeFeld}
						type="text"
						inputmode={mitNotfall ? 'text' : 'numeric'}
						autocomplete={mitNotfall ? 'off' : 'one-time-code'}
						autocapitalize={mitNotfall ? 'characters' : 'none'}
						spellcheck="false"
						maxlength="20"
						bind:value={code}
					/>
				{/snippet}
			</Feld>
		{/key}
		<Knopf variante="haupt" type="submit" disabled={beschaeftigt}
			>{beschaeftigt ? 'Einen Moment …' : 'Code prüfen'}</Knopf
		>
		<div class="wege">
			<Knopf variante="leise" onclick={() => void zeigen('code', !mitNotfall)}
				>{mitNotfall ? 'Code aus der App verwenden' : 'Notfallcode verwenden'}</Knopf
			>
			<Knopf
				variante="leise"
				onclick={() => {
					codeVergessen();
					void zeigen('passwort');
				}}>Zurück zum Passwort</Knopf
			>
		</div>
	</form>
{:else}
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
{/if}

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		width: 100%;
		max-width: 420px;
	}
	.wege {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--abstand-4);
	}
	form :global(.feld) {
		width: 100%;
	}
</style>
