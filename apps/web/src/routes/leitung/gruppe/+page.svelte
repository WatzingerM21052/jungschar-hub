<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { mehrzahl } from '#lib/format.ts';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import GruppeBearbeiten from '#lib/components/gruppe/GruppeBearbeiten.svelte';
	import GruppenCode from '#lib/components/gruppe/GruppenCode.svelte';
	import Gruppenraum from '#lib/components/gruppe/Gruppenraum.svelte';
	import Jahreswechsel from '#lib/components/gruppe/Jahreswechsel.svelte';
	import KindAnlegen from '#lib/components/gruppe/KindAnlegen.svelte';
	import KindZuordnenDialog from '#lib/components/gruppe/KindZuordnenDialog.svelte';
	import WartendeAnmeldungen from '#lib/components/gruppe/WartendeAnmeldungen.svelte';
	import Wechselanfragen from '#lib/components/gruppe/Wechselanfragen.svelte';
	import GruppeAufloesen from '#lib/components/verwaltung/GruppeAufloesen.svelte';
	import AbzeichenVergeben from '#lib/components/leitung/AbzeichenVergeben.svelte';
	import Anwesenheit from '#lib/components/leitung/Anwesenheit.svelte';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import { meineAktivenEinteilungen } from '#lib/demo/einteilungAktionen.svelte.ts';
	import {
		ausgehendeWechselAus,
		darfGruppeVerwalten,
		darfIchSehen,
		eingehendeWechselAnsicht,
		ich,
		kinderDerGruppe,
		kindPerId,
		leitungNamen,
		nichtZugeordneteKinder,
		offeneAufloesungen,
		sichtbareGruppen,
		wartendeAnmeldungen
	} from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { aufloesungZurueckziehen } from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { demo, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
	import { istJahreswechselZeit } from '#lib/verwaltung/gruppen.ts';
	import { alterText, type Kind, type Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { istVerwaltung } from '#lib/verwaltung/rechte.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Bereich „Gruppe“ (Spez. §1.3): Anwesenheit, Kinder (mit Kind-Detail),
	 * Abzeichen vergeben, Aufnehmen und Jahreswechsel (Paket 3: Anmeldungen,
	 * Gruppen-Code, Kind anlegen, Wechsel, Jahreswechsel-Vorschläge). Ein
	 * Segment-Umschalter innerhalb des Bereichs, keine Leiste zu anderen
	 * Bereichen. „#kinder“ usw. wählt den Teil vor, „#nicht-zugeordnet“ die
	 * Liste der Kinder ohne Gruppe (Link aus der Verwaltung).
	 */
	// User 30.11. (Entwurf „Gruppe A“): „Überblick“ ist der erste Teil und Standard.
	type Teil = 'ueberblick' | 'anwesenheit' | 'kinder' | 'abzeichen' | 'aufnehmen' | 'jahreswechsel';
	const teile: Teil[] = [
		'ueberblick',
		'anwesenheit',
		'kinder',
		'abzeichen',
		'aufnehmen',
		'jahreswechsel'
	];
	const ausHash = page.url.hash.slice(1) as Teil;
	let teil = $state<Teil>(teile.includes(ausHash) ? ausHash : 'ueberblick');

	const heute = demoStichtag(tagSchluessel(new Date()));

	/*
	 * „Nicht zugeordnet“ ist bewusst keine Gruppe (Wunsch 18.10.): nur eine
	 * Liste aktiver Kinder ohne Gruppe für Verantwortliche und Admin, als
	 * zusätzliche Option im Gruppen-Umschalter. Keine Anwesenheit, keine
	 * Abzeichen, kein Bearbeiten.
	 */
	const OHNE_GRUPPE = 'nicht-zugeordnet';

	// GL sehen ihre Gruppe(n), Verantwortliche und Admin alle (Spez. §1).
	const gruppenListe = $derived(sichtbareGruppen());
	const ohneGruppeKinder = $derived(nichtZugeordneteKinder());
	// „?gruppe=wichtel“ wählt eine sichtbare Gruppe vor (Rücklink aus dem Stammblatt, B1 §6).
	const ausLink = page.url.searchParams.get('gruppe');
	let gruppeId = $state(
		page.url.hash === `#${OHNE_GRUPPE}` && nichtZugeordneteKinder().length > 0
			? OHNE_GRUPPE
			: (sichtbareGruppen().find((g) => g.id === ausLink)?.id ?? sichtbareGruppen()[0]?.id ?? '')
	);

	// „Nicht zugeordnet“: ein Kind einer Gruppe zuordnen (Follow-up A). Wird die
	// Liste danach leer, springt die Seite auf die Zielgruppe (Kinder-Teil),
	// statt stillschweigend auf die erste Gruppe zurückzufallen.
	let zuordnenKind = $state<Kind>();
	let zuordnenOffen = $state(false);
	function zuordnenOeffnen(kind: Kind) {
		zuordnenKind = kind;
		zuordnenOffen = true;
	}
	function nachZuordnen(ziel: string) {
		gruppeId = ziel;
		teil = 'kinder';
	}

	// Fokus-Ziel für Follow-up D, wenn in „Aufnehmen“ eine Liste leer wird: die
	// nächste noch vorhandene Überschrift im Teil, sonst „Neue Kinder aufnehmen“.
	let aufnehmenDiv = $state<HTMLElement>();
	function fokusNaechste() {
		aufnehmenDiv?.querySelector<HTMLElement>('h2[tabindex="-1"]')?.focus();
	}
	const ohneGruppe = $derived(gruppeId === OHNE_GRUPPE && ohneGruppeKinder.length > 0);
	// Leer, wenn man (noch) keine Gruppe sieht, z. B. eine GL, die aus ihrer
	// letzten Gruppe genommen wurde: Dann zeigt die Seite nur einen Hinweis.
	const gruppe = $derived<Verwaltungsgruppe | undefined>(
		gruppenListe.find((g) => g.id === gruppeId) ?? gruppenListe[0]
	);
	const aktuelleId = $derived(gruppe?.id ?? '');
	const kinder = $derived(kinderDerGruppe(aktuelleId));
	const namen = $derived(anzeigeNamen(ohneGruppe ? ohneGruppeKinder : kinder));
	const anzahlAbzeichen = (kindId: string) => demo.abzeichen[kindId]?.length ?? 0;

	const darfVerwalten = $derived(gruppe !== undefined && darfGruppeVerwalten(aktuelleId));
	// Eingeschränkte Rechte (Paket 5b Task 6): gesperrte Aktionen sind ausgeblendet.
	const ohneAufnehmen = $derived(glRechtFehlt('aufnehmen'));
	const ohneWechsel = $derived(glRechtFehlt('wechsel'));
	const ohneAbzeichen = $derived(glRechtFehlt('abzeichen'));
	// Offene Aufgaben im Teil „Aufnehmen“: wartende Anmeldungen und eingehende Wechsel,
	// nur soweit man sie gerade bearbeiten darf.
	const offenAufnehmen = $derived(
		darfVerwalten
			? (ohneAufnehmen ? 0 : wartendeAnmeldungen(aktuelleId).length) +
					(ohneWechsel ? 0 : eingehendeWechselAnsicht(aktuelleId, heute).length)
			: 0
	);
	const nichtsOffen = $derived(
		offenAufnehmen === 0 && ausgehendeWechselAus(aktuelleId).length === 0
	);

	const gruppenOptionen = $derived([
		...gruppenListe.map((g) => ({ id: g.id, label: g.name })),
		...(ohneGruppeKinder.length
			? [{ id: OHNE_GRUPPE, label: `Nicht zugeordnet (${ohneGruppeKinder.length})` }]
			: [])
	]);
	const teilOptionen = $derived<{ id: Teil; label: string }[]>([
		{ id: 'ueberblick', label: 'Überblick' },
		{ id: 'anwesenheit', label: 'Anwesenheit' },
		{ id: 'kinder', label: `Kinder (${kinder.length})` },
		{ id: 'abzeichen', label: 'Abzeichen' },
		...(darfVerwalten
			? [
					{
						id: 'aufnehmen' as const,
						label: offenAufnehmen ? `Aufnehmen (${offenAufnehmen})` : 'Aufnehmen'
					}
				]
			: []),
		// Fünfter Teil nur im September/Oktober (Beginn des Jungscharjahrs); sonst
		// bleibt die Ansicht über den Link unten in „Kinder“ erreichbar. Zeigt der
		// Hash/Link trotzdem auf „jahreswechsel“ (außerhalb Sep/Okt), kommt die Option
		// vorübergehend dazu, damit der Umschalter nie ohne ausgewähltes Radio bleibt.
		...(darfVerwalten && (istJahreswechselZeit(heute) || teil === 'jahreswechsel')
			? [{ id: 'jahreswechsel' as const, label: 'Jahreswechsel' }]
			: [])
	]);

	/*
	 * „Gruppe auflösen…“ (Paket 5a, Spez. §2.3): seltene Aktion im ⋯-Menü neben
	 * „Gruppe bearbeiten“, nur bei einer Gruppe mit Kindern (auch gesperrten,
	 * wie in der Aktion). Ist schon eine Anfrage offen, steht dort „Auflösung
	 * beantragt“; zurückziehen darf, wer sie gestellt hat, oder die Verwaltung.
	 */
	let aufloesenOffen = $state(false);
	const mitKindern = $derived(
		gruppe !== undefined && demo.kinder.some((k) => k.gruppen.includes(aktuelleId))
	);
	const offeneAufloesung = $derived(offeneAufloesungen().find((a) => a.gruppeId === aktuelleId));
	const darfZurueckziehen = $derived(
		offeneAufloesung !== undefined && (offeneAufloesung.vonId === ich().id || istVerwaltung(ich()))
	);
	function zurueckziehen() {
		if (offeneAufloesung && aufloesungZurueckziehen(offeneAufloesung.id))
			melden('Anfrage zurückgezogen.');
		else melden('Das war nicht möglich.');
	}

	/*
	 * „Für Aktionen eingeteilt“ (Paket 5b Task 6, Spez. §1): die eigenen
	 * Einteilungen, die heute gelten, mit den Kindern, die man dadurch sieht.
	 * Auch für eine GL ohne eigene Gruppe. Paket 5c: ab dem Starttag der Aktion
	 * zusätzlich die Anwesenheit (vorher, im Vorlauf, gibt es nichts abzuhaken).
	 */
	const einteilungen = $derived(
		meineAktivenEinteilungen(heute).map(({ einteilung, termin }) => {
			const sichtbar = einteilung.kinder
				.map((id) => kindPerId(id))
				.filter((k): k is Kind => k !== undefined && darfIchSehen(k, heute));
			const abhaken = termin && termin.start.slice(0, 10) <= heute ? termin : undefined;
			return { einteilung, titel: termin?.titel ?? 'Aktion', kinder: sichtbar, abhaken };
		})
	);
	const einteilungNamen = $derived(anzeigeNamen(einteilungen.flatMap((e) => e.kinder)));
</script>

<svelte:head>
	<title
		>{ohneGruppe ? 'Nicht zugeordnet' : gruppe ? `Gruppe ${gruppe.name}` : 'Gruppe'} · Leitungsraum ·
		Jungschar-Hub</title
	>
</svelte:head>

{#if ohneGruppe}
	<SeitenKopf
		titel="Nicht zugeordnet"
		untertitel="{mehrzahl(ohneGruppeKinder.length, 'Kind', 'Kinder')} ohne Gruppe"
	/>
{:else if gruppe}
	<SeitenKopf
		titel="Gruppe {gruppe.name}"
		untertitel="{gruppe.symbol ? `${gruppe.symbol} · ` : ''}{alterText(
			gruppe
		)} · Leitung {leitungNamen(gruppe).join(' und ')}"
	>
		{#snippet aktionen()}
			{#if darfVerwalten}
				{#if !glRechtFehlt('gruppe-bearbeiten')}<GruppeBearbeiten {gruppe} />{/if}
				{#if offeneAufloesung}
					<span class="beantragt">
						<span class="marke">Auflösung beantragt</span>
						{#if darfZurueckziehen}
							<ErfolgKnopf
								art="zurueckziehen"
								ansage="Zurückgezogen"
								variante="leise"
								onaktion={zurueckziehen}>Zurückziehen</ErfolgKnopf
							>
						{/if}
					</span>
				{:else if mitKindern && !glRechtFehlt('herausnehmen')}
					<MehrMenue
						bezeichnung="Gruppe {gruppe.name}"
						eintraege={[{ text: 'Gruppe auflösen…', aktion: () => (aufloesenOffen = true) }]}
					/>
				{/if}
			{/if}
		{/snippet}
	</SeitenKopf>
{:else}
	<SeitenKopf titel="Gruppe" />
	<Leer
		titel="Noch keine Gruppe"
		text={istVerwaltung(ich())
			? 'Gerade gibt es keine Gruppe. In der Verwaltung kannst du eine anlegen.'
			: 'Du leitest gerade keine Gruppe. Die Jungschar-Verantwortlichen können dich einer Gruppe zuweisen.'}
	/>
{/if}

{#if !ohneGruppe && gruppe && darfVerwalten}
	{#key gruppe.id}<GruppeAufloesen {gruppe} bind:offen={aufloesenOffen} />{/key}
{/if}

{#if gruppenOptionen.length > 1}
	<div class="werkzeug">
		<Umschalter bezeichnung="Gruppe" optionen={gruppenOptionen} bind:wert={gruppeId} />
	</div>
{/if}

{#if ohneGruppe}
	<InfoBox>Diese Kinder sind in keiner Gruppe. Gelöscht wird nichts automatisch.</InfoBox>
	<ul class="kinder">
		{#each ohneGruppeKinder as kind (kind.id)}
			<li class="ohne-gruppe-zeile">
				<a href={resolve('/leitung/gruppe/[kind]', { kind: kind.id })} class="kind">
					<span class="name">{namen.get(kind.id)}</span>
					<span class="info"
						>ohne Gruppe{kind.ohneGruppeSeit ? ` seit ${datumText(kind.ohneGruppeSeit)}` : ''} · Stammblatt
						öffnen</span
					>
					<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse="1em" /></span>
				</a>
				<div class="zuordnen">
					<Knopf onclick={() => zuordnenOeffnen(kind)}>Einer Gruppe zuordnen…</Knopf>
				</div>
			</li>
		{/each}
	</ul>
	{#if zuordnenKind}
		<KindZuordnenDialog
			kind={zuordnenKind}
			gruppen={gruppenListe}
			stichtag={heute}
			bind:offen={zuordnenOffen}
			onzugeordnet={nachZuordnen}
		/>
	{/if}
{:else if gruppe}
	<div class="werkzeug">
		<Umschalter bezeichnung="Teil der Gruppe" optionen={teilOptionen} bind:wert={teil} />
	</div>

	<!-- Am Handy liegt „Aufnehmen“ oft außerhalb des sichtbaren Umschalters;
	     im Überblick steht es unter „Gerade wichtig“. -->
	{#if offenAufnehmen > 0 && teil !== 'aufnehmen' && teil !== 'ueberblick'}
		<button type="button" class="offen-hinweis" onclick={() => (teil = 'aufnehmen')}>
			<span
				>{offenAufnehmen === 1
					? '1 Anfrage wartet auf euch'
					: `${offenAufnehmen} Anfragen warten auf euch`}</span
			>
			<span class="ansehen">Ansehen <Icon name="chevron-right" groesse="1em" /></span>
		</button>
	{/if}

	{#if teil === 'ueberblick'}
		{#key gruppe.id}
			<Gruppenraum
				{gruppe}
				{heute}
				{offenAufnehmen}
				onteil={(t) => {
					teil = t;
					window.scrollTo({ top: 0 });
				}}
			/>
		{/key}
	{:else if teil === 'anwesenheit'}
		{#key gruppe.id}<Anwesenheit {gruppe} />{/key}
	{:else if teil === 'kinder'}
		{#if darfVerwalten && !ohneAufnehmen}
			<div class="leiste">
				{#key gruppe.id}<KindAnlegen {gruppe} stichtag={heute} />{/key}
			</div>
		{/if}
		<ul class="kinder">
			{#each kinder as kind (kind.id)}
				<li>
					<a href={resolve('/leitung/gruppe/[kind]', { kind: kind.id })} class="kind">
						<span class="name">{namen.get(kind.id)}</span>
						<span class="info"
							>{anzahlAbzeichen(kind.id)} Abzeichen{kind.notfall.allergene.length &&
							gesundheitGueltig(kind.einwilligung, heute)
								? ' · Allergie hinterlegt'
								: ''}</span
						>
						<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse="1em" /></span
						>
					</a>
				</li>
			{/each}
		</ul>
		{#if darfVerwalten}
			<p class="jahreswechsel-link">
				<a href="#jahreswechsel" onclick={() => (teil = 'jahreswechsel')}
					>Jahreswechsel vorbereiten</a
				>
			</p>
		{/if}
	{:else if teil === 'aufnehmen' && darfVerwalten}
		{#key gruppe.id}
			<div class="aufnehmen" bind:this={aufnehmenDiv}>
				<WartendeAnmeldungen {gruppe} stichtag={heute} fokusNachLeer={fokusNaechste} />
				<Wechselanfragen {gruppe} stichtag={heute} fokusNachLeer={fokusNaechste} />
				{#if nichtsOffen}
					<p class="ruhig">Gerade wartet keine Anmeldung und kein Wechsel auf euch.</p>
				{/if}
				<section aria-labelledby="neu-titel">
					<h2 class="abschnitt" id="neu-titel" tabindex="-1">Neue Kinder aufnehmen</h2>
					{#if ohneAufnehmen}
						<NichtFreigeschaltet />
					{:else}
						<div class="wege">
							<KindAnlegen {gruppe} stichtag={heute} karte />
							<GruppenCode {gruppe} stichtag={heute} />
						</div>
					{/if}
				</section>
			</div>
		{/key}
	{:else if teil === 'jahreswechsel' && darfVerwalten}
		{#key gruppe.id}<Jahreswechsel {gruppe} stichtag={heute} />{/key}
	{:else}
		{#key gruppe.id}<AbzeichenVergeben {gruppe} />{/key}
	{/if}
{/if}

{#if einteilungen.length}
	<section class="eingeteilt" aria-labelledby="eingeteilt-titel">
		<h2 class="abschnitt" id="eingeteilt-titel">Für Aktionen eingeteilt</h2>
		{#each einteilungen as e (e.einteilung.id)}
			<div class="einteilung">
				<h3>{e.titel}</h3>
				{#if e.kinder.length}
					<ul class="kinder">
						{#each e.kinder as kind (kind.id)}
							<li>
								<a href={resolve('/leitung/gruppe/[kind]', { kind: kind.id })} class="kind">
									<span class="name">{einteilungNamen.get(kind.id)}</span>
									<span class="info">Stammblatt öffnen</span>
									<span class="pfeil" aria-hidden="true"
										><Icon name="chevron-right" groesse="1em" /></span
									>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
				<p class="ruhig">Nur bis {datumText(e.einteilung.bis)} sichtbar.</p>
				{#if e.abhaken && e.kinder.length}
					<Anwesenheit aktion={{ termin: e.abhaken, kinder: e.kinder }} />
					<!-- Fix M-4: Abzeichen für die Kinder der Einteilung, nur mit dem Recht. -->
					{#if !ohneAbzeichen}
						<details class="abzeichen-vergeben">
							<summary>Abzeichen vergeben</summary>
							<AbzeichenVergeben aktion={{ termin: e.abhaken, kinder: e.kinder }} />
						</details>
					{/if}
				{/if}
			</div>
		{/each}
	</section>
{/if}

<style>
	.eingeteilt {
		display: grid;
		gap: var(--abstand-3);
		margin-top: var(--abstand-6);
	}
	.einteilung {
		display: grid;
		gap: var(--abstand-2);
	}
	.einteilung h3 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.einteilung .kinder {
		margin: 0;
	}
	.abzeichen-vergeben summary {
		display: flex;
		align-items: center;
		min-height: 44px;
		font-weight: 700;
		cursor: pointer;
	}
	.abzeichen-vergeben summary:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.beantragt {
		display: inline-flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-2);
	}
	.marke {
		display: inline-flex;
		align-items: center;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--navigation);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	.offen-hinweis {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 48px;
		margin: -6px 0 16px;
		padding: 0 var(--abstand-4);
		border: none;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		text-align: left;
		cursor: pointer;
	}
	.offen-hinweis:hover {
		box-shadow: inset 0 0 0 2px var(--akzent);
	}
	.ansehen {
		white-space: nowrap;
		/* Dunkles Petrol: --akzent hätte auf der hellen Petrolfläche nur 4,2:1. */
		color: var(--navigation);
	}
	/* Am PC zeigt der Umschalter „Aufnehmen (n)“ ohnehin vollständig. */
	@media (min-width: 960px) {
		.offen-hinweis {
			display: none;
		}
	}
	.leiste {
		margin-bottom: var(--abstand-3);
	}
	.kinder {
		list-style: none;
		margin: var(--abstand-4) 0 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
	}
	.kind {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas: 'name pfeil' 'info pfeil';
		align-items: center;
		column-gap: var(--abstand-3);
		min-height: 60px;
		padding: var(--abstand-2) var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		color: var(--text);
		text-decoration: none;
	}
	.kind:hover {
		box-shadow: inset 0 0 0 2px var(--akzent-hell);
	}
	.name {
		grid-area: name;
		font-weight: 700;
	}
	.info {
		grid-area: info;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.pfeil {
		grid-area: pfeil;
		color: var(--akzent);
		font-size: 22px;
	}
	.ohne-gruppe-zeile {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.zuordnen {
		display: flex;
	}
	.jahreswechsel-link {
		margin: var(--abstand-4) 0 0;
	}
	.jahreswechsel-link a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--akzent);
		font-weight: 700;
		text-underline-offset: 3px;
	}
	.aufnehmen {
		display: grid;
		gap: var(--abstand-6);
		max-width: 960px;
	}
	.ruhig {
		margin: 0;
		color: var(--text-leise);
	}
	.abschnitt {
		margin: 0 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.abschnitt:focus {
		outline: none;
	}
	.wege {
		display: grid;
		gap: var(--abstand-3);
		align-items: start;
	}
	@media (min-width: 960px) {
		.wege {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
</style>
