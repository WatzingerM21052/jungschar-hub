<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { asset, resolve } from '$app/paths';
	import { mehrzahl } from '#lib/format.ts';
	import { fundImArchiv } from '#lib/demo/archiv.svelte.ts';
	import { fundBild, fundBilder, type FundBild } from '#lib/bilder.ts';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { liegtSeit } from '#lib/demo/fundbuero.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import {
		austragen,
		funde,
		fundLeitung,
		gehoertUns,
		loeschen,
		meldungZuruecknehmen,
		speichern,
		type Erledigt,
		type Fund
	} from '#lib/fundbuero.svelte.ts';
	import { fundErreichbar, fundLaden } from '#lib/echt/fund.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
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
	const leitung = $derived(fundLeitung());
	const liste = $derived(funde());
	const alle = $derived(liste ?? []);
	/* Nach einem Jahr ohne Meldung wandert ein Stück ins Archiv der Leitung (Entscheidung 0025). */
	const stuecke = $derived(alle.filter((f) => !fundImArchiv(f)));
	const alte = $derived(alle.length - stuecke.length);
	let geladen = $state(!geraet.echt);
	async function laden() {
		geladen = false;
		await fundLaden();
		geladen = true;
	}
	onMount(() => {
		if (geraet.echt) void laden();
	});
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
		Math.min(seite, Math.max(0, Math.ceil(stuecke.length / FUND_PRO_SEITE) - 1))
	);
	const sichtbar = $derived(
		stuecke.slice(seiteJetzt * FUND_PRO_SEITE, (seiteJetzt + 1) * FUND_PRO_SEITE)
	);
	const datum = new Intl.DateTimeFormat('de-AT', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
	const datumText = (iso: string) => datum.format(new Date(iso + 'T12:00'));
	const gemeldet = (f: { id: string }) => !!stuecke.find((x) => x.id === f.id)?.gemeldet;
	const wann = new Intl.DateTimeFormat('de-AT', {
		day: 'numeric',
		month: 'long',
		hour: '2-digit',
		minute: '2-digit'
	});

	/* Bilder zur Auswahl; „Anderes“ ist der Turnbeutel (ohne eigenes Bild). */
	const BILD_NAME: Record<FundBild, string> = {
		flasche: 'Flasche',
		kappe: 'Kappe',
		schuh: 'Schuh',
		jacke: 'Jacke',
		federpennal: 'Pennal'
	};

	// Detailansicht: immer der neueste Stand, auch wenn sich gerade jemand meldet.
	let gewaehlt = $state<Fund | null>(null);
	const detail = $derived(alle.find((x) => x.id === gewaehlt?.id) ?? gewaehlt);
	let detailOffen = $state(false);
	function oeffnen(f: { id: string }) {
		gewaehlt = alle.find((x) => x.id === f.id) ?? null;
		detailOffen = !!gewaehlt;
	}
	// „#<id>“ aus dem Archiv öffnet das Stück direkt, einmal je Besuch.
	let gesprungen = false;
	$effect(() => {
		const id = decodeURIComponent(location.hash.slice(1));
		if (!id || gesprungen || !alle.length) return;
		gesprungen = true;
		untrack(() => oeffnen({ id }));
	});

	/** Sofort, mit Rückgängig (Spez. §4.1). Klappt es nicht, bleibt der Dialog mit dem Grund offen. */
	async function tun(e: Promise<Erledigt>, text: string): Promise<string | undefined> {
		const ergebnis = await e;
		if (ergebnis.fehler !== undefined) return ergebnis.fehler;
		melden(text, ergebnis.umkehr ? { rueckgaengig: ergebnis.umkehr } : {});
	}
	// Was der Knopf tut, steht beim Öffnen fest: Der Stand ändert sich schon, während der Dialog zugeht.
	const nimmtZurueck = $derived(!!gewaehlt?.vonMir);
	const familieTut = (f: Fund) =>
		nimmtZurueck
			? tun(meldungZuruecknehmen(f.id), 'Meldung zurückgenommen.')
			: tun(gehoertUns(f.id), `Gemeldet: ${f.was}. Die Leitung meldet sich wegen der Übergabe.`);

	// Leitung: eintragen und bearbeiten
	let formOffen = $state(false);
	let formId = $state<string | undefined>();
	let neueId = '';
	let form = $state({ was: '', beschreibung: '', wo: '', gefunden: heute, bild: '' });
	let formFehler = $state('');
	const woVorschlaege = $derived([
		...new Set([...stuecke.map((f) => f.wo), 'Pfarrheim', 'Gruppenstunde'])
	]);
	function eintragen() {
		formId = undefined;
		neueId = crypto.randomUUID();
		form = { was: '', beschreibung: '', wo: '', gefunden: heute, bild: '' };
		formFehler = '';
		formOffen = true;
	}
	function bearbeiten(f: Fund) {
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
	const formSpeichern = () =>
		tun(
			speichern(
				{ ...form, bild: (form.bild || undefined) as FundBild | undefined },
				{ id: formId, neueId }
			),
			formId ? 'Fundstück geändert.' : `${form.was.trim()} hängt jetzt im Fundbüro.`
		);

	/** Gespendet oder verschenkt: Im Archiv steht dann nicht „abgeholt“. */
	async function weitergeben(f: Fund) {
		detailOffen = false;
		const grund = await tun(
			austragen(f.id, 'weitergegeben'),
			`${f.was} ist als weitergegeben ausgetragen.`
		);
		if (grund) melden(grund);
	}

	// Leitung: löschen (nur für Versehen; Abgeholtes wird ausgetragen)
	let loeschenOffen = $state(false);
	function loeschenFragen() {
		detailOffen = false;
		loeschenOffen = true;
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
			text="{wortschatz.fundbuero.erklaerung}{leitung && !geraet.echt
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

{#if !fundErreichbar() && geladen}
	<div class="abstand">
		<InfoBox art="fehlt" titel="Der Server antwortet gerade nicht">
			{liste ? 'Vielleicht fehlt hier das Neueste.' : 'Darum fehlen hier die Fundstücke.'}
			<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
		</InfoBox>
	</div>
{/if}
{#if liste === null}
	{#if !geladen}<div class="abstand"><Ladegeruest /></div>{/if}
{:else if stuecke.length === 0}
	<div class="abstand">
		<Leer
			titel="Das Fundbüro ist leer"
			text={alte
				? 'Gerade wird nichts Neues vermisst.'
				: 'Alles ist wieder bei seinen Besitzer*innen.'}
		/>
	</div>
{:else}
	<Ansicht stuecke={sichtbar} {heute} {leitung} {gemeldet} onoeffnen={oeffnen} />
	{#if stuecke.length > FUND_PRO_SEITE}
		<div class="blaettern">
			<Blaettern
				seite={seiteJetzt}
				proSeite={FUND_PRO_SEITE}
				gesamt={stuecke.length}
				was="Fundstücke"
				onseite={(s) => {
					seite = s;
					window.scrollTo({ top: 0 });
				}}
			/>
		</div>
	{/if}
{/if}

{#if alte}
	<p class="aeltere">
		{#if leitung}
			<a href="{resolve('/archiv')}?bereich=fundbuero"
				><Icon name="history" groesse={18} />{mehrzahl(
					alte,
					'älteres Fundstück',
					'ältere Fundstücke'
				)} noch da, im Archiv<Icon name="chevron-right" groesse="1em" /></a
			>
		{:else}
			Schon länger etwas verloren? Frag die Leitung, manches liegt seit über einem Jahr da.
		{/if}
	</p>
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
			absenden={() => tun(austragen(f.id), `${f.was} ist ausgetragen.`)}
		>
			{@render inhalt(f)}
			<div class="werkzeug">
				<Knopf onclick={() => bearbeiten(f)}><Icon name="pencil" groesse={18} /> Bearbeiten</Knopf>
				<Knopf onclick={() => void weitergeben(f)}
					><Icon name="hand-heart" groesse={18} /> Weitergegeben</Knopf
				>
				<Knopf variante="leise" onclick={loeschenFragen}
					><Icon name="trash" groesse={18} /> Löschen</Knopf
				>
			</div>
		</Bestaetigung>
	{:else}
		<Bestaetigung
			bind:offen={detailOffen}
			groesse="mittel"
			titel={f.was}
			bestaetigenText={nimmtZurueck ? 'Meldung zurücknehmen' : 'Das gehört uns!'}
			abbrechenText="Schließen"
			absenden={() => familieTut(f)}
		>
			{@render inhalt(f)}
		</Bestaetigung>
	{/if}
{/if}

{#snippet inhalt(f: Fund)}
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
			{#if leitung && f.gemeldet}
				<div class="hinweis">
					{#if f.meldungen.length > 1}
						<p>Mehrere haben sich gemeldet. Bitte klären, wem es gehört:</p>
					{:else}
						<p>Eine Familie hat sich gemeldet. Bitte die Übergabe vereinbaren.</p>
					{/if}
					{#if f.meldungen.length}
						<ul>
							{#each f.meldungen as m, i (i)}
								<li><b>{m.name}</b>{m.am === null ? '' : `, ${wann.format(m.am)}`}</li>
							{/each}
						</ul>
					{/if}
				</div>
			{:else if f.vonMir}
				<p class="hinweis">Danke! Die Leitung meldet sich wegen der Übergabe.</p>
			{:else if f.gemeldet}
				<p class="hinweis">
					Eine Familie hat sich gemeldet. Gehört es dir, dann melde dich auch, und die Leitung klärt
					es.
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
	absenden={formSpeichern}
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
	absenden={async () => (detail ? tun(loeschen(detail.id), `${detail.was} gelöscht.`) : undefined)}
>
	„{detail?.was}“ verschwindet ohne Eintrag im Archiv. Wurde es abgeholt oder weitergegeben, trag es
	lieber aus.
</Bestaetigung>

<style>
	.blaettern {
		margin-top: var(--abstand-4);
	}
	.abstand {
		margin-top: var(--abstand-4);
	}
	.aeltere {
		margin: var(--abstand-4) 0 0;
		color: var(--text-leise);
	}
	.aeltere a {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: inherit;
		font-weight: 700;
		text-underline-offset: 3px;
	}
	.aeltere a:hover {
		color: var(--akzent);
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
	.hinweis ul {
		margin: var(--abstand-1) 0 0;
		padding-left: var(--abstand-4);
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
