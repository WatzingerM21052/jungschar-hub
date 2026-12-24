<script lang="ts">
	import { onMount } from 'svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import QrCode from '#lib/components/QrCode.svelte';
	import NotfallcodeListe from './NotfallcodeListe.svelte';
	import {
		faktorAusschalten,
		faktorBeginnen,
		faktorEinschalten,
		faktorHolen,
		faktorNotfallcodes,
		fehlerText,
		otpLink,
		type FaktorStand
	} from '#lib/testraum/konto.ts';
	import { kontoLaden } from '#lib/testraum/kontoStand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Zweiter Faktor für das eingeloggte Konto (Entscheidung 0008): Passwort,
	 * Code-App verbinden, mit einem Code einschalten, Notfallcodes aufheben.
	 */
	let { email }: { email: string } = $props();

	const uid = $props.id();
	type Schritt = 'einrichten' | 'verbinden' | 'codes' | 'erneuern' | 'ausschalten';
	const TITEL: Record<Schritt, string> = {
		einrichten: 'Zweiten Faktor einrichten',
		verbinden: 'Code-App verbinden',
		codes: 'Deine Notfallcodes',
		erneuern: 'Neue Notfallcodes',
		ausschalten: 'Zweiten Faktor ausschalten'
	};

	let stand = $state<FaktorStand | null | undefined>();
	let dialog = $state<HTMLDialogElement>();
	let schritt = $state<Schritt | null>(null);
	let passwort = $state('');
	let code = $state('');
	let geheimnis = $state('');
	let codes = $state<string[]>([]);
	let fehler = $state('');
	let beschaeftigt = $state(false);

	const laden = async () => {
		stand = await faktorHolen();
		void kontoLaden();
	};
	onMount(laden);

	function oeffnen(s: Schritt) {
		schritt = s;
		passwort = code = geheimnis = fehler = '';
		codes = [];
		dialog?.showModal();
	}
	let aufgehoben = false;
	function geschlossen() {
		// Esc oder „Zurück“ am Handy: Die Codes gibt es nur einmal zu sehen, erst bestätigen.
		if (schritt === 'codes' && !aufgehoben) {
			dialog?.showModal();
			return;
		}
		aufgehoben = false;
		// Nichts Geheimes bleibt im Dokument zurück.
		schritt = null;
		passwort = code = geheimnis = fehler = '';
		codes = [];
		void laden();
	}

	async function absenden(e: SubmitEvent) {
		e.preventDefault();
		if (beschaeftigt) return;
		const brauchtPasswort = schritt !== 'verbinden';
		const brauchtCode = schritt !== 'einrichten';
		if ((brauchtPasswort && !passwort) || (brauchtCode && !code.trim())) {
			fehler =
				brauchtPasswort && brauchtCode
					? 'Bitte gib Passwort und Code ein.'
					: brauchtCode
						? 'Bitte gib den Code ein.'
						: 'Bitte gib dein Passwort ein.';
			return;
		}
		fehler = '';
		beschaeftigt = true;
		if (schritt === 'einrichten') {
			const e = await faktorBeginnen(email, passwort);
			if (e.art === 'ok') {
				geheimnis = e.daten.geheimnis;
				passwort = '';
				schritt = 'verbinden';
			} else fehler = text(e);
		} else if (schritt === 'ausschalten') {
			const e = await faktorAusschalten(email, passwort, code);
			if (e.art === 'ok') {
				dialog?.close();
				melden('Zweiter Faktor ausgeschaltet.');
			} else fehler = text(e);
		} else {
			const e =
				schritt === 'verbinden'
					? await faktorEinschalten(code)
					: await faktorNotfallcodes(email, passwort, code);
			if (e.art === 'ok') {
				codes = e.daten.notfallcodes;
				passwort = code = geheimnis = '';
				schritt = 'codes';
			} else fehler = text(e);
		}
		beschaeftigt = false;
	}
	const text = (e: Parameters<typeof fehlerText>[0]) =>
		e.art === 'falsch' ? 'Dein Passwort stimmt nicht.' : fehlerText(e);
</script>

<div class="faktor">
	<div class="inhalt">
		<span class="etikett"
			>Zweiter Faktor {#if stand?.aktiv}<span class="marke">eingeschaltet</span>{/if}</span
		>
		<span class="leise" role="status">
			{#if stand === undefined}
				Einen Moment …
			{:else if stand === null}
				Der Stand lässt sich gerade nicht laden. Prüfe deine Verbindung oder logg dich neu ein.
			{:else if stand.aktiv}
				Für {email} brauchst du beim Einloggen mit Passwort auch einen Code aus deiner Code-App. Noch
				{stand.notfallcodes === 1 ? '1 Notfallcode' : `${stand.notfallcodes} Notfallcodes`} übrig.
			{:else}
				Schützt {email} zusätzlich: Beim Einloggen brauchst du dann auch einen Code aus einer App am Handy.
			{/if}
		</span>
	</div>
	{#if stand?.aktiv}
		<div class="knoepfe">
			<Knopf onclick={() => oeffnen('erneuern')}>Neue Notfallcodes</Knopf>
			<Knopf variante="gefahr" onclick={() => oeffnen('ausschalten')}>Ausschalten</Knopf>
		</div>
	{:else if stand}
		<Knopf variante="haupt" onclick={() => oeffnen('einrichten')}>Zweiten Faktor einrichten</Knopf>
	{:else if stand === null}
		<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
	{/if}
</div>

<dialog bind:this={dialog} aria-labelledby="{uid}-titel" onclose={geschlossen}>
	{#if schritt}
		<form class="blatt" onsubmit={absenden} novalidate>
			<h2 id="{uid}-titel">{TITEL[schritt]}</h2>
			{#if schritt === 'codes'}
				<p class="leise">
					Heb diese Codes auf, am besten im Passwortmanager oder ausgedruckt. Mit jedem kommst du
					einmal hinein, wenn dein Handy weg ist. Du siehst sie nur jetzt.
				</p>
				<NotfallcodeListe {codes} />
				<div class="knoepfe">
					<Knopf
						variante="haupt"
						onclick={() => {
							aufgehoben = true;
							dialog?.close();
						}}>Ich habe sie aufgehoben</Knopf
					>
				</div>
			{:else}
				{#if schritt === 'einrichten'}
					<p class="leise">
						Du brauchst eine Code-App am Handy, zum Beispiel Google Authenticator, Aegis oder deinen
						Passwortmanager. Andere Geräte werden beim Einschalten ausgeloggt.
					</p>
				{:else if schritt === 'verbinden'}
					<ol>
						<li>
							<span class="breit">Scanne den Code mit deiner Code-App am Handy.</span>
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- öffnet die Code-App, keine Seite -->
							<a class="schmal" href={otpLink(geheimnis, email)}>In deiner Code-App öffnen</a>
							<div class="qr breit">
								<QrCode text={otpLink(geheimnis, email)} name="QR-Code für die Code-App" />
							</div>
							<span class="leise">Geht das nicht? Gib in der App diesen Schlüssel ein:</span>
							<code class="schluessel">{geheimnis.match(/.{4}/g)?.join(' ')}</code>
						</li>
						<li>Gib den Code ein, den die App jetzt zeigt.</li>
					</ol>
				{:else if schritt === 'erneuern'}
					<p class="leise">Die alten Notfallcodes gelten danach nicht mehr.</p>
				{:else}
					<p class="leise">
						Danach reicht zum Einloggen wieder das Passwort. Deine Notfallcodes gelten nicht mehr.
					</p>
				{/if}
				{#if schritt !== 'verbinden'}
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
						fehler={schritt === 'einrichten' ? fehler || undefined : undefined}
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
				{/if}
				{#if schritt !== 'einrichten'}
					<Feld
						id="{uid}-code"
						label={schritt === 'verbinden'
							? 'Code aus der App'
							: 'Code aus der App oder Notfallcode'}
						pflicht
						fehler={fehler || undefined}
					>
						{#snippet children(a)}
							<input
								{...a}
								type="text"
								inputmode={schritt === 'verbinden' ? 'numeric' : 'text'}
								autocomplete="one-time-code"
								autocapitalize="characters"
								spellcheck="false"
								maxlength="20"
								bind:value={code}
							/>
						{/snippet}
					</Feld>
				{/if}
				<div class="knoepfe">
					<Knopf onclick={() => dialog?.close()}>Abbrechen</Knopf>
					<Knopf
						variante={schritt === 'ausschalten' ? 'gefahr' : 'haupt'}
						type="submit"
						disabled={beschaeftigt}
						>{beschaeftigt
							? 'Einen Moment …'
							: {
									einrichten: 'Weiter',
									verbinden: 'Einschalten',
									erneuern: 'Codes erneuern',
									ausschalten: 'Ausschalten'
								}[schritt]}</Knopf
					>
				</div>
			{/if}
		</form>
	{/if}
</dialog>

<style>
	.faktor {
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
	}
	.marke {
		margin-left: var(--abstand-1);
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
	ol {
		margin: 0;
		padding-left: 1.3em;
		display: grid;
		gap: var(--abstand-2);
		line-height: 1.5;
	}
	/* Am Handy liegt die Code-App meist auf demselben Gerät: Link statt QR-Code. */
	.schmal {
		display: none;
	}
	.qr {
		width: 200px;
		margin: var(--abstand-2) auto;
	}
	@media (max-width: 599px) {
		.breit {
			display: none;
		}
		.schmal {
			display: flex;
			align-items: center;
			justify-content: center;
			min-height: 44px;
			margin-bottom: var(--abstand-2);
			border-radius: var(--radius-knopf);
			border: 1.5px solid var(--akzent);
			color: var(--akzent);
			font-weight: 700;
			text-decoration: none;
		}
	}
	.schluessel {
		display: block;
		margin: var(--abstand-2) 0;
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-size: var(--text-h3);
		font-weight: 700;
		letter-spacing: 0.04em;
		user-select: all;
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
