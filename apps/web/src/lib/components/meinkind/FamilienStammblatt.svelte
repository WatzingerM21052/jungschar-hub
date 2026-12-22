<script lang="ts">
	import { druck } from '#lib/drucken.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import AbholungBearbeiten from '#lib/components/meinkind/AbholungBearbeiten.svelte';
	import ElternInformiert from '#lib/components/meinkind/ElternInformiert.svelte';
	import EinwilligungKarte from '#lib/components/meinkind/EinwilligungKarte.svelte';
	import EinwilligungenRechte from '#lib/components/meinkind/EinwilligungenRechte.svelte';
	import ErlaubnisseBearbeiten from '#lib/components/meinkind/ErlaubnisseBearbeiten.svelte';
	import NotfallkarteBearbeiten from '#lib/components/meinkind/NotfallkarteBearbeiten.svelte';
	import StammdatenBearbeiten from '#lib/components/meinkind/StammdatenBearbeiten.svelte';
	import VorschlaegeBestaetigen from '#lib/components/meinkind/VorschlaegeBestaetigen.svelte';
	import Abschnitt from '#lib/components/stammblatt/Abschnitt.svelte';
	import AufEinenBlick from '#lib/components/stammblatt/AufEinenBlick.svelte';
	import Sprungmarken from '#lib/components/stammblatt/Sprungmarken.svelte';
	import AusweisKarte from '#lib/components/stammblatt/AusweisKarte.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import ErlaubnisRaster from '#lib/components/stammblatt/ErlaubnisRaster.svelte';
	import VorschlagLegende from '#lib/components/stammblatt/VorschlagLegende.svelte';
	import VorschlagMarke from '#lib/components/stammblatt/VorschlagMarke.svelte';
	import { allergenName, type AllergenId } from '#lib/allergene.ts';
	import { darfIchBearbeiten, meineRechteFuer } from '#lib/demo/familie.svelte.ts';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import { datenBestaetigen, demo } from '#lib/demo/zustand.svelte.ts';
	import { tagPlus } from '#lib/leitung.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		datenAktuellFaellig,
		gesundheitGueltig,
		sichtbareVorschlaege,
		widerrufLaeuftBis
	} from '#lib/verwaltung/einwilligung.ts';
	import { infoKopplungErlaubt } from '#lib/verwaltung/infoEltern.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';
	import {
		alterAm,
		datumText,
		erlaubnisStand,
		kindUntertitel,
		vorschlagFuer
	} from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Stammblatt der Familie (Paket 4, Spez. §3, §4): dieselben Bausteine wie
	 * bei der Leitung, aber zum Pflegen. Oben, was gerade zu tun ist
	 * (Einwilligung, Vorschläge, „Daten noch aktuell?“), darunter die
	 * Abschnitte: am Handy zum Aufklappen, am PC zweispaltig und offen.
	 * Was gezeigt und bearbeitet wird, kommt aus `meineRechteFuer` (Spez. §4.3):
	 * Eltern bei „nur Zustimmungen“ sehen nur Erlaubnisse und Einwilligungen,
	 * Jugendliche 14–17 sehen die Erlaubnisse nur, ab 18 entscheidet das
	 * Mitglied selbst.
	 */
	let {
		kind,
		stichtag,
		titel,
		zurueck = false
	}: {
		kind: Kind;
		stichtag: string;
		/** Eigene Überschrift (z. B. „Meine Daten“), der Name steht dann darunter. */
		titel?: string;
		/** Rücklink zur Übersicht „Meine Kinder“. */
		zurueck?: boolean;
	} = $props();

	const amPc = new MediaQuery('min-width: 960px');
	// Paket 5 (30.11.): Sprungmarken wie bei der Leitung, hier ohne Kinderliste daneben.
	const mitSprungmarken = new MediaQuery('min-width: 1100px');

	const konto = $derived(demo.konten.find((k) => k.id === demo.kontoId));
	const istEltern = $derived(konto?.art === 'eltern');
	const istSelbst = $derived(!!kind.selbst && kind.selbst === demo.kontoId);
	const rechte = $derived(meineRechteFuer(kind, stichtag));
	const bearbeiten = $derived(darfIchBearbeiten(kind, stichtag));
	const nurZustimmungen = $derived(istEltern && !rechte.daten && rechte.einwilligungen);
	// Sprung zur Foto-Zeile (`#fotos`) oder aus dem Elternbrief (`?fotos`, öffnet
	// den Dialog): Am Handy klappt der Abschnitt mit der Foto-Zeile gleich auf.
	const zuFotos = page.url.hash === '#fotos' || page.url.searchParams.has('fotos');
	const nichtsMehr = $derived(!rechte.daten && !rechte.erlaubnisse && !rechte.einwilligungen);
	// Paket 5d: Nur ein volljähriges Mitglied mit eigenem Konto hält seine Eltern
	// freiwillig informiert, und nur es selbst sieht diesen Abschnitt. Zusätzlich
	// zur Volljährigkeit (`infoKopplungErlaubt`) muss das angemeldete Konto auch
	// die Kontoart `'mitglied'` haben (Fix-Runde M1, wie `istMitglied` in
	// `infoElternAktionen.svelte.ts`): Ein Jugend-Konto, dessen Kind rein
	// testweise schon volljährig ist, sieht den Abschnitt sonst fälschlich.
	const informiertZeigen = $derived(
		istSelbst && konto?.art === 'mitglied' && infoKopplungErlaubt(kind, stichtag)
	);
	const gekoppelt = $derived(kind.infoEltern?.length ?? 0);

	const alter = $derived(kind.geburtsdatum ? alterAm(kind.geburtsdatum, stichtag) : undefined);
	const ersteGruppe = $derived(
		demo.gruppen.find((g) => kind.gruppen.includes(g.id))?.name ??
			(kind.gruppen.length ? gruppenName(kind.gruppen[0]) : 'ohne Gruppe')
	);
	// Gleiche Unterzeile wie im Stammblatt der Leitung (Paket 5).
	const untertitel = $derived(
		[
			titel ? `${kind.vorname} ${kind.nachname}` : null,
			kindUntertitel(
				kind.geburtsdatum,
				stichtag,
				kind.gruppen.map((g) => gruppenName(g))
			)
		]
			.filter(Boolean)
			.join(' · ')
	);

	const gesundheit = $derived(gesundheitGueltig(kind.einwilligung, stichtag));
	const laeuftBis = $derived(widerrufLaeuftBis(kind.einwilligung, stichtag));
	const widerrufBis = $derived(laeuftBis ? datumText(tagPlus(laeuftBis, -1)) : undefined);
	const vorschlaege = $derived(sichtbareVorschlaege(kind, rechte, stichtag));
	const faellig = $derived(rechte.daten && datenAktuellFaellig(kind, stichtag));
	const stand = $derived(erlaubnisStand(kind.erlaubnisse));
	const abzeichenAnzahl = $derived(demo.abzeichen[kind.id]?.length ?? 0);
	const kurzAllergen = (id: AllergenId) => allergenName(id).replace(/\s*\(.*\)$/, '');

	// Reihenfolge wie bei der Leitung: Stammdaten, Erlaubnisse, Abholung,
	// Notfallkarte, Hinweis, Abenteuer-Pass, zuletzt Einwilligungen.
	const sprungmarken = $derived([
		...(rechte.daten ? [{ id: 'stammdaten', text: 'Stammdaten' }] : []),
		{ id: 'erlaubnisse', text: wortschatz.erlaubnisse.name },
		...(rechte.daten
			? [
					{ id: 'abholung', text: 'Abholung' },
					{ id: 'notfall', text: wortschatz.notfallkarte.name },
					{ id: 'hinweis', text: wortschatz.hinweisLeitung.name },
					{ id: 'pass', text: wortschatz.abenteuerPass.name }
				]
			: []),
		...(informiertZeigen ? [{ id: 'informiert', text: 'Eltern informiert' }] : []),
		{ id: 'einwilligungen', text: 'Einwilligungen' }
	]);
	function springen(id: string) {
		const ziel = document.getElementById(id);
		if (ziel instanceof HTMLDetailsElement) ziel.open = true;
	}

	let stammdatenOffen = $state(true);
	async function ansehen() {
		stammdatenOffen = true;
		await tick();
		document.getElementById('stammdaten')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}
</script>

{#if zurueck}
	<a class="zurueck" href={resolve('/mehr/kinder')}
		><Icon name="arrow-left" groesse="1em" /> Alle Kinder</a
	>
{/if}
<SeitenKopf
	ueber={titel ? undefined : 'Meine Kinder'}
	titel={titel ?? `${kind.vorname} ${kind.nachname}`}
	{untertitel}
/>

{#if istEltern && nichtsMehr}
	<Leer
		titel="{kind.vorname} entscheidet selbst."
		text="{kind.vorname} ist volljährig und hat ein eigenes Konto. Daten, Erlaubnisse und Einwilligungen pflegt {kind.vorname} jetzt selbst."
	/>
{:else}
	<div class="rahmen" class:mit-marken={amPc.current && mitSprungmarken.current}>
		<div class="blatt">
			{#if rechte.daten}
				<AufEinenBlick {kind} {stichtag} {gesundheit} {widerrufBis} />
			{/if}
			{#if nurZustimmungen}
				<InfoBox>
					{kind.vorname} hat entschieden, dass ihr nur Zustimmungen seht. Erlaubnisse und Einwilligungen
					gebt weiter ihr.
				</InfoBox>
			{/if}

			{#if !kind.einwilligung.datenschutz}
				{#if rechte.einwilligungen}
					<EinwilligungKarte {kind} {stichtag} selbst={istSelbst} />
				{:else if istSelbst}
					<InfoBox>Deine Eltern bestätigen noch die Datenschutzinfo.</InfoBox>
				{/if}
			{/if}

			{#if vorschlaege.length}
				<VorschlaegeBestaetigen {kind} {vorschlaege} />
			{/if}

			{#if faellig}
				<section class="aktuell" aria-labelledby="aktuell-titel">
					<div>
						<h2 id="aktuell-titel">Daten noch aktuell?</h2>
						<p>
							Ein neues Gruppenjahr hat begonnen. Stimmt noch alles bei {istSelbst
								? 'dir'
								: kind.vorname}?
						</p>
					</div>
					<div class="knoepfe">
						<ErfolgKnopf
							art="passt"
							ansage="Bestätigt"
							variante="haupt"
							onaktion={() => {
								if (datenBestaetigen(kind.id, stichtag)) melden('Danke, bestätigt.');
							}}>Ja, alles aktuell</ErfolgKnopf
						>
						<Knopf onclick={ansehen}>Ansehen</Knopf>
					</div>
				</section>
			{/if}

			<div class="abschnitte">
				{#if rechte.daten}
					<Abschnitt
						id="stammdaten"
						icon="id-card"
						titel="Stammdaten"
						zusammenfassung="Rufname, Geburtstag, T-Shirt"
						fest={amPc.current || druck.an}
						bind:offen={stammdatenOffen}
					>
						<dl class="zeilen">
							<div>
								<dt>Rufname</dt>
								<dd>{kind.rufname || '—'}</dd>
							</div>
							<div>
								<dt>Geboren</dt>
								<dd>{kind.geburtsdatum ? datumText(kind.geburtsdatum) : '—'}</dd>
							</div>
							<div>
								<dt>T-Shirt</dt>
								<dd>{kind.tshirt || '—'}</dd>
							</div>
						</dl>
						{#if bearbeiten}
							<div class="aktion"><StammdatenBearbeiten {kind} {stichtag} /></div>
						{/if}
					</Abschnitt>
				{/if}

				<Abschnitt
					id="erlaubnisse"
					icon="shield-check"
					titel={wortschatz.erlaubnisse.name}
					zusammenfassung="{stand.ja} ja · {stand.nein} nein{stand.offen
						? ` · ${stand.offen} offen`
						: ''}"
					fest={amPc.current || druck.an}
				>
					{#snippet info()}<Erklaerung begriff="erlaubnisse"><VorschlagLegende /></Erklaerung
						>{/snippet}
					<ErlaubnisRaster {kind} />
					{#if rechte.erlaubnisse}
						<div class="aktion"><ErlaubnisseBearbeiten {kind} {stichtag} /></div>
					{:else}
						<p class="leise">Die Erlaubnisse geben deine Eltern.</p>
					{/if}
				</Abschnitt>

				{#if rechte.daten}
					<Abschnitt
						id="abholung"
						icon="user-round-check"
						titel="Abholung"
						zusammenfassung="{kind.abholung.length} {kind.abholung.length === 1
							? 'Person'
							: 'Personen'}"
						fest={amPc.current || druck.an}
					>
						<AbholungBearbeiten
							{kind}
							{stichtag}
							darf={bearbeiten}
							leerText={!istSelbst
								? undefined
								: alter !== undefined && alter >= 18
									? 'Niemand eingetragen: Du gehst allein nach Hause.'
									: 'Niemand eingetragen: Du gehst allein oder deine Eltern holen dich.'}
						/>
					</Abschnitt>
				{/if}

				{#if rechte.daten}
					<Abschnitt
						id="notfall"
						icon="heart-pulse"
						titel={wortschatz.notfallkarte.name}
						ton="notfall"
						zusammenfassung={!gesundheit
							? 'nicht ausgefüllt'
							: kind.notfall.allergene.length
								? kind.notfall.allergene.map(kurzAllergen).join(', ')
								: 'keine Allergien'}
						fest={amPc.current || druck.an}
					>
						{#if gesundheit}
							{#if laeuftBis}
								<p class="widerruf">
									Einwilligung widerrufen. Die Notfallkarte bleibt bis {datumText(
										tagPlus(laeuftBis, -1)
									)} für die Leitung sichtbar.
								</p>
							{/if}
							<dl class="zeilen">
								{#each kind.notfall.kontakte as k, i (i)}
									<div class="gestapelt">
										<dt>Kontakt {i + 1}</dt>
										<dd>
											<span>{k.name}{k.beziehung ? ` (${k.beziehung})` : ''}</span>
											<span class="nummer">{k.telefon}</span>
										</dd>
									</div>
								{/each}
								<div class="gestapelt">
									<dt>Allergien</dt>
									<dd>
										{#if kind.notfall.allergene.length}
											<ul class="allergien">
												{#each kind.notfall.allergene as a (a)}
													{@const v = vorschlagFuer(kind, { bereich: 'allergie', allergen: a })}
													<li>
														<strong>{allergenName(a)}</strong>
														{#if v}<VorschlagMarke vonName={v.vonName} />{/if}
													</li>
												{/each}
											</ul>
										{:else}
											<span class="leise">keine angegeben</span>
										{/if}
									</dd>
								</div>
								<div class="gestapelt">
									<dt>Medikamente</dt>
									<dd>{kind.notfall.medikamente || '—'}</dd>
								</div>
								<div class="gestapelt">
									<dt>Ernährung</dt>
									<dd>{kind.notfall.ernaehrung || '—'}</dd>
								</div>
							</dl>
						{:else}
							<p class="nicht-ausgefuellt"><strong>Nicht ausgefüllt</strong></p>
							<p class="leise">
								{#if kind.einwilligung.gesundheit?.widerrufenAm}
									Die Einwilligung in Gesundheitsdaten ist widerrufen. Die Leitung sieht keine
									Notfallkarte.
								{:else if rechte.einwilligungen}
									Ohne Einwilligung in Gesundheitsdaten bleibt die Notfallkarte leer. {istSelbst
										? 'Du darfst'
										: `${kind.vorname} darf`} trotzdem überall mitmachen.
								{:else}
									Dafür müssen deine Eltern erst in Gesundheitsdaten einwilligen.
								{/if}
							</p>
						{/if}
						<!-- Ein Baustein für beide Fälle: Nach „Einwilligen“ öffnet derselbe gleich das Formular. -->
						{#if bearbeiten && (gesundheit || rechte.einwilligungen)}
							<div class="aktion">
								<NotfallkarteBearbeiten {kind} {stichtag} darfEinwilligen={rechte.einwilligungen} />
							</div>
						{/if}
					</Abschnitt>

					<Abschnitt
						id="hinweis"
						icon="message-square"
						titel={wortschatz.hinweisLeitung.name}
						zusammenfassung={kind.hinweisLeitung ? 'ein Hinweis' : '—'}
						fest={amPc.current || druck.an}
					>
						{#snippet info()}<Erklaerung begriff="hinweisLeitung" />{/snippet}
						{#if kind.hinweisLeitung}
							<p class="hinweis">{kind.hinweisLeitung}</p>
						{:else}
							<p class="leise">Kein Hinweis.</p>
						{/if}
					</Abschnitt>

					<Abschnitt
						id="pass"
						icon="star"
						titel={wortschatz.abenteuerPass.name}
						ton="pass"
						zusammenfassung="{abzeichenAnzahl} Abzeichen"
						fest={amPc.current || druck.an}
					>
						<AusweisKarte {kind} gruppe={ersteGruppe} {alter} entfernbar={false} />
					</Abschnitt>
				{/if}

				{#if informiertZeigen}
					<Abschnitt
						id="informiert"
						icon="users-round"
						titel="Eltern informiert halten"
						zusammenfassung={gekoppelt
							? `${gekoppelt} ${gekoppelt === 1 ? 'Kopplung' : 'Kopplungen'}`
							: 'nicht gekoppelt'}
						fest={amPc.current || druck.an}
					>
						<ElternInformiert {kind} {stichtag} />
					</Abschnitt>
				{/if}

				<Abschnitt
					id="einwilligungen"
					icon="lock"
					titel="Einwilligungen und Rechte"
					zusammenfassung={kind.einwilligung.datenschutz ? 'erteilt' : 'noch offen'}
					fest={amPc.current || druck.an}
					offen={nurZustimmungen || zuFotos}
				>
					<!-- Solange oben die Erst-Karte steht, hat sie die einzige Foto-Zeile. -->
					<EinwilligungenRechte
						{kind}
						{stichtag}
						{rechte}
						{istSelbst}
						{istEltern}
						fotosInErstKarte={!kind.einwilligung.datenschutz && rechte.einwilligungen}
					/>
				</Abschnitt>
			</div>
		</div>
		{#if amPc.current && mitSprungmarken.current}
			<Sprungmarken marken={sprungmarken} onspringen={springen} />
		{/if}
	</div>
{/if}

<style>
	.zurueck {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		font-weight: 700;
		text-decoration: none;
		margin-bottom: var(--abstand-1);
	}
	/*
	 * Paket 5 (30.11.): eine Spalte in derselben Reihenfolge wie das
	 * Stammblatt der Leitung, am breiten PC rechts die Sprungmarken.
	 */
	.rahmen.mit-marken {
		display: grid;
		grid-template-columns: minmax(0, 720px) 150px;
		gap: var(--abstand-6);
		align-items: start;
	}
	.blatt {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
		max-width: 720px;
	}
	.abschnitte {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-2);
	}
	.aktuell {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3) var(--abstand-5);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.aktuell h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.aktuell p {
		margin: 2px 0 0;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.aktion {
		display: flex;
		margin-top: var(--abstand-3);
	}
	.zeilen {
		margin: 0;
		display: grid;
	}
	.zeilen > div {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--abstand-1) var(--abstand-4);
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.zeilen > div:first-child {
		border-top: none;
		padding-top: var(--abstand-1);
	}
	dt {
		color: var(--text-leise);
	}
	dd {
		margin: 0;
		font-weight: 700;
		text-align: right;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.zeilen > div.gestapelt {
		flex-direction: column;
		align-items: stretch;
	}
	.gestapelt dt {
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.gestapelt dd {
		text-align: left;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-4);
	}
	.nummer {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.allergien {
		list-style: none;
		margin: 2px 0 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-1);
		width: 100%;
	}
	.allergien li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-2);
	}
	.widerruf {
		margin: 0 0 var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--vorschlag-flaeche);
		color: var(--vorschlag-text);
		border: 1.5px dashed var(--vorschlag-rand);
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.nicht-ausgefuellt {
		margin: var(--abstand-1) 0 0;
		color: var(--warnung);
	}
	.hinweis {
		margin: var(--abstand-1) 0 0;
		overflow-wrap: anywhere;
	}
	.leise {
		margin: var(--abstand-1) 0 0;
		color: var(--text-leise);
		font-weight: 400;
	}
</style>
