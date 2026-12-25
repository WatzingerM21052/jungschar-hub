<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Passkeys from '#lib/components/konto/Passkeys.svelte';
	import ZweiterFaktor from '#lib/components/konto/ZweiterFaktor.svelte';
	import { abmelden } from '#lib/demo/sitzung.svelte.ts';
	import { eingeloggt, kontoAusloggen, server } from '#lib/testraum/abgleich.svelte.ts';
	import { codeAus, einrichten, einrichtungAnsehen } from '#lib/testraum/einladungen.ts';
	import { fehlerText, PASSWORT_MINDESTENS } from '#lib/testraum/konto.ts';

	/*
	 * Der erste Admin im echten Betrieb (Entscheidung 0014). Der Link kommt aus
	 * `apps/api/werkzeuge/erster-admin.mjs`, gilt eine Stunde und einmal.
	 */
	let schritt = $state<'laden' | 'ohne' | 'anlegen' | 'fertig'>('laden');
	let code = $state('');
	let name = $state('');
	let email = $state('');
	let passwort = $state('');
	let nochmal = $state('');
	type Felder = 'name' | 'email' | 'passwort' | 'nochmal' | 'alles';
	let fehler = $state<Partial<Record<Felder, string>>>({});
	let beschaeftigt = $state(false);

	async function ansehen() {
		schritt = 'laden';
		fehler = {};
		const e = await einrichtungAnsehen(code);
		if (e.art === 'ok') schritt = 'anlegen';
		else {
			fehler = { alles: fehlerText(e) };
			schritt = 'ohne';
		}
	}
	onMount(() => {
		const ausLink = () => {
			const c = codeAus(location.hash);
			if (!c) {
				if (!code) schritt = 'ohne';
				return;
			}
			// Der Schlüssel soll nicht in Verlauf und Adresszeile stehen bleiben.
			history.replaceState(history.state, '', location.pathname);
			code = c;
			void ansehen();
		};
		ausLink();
		addEventListener('hashchange', ausLink);
		return () => removeEventListener('hashchange', ausLink);
	});

	/** Meist das Testkonto: Es darf sich mit dem echten Konto nicht vermischen. */
	async function ausloggen() {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const ok = await kontoAusloggen();
		if (!ok) {
			beschaeftigt = false;
			fehler = { alles: 'Ausloggen geht gerade nicht. Prüfe deine Verbindung.' };
			return;
		}
		// Frisch laden, damit keine Testdaten hängen bleiben. Der Link muss mit, sonst wäre er weg.
		history.replaceState(history.state, '', `${location.pathname}#${code}`);
		abmelden();
		location.reload();
	}

	async function absenden(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		fehler = {
			name: name.trim() ? undefined : 'Bitte gib deinen Namen ein.',
			email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
				? undefined
				: 'Bitte gib eine gültige E-Mail-Adresse ein.',
			passwort:
				[...passwort].length >= PASSWORT_MINDESTENS
					? undefined
					: `Bitte nimm mindestens ${PASSWORT_MINDESTENS} Zeichen.`,
			nochmal: passwort === nochmal ? undefined : 'Die beiden Passwörter sind nicht gleich.'
		};
		if (Object.values(fehler).some(Boolean)) return;
		beschaeftigt = true;
		const e = await einrichten({ code, name, email, passwort });
		if (e.art === 'ok') {
			passwort = nochmal = code = '';
			if ((await eingeloggt(e.email, true)) === 'ok') schritt = 'fertig';
			else fehler = { alles: 'Dein Browser erlaubt hier kein Speichern.' };
		} else if (e.art === 'email-vergeben')
			fehler = {
				email: 'Diese E-Mail hat schon ein Konto, zum Beispiel das Testkonto. Nimm eine andere.'
			};
		else fehler = { alles: fehlerText(e) };
		beschaeftigt = false;
	}
</script>

<svelte:head><title>Einrichten · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	schmal
	titel={schritt === 'fertig' ? 'Fast geschafft!' : 'Jungschar einrichten'}
	untertitel={schritt === 'fertig'
		? 'Sichere dein Admin-Konto jetzt noch ab.'
		: 'Hier entsteht das erste Admin-Konto für den echten Betrieb.'}
/>

<div class="karte">
	{#if schritt === 'laden'}
		<p role="status"><Ladegeruest zeile /></p>
	{:else if schritt === 'ohne'}
		{#if fehler.alles}<p class="fehler" role="alert">{fehler.alles}</p>{/if}
		<p>
			Diese Seite braucht einen Einrichtungslink. Er gilt eine Stunde und nur einmal. Gibt es schon
			einen Admin, lädt er dich ein.
		</p>
		{#if code}<Knopf onclick={() => void ansehen()}>Noch einmal versuchen</Knopf>{/if}
		<a class="weiter" href={resolve('/einloggen')}>Zum Einloggen</a>
	{:else if schritt === 'anlegen' && server.konto}
		<p>
			Auf diesem Gerät ist noch <strong>{server.konto}</strong> eingeloggt. Logg dich zuerst aus, das
			echte Konto bleibt davon getrennt.
		</p>
		{#if fehler.alles}<p class="fehler" role="alert">{fehler.alles}</p>{/if}
		<Knopf variante="haupt" disabled={beschaeftigt} onclick={() => void ausloggen()}
			>{beschaeftigt ? 'Einen Moment …' : 'Ausloggen und weiter'}</Knopf
		>
	{:else if schritt === 'anlegen'}
		<form onsubmit={absenden} novalidate>
			<Feld
				id="ein-name"
				label="Dein Name"
				hilfe="So sehen dich die anderen in der Leitung."
				pflicht
				fehler={fehler.name}
			>
				{#snippet children(a)}
					<input {...a} type="text" autocomplete="name" maxlength="80" bind:value={name} />
				{/snippet}
			</Feld>
			<Feld id="ein-email" label="E-Mail" pflicht fehler={fehler.email}>
				{#snippet children(a)}
					<input
						{...a}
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
				id="ein-passwort"
				label="Passwort"
				hilfe="Mindestens {PASSWORT_MINDESTENS} Zeichen, am besten mehrere Wörter."
				pflicht
				fehler={fehler.passwort}
			>
				{#snippet children(a)}
					<input
						{...a}
						type="password"
						autocomplete="new-password"
						maxlength="200"
						bind:value={passwort}
					/>
				{/snippet}
			</Feld>
			<Feld id="ein-nochmal" label="Passwort wiederholen" pflicht fehler={fehler.nochmal}>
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
			<Knopf variante="haupt" type="submit" disabled={beschaeftigt}
				>{beschaeftigt ? 'Einen Moment …' : 'Admin-Konto anlegen'}</Knopf
			>
		</form>
	{:else if server.konto}
		<p>
			Richte einen Passkey oder die Code-App ein. Erst danach kannst du Gruppen anlegen und andere
			einladen.
		</p>
		<div class="zeile"><Passkeys email={server.konto} /></div>
		<div class="zeile"><ZweiterFaktor email={server.konto} /></div>
		<a class="weiter" href={resolve('/konto')}>Weiter zu Konto & Sicherheit</a>
	{/if}
</div>

<style>
	.karte {
		width: 100%;
		box-sizing: border-box;
		padding: var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--papier, var(--flaeche));
		color: var(--papier-text, var(--text));
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	form {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	p {
		margin: 0;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.fehler {
		color: var(--warnung);
		font-weight: 700;
	}
	.zeile {
		padding-bottom: var(--abstand-4);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.weiter {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		border-radius: var(--radius-knopf);
		background: var(--akzent);
		color: var(--akzent-text, #fff);
		font-weight: 700;
		text-decoration: none;
	}
</style>
