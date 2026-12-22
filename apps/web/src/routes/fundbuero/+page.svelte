<script lang="ts">
	import { asset } from '$app/paths';
	import { fundBild, fundBilder, type FundBild } from '#lib/bilder.ts';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { liegtSeit, type Fundstueck } from '#lib/demo/fundbuero.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import {
		demo,
		fundAustragen,
		fundLoeschen,
		fundMelden,
		fundMeldungZurueckziehen,
		fundSpeichern
	} from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import FundZettel from '#lib/components/fundbuero/FundZettel.svelte';
	import FundRegal from '#lib/components/fundbuero/FundRegal.svelte';
	import FundSchaufenster from '#lib/components/fundbuero/FundSchaufenster.svelte';
	import FundWaescheleine from '#lib/components/fundbuero/FundWaescheleine.svelte';

	/*
	 * Fundbüro v3 (User 30.11.: „qualitativer und professioneller“): eine echte
	 * Holzwand mit Wäscheleine, je Fundstück eine Holzklammer vorne, die Seil
	 * und Gegenstand zugleich hält. Die Karte zeigt nur Bild, Name, wie lange
	 * es schon liegt und wo es gefunden wurde. Antippen öffnet die
	 * Detailansicht mit allem: „Das gehört uns!“ für Familien; Bearbeiten,
	 * Austragen und Löschen für die Leitung. Die Leitung trägt Fundstücke
	 * hier auch ein.
	 */
	const leitung = $derived(demo.rolle === 'leitung');
	/*
	 * Ansichten (Design-Runde 13.12.): „Fundzettel“ (Standard, Korkwand),
	 * „Fundregal“, „Schaufenster“ und die Wäscheleine von 30.11. Alle teilen
	 * Detailansicht, Formular und Blättern.
	 */
	const ansicht = $derived(design('fundbuero'));
	const ANSICHT = {
		zettel: FundZettel,
		regal: FundRegal,
		schaufenster: FundSchaufenster,
		leine: FundWaescheleine
	} as const;
	const Ansicht = $derived(ANSICHT[ansicht]);
	const heute = demoStichtag(tagSchluessel(new Date()));
	// Jede Größe passt (Nacht-Durchsicht 6.12.): 24 Fundstücke je Seite an der Wand.
	const FUND_PRO_SEITE = 24;
	let seite = $state(0);
	const seiteJetzt = $derived(
		Math.min(seite, Math.max(0, Math.ceil(demo.fundstuecke.length / FUND_PRO_SEITE) - 1))
	);
	const sichtbar = $derived(
		demo.fundstuecke.slice(seiteJetzt * FUND_PRO_SEITE, (seiteJetzt + 1) * FUND_PRO_SEITE)
	);
	const datum = new Intl.DateTimeFormat('de-AT', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
	const datumText = (iso: string) => datum.format(new Date(iso + 'T12:00'));
	const gemeldet = (f: Fundstueck) => demo.fundGemeldet.includes(f.id);

	/* Bilder zur Auswahl; „Anderes“ ist der Turnbeutel (ohne eigenes Bild). */
	const BILD_NAME: Record<FundBild, string> = {
		flasche: 'Flasche',
		kappe: 'Kappe',
		schuh: 'Schuh',
		jacke: 'Jacke',
		federpennal: 'Pennal'
	};

	// Detailansicht
	let detail = $state<Fundstueck | null>(null);
	let detailOffen = $state(false);
	function oeffnen(f: Fundstueck) {
		detail = f;
		detailOffen = true;
	}

	// Familie: betrifft nur die eigene Familie: sofort, mit Rückgängig (Spez. §4.1).
	function melde(f: Fundstueck) {
		const umkehr = fundMelden(f.id);
		if (umkehr)
			melden(`Gemeldet: ${f.was}. Die Leitung meldet sich wegen der Übergabe.`, {
				rueckgaengig: umkehr
			});
	}
	function austragen(f: Fundstueck) {
		const umkehr = fundAustragen(f.id);
		if (umkehr) melden(`${f.was} ist ausgetragen.`, { rueckgaengig: umkehr });
	}

	// Leitung: eintragen und bearbeiten
	let formOffen = $state(false);
	let formId = $state<string | undefined>();
	let form = $state({ was: '', beschreibung: '', wo: '', gefunden: heute, bild: '' });
	let formFehler = $state('');
	const woVorschlaege = $derived([
		...new Set([...demo.fundstuecke.map((f) => f.wo), 'Pfarrheim', 'Gruppenstunde'])
	]);
	function eintragen() {
		formId = undefined;
		form = { was: '', beschreibung: '', wo: '', gefunden: heute, bild: '' };
		formFehler = '';
		formOffen = true;
	}
	function bearbeiten(f: Fundstueck) {
		detailOffen = false;
		formId = f.id;
		form = {
			was: f.was,
			beschreibung: f.beschreibung,
			wo: f.wo,
			gefunden: f.gefunden,
			bild: f.bild ?? ''
		};
		formFehler = '';
		formOffen = true;
	}
	function formPruefen() {
		formFehler = form.was.trim() ? '' : 'Was wurde gefunden?';
		return !formFehler;
	}
	function formSpeichern() {
		const id = fundSpeichern(
			{ ...form, bild: (form.bild || undefined) as FundBild | undefined },
			formId
		);
		if (id) melden(formId ? 'Fundstück geändert.' : `${form.was.trim()} hängt jetzt im Fundbüro.`);
	}

	// Leitung: löschen (nur für Versehen; Abgeholtes wird ausgetragen)
	let loeschenOffen = $state(false);
	function loeschenFragen() {
		detailOffen = false;
		loeschenOffen = true;
	}
	function loeschen() {
		if (!detail) return;
		const was = detail.was;
		const umkehr = fundLoeschen(detail.id);
		if (umkehr) melden(`${was} gelöscht.`, { rueckgaengig: umkehr });
	}
</script>

<svelte:head><title>Fundbüro · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	archiv="fundbuero"
	titel="Fundbüro"
	untertitel="Liegen gebliebene Sachen von Gruppenstunden und Ausflügen."
>
	<!-- Design-Runde B2 (F-52): der Datenschutz-Kasten steht im ⓘ. -->
	{#snippet info()}
		<Erklaerung
			begriff="fundbuero"
			text="{wortschatz.fundbuero.erklaerung}{leitung
				? ' Beim Austragen wird das Foto gelöscht.'
				: ''}"
		/>
	{/snippet}
	{#snippet aktionen()}
		{#if leitung}
			<Knopf variante="haupt" onclick={eintragen}
				><Icon name="plus" groesse={18} /> Fundstück eintragen</Knopf
			>
		{/if}
	{/snippet}
</SeitenKopf>

{#if demo.fundstuecke.length === 0}
	<div class="abstand">
		<Leer titel="Das Fundbüro ist leer" text="Alles ist wieder bei seinen Besitzer*innen." />
	</div>
{:else}
	<Ansicht stuecke={sichtbar} {heute} {leitung} {gemeldet} onoeffnen={oeffnen} />
	{#if demo.fundstuecke.length > FUND_PRO_SEITE}
		<div class="blaettern">
			<Blaettern
				seite={seiteJetzt}
				proSeite={FUND_PRO_SEITE}
				gesamt={demo.fundstuecke.length}
				was="Fundstücke"
				onseite={(s) => {
					seite = s;
					window.scrollTo({ top: 0 });
				}}
			/>
		</div>
	{/if}
{/if}

<!-- Detailansicht: alle Aktionen an einem Ort (User 30.11.). -->
{#if detail}
	{@const f = detail}
	{#if leitung}
		<Bestaetigung
			bind:offen={detailOffen}
			groesse="mittel"
			titel={f.was}
			bestaetigenText="Abgeholt, austragen"
			abbrechenText="Schließen"
			onbestaetigen={() => austragen(f)}
		>
			{@render inhalt(f)}
			<div class="werkzeug">
				<Knopf onclick={() => bearbeiten(f)}><Icon name="pencil" groesse={18} /> Bearbeiten</Knopf>
				<Knopf variante="leise" onclick={loeschenFragen}
					><Icon name="trash" groesse={18} /> Löschen</Knopf
				>
			</div>
		</Bestaetigung>
	{:else if gemeldet(f)}
		<Bestaetigung
			bind:offen={detailOffen}
			groesse="mittel"
			titel={f.was}
			bestaetigenText="Schließen"
			abbrechen={false}
			onbestaetigen={() => {}}
		>
			{@render inhalt(f)}
			<div class="werkzeug">
				<Knopf
					variante="leise"
					onclick={() => {
						fundMeldungZurueckziehen(f.id);
						melden('Meldung zurückgenommen.');
					}}>Meldung zurücknehmen</Knopf
				>
			</div>
		</Bestaetigung>
	{:else}
		<Bestaetigung
			bind:offen={detailOffen}
			groesse="mittel"
			titel={f.was}
			bestaetigenText="Das gehört uns!"
			abbrechenText="Schließen"
			onbestaetigen={() => melde(f)}
		>
			{@render inhalt(f)}
		</Bestaetigung>
	{/if}
{/if}

{#snippet inhalt(f: Fundstueck)}
	<div class="detail">
		<div class="detail-bild">
			<img src={asset(fundBild(f.bild))} alt="" width="200" height="200" />
		</div>
		<div class="detail-text">
			{#if f.beschreibung}<p class="beschreibung">{f.beschreibung}</p>{/if}
			<dl>
				<dt>Gefunden</dt>
				<dd>{f.wo || 'Ort unbekannt'}, am {datumText(f.gefunden)}</dd>
				<dt>Liegt</dt>
				<dd>{liegtSeit(f.gefunden, heute)}</dd>
			</dl>
			{#if gemeldet(f)}
				<p class="hinweis">
					{leitung
						? 'Eine Familie hat sich gemeldet. Bitte die Übergabe vereinbaren.'
						: 'Danke! Die Leitung meldet sich wegen der Übergabe.'}
				</p>
			{:else if !leitung}
				<p class="leise">
					Gehört es dir? Dann melde es hier, die Leitung kümmert sich um die Übergabe.
				</p>
			{/if}
		</div>
	</div>
{/snippet}

<Bestaetigung
	bind:offen={formOffen}
	groesse="mittel"
	titel={formId ? 'Fundstück bearbeiten' : 'Fundstück eintragen'}
	bestaetigenText={formId ? 'Speichern' : 'Eintragen'}
	rueckmeldung="speichern"
	pruefen={formPruefen}
	onbestaetigen={formSpeichern}
>
	<div class="formular">
		<Feld id="fund-was" label="Was wurde gefunden?" pflicht fehler={formFehler || undefined}>
			{#snippet children(a)}
				<input {...a} type="text" maxlength="40" bind:value={form.was} autocomplete="off" />
			{/snippet}
		</Feld>
		<Feld id="fund-beschreibung" label="Beschreibung" hilfe="Farbe, Größe, Aufdruck. Keine Namen.">
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength="80"
					bind:value={form.beschreibung}
					autocomplete="off"
				/>
			{/snippet}
		</Feld>
		<div class="zwei">
			<Feld id="fund-wo" label="Wo?">
				{#snippet children(a)}
					<Auswahlfeld {...a} bind:wert={form.wo} vorschlaege={woVorschlaege} maxlength={40} />
				{/snippet}
			</Feld>
			<Feld id="fund-am" label="Gefunden am" pflicht>
				{#snippet children(a)}
					<input {...a} type="date" max={heute} bind:value={form.gefunden} />
				{/snippet}
			</Feld>
		</div>
		<fieldset class="bilder">
			<legend>Bild</legend>
			<div class="bild-raster">
				{#each [...fundBilder, ''] as b (b)}
					<label class="bild-wahl" class:gewaehlt={form.bild === b}>
						<input type="radio" name="fund-bild" value={b} bind:group={form.bild} />
						<img src={asset(fundBild(b || undefined))} alt="" width="48" height="48" />
						<span>{b ? BILD_NAME[b as FundBild] : 'Anderes'}</span>
					</label>
				{/each}
			</div>
		</fieldset>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="Fundstück löschen?"
	bestaetigenText="Ja, löschen"
	gefaehrlich
	rueckmeldung="loeschen"
	onbestaetigen={loeschen}
>
	„{detail?.was}“ verschwindet ohne Eintrag im Archiv. Wurde es abgeholt, trag es lieber aus.
</Bestaetigung>

<style>
	.blaettern {
		margin-top: var(--abstand-4);
	}
	.abstand {
		margin-top: var(--abstand-4);
	}
	p {
		margin: 0;
	}
	/* Detailansicht; nachts liegt die Holzwand im Mondlicht (12.12.). */
	:global([data-modus='dunkel']) .detail-bild {
		background:
			linear-gradient(rgb(10 18 38 / 0.5), rgb(10 18 38 / 0.5)),
			url('/bilder/fundstuecke/holzwand.svg') -20px -200px / 720px 960px,
			#cfa772;
	}
	.detail {
		display: grid;
		grid-template-columns: 150px 1fr;
		gap: var(--abstand-4);
		align-items: start;
	}
	.detail-bild {
		border-radius: var(--radius-mittel);
		background:
			url('/bilder/fundstuecke/holzwand.svg') -20px -200px / 720px 960px,
			#cfa772;
		padding: var(--abstand-2);
		box-shadow: inset 0 0 0 1px rgb(80 50 20 / 0.3);
	}
	.detail-bild img {
		display: block;
		width: 100%;
		height: auto;
		filter: drop-shadow(1px 6px 5px rgb(40 22 6 / 0.3));
	}
	.detail-text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.beschreibung {
		font-size: 1.05rem;
	}
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--abstand-1) var(--abstand-3);
	}
	dt {
		font-weight: 700;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	dd {
		margin: 0;
	}
	.hinweis {
		background: var(--akzent-hell);
		color: var(--text-stark);
		border-radius: var(--radius-mittel);
		padding: var(--abstand-2) var(--abstand-3);
		font-size: var(--text-mittel);
	}
	.leise {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.werkzeug {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin-top: var(--abstand-4);
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	/* Formular */
	.formular {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.zwei {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--abstand-3);
	}
	.bilder {
		border: none;
		margin: 0;
		padding: 0;
	}
	.bilder legend {
		font-weight: 700;
		margin-bottom: var(--abstand-2);
	}
	.bild-raster {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(78px, 1fr));
		gap: var(--abstand-2);
	}
	.bild-wahl {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-1);
		padding: var(--abstand-2);
		border: 2px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		font-size: var(--text-mittel);
		cursor: pointer;
	}
	.bild-wahl.gewaehlt {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
		font-weight: 700;
	}
	.bild-wahl input {
		position: absolute;
		inset: 0;
		opacity: 0;
		margin: 0;
		cursor: pointer;
	}
	.bild-wahl:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	/* Am Handy: Detailansicht und Formular einspaltig. */
	@media (max-width: 639px) {
		.detail {
			grid-template-columns: 96px 1fr;
			gap: var(--abstand-3);
		}
		.zwei {
			grid-template-columns: 1fr;
		}
	}
</style>
