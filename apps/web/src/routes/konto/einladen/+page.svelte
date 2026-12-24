<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import QrCode from '#lib/components/QrCode.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { kopieren } from '#lib/kopieren.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		anfrageBeantworten,
		einladen,
		einladungsLink,
		gruppenCodeErstellen,
		JE_GRUPPE,
		kontoEntfernen,
		LEITUNG,
		ROLLE_TEXT,
		rolleText,
		uebersichtHolen,
		zurueckziehen,
		type Uebersicht
	} from '#lib/testraum/einladungen.ts';
	import { faktorHolen, fehlerText, type RollenArt } from '#lib/testraum/konto.ts';
	import { server } from '#lib/testraum/abgleich.svelte.ts';

	/*
	 * Einladen (Entscheidung 0010): Anfragen bestätigen, persönliche Links und
	 * Gruppen-Codes erstellen, als Admin Konten löschen. Was hier zu sehen ist,
	 * bestimmt der Server. Links und Codes zeigt er nur beim Erstellen.
	 */
	let daten = $state<Uebersicht>();
	let absage = $state('');
	let beschaeftigt = $state(false);

	async function laden() {
		const e = await uebersichtHolen();
		if (e.art === 'ok') daten = e.daten;
		absage = e.art === 'ok' ? '' : fehlerText(e);
	}
	onMount(laden);

	const gruppenname = (id: string) => daten?.gruppen.find((g) => g.id === id)?.name ?? '';
	const gruppenWahl = $derived((daten?.gruppen ?? []).map((g) => ({ wert: g.id, text: g.name })));
	const rollenWahl = $derived(
		(['eltern', 'jugend', 'gl', 'verantwortlich', 'minis'] as const)
			.filter((r) => daten?.admin || !LEITUNG.includes(r))
			.map((r) => ({ wert: r, text: ROLLE_TEXT[r] }))
	);
	let rolle = $state<RollenArt>('eltern');
	let gruppe = $state('');
	const gewaehlt = $derived(gruppe || gruppenWahl[0]?.wert || '');
	const jeGruppe = $derived(JE_GRUPPE.includes(rolle));
	let fuer = $state('');
	let codeGruppe = $state('');
	const codeFuer = $derived(codeGruppe || gruppenWahl[0]?.wert || '');

	type Ergebnis = { titel: string; code?: string; link: string; bis: number; einmal: boolean };
	let ergebnis = $state<Ergebnis>();
	let fehler = $state<{ link?: string; code?: string; konto?: string }>({});
	const tag = (ms: number) =>
		new Date(ms).toLocaleDateString('de-AT', { day: 'numeric', month: 'long', year: 'numeric' });
	const zuLink = (code: string) =>
		einladungsLink(new URL(resolve('/einladung'), location.href).href, code);

	async function linkErstellen(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		beschaeftigt = true;
		const g = jeGruppe ? gewaehlt : '';
		const e = await einladen(rolle, g, fuer.trim());
		fehler = {};
		if (e.art === 'ok') {
			ergebnis = {
				titel: `Link für ${fuer.trim() || rolleText(rolle, gruppenname(g))}`,
				link: zuLink(e.daten.code),
				bis: e.daten.bis,
				einmal: true
			};
			fuer = '';
			await laden();
		} else fehler = { link: fehlerText(e) };
		beschaeftigt = false;
	}

	let codeFragen = $state(false);
	const codeDa = $derived(
		!!daten?.einladungen.some((e) => e.art === 'gruppe' && e.gruppe === codeFuer)
	);
	async function codeErstellen() {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const e = await gruppenCodeErstellen(codeFuer);
		fehler = {};
		if (e.art === 'ok') {
			ergebnis = {
				titel: `Code für ${gruppenname(codeFuer)}`,
				code: e.daten.code,
				link: zuLink(e.daten.code),
				bis: e.daten.bis,
				einmal: false
			};
			await laden();
		} else fehler = { code: fehlerText(e) };
		beschaeftigt = false;
	}

	/** Führt aus, lädt neu und sagt, was passiert ist. */
	async function tun(was: ReturnType<typeof zurueckziehen>, erfolg: string) {
		const e = await was;
		melden(e.art === 'ok' ? erfolg : fehlerText(e));
		await laden();
	}

	let ablehnen = $state<Uebersicht['anfragen'][number]>();
	let ablehnenOffen = $state(false);

	const HOECHSTENS = 60;
	let suche = $state('');
	const klein = (t: string) => t.toLocaleLowerCase('de');
	const treffer = $derived(
		(daten?.konten ?? []).filter((k) => klein(`${k.name} ${k.email}`).includes(klein(suche.trim())))
	);

	let weg = $state<Uebersicht['konten'][number]>();
	let dialog = $state<HTMLDialogElement>();
	let mitCode = $state(false);
	let passwort = $state('');
	let code = $state('');
	async function loeschenOeffnen(k: Uebersicht['konten'][number]) {
		mitCode = !!(await faktorHolen())?.aktiv;
		weg = k;
		fehler = {};
		dialog?.showModal();
	}
	async function loeschen(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt || !weg || !server.konto) return;
		if (!passwort || (mitCode && !code.trim())) {
			fehler = {
				konto: mitCode ? 'Bitte gib Passwort und Code ein.' : 'Bitte gib dein Passwort ein.'
			};
			return;
		}
		beschaeftigt = true;
		const e = await kontoEntfernen(weg.id, server.konto, passwort, mitCode ? code : undefined);
		beschaeftigt = false;
		if (e.art === 'ok') {
			dialog?.close();
			melden('Konto gelöscht.');
			await laden();
		} else fehler = { konto: e.art === 'falsch' ? 'Dein Passwort stimmt nicht.' : fehlerText(e) };
	}
</script>

<svelte:head><title>Einladen · Jungschar-Hub</title></svelte:head>

<RueckLink href={resolve('/konto')} text="Konto & Sicherheit" />
<SeitenKopf titel="Einladen" untertitel="Neue Konten für Familien und Leitung." />

<div class="seite">
	{#if absage}
		<div class="karte">
			<p role="alert">{absage}</p>
			<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
		</div>
	{:else if !daten}
		<p role="status">Einen Moment …</p>
	{:else}
		<InfoBox
			>Noch läuft alles zum Testen. Lade vorerst nur dich selbst mit einer zweiten E-Mail-Adresse
			ein, keine Familien.</InfoBox
		>

		{#if daten.anfragen.length}
			<section class="karte" aria-labelledby="t-anfragen">
				<h2 id="t-anfragen">Anfragen</h2>
				<ul class="liste">
					{#each daten.anfragen as a (a.id)}
						<li>
							<div class="inhalt">
								<strong>{a.name}</strong>
								<span class="leise">{a.email}</span>
								<span class="leise">{rolleText(a.art, gruppenname(a.gruppe))}</span>
							</div>
							<div class="knoepfe">
								<Knopf
									aria-label="Ablehnen: {a.name}"
									onclick={() => {
										ablehnen = a;
										ablehnenOffen = true;
									}}>Ablehnen</Knopf
								>
								<Knopf
									variante="haupt"
									aria-label="Bestätigen: {a.name}"
									onclick={() => void tun(anfrageBeantworten(a.id, true), 'Bestätigt.')}
									>Bestätigen</Knopf
								>
							</div>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if ergebnis}
			<section class="karte neu" aria-labelledby="t-neu">
				<h2 id="t-neu">{ergebnis.titel}</h2>
				<div class="mit-qr">
					<div class="qr"><QrCode text={ergebnis.link} name="QR-Code zur Einladung" /></div>
					<div class="inhalt">
						{#if ergebnis.code}<code class="gross">{ergebnis.code}</code>{/if}
						<code>{ergebnis.link}</code>
						<p class="leise">
							{ergebnis.einmal ? 'Gilt für eine Person' : 'Gilt für alle, die ihn bekommen'}, bis {tag(
								ergebnis.bis
							)}. Du siehst das nur jetzt.
						</p>
						<div class="knoepfe">
							<Knopf variante="haupt" onclick={() => void kopieren(ergebnis!.link, 'Link kopiert.')}
								>Link kopieren</Knopf
							>
							<Knopf onclick={() => (ergebnis = undefined)}>Fertig</Knopf>
						</div>
					</div>
				</div>
			</section>
		{/if}

		{#if daten.gruppen.length}
			<div class="zwei">
				<section class="karte" aria-labelledby="t-link">
					<h2 id="t-link">Eine Person einladen</h2>
					<p class="leise">Der Link gilt einmal und gibt die Rolle sofort.</p>
					<form onsubmit={linkErstellen} novalidate>
						<div class="feld">
							<label for="ein-rolle">Rolle</label>
							<Klappwahl
								id="ein-rolle"
								art="feld"
								wert={rolle}
								optionen={rollenWahl}
								onwahl={(w) => (rolle = w as RollenArt)}
							/>
						</div>
						{#if jeGruppe}
							<div class="feld">
								<label for="ein-gruppe">Gruppe</label>
								<Klappwahl
									id="ein-gruppe"
									art="feld"
									wert={gewaehlt}
									optionen={gruppenWahl}
									onwahl={(w) => (gruppe = w)}
								/>
							</div>
						{/if}
						<Feld id="ein-fuer" label="Für wen?" hilfe="Nur eine Notiz für die Liste unten.">
							{#snippet children(a)}
								<input {...a} type="text" autocomplete="off" maxlength="80" bind:value={fuer} />
							{/snippet}
						</Feld>
						{#if fehler.link}<p class="fehler" role="alert">{fehler.link}</p>{/if}
						<Knopf variante="haupt" type="submit" disabled={beschaeftigt}>Link erstellen</Knopf>
					</form>
				</section>

				<section class="karte" aria-labelledby="t-code">
					<h2 id="t-code">Gruppen-Code</h2>
					<p class="leise">
						Ein kurzer Code für die ganze Gruppe. Wer ihn verwendet, erscheint hier als Anfrage.
					</p>
					<div class="feld">
						<label for="code-gruppe">Gruppe</label>
						<Klappwahl
							id="code-gruppe"
							art="feld"
							wert={codeFuer}
							optionen={gruppenWahl}
							onwahl={(w) => (codeGruppe = w)}
						/>
					</div>
					{#if fehler.code}<p class="fehler" role="alert">{fehler.code}</p>{/if}
					<Knopf
						disabled={beschaeftigt}
						onclick={() => (codeDa ? (codeFragen = true) : void codeErstellen())}
						>Code erstellen</Knopf
					>
				</section>
			</div>
		{/if}

		{#if daten.einladungen.length}
			<section class="karte" aria-labelledby="t-offen">
				<h2 id="t-offen">Offene Einladungen</h2>
				<ul class="liste">
					{#each daten.einladungen as e (e.id)}
						{@const was =
							e.art === 'gruppe'
								? `Gruppen-Code ${gruppenname(e.gruppe)}`
								: e.fuer || rolleText(e.rolle as RollenArt, gruppenname(e.gruppe))}
						<li>
							<div class="inhalt">
								<strong>{was}</strong>
								<span class="leise"
									>{e.fuer
										? `${rolleText(e.rolle as RollenArt, gruppenname(e.gruppe))}, `
										: ''}gültig bis {tag(e.bis)}</span
								>
							</div>
							<Knopf
								aria-label="Zurückziehen: {was}"
								onclick={() => void tun(zurueckziehen(e.id), 'Zurückgezogen. Sie gilt nicht mehr.')}
								>Zurückziehen</Knopf
							>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if daten.admin}
			<section class="karte" aria-labelledby="t-konten">
				<h2 id="t-konten">Konten</h2>
				{#if daten.konten.length > 10}
					<Feld id="konten-suche" label="Suchen" pflicht>
						{#snippet children(a)}
							<input {...a} type="search" autocomplete="off" bind:value={suche} />
						{/snippet}
					</Feld>
				{/if}
				<ul class="liste">
					{#each treffer.slice(0, HOECHSTENS) as k (k.id)}
						<li>
							<div class="inhalt">
								<strong>{k.name}{k.ich ? ' (du)' : ''}</strong>
								<span class="leise">{k.email}</span>
								<span class="leise"
									>{k.rollen.map((r) => rolleText(r.art, gruppenname(r.gruppe))).join(' · ') ||
										'Noch keine Rolle'}</span
								>
							</div>
							{#if !k.testkonto && !k.ich}
								<Knopf
									variante="gefahr"
									aria-label="Löschen: {k.name}"
									onclick={() => void loeschenOeffnen(k)}>Löschen</Knopf
								>
							{/if}
						</li>
					{/each}
				</ul>
				{#if treffer.length > HOECHSTENS}
					<p class="leise">
						{treffer.length - HOECHSTENS} weitere. Such nach dem Namen, um sie zu finden.
					</p>
				{:else if !treffer.length}
					<p class="leise">Niemand gefunden.</p>
				{/if}
			</section>
		{/if}
	{/if}
</div>

<Bestaetigung
	bind:offen={codeFragen}
	titel="Neuen Code erstellen?"
	bestaetigenText="Neuen Code erstellen"
	onbestaetigen={() => void codeErstellen()}
>
	Der bisherige Code für {gruppenname(codeFuer)} gilt dann nicht mehr.
</Bestaetigung>

<Bestaetigung
	bind:offen={ablehnenOffen}
	titel="Anfrage ablehnen?"
	bestaetigenText="Ablehnen"
	gefaehrlich
	onbestaetigen={() => {
		if (ablehnen) void tun(anfrageBeantworten(ablehnen.id, false), 'Abgelehnt.');
	}}
>
	Hat {ablehnen?.name} sonst keine Rolle, wird das Konto gleich gelöscht.
</Bestaetigung>

<dialog
	bind:this={dialog}
	aria-labelledby="t-loeschen"
	onclose={() => {
		passwort = code = '';
		weg = undefined;
	}}
>
	{#if weg}
		<form class="blatt" onsubmit={loeschen} novalidate>
			<h2 id="t-loeschen">Konto löschen</h2>
			<p>
				Das Konto von <strong>{weg.name}</strong> wird endgültig gelöscht und auf allen Geräten ausgeloggt.
				Zum Zurückkommen braucht es eine neue Einladung.
			</p>
			<Feld
				id="weg-passwort"
				label="Dein Passwort"
				pflicht
				fehler={mitCode ? undefined : fehler.konto}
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
				<Feld id="weg-code" label="Code aus der App oder Notfallcode" pflicht fehler={fehler.konto}>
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
			<div class="knoepfe">
				<Knopf onclick={() => dialog?.close()}>Abbrechen</Knopf>
				<Knopf variante="gefahr" type="submit" disabled={beschaeftigt}
					>{beschaeftigt ? 'Einen Moment …' : 'Löschen'}</Knopf
				>
			</div>
		</form>
	{/if}
</dialog>

<style>
	.seite {
		margin-top: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		max-width: 960px;
	}
	.karte {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-3);
		min-width: 0;
		padding: var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	.neu {
		box-shadow: 0 0 0 2px var(--akzent);
	}
	.zwei {
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	@media (min-width: 900px) {
		.zwei {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.45;
		overflow-wrap: anywhere;
	}
	.fehler {
		color: var(--warnung);
		font-weight: 700;
	}
	form,
	.karte > :global(.feld),
	.feld {
		width: 100%;
	}
	form {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-3);
	}
	form :global(.feld) {
		width: 100%;
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.feld label {
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		width: 100%;
	}
	.liste li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.liste li:first-child {
		border-top: none;
	}
	.inhalt {
		flex: 1 1 220px;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.inhalt strong {
		overflow-wrap: anywhere;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.mit-qr {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-4);
		width: 100%;
	}
	.mit-qr .inhalt {
		gap: var(--abstand-2);
	}
	.qr {
		flex: none;
		width: 180px;
	}
	code {
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
		overflow-wrap: anywhere;
		user-select: all;
	}
	.gross {
		font-size: var(--text-h2);
		font-weight: 700;
		letter-spacing: 0.06em;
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
		box-sizing: border-box;
		padding: var(--abstand-5);
	}
	.blatt .knoepfe {
		align-self: flex-end;
	}
</style>
