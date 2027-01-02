<script lang="ts">
	import { kontoVerwaltet } from '#lib/echt/offen.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import AnfragenAmServer from '#lib/components/verwaltung/AnfragenAmServer.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import EinladungMail from '#lib/components/konto/EinladungMail.svelte';
	import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';
	import QrCode from '#lib/components/QrCode.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import KontenAmServer from '#lib/components/verwaltung/KontenAmServer.svelte';
	import { kopieren } from '#lib/kopieren.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		einladen,
		einladungsLink,
		gruppenCodeErstellen,
		JE_GRUPPE,
		LEITUNG,
		ROLLE_TEXT,
		rolleText,
		uebersichtHolen,
		zurueckziehen,
		type Uebersicht
	} from '#lib/testraum/einladungen.ts';
	import { ANFRAGE_TAGE } from '#lib/testraum/anfragen.ts';
	import { kinderHolen, name as kindName, type EchtesKind } from '#lib/testraum/kinder.ts';
	import { sitzung } from '#lib/demo/sitzung.svelte.ts';
	import { fehlerText, type RollenArt } from '#lib/testraum/konto.ts';

	/*
	 * Einladen (Entscheidung 0010): Anfragen bestätigen, persönliche Links und
	 * Gruppen-Codes erstellen, als Admin Konten löschen. Was hier zu sehen ist,
	 * bestimmt der Server. Links und Codes zeigt er nur beim Erstellen.
	 */
	let daten = $state<Uebersicht>();
	let absage = $state('');
	let beschaeftigt = $state(false);

	async function laden() {
		const [e, k] = await Promise.all([uebersichtHolen(), kinderHolen()]);
		// Beides zugleich zeigen: Sonst steht das Formular da, bevor das Kind gewählt ist.
		if (k.art === 'ok') kinder = k.daten.kinder.filter((x) => x.leitung && x.status === 'aktiv');
		if (e.art === 'ok') daten = e.daten;
		absage = e.art !== 'ok' ? fehlerText(e) : k.art !== 'ok' ? fehlerText(k) : '';
	}
	let kinder = $state<EchtesKind[]>([]);
	onMount(async () => {
		await laden();
		// Von der Seite „Gruppen und Kinder“: gleich für dieses Kind.
		const suche = new URLSearchParams(location.search);
		const id = suche.get('kind');
		// Von der Verwaltung: „Person hinzufügen“ meint die Leitung.
		if (suche.get('rolle') === 'gl') gewaehlteRolle = gruppenWahl.length ? 'gl' : 'verantwortlich';
		if (kinder.some((k) => k.id === id)) kind = id!;
	});

	/** Hat der Admin das weggenommen (Entscheidung 0035), bleibt nur das Ansehen. */
	const darfAufnehmen = $derived(!daten?.entzogen?.includes('aufnehmen'));
	const gruppenname = (id: string) => daten?.gruppen.find((g) => g.id === id)?.name ?? '';
	const gruppenWahl = $derived((daten?.gruppen ?? []).map((g) => ({ wert: g.id, text: g.name })));
	const rollenWahl = $derived(
		(['eltern', 'jugend', 'gl', 'verantwortlich', 'minis'] as const)
			.filter((r) => daten?.admin || !LEITUNG.includes(r))
			.filter((r) => darfAufnehmen || LEITUNG.includes(r))
			// Ganz am Anfang gibt es noch keine Gruppe: Dann gehen nur Rollen für alle Gruppen.
			.filter((r) => gruppenWahl.length || !JE_GRUPPE.includes(r))
			.map((r) => ({ wert: r, text: ROLLE_TEXT[r] }))
	);
	let gewaehlteRolle = $state<RollenArt>('eltern');
	const rolle = $derived(
		rollenWahl.some((r) => r.wert === gewaehlteRolle)
			? gewaehlteRolle
			: (rollenWahl[0]?.wert ?? gewaehlteRolle)
	);
	let gruppe = $state('');
	const gewaehlt = $derived(gruppe || gruppenWahl[0]?.wert || '');
	/** Familien und Mitglieder werden immer für ein bestimmtes Kind eingeladen. */
	const fuerKind = $derived(rolle === 'eltern' || rolle === 'jugend');
	const jeGruppe = $derived(JE_GRUPPE.includes(rolle) && !fuerKind);
	let kind = $state('');
	const gruppeVon = (k: EchtesKind) => k.gruppen.find((g) => gruppenname(g)) ?? '';
	const kinderWahl = $derived(
		kinder
			.filter(gruppeVon)
			.map((k) => ({ wert: k.id, text: `${kindName(k)}, ${gruppenname(gruppeVon(k))}` }))
	);
	let fuer = $state('');
	let codeGruppe = $state('');
	const codeFuer = $derived(codeGruppe || gruppenWahl[0]?.wert || '');

	type Ergebnis = { titel: string; code?: string; link: string; bis: number; einmal: boolean };
	let ergebnis = $state<Ergebnis>();
	let fehler = $state<{ link?: string; code?: string }>({});
	const tag = (ms: number) =>
		new Date(ms).toLocaleDateString('de-AT', { day: 'numeric', month: 'long', year: 'numeric' });
	const zuLink = (code: string) =>
		einladungsLink(new URL(resolve('/einladung'), location.href).href, code);

	async function linkErstellen(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		const k = fuerKind ? kinder.find((x) => x.id === kind) : undefined;
		if (fuerKind && !k) {
			fehler = { link: 'Bitte wähle, um welches Kind es geht.' };
			return;
		}
		beschaeftigt = true;
		const g = k ? gruppeVon(k) : jeGruppe ? gewaehlt : '';
		const e = await einladen(rolle, g, fuer.trim(), k?.id);
		fehler = {};
		if (e.art === 'ok') {
			ergebnis = {
				titel: `Link für ${fuer.trim() || (k ? `${ROLLE_TEXT[rolle]}: ${kindName(k)}` : rolleText(rolle, gruppenname(g)))}`,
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
</script>

<svelte:head><title>Einladen · Jungschar-Hub</title></svelte:head>

<RueckLink
	href={resolve(sitzung.angemeldet ? '/konto' : '/einloggen')}
	text={sitzung.angemeldet ? 'Konto & Sicherheit' : 'Dein Konto'}
/>
<SeitenKopf titel="Einladen" />

<div class="seite">
	{#if absage}
		<div class="karte">
			<p role="alert">{absage}</p>
			<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
		</div>
	{:else if !daten}
		<Ladegeruest karten={3} />
	{:else}
		{#if !geraet.echt}
			<InfoBox
				>Noch läuft alles zum Testen. Lade vorerst nur dich selbst mit einer zweiten E-Mail-Adresse
				ein, keine Familien.</InfoBox
			>
		{/if}

		{#if daten.anfragen.length}
			<section class="karte" aria-labelledby="t-anfragen">
				<h2 id="t-anfragen">Anfragen</h2>
				<p class="leise">Ohne Antwort werden sie nach {ANFRAGE_TAGE} Tagen gelöscht.</p>
				<AnfragenAmServer {daten} {kinder} {laden} />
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
						{#if ergebnis.einmal && kontoStand.wert?.mail}
							{#key ergebnis.link}<EinladungMail link={ergebnis.link} />{/key}
						{/if}
					</div>
				</div>
			</section>
		{/if}

		{#if !darfAufnehmen}<NichtFreigeschaltet />{/if}
		{#if rollenWahl.length}
			<div class="zwei">
				<section class="karte" aria-labelledby="t-link">
					<h2 id="t-link">Eine Person einladen</h2>
					<p class="leise">Der Link gilt einmal und wirkt sofort.</p>
					<form onsubmit={linkErstellen} novalidate>
						<div class="feld">
							<label for="ein-rolle">Rolle</label>
							<Klappwahl
								id="ein-rolle"
								art="feld"
								wert={rolle}
								optionen={rollenWahl}
								onwahl={(w) => (gewaehlteRolle = w as RollenArt)}
							/>
						</div>
						{#if fuerKind}
							{#if kinderWahl.length}
								<div class="feld">
									<label for="ein-kind">{rolle === 'eltern' ? 'Kind' : 'Mitglied'}</label>
									<Klappwahl
										id="ein-kind"
										art="feld"
										platzhalter="Bitte wählen"
										wert={kind}
										optionen={kinderWahl}
										onwahl={(w) => (kind = w)}
									/>
								</div>
							{:else}
								<p>
									Leg zuerst das Kind unter <a href={resolve('/konto/gruppen')}
										>Gruppen und Kinder</a
									> an, oder nimm den Gruppen-Code.
								</p>
							{/if}
						{/if}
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
					{#if !gruppenWahl.length}
						<p>
							Leg zuerst unter <a href={resolve('/konto/gruppen')}>Gruppen und Kinder</a> eine Gruppe
							an. Danach kannst du auch Familien und Gruppenleitungen einladen.
						</p>
					{:else}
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
					{/if}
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
									>{e.kindname ? `Kind: ${e.kindname}, ` : ''}{e.fuer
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
				{#if kontoVerwaltet()}
					<p>
						Rollen, Admin-Rechte und vergessene Passwörter findest du in der
						<a href={resolve('/leitung/verwaltung')}>Verwaltung</a>.
					</p>
				{:else}
					<KontenAmServer {daten} {laden} />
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
</style>
