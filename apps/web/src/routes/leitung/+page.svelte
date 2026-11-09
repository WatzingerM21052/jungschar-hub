<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import TerminZeile from '#lib/components/TerminZeile.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import UebergabeHinweis from '#lib/components/verwaltung/UebergabeHinweis.svelte';
	import { infoAufgaben, kindAufgaben, type Aufgabe } from '#lib/aufgaben.ts';
	import { aktionen as alleAktionen } from '#lib/demo/aktionen.ts';
	import { kontoSicht } from '#lib/demo/bereich.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo, gelesenInfos, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, mehrzahl } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { leitungsraumAufgaben } from '#lib/demo/aufgabenJetzt.svelte.ts';
	import { ich, kinderDerGruppe, sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import {
		sichtbarerPapierkorb,
		verwaltungAnfragenAnzahl
	} from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { laufendeUebergabeFuerAdmin } from '#lib/demo/uebergabeAktionen.svelte.ts';
	import {
		istVerwaltung,
		leitungsWerkzeuge,
		type LeitungsWerkzeug
	} from '#lib/verwaltung/rechte.ts';
	import { istKindVonPerson } from '#lib/verwaltung/doppelrolle.ts';
	import { alterText } from '#lib/verwaltung/modell.ts';
	import type { NavEintrag } from '#lib/navigation.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import {
		anwesenheitOffen,
		freieDienste,
		offeneAnmeldungen,
		termineDerWoche,
		wartendeTausche
	} from '#lib/leitung.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));

	const woche = $derived(termineDerWoche(demo.termine, heute));
	const frei = $derived(freieDienste(demo.dienstplan, heute));
	const wartend = $derived(wartendeTausche(demo.tausch));
	const anmeldungen = offeneAnmeldungen(alleAktionen, heute);
	const gruppenListe = $derived(sichtbareGruppen());
	const gruppe = $derived(gruppenListe[0]);
	const anzahlKinder = $derived(
		gruppenListe.reduce((summe, g) => summe + kinderDerGruppe(g.id).length, 0)
	);
	const offenSichtbar = $derived(
		anwesenheitOffen(
			demo.termine,
			demo.anwesenheit,
			gruppenListe.map((g) => g.id),
			heute
		).length
	);

	// Verantwortliche und Admin (Paket 5a): Datenschutz-Erklärung im ⓘ.
	const verwaltung = $derived(istVerwaltung(ich()));

	// Paket 7: Admins sehen den laufenden Antrag auf Admin-Übergabe oben.
	const uebergabeLaufend = $derived(laufendeUebergabeFuerAdmin());

	// Bitte erledigen: gemeinsame Quelle mit Startseite und Glocke (Rework P5).
	const liste = $derived(leitungsraumAufgaben(heute));

	/*
	 * GL zugleich Elternteil (Entscheidung 30.10.): ein eigener Abschnitt
	 * „Meine Kinder“ mit den Familien-Aufgaben, eigener Überschrift und eigener
	 * Zahl, nicht Teil von „Bitte erledigen“. Die Wege führen in den
	 * Familienbereich, wo die Person als Elternteil handelt.
	 */
	const mitKindern = $derived(!!kontoSicht().elternKonto);
	const meineKinderVoll = $derived(
		mitKindern ? demo.kinder.filter((k) => istKindVonPerson(k, demo.ichId, demo.konten)) : []
	);
	// Dringendes (Notfallkarte, Design-Runde D1) zuerst, sonst gleiche Reihenfolge.
	const kinderAufgaben = $derived<Aufgabe[]>(
		[
			...infoAufgaben(
				demo.infos,
				meineKinderVoll.flatMap((k) => k.gruppen),
				gelesenInfos()
			),
			...kindAufgaben(meineKinderVoll, true, heute)
		].sort((a, b) => Number(!!b.dringend) - Number(!!a.dringend))
	);

	// Die Bereiche des Leitungsraums: je eine Karte mit dem aktuellen Stand und
	// Schnellwegen. Keine zweite Navigationsleiste (Wunsch vom 16.10.2026).
	type Bereich = {
		id: string;
		titel: string;
		pfad: string;
		icon: NavEintrag['icon'];
		ton: string;
		stand: string;
		schnell?: { text: string; pfad: string }[];
	};
	// Verwaltung (Paket 5a): nur für Verantwortliche und Admin.
	// Dieselbe Zahl wie auf `/organisation` (Fix-Runde 1, I1).
	const anfragenAnzahl = $derived(verwaltungAnfragenAnzahl(heute));
	const papierkorbAnzahl = $derived(sichtbarerPapierkorb(heute).length);
	const verwaltungStand = $derived(
		anfragenAnzahl > 0
			? `${mehrzahl(anfragenAnzahl, 'Anfrage', 'Anfragen')} · ${papierkorbAnzahl} im Papierkorb`
			: 'Keine offenen Anfragen'
	);

	// Rework P2: Welche Karten erscheinen, regelt `leitungsWerkzeuge` (dieselbe Regel
	// wie Menü → Organisation); hier werden alle gebaut und danach gefiltert.
	const werkzeuge = $derived(leitungsWerkzeuge(ich()));
	const bereiche = $derived<Bereich[]>(
		(<Bereich[]>[
			{
				id: 'gruppe',
				titel:
					gruppenListe.length === 1
						? `Gruppe ${gruppe.name}`
						: gruppenListe.length === 0
							? 'Gruppe'
							: 'Gruppen',
				pfad: '/leitung/gruppe',
				icon: 'gruppen',
				ton: 'var(--farbe-petrol-500)',
				// Ohne Gruppe (z. B. GL aus der letzten Gruppe genommen): kein Kinder-Stand.
				stand:
					gruppenListe.length === 0
						? 'Noch keine Gruppe'
						: offenSichtbar > 0
							? `${mehrzahl(anzahlKinder, 'Kind', 'Kinder')} · Anwesenheit offen`
							: `${mehrzahl(anzahlKinder, 'Kind', 'Kinder')} · alles eingetragen`,
				schnell:
					gruppenListe.length && !glRechtFehlt('abzeichen')
						? [{ text: 'Abzeichen vergeben', pfad: '/leitung/gruppe#abzeichen' }]
						: undefined
			},
			{
				id: 'planen',
				titel: 'Planen',
				pfad: '/leitung/planen',
				icon: 'clipboard-list',
				ton: 'var(--farbe-ocker)',
				stand: `${mehrzahl(woche.length, 'Termin', 'Termine')} in den nächsten 7 Tagen`,
				schnell: glRechtFehlt('planen')
					? undefined
					: [{ text: 'Info an die Gruppe', pfad: '/leitung/planen#infos' }]
			},
			{
				id: 'minis',
				titel: wortschatz.minisDienstplan.name,
				pfad: '/leitung/minis',
				icon: 'dienstplan',
				ton: 'var(--farbe-gelb)',
				stand: `${mehrzahl(frei.length, 'Dienst', 'Dienste')} frei · ${mehrzahl(wartend.length, 'Tausch', 'Tausche')} zu bestätigen`
			},
			{
				id: 'aktionen',
				titel: wortschatz.aktionen.name,
				pfad: '/leitung/aktionen',
				icon: 'chef-hat',
				ton: 'var(--farbe-wappen-gruen)',
				stand: `${mehrzahl(anmeldungen, 'Anmeldung', 'Anmeldungen')} zu offenen Aktionen`
			},
			{
				id: 'verwaltung',
				titel: 'Verwaltung',
				pfad: '/leitung/verwaltung',
				icon: 'folder-cog',
				ton: 'var(--farbe-petrol-700)',
				stand: verwaltungStand,
				schnell: [{ text: 'Anfragen bearbeiten', pfad: '/leitung/verwaltung#anfragen' }]
			}
		]).filter((b) => werkzeuge.includes(b.id as LeitungsWerkzeug))
	);
</script>

<svelte:head><title>Leitung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Leitungsraum"
	untertitel={gruppenListe.length === 1
		? `Gruppe ${gruppe.name} · ${alterText(gruppe)}`
		: gruppenListe.length === 0
			? 'Noch keine Gruppe'
			: `${gruppenListe.length} Gruppen`}
>
	<!-- Design-Runde B2 (L-09): der Datenschutz-Kasten steht im ⓘ, passend zur Rolle. -->
	{#snippet info()}
		<Erklaerung begriff={verwaltung ? 'leitungDatenschutzVerwaltung' : 'leitungDatenschutz'} />
	{/snippet}
</SeitenKopf>

{#if uebergabeLaufend}
	{#key uebergabeLaufend.id}
		<UebergabeHinweis antrag={uebergabeLaufend} stichtag={heute} />
	{/key}
{/if}

<section class="erledigen" aria-labelledby="aufgaben-titel">
	<h2 id="aufgaben-titel">Bitte erledigen{liste.length ? ` (${liste.length})` : ''}</h2>
	{#if liste.length === 0}
		<Leer titel="Alles erledigt" text="Gerade wartet nichts auf euch." />
	{:else}
		<ul class="aufgaben">
			{#each liste as a (a.id)}
				<li>
					<a href={resolve(a.pfad as '/')} class="aufgabe" class:dringend={a.dringend}>
						<span class="punkt" aria-hidden="true"></span>
						<span class="aufgabe-text">{a.text}</span>
						<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse="1em" /></span
						>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</section>

{#if mitKindern}
	<section class="meine-kinder" aria-labelledby="meine-kinder-titel">
		<h2 id="meine-kinder-titel">
			Meine Kinder{kinderAufgaben.length ? ` (${kinderAufgaben.length})` : ''}
		</h2>
		{#if kinderAufgaben.length === 0}
			<p class="nichts">Bei deinen Kindern ist gerade nichts zu erledigen.</p>
		{:else}
			<ul class="aufgaben">
				{#each kinderAufgaben as a (a.id)}
					<li>
						<a href={resolve(a.pfad as '/')} class="aufgabe" class:dringend={a.dringend}>
							<span class="punkt" aria-hidden="true"></span>
							<span class="aufgabe-text">{a.text}</span>
							<span class="pfeil" aria-hidden="true"
								><Icon name="chevron-right" groesse="1em" /></span
							>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
		<a class="alle-kinder" href={resolve('/mehr/kinder')}
			>Alle Infos zu deinen Kindern <Icon name="chevron-right" groesse="1em" /></a
		>
	</section>
{/if}

<section class="bereiche-abschnitt" aria-labelledby="bereiche-titel">
	<h2 id="bereiche-titel">Deine Bereiche</h2>
	<ul class="bereiche">
		{#each bereiche as b (b.id)}
			<li class="bereich" style="--ton: {b.ton}">
				<a href={resolve(b.pfad as '/')} class="bereich-haupt">
					<span class="symbol" aria-hidden="true"><Icon name={b.icon} groesse={26} /></span>
					<span class="bereich-text">
						<strong>{b.titel}</strong>
						<span>{b.stand}</span>
					</span>
					<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse="1em" /></span>
				</a>
				{#if b.schnell}
					<div class="schnell">
						{#each b.schnell as s (s.pfad)}
							<a href={resolve(s.pfad as '/')}>{s.text}</a>
						{/each}
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</section>

<section class="woche-abschnitt" aria-labelledby="woche-titel">
	<h2 id="woche-titel">Die nächsten 7 Tage</h2>
	{#if woche.length === 0}
		<Leer titel="Keine Termine" />
	{:else}
		<div class="woche">
			{#each woche as termin (termin.id)}
				<div class="mit-tag">
					<span class="tag">{formatTag(termin.start)}</span>
					<ul><TerminZeile {termin} nurGruppe /></ul>
				</div>
			{/each}
		</div>
	{/if}
</section>

<style>
	section {
		padding-top: var(--abstand-5);
	}
	.erledigen {
		padding-top: var(--abstand-1);
	}
	.bereiche {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-2);
	}
	.bereich {
		display: flex;
		flex-direction: column;
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		border-top: 4px solid var(--ton);
		overflow: hidden;
	}
	.bereich-haupt {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 76px;
		padding: var(--abstand-4);
		color: var(--text);
		text-decoration: none;
	}
	.bereich-haupt:hover {
		background: color-mix(in srgb, var(--ton) 8%, var(--flaeche));
	}
	.symbol {
		width: 50px;
		height: 50px;
		flex-shrink: 0;
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--ton) 18%, var(--flaeche));
		color: var(--navigation);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.bereich-text {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.bereich-text strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	.bereich-text span {
		font-size: 14px;
		color: var(--text-leise);
	}
	.schnell {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-4);
		padding: 0 var(--abstand-4) var(--abstand-3) 80px;
	}
	.nichts {
		margin: 0;
		color: var(--text-leise);
	}
	.alle-kinder {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		margin-top: var(--abstand-1);
		font-weight: 700;
		color: var(--akzent);
		text-underline-offset: 3px;
	}
	.schnell a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 14px;
		font-weight: 700;
		color: var(--akzent);
		text-underline-offset: 3px;
	}
	h2 {
		margin: 0 0 var(--abstand-2);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.aufgaben {
		display: grid;
		gap: var(--abstand-2);
	}
	.aufgabe {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: var(--abstand-3) var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		color: var(--text);
		text-decoration: none;
		font-weight: 700;
	}
	.punkt {
		width: 10px;
		height: 10px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--akzent);
	}
	.dringend .punkt {
		background: var(--farbe-gelb);
		box-shadow: 0 0 0 3px var(--farbe-ocker-hell);
	}
	.aufgabe-text {
		flex: 1;
	}
	.pfeil {
		color: var(--akzent);
	}
	.woche {
		display: grid;
		gap: var(--abstand-2);
	}
	.mit-tag {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.tag {
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
		padding-left: var(--abstand-1);
	}
	@media (min-width: 960px) {
		.bereiche {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: var(--abstand-4);
		}
	}
</style>
