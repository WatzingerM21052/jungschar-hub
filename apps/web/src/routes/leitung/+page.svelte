<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfosSchicken from '#lib/components/leitung/InfosSchicken.svelte';
	import TerminDetail from '#lib/components/kalender/TerminDetail.svelte';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import TerminZeile from '#lib/components/TerminZeile.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import UebergabeHinweis from '#lib/components/verwaltung/UebergabeHinweis.svelte';
	import AufgabenKarte from '#lib/components/leitung/AufgabenKarte.svelte';
	import AlsNaechstes from '#lib/components/leitung/AlsNaechstes.svelte';
	import Anschlagbrett from '#lib/components/leitung/Anschlagbrett.svelte';
	import Wochenplan from '#lib/components/leitung/Wochenplan.svelte';
	import Materialkiste from '#lib/components/material/Materialkiste.svelte';
	import { kistenGruppe } from '#lib/demo/materialkiste.svelte.ts';
	import type { Aufgabe } from '#lib/aufgaben.ts';
	import { naechsterTermin } from '#lib/aufgaben.ts';
	import { aktionen as alleAktionen } from '#lib/demo/aktionen.ts';
	import { kontoSicht } from '#lib/demo/bereich.svelte.ts';
	import { kinderDesKontos } from '#lib/demo/familie.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, mehrzahl } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import {
		elternAufgabenDerLeitung,
		leitungsraumAufgaben
	} from '#lib/demo/aufgabenJetzt.svelte.ts';
	import {
		eigeneGruppen,
		ich,
		kinderDerGruppe,
		sichtbareGruppen
	} from '#lib/demo/auswahl.svelte.ts';
	import {
		sichtbarerPapierkorb,
		verwaltungAnfragenAnzahl
	} from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { laufendeUebergabeFuerAdmin } from '#lib/demo/uebergabeAktionen.svelte.ts';
	import {
		istJungscharLeitung,
		istVerwaltung,
		leitungsWerkzeuge,
		type LeitungsWerkzeug
	} from '#lib/verwaltung/rechte.ts';
	import { alterText } from '#lib/verwaltung/modell.ts';
	import type { NavEintrag } from '#lib/navigation.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import {
		anwesenheitOffen,
		nachTag,
		nurPfarreUndMinis,
		offeneAnmeldungen,
		termineDerWoche
	} from '#lib/leitung.ts';
	import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import { minisErledigen } from '#lib/demo/minisErledigen.svelte.ts';
	import { minisStand } from '#lib/minis/leitung.ts';
	import LagerKarte from '#lib/components/lager/LagerKarte.svelte';
	import LagerOrgaKarte from '#lib/components/lager/LagerOrgaKarte.svelte';
	import { darfLagerSehen, lagerAktionen } from '#lib/demo/lagerplanAktionen.svelte.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));
	// User 30.11.: „Info an die Gruppe“ als Dialog; /leitung?info öffnet ihn direkt.
	let infoOffen = $state(false);
	// Termine der Woche öffnen wie im Kalender die Detailansicht.
	let detail = $state<KalenderTermin | null>(null);
	let detailOffen = $state(false);
	let gemerktAusDemo = $state(false);
	const detailAktuell = $derived(
		detail
			? (demo.termine.find((t) => t.id === detail!.id) ??
					// Gelöscht: Dialog schließen; Feiertage/Aktionen stehen nicht in demo.termine.
					(gemerktAusDemo ? null : detail))
			: null
	);
	onMount(() => {
		if (page.url.searchParams.has('info') && !glRechtFehlt('planen')) infoOffen = true;
	});

	// F4 (11.11.): Reine Minis-Verantwortliche sehen nur Pfarr- und Minis-Termine.
	const nurMinis = $derived(!istJungscharLeitung(ich()));
	const sichtbareTermine = $derived(nurMinis ? nurPfarreUndMinis(demo.termine) : demo.termine);
	const woche = $derived(termineDerWoche(sichtbareTermine, heute));
	// P9a: Vertretungen statt freier Dienste und Tausche.
	const jetzt = jetztLokal();
	// Entscheidung 28.11.: Bereichskarte zählt wie „Bitte erledigen“ auf /leitung/minis.
	const minisSache = $derived(minisStand(minisErledigen(jetzt)));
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

	// Rework P7 (Spez. §2.1): der nächste Termin der eigenen Gruppen, nicht aller
	// Gruppen wie die Agenda rechts (Verantwortliche/Admin leiten meist keine
	// eigene Gruppe, darum bei ihnen oft der Leer-Zustand). Reine
	// Minis-Verantwortliche leiten keine Gruppe: bei ihnen der nächste Pfarr-
	// oder Minis-Termin (F4).
	const eigeneIds = $derived(eigeneGruppen().map((g) => g.id));
	const naechster = $derived(
		naechsterTermin(
			nurMinis ? sichtbareTermine : demo.termine.filter((t) => eigeneIds.includes(t.gruppe)),
			heute
		)
	);

	/*
	 * GL zugleich Elternteil (Entscheidung 30.10.): keine eigene Liste mehr,
	 * sondern eine Kachel bei den Bereichen (Rework P7, Spez. §2.1) mit den
	 * Vornamen und der Zahl aus `elternAufgabenDerLeitung`. Die Wege führen in
	 * den Familienbereich, wo die Person als Elternteil handelt; die Kachel
	 * zählt nicht bei „Bitte erledigen“ mit.
	 */
	const mitKindern = $derived(!!kontoSicht().elternKonto);
	const kinderAufgaben = $derived<Aufgabe[]>(mitKindern ? elternAufgabenDerLeitung(heute) : []);
	const kinderVornamen = $derived(kinderDesKontos().map((k) => k.vorname));
	/*
	 * Abweichung von der Spezifikation (die nur „Ben · 1 offen“ nennt): Ben kann
	 * zwischenzeitlich aus `demo.kinder` verschwinden (z. B. Kette 9, „nicht
	 * mehr dabei“), während `elternKonto` bestehen bleibt. Ohne Vornamen bliebe
	 * sonst ein nackter Punkt wie „ · 1 offen“ stehen.
	 */
	const kinderStand = $derived(
		kinderVornamen.length === 0
			? 'Keine Kinder mehr zugeordnet'
			: `${kinderVornamen.join(', ')} · ${kinderAufgaben.length === 0 ? 'alles erledigt' : `${kinderAufgaben.length} offen`}`
	);

	// Die Bereiche des Leitungsraums: je eine Karte mit dem aktuellen Stand und
	// Schnellwegen. Keine zweite Navigationsleiste (Wunsch vom 16.10.2026).
	let kisteOffen = $state(false);
	type Bereich = {
		id: string;
		titel: string;
		pfad: string;
		icon: NavEintrag['icon'];
		ton: string;
		stand: string;
		/** Schnellzugriffe: Link (`pfad`) oder Dialog (`aktion`). */
		schnell?: { text: string; pfad?: string; aktion?: () => void }[];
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
	const bereicheWerkzeuge = $derived<Bereich[]>(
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
				// Block D: die Materialkiste der Gruppe als Dialog.
				schnell: [
					...(gruppenListe.length && !glRechtFehlt('abzeichen')
						? [{ text: 'Abzeichen vergeben', pfad: '/leitung/gruppe#abzeichen' }]
						: []),
					...(kistenGruppe() ? [{ text: 'Materialkiste', aktion: () => (kisteOffen = true) }] : [])
				]
			},
			// User 30.11.: „Planen“ ist aufgelöst. Termine entstehen im Kalender,
			// die Info an die Gruppe geht über einen Dialog hier im Leitungsraum.
			{
				id: 'planen',
				titel: 'Termine',
				pfad: '/kalender',
				icon: 'calendar-days',
				ton: 'var(--farbe-ocker)',
				stand: `${mehrzahl(woche.length, 'Termin', 'Termine')} in den nächsten 7 Tagen`,
				schnell: glRechtFehlt('planen')
					? undefined
					: [
							{ text: 'Termin anlegen', pfad: '/kalender?neu' },
							{ text: 'Info an die Gruppe', aktion: () => (infoOffen = true) }
						]
			},
			{
				id: 'minis',
				titel: wortschatz.minisDienstplan.name,
				pfad: '/leitung/minis',
				icon: 'minisplan',
				ton: 'var(--farbe-gelb)',
				stand: minisSache
			},
			{
				id: 'aktionen',
				titel: wortschatz.anmeldungenKueche.name,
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
	/*
	 * Die Kachel „Meine Kinder“ erst NACH dem Filter anhängen: ihre id
	 * (`meine-kinder`) ist kein `LeitungsWerkzeug`, der Filter oben würde sie
	 * sonst stillschweigend wieder entfernen.
	 */
	const bereiche = $derived<Bereich[]>(
		mitKindern
			? [
					...bereicheWerkzeuge,
					{
						id: 'meine-kinder',
						titel: 'Meine Kinder',
						pfad: '/mehr/kinder',
						icon: 'smile',
						ton: 'var(--farbe-petrol-900)',
						stand: kinderStand
					}
				]
			: bereicheWerkzeuge
	);

	// Die nächsten 7 Tage, nach Tagen gruppiert (Rework P7, Spez. §2.1).
	const wocheNachTag = $derived(nachTag(woche));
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

<div class="raum-wrapper">
	<div class="raum">
		<div class="links">
			<div class="oben">
				<AufgabenKarte aufgaben={liste} />
				<AlsNaechstes termin={naechster} />
			</div>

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
								<span class="pfeil" aria-hidden="true"
									><Icon name="chevron-right" groesse="1em" /></span
								>
							</a>
							{#if b.schnell?.length}
								<div class="schnell">
									{#each b.schnell as s (s.text)}
										{#if s.aktion}
											<button type="button" aria-haspopup="dialog" onclick={s.aktion}
												>{s.text}</button
											>
										{:else}
											<a href={resolve(s.pfad as '/')}>{s.text}</a>
										{/if}
									{/each}
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		</div>

		<!-- Paket 4 (30.11.): rechts die Woche und darunter das Anschlagbrett. -->
		<div class="rechts">
			<section class="woche-abschnitt" aria-labelledby="woche-titel">
				<h2 id="woche-titel">Die nächsten 7 Tage</h2>
				{#if woche.length === 0}
					<Leer titel="Keine Termine" />
				{:else}
					<div class="woche">
						{#each wocheNachTag as tag (tag.tag)}
							<div class="mit-tag">
								<span class="tag">{formatTag(tag.termine[0].start)}</span>
								<ul>
									{#each tag.termine as termin (termin.id)}
										<TerminZeile
											{termin}
											nurGruppe
											onoeffnen={(t) => {
												detail = t;
												gemerktAusDemo = demo.termine.some((x) => x.id === t.id);
												detailOffen = true;
											}}
										/>
									{/each}
								</ul>
							</div>
						{/each}
					</div>
				{/if}
			</section>
			<Wochenplan
				onoeffnen={(t) => {
					detail = t;
					gemerktAusDemo = true;
					detailOffen = true;
				}}
			/>
			{#if darfLagerSehen()}
				{#each lagerAktionen() as a (a.id)}
					<LagerKarte aktionId={a.id} titel={a.titel} />
					<LagerOrgaKarte aktionId={a.id} titel={a.titel} />
				{/each}
			{/if}
			<Anschlagbrett {heute} />
		</div>
	</div>
</div>

<Materialkiste bind:offen={kisteOffen} />

{#if detailAktuell}
	{#key detailAktuell.id}
		<TerminDetail bind:offen={detailOffen} termin={detailAktuell} {heute} />
	{/key}
{/if}
{#if infoOffen}
	<Bestaetigung
		bind:offen={infoOffen}
		groesse="gross"
		icon="megaphone"
		titel="Info an die Gruppe"
		erklaerung="Geht immer an alle Eltern der Gruppe, nie an einzelne Kinder. Alle Leiter*innen der Gruppe sehen jede Info."
		abbrechen={false}
		bestaetigenText="Fertig"
		onbestaetigen={() => {}}
	>
		<InfosSchicken imDialog />
	</Bestaetigung>
{/if}

<style>
	/*
	 * Rework P7 (Spez. §2.1): links Arbeit (Aufgaben-Karte + Als Nächstes,
	 * Bereiche), rechts die Woche. `container-type` auf dem Wrapper statt
	 * `@media`, weil die Seitenleiste vom Fenster etwas abzwackt – die
	 * Spaltenzahl soll von der tatsächlichen Inhaltsbreite abhängen, nicht vom
	 * Fenster (Brief §7: keine Brüche bei Zwischengrößen). `.links` bekommt
	 * einen eigenen Container, damit die obere Zeile (Karten) unabhängig von
	 * der äußeren Spaltenzahl umbricht.
	 */
	.raum-wrapper {
		container-type: inline-size;
		padding-top: var(--abstand-5);
	}
	.raum {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-5);
		align-items: start;
	}
	.links {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
		min-width: 0;
	}
	.oben {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
		/* Jede Karte so hoch wie ihr Inhalt, keine gestreckten weißen Flächen. */
		align-items: start;
	}
	@container (min-width: 620px) {
		.oben {
			grid-template-columns: 1.3fr 1fr;
		}
	}
	/*
	 * Ab rund 880 px Inhaltsbreite (Fenster ab etwa 1200 px) steht die Woche
	 * rechts; darunter rutscht sie unter die Arbeit (Spez. §2.1). Sie klebt
	 * nicht mehr (User 12.12.): Links rutschte beim Scrollen allein weg, obwohl
	 * die rechte Spalte meist die längere ist. Jetzt scrollt die Seite als Ganzes.
	 */
	@container (min-width: 880px) {
		.raum {
			grid-template-columns: minmax(0, 3fr) minmax(280px, 2fr);
		}
	}
	/* Die Kacheln einer Reihe sind gleich hoch (Sichtung 16.11.). */
	.bereiche {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
	}
	/* Höchstens zwei Spalten Bereichskacheln (Spez. §2.1). */
	@container (min-width: 500px) {
		.bereiche {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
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
		flex: 1;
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
		color: var(--text-stark);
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
	.schnell a,
	.schnell button {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--akzent);
		text-underline-offset: 3px;
	}
	.schnell button {
		padding: 0;
		border: none;
		background: none;
		font-family: inherit;
		text-decoration: underline;
		cursor: pointer;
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
	.pfeil {
		color: var(--akzent);
	}
	.rechts {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
		min-width: 0;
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
</style>
