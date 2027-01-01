<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		codeOffen,
		codeSenden,
		codeVergessen,
		einloggen,
		fehlerText
	} from '#lib/testraum/konto.ts';
	import { mitPasskeyEinloggen, passkeysMoeglich } from '#lib/testraum/passkeys.ts';
	import {
		ANBIETER_NAME,
		anbieterHolen,
		eingeloggtAls,
		mitAnbieterEinloggen,
		rueckkehr,
		rueckkehrText,
		type Anbieter
	} from '#lib/testraum/anbieter.ts';
	import AnbieterZeichen from './konto/AnbieterZeichen.svelte';
	import Feld from './Feld.svelte';
	import Icon from './Icon.svelte';
	import Knopf from './Knopf.svelte';

	/*
	 * E-Mail und Passwort (Entscheidung 0007), danach bei eingeschaltetem zweitem
	 * Faktor der Code (0008). Ein Passkey ersetzt beides (0009). `onfertig` bekommt die E-Mail des Kontos.
	 */
	let {
		onfertig,
		mitAnbieter = false,
		oeffnen = (adresse: string) => location.assign(adresse)
	}: {
		onfertig: (email: string) => Promise<string | void>;
		/** Auch Google und GitHub anbieten (0041). Von dort kommt man immer nach `/einloggen` zurück. */
		mitAnbieter?: boolean;
		/** Nur für Tests. */
		oeffnen?: (adresse: string) => void;
	} = $props();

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

	let mitPasskey = $state(false);
	let passkeyFehler = $state('');
	onMount(() => void (mitPasskey = passkeysMoeglich()));
	async function passkey() {
		if (beschaeftigt) return;
		beschaeftigt = true;
		fehler = passkeyFehler = '';
		const ergebnis = await mitPasskeyEinloggen();
		if (ergebnis.art === 'ok') passkeyFehler = (await onfertig(ergebnis.email)) ?? '';
		else if (ergebnis.art !== 'code') passkeyFehler = fehlerText(ergebnis);
		beschaeftigt = false;
	}

	let anbieter = $state<Anbieter[]>([]);
	let anbieterFehler = $state('');
	onMount(async () => {
		if (!mitAnbieter) return;
		const r = rueckkehr();
		if (r?.ergebnis === 'code') await zeigen('code');
		else if (r?.ergebnis === 'ok') {
			beschaeftigt = true;
			const wer = await eingeloggtAls();
			anbieterFehler = wer
				? ((await onfertig(wer)) ?? '')
				: rueckkehrText({ ...r, ergebnis: 'fehler' });
			beschaeftigt = false;
		} else if (r) anbieterFehler = rueckkehrText(r);
		anbieter = (await anbieterHolen())?.moeglich ?? [];
	});
	async function mitKontoVon(a: Anbieter) {
		if (beschaeftigt) return;
		beschaeftigt = true;
		anbieterFehler = '';
		const e = await mitAnbieterEinloggen(a);
		if (e.art === 'ok') return oeffnen(e.daten);
		anbieterFehler = fehlerText(e);
		beschaeftigt = false;
	}

	async function absenden(e: SubmitEvent) {
		e.preventDefault();
		if (beschaeftigt) return;
		passkeyFehler = '';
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

<!-- Kommt man bei Google mit „Zurück“ wieder her, zeigt der Browser die Seite, wie sie war. -->
<svelte:window
	onpageshow={(e) => {
		if (e.persisted) beschaeftigt = false;
	}}
/>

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
		{#if mitPasskey}
			<Knopf disabled={beschaeftigt} onclick={() => void passkey()}>
				<span class="mit-zeichen"
					><Icon name="fingerprint" groesse={20} /> Mit Passkey einloggen</span
				>
			</Knopf>
			<p class="fehler" role="alert">{passkeyFehler}</p>
		{/if}
		{#if anbieter.length}
			<div class="anbieter">
				{#each anbieter as a (a)}
					<Knopf
						disabled={beschaeftigt}
						aria-label="Mit {ANBIETER_NAME[a]} einloggen"
						onclick={() => void mitKontoVon(a)}
						><AnbieterZeichen anbieter={a} /> {ANBIETER_NAME[a]}</Knopf
					>
				{/each}
			</div>
		{/if}
		<p class="fehler" role="alert">{anbieterFehler}</p>
		<a class="vergessen" href={resolve('/neues-passwort')}>Passwort vergessen?</a>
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
	.mit-zeichen {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2);
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-size: var(--text-mittel);
		line-height: 1.45;
	}
	.fehler:empty {
		display: none;
	}
	.anbieter {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		gap: var(--abstand-2);
	}
	.vergessen {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--akzent);
		font-weight: 700;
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
