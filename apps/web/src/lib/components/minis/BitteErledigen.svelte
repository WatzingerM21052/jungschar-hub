<script lang="ts">
	import { familieErfaehrt } from '#lib/echt/minis.svelte.ts';
	import { asset } from '$app/paths';
	import { leerBild } from '#lib/bilder.ts';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import ErledigenZeile from '#lib/components/minis/ErledigenZeile.svelte';
	import type { PlanGottesdienst } from '#lib/demo/minis.ts';
	import { abschiedNachfragen, offeneAbschiede } from '#lib/demo/minisAbschied.svelte.ts';
	import {
		darfAblehnen,
		darfAbsprungQuittieren,
		darfBestaetigen,
		extraAblehnen,
		extraAbsprungQuittieren,
		extraBestaetigen,
		extraVon
	} from '#lib/demo/minisExtras.svelte.ts';
	import { gewandErledigen, gewandVon } from '#lib/demo/minisGewand.svelte.ts';
	import { gewandTauschen, sakristeiJetzt } from '#lib/demo/minisSakristei.svelte.ts';
	import { freieGewaender } from '#lib/minis/sakristei.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { abschiedTitel } from '#lib/minis/abschied.ts';
	import type { Vertretung } from '#lib/minis/dienstwochen.ts';
	import { besetzt, extraBei } from '#lib/minis/extras.ts';
	import {
		GEWAND_MAX_ZEICHEN,
		GEWAND_VORSCHLAEGE,
		gewandGleich,
		gewandMeldungTitel,
		gewandNormal,
		istGewandGroesse,
		naechsteGewandGroesse
	} from '#lib/minis/gewand.ts';
	import { zeitAm, zeitFarbe } from '#lib/minis/kirchenjahr.ts';
	import {
		erledigenSchluessel,
		tagKurz,
		type AbschiedZuErledigen,
		type Erledigen
	} from '#lib/minis/leitung.ts';

	/*
	 * „Bitte erledigen“ im Leitung-Reiter „Heute“ (D4, Spez. §2.2; P9f2b
	 * §0b.2): eine Karte, jede Sache eine kompakte Zeile (`ErledigenZeile`).
	 * Nach drei Sachen „+ n weitere“ zum Aufklappen. Was ohne Rückfrage geht
	 * (mit Rückgängig), passiert hier; Dialoge öffnet die Seite über die
	 * `on…`-Rückrufe.
	 */
	let {
		erledigen,
		name,
		onabhaken,
		oneintragen,
		onbestaetigen,
		onablehnen,
		onabschiedBestaetigen,
		onabschiedDochNicht,
		alleSachen = $bindable(false),
		neueGroessen = $bindable({})
	}: {
		erledigen: Erledigen[];
		name: (id: string | undefined) => string;
		onabhaken: (gottesdienstId: string) => void;
		oneintragen: (v: Vertretung) => void;
		onbestaetigen: (v: Vertretung, g: PlanGottesdienst) => void;
		onablehnen: (v: Vertretung, g: PlanGottesdienst) => void;
		onabschiedBestaetigen: (e: AbschiedZuErledigen) => void;
		onabschiedDochNicht: (e: AbschiedZuErledigen) => void;
		/** Aufgeklappt („+ n weitere“); liegt in der Seite, damit es den Reiterwechsel übersteht. */
		alleSachen?: boolean;
		/** Eingetippte neue Gewandgrößen je Meldung, ebenso in der Seite. */
		neueGroessen?: Record<string, string>;
	} = $props();

	const uid = $props.id();

	// P9f2b §0b.2: drei Sachen, der Rest hinter „+ n weitere“.
	const SACHEN_KURZ = 3;
	const sichtbareSachen = $derived(alleSachen ? erledigen : erledigen.slice(0, SACHEN_KURZ));

	const istBesetzt = (terminId: string) => {
		const s = extraVon(terminId);
		return !!s && besetzt(s.extra);
	};
	function extraMeldungBestaetigen(terminId: string, miniId: string) {
		const s = extraVon(terminId);
		const umkehr = extraBestaetigen(terminId, miniId);
		if (umkehr && s) {
			const bei = extraBei(s.extra.art, s.termin.titel, 'dabei');
			melden(`Bestätigt: ${name(miniId)} ist ${bei} dabei.`, { rueckgaengig: umkehr });
		} else melden('Das war nicht möglich.');
	}
	function extraMeldungAblehnen(terminId: string, miniId: string) {
		const umkehr = extraAblehnen(terminId, miniId);
		if (umkehr) melden('Abgelehnt.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	/*
	 * Review W2/K6: Zeigt ein ErfolgKnopf einer Extra-Zeile seinen Haken, ist
	 * der Nachbar derselben Zeile gesperrt. Verschwindet die Zeile danach,
	 * kommt der Fokus auf die Überschrift „Bitte erledigen“.
	 */
	let laeuftSache = $state<string | null>(null);
	const laeuftIn = (key: string) => (an: boolean) => {
		laeuftSache = an ? key : laeuftSache === key ? null : laeuftSache;
	};
	let erledigenKopf = $state<HTMLElement>();
	/*
	 * Gewand (P9f2b §1.1, P9f2c): je Meldung ein Auswahlfeld „Neue Größe“
	 * (Freitext, vorgeschlagen die nächste über der jetzigen), dazu „Erledigt“
	 * und „Passt noch“.
	 */
	const neueGroesse = (meldungId: string, g: string | undefined) =>
		neueGroessen[meldungId] ?? naechsteGewandGroesse(g);
	/*
	 * Sakristei (Entscheidung 28.11.): Gibt es ein freies Gewand in der neuen
	 * Größe, schlägt die Zeile es vor („Nr. 8 aus der Sakristei mitgeben“,
	 * vorausgewählt). Abgewählt wird nur die Größe gesetzt.
	 */
	let ohneTausch = $state<Record<string, boolean>>({});
	const freiesIn = (groesse: string) => freieGewaender(sakristeiJetzt(), groesse)[0];
	function gewandNeu(meldungId: string, miniId: string, eingabe: string) {
		// Dieselbe Größe gilt als „passt noch“ (Review K3), die Meldung sagt dann nur „Erledigt“.
		const groesse = gewandNormal(eingabe);
		const gleich = gewandGleich(groesse, gewandVon(miniId));
		const tausch = !gleich && !ohneTausch[meldungId] ? gewandTauschen(miniId, groesse) : null;
		const umkehr = gewandErledigen(meldungId, { ergebnis: 'neu', groesse });
		if (!umkehr) {
			tausch?.umkehr();
			melden('Das war nicht möglich.');
			return;
		}
		const text = gleich
			? `Erledigt. ${familieErfaehrt()}`
			: tausch
				? `Gewandgröße auf ${groesse} gesetzt, Nr. ${tausch.neu.nummer} aus der Sakristei${tausch.alt ? `, Nr. ${tausch.alt.nummer} ist wieder frei` : ''}. ${familieErfaehrt()}`
				: `Gewandgröße auf ${groesse} gesetzt. ${familieErfaehrt()}`;
		melden(text, {
			rueckgaengig: () => {
				umkehr();
				tausch?.umkehr();
			}
		});
	}
	function gewandPasst(meldungId: string) {
		const umkehr = gewandErledigen(meldungId, { ergebnis: 'passt' });
		if (umkehr) melden(`Erledigt. ${familieErfaehrt()}`, { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	// Abschied (P9f2b §3.2): „Nachfragen“ vermerkt nur, ohne Rückfrage.
	function abschiedNachfragenJetzt(id: string) {
		const umkehr = abschiedNachfragen(id);
		if (umkehr) melden('Nachfragen vermerkt.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	// Nachtrag F2/F7: „kann doch nicht“ zur Kenntnis nehmen.
	function extraAbsprungVerstanden(terminId: string, miniId: string) {
		const umkehr = extraAbsprungQuittieren(terminId, miniId);
		if (umkehr) melden('Erledigt.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
</script>

<section class="teil platz-erledigen" aria-labelledby="erledigen-{uid}">
	<div class="ueberzeile-zeile">
		<h2 class="ueberzeile" id="erledigen-{uid}" tabindex="-1" bind:this={erledigenKopf}>
			Bitte erledigen · {erledigen.length}
		</h2>
		<Erklaerung
			titel="Vertretungen"
			text="Eine Vertretung gilt erst, wenn ihr sie bestätigt. So ist immer klar, wer kommt. Abmeldungen ohne Vertretung gehen an alle Minis; wer am Telefon oder persönlich zusagt, tragt ihr selbst ein. Dazu kommen Meldungen für Extra-Dienste wie Hochzeiten oder Begräbnisse. Nach jedem Gottesdienst hakt ihr ab, wer da war; das zählt für einen gerechten nächsten Plan."
		/>
	</div>
	{#if erledigen.length === 0}
		<!-- Review W4: kompakt in einer Zeile statt der großen Leer-Karte. -->
		<div class="karte erledigt">
			<img src={asset(leerBild('kalender-erledigt'))} alt="" width="48" height="48" />
			<p><strong>Alles erledigt</strong> <span>Gerade wartet nichts auf euch.</span></p>
		</div>
	{:else}
		<div class="karte sachen-karte">
			<ul class="sachen" aria-label="Sachen zum Erledigen">
				{#each sichtbareSachen as e, i (erledigenSchluessel(e))}
					{#if e.art === 'abschied'}
						<!-- P9f2b §3.2: gemeldeter Abschied, nach dem Nachfragen gedämpft. -->
						{@const wer = name(e.miniId)}
						{@const tag = e.am.slice(0, 10)}
						{@const schluessel = erledigenSchluessel(e)}
						<ErledigenZeile
							datum={tag}
							ton={zeitFarbe[zeitAm(tag)]}
							titel={abschiedTitel(wer, e.ab, e.nachfragen)}
							meta="{e.nachfragen ? 'nachgefragt' : 'gemeldet'} am {formatTag(e.am)}"
							status={{ ton: 'wartet', text: 'wartet' }}
							gedaempft={e.nachfragen}
						>
							{#snippet zusatz()}
								{#if e.grund}<p class="grund">Grund: {e.grund}</p>{/if}
							{/snippet}
							{#snippet knoepfe()}
								<Knopf
									variante="haupt"
									aria-label="Abschied von {wer} bestätigen"
									onclick={() => onabschiedBestaetigen(e)}>Bestätigen</Knopf
								>
								{#if e.nachfragen}
									<Knopf
										aria-label="Doch nicht: Abschied von {wer}"
										onclick={() => onabschiedDochNicht(e)}>Doch nicht</Knopf
									>
								{:else}
									<ErfolgKnopf
										aria-label="Nachfragen: Abschied von {wer}"
										art="erinnern"
										ansage="Vermerkt"
										pruefen={() =>
											offeneAbschiede().some((a) => a.id === e.abschiedId && a.stand === 'offen')}
										gesperrt={laeuftSache === schluessel}
										onlaeuft={laeuftIn(schluessel)}
										onaktion={() => abschiedNachfragenJetzt(e.abschiedId)}>Nachfragen</ErfolgKnopf
									>
								{/if}
							{/snippet}
						</ErledigenZeile>
					{:else if e.art === 'gewand'}
						<!-- P9f2b §1.1: „Gewand wird zu klein“ von der Familie. -->
						{@const wer = name(e.miniId)}
						{@const tag = e.am.slice(0, 10)}
						{@const schluessel = erledigenSchluessel(e)}
						{@const wahl = neueGroesse(e.meldungId, e.groesse)}
						{@const frei = istGewandGroesse(wahl) ? freiesIn(wahl) : undefined}
						<ErledigenZeile
							datum={tag}
							ton={zeitFarbe[zeitAm(tag)]}
							titel={gewandMeldungTitel(wer, e.groesse)}
							meta="gemeldet am {formatTag(e.am)}"
							status={{ ton: 'wartet', text: 'wartet' }}
						>
							{#snippet zusatz()}
								{#if frei && !gewandGleich(wahl, gewandVon(e.miniId))}<label class="tausch">
										<input
											type="checkbox"
											checked={!ohneTausch[e.meldungId]}
											onchange={(ev) =>
												(ohneTausch = {
													...ohneTausch,
													[e.meldungId]: !ev.currentTarget.checked
												})}
										/>
										Nr. {frei.nummer} aus der Sakristei mitgeben (frei in {frei.groesse})
									</label>{/if}
							{/snippet}
							{#snippet knoepfe()}
								<span class="groesse-wahl">
									<Auswahlfeld
										aria-label="Neue Größe für {wer}"
										vorschlaege={GEWAND_VORSCHLAEGE}
										listeName="Gewandgrößen"
										maxlength={GEWAND_MAX_ZEICHEN}
										wert={wahl}
										oneingabe={(w) => (neueGroessen = { ...neueGroessen, [e.meldungId]: w })}
									/>
								</span>
								<ErfolgKnopf
									art="abhaken"
									variante="haupt"
									aria-label="Erledigt: Gewand von {wer} auf {wahl}"
									ansage="Erledigt"
									pruefen={() => istGewandGroesse(wahl)}
									gesperrt={laeuftSache === schluessel}
									onlaeuft={laeuftIn(schluessel)}
									fokusZiel={() => erledigenKopf}
									onaktion={() => gewandNeu(e.meldungId, e.miniId, wahl)}>Erledigt</ErfolgKnopf
								>
								<ErfolgKnopf
									art="passt"
									aria-label="Passt noch: Gewand von {wer}"
									ansage="Erledigt"
									gesperrt={laeuftSache === schluessel}
									onlaeuft={laeuftIn(schluessel)}
									fokusZiel={() => erledigenKopf}
									onaktion={() => gewandPasst(e.meldungId)}>Passt noch</ErfolgKnopf
								>
							{/snippet}
						</ErledigenZeile>
					{:else}
						{@const g = e.gottesdienst}
						{@const tag = g.start.slice(0, 10)}
						{@const farbe = zeitFarbe[zeitAm(tag)]}
						{#if e.art === 'werWarDa'}
							<ErledigenZeile
								datum={tag}
								ton={farbe}
								titel="Wer war da?"
								meta="{formatTag(g.start)} · {formatUhrzeit(g.start)} · {g.titel}"
								feiertag={g.feiertag}
								status={{ ton: 'wartet', text: 'noch offen' }}
							>
								{#snippet knoepfe()}
									<Knopf
										variante={i === 0 ? 'haupt' : 'neben'}
										aria-label="Abhaken: Wer war da am {formatTag(g.start)}?"
										onclick={() => onabhaken(g.id)}>Abhaken</Knopf
									>
								{/snippet}
							</ErledigenZeile>
						{:else if e.art === 'extra'}
							{@const wer = name(e.miniId)}
							{@const bei = extraBei(e.extraArt, g.titel)}
							{@const voll = istBesetzt(e.terminId)}
							<ErledigenZeile
								datum={tag}
								ton={farbe}
								titel={`${wer} kann ${bei}`}
								meta="{tagKurz(tag)} · {formatUhrzeit(g.start)} · {g.ort}"
								status={voll
									? { ton: 'alle', text: 'Schon besetzt' }
									: { ton: 'wartet', text: 'wartet auf Bestätigung' }}
							>
								{#snippet zusatz()}
									{#if voll}<p>Ablehnen oder unter Bearbeiten mehr Minis suchen.</p>{/if}
								{/snippet}
								<!-- Ist der Dienst schon besetzt, bleibt nur „Ablehnen“. -->
								{#snippet knoepfe()}
									{#if !voll}
										<ErfolgKnopf
											art="aufnehmen"
											variante="haupt"
											aria-label="Bestätigen: {wer} {bei} am {formatTag(g.start)}"
											ansage="Bestätigt"
											pruefen={() => darfBestaetigen(e.terminId, e.miniId)}
											gesperrt={laeuftSache === erledigenSchluessel(e)}
											onlaeuft={laeuftIn(erledigenSchluessel(e))}
											fokusZiel={() => erledigenKopf}
											onaktion={() => extraMeldungBestaetigen(e.terminId, e.miniId)}
											>Bestätigen</ErfolgKnopf
										>
									{/if}
									<ErfolgKnopf
										art="ablehnen"
										aria-label="Ablehnen: {wer} {bei} am {formatTag(g.start)}"
										ansage="Abgelehnt"
										pruefen={() => darfAblehnen(e.terminId, e.miniId)}
										gesperrt={laeuftSache === erledigenSchluessel(e)}
										onlaeuft={laeuftIn(erledigenSchluessel(e))}
										fokusZiel={() => erledigenKopf}
										onaktion={() => extraMeldungAblehnen(e.terminId, e.miniId)}
										>Ablehnen</ErfolgKnopf
									>
								{/snippet}
							</ErledigenZeile>
						{:else if e.art === 'extraAbsprung'}
							<!-- Nachtrag F2/F7: bestätigt, kann aber doch nicht; der Platz ist wieder frei. -->
							{@const wer = name(e.miniId)}
							<ErledigenZeile
								datum={tag}
								ton={farbe}
								titel={`${wer} kann doch nicht`}
								meta="{tagKurz(tag)} · {g.titel} · {formatUhrzeit(g.start)} · {g.ort}"
								status={{ ton: 'fehlt', text: 'Platz wieder frei' }}
							>
								{#snippet knoepfe()}
									<ErfolgKnopf
										art="gelesen"
										aria-label="Verstanden: {wer} kann am {formatTag(
											g.start
										)} doch nicht ({g.titel})"
										ansage="Erledigt"
										pruefen={() => darfAbsprungQuittieren(e.terminId, e.miniId)}
										fokusZiel={() => erledigenKopf}
										onaktion={() => extraAbsprungVerstanden(e.terminId, e.miniId)}
										>Verstanden</ErfolgKnopf
									>
								{/snippet}
							</ErledigenZeile>
						{:else}
							{@const v = e.vertretung}
							<!--
						Nur „Bestätigen“ ist gefüllt, alles andere hat einen Umriss.
						Ausnahme von „ein gefüllter Knopf je Ansicht“ (Designbild §2):
						Stehen mehrere Vertretungen an, hat jede Zeile genau einen
						gefüllten Knopf, die erwartete Hauptaktion (Spez. §2.2).
					-->
							<ErledigenZeile
								datum={tag}
								ton={farbe}
								titel={e.art === 'wartet'
									? `${name(v.uebernimmt)} übernimmt für ${name(v.von)}`
									: `${name(v.von)} kann nicht`}
								meta="{tagKurz(tag)} · {formatUhrzeit(g.start)} · {g.titel}"
								feiertag={g.feiertag}
								status={e.art === 'wartet'
									? { ton: 'wartet', text: 'wartet auf Bestätigung' }
									: { ton: 'gesucht', text: 'noch ohne Vertretung' }}
							>
								{#snippet zusatz()}
									{#if e.art === 'ohne' && v.automatisch}
										<p>Aus einer Abwesenheit.</p>
									{/if}
								{/snippet}
								{#snippet knoepfe()}
									{#if e.art === 'wartet'}
										<Knopf
											variante="haupt"
											aria-label="Bestätigen: {name(v.uebernimmt)} übernimmt am {formatTag(
												g.start
											)} für {name(v.von)}"
											onclick={() => onbestaetigen(v, g)}>Bestätigen</Knopf
										>
										<Knopf
											aria-label="Ablehnen: {name(v.uebernimmt)} am {formatTag(g.start)} für {name(
												v.von
											)}"
											onclick={() => onablehnen(v, g)}>Ablehnen</Knopf
										>
									{:else}
										<Knopf
											aria-label="Jemanden eintragen für {name(v.von)} am {formatTag(g.start)}"
											onclick={() => oneintragen(v)}>Jemanden eintragen</Knopf
										>
									{/if}
								{/snippet}
							</ErledigenZeile>
						{/if}
					{/if}
				{/each}
			</ul>
			{#if erledigen.length > SACHEN_KURZ}
				<button
					type="button"
					class="weitere"
					aria-expanded={alleSachen}
					onclick={() => (alleSachen = !alleSachen)}
					>{alleSachen ? 'Weniger zeigen' : `+ ${erledigen.length - SACHEN_KURZ} weitere`}</button
				>
			{/if}
		</div>
	{/if}
</section>

<style>
	.tausch {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		cursor: pointer;
	}
	.tausch input {
		width: 20px;
		height: 20px;
		accent-color: var(--akzent);
	}
	/* P9f2b §3.2: Grund eines Abschieds, nur für die Leitung. */
	.grund {
		font-size: var(--text-mittel);
		color: var(--text);
		overflow-wrap: anywhere;
	}
	.erledigt {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
	}
	.erledigt img {
		flex: none;
	}
	.erledigt p {
		margin: 0;
		color: var(--text-leise);
	}
	.erledigt strong {
		display: block;
		color: var(--text);
	}
	/* Abschnitt: Überzeile und eine Karte (Designbild §3), 8 px dazwischen. */
	.teil {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.ueberzeile-zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		height: 24px;
	}
	.ueberzeile {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	/* Karte mit Zeilen: weiß, feine Linie, kein Schatten (Designbild §2). */
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		min-width: 0;
	}
	/* „Bitte erledigen“: Zeilen in einer Karte, darunter „+ n weitere“. */
	.sachen-karte {
		overflow: hidden;
	}
	/* P9f2b: Auswahl „Neue Größe“ in der Gewand-Zeile, 44 px wie die Knöpfe. */
	.groesse-wahl {
		display: flex;
		width: 9.5rem;
		max-width: 100%;
	}
	.sachen {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.weitere {
		display: block;
		width: 100%;
		min-height: 44px;
		border: 0;
		border-top: 1px solid var(--farbe-linie);
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
	}
	/* Die Karte schneidet ab (runde Ecken): Fokusring nach innen. */
	.weitere:focus-visible {
		outline-offset: -4px;
		transition: background-color 0.15s;
	}
	.weitere:is(:hover, :focus-visible) {
		background: var(--hintergrund);
	}
</style>
