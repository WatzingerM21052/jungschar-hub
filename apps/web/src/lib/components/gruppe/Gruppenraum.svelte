<script lang="ts">
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import { asset, resolve } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import TerminDetail from '#lib/components/kalender/TerminDetail.svelte';
	import { kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { demo, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import { arbeitsjahrBeginn } from '#lib/gruppe/anwesenheitJahr.ts';
	import {
		geburtstageBald,
		letzteStunden,
		naechsteStunde,
		stundeOhneAnwesenheit,
		zeitstreifen
	} from '#lib/gruppe/ueberblick.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';

	/*
	 * Überblick der Gruppe als Lagebild (Entwurf 5.12., User: „Überblick
	 * entdoppeln“): Er zeigt, was ansteht, und führt in die Reiter. Keine
	 * Liste, die ein Reiter schon hat (die Kinderliste steht unter „Kinder“,
	 * die Punkte unter „Anwesenheit“, die Abzeichen unter „Abzeichen“).
	 *
	 * - Stundenkarte: nächste Gruppenstunde mit Szene, darin die nächsten zwei
	 *   Wochen als Tagesleiste (Termin öffnet die Details, dort auch Absagen).
	 * - Gerade wichtig: nur wenn etwas ansteht, je Zeile ein Handlungswort.
	 * - Vier Kacheln als Wegweiser, je eine Zahl mit kleiner Grafik.
	 * - Zuletzt in der Gruppe: drei jüngste Ereignisse aus vorhandenen Daten
	 *   (Anwesenheit, Abzeichen, Aufnahmen), Kinder nur mit Vorname + Initial.
	 */
	type Teil = 'anwesenheit' | 'kinder' | 'abzeichen' | 'aufnehmen';
	let {
		gruppe,
		heute,
		aufnehmen,
		onteil
	}: {
		gruppe: Verwaltungsgruppe;
		heute: string;
		/** Offene Anfragen, nur wenn man die Gruppe verwalten darf (sonst keine Kachel). */
		aufnehmen?: { neu: number; wechsel: number };
		onteil: (teil: Teil) => void;
	} = $props();

	const uid = $props.id();
	const kinder = $derived(kinderDerGruppe(gruppe.id));
	const namen = $derived(anzeigeNamen(kinder));
	const tage = $derived(zeitstreifen(demo.termine, gruppe.id, heute));
	const naechste = $derived(naechsteStunde(demo.termine, gruppe.id, heute));
	const naechsteAbgesagt = $derived(!!naechste && demo.abgesagt.includes(naechste.id));
	const stunden = $derived(letzteStunden(demo.termine, demo.anwesenheit, gruppe.id, heute));
	const ohneAnwesenheit = $derived(
		glRechtFehlt('anwesenheit')
			? undefined
			: stundeOhneAnwesenheit(demo.termine, demo.anwesenheit, gruppe.id, heute)
	);
	const geburtstage = $derived(geburtstageBald(kinder, heute));
	const geburtstagsTage = $derived(new Set(geburtstage.map((g) => g.tag)));
	const offen = $derived(aufnehmen ? aufnehmen.neu + aufnehmen.wechsel : 0);
	const wichtig = $derived((ohneAnwesenheit ? 1 : 0) + (offen > 0 ? 1 : 0) + geburtstage.length);

	/* Datum und Text */
	const alsDatum = (tag: string) => new Date(`${tag.slice(0, 10)}T12:00`);
	const tageBis = (tag: string) =>
		Math.round((alsDatum(tag).getTime() - alsDatum(heute).getTime()) / 86_400_000);
	const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
	const monatKurz = new Intl.DateTimeFormat('de-AT', { month: 'short' });
	const langDatum = new Intl.DateTimeFormat('de-AT', {
		weekday: 'long',
		day: 'numeric',
		month: 'long'
	});
	const kurzDatum = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	});
	function wannText(tag: string): string {
		const t = tageBis(tag);
		if (t === 0) return 'heute';
		if (t === 1) return 'morgen';
		return `in ${t} Tagen`;
	}
	const ohneGruppe = (titel: string) =>
		titel.endsWith(` ${gruppe.name}`) ? titel.slice(0, -gruppe.name.length - 1) : titel;
	const isoTag = (zeit: number) => {
		const d = new Date(zeit);
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	};
	const kurzName = (voll?: string) => {
		if (!voll) return 'Ein Kind';
		const teile = voll.split(' ');
		const nach = teile.length > 1 ? teile.at(-1) : undefined;
		return nach ? `${teile[0]} ${nach.slice(0, 1)}.` : teile[0];
	};

	/* Kachel Anwesenheit: Kinder je Stunde der letzten (bis zu vier) Stunden. */
	const kinderIds = $derived(new Set(kinder.map((k) => k.id)));
	const proStunde = $derived(
		stunden.map((s) => (demo.anwesenheit[s.id] ?? []).filter((id) => kinderIds.has(id)).length)
	);
	const schnitt = $derived(
		proStunde.length ? Math.round(proStunde.reduce((a, b) => a + b, 0) / proStunde.length) : 0
	);
	const balkenMax = $derived(Math.max(1, kinder.length, ...proStunde));

	/* Kachel Abzeichen: Arbeitsjahr ab 1. September. */
	const jahrBeginn = $derived(arbeitsjahrBeginn(heute));
	type Vergabe = { id: string; datum: string; n: number };
	const vergaben = $derived.by((): Vergabe[] => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur für die Rechnung, kein Zustand
		const je = new Map<string, Vergabe>();
		for (const k of kinder)
			for (const a of demo.abzeichen[k.id] ?? []) {
				if (a.datum < jahrBeginn) continue;
				const schluessel = `${a.id}|${a.datum}`;
				const v = je.get(schluessel) ?? { id: a.id, datum: a.datum, n: 0 };
				v.n++;
				je.set(schluessel, v);
			}
		return [...je.values()].sort((a, b) => b.datum.localeCompare(a.datum));
	});
	const abzeichenSumme = $derived(vergaben.reduce((a, v) => a + v.n, 0));
	const artVon = (id: string) => demo.abzeichenKatalog.find((x) => x.id === id);
	const letzteArt = $derived(vergaben[0] ? artVon(vergaben[0].id) : undefined);

	/* Zuletzt in der Gruppe: nur Ereignisse mit vorhandenen Daten. */
	type Ereignis = {
		id: string;
		tag: string;
		art: 'anwesenheit' | 'abzeichen' | 'aufnahme';
		titel: string;
		zusatz: string;
	};
	const ereignisse = $derived.by((): Ereignis[] => {
		const liste: Ereignis[] = stunden.map((s, i) => ({
			id: `a-${s.id}`,
			tag: s.start.slice(0, 10),
			art: 'anwesenheit',
			titel: 'Anwesenheit eingetragen',
			zusatz: `${mehrzahl(proStunde[i], 'Kind', 'Kinder')} da`
		}));
		for (const v of vergaben) {
			const art = artVon(v.id);
			if (!art) continue;
			liste.push({
				id: `z-${v.id}-${v.datum}`,
				tag: v.datum,
				art: 'abzeichen',
				titel: art.titel,
				zusatz: `an ${mehrzahl(v.n, 'Kind', 'Kinder')}`
			});
		}
		for (const e of demo.protokoll) {
			const neu = e.aktion === 'anmeldung-bestaetigt' && (e.gruppeIds ?? []).includes(gruppe.id);
			const wechsel = e.aktion === 'wechsel-angenommen' && e.gruppeId === gruppe.id;
			if (!neu && !wechsel) continue;
			liste.push({
				id: `p-${e.id}`,
				tag: isoTag(e.zeit),
				art: 'aufnahme',
				titel: `${kurzName(e.kindName)} ${neu ? 'aufgenommen' : 'gewechselt'}`,
				zusatz: neu ? 'neu in der Gruppe' : 'aus einer anderen Gruppe'
			});
		}
		return liste
			.filter((e) => e.tag <= heute)
			.sort((a, b) => b.tag.localeCompare(a.tag))
			.slice(0, 3);
	});

	/* Termin-Details (dort auch Absagen und Bearbeiten). */
	let detail = $state<KalenderTermin | null>(null);
	let detailOffen = $state(false);
	function oeffnen(t: KalenderTermin) {
		detail = t;
		detailOffen = true;
	}
	const detailAktuell = $derived(
		detail ? (demo.termine.find((t) => t.id === detail!.id) ?? null) : null
	);
</script>

<div class="raum">
	<section class="held" aria-labelledby="held-{uid}">
		<div class="held-oben">
			<svg
				class="szene"
				viewBox="0 0 760 170"
				preserveAspectRatio="xMaxYMax slice"
				aria-hidden="true"
			>
				<circle class="gestirn" cx="650" cy="44" r="20" />
				<path class="huegel-1" d="M0 128 C120 100 230 118 340 104 S560 86 760 110 V170 H0z" />
				<g class="haus">
					<rect x="528" y="76" width="88" height="56" rx="3" />
					<path d="M518 78 L572 46 L626 78z" />
					<rect x="596" y="34" width="14" height="42" />
					<path d="M592 36 L603 16 L614 36z" />
					<path d="M448 132 l11-34 11 34z" />
					<path d="M470 132 l8-24 8 24z" />
					<path d="M680 134 l10-30 10 30z" />
				</g>
				<g class="fenster">
					<rect x="542" y="92" width="12" height="14" rx="2" />
					<rect x="564" y="92" width="12" height="14" rx="2" />
					<rect x="586" y="92" width="12" height="14" rx="2" />
				</g>
				<path class="huegel-2" d="M0 146 C150 130 300 142 450 132 S650 124 760 138 V170 H0z" />
			</svg>
			<div class="held-kopf">
				{#if naechste}
					<span class="kalenderblatt" aria-hidden="true">
						<span class="kb-wt">{WOCHENTAGE[alsDatum(naechste.start).getDay()]}</span>
						<span class="kb-zahl">{Number(naechste.start.slice(8, 10))}</span>
						<span class="kb-monat">{monatKurz.format(alsDatum(naechste.start))}</span>
					</span>
					<div class="held-text">
						<h2 class="ueberzeile" id="held-{uid}">
							{tageBis(naechste.start) === 0
								? 'Heute Gruppenstunde'
								: `Nächste Gruppenstunde\u00a0· ${wannText(naechste.start)}`}
						</h2>
						<button
							type="button"
							class="held-titel"
							aria-haspopup="dialog"
							onclick={() => oeffnen(naechste)}>{naechste.titel}</button
						>
						<p class="held-info">
							<span class="unsichtbar">{langDatum.format(alsDatum(naechste.start))}, </span>
							{formatUhrzeit(naechste.start)}{naechste.ende
								? `–${formatUhrzeit(naechste.ende)}`
								: ''} ·
							{naechste.ort}{naechste.hinweis ? ` · ${naechste.hinweis}` : ''}
						</p>
						{#if naechsteAbgesagt}<span class="abgesagt">Abgesagt</span>{/if}
					</div>
				{:else}
					<div class="held-text">
						<h2 class="ueberzeile" id="held-{uid}">Nächste Gruppenstunde</h2>
						<p class="held-titel ruhig-titel">Noch nichts geplant</p>
					</div>
				{/if}
			</div>
			<div class="held-knoepfe">
				{#if naechste}
					<button type="button" class="held-knopf haupt" onclick={() => oeffnen(naechste)}
						>Termin öffnen</button
					>
				{/if}
				{#if !glRechtFehlt('planen')}
					<a class="held-knopf" href="{resolve('/kalender')}?neu">Termin anlegen</a>
				{/if}
			</div>
		</div>

		<div class="leiste">
			<div class="leiste-kopf">
				<h3 id="leiste-{uid}">Die nächsten zwei Wochen</h3>
				<span class="legende" aria-hidden="true">
					<span><i class="l-stunde"></i>Termin</span>
					<span><i class="l-feiertag"></i>Feiertag</span>
					{#if geburtstage.length}<span><i class="l-geburtstag"></i>Geburtstag</span>{/if}
				</span>
			</div>
			<ol {@attach randVerlauf} class="tage" aria-label="Die nächsten {tage.length} Tage">
				{#each tage as t (t.tag)}
					{@const erster = t.termine[0]}
					{@const datum = alsDatum(t.tag)}
					{@const istHeute = t.tag === heute}
					<li
						class="tag"
						class:heute={istHeute}
						class:wochenende={[0, 6].includes(datum.getDay())}
						aria-current={istHeute ? 'date' : undefined}
					>
						<span class="wt" aria-hidden="true"
							>{istHeute
								? 'heute'
								: t.monatsbeginn
									? monatKurz.format(datum)
									: WOCHENTAGE[datum.getDay()]}</span
						>
						{#if erster}
							<button
								type="button"
								class="zahl mit"
								class:naechste={erster.id === naechste?.id}
								class:abgesagt={demo.abgesagt.includes(erster.id)}
								aria-haspopup="dialog"
								aria-label="{ohneGruppe(erster.titel)} um {formatUhrzeit(
									erster.start
								)}, {langDatum.format(datum)}{t.termine.length > 1
									? ` und ${t.termine.length - 1} weitere`
									: ''}"
								onclick={() => oeffnen(erster)}>{datum.getDate()}</button
							>
						{:else}
							<span class="zahl" class:feiertag={!!t.feiertag} title={t.feiertag}
								>{datum.getDate()}</span
							>
						{/if}
						{#if geburtstagsTage.has(t.tag)}<i class="punkt-geburtstag" aria-hidden="true"></i>{/if}
						<span class="unsichtbar"
							>{istHeute ? 'Heute, ' : ''}{langDatum.format(datum)}{t.feiertag
								? `, ${t.feiertag}`
								: ''}{erster ? '' : ', nichts geplant'}{geburtstagsTage.has(t.tag)
								? ', Geburtstag'
								: ''}</span
						>
					</li>
				{/each}
			</ol>
		</div>
	</section>

	{#if wichtig > 0}
		<section class="wichtig" aria-labelledby="wichtig-{uid}">
			<div class="titelzeile">
				<h2 id="wichtig-{uid}">Gerade wichtig</h2>
				<span class="leise">{mehrzahl(wichtig, 'Sache', 'Sachen')}</span>
			</div>
			<ul class="wichtig-liste">
				{#if ohneAnwesenheit}
					<li>
						<button type="button" class="wichtig-zeile rot" onclick={() => onteil('anwesenheit')}>
							<span class="symbol" aria-hidden="true"
								><Icon name="clipboard-list" groesse={20} /></span
							>
							<span class="wz-text"
								><b>Anwesenheit fehlt</b><span class="leise"
									>{ohneGruppe(ohneAnwesenheit.titel)}, {kurzDatum.format(
										alsDatum(ohneAnwesenheit.start)
									)}</span
								></span
							>
							<span class="tun">Eintragen</span>
						</button>
					</li>
				{/if}
				{#if aufnehmen && offen > 0}
					<li>
						<button type="button" class="wichtig-zeile ocker" onclick={() => onteil('aufnehmen')}>
							<span class="symbol" aria-hidden="true"><Icon name="mail" groesse={20} /></span>
							<span class="wz-text"
								><b>{mehrzahl(offen, 'Anfrage', 'Anfragen')}</b><span class="leise"
									>{offen === 1 ? 'wartet' : 'warten'} auf euch</span
								></span
							>
							<span class="tun">Ansehen</span>
						</button>
					</li>
				{/if}
				{#each geburtstage as g (g.kindId)}
					<li class="wichtig-zeile petrol still">
						<span class="symbol" aria-hidden="true"><Icon name="sparkles" groesse={20} /></span>
						<span class="wz-text"
							><b>{namen.get(g.kindId)} wird {g.alter}</b><span class="leise"
								>{g.tag === heute ? 'heute' : `am ${langDatum.format(alsDatum(g.tag))}`}</span
							></span
						>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="kacheln" aria-label="Die Gruppe auf einen Blick">
		<button type="button" class="kachel" onclick={() => onteil('kinder')}>
			<span class="k-titel">Kinder</span>
			<span class="k-zahl">{kinder.length}</span>
			<span class="k-bild stapel" aria-hidden="true">
				{#each kinder.slice(0, 4) as k, i (k.id)}
					<Namensmarke
						vorname={namen.get(k.id) ?? k.vorname}
						farbe="var(--farbe-kind-{(i % 3) + 1})"
						groesse={26}
						mitName={false}
					/>
				{/each}
				{#if kinder.length > 4}<span class="mehr">+{kinder.length - 4}</span>{/if}
			</span>
			<span class="k-weiter">Kinder <Icon name="chevron-right" groesse="1em" /></span>
		</button>

		<button type="button" class="kachel" onclick={() => onteil('anwesenheit')}>
			<span class="k-titel">Anwesenheit</span>
			{#if proStunde.length}
				<span class="k-zahl"
					>{schnitt}<small>{` von ${kinder.length}`}</small><span class="unsichtbar">
						im Schnitt</span
					></span
				>
				<span
					class="k-bild balken"
					role="img"
					aria-label="Letzte {mehrzahl(
						proStunde.length,
						'Gruppenstunde',
						'Gruppenstunden'
					)}: {proStunde.join(', ')} Kinder da"
				>
					{#each proStunde as n, i (stunden[i].id)}
						<i
							class:letzte={i === proStunde.length - 1}
							style:height="{Math.max(12, (n / balkenMax) * 100)}%"
						></i>
					{/each}
				</span>
			{:else}
				<span class="k-zahl leer">–</span>
				<span class="k-bild leise klein">noch nichts eingetragen</span>
			{/if}
			<span class="k-weiter">Anwesenheit <Icon name="chevron-right" groesse="1em" /></span>
		</button>

		<button type="button" class="kachel" onclick={() => onteil('abzeichen')}>
			<span class="k-titel">Abzeichen</span>
			<span class="k-zahl">{abzeichenSumme}<small>&#32;vergeben</small></span>
			<span class="k-bild">
				{#if letzteArt}
					<img
						src={asset(abzeichenBild(letzteArt.motiv ?? letzteArt.id))}
						alt=""
						width="28"
						height="28"
					/>
					<span class="leise klein">zuletzt {letzteArt.titel}</span>
				{:else}
					<span class="leise klein">seit September noch keine</span>
				{/if}
			</span>
			<span class="k-weiter">Abzeichen <Icon name="chevron-right" groesse="1em" /></span>
		</button>

		{#if aufnehmen}
			<button
				type="button"
				class="kachel"
				class:offen={offen > 0}
				onclick={() => onteil('aufnehmen')}
			>
				<span class="k-titel">Aufnehmen</span>
				<span class="k-zahl">{offen}<small>{offen === 1 ? ' wartet' : ' warten'}</small></span>
				<span class="k-bild">
					{#if offen}
						{#if aufnehmen.neu}<span class="marke ocker">{aufnehmen.neu} neu</span>{/if}
						{#if aufnehmen.wechsel}<span class="marke petrol">{aufnehmen.wechsel} Wechsel</span
							>{/if}
					{:else}
						<span class="leise klein">alles erledigt</span>
					{/if}
				</span>
				<span class="k-weiter">Aufnehmen <Icon name="chevron-right" groesse="1em" /></span>
			</button>
		{/if}
	</section>

	{#if ereignisse.length}
		<section class="zuletzt" aria-labelledby="zuletzt-{uid}">
			<h3 id="zuletzt-{uid}">Zuletzt in der Gruppe</h3>
			<ul>
				{#each ereignisse as e (e.id)}
					<li>
						<span class="z-symbol {e.art}" aria-hidden="true"
							><Icon
								name={e.art === 'anwesenheit'
									? 'check'
									: e.art === 'abzeichen'
										? 'bookmark'
										: 'user-check'}
								groesse={16}
							/></span
						>
						<span class="z-text"
							><b>{e.titel}</b><span class="leise"
								>{kurzDatum.format(alsDatum(e.tag))} · {e.zusatz}</span
							></span
						>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

{#if detailAktuell}
	{#key detailAktuell.id}
		<TerminDetail bind:offen={detailOffen} termin={detailAktuell} {heute} />
	{/key}
{/if}

<style>
	.raum {
		display: grid;
		gap: var(--abstand-4);
		min-width: 0;
		grid-template-areas: 'held' 'wichtig' 'kacheln' 'zuletzt';
	}
	@media (min-width: 960px) {
		.raum {
			grid-template-columns: minmax(0, 1.6fr) minmax(280px, 1fr);
			grid-template-areas:
				'held wichtig'
				'held zuletzt'
				'kacheln zuletzt';
			grid-template-rows: auto auto 1fr;
			align-items: start;
			column-gap: var(--abstand-5);
		}
		.wichtig {
			align-self: start;
		}
	}
	.held {
		grid-area: held;
	}
	.wichtig {
		grid-area: wichtig;
	}
	.kacheln {
		grid-area: kacheln;
	}
	.zuletzt {
		grid-area: zuletzt;
	}
	section {
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h3);
	}
	h3 {
		margin: 0;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.leise {
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-klein);
	}

	/* Stundenkarte: Petrol mit Szene (Fenster und Gestirn folgen der Tageszeit). */
	.held {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		display: grid;
		padding: var(--abstand-5) var(--abstand-5) var(--abstand-3);
		border-radius: calc(var(--radius-gross) + 6px);
		background: var(--navigation);
		color: var(--navigation-text);
	}
	.held-oben {
		position: relative;
		isolation: isolate;
		display: grid;
		gap: var(--abstand-3);
		padding-bottom: 78px;
	}
	/* Szene hinter Kopf und Knöpfen, die Hügel laufen bis an die Tagesleiste. */
	.szene {
		position: absolute;
		left: calc(var(--abstand-5) * -1);
		bottom: -14px;
		width: calc(100% + 2 * var(--abstand-5));
		height: 170px;
		z-index: -1;
	}
	.gestirn {
		fill: var(--szene-gestirn);
		opacity: 0.9;
	}
	.huegel-1 {
		fill: color-mix(in srgb, var(--navigation) 82%, #fff);
	}
	.huegel-2 {
		fill: color-mix(in srgb, var(--navigation) 72%, #fff);
	}
	.haus {
		fill: color-mix(in srgb, var(--navigation) 80%, #000);
	}
	.fenster {
		fill: var(--szene-fenster);
		opacity: 0.9;
	}
	.held-kopf {
		display: flex;
		gap: var(--abstand-4);
		align-items: center;
	}
	.kalenderblatt {
		flex: none;
		width: 80px;
		height: 88px;
		border-radius: var(--radius-gross);
		background: var(--hintergrund);
		color: var(--text-stark);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		box-shadow: 0 10px 24px -14px rgb(0 0 0 / 0.6);
	}
	.kb-wt {
		font-size: var(--text-klein);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--farbe-ocker-dunkel);
	}
	.kb-zahl {
		font-family: var(--schrift-anzeige);
		font-size: 40px;
		line-height: 1;
	}
	.kb-monat {
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.held-text {
		display: grid;
		gap: 4px;
		min-width: 0;
		justify-items: start;
	}
	.ueberzeile {
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--farbe-ocker-hell);
	}
	.held-titel {
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font-family: var(--schrift-anzeige);
		font-size: clamp(24px, 3vw, 32px);
		line-height: 1.15;
		text-align: left;
		cursor: pointer;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-underline-offset: 5px;
	}
	button.held-titel:hover {
		text-decoration-color: currentColor;
	}
	.ruhig-titel {
		cursor: default;
	}
	.held-titel:focus-visible,
	.held-knopf:focus-visible,
	.zahl.mit:focus-visible {
		outline: 3px solid var(--farbe-ocker-hell);
		outline-offset: 3px;
	}
	.held-info {
		margin: 0;
		color: var(--navigation-leise);
	}
	.abgesagt {
		padding: 2px 10px;
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.held-knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.held-knopf {
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		border: 1.5px solid color-mix(in srgb, var(--navigation-text) 45%, transparent);
		background: transparent;
		color: var(--navigation-text);
		font: inherit;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}
	.held-knopf:hover {
		background: color-mix(in srgb, var(--navigation-text) 12%, transparent);
	}
	.held-knopf.haupt {
		border-color: transparent;
		background: var(--farbe-ocker-hell);
		color: var(--text-stark);
	}
	.held-knopf.haupt:hover {
		background: color-mix(in srgb, var(--farbe-ocker-hell) 60%, var(--papier));
	}

	/* Tagesleiste: zwei Wochen, am Handy seitlich wischbar (nie die Seite). */
	.leiste {
		position: relative;
		margin: -10px calc(var(--abstand-3) * -1) 0;
		padding: var(--abstand-3);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		display: grid;
		gap: var(--abstand-2);
	}
	.leiste-kopf {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		align-items: baseline;
	}
	.legende {
		display: flex;
		gap: var(--abstand-3);
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	.legende span {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.legende i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		box-sizing: border-box;
	}
	.l-stunde {
		background: var(--farbe-ocker);
	}
	.l-feiertag {
		border: 2px solid var(--liturgie-rot);
	}
	.l-geburtstag {
		width: 8px !important;
		height: 8px !important;
		background: var(--akzent);
	}
	.tage {
		list-style: none;
		margin: 0;
		padding: 2px 0 4px;
		display: grid;
		grid-template-columns: repeat(14, minmax(36px, 1fr));
		gap: 2px;
		overflow-x: auto;
	}
	.tag {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 3px;
		font-size: var(--text-etikett);
	}
	.wt {
		color: var(--text-leise);
		white-space: nowrap;
	}
	.tag.heute .wt {
		color: var(--akzent);
		font-weight: 700;
	}
	.zahl {
		width: 34px;
		height: 34px;
		box-sizing: border-box;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		font: inherit;
		font-size: var(--text-mittel);
		border: 0;
		background: none;
		color: var(--text);
	}
	.wochenende .zahl {
		color: var(--text-leise);
	}
	.heute .zahl {
		background: var(--akzent);
		color: var(--akzent-text);
		font-weight: 700;
	}
	.zahl.mit {
		background: var(--farbe-ocker-hell);
		color: var(--farbe-ocker-dunkel);
		font-weight: 700;
		box-shadow: inset 0 0 0 1.5px var(--farbe-ocker);
		cursor: pointer;
	}
	.zahl.mit:hover {
		/* Etwas dunkler als --farbe-ocker (Pfarrlogo), damit Weiß 4,7:1 erreicht (vorher 3,8:1). */
		background: #8f6e3d;
		color: #fff;
	}
	.zahl.mit.naechste {
		box-shadow:
			inset 0 0 0 1.5px var(--farbe-ocker),
			0 0 0 3px var(--flaeche),
			0 0 0 5px var(--farbe-ocker-dunkel);
	}
	.zahl.mit.abgesagt {
		text-decoration: line-through;
		opacity: 0.6;
	}
	.zahl.feiertag {
		border: 2px solid var(--liturgie-rot);
		color: var(--liturgie-rot);
		font-weight: 700;
	}
	.punkt-geburtstag {
		position: absolute;
		top: 18px;
		right: calc(50% - 19px);
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--akzent);
		box-shadow: 0 0 0 2px var(--flaeche);
	}

	/* Gerade wichtig */
	.wichtig {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: calc(var(--radius-gross) + 6px);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
	}
	.titelzeile {
		display: flex;
		align-items: baseline;
		gap: var(--abstand-2);
		justify-content: space-between;
	}
	.titelzeile .leise {
		font-size: var(--text-klein);
	}
	.wichtig-liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.wichtig-zeile {
		width: 100%;
		min-height: 44px;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		border: 0;
		border-radius: var(--radius-gross);
		background: var(--zeile, var(--akzent-hell));
		color: var(--text);
		font: inherit;
		text-align: left;
	}
	button.wichtig-zeile {
		cursor: pointer;
	}
	button.wichtig-zeile:hover {
		box-shadow: inset 0 0 0 1.5px var(--ton);
	}
	button.wichtig-zeile:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.wichtig-zeile.rot {
		--ton: var(--warnung);
		--zeile: var(--warnung-flaeche);
	}
	.wichtig-zeile.ocker {
		--ton: var(--farbe-ocker-dunkel);
		--zeile: var(--farbe-ocker-hell);
	}
	.wichtig-zeile.petrol {
		--ton: var(--akzent);
		--zeile: var(--akzent-hell);
	}
	.symbol {
		flex: none;
		width: 40px;
		height: 40px;
		border-radius: var(--radius-mittel);
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--ton);
		color: var(--akzent-text);
	}
	.wz-text {
		flex: 1;
		display: grid;
		min-width: 0;
	}
	.wz-text .leise {
		font-size: var(--text-klein);
	}
	.tun {
		font-weight: 700;
		color: var(--ton);
		white-space: nowrap;
	}

	/* Kacheln als Wegweiser */
	.kacheln {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--abstand-3);
	}
	@media (min-width: 1200px) {
		.kacheln:has(> :nth-child(4)) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.kacheln:not(:has(> :nth-child(4))) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.kachel {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.kachel:hover {
		border-color: var(--akzent);
	}
	.kachel:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.kachel.offen {
		background: color-mix(in srgb, var(--farbe-ocker-hell) 55%, var(--flaeche));
		border-color: var(--farbe-ocker);
	}
	.k-titel {
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.kachel.offen .k-titel,
	.kachel.offen .k-weiter {
		color: var(--farbe-ocker-dunkel);
	}
	.k-zahl {
		font-family: var(--schrift-anzeige);
		font-size: 36px;
		line-height: 1;
	}
	.k-zahl small {
		font-family: var(--schrift-text);
		font-size: var(--text-lesen);
		color: var(--text-leise);
	}
	.k-zahl.leer {
		color: var(--text-leise);
	}
	.k-bild {
		min-height: 28px;
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		flex-wrap: wrap;
	}
	.stapel {
		gap: 0;
	}
	.stapel > :global(*) {
		margin-left: -6px;
		border-radius: 50%;
		box-shadow: 0 0 0 2px var(--flaeche);
	}
	.stapel > :global(:first-child) {
		margin-left: 0;
	}
	.mehr {
		width: 26px;
		height: 26px;
		border-radius: 50%;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--flaeche-zart);
		color: var(--text-leise);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.balken {
		height: 28px;
		align-items: flex-end;
		gap: 5px;
	}
	.balken i {
		width: 14px;
		border-radius: 4px 4px 2px 2px;
		background: var(--farbe-petrol-100);
	}
	.balken i.letzte {
		background: var(--akzent);
	}
	.k-bild img {
		border-radius: 50%;
	}
	.marke {
		padding: 3px 8px;
		border-radius: 7px;
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.marke.ocker {
		background: var(--farbe-ocker-hell);
		color: var(--farbe-ocker-dunkel);
	}
	.marke.petrol {
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.k-weiter {
		margin-top: auto;
		display: inline-flex;
		align-items: center;
		gap: 2px;
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--akzent);
	}

	/* Zuletzt in der Gruppe */
	.zuletzt {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: color-mix(in srgb, var(--flaeche) 92%, transparent);
		border: 1px solid var(--farbe-linie);
	}
	.zuletzt ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 700px) and (max-width: 959px) {
		.zuletzt ul {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.zuletzt li {
		display: flex;
		gap: var(--abstand-2);
		align-items: flex-start;
		min-width: 0;
	}
	.z-symbol {
		flex: none;
		width: 32px;
		height: 32px;
		border-radius: var(--radius-mittel);
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--akzent-hell);
		color: var(--akzent);
	}
	.z-symbol.abzeichen {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.z-symbol.aufnahme {
		background: var(--farbe-ocker-hell);
		color: var(--farbe-ocker-dunkel);
	}
	.z-text {
		display: grid;
		min-width: 0;
		font-size: 14px;
	}
	.z-text .leise {
		font-size: var(--text-klein);
	}

	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (max-width: 520px) {
		.held-oben {
			padding-bottom: 44px;
		}
		.szene .gestirn,
		.szene .haus,
		.szene .fenster {
			display: none;
		}
		.held {
			padding: var(--abstand-4) var(--abstand-4) var(--abstand-3);
		}
		.kalenderblatt {
			width: 64px;
			height: 72px;
		}
		.kb-zahl {
			font-size: 32px;
		}
		.held-knopf {
			flex: 1 1 auto;
			justify-content: center;
		}
		.legende {
			display: none;
		}
	}
	/* Dunkel (Runde 7.12.): auf der dunklen Heldenfläche bleibt das helle Ocker. */
	:global(:root[data-modus='dunkel']) .ueberzeile {
		color: #f1e7d2;
	}
</style>
