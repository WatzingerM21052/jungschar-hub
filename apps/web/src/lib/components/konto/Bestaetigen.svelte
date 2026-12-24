<script lang="ts">
	import { untrack } from 'svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { fehlerText, type Beweis, type Nein } from '#lib/testraum/konto.ts';
	import { mitPasskeyBestaetigen, passkeysMoeglich, type Aktion } from '#lib/testraum/passkeys.ts';

	/*
	 * „Bist du es wirklich?“ vor heiklen Aktionen (Entscheidung 0012): mit Passkey,
	 * wenn das Konto einen hat, sonst oder auf Wunsch mit Passwort und Code.
	 * Der Dialog darum ruft beim Absenden `holen()` auf und meldet Absagen zurück.
	 */
	let {
		email,
		aktion,
		passkeys = 0,
		mitCode = false,
		label = 'Dein Passwort',
		passwort = $bindable('')
	}: {
		email: string;
		aktion: Aktion;
		/** Wie viele Passkeys das Konto hat. */
		passkeys?: number;
		mitCode?: boolean;
		label?: string;
		passwort?: string;
	} = $props();

	const uid = $props.id();
	const moeglich = untrack(() => passkeys > 0) && passkeysMoeglich();
	let mitPasskey = $state(moeglich);
	let code = $state('');
	let fehler = $state<{ passwort?: string; code?: string; alles?: string }>({});

	/** `null`: Es fehlt noch etwas, der Grund steht schon da. */
	export async function holen(): Promise<Beweis | null> {
		fehler = {};
		if (mitPasskey) {
			const e = await mitPasskeyBestaetigen(aktion);
			if (e.art === 'ok') return { antwort: e.daten };
			absage(e);
			return null;
		}
		if (passwort && (!mitCode || code.trim()))
			return { passwort, code: mitCode ? code : undefined };
		fehler = mitCode
			? { code: 'Bitte gib Passwort und Code ein.' }
			: { passwort: 'Bitte gib dein Passwort ein.' };
		return null;
	}
	export function absage(e: Nein): void {
		if (e.art === 'falsch' && !mitPasskey) fehler = { passwort: 'Dein Passwort stimmt nicht.' };
		else if (!mitPasskey && (e.art === 'code-falsch' || e.art === 'code-verbraucht'))
			fehler = { code: fehlerText(e) };
		else fehler = { alles: fehlerText(e) };
	}
	function wechseln() {
		mitPasskey = !mitPasskey;
		passwort = code = '';
		fehler = {};
	}
</script>

{#if mitPasskey}
	<div class="passkey">
		<span class="zeichen" aria-hidden="true"><Icon name="fingerprint" groesse={24} /></span>
		<p>Zur Sicherheit fragt dein Gerät gleich nach Fingerabdruck, Gesicht, PIN oder Muster.</p>
	</div>
{:else}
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
	<Feld id="{uid}-passwort" {label} pflicht fehler={fehler.passwort}>
		{#snippet children(a)}
			<input
				{...a}
				type="password"
				autocomplete="current-password"
				maxlength="200"
				bind:value={passwort}
			/>
		{/snippet}
	</Feld>
	{#if mitCode}
		<Feld id="{uid}-code" label="Code aus der App oder Notfallcode" pflicht fehler={fehler.code}>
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
{/if}
{#if fehler.alles}<p class="fehler" role="alert">{fehler.alles}</p>{/if}
{#if moeglich}
	<div>
		<Knopf variante="leise" onclick={wechseln}
			>{mitPasskey
				? mitCode
					? 'Lieber mit Passwort und Code'
					: 'Lieber mit Passwort'
				: 'Mit Passkey bestätigen'}</Knopf
		>
	</div>
{/if}

<style>
	.passkey {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.zeichen {
		flex: none;
		display: grid;
	}
	p {
		margin: 0;
		font-size: var(--text-mittel);
		line-height: 1.5;
	}
	.fehler {
		color: var(--warnung);
		font-weight: 700;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		opacity: 0;
		pointer-events: none;
	}
</style>
