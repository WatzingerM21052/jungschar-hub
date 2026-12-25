<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Feld from '#lib/components/Feld.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import KontoRollen from '#lib/components/konto/KontoRollen.svelte';
	import Passkeys from '#lib/components/konto/Passkeys.svelte';
	import ZweiterFaktor from '#lib/components/konto/ZweiterFaktor.svelte';
	import { eingeloggt, server } from '#lib/testraum/abgleich.svelte.ts';
	import {
		codeAus,
		einladungAnnehmen,
		einladungAnsehen,
		registrieren,
		rolleText,
		type Als,
		type Einladung
	} from '#lib/testraum/einladungen.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { alterAm } from '#lib/verwaltung/stammblatt.ts';
	import { fehlerText, PASSWORT_MINDESTENS } from '#lib/testraum/konto.ts';

	/*
	 * Einladung annehmen (Entscheidung 0010): Code aus dem Link oder von Hand,
	 * dann ein neues Konto anlegen oder die Rolle zum eingeloggten Konto dazugeben.
	 */
	let schritt = $state<'code' | 'annehmen' | 'fertig'>('code');
	let code = $state('');
	let einladung = $state<Einladung>();
	let name = $state('');
	let email = $state('');
	let passwort = $state('');
	let nochmal = $state('');
	let als = $state<Als>('eltern');
	let kind = $state({ vorname: '', nachname: '' });
	let geburtsdatum = $state('');
	const heute = tagSchluessel(new Date());
	/** Mitglieder ab 14 geben ihr Geburtsdatum an, Eltern fragen wir nicht. */
	const mitDatum = $derived(
		einladung?.art === 'gruppe' ? als === 'jugend' : !!einladung?.datumFehlt
	);
	/** Mitglieder mit Gruppen-Code haben ihren Namen schon oben eingegeben. */
	const selbst = $derived(einladung?.art === 'gruppe' && als === 'jugend');
	type Felder =
		| 'code'
		| 'vorname'
		| 'nachname'
		| 'geburtsdatum'
		| 'name'
		| 'email'
		| 'passwort'
		| 'nochmal'
		| 'alles';
	let fehler = $state<Partial<Record<Felder, string>>>({});
	let beschaeftigt = $state(false);

	const wofuer = $derived(
		!einladung
			? ''
			: einladung.art === 'person' && einladung.rolle
				? einladung.kindname
					? `${einladung.rolle === 'jugend' ? 'Mitglied' : 'Elternteil von'} ${einladung.kindname}, ${einladung.gruppenname}`
					: rolleText(einladung.rolle, einladung.gruppenname)
				: `Gruppe ${einladung.gruppenname}`
	);
	const tag = (ms: number) =>
		new Date(ms).toLocaleDateString('de-AT', { day: 'numeric', month: 'long', year: 'numeric' });

	async function ansehen() {
		if (beschaeftigt) return;
		fehler = code.trim() ? {} : { code: 'Bitte gib den Code ein.' };
		if (fehler.code) return;
		beschaeftigt = true;
		const e = await einladungAnsehen(code);
		beschaeftigt = false;
		if (e.art === 'ok') {
			einladung = e.daten;
			schritt = 'annehmen';
		} else fehler = { code: fehlerText(e) };
	}

	onMount(() => {
		const ausLink = () => {
			const c = codeAus(location.hash);
			if (!c) return;
			// Der Schlüssel soll nicht in Verlauf und Adresszeile stehen bleiben.
			history.replaceState(history.state, '', location.pathname);
			code = c;
			schritt = 'code';
			void ansehen();
		};
		ausLink();
		addEventListener('hashchange', ausLink);
		return () => removeEventListener('hashchange', ausLink);
	});

	const alsWer = () => (einladung?.art === 'gruppe' ? als : undefined);

	const umWen = () =>
		einladung?.art === 'gruppe'
			? { vorname: kind.vorname.trim(), nachname: kind.nachname.trim() }
			: undefined;
	const datum = () => (mitDatum ? geburtsdatum : undefined);
	const kindFehler = () => {
		const k = umWen();
		return {
			vorname: !k || k.vorname ? undefined : 'Bitte gib den Vornamen ein.',
			nachname: !k || k.nachname ? undefined : 'Bitte gib den Nachnamen ein.',
			geburtsdatum: !mitDatum
				? undefined
				: !geburtsdatum || geburtsdatum > heute
					? 'Bitte gib dein Geburtsdatum ein.'
					: alterAm(geburtsdatum, heute) < 14
						? 'Ein eigenes Konto gibt es erst ab 14 Jahren. Bitte deine Eltern, sich anzumelden.'
						: undefined
		};
	};

	async function annehmen() {
		if (beschaeftigt) return;
		fehler = kindFehler();
		if (Object.values(fehler).some(Boolean)) return;
		beschaeftigt = true;
		const e = await einladungAnnehmen(code, alsWer(), umWen(), datum());
		beschaeftigt = false;
		if (e.art === 'ok') schritt = 'fertig';
		else fehler = { alles: fehlerText(e) };
	}

	async function absenden(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		fehler = {
			...kindFehler(),
			name: selbst || name.trim() ? undefined : 'Bitte gib deinen Namen ein.',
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
		const e = await registrieren({
			code,
			name: selbst ? `${kind.vorname.trim()} ${kind.nachname.trim()}`.slice(0, 80) : name,
			email,
			passwort,
			als: alsWer(),
			kind: umWen(),
			geburtsdatum: datum()
		});
		if (e.art === 'ok') {
			passwort = nochmal = '';
			// War das Gerät mit dem Testraum verbunden, lädt die App neu: dann gleich dort, wo es weitergeht.
			if (server.status !== 'aus') history.replaceState(history.state, '', resolve('/konto'));
			if ((await eingeloggt(e.email, true)) === 'ok') schritt = 'fertig';
			else fehler = { alles: 'Dein Browser erlaubt hier kein Speichern.' };
		} else if (e.art === 'email-vergeben') fehler = { email: fehlerText(e) };
		else fehler = { alles: fehlerText(e) };
		beschaeftigt = false;
	}
</script>

<svelte:head><title>Einladung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	schmal
	titel={schritt === 'fertig' ? 'Geschafft!' : 'Einladung annehmen'}
	untertitel={schritt === 'fertig'
		? einladung?.art === 'gruppe'
			? 'Deine Anfrage ist da. Die Leitung der Gruppe bestätigt sie noch. Ohne Antwort wird sie nach 30 Tagen gelöscht.'
			: 'Dein Konto ist bereit.'
		: 'Mit einem Link oder Code von eurer Jungschar.'}
/>

<div class="karte">
	{#if schritt === 'code'}
		<form
			onsubmit={(e) => {
				e.preventDefault();
				void ansehen();
			}}
			novalidate
		>
			<Feld
				id="einladung-code"
				label="Code oder Link"
				hilfe="Zum Beispiel ABCDE-FGHJK. Groß- und Kleinschreibung ist beim kurzen Code egal."
				pflicht
				fehler={fehler.code}
			>
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						autocomplete="off"
						autocapitalize="none"
						spellcheck="false"
						maxlength="300"
						bind:value={code}
					/>
				{/snippet}
			</Feld>
			<Knopf variante="haupt" type="submit" disabled={beschaeftigt}
				>{beschaeftigt ? 'Einen Moment …' : 'Weiter'}</Knopf
			>
		</form>
	{:else if schritt === 'annehmen' && einladung}
		<div class="wofuer">
			<span class="leise"
				>{einladung.art === 'gruppe' ? 'Du bist eingeladen in die' : 'Du bist eingeladen als'}</span
			>
			<strong>{wofuer}</strong>
			<span class="leise">Gültig bis {tag(einladung.bis)}</span>
			{#if einladung.testbereich}
				<span class="leise"
					><strong>Testbereich:</strong> Bitte gib hier nur erfundene Daten ein.</span
				>
			{/if}
		</div>
		{#if einladung.art === 'gruppe'}
			<KachelWahl
				bezeichnung="Wer bist du?"
				optionen={[
					{ wert: 'eltern', text: 'Elternteil', icon: 'users' },
					{ wert: 'jugend', text: 'Mitglied ab 14', icon: 'user' }
				]}
				bind:wert={als}
			/>
			<div class="zwei">
				<Feld
					id="kind-vorname"
					label={als === 'eltern' ? 'Vorname deines Kindes' : 'Dein Vorname'}
					pflicht
					fehler={fehler.vorname}
				>
					{#snippet children(a)}
						<input {...a} type="text" autocomplete="off" maxlength="40" bind:value={kind.vorname} />
					{/snippet}
				</Feld>
				<Feld
					id="kind-nachname"
					label={als === 'eltern' ? 'Nachname deines Kindes' : 'Dein Nachname'}
					pflicht
					fehler={fehler.nachname}
				>
					{#snippet children(a)}
						<input
							{...a}
							type="text"
							autocomplete="off"
							maxlength="40"
							bind:value={kind.nachname}
						/>
					{/snippet}
				</Feld>
			</div>
			{#if als === 'eltern'}
				<p class="leise">Mehrere Kinder? Gib den Code danach einfach noch einmal ein.</p>
			{/if}
		{/if}
		{#if mitDatum}
			<Feld
				id="geburtsdatum"
				label="Dein Geburtsdatum"
				hilfe="Ein eigenes Konto gibt es ab 14 Jahren."
				pflicht
				fehler={fehler.geburtsdatum}
			>
				{#snippet children(a)}
					<input {...a} type="date" autocomplete="bday" max={heute} bind:value={geburtsdatum} />
				{/snippet}
			</Feld>
		{/if}
		{#if server.konto}
			<p>Du bist als <strong>{server.konto}</strong> eingeloggt. Das kommt zu deinem Konto dazu.</p>
			{#if fehler.alles}<p class="fehler" role="alert">{fehler.alles}</p>{/if}
			<Knopf variante="haupt" disabled={beschaeftigt} onclick={() => void annehmen()}
				>{beschaeftigt ? 'Einen Moment …' : 'Einladung annehmen'}</Knopf
			>
		{:else}
			<form onsubmit={absenden} novalidate>
				{#if !selbst}<Feld
						id="reg-name"
						label="Dein Name"
						hilfe="So sieht dich die Leitung."
						pflicht
						fehler={fehler.name}
					>
						{#snippet children(a)}
							<input {...a} type="text" autocomplete="name" maxlength="80" bind:value={name} />
						{/snippet}
					</Feld>{/if}
				<Feld id="reg-email" label="E-Mail" pflicht fehler={fehler.email}>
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
					id="reg-passwort"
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
				<Feld id="reg-nochmal" label="Passwort wiederholen" pflicht fehler={fehler.nochmal}>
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
					>{beschaeftigt ? 'Einen Moment …' : 'Konto anlegen'}</Knopf
				>
				<p class="leise">
					Du hast schon ein Konto? <a href={resolve('/einloggen')}>Logg dich ein</a> und öffne die
					Einladung danach noch einmal. Was gespeichert wird, steht im
					<a href={resolve('/datenschutz')}>Datenschutz</a>.
				</p>
			</form>
		{/if}
	{:else if schritt === 'fertig' && server.konto}
		<div class="zeile"><KontoRollen /></div>
		<div class="zeile"><Passkeys email={server.konto} /></div>
		<div class="zeile"><ZweiterFaktor email={server.konto} /></div>
		<a class="weiter" href={resolve('/einloggen')}>App ansehen</a>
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
	.zwei {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
		gap: var(--abstand-3);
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
	.wofuer {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.wofuer strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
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
