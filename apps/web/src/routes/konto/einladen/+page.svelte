<script lang="ts">
	import { geraet } from '#lib/testraum/art.ts';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Bestaetigen from '#lib/components/konto/Bestaetigen.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import QrCode from '#lib/components/QrCode.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { kopieren } from '#lib/kopieren.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		adminSetzen,
		anfrageBeantworten,
		einladen,
		einladungsLink,
		gruppenCodeErstellen,
		JE_GRUPPE,
		kontoEntfernen,
		passwortLink,
		LEITUNG,
		ROLLE_TEXT,
		rolleText,
		uebersichtHolen,
		zurueckziehen,
		type Uebersicht
	} from '#lib/testraum/einladungen.ts';
	import { ablaufText, ANFRAGE_TAGE, zumSelbenKind } from '#lib/testraum/anfragen.ts';
	import { kinderHolen, name as kindName, type EchtesKind } from '#lib/testraum/kinder.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { alterAm } from '#lib/verwaltung/stammblatt.ts';
	import { sitzung } from '#lib/demo/sitzung.svelte.ts';
	import {
		fehlerText,
		nachweiseHolen,
		type Nachweise,
		type RollenArt
	} from '#lib/testraum/konto.ts';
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
		if (e.art !== 'ok') return;
		const k = await kinderHolen();
		if (k.art === 'ok') kinder = k.daten.kinder.filter((x) => x.leitung && x.status === 'aktiv');
		else absage = fehlerText(k);
	}
	let kinder = $state<EchtesKind[]>([]);
	onMount(async () => {
		await laden();
		// Von der Seite „Gruppen und Kinder“: gleich für dieses Kind.
		const id = new URLSearchParams(location.search).get('kind');
		if (kinder.some((k) => k.id === id)) kind = id!;
	});

	const gruppenname = (id: string) => daten?.gruppen.find((g) => g.id === id)?.name ?? '';
	const gruppenWahl = $derived((daten?.gruppen ?? []).map((g) => ({ wert: g.id, text: g.name })));
	const rollenWahl = $derived(
		(['eltern', 'jugend', 'gl', 'verantwortlich', 'minis'] as const)
			.filter((r) => daten?.admin || !LEITUNG.includes(r))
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

	type Anfrage = Uebersicht['anfragen'][number];
	const wer = (a: Anfrage) => `${a.vorname} ${a.nachname}`.trim();
	const heute = tagSchluessel(new Date());
	const alter = (a: Anfrage) => (a.geburtsdatum ? alterAm(a.geburtsdatum, heute) : undefined);
	const geboren = (tag: string) =>
		new Date(`${tag}T12:00`).toLocaleDateString('de-AT', {
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
	let bestaetigen = $state<Anfrage>();
	let bestaetigenOffen = $state(false);
	let zuKind = $state('');
	/** Die Leitung kennt das Kind schon mit einem anderen Geburtsdatum. */
	const anderesDatum = $derived(
		bestaetigen?.geburtsdatum
			? kinder.find(
					(k) => k.id === zuKind && k.geburtsdatum && k.geburtsdatum !== bestaetigen!.geburtsdatum
				)?.geburtsdatum
			: undefined
	);
	/** Bestätigen verbindet das Konto mit einem Kind: neu anlegen oder ausdrücklich eines wählen. */
	const NEU = 'neu';
	const ausGruppe = $derived(
		kinder.filter((k) => bestaetigen && k.gruppen.includes(bestaetigen.gruppe))
	);
	const weitereZu = $derived(
		bestaetigen && daten ? zumSelbenKind(bestaetigen, daten.anfragen) : []
	);
	const gleicherName = (a: Anfrage) =>
		kinder.some((k) => k.gruppen.includes(a.gruppe) && klein(kindName(k)) === klein(wer(a)));
	function bestaetigenOeffnen(a: Anfrage) {
		bestaetigen = a;
		// Gibt es den Namen schon, wählt die Leitung selbst: Die Verknüpfung öffnet die Notfallkarte.
		zuKind = wer(a) && !gleicherName(a) ? NEU : '';
		bestaetigenOffen = true;
	}
	async function bestaetigenSenden() {
		if (!bestaetigen) return;
		if (!zuKind) return 'Bitte wähle, um welches Kind es geht.';
		const e = await anfrageBeantworten(bestaetigen.id, true, zuKind === NEU ? undefined : zuKind);
		if (e.art !== 'ok') return fehlerText(e);
		melden('Bestätigt.');
		await laden();
	}

	let ablehnen = $state<Anfrage>();
	let ablehnenOffen = $state(false);

	const HOECHSTENS = 60;
	let suche = $state('');
	const klein = (t: string) => t.toLocaleLowerCase('de');
	const treffer = $derived(
		(daten?.konten ?? []).filter((k) => klein(`${k.name} ${k.email}`).includes(klein(suche.trim())))
	);

	/* Konto löschen oder Link für ein vergessenes Passwort: beides nur mit eigener Bestätigung. */
	let ziel = $state<Uebersicht['konten'][number]>();
	let was = $state<'loeschen' | 'link' | 'admin' | 'admin-weg'>('loeschen');
	const TITEL = {
		loeschen: 'Konto löschen',
		link: 'Link für ein neues Passwort',
		admin: 'Zum Admin machen',
		'admin-weg': 'Admin-Rechte entziehen'
	};
	const KNOPF = {
		loeschen: 'Löschen',
		link: 'Link erstellen',
		admin: 'Zum Admin machen',
		'admin-weg': 'Entziehen'
	};
	const istAdmin = (k: Uebersicht['konten'][number]) => k.rollen.some((r) => r.art === 'admin');
	const istLeitung = (k: Uebersicht['konten'][number]) =>
		k.rollen.some((r) => LEITUNG.includes(r.art));
	let dialog = $state<HTMLDialogElement>();
	let bestaetigung = $state<Bestaetigen>();
	let nachweise = $state<Nachweise | null>(null);
	let neuerLink = $state<{ link: string; bis: number }>();
	const zeit = (ms: number) =>
		new Date(ms).toLocaleString('de-AT', {
			day: 'numeric',
			month: 'long',
			hour: '2-digit',
			minute: '2-digit'
		});
	async function oeffnen(k: Uebersicht['konten'][number], w: typeof was) {
		if (beschaeftigt) return;
		beschaeftigt = true;
		nachweise = await nachweiseHolen();
		beschaeftigt = false;
		if (!nachweise) {
			melden('Das geht gerade nicht. Prüfe deine Verbindung oder logg dich neu ein.');
			return;
		}
		ziel = k;
		was = w;
		dialog?.showModal();
	}
	async function ausfuehren(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt || !ziel || !server.konto) return;
		beschaeftigt = true;
		const beweis = await bestaetigung?.holen();
		if (beweis && was === 'link') {
			const e = await passwortLink(ziel.id, server.konto, beweis);
			if (e.art === 'ok') {
				const seite = new URL(resolve('/neues-passwort'), location.href).href;
				neuerLink = { link: einladungsLink(seite, e.daten.code), bis: e.daten.bis };
			} else bestaetigung?.absage(e);
		} else if (beweis && was !== 'loeschen') {
			const an = was === 'admin';
			const e = await adminSetzen(ziel.id, an, server.konto, beweis);
			if (e.art === 'ok') {
				dialog?.close();
				melden(an ? `${ziel.name} ist jetzt Admin.` : 'Admin-Rechte entzogen.');
				await laden();
			} else bestaetigung?.absage(e);
		} else if (beweis) {
			const e = await kontoEntfernen(ziel.id, server.konto, beweis);
			if (e.art === 'ok') {
				dialog?.close();
				melden('Konto gelöscht.');
				await laden();
			} else bestaetigung?.absage(e);
		}
		beschaeftigt = false;
	}
</script>

<svelte:head><title>Einladen · Jungschar-Hub</title></svelte:head>

<RueckLink
	href={resolve(sitzung.angemeldet ? '/konto' : '/einloggen')}
	text={sitzung.angemeldet ? 'Konto & Sicherheit' : 'Dein Konto'}
/>
<SeitenKopf titel="Einladen" untertitel="Neue Konten für Familien und Leitung." />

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
				<ul class="liste">
					{#each daten.anfragen as a (a.id)}
						{@const weitere = zumSelbenKind(a, daten.anfragen)}
						{@const ablauf = ablaufText(a.erstellt)}
						<li>
							<div class="inhalt">
								<strong>{a.name}</strong>
								<span class="leise">{a.email}</span>
								<span class="leise"
									>{a.art === 'eltern' && wer(a) ? `Elternteil von ${wer(a)}` : ROLLE_TEXT[a.art]}, {gruppenname(
										a.gruppe
									)}{a.geburtsdatum ? `, ${alter(a)} Jahre` : ''}</span
								>
								{#if weitere.length}
									<span class="auch"
										><Icon name="users" groesse={16} /> Auch angefragt von {weitere
											.map((x) => x.name)
											.join(', ')}</span
									>
								{/if}
								{#if ablauf}
									<span class="auch"><Icon name="clock" groesse={16} /> {ablauf}</span>
								{/if}
							</div>
							<div class="knoepfe">
								<Knopf
									aria-label="Ablehnen: {a.name}{wer(a) ? ` für ${wer(a)}` : ''}"
									onclick={() => {
										ablehnen = a;
										ablehnenOffen = true;
									}}>Ablehnen</Knopf
								>
								<Knopf
									variante="haupt"
									aria-label="Bestätigen: {a.name}{wer(a) ? ` für ${wer(a)}` : ''}"
									onclick={() => bestaetigenOeffnen(a)}>Bestätigen</Knopf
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
									>{[
										...k.rollen.map((r) => rolleText(r.art, gruppenname(r.gruppe))),
										...(k.kinder.length ? [`Verbunden mit ${k.kinder.join(', ')}`] : [])
									].join(' · ') || 'Noch keine Rolle'}</span
								>
								{#if istLeitung(k) && !istAdmin(k) && !k.geschuetzt}
									<span class="leise"
										>Kann Admin werden, sobald ein Passkey oder die Code-App eingerichtet ist.</span
									>
								{/if}
							</div>
							{#if !k.testkonto && !k.ich}
								<div class="knoepfe">
									{#if istAdmin(k)}
										<Knopf
											aria-label="Admin-Rechte entziehen: {k.name}"
											onclick={() => void oeffnen(k, 'admin-weg')}>Admin-Rechte entziehen</Knopf
										>
									{:else if istLeitung(k) && k.geschuetzt}
										<Knopf
											aria-label="Zum Admin machen: {k.name}"
											onclick={() => void oeffnen(k, 'admin')}>Zum Admin machen</Knopf
										>
									{/if}
									<Knopf
										aria-label="Passwort vergessen: {k.name}"
										onclick={() => void oeffnen(k, 'link')}>Passwort vergessen</Knopf
									>
									<Knopf
										variante="gefahr"
										aria-label="Löschen: {k.name}"
										onclick={() => void oeffnen(k, 'loeschen')}>Löschen</Knopf
									>
								</div>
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
	Hat {ablehnen?.name} sonst keine Rolle und kein verbundenes Kind, wird das Konto gleich gelöscht.
</Bestaetigung>

<Bestaetigung
	bind:offen={bestaetigenOffen}
	titel="Anfrage bestätigen"
	bestaetigenText="Bestätigen"
	absenden={bestaetigenSenden}
>
	{#if bestaetigen}
		<div class="waehlen">
			<p>
				<strong>{bestaetigen.name}</strong> sieht danach {bestaetigen.art === 'eltern'
					? 'Daten und Notfallkarte des Kindes'
					: 'die eigenen Daten und die eigene Notfallkarte'}. Bestätige nur, wenn du die Person
				kennst.
			</p>
			<div class="feld">
				<label for="zu-kind">{bestaetigen.art === 'eltern' ? 'Kind' : 'Mitglied'}</label>
				<Klappwahl
					id="zu-kind"
					art="feld"
					platzhalter="Bitte wählen"
					wert={zuKind}
					optionen={[
						...(wer(bestaetigen) ? [{ wert: NEU, text: `Neu anlegen: ${wer(bestaetigen)}` }] : []),
						...ausGruppe.map((k) => ({ wert: k.id, text: `Gibt es schon: ${kindName(k)}` }))
					]}
					onwahl={(w) => (zuKind = w)}
				/>
			</div>
			{#if bestaetigen.geburtsdatum}
				<p>
					Geboren am {geboren(bestaetigen.geburtsdatum)}, also {alter(bestaetigen)} Jahre. Das hat die
					Person selbst angegeben.
					{#if (alter(bestaetigen) ?? 0) >= 18 && !anderesDatum}Ab 18 entscheidet sie allein,
						verbundene Eltern sehen dann nichts mehr.{/if}
				</p>
			{/if}
			{#if anderesDatum}
				<p class="warnung">
					Bei diesem Mitglied steht der {geboren(anderesDatum)}. Das bleibt so. Frag im Zweifel
					nach.
				</p>
			{/if}
			{#if weitereZu.length}
				<p class="leise">
					Zu diesem Namen gibt es noch eine Anfrage von {weitereZu.map((x) => x.name).join(', ')}.
					Ist es dasselbe Kind, wähl es dort danach unter „Gibt es schon“ aus.
				</p>
			{/if}
			{#if gleicherName(bestaetigen)}
				<p class="leise">Diesen Namen gibt es in der Gruppe schon. Ist es dieselbe Person?</p>
			{/if}
		</div>
	{/if}
</Bestaetigung>

<dialog
	bind:this={dialog}
	aria-labelledby="t-konto"
	onclose={() => {
		ziel = neuerLink = undefined;
	}}
>
	{#if ziel}
		<form class="blatt" onsubmit={ausfuehren} novalidate>
			<h2 id="t-konto">{TITEL[was]}</h2>
			{#if neuerLink}
				<p>
					Schick den Link nur <strong>{ziel.name}</strong> selbst. Er gilt einmal, bis
					{zeit(neuerLink.bis)} Uhr. Du siehst ihn nur jetzt.
				</p>
				<div class="qr mitte"><QrCode text={neuerLink.link} name="QR-Code zum Link" /></div>
				<code>{neuerLink.link}</code>
				<div class="knoepfe">
					<Knopf onclick={() => dialog?.close()}>Fertig</Knopf>
					<Knopf variante="haupt" onclick={() => void kopieren(neuerLink!.link, 'Link kopiert.')}
						>Link kopieren</Knopf
					>
				</div>
			{:else}
				{#if was === 'link'}
					<p>
						Damit setzt <strong>{ziel.name}</strong> das vergessene Passwort selbst neu. Ein älterer Link
						gilt dann nicht mehr. Erstell ihn nur, wenn du sicher bist, dass die Person selbst gefragt
						hat.
					</p>
				{:else if was === 'admin'}
					<p>
						<strong>{ziel.name}</strong> darf danach alles, was du darfst: alle Daten sehen, Leitung einladen,
						Konten löschen und auch dir die Admin-Rechte nehmen. So könnt ihr einander helfen, wenn jemand
						das Passwort vergisst.
					</p>
				{:else if was === 'admin-weg'}
					<p>
						<strong>{ziel.name}</strong> ist danach kein Admin mehr. Andere Rollen bleiben.
					</p>
				{:else}
					<p>
						Das Konto von <strong>{ziel.name}</strong> wird endgültig gelöscht und auf allen Geräten ausgeloggt.
						Zum Zurückkommen braucht es eine neue Einladung.
					</p>
				{/if}
				<Bestaetigen
					bind:this={bestaetigung}
					email={server.konto ?? ''}
					aktion={was === 'link'
						? 'passwort-link'
						: was === 'loeschen'
							? 'konto-loeschen'
							: 'admin-rolle'}
					passkeys={nachweise?.passkeys}
					mitCode={nachweise?.aktiv}
				/>
				<div class="knoepfe">
					<Knopf onclick={() => dialog?.close()}>Abbrechen</Knopf>
					<Knopf
						variante={was === 'link' || was === 'admin' ? 'haupt' : 'gefahr'}
						type="submit"
						disabled={beschaeftigt}>{beschaeftigt ? 'Einen Moment …' : KNOPF[was]}</Knopf
					>
				</div>
			{/if}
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
	.auch {
		display: flex;
		align-items: flex-start;
		gap: 6px;
		font-size: var(--text-mittel);
		font-weight: 700;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}
	.auch :global(svg) {
		flex: none;
		margin-top: 0.2em;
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
	.warnung {
		color: var(--warnung);
		font-weight: 700;
	}
	.waehlen {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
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
	.mitte {
		align-self: center;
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
