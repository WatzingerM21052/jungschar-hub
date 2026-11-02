<script lang="ts">
	import { resolve } from '$app/paths';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import KindVerwalten from '#lib/components/gruppe/KindVerwalten.svelte';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import AbholungBearbeiten from '#lib/components/meinkind/AbholungBearbeiten.svelte';
	import ErlaubnisseBearbeiten from '#lib/components/meinkind/ErlaubnisseBearbeiten.svelte';
	import NotfallkarteBearbeiten from '#lib/components/meinkind/NotfallkarteBearbeiten.svelte';
	import StammdatenBearbeiten from '#lib/components/meinkind/StammdatenBearbeiten.svelte';
	import Abschnitt from '#lib/components/stammblatt/Abschnitt.svelte';
	import AusweisKarte from '#lib/components/stammblatt/AusweisKarte.svelte';
	import ErlaubnisRaster from '#lib/components/stammblatt/ErlaubnisRaster.svelte';
	import HinweisBearbeiten from '#lib/components/stammblatt/HinweisBearbeiten.svelte';
	import KinderListe from '#lib/components/stammblatt/KinderListe.svelte';
	import PapierNachweise from '#lib/components/stammblatt/PapierNachweise.svelte';
	import VorschlagMachen from '#lib/components/stammblatt/VorschlagMachen.svelte';
	import VorschlagMarke from '#lib/components/stammblatt/VorschlagMarke.svelte';
	import { allergenName, type AllergenId } from '#lib/allergene.ts';
	import {
		darfIchSehen,
		gruppePerId,
		ich,
		kindPerId,
		sichtbareGruppen
	} from '#lib/demo/auswahl.svelte.ts';
	import { gruppenMarke, gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import {
		abholungAnsehen,
		demo,
		glRechtFehlt,
		notfallkarteOeffnen
	} from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { tagPlus } from '#lib/leitung.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { einmalProBesuch } from '#lib/verwaltung/einmal.ts';
	import {
		gesundheitGueltig,
		mitgliedEntscheidetSelbst,
		widerrufLaeuftBis
	} from '#lib/verwaltung/einwilligung.ts';
	import { istKindVonPerson } from '#lib/verwaltung/doppelrolle.ts';
	import { fotosMarke, fotosWirksam } from '#lib/verwaltung/fotos.ts';
	import { papierErlaubt, stammblattDurchLeitung } from '#lib/verwaltung/papier.ts';
	import { meineAktivenEinteilungen } from '#lib/demo/einteilungAktionen.svelte.ts';
	import { istVerwaltung, leitetGruppeVon, teamDarfKind } from '#lib/verwaltung/rechte.ts';
	import {
		alterAm,
		datumText,
		erlaubnisStand,
		geburtstagText,
		vorschlagFuer
	} from '#lib/verwaltung/stammblatt.ts';
	import { MediaQuery } from 'svelte/reactivity';
	import type { PageProps } from './$types';

	/*
	 * Stammblatt eines Kindes (Spez. §3, Entwurf A): Kopf mit Marken, darunter
	 * Abschnitte zum Aufklappen. Nur hier steht der volle Nachname, nur für die
	 * Leitung der eigenen Gruppe. Am PC (Entwurf F) links die Kinder der Gruppe,
	 * die Abschnitte fest offen, nur die Notfallkarte zum Aufklappen, rechts
	 * Sprungmarken. Notfallkarte und Abholung werden protokolliert, sobald ihr
	 * Inhalt erscheint, einmal pro Seitenbesuch und Kind.
	 */
	let { data }: PageProps = $props();

	const heute = demoStichtag(tagSchluessel(new Date()));
	const amPc = new MediaQuery('min-width: 960px');
	// Sprungmarken brauchen Platz neben Liste und Stammblatt.
	const mitSprungmarken = new MediaQuery('min-width: 1240px');
	const gefunden = $derived(kindPerId(data.kindId));
	const sichtbar = $derived(gefunden && darfIchSehen(gefunden, heute) ? gefunden : undefined);
	const kind = $derived(sichtbar!);
	// Ohne Eltern-Konto (Spez. §4.4, Paket 5b Task 5): Papier-Erklärungen statt
	// Zustimmung der Eltern. Das Stammblatt pflegen dann die GL der Gruppe (mit
	// dem Recht „Stammblatt“) und die Verwaltung, nie eine nur eingeteilte GL.
	const papier = $derived(sichtbar ? papierErlaubt(kind) : false);
	// Gruppenverwaltung nur bei Kindern der eigenen Gruppen oder als Verwaltung
	// (Spez. §1, Gesamt-Review F1): Abzeichen entfernen, ⋯-Menü, Stammblatt pflegen.
	const verwaltung = $derived(istVerwaltung(ich()));
	const eigeneGruppe = $derived(
		sichtbar ? verwaltung || leitetGruppeVon(ich(), kind, demo.gruppen) : false
	);
	// Mithelfen im Team (Paket 5c): auch eingeteilte GL während der Einteilung,
	// für Vorschläge und den Hinweis für die Leitung.
	const team = $derived(
		sichtbar ? teamDarfKind(ich(), kind, demo.gruppen, demo.einteilungen, heute) : false
	);
	// GL zugleich Elternteil (Entscheidung 23.10./30.10.): Am eigenen Kind gibt
	// es keine GL-Vorschläge (lehnt auch `vorschlagMachen` ab), Einwilligungen
	// und Notfallkarte regelt die Person als Elternteil unter „Meine Kinder“.
	// Anwesenheit, Abzeichen und der Hinweis für die Leitung bleiben.
	const eigenesKind = $derived(sichtbar ? istKindVonPerson(kind, demo.ichId, demo.konten) : false);
	// Fix M-1: Ohne Eltern-Konto schlägt eine nur eingeteilte GL keine
	// Erlaubnisse vor (nur Allergien); die eigene GL pflegt sie direkt.
	const erlaubnisVorschlag = $derived(
		sichtbar
			? team &&
					!eigenesKind &&
					!glRechtFehlt('stammblatt') &&
					(eigeneGruppe || !stammblattDurchLeitung(kind))
			: false
	);
	// Nur über eine Einteilung hier: ein Satz, was man darf und bis wann, aber
	// nur mit mindestens einem Recht zum Mithelfen (Fix M-6).
	const kannMithelfen = $derived(
		!glRechtFehlt('stammblatt') || !glRechtFehlt('abzeichen') || !glRechtFehlt('anwesenheit')
	);
	const ueberEinteilung = $derived.by(() => {
		if (!sichtbar || eigeneGruppe || !kannMithelfen) return undefined;
		const treffer = meineAktivenEinteilungen(heute).find(({ einteilung }) =>
			einteilung.kinder.includes(kind.id)
		);
		return treffer
			? { titel: treffer.termin?.titel ?? 'eine Aktion', bis: datumText(treffer.einteilung.bis) }
			: undefined;
	});
	const darfPflegen = $derived(
		sichtbar ? stammblattDurchLeitung(kind) && !glRechtFehlt('stammblatt') && eigeneGruppe : false
	);
	// Gesamt-Review F2: Nach dem Eltern-Beitritt, dem Trennen oder dem Ausschalten
	// von „Ohne Eltern-Konto“ bleiben die Nachweise für die Verwaltung erreichbar
	// (ansehen, löschen, Widerruf eintragen), Hochladen nur bei `papierErlaubt`.
	const zustimmungenZeigen = $derived(
		papier || (sichtbar ? verwaltung && (kind.papier?.length ?? 0) > 0 : false)
	);
	// Ohne Recht „Stammblatt“ (Paket 5b Task 6): keine Vorschläge, kein Hinweis
	// bearbeiten, keine Papier-Erklärungen. Ohne Recht „Abzeichen“ kein Entfernen.
	const ohneStammblatt = $derived(glRechtFehlt('stammblatt'));
	const ohneAbzeichen = $derived(glRechtFehlt('abzeichen'));
	let ohneKontoInfo = $state(false);
	// Paket 5d: Anmerkungen gekoppelter Eltern eines volljährigen Mitglieds,
	// nur lesend. Nie die Kopplung selbst oder was die Eltern sehen.
	const anmerkungen = $derived(
		sichtbar
			? (kind.infoEltern ?? []).flatMap((k) =>
					k.anmerkung
						? [
								{
									kontoId: k.kontoId,
									name: demo.konten.find((x) => x.id === k.kontoId)?.name ?? 'Familie',
									...k.anmerkung
								}
							]
						: []
				)
			: []
	);
	const sprungmarken = $derived([
		{ id: 'stammdaten', text: 'Stammdaten' },
		{ id: 'erlaubnisse', text: wortschatz.erlaubnisse.name },
		{ id: 'abholung', text: 'Abholung' },
		{ id: 'notfall', text: wortschatz.notfallkarte.name },
		...(zustimmungenZeigen ? [{ id: 'zustimmungen', text: 'Zustimmungen' }] : []),
		{ id: 'hinweis', text: wortschatz.hinweisLeitung.name },
		...(anmerkungen.length ? [{ id: 'anmerkung-eltern', text: 'Anmerkung' }] : []),
		{ id: 'pass', text: wortschatz.abenteuerPass.name }
	]);
	// Kinder, die die Verantwortliche/der Admin ohne Gruppe sieht (Spez. §3), haben keine erste Gruppe.
	// Sondergruppen wie die Minis sind keine Jungschar-Gruppe: dann zählt die erste echte Gruppe.
	const gruppe = $derived(
		sichtbar
			? sichtbar.gruppen.map((id) => gruppePerId(id)).find((g) => g !== undefined)
			: undefined
	);
	const gruppenLabel = $derived(
		gruppe
			? `Gruppe ${gruppe.name}`
			: sichtbar?.gruppen.length
				? gruppenMarke(sichtbar.gruppen[0])
				: 'ohne Gruppe'
	);
	// Rücklink (B1 §6): „← Gruppe {Name}“ führt zur ersten Gruppe des Kindes, die
	// man sieht (bei mehreren Gruppen nicht einfach die erste). Sonst (ohne
	// Gruppe, nur Minis, nur fremde Gruppen) zum Leitungsraum.
	const rueckGruppe = $derived.by(() => {
		if (!sichtbar) return undefined;
		const meine = sichtbareGruppen();
		return sichtbar.gruppen
			.map((id) => meine.find((g) => g.id === id))
			.find((g) => g !== undefined);
	});
	const gruppenNamen = $derived(
		sichtbar ? kind.gruppen.map((id) => gruppenName(id)).join(', ') : ''
	);
	const alter = $derived(
		sichtbar && kind.geburtsdatum ? alterAm(kind.geburtsdatum, heute) : undefined
	);
	const alterUndGeburtstag = $derived(
		sichtbar && kind.geburtsdatum
			? `${alter} Jahre · Geburtstag ${geburtstagText(kind.geburtsdatum)}`
			: 'Alter offen'
	);

	const stunden = $derived(
		sichtbar && gruppe
			? demo.termine.filter(
					(t) => t.gruppe === gruppe.id && t.start.slice(0, 10) <= heute && t.id in demo.anwesenheit
				)
			: []
	);
	const dabei = $derived(stunden.filter((t) => demo.anwesenheit[t.id].includes(kind.id)).length);

	const stand = $derived(
		sichtbar ? erlaubnisStand(kind.erlaubnisse) : { ja: 0, nein: 0, offen: 0 }
	);
	// Notfallkarte nur mit gültiger Einwilligung in Gesundheitsdaten (Spez. §4.5).
	// Läuft ein Widerruf, bleibt sie bis zum Ende der angemeldeten Aktionen sichtbar.
	const gesundheit = $derived(sichtbar ? gesundheitGueltig(kind.einwilligung, heute) : false);
	// Kopf-Marke zählt nur sichtbare Vorschläge: eine Allergie ohne gültige
	// Einwilligung ist in der Notfallkarte ausgeblendet, zählt darum auch hier
	// nicht mit (Follow-up F, Task 3 Review).
	const vorschlaege = $derived(
		sichtbar
			? kind.vorschlaege.filter((v) => v.aenderung.bereich !== 'allergie' || gesundheit).length
			: 0
	);
	const widerrufBis = $derived.by(() => {
		const bis = sichtbar ? widerrufLaeuftBis(kind.einwilligung, heute) : undefined;
		return bis ? datumText(tagPlus(bis, -1)) : undefined;
	});
	const widerrufen = $derived(sichtbar ? !!kind.einwilligung.gesundheit?.widerrufenAm : false);
	// Volljähriges Mitglied mit eigenem Konto entscheidet allein: „{Vorname} hat …“
	// statt „Die Eltern haben …“ (Follow-up E, Task 3 Review).
	const volljaehrig = $derived(sichtbar ? mitgliedEntscheidetSelbst(kind, heute) : false);
	// Offener Wechsel aus einer Gruppe des Kindes: als Marke im Kopf.
	const wechselZiel = $derived.by(() => {
		const w = sichtbar ? demo.wechsel.find((x) => x.kindId === kind.id) : undefined;
		return w ? (gruppePerId(w.nachGruppe)?.name ?? w.nachGruppe) : undefined;
	});
	const abzeichenAnzahl = $derived(sichtbar ? (demo.abzeichen[kind.id]?.length ?? 0) : 0);

	// Kurzname für die Zusammenfassung: „Milch (inkl. Laktose)“ → „Milch“.
	const kurzAllergen = (id: AllergenId) => allergenName(id).replace(/\s*\(.*\)$/, '');
	// Vorschläge zum Entfernen einer Allergie: das Allergen steht nicht mehr in der Liste.
	const entfernteAllergene = $derived(
		sichtbar
			? [
					...new Set(
						kind.vorschlaege.flatMap((v) =>
							v.aenderung.bereich === 'allergie' &&
							!v.aenderung.hinzufuegen &&
							!kind.notfall.allergene.includes(v.aenderung.allergen)
								? [v.aenderung.allergen]
								: []
						)
					)
				]
			: []
	);

	function ersteWoerter(text: string, anzahl = 5): string {
		const woerter = text.trim().split(/\s+/);
		return woerter.length > anzahl ? `${woerter.slice(0, anzahl).join(' ')} …` : text;
	}

	// Einmal pro Seitenbesuch und Kind protokollieren (Spez. §6). Neuer Merker je
	// Kind: Wer in der Liste zu einem anderen Kind und zurück wechselt, besucht neu.
	const kindId = $derived(data.kindId);
	const einmal = $derived.by(() => {
		void kindId;
		return einmalProBesuch();
	});

	// Sprungmarke auf die Notfallkarte klappt sie auf (protokolliert wie ein Klick).
	function springen(id: string) {
		const ziel = document.getElementById(id);
		if (ziel instanceof HTMLDetailsElement) ziel.open = true;
	}
</script>

<svelte:head>
	<title>{sichtbar ? `${kind.vorname} · ${gruppenLabel}` : 'Kind'} · Jungschar-Hub</title>
</svelte:head>

{#if sichtbar}
	{#if rueckGruppe}
		<RueckLink
			href="{resolve('/leitung/gruppe')}?gruppe={encodeURIComponent(rueckGruppe.id)}#kinder"
			text="Gruppe {rueckGruppe.name}"
			bezeichnung="Zurück zur Gruppe {rueckGruppe.name}"
		/>
	{:else}
		<RueckLink
			href={resolve('/leitung')}
			text="Leitungsraum"
			bezeichnung="Zurück zum Leitungsraum"
		/>
	{/if}
	<div
		class="ansicht"
		class:pc={amPc.current}
		class:mit-marken={amPc.current && mitSprungmarken.current}
	>
		{#if amPc.current}
			<div class="liste">
				{#if gruppe}
					<KinderListe gruppeId={gruppe.id} aktivId={kind.id} />
				{/if}
			</div>
		{/if}

		<div class="blatt">
			<div class="kopf">
				<SeitenKopf
					titel="{kind.vorname} {kind.nachname}"
					untertitel="{alterUndGeburtstag} · {gruppenNamen || 'ohne Gruppe'}"
				/>
				<div class="menue">
					{#key kind.id}<KindVerwalten {kind} stichtag={heute} />{/key}
				</div>
			</div>

			{#key kind.id}
				<div class="stammblatt">
					{#if eigenesKind}
						<InfoBox>
							{kind.vorname} ist dein Kind. Erlaubnisse, Einwilligungen, Notfallkarte und Vorschläge regelst
							du als Elternteil unter „Meine Kinder“.
							<a class="zu-familie" href={resolve('/mehr/kinder/[kind]', { kind: kind.id })}
								>Zu Meine Kinder</a
							>
						</InfoBox>
					{/if}
					{#if ueberEinteilung}
						<p class="erklaerung">
							Du bist für {ueberEinteilung.titel} eingeteilt und kannst bis {ueberEinteilung.bis} mithelfen.
						</p>
					{/if}
					<!-- Die Foto-Marke steht immer da (Design-Runde D2), darum auch die Liste. -->
					<ul class="marken" aria-label="Auf einen Blick">
						{#if kind.ohneElternKonto}
							<li class="mit-info">
								<span class="marke">Ohne Eltern-Konto</span>
								<button
									type="button"
									class="info-knopf"
									aria-expanded={ohneKontoInfo}
									aria-controls="ohne-konto-info"
									aria-label="Was heißt „Ohne Eltern-Konto“?"
									onclick={() => (ohneKontoInfo = !ohneKontoInfo)}
									><span aria-hidden="true">ⓘ</span></button
								>
							</li>
						{/if}
						{#if gesundheit && kind.notfall.allergene.length}
							<!-- Design-Runde D1: nennt die Allergene und springt zur Notfallkarte, öffnet
								     sie aber nicht (kein `springen`, darum kein Protokolleintrag). -->
							<li>
								<a class="marke warnung allergie-chip" href="#notfall"
									><span aria-hidden="true">⚠</span> Allergie: {kind.notfall.allergene
										.map(kurzAllergen)
										.join(', ')}</a
								>
							</li>
						{/if}
						{#if widerrufBis}
							<li class="marke vorschlag">✎ Widerruf läuft bis {widerrufBis}</li>
						{/if}
						<li class="marke">{fotosMarke(fotosWirksam(kind, heute))}</li>
						{#if kind.erlaubnisse.alleinHeim === true}
							<li class="marke">Allein heim: ja</li>
						{/if}
						{#if wechselZiel}
							<li class="marke">Wechsel zu {wechselZiel} vorgeschlagen</li>
						{/if}
						{#if vorschlaege}
							<li class="marke vorschlag">
								{vorschlaege}
								{vorschlaege === 1 ? 'Vorschlag offen' : 'Vorschläge offen'}
							</li>
						{/if}
					</ul>
					{#if kind.ohneElternKonto && ohneKontoInfo}
						<p class="erklaerung" id="ohne-konto-info">
							Die Erziehungsberechtigten haben kein Konto. Die Gruppenleitung pflegt das Stammblatt,
							Zustimmungen kommen als unterschriebene Erklärung.
						</p>
					{/if}

					{#if ohneStammblatt}
						<div class="nicht-frei"><NichtFreigeschaltet /></div>
					{/if}

					<div class="abschnitte">
						<Abschnitt
							id="stammdaten"
							symbol="🪪"
							titel="Stammdaten"
							zusammenfassung="Rufname, Geburtstag, T-Shirt"
							fest={amPc.current}
							offen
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
								<div>
									<dt>Gruppen</dt>
									<dd>{gruppenNamen || '—'}</dd>
								</div>
								<div>
									<dt>Anwesenheit</dt>
									<dd>
										{stunden.length
											? `War bei ${dabei} von ${stunden.length} eingetragenen Gruppenstunden`
											: 'Noch keine Anwesenheit eingetragen'}
									</dd>
								</div>
							</dl>
							{#if darfPflegen}
								<div class="aktion">
									<StammdatenBearbeiten {kind} stichtag={heute} />
								</div>
							{/if}
						</Abschnitt>

						<Abschnitt
							id="erlaubnisse"
							symbol="🚸"
							titel={wortschatz.erlaubnisse.name}
							zusammenfassung="{stand.ja} ja · {stand.nein} nein{stand.offen
								? ` · ${stand.offen} offen`
								: ''}"
							fest={amPc.current}
						>
							<ErlaubnisRaster {kind} />
							<div class="aktion">
								{#if darfPflegen}
									<ErlaubnisseBearbeiten {kind} stichtag={heute} />
								{:else if erlaubnisVorschlag}
									<VorschlagMachen {kind} bereich="erlaubnis" stichtag={heute} />
								{/if}
							</div>
						</Abschnitt>

						<Abschnitt
							id="abholung"
							symbol="👨‍👧"
							titel="Abholung"
							zusammenfassung="{kind.abholung.length} {kind.abholung.length === 1
								? 'Person'
								: 'Personen'}"
							fest={amPc.current}
							onzeigen={() => einmal(`${kind.id}:abholung`, () => abholungAnsehen(kind.id))}
						>
							{#if darfPflegen}
								<AbholungBearbeiten {kind} stichtag={heute} darf leerText="Niemand eingetragen." />
							{:else if kind.abholung.length}
								<dl class="zeilen">
									{#each kind.abholung as p, i (i)}
										<div>
											<dt class="person">{p.name} ({p.beziehung})</dt>
											<dd class="nummer">{p.telefon}</dd>
										</div>
									{/each}
								</dl>
							{:else}
								<p class="leise">Niemand eingetragen.</p>
							{/if}
						</Abschnitt>

						<Abschnitt
							id="notfall"
							symbol="🩹"
							titel={wortschatz.notfallkarte.name}
							ton="notfall"
							zusammenfassung={!gesundheit
								? widerrufen
									? 'keine Einwilligung'
									: 'nicht ausgefüllt'
								: kind.notfall.allergene.length
									? kind.notfall.allergene.map(kurzAllergen).join(', ')
									: 'keine Allergien'}
							onzeigen={gesundheit
								? () => einmal(`${kind.id}:notfall`, () => notfallkarteOeffnen(kind.id))
								: undefined}
						>
							{#if !gesundheit && darfPflegen}
								<p class="ohne-einwilligung">
									<strong
										>{widerrufen ? 'Keine Einwilligung (widerrufen)' : 'Nicht ausgefüllt'}</strong
									>
									<span class="leise">Erst die Erklärung zu Gesundheitsdaten hochladen.</span>
								</p>
							{:else if !gesundheit}
								<p class="ohne-einwilligung">
									<strong
										>{widerrufen ? 'Keine Einwilligung (widerrufen)' : 'Nicht ausgefüllt'}</strong
									>
									<span class="leise"
										>{volljaehrig
											? `${kind.vorname} hat ${
													widerrufen
														? 'die Einwilligung in Gesundheitsdaten widerrufen.'
														: 'noch nicht in Gesundheitsdaten eingewilligt.'
												}`
											: widerrufen
												? 'Die Eltern haben die Einwilligung in Gesundheitsdaten widerrufen.'
												: 'Die Eltern haben noch nicht in Gesundheitsdaten eingewilligt.'}
										{kind.vorname} darf trotzdem dabei sein.</span
									>
								</p>
							{:else}
								{#if widerrufBis}
									<p class="widerruf">
										{volljaehrig
											? `${kind.vorname} hat widerrufen.`
											: 'Die Eltern haben widerrufen.'}
										Sichtbar bis {widerrufBis}, damit {kind.vorname} bei den angemeldeten Aktionen sicher
										versorgt ist.
									</p>
								{/if}
								<dl class="zeilen">
									{#each kind.notfall.kontakte as k, i (i)}
										<div class="gestapelt">
											<dt>Kontakt {i + 1}</dt>
											<dd>
												<span class="person">{k.name} ({k.beziehung})</span>
												<span class="nummer">{k.telefon}</span>
											</dd>
										</div>
									{/each}
									<div class="gestapelt">
										<dt>Allergien</dt>
										<dd>
											{#if kind.notfall.allergene.length || entfernteAllergene.length}
												<ul class="allergien">
													{#each kind.notfall.allergene as a (a)}
														{@const v = vorschlagFuer(kind, { bereich: 'allergie', allergen: a })}
														<li>
															<strong>{allergenName(a)}</strong>
															{#if v}<VorschlagMarke vonName={v.vonName} />{/if}
														</li>
													{/each}
													{#each entfernteAllergene as a (a)}
														{@const v = vorschlagFuer(kind, { bereich: 'allergie', allergen: a })}
														<li>
															<s>{allergenName(a)}</s>
															<span class="leise">entfernt</span>
															{#if v}<VorschlagMarke vonName={v.vonName} />{/if}
														</li>
													{/each}
												</ul>
											{:else}
												<span class="leise">keine angegeben</span>
											{/if}
											{#if !darfPflegen && team && !ohneStammblatt && !eigenesKind}
												<span class="aktion">
													<VorschlagMachen {kind} bereich="allergie" stichtag={heute} />
												</span>
											{/if}
										</dd>
									</div>
									{#if kind.notfall.medikamente}
										<div class="gestapelt">
											<dt>Medikamente</dt>
											<dd>{kind.notfall.medikamente}</dd>
										</div>
									{/if}
									{#if kind.notfall.ernaehrung}
										<div class="gestapelt">
											<dt>Ernährung</dt>
											<dd>{kind.notfall.ernaehrung}</dd>
										</div>
									{/if}
									{#if kind.notfall.hinweis}
										<div class="gestapelt">
											<dt>Hinweis</dt>
											<dd>{kind.notfall.hinweis}</dd>
										</div>
									{/if}
								</dl>
								{#if darfPflegen}
									<div class="aktion">
										<NotfallkarteBearbeiten {kind} stichtag={heute} darfEinwilligen={false} />
									</div>
								{/if}
							{/if}
						</Abschnitt>

						{#if zustimmungenZeigen}
							<Abschnitt
								id="zustimmungen"
								symbol="📝"
								titel="Zustimmungen"
								zusammenfassung="Erklärungen auf Papier"
								fest={amPc.current}
							>
								<PapierNachweise {kind} stichtag={heute} />
							</Abschnitt>
						{/if}

						<Abschnitt
							id="hinweis"
							symbol="💬"
							titel={wortschatz.hinweisLeitung.name}
							zusammenfassung={kind.hinweisLeitung ? ersteWoerter(kind.hinweisLeitung) : '—'}
							fest={amPc.current}
						>
							{#if kind.hinweisLeitung}
								<p class="hinweis">{kind.hinweisLeitung}</p>
							{:else}
								<p class="leise">Kein Hinweis.</p>
							{/if}
							{#if team && !ohneStammblatt}
								<div class="aktion">
									<HinweisBearbeiten {kind} stichtag={heute} />
								</div>
							{/if}
						</Abschnitt>

						{#if anmerkungen.length}
							<Abschnitt
								id="anmerkung-eltern"
								symbol="👪"
								titel="Anmerkung der Eltern"
								zusammenfassung={anmerkungen.length === 1
									? 'eine Anmerkung'
									: `${anmerkungen.length} Anmerkungen`}
								fest={amPc.current}
							>
								<ul class="anmerkungen">
									{#each anmerkungen as a (a.kontoId)}
										<li>
											<span class="von">von {a.name}, {datumText(a.am)}</span>
											<p class="hinweis">{a.text}</p>
										</li>
									{/each}
								</ul>
							</Abschnitt>
						{/if}

						<Abschnitt
							id="pass"
							symbol="⭐"
							titel={wortschatz.abenteuerPass.name}
							ton="pass"
							zusammenfassung="{abzeichenAnzahl} Abzeichen"
							fest={amPc.current}
						>
							<AusweisKarte
								{kind}
								gruppe={gruppe?.name ??
									(kind.gruppen.length ? gruppenName(kind.gruppen[0]) : 'ohne Gruppe')}
								{alter}
								entfernbar={eigeneGruppe && !ohneAbzeichen}
							/>
						</Abschnitt>
					</div>
				</div>
			{/key}
		</div>

		{#if amPc.current && mitSprungmarken.current}
			<nav class="sprungmarken" aria-label="Sprungmarken">
				<ul>
					{#each sprungmarken as m (m.id)}
						<li><a href="#{m.id}" onclick={() => springen(m.id)}>{m.text}</a></li>
					{/each}
				</ul>
			</nav>
		{/if}
	</div>
{:else}
	<RueckLink href={resolve('/leitung')} text="Leitungsraum" bezeichnung="Zurück zum Leitungsraum" />
	<SeitenKopf titel="Kind nicht sichtbar" />
	<Leer
		titel={gefunden ? 'Dieses Kind gehört nicht zu deiner Gruppe.' : 'Dieses Kind gibt es nicht.'}
		text="Kinder anderer Gruppen siehst du nur, wenn du für einen gemeinsamen Termin eingeteilt bist."
	/>
{/if}

<style>
	.nicht-frei {
		margin-bottom: var(--abstand-3);
	}
	/* Am PC (Entwurf F): Kinderliste | Stammblatt | Sprungmarken. */
	.ansicht.pc {
		display: grid;
		grid-template-columns: 220px minmax(0, 1fr);
		gap: var(--abstand-6);
		align-items: start;
	}
	.ansicht.pc.mit-marken {
		grid-template-columns: 220px minmax(0, 720px) 150px;
	}
	.liste,
	.sprungmarken {
		position: sticky;
		top: 32px;
		max-height: calc(100vh - 64px);
		overflow-y: auto;
	}
	.blatt {
		min-width: 0;
	}
	/* ⋯-Menü rechts neben dem Kopf, auch am Handy (das Menü klappt nach links auf). */
	.kopf {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: var(--abstand-2);
		align-items: start;
		max-width: 720px;
	}
	.menue {
		padding-top: 2px;
	}
	.stammblatt {
		max-width: 720px;
		display: grid;
		/* Spalte darf schrumpfen: lange Zusammenfassungen sonst breiter als 390 px. */
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
	}
	.sprungmarken ul {
		list-style: none;
		margin: 0;
		padding: 0 0 0 var(--abstand-3);
		border-left: 2px solid var(--farbe-linie);
		display: grid;
		gap: 2px;
	}
	.sprungmarken a {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-klein);
		color: var(--text-leise);
		font-size: 14px;
		font-weight: 700;
		text-decoration: none;
	}
	.sprungmarken a:hover {
		background: var(--flaeche);
		color: var(--akzent);
	}
	.aktion {
		display: flex;
		margin-top: var(--abstand-3);
	}
	dd .aktion {
		flex-basis: 100%;
		margin-top: var(--abstand-2);
	}
	.marken {
		list-style: none;
		margin: -6px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		padding: var(--abstand-1) 11px;
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.mit-info {
		display: inline-flex;
		align-items: center;
	}
	.info-knopf {
		width: 44px;
		height: 44px;
		margin: -10px -6px -10px -2px;
		border: none;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-size: 18px;
		line-height: 1;
		cursor: pointer;
	}
	.info-knopf:hover,
	.info-knopf[aria-expanded='true'] {
		background: var(--akzent-hell);
	}
	.zu-familie {
		display: flex;
		width: fit-content;
		align-items: center;
		min-height: 44px;
		color: var(--akzent);
		font-weight: 700;
	}
	.erklaerung {
		margin: 0;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
		font-size: 14px;
	}
	.marke.warnung {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	/* Tippfläche 44 px, ohne den Chip optisch zu vergrößern. */
	.allergie-chip {
		position: relative;
		text-decoration: none;
	}
	.allergie-chip::after {
		content: '';
		position: absolute;
		inset: -12px 0;
	}
	.marke.vorschlag {
		background: var(--vorschlag-flaeche);
		color: var(--vorschlag-text);
		border: 1.5px dashed var(--vorschlag-rand);
		padding: 2.5px 9.5px; /* 1,5-px-Strichelrand ausgeglichen, gleich groß wie die anderen Marken */
	}
	.abschnitte {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-2);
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
	dt.person {
		color: var(--text);
	}
	.nummer {
		font-weight: 700;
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
	.hinweis {
		margin: var(--abstand-1) 0 0;
		overflow-wrap: anywhere;
	}
	.anmerkungen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.von {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.leise {
		margin: var(--abstand-1) 0 0;
		color: var(--text-leise);
		font-weight: 400;
	}
	.allergien .leise {
		margin: 0;
	}
	.ohne-einwilligung {
		margin: var(--abstand-1) 0 0;
		display: grid;
		gap: var(--abstand-1);
	}
	.ohne-einwilligung strong {
		color: var(--warnung);
	}
	.ohne-einwilligung .leise {
		margin: 0;
	}
	.widerruf {
		margin: 0 0 var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--vorschlag-flaeche);
		color: var(--vorschlag-text);
		border: 1.5px dashed var(--vorschlag-rand);
		font-size: 14px;
		font-weight: 700;
	}
</style>
