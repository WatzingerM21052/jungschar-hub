<script lang="ts">
	import { asset } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MinisPflegen from '#lib/components/minis/MinisPflegen.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import NeuerPlan from '#lib/components/minis/NeuerPlan.svelte';
	import MinisKatalog from '#lib/components/minis/katalog/MinisKatalog.svelte';
	import PlanDruck from '#lib/components/minis/PlanDruck.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { entwurfsWochen, type PlanGottesdienst } from '#lib/demo/minis.ts';
	import { ausgabeBeschriften } from '#lib/demo/minisPlanAktionen.svelte.ts';
	import {
		alleGottesdienste,
		alleMinis,
		eintragenHinderung,
		jetztLokal,
		uebernahmeAblehnen,
		vertretungBestaetigen,
		vertretungEintragen
	} from '#lib/demo/minisAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { offeneVertretungen, wartendeVertretungen } from '#lib/leitung.ts';
	import { szeneBild } from '#lib/bilder.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		wochenEnde,
		wochenHinweise,
		zielGroesse,
		type Ausgabe,
		type Vertretung,
		type WochenHinweis
	} from '#lib/minis/dienstwochen.ts';
	import { ausgabeTitelVon, GRUSS_MAX, TITEL_MAX, wochenDerAusgabe } from '#lib/minis/katalog.ts';
	import { ausgabeTitel, zeitAm, zeitFarbe } from '#lib/minis/kirchenjahr.ts';
	import { bitteErledigen, lageSatz, planEnde, tagKurz } from '#lib/minis/leitung.ts';
	import { darfMinisFuehren } from '#lib/verwaltung/rechte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Minis-Plan im Leitungsraum (Rework P9a/P9b, D4): Reiter Heute, Plan,
	 * Neuer Plan und Minis. „Heute“ sagt zuerst, was zu tun ist (Vertretungen
	 * bestätigen oder eintragen), daneben diese Woche und den Überblick. Dazu
	 * der veröffentlichte Plan lesend mit Hinweisen je Woche, ein neuer Plan
	 * zum Vorschlagen, Umstellen und Veröffentlichen, und die Minis.
	 */
	const jetzt = jetztLokal();
	const heute = jetzt.slice(0, 10);
	const uid = $props.id();

	type Bereich = 'heute' | 'plan' | 'neu' | 'minis';
	let bereich = $state<Bereich>('heute');

	const minis = $derived(alleMinis());
	const namen = $derived(new Map(minis.map((m) => [m.id, m.name])));
	const name = (id: string | undefined) => (id ? (namen.get(id) ?? 'Unbekannt') : '');
	const inVorbereitung = $derived(new Set(minis.filter((m) => m.inVorbereitung).map((m) => m.id)));
	const oberminis = $derived(new Set(minis.filter((m) => m.obermini).map((m) => m.id)));
	const fixeAnzahl = $derived(minis.filter((m) => !m.inVorbereitung).length);
	const gottesdienste = $derived(alleGottesdienste());
	const gd = (id: string) => gottesdienste.find((g) => g.id === id);
	const wann = (g: PlanGottesdienst) => `${formatTag(g.start)} · ${formatUhrzeit(g.start)}`;
	const nachBeginn = (a: Vertretung, b: Vertretung) =>
		(gd(a.gottesdienstId)?.start ?? '').localeCompare(gd(b.gottesdienstId)?.start ?? '');

	// Nur Vertretungen zu Gottesdiensten, die es (noch) im Kalender gibt.
	const wartend = $derived(
		// Nur kommende Gottesdienste: Vergangenes lässt sich nicht mehr bestätigen.
		wartendeVertretungen(demo.vertretungen, gottesdienste, jetzt).sort(nachBeginn)
	);
	const ohne = $derived(
		offeneVertretungen(demo.vertretungen, gottesdienste, jetzt).sort(nachBeginn)
	);

	const veroeffentlicht = $derived(demo.dienstwochen.filter((w) => w.veroeffentlicht));

	// D4 (Spez. §1): offene Punkte = „Bitte erledigen“; dieselbe Zahl im Satz und im Reiter.
	const erledigen = $derived(bitteErledigen(wartend, ohne, gottesdienste));
	const offenAnzahl = $derived(erledigen.length);
	// Svelte kürzt Leerraum am Rand von Blöcken: Leerzeichen als Ausdruck.
	const LEER = ' ';
	const satz = $derived(lageSatz(offenAnzahl, planEnde(veroeffentlicht, heute)));
	// Ziel je Woche wie im Vorschlag (`zielGroesse`, E-P9-8): 5, der Rest als Sechste.
	// Gezählt wird je Ausgabe ab 0 (P9c), so wie jeder Plan für sich vorgeschlagen wurde.
	const hinweise = $derived(
		Object.fromEntries(
			demo.ausgaben
				.flatMap((a) =>
					wochenDerAusgabe(a, veroeffentlicht)
						.filter((w) => !w.alle)
						.map((w, n): [string, WochenHinweis[]] => [
							w.id,
							wochenHinweise(w, minis, zielGroesse(fixeAnzahl, n))
						])
				)
				.filter(([, liste]) => liste.length > 0)
		)
	);

	// P9c: Entwurf im Regal (schraffiert), gewählte Ausgabe für den Druck.
	const entwurf = $derived.by(() => {
		const e = demo.minisEntwurf;
		if (!e || e.wochen.length === 0) return null;
		const wochen = entwurfsWochen(e, demo.zeitraeume);
		const beginnTage = wochen.map((w) => w.beginn).sort();
		const text = demo.minisEntwurfText;
		return {
			beginn: beginnTage[0],
			ende: wochenEnde(beginnTage[beginnTage.length - 1]),
			titel: text.titel?.trim() || ausgabeTitel(beginnTage),
			...(text.gruss?.trim() ? { gruss: text.gruss.trim() } : {}),
			wochen
		};
	});
	let gewaehlt = $state<string | null>(null);
	const druck = $derived.by(() => {
		if (gewaehlt === 'entwurf' && entwurf)
			return { titel: `Entwurf: ${entwurf.titel}`, gruss: entwurf.gruss, wochen: entwurf.wochen };
		const a = demo.ausgaben.find((x) => x.id === gewaehlt);
		return a
			? {
					titel: ausgabeTitelVon(a, veroeffentlicht),
					gruss: a.gruss,
					wochen: wochenDerAusgabe(a, veroeffentlicht)
				}
			: null;
	});

	// Dialog „Titel und Gruß ändern“ (P9c) mit Rückgängig über die Umkehr.
	let beschriftenFuer = $state<Ausgabe | null>(null);
	let beschriftenOffen = $state(false);
	let titelEingabe = $state('');
	let grussEingabe = $state('');
	let beschriftenFehler = $state('');
	const autoTitel = $derived(
		beschriftenFuer
			? ausgabeTitel(wochenDerAusgabe(beschriftenFuer, veroeffentlicht).map((w) => w.beginn))
			: ''
	);
	function beschriftenOeffnen(a: Ausgabe) {
		beschriftenFuer = a;
		titelEingabe = a.titel ?? '';
		grussEingabe = a.gruss ?? '';
		beschriftenFehler = '';
		beschriftenOffen = true;
	}
	function beschriftenPruefen(): boolean {
		beschriftenFehler =
			grussEingabe.trim().length > GRUSS_MAX ? `Der Gruß hat höchstens ${GRUSS_MAX} Zeichen.` : '';
		return !beschriftenFehler;
	}
	function beschriften() {
		if (!beschriftenFuer) return;
		const umkehr = ausgabeBeschriften(beschriftenFuer.id, {
			titel: titelEingabe,
			gruss: grussEingabe
		});
		if (umkehr) melden('Titel und Gruß geändert.', { rueckgaengig: umkehr });
		else melden('Nichts geändert.');
	}

	// Ein Dialog für „Bestätigen“ und „Ablehnen“.
	type Frage = {
		titel: string;
		text: string;
		knopf: string;
		gefaehrlich?: boolean;
		aktion: () => void;
	};
	let frage = $state<Frage | null>(null);
	let frageOffen = $state(false);
	function fragen(f: Frage) {
		frage = f;
		frageOffen = true;
	}

	function bestaetigenFragen(v: Vertretung, g: PlanGottesdienst) {
		const wer = name(v.uebernimmt);
		fragen({
			titel: 'Vertretung bestätigen?',
			text: `${wer} übernimmt am ${formatTag(g.start)} (${g.titel}) für ${name(v.von)}. Ab dann gilt die Vertretung für diesen Gottesdienst.`,
			knopf: 'Bestätigen',
			aktion: () => {
				const umkehr = vertretungBestaetigen(v.id);
				if (umkehr) melden(`Bestätigt: ${wer} übernimmt.`, { rueckgaengig: umkehr });
			}
		});
	}

	function ablehnenFragen(v: Vertretung, g: PlanGottesdienst) {
		fragen({
			titel: 'Übernahme ablehnen?',
			text: `${name(v.von)} bleibt am ${formatTag(g.start)} (${g.titel}) abgemeldet, die Abmeldung ist wieder für alle offen. ${name(v.uebernimmt)} übernimmt dann nicht.`,
			knopf: 'Ablehnen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = uebernahmeAblehnen(v.id);
				if (umkehr) melden('Abgelehnt, die Abmeldung ist wieder offen.', { rueckgaengig: umkehr });
			}
		});
	}

	// Vertretung von Hand (P9b Spez. §4): nur Minis, die einspringen können.
	let eintragenFuer = $state<Vertretung | null>(null);
	let eintragenOffen = $state(false);
	let eintragenWer = $state('');
	let eintragenFehlt = $state(false);
	function eintragenOeffnen(v: Vertretung) {
		eintragenFuer = v;
		eintragenWer = '';
		eintragenFehlt = false;
		eintragenOffen = true;
	}
	function eintragenPruefen(): boolean {
		eintragenFehlt = !eintragenWer;
		return !eintragenFehlt;
	}
	function eintragen() {
		const v = eintragenFuer;
		if (!v) return;
		const wer = eintragenWer;
		const umkehr = vertretungEintragen(v.id, wer);
		if (umkehr)
			melden(`Eingetragen und bestätigt: ${name(wer)} übernimmt für ${name(v.von)}.`, {
				rueckgaengig: umkehr
			});
	}

	// P0b: Den Plan führen nur Minis-Verantwortliche und die Verwaltung.
	const darf = $derived(darfMinisFuehren(ich()));
</script>

<svelte:head><title>{wortschatz.minisDienstplan.name} · Leitung · Jungschar-Hub</title></svelte:head
>

<!-- Kopfband (D4, Spez. §1): ab 600 px die Szene Kirchweg wie auf /minis. -->
<img
	class="kopfband"
	src={asset(szeneBild('kirchweg'))}
	alt=""
	width="1312"
	height="300"
	loading="lazy"
/>

<!-- Der Satz fasst die Lage zusammen (D4, Spez. §1); ohne Recht bleibt der bisherige. -->
<SeitenKopf
	titel={wortschatz.minisDienstplan.name}
	untertitel={darf
		? satz
		: 'Vertretungen bestätigen, den Plan im Blick behalten und neue Pläne erstellen.'}
/>

{#if !darf}
	<Leer
		bild="wegweiser"
		titel="Kein Zugriff"
		text="Den Minis-Plan führen nur Minis-Verantwortliche, Jungschar-Verantwortliche und Admin."
	/>
{:else}
	<div class="werkzeug">
		<Umschalter
			bezeichnung="Bereich"
			optionen={[
				// D4 (Spez. §1): „Heute“ mit der Zahl offener Punkte, wie bisher „Vertretung (n)“.
				{ id: 'heute', label: `Heute (${offenAnzahl})` },
				{ id: 'plan', label: 'Plan' },
				{ id: 'neu', label: 'Neuer Plan' },
				{ id: 'minis', label: 'Minis' }
			]}
			bind:wert={bereich}
		/>
	</div>

	{#if bereich === 'heute'}
		<!--
			Reiter „Heute“ (D4, Spez. §2): ab genug Breite zwei Spalten, links die
			Arbeit, rechts Bühne und Überblick (klebt oben, wie im Leitungsraum P7).
		-->
		<div class="heute-rahmen">
			<div class="heute">
				<div class="arbeit">
					<!--
						„Bitte erledigen“ (D4, Spez. §2.2): beide bisherigen Listen in einer
						Karte, nach Datum. Jede Sache ist eine Zeile (ein <li>) mit
						Datumsmarke, Titel, Text, Status und Knöpfen.
					-->
					<section class="teil erledigen" aria-labelledby="erledigen-{uid}">
						<div class="ueberzeile-zeile">
							<h2 class="ueberzeile" id="erledigen-{uid}">Bitte erledigen · {erledigen.length}</h2>
							<Erklaerung
								titel="Vertretungen"
								text="Eine Vertretung gilt erst, wenn ihr sie bestätigt. So ist immer klar, wer kommt. Abmeldungen ohne Vertretung gehen an alle Minis; wer am Telefon oder persönlich zusagt, tragt ihr selbst ein."
							/>
						</div>
						{#if erledigen.length === 0}
							<Leer
								bild="kalender-erledigt"
								titel="Alles erledigt"
								text="Gerade wartet nichts auf euch."
							/>
						{:else}
							<ul class="karte zeilen sachen">
								{#each erledigen as e (e.vertretung.id)}
									{@const v = e.vertretung}
									{@const g = e.gottesdienst}
									{@const tag = g.start.slice(0, 10)}
									<li class="sache" class:feiertag={g.feiertag}>
										<!-- Das Datum steht im Text: die Marke nicht doppelt vorlesen. -->
										<span class="marke" aria-hidden="true"
											><Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} /></span
										>
										<div class="sache-worte">
											<h3 class="sache-titel">
												{e.art === 'wartet'
													? `${name(v.uebernimmt)} übernimmt für ${name(v.von)}`
													: `${name(v.von)} kann nicht`}
											</h3>
											<p class="sache-text">
												{tagKurz(tag)} · {formatUhrzeit(g.start)} ·
												<span class="gd-titel"
													>{#if g.feiertag}<span aria-hidden="true">✦</span><span class="vorlesen"
															>Feiertag:</span
														>{LEER}{/if}{g.titel}</span
												>
											</p>
											{#if e.art === 'ohne' && v.automatisch}
												<p class="sache-text">Aus einem Zeitraum „kann nicht“.</p>
											{/if}
											<span class="sache-status">
												{#if e.art === 'wartet'}
													<MinisStatus ton="wartet" text="wartet auf Bestätigung" />
												{:else}
													<MinisStatus ton="gesucht" text="noch ohne Vertretung" />
												{/if}
											</span>
										</div>
										<!--
											Nur „Bestätigen“ ist gefüllt, alles andere hat einen Umriss.
											Ausnahme von „ein gefüllter Knopf je Ansicht“ (Designbild §2):
											Stehen mehrere Vertretungen an, hat jede Zeile genau einen
											gefüllten Knopf, die erwartete Hauptaktion (Spez. §2.2).
										-->
										<div class="sache-knoepfe">
											{#if e.art === 'wartet'}
												<Knopf
													variante="haupt"
													aria-label="Bestätigen: {name(v.uebernimmt)} übernimmt am {formatTag(
														g.start
													)} für {name(v.von)}"
													onclick={() => bestaetigenFragen(v, g)}>Bestätigen</Knopf
												>
												<Knopf
													aria-label="Ablehnen: {name(v.uebernimmt)} am {formatTag(
														g.start
													)} für {name(v.von)}"
													onclick={() => ablehnenFragen(v, g)}>Ablehnen</Knopf
												>
											{:else}
												<Knopf
													aria-label="Jemanden eintragen für {name(v.von)} am {formatTag(g.start)}"
													onclick={() => eintragenOeffnen(v)}>Jemanden eintragen</Knopf
												>
											{/if}
										</div>
									</li>
								{/each}
							</ul>
						{/if}
					</section>
				</div>
				<div class="ueberblick"></div>
			</div>
		</div>
	{:else if bereich === 'plan'}
		<InfoBox>
			Der veröffentlichte Plan ändert sich hier nicht. Einen neuen Plan erstellt ihr im Reiter
			„Neu“.
		</InfoBox>
		<div class="plan">
			<MinisKatalog
				ausgaben={demo.ausgaben}
				wochen={veroeffentlicht}
				{gottesdienste}
				{minis}
				heute={jetzt.slice(0, 10)}
				{entwurf}
				{hinweise}
				beschriften={beschriftenOeffnen}
				ondrucken={druck ? () => window.print() : undefined}
				onwahl={(id) => (gewaehlt = id)}
			/>
		</div>
		{#if druck}
			<PlanDruck
				titel={druck.titel}
				gruss={druck.gruss}
				wochen={druck.wochen}
				{gottesdienste}
				{namen}
				{inVorbereitung}
				{oberminis}
			/>
		{/if}
	{:else if bereich === 'neu'}
		<NeuerPlan />
	{:else if bereich === 'minis'}
		<MinisPflegen />
	{/if}

	{#if eintragenFuer}
		{@const v = eintragenFuer}
		{@const g = gd(v.gottesdienstId)}
		<Bestaetigung
			bind:offen={eintragenOffen}
			titel="Wer übernimmt für {name(v.von)}?"
			bestaetigenText="Eintragen und bestätigen"
			pruefen={eintragenPruefen}
			onbestaetigen={eintragen}
		>
			<p class="dialog-text">
				{g ? `${wann(g)} · ${g.titel}. ` : ''}Für Absprachen am Telefon oder persönlich: Die
				Vertretung gilt damit sofort.
			</p>
			<fieldset class="wahl-liste">
				<legend class="vorlesen">Mini auswählen</legend>
				{#each [...minis].sort((a, b) => a.name.localeCompare(b.name, 'de')) as m (m.id)}
					{@const grund = eintragenHinderung(v.id, m.id)}
					<label class="wahl" class:aus={!!grund}>
						<input
							type="radio"
							name="eintragen"
							value={m.id}
							disabled={!!grund}
							bind:group={eintragenWer}
						/>
						<span
							>{m.name}{#if grund}<span class="grund"> · {grund}</span>{/if}</span
						>
					</label>
				{/each}
			</fieldset>
			{#if eintragenFehlt}<p class="fehler" role="alert">Bitte einen Mini auswählen.</p>{/if}
		</Bestaetigung>
	{/if}

	{#if beschriftenFuer}
		<Bestaetigung
			bind:offen={beschriftenOffen}
			titel="Titel und Gruß ändern"
			bestaetigenText="Speichern"
			pruefen={beschriftenPruefen}
			onbestaetigen={beschriften}
		>
			<div class="felder">
				<div class="feld">
					<label for="titel-{uid}">Titel</label>
					<input
						id="titel-{uid}"
						type="text"
						bind:value={titelEingabe}
						placeholder={autoTitel}
						maxlength={TITEL_MAX}
						aria-describedby="titel-hilfe-{uid}"
					/>
					<span class="hilfe" id="titel-hilfe-{uid}"
						>Leer lassen: „{autoTitel}“ aus dem Kirchenjahr.</span
					>
				</div>
				<div class="feld">
					<label for="gruss-{uid}">Gruß an die Familien</label>
					<textarea
						id="gruss-{uid}"
						bind:value={grussEingabe}
						maxlength={GRUSS_MAX}
						rows="3"
						aria-describedby="gruss-hilfe-{uid}"></textarea>
					<span class="hilfe" id="gruss-hilfe-{uid}"
						>Keine Gesundheits- oder Familiendaten. {grussEingabe.length}/{GRUSS_MAX} Zeichen.</span
					>
				</div>
				{#if beschriftenFehler}<p class="fehler" role="alert">{beschriftenFehler}</p>{/if}
			</div>
		</Bestaetigung>
	{/if}

	{#if frage}
		<Bestaetigung
			bind:offen={frageOffen}
			titel={frage.titel}
			bestaetigenText={frage.knopf}
			gefaehrlich={frage.gefaehrlich}
			onbestaetigen={frage.aktion}
		>
			{frage.text}
		</Bestaetigung>
	{/if}
{/if}

<style>
	.kopfband {
		display: none;
	}
	@media (min-width: 600px) {
		.kopfband {
			display: block;
			width: 100%;
			height: 160px;
			object-fit: cover;
			border-radius: var(--radius-gross);
			margin-bottom: var(--abstand-4);
		}
	}
	/*
	 * „Heute“ (D4, Spez. §2): eine Spalte am Handy, ab rund 840 px
	 * Inhaltsbreite (Fenster ab etwa 1100 px, die Seitenleiste zwackt etwas
	 * ab) zwei Spalten im Verhältnis 2 : 1. Gemessen wird die Inhaltsbreite,
	 * nicht das Fenster, wie im Leitungsraum (P7).
	 */
	.heute-rahmen {
		container-type: inline-size;
	}
	.heute {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-6);
	}
	.arbeit,
	.ueberblick {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-6);
		min-width: 0;
	}
	@container (min-width: 840px) {
		.heute {
			display: grid;
			grid-template-columns: minmax(0, 2fr) minmax(300px, 1fr);
			gap: var(--abstand-karten);
			align-items: start;
		}
		/* Klebt unter der Kopfleiste am PC (56 px hoch, `Kopfleiste.svelte`). */
		.ueberblick {
			position: sticky;
			top: calc(56px + var(--abstand-4));
		}
	}
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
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
		min-height: 24px;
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
	.karte.zeilen {
		list-style: none;
		margin: 0;
		padding: var(--abstand-2);
		display: flex;
		flex-direction: column;
	}
	/*
	 * Eine Sache: Marke, Worte, Knöpfe. Am Handy stehen die Knöpfe unter dem
	 * Text, bündig mit ihm (lange Status bei 390 px, wie in D3); ab 560 px
	 * Kartenbreite rechts daneben.
	 */
	.sachen {
		container-type: inline-size;
	}
	.sache {
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr);
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
		min-width: 0;
	}
	.sache:first-child {
		border-top: none;
	}
	.marke {
		display: inline-flex;
		align-self: start;
	}
	.sache-worte {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		min-width: 0;
	}
	.sache-titel {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.sache-text {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.sache-status {
		display: inline-flex;
		margin-top: var(--abstand-1);
	}
	.sache-knoepfe {
		grid-column: 2;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	@container (min-width: 560px) {
		.sache {
			grid-template-columns: 48px minmax(0, 1fr) auto;
			align-items: center;
		}
		.sache-knoepfe {
			grid-column: 3;
			justify-content: flex-end;
		}
	}
	/* Feiertage wie am Papierplan rot, mit ✦ (P9a). */
	.feiertag .gd-titel {
		color: var(--farbe-wappen-rot);
		font-weight: 600;
	}
	.plan {
		margin-top: var(--abstand-3);
	}
	.dialog-text {
		margin: 0 0 var(--abstand-2);
	}
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-weight: 700;
		min-width: 0;
	}
	.feld input,
	.feld textarea {
		font: inherit;
		font-weight: 400;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
	.hilfe {
		font-weight: 400;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.wahl-liste {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.wahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text);
		cursor: pointer;
	}
	.wahl input {
		width: 20px;
		height: 20px;
		flex: none;
		accent-color: var(--akzent);
	}
	.wahl.aus {
		color: var(--text-leise);
		cursor: default;
	}
	.grund {
		font-size: 14px;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 600;
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
