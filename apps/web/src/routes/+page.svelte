<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import KindMarke from '#lib/components/KindMarke.svelte';
	import KindAuswahl from '#lib/components/KindAuswahl.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import { aktionen, angemeldeteKinder, anmeldeStatus, statusText } from '#lib/demo/aktionen.ts';
	import {
		eigeneKinder,
		familie,
		istElternKonto,
		kinderFuer,
		meineKinder,
		meineMinis,
		termineFuer
	} from '#lib/demo/familie.svelte.ts';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { gottesdienstVergangen } from '#lib/demo/minis.ts';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo, gelesenInfos } from '#lib/demo/zustand.svelte.ts';
	import {
		dienstAufgaben,
		infoAufgaben,
		kindAufgaben,
		naechsterDienst,
		naechsterTermin,
		type Aufgabe
	} from '#lib/aufgaben.ts';
	import { formatDatumLang, formatTag, formatUhrzeit } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { volljaehrigFuerEltern } from '#lib/verwaltung/hinweise.ts';

	/*
	 * Startseite für Eltern und Jugendliche (Spez. §3, Entwürfe startseite.html
	 * und konten.html): groß nur das Nächste, darunter „Bitte erledigen“ (nur
	 * Pflichten), leiser das Freiwillige. Alles Weitere steht in den Bereichen.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const jugend = $derived(demo.rolle === 'jugend');

	// Kinder, um die es gerade geht (Eltern: Filter der Kinder-Leiste).
	const kinder = $derived(eigeneKinder().filter((k) => !demo.kind || k.id === demo.kind));
	// Volle Kind-Objekte für die Aufgaben zu den eigenen Kindern (Paket 4), gleicher Filter.
	const vollKinder = $derived(meineKinder().filter((k) => !demo.kind || k.id === demo.kind));

	// Als Nächstes: Eltern der nächste Termin der Kinder, Jugendliche der nächste Dienst.
	const termin = $derived(naechsterTermin(termineFuer(demo.termine, demo.rolle, demo.kind), heute));
	const terminKinder = $derived(termin ? kinderFuer(termin, kinder) : []);
	// Jugendliche und Mitglieder: das eigene Kind-Profil.
	const ich = $derived(eigeneKinder()[0]?.vorname ?? '');
	const dienst = $derived(naechsterDienst(demo.dienstplan, ich, heute));

	// Bitte erledigen: nur Pflichten. Dringendes (Notfallkarte, Design-Runde D1)
	// steht ganz vorne, sonst bleibt die Reihenfolge (stabile Sortierung).
	const aufgaben = $derived<Aufgabe[]>(
		[
			...dienstAufgaben(
				demo.dienstplan,
				meineMinis().filter((m) => kinder.some((k) => k.vorname === m)),
				demo.zugesagt,
				demo.tausch,
				heute
			),
			...(jugend
				? []
				: infoAufgaben(
						demo.infos,
						kinder.flatMap((k) => k.gruppen),
						gelesenInfos()
					)),
			...kindAufgaben(vollKinder, istElternKonto(), heute)
		].sort((a, b) => Number(!!b.dringend) - Number(!!a.dringend))
	);
	// Paket 5b Task 7: volljährige eigene Kinder ohne eigenes Konto, nur für Eltern-Konten.
	const volljaehrigeKinder = $derived(
		istElternKonto() ? vollKinder.filter((k) => volljaehrigFuerEltern(k, heute)) : []
	);
	const kinderDerAufgabe = (a: Aufgabe) =>
		a.mini
			? kinder.filter((k) => k.vorname === a.mini)
			: kinder.filter((k) => (k.gruppen as string[]).includes(a.gruppe ?? ''));

	// Freiwillig: Eltern offene Anmeldungen, Jugendliche die Tauschbörse.
	// Nur bei offener Anmeldung und solange noch ein Kind (der Ansicht) nicht
	// angemeldet ist (Review D1), sonst widerspricht es dem Stand der Aktion.
	const offeneAktionen = $derived(
		aktionen.filter(
			(a) =>
				anmeldeStatus(a, heute) !== 'geschlossen' &&
				angemeldeteKinder(
					a.id,
					kinder.map((k) => k.id),
					demo.termine
				).length < kinder.length
		)
	);
	// Wie auf der Minis-Seite: keine Gesuche zu vergangenen Gottesdiensten (Design-Runde D1).
	const gd = (id: string) => demo.dienstplan.find((g) => g.id === id);
	const tauschboerse = $derived(
		demo.tausch.filter((t) => {
			const g = gd(t.gottesdienstId);
			return t.von !== ich && !!g && !gottesdienstVergangen(g, heute);
		})
	);
</script>

<svelte:head><title>Start · Jungschar-Hub</title></svelte:head>

<div class="blatt" aria-hidden="true"></div>

<header class="kopf">
	<div class="zeile">
		<span class="datum">{formatDatumLang(new Date())}</span>
	</div>
	<h1>Hallo, {konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)].name}</h1>
</header>

{#if demo.rolle === 'leitung'}
	<a class="weiter-leitung" href={resolve('/leitung')}>
		<strong>Zum Leitungsraum</strong>
		<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse="1em" /></span>
	</a>
{:else}
	{#if demo.rolle === 'eltern' && familie.kinder.length > 1}
		<div class="kinder"><KindAuswahl /></div>
	{/if}

	<section class="naechstes" aria-labelledby="naechstes-titel">
		{#if jugend}
			{#if dienst}
				<span class="naechstes-meta" id="naechstes-titel"
					>Dein nächster Dienst · {formatTag(dienst.gottesdienst.start)} · {formatUhrzeit(
						dienst.gottesdienst.start
					)}</span
				>
				<h2>{dienst.rolle} · {dienst.gottesdienst.titel}</h2>
				<p>Pfarrkirche · 20 Minuten vorher in der Sakristei</p>
			{:else}
				<span class="naechstes-meta" id="naechstes-titel">Als Nächstes</span>
				<h2>Gerade kein Dienst geplant</h2>
			{/if}
		{:else if termin}
			<span class="naechstes-meta" id="naechstes-titel"
				>Als Nächstes · {formatTag(termin.start)} · {formatUhrzeit(termin.start)}</span
			>
			<h2>{termin.titel}</h2>
			<p>{[termin.ort, termin.hinweis].filter(Boolean).join(' · ')}</p>
			{#if terminKinder.length}
				<span class="fuer">
					{#each terminKinder as kind (kind.id)}<KindMarke {kind} groesse={20} />{/each}
					<span
						>{terminKinder.map((k) => k.vorname).join(', ')} · {gruppenMarke(termin.gruppe)}</span
					>
				</span>
			{/if}
		{:else}
			<span class="naechstes-meta" id="naechstes-titel">Als Nächstes</span>
			<h2>Gerade nichts geplant</h2>
		{/if}
	</section>

	{#if volljaehrigeKinder.length}
		<ul class="volljaehrig" aria-label="Hinweise zu euren Kindern">
			{#each volljaehrigeKinder as kind (kind.id)}
				<li class="volljaehrig-karte">
					{kind.vorname} ist jetzt volljährig. Bitte meldet euch bei der Jungschar-Leitung, damit {kind.vorname}
					ein eigenes Konto bekommt.
				</li>
			{/each}
		</ul>
	{/if}

	<section aria-labelledby="erledigen-titel">
		<h2 class="abschnitt" id="erledigen-titel">
			Bitte erledigen{aufgaben.length ? ` (${aufgaben.length})` : ''}
		</h2>
		{#if aufgaben.length === 0}
			<Leer titel="Alles erledigt" text="Gerade gibt es nichts zu tun." />
		{:else}
			<ul class="liste">
				{#each aufgaben as a (a.id)}
					<li>
						<a class="eintrag" class:dringend={a.dringend} href={resolve(a.pfad as '/')}>
							{#if a.dringend}<span class="punkt" aria-hidden="true"></span>{/if}
							{#each kinderDerAufgabe(a) as kind (kind.id)}<KindMarke {kind} groesse={30} />{/each}
							<span class="eintrag-text">
								<strong>{a.text}</strong>
								<span>{a.unter}</span>
							</span>
							<span class="pfeil" aria-hidden="true"
								><Icon name="chevron-right" groesse="1em" /></span
							>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	{#if jugend}
		<section aria-labelledby="freiwillig-titel">
			<h2 class="abschnitt leise" id="freiwillig-titel">Tauschbörse</h2>
			{#if tauschboerse.length === 0}
				<p class="still">Gerade sucht niemand eine Vertretung.</p>
			{:else}
				<ul class="liste">
					{#each tauschboerse as t (t.id)}
						{@const g = gd(t.gottesdienstId)}
						<li>
							<a class="eintrag freiwillig" href={resolve('/minis')}>
								<span class="eintrag-text">
									<strong>{t.von} sucht eine Vertretung</strong>
									<span>{g ? formatTag(g.start) : ''} · {t.rolle}</span>
								</span>
								<span class="pfeil" aria-hidden="true"
									><Icon name="chevron-right" groesse="1em" /></span
								>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{:else if offeneAktionen.length}
		<section aria-labelledby="freiwillig-titel">
			<h2 class="abschnitt leise" id="freiwillig-titel">Freiwillig · könnte euch interessieren</h2>
			<ul class="liste">
				{#each offeneAktionen as a (a.id)}
					<li>
						<a class="eintrag freiwillig" href={resolve('/aktionen/[id]', { id: a.id })}>
							<span class="eintrag-text">
								<strong>{a.titel}</strong>
								<span>{statusText[anmeldeStatus(a, heute)]} bis {a.anmeldeschlussText}</span>
							</span>
							<span class="pfeil" aria-hidden="true"
								><Icon name="chevron-right" groesse="1em" /></span
							>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<a class="kalender-link" href={resolve('/kalender')}
		>Alle Termine im Kalender <Icon name="chevron-right" groesse="1em" /></a
	>
{/if}

<style>
	.volljaehrig {
		list-style: none;
		margin: var(--abstand-4) 0 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.volljaehrig-karte {
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
		font-size: 15px;
		line-height: 1.5;
	}
	.blatt {
		position: fixed;
		top: -100px;
		right: -80px;
		width: 280px;
		height: 250px;
		border-radius: 58% 42% 55% 45% / 50% 60% 40% 50%;
		background: var(--akzent-hell);
		z-index: -1;
	}
	.kopf {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding-bottom: var(--abstand-3);
	}
	.zeile {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--abstand-3);
	}
	.datum {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(30px, 6vw, 40px);
		line-height: 1.1;
	}
	.kinder {
		margin-bottom: var(--abstand-4);
	}
	section {
		max-width: 760px;
	}
	.naechstes {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: var(--abstand-4);
		border-radius: var(--radius-blatt-a);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.naechstes-meta {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--akzent-hell);
	}
	.naechstes h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 28px;
		line-height: 1.15;
	}
	.naechstes p {
		margin: 0;
		color: var(--akzent-hell);
	}
	.fuer {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		margin-top: var(--abstand-2);
		padding: var(--abstand-1) var(--abstand-3) var(--abstand-1) var(--abstand-1);
		border-radius: var(--radius-pille);
		background: rgba(255, 255, 255, 0.16);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.abschnitt {
		margin: var(--abstand-5) 0 var(--abstand-2);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text);
	}
	.abschnitt.leise {
		color: var(--text-leise);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.eintrag {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 60px;
		padding: var(--abstand-2) var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		color: var(--text);
		text-decoration: none;
	}
	/* Dringend wie in der Leitung (gelber Punkt mit Ring), Design-Runde D1. */
	.punkt {
		width: 10px;
		height: 10px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--farbe-gelb);
		box-shadow: 0 0 0 3px var(--farbe-ocker-hell);
	}
	.eintrag:hover {
		box-shadow: inset 0 0 0 2px var(--akzent-hell);
	}
	/* Freiwilliges leiser: gestrichelt statt Fläche (Entwurf konten.html). */
	.eintrag.freiwillig {
		background: transparent;
		border: 1.5px dashed var(--farbe-linie);
	}
	.eintrag-text {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.eintrag-text span {
		font-size: 14px;
		color: var(--text-leise);
	}
	.pfeil {
		color: var(--akzent);
		font-size: 22px;
		line-height: 1;
	}
	.still {
		margin: 0;
		color: var(--text-leise);
	}
	.kalender-link {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		margin-top: var(--abstand-4);
		font-weight: 700;
		color: var(--akzent);
	}
	.weiter-leitung {
		display: flex;
		align-items: center;
		justify-content: space-between;
		max-width: 760px;
		min-height: 64px;
		padding: var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-mittel);
		background: var(--navigation);
		color: var(--akzent-text);
		text-decoration: none;
	}
	.weiter-leitung .pfeil {
		color: var(--hinweis);
	}
</style>
