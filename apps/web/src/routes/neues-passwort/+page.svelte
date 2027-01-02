<script lang="ts">
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { abmelden } from '#lib/demo/sitzung.svelte.ts';
	import { kontoAusloggen, kontoVergessen, server } from '#lib/testraum/abgleich.svelte.ts';
	import PasswortLinkAnfordern from '#lib/components/konto/PasswortLinkAnfordern.svelte';
	import { mailStandHolen } from '#lib/testraum/mail.ts';
	import { codeAus } from '#lib/testraum/einladungen.ts';
	import {
		fehlerText,
		linkAnsehen,
		linkPasswortSetzen,
		PASSWORT_MINDESTENS
	} from '#lib/testraum/konto.ts';

	/*
	 * Vergessenes Passwort (Entscheidung 0012): Der Link kommt per
	 * E-Mail (0057) oder vom Admin, gilt einmal und loggt nicht ein. Danach geht es ganz normal zum Einloggen.
	 */
	let schritt = $state<'laden' | 'ohne' | 'setzen' | 'fertig'>('laden');
	let code = $state('');
	let email = $state('');
	let passwort = $state('');
	let nochmal = $state('');
	let fehler = $state<{ passwort?: string; nochmal?: string; alles?: string }>({});
	let beschaeftigt = $state(false);

	async function ansehen() {
		schritt = 'laden';
		fehler = {};
		const e = await linkAnsehen(code);
		if (e.art === 'ok') {
			email = e.daten.email;
			schritt = 'setzen';
		} else {
			fehler = { alles: fehlerText(e) };
			schritt = 'ohne';
		}
	}
	/** `undefined`: noch nicht bekannt. */
	let mitMail = $state<boolean>();
	onMount(async () => void (mitMail = !!(await mailStandHolen())?.an));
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

	async function absenden(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		fehler = {
			passwort:
				[...passwort].length >= PASSWORT_MINDESTENS
					? undefined
					: `Bitte nimm mindestens ${PASSWORT_MINDESTENS} Zeichen.`,
			nochmal: passwort === nochmal ? undefined : 'Die beiden Passwörter sind nicht gleich.'
		};
		if (Object.values(fehler).some(Boolean)) return;
		beschaeftigt = true;
		const e = await linkPasswortSetzen(code, passwort);
		beschaeftigt = false;
		if (e.art === 'ok') {
			passwort = nochmal = code = '';
			// Der Server hat dieses Konto überall ausgeloggt, auch hier.
			if (server.konto === email) kontoVergessen();
			schritt = 'fertig';
		} else fehler = { alles: fehlerText(e) };
	}

	/** Am Gerät ist noch jemand anderer eingeloggt, zum Beispiel wer den Link geschickt hat. */
	const andere = $derived(server.konto && server.konto !== email ? server.konto : '');
	async function andereAusloggen() {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const ok = await kontoAusloggen();
		beschaeftigt = false;
		if (!ok) {
			fehler = { alles: 'Ausloggen geht gerade nicht. Prüfe deine Verbindung.' };
			return;
		}
		abmelden();
		location.assign(resolve('/einloggen'));
	}
</script>

<svelte:head><title>Neues Passwort · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	schmal
	titel={schritt === 'fertig' ? 'Geschafft!' : 'Neues Passwort'}
	untertitel={schritt === 'fertig'
		? 'Dein neues Passwort gilt ab sofort.'
		: schritt === 'setzen'
			? 'Mit dem Link, den du bekommen hast.'
			: undefined}
/>

<div class="karte">
	{#if schritt === 'laden'}
		<p role="status"><Ladegeruest zeile /></p>
	{:else if schritt === 'ohne'}
		{#if fehler.alles}<p class="fehler" role="alert">{fehler.alles}</p>{/if}
		{#if mitMail}
			<PasswortLinkAnfordern />
			<p class="leise">Mit Passkey kannst du dich auch ohne Passwort einloggen.</p>
		{:else if mitMail === false}
			<p>
				Hast du einen Passkey? Dann logg dich damit ein und vergib unter „Konto & Sicherheit“ ein
				neues Passwort. Sonst bitte den Admin eurer Jungschar um einen Link.
			</p>
		{/if}
		{#if code}<Knopf onclick={() => void ansehen()}>Noch einmal versuchen</Knopf>{/if}
		<a class="weiter" class:ruhig={mitMail} href={resolve('/einloggen')}>Zum Einloggen</a>
	{:else if schritt === 'setzen'}
		<form onsubmit={absenden} novalidate>
			<!-- Als Feld, damit der Passwortmanager das neue Passwort beim richtigen Konto speichert. -->
			<Feld id="np-email" label="E-Mail" pflicht>
				{#snippet children(a)}
					<input {...a} type="email" autocomplete="username" value={email} readonly />
				{/snippet}
			</Feld>
			<Feld
				id="np-passwort"
				label="Neues Passwort"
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
			<Feld id="np-nochmal" label="Neues Passwort wiederholen" pflicht fehler={fehler.nochmal}>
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
				>{beschaeftigt ? 'Einen Moment …' : 'Passwort speichern'}</Knopf
			>
			<p class="leise">Danach ist {email} auf allen Geräten ausgeloggt.</p>
		</form>
	{:else}
		<p>
			Logg dich jetzt mit <strong>{email}</strong> und dem neuen Passwort ein. Hast du einen zweiten Faktor,
			brauchst du ihn wie bisher.
		</p>
		{#if andere}
			<p>Auf diesem Gerät ist noch <strong>{andere}</strong> eingeloggt.</p>
			{#if fehler.alles}<p class="fehler" role="alert">{fehler.alles}</p>{/if}
			<Knopf variante="haupt" disabled={beschaeftigt} onclick={() => void andereAusloggen()}
				>Ausloggen und neu einloggen</Knopf
			>
		{:else}
			<a class="weiter" href={resolve('/einloggen')}>Zum Einloggen</a>
		{/if}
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
	.ruhig {
		background: none;
		color: var(--akzent);
	}
</style>
