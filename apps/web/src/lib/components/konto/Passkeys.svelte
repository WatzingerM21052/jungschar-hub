<script lang="ts">
	import { onMount } from 'svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { faktorHolen, fehlerText } from '#lib/testraum/konto.ts';
	import {
		geraeteName,
		passkeyAnlegen,
		passkeyBeginnen,
		passkeyLoeschen,
		passkeysHolen,
		passkeysMoeglich,
		type Optionen,
		type Passkey
	} from '#lib/testraum/passkeys.ts';
	import { kontoLaden } from '#lib/testraum/kontoStand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Passkeys des eingeloggten Kontos (Entscheidung 0009). Anlegen in zwei
	 * Schritten: Passwort (und Code), dann fragt das Gerät. Der zweite Schritt
	 * hat einen eigenen Knopf, weil iPhones nur direkt nach einem Tipp fragen,
	 * und lässt sich nach einem Abbruch wiederholen.
	 */
	let { email }: { email: string } = $props();

	const uid = $props.id();
	type Schritt = 'bestaetigen' | 'geraet' | 'loeschen';
	const TITEL: Record<Schritt, string> = {
		bestaetigen: 'Passkey einrichten',
		geraet: 'Passkey einrichten',
		loeschen: 'Passkey löschen'
	};

	let liste = $state<Passkey[] | null | undefined>();
	let moeglich = $state(true);
	let dialog = $state<HTMLDialogElement>();
	let schritt = $state<Schritt | null>(null);
	let mitCode = $state(false);
	let passwort = $state('');
	let code = $state('');
	let name = $state('');
	let optionen: Optionen | null = null;
	let ziel = $state<Passkey>();
	let fehler = $state('');
	let beschaeftigt = $state(false);

	const laden = async () => void (liste = await passkeysHolen());
	onMount(() => {
		moeglich = passkeysMoeglich();
		void laden();
	});

	async function oeffnen(s: Schritt, p?: Passkey) {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const faktor = await faktorHolen();
		beschaeftigt = false;
		if (!faktor) {
			liste = null;
			return;
		}
		mitCode = faktor.aktiv;
		ziel = p;
		name = geraeteName(navigator.userAgent);
		fehler = '';
		schritt = s;
		dialog?.showModal();
	}
	function geschlossen() {
		schritt = null;
		optionen = null;
		passwort = code = fehler = '';
	}
	const text = (e: Parameters<typeof fehlerText>[0]) =>
		e.art === 'falsch' ? 'Dein Passwort stimmt nicht.' : fehlerText(e);

	async function absenden(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		if (schritt !== 'geraet' && (!passwort || (mitCode && !code.trim()))) {
			fehler = mitCode ? 'Bitte gib Passwort und Code ein.' : 'Bitte gib dein Passwort ein.';
			return;
		}
		fehler = '';
		beschaeftigt = true;
		const zweiter = mitCode ? code : undefined;
		if (schritt === 'bestaetigen') {
			const e = await passkeyBeginnen(email, passwort, zweiter);
			if (e.art === 'ok') {
				optionen = e.daten.optionen;
				passwort = code = '';
				if (schritt) schritt = 'geraet';
			} else fehler = text(e);
		} else if (schritt === 'geraet' && optionen) {
			const e = await passkeyAnlegen(optionen, name);
			if (e.art === 'ok') {
				liste = e.daten.passkeys;
				dialog?.close();
				melden('Passkey eingerichtet.');
				void kontoLaden();
			} else {
				if (e.art === 'passkey-neu') schritt = 'bestaetigen';
				fehler = text(e);
			}
		} else if (schritt === 'loeschen' && ziel) {
			const e = await passkeyLoeschen(ziel.id, email, passwort, zweiter);
			if (e.art === 'ok') {
				liste = e.daten.passkeys;
				dialog?.close();
				void kontoLaden();
				melden('Passkey gelöscht. Andere Geräte sind ausgeloggt.');
			} else fehler = text(e);
		}
		beschaeftigt = false;
	}
	const tag = (ms: number) =>
		new Date(ms).toLocaleDateString('de-AT', { day: 'numeric', month: 'numeric', year: 'numeric' });
</script>

<div class="passkeys">
	<div class="inhalt">
		<span class="etikett"
			>Passkeys <Erklaerung begriff="passkey" />
			<span class="marke">empfohlen</span></span
		>
		<span class="leise" role="status">
			{#if liste === undefined}
				Einen Moment …
			{:else if liste === null}
				Deine Passkeys lassen sich gerade nicht laden. Prüfe deine Verbindung oder logg dich neu
				ein.
			{:else if !moeglich}
				Dieser Browser kann keine Passkeys. Versuche es mit einem anderen.
			{:else if liste.length}
				Damit loggst du dich als {email} ein, ohne Passwort und ohne Code.
			{:else}
				Logg dich als {email} mit Fingerabdruck, Gesicht, PIN oder Muster ein, ohne Passwort und ohne
				Code.
			{/if}
		</span>
	</div>
	{#if liste === null}
		<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
	{:else if liste && moeglich}
		<Knopf variante={liste.length ? 'neben' : 'haupt'} onclick={() => void oeffnen('bestaetigen')}
			>{liste.length ? 'Weiteren Passkey einrichten' : 'Passkey einrichten'}</Knopf
		>
	{/if}
	{#if liste?.length}
		<ul>
			{#each liste as p (p.id)}
				<li>
					<span class="zeichen" aria-hidden="true"><Icon name="fingerprint" groesse={20} /></span>
					<div class="inhalt">
						<span class="etikett">{p.name}</span>
						<span class="leise"
							>Eingerichtet am {tag(p.erstellt)}{p.verwendet
								? `, zuletzt verwendet am ${tag(p.verwendet)}`
								: ', noch nicht verwendet'}</span
						>
					</div>
					<Knopf
						variante="gefahr"
						aria-label="Löschen: {p.name}"
						onclick={() => void oeffnen('loeschen', p)}>Löschen</Knopf
					>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<dialog bind:this={dialog} aria-labelledby="{uid}-titel" onclose={geschlossen}>
	{#if schritt}
		<form class="blatt" onsubmit={absenden} novalidate>
			<h2 id="{uid}-titel">{TITEL[schritt]}</h2>
			{#if schritt === 'geraet'}
				<p class="leise">
					Gleich fragt dein Gerät nach Fingerabdruck, Gesicht, PIN oder Muster. Du kannst den
					Passkey auch im Passwortmanager speichern, dann gilt er auf allen Geräten, auf denen du
					ihn verwendest.
				</p>
				<Feld
					id="{uid}-name"
					label="Name"
					hilfe="Damit du ihn später wiedererkennst."
					fehler={fehler || undefined}
				>
					{#snippet children(a)}
						<input {...a} type="text" autocomplete="off" maxlength="40" bind:value={name} />
					{/snippet}
				</Feld>
			{:else}
				<p class="leise">
					{#if schritt === 'loeschen'}
						Mit „{ziel?.name}“ kannst du dich dann nicht mehr einloggen, und alle anderen Geräte
						werden ausgeloggt. Lösch den Passkey danach auch am Gerät oder im Passwortmanager.
					{:else}
						Bestätige zuerst, dass du es bist.
					{/if}
				</p>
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
				<Feld
					id="{uid}-passwort"
					label="Dein Passwort"
					pflicht
					fehler={mitCode ? undefined : fehler || undefined}
				>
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
					<Feld
						id="{uid}-code"
						label="Code aus der App oder Notfallcode"
						pflicht
						fehler={fehler || undefined}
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
			{/if}
			<div class="knoepfe">
				<Knopf onclick={() => dialog?.close()}>Abbrechen</Knopf>
				<Knopf
					variante={schritt === 'loeschen' ? 'gefahr' : 'haupt'}
					type="submit"
					disabled={beschaeftigt}
					>{beschaeftigt
						? 'Einen Moment …'
						: { bestaetigen: 'Weiter', geraet: 'Passkey erstellen', loeschen: 'Löschen' }[
								schritt
							]}</Knopf
				>
			</div>
		</form>
	{/if}
</dialog>

<style>
	.passkeys {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		width: 100%;
	}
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
	.marke {
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--text);
		font-size: var(--text-etikett);
		white-space: nowrap;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	ul {
		flex: 1 0 100%;
		margin: var(--abstand-2) 0 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: var(--abstand-2);
	}
	li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
	}
	li .inhalt {
		flex-basis: 0;
	}
	.zeichen {
		flex: none;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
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
</style>
