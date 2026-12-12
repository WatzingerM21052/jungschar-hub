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
			<Knopf onclick={eintragen}><Icon name="plus" groesse={18} /> Fundstück eintragen</Knopf>
		{/if}
	{/snippet}
</SeitenKopf>

{#if demo.fundstuecke.length === 0}
	<div class="abstand">
		<Leer titel="Das Fundbüro ist leer" text="Alles ist wieder bei seinen Besitzer*innen." />
	</div>
{:else}
	<ul class="wand">
		{#each sichtbar as f, i (f.id)}
			<li class="karte" style:--neigung="{[-3, 2.5, -1.5, 3, -2][i % 5]}deg">
				<!-- Eine Klammer vorne: hält Seil und Gegenstand zugleich. -->
				<svg class="klammer" viewBox="0 0 22 58" width="27" height="71" aria-hidden="true">
					<defs>
						<linearGradient id="holz-{f.id}" x1="0" x2="1">
							<stop offset="0" stop-color="#e9cd9b" />
							<stop offset="0.55" stop-color="#d7b07a" />
							<stop offset="1" stop-color="#b98c55" />
						</linearGradient>
					</defs>
					<path
						d="M4 3 Q11 0 18 3 L18 13 Q15.5 16 18 19 L18 54 Q11 58.5 4 54 L4 19 Q6.5 16 4 13 Z"
						fill="url(#holz-{f.id})"
						stroke="#9a7040"
						stroke-width="0.8"
					/>
					<path
						d="M8 6 V12 M14 7 V12 M8 34 V50 M13 37 V52"
						stroke="#a87c48"
						stroke-width="0.7"
						opacity="0.6"
					/>
					<path d="M11 3 V27" stroke="#8a6234" stroke-width="1" opacity="0.55" />
					<rect x="2.5" y="25" width="17" height="5" rx="1.5" fill="#9aa1a4" />
					<rect x="2.5" y="25" width="17" height="1.6" rx="0.8" fill="#dfe3e4" />
					<circle cx="19" cy="27.5" r="3" fill="none" stroke="#7e8588" stroke-width="1.6" />
				</svg>
				<!-- Illustration des Gegenstands, bis es Fotos gibt (Brief §13.3: nie Personen). -->
				<!-- Die ganze Karte ist ein Knopf: Antippen öffnet die Detailansicht. -->
				<button type="button" class="oeffnen" onclick={() => oeffnen(f)}>
					<img class="bild" src={asset(fundBild(f.bild))} alt="" width="200" height="200" />
					<span class="anhaenger hell-bleiben">
						<strong class="name">{f.was}</strong>
						<span class="seit">{liegtSeit(f.gefunden, heute)}</span>
						<span class="wo">{f.wo}</span>
						{#if gemeldet(f)}
							<span class="gemeldet">
								<Icon name="check" groesse={14} />
								{leitung ? 'Familie hat sich gemeldet' : 'Gemeldet'}
							</span>
						{/if}
					</span>
				</button>
			</li>
		{/each}
	</ul>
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
					Gehört es euch? Dann meldet es hier, die Leitung kümmert sich um die Übergabe.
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
	/*
	 * Holzwand: senkrechte Bretter mit Maserung, Ästen und Nägeln
	 * (static/bilder/fundstuecke/holzwand.svg, nahtlose Kachel). Jede Reihe hat
	 * ihr Seil; es entsteht aus den Seilstücken der einzelnen Fundstücke.
	 */
	.wand {
		--luecke: var(--abstand-4);
		--bild: 180px;
		list-style: none;
		margin: var(--abstand-4) 0 0;
		padding: var(--abstand-2) var(--abstand-5) var(--abstand-6);
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr));
		gap: var(--abstand-5) var(--luecke);
		border-radius: var(--radius-gross);
		background:
			linear-gradient(to bottom, rgb(255 244 220 / 0.25), transparent 30%, rgb(40 22 6 / 0.12)),
			url('/bilder/fundstuecke/holzwand.svg') 0 0 / 720px 960px repeat,
			#cfa772;
		box-shadow:
			inset 0 0 0 1px rgb(80 50 20 / 0.35),
			inset 0 12px 24px -12px rgb(40 22 6 / 0.35),
			0 2px 6px rgb(40 22 6 / 0.12);
		overflow: hidden;
	}
	.karte {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		/* Bildoberkante so, dass der Gegenstand (Griffpunkt 7 % unter oben) in der Klammer sitzt. */
		padding-top: calc(58px - var(--bild) * 0.07);
	}
	/* Gedrehtes Seil mit Durchhang, tiefster Punkt in der Mitte bei 24 px. */
	.karte::before {
		content: '';
		position: absolute;
		top: 0;
		left: calc(var(--luecke) / -2 - 1px);
		right: calc(var(--luecke) / -2 - 1px);
		height: 34px;
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 34' preserveAspectRatio='none'%3E%3Cpath d='M0 9 Q50 39 100 9' fill='none' stroke='%23000' stroke-opacity='.18' stroke-width='4' transform='translate(0 3)' vector-effect='non-scaling-stroke'/%3E%3Cpath d='M0 8 Q50 40 100 8' fill='none' stroke='%23866235' stroke-width='4' vector-effect='non-scaling-stroke'/%3E%3Cpath d='M0 8 Q50 40 100 8' fill='none' stroke='%23e0c48f' stroke-width='2' stroke-dasharray='2.5 3' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E")
			no-repeat 0 0 / 100% 100%;
		pointer-events: none;
	}
	.klammer {
		position: absolute;
		top: 1px;
		left: 50%;
		margin-left: -13.5px;
		z-index: 2;
		filter: drop-shadow(1.5px 3px 1.5px rgb(40 22 6 / 0.4));
		pointer-events: none;
	}
	/* Der Gegenstand hängt leicht schief an der Klammer. */
	.bild {
		display: block;
		width: var(--bild);
		height: auto;
		aspect-ratio: 1;
		margin-bottom: -18px;
		rotate: var(--neigung);
		transform-origin: 50% 7%;
		filter: drop-shadow(2px 10px 8px rgb(40 22 6 / 0.3));
		pointer-events: none;
	}
	/*
	 * Kofferanhänger aus Karton mit Öse und Schnur. Die ganze Karte ist
	 * anklickbar (der Knopf im Titel spannt sich über sie).
	 */
	.anhaenger {
		position: relative;
		align-self: stretch;
		margin-top: var(--abstand-4);
		padding: 28px var(--abstand-3) var(--abstand-3);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		border-radius: 18px 18px var(--radius-mittel) var(--radius-mittel);
		background: linear-gradient(to bottom, rgb(0 0 0 / 0.03), transparent 30px), var(--papier);
		box-shadow:
			0 0 0 1px rgb(150 120 60 / 0.25),
			0 6px 14px rgb(40 22 6 / 0.22);
	}
	.anhaenger::before {
		content: '';
		position: absolute;
		top: 9px;
		left: 50%;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
		background: #b98c55;
		box-shadow:
			0 0 0 3px #e2cfa4,
			inset 0 1px 2px rgb(40 22 6 / 0.45);
	}
	.anhaenger::after {
		content: '';
		position: absolute;
		top: calc(-1 * var(--abstand-4) - 6px);
		left: 50%;
		width: 1.5px;
		height: calc(var(--abstand-4) + 21px);
		margin-left: -0.75px;
		background: #6e5028;
	}
	.oeffnen {
		all: unset;
		box-sizing: border-box;
		align-self: stretch;
		display: flex;
		flex-direction: column;
		align-items: center;
		cursor: pointer;
		color: var(--text);
	}
	.karte:hover .anhaenger {
		background: var(--flaeche-zart);
		box-shadow:
			0 0 0 2px var(--akzent),
			0 6px 14px rgb(40 22 6 / 0.22);
	}
	.oeffnen:focus-visible .anhaenger {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 3px;
	}
	.name {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.3rem;
		line-height: 1.15;
	}
	p {
		margin: 0;
	}
	.seit {
		align-self: flex-start;
		padding: 1px var(--abstand-2);
		border: 1.5px solid var(--farbe-wappen-rot);
		border-radius: 4px;
		color: var(--farbe-wappen-rot);
		font-size: var(--text-etikett);
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		rotate: -2deg;
	}
	.wo {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.gemeldet {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		align-self: flex-start;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	/* Detailansicht */
	/*
	 * Nacht (12.12.): Die Holzwand liegt im Mondlicht, ein tiefblauer Schleier
	 * über dem Holz statt grellem Hellbraun; die Anhänger sind Nachtpapier.
	 */
	:global([data-modus='dunkel']) .wand {
		background:
			linear-gradient(rgb(10 18 38 / 0.58), rgb(10 18 38 / 0.5)),
			url('/bilder/fundstuecke/holzwand.svg') 0 0 / 720px 960px repeat,
			#cfa772;
	}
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
		font-size: 14px;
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
		font-size: 14px;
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
	/*
	 * Am Handy zwei Fundstücke je Seil, kleiner; die Wand reicht bis an den
	 * Rand, die Klammer wird etwas kleiner.
	 */
	@media (max-width: 639px) {
		.wand {
			--luecke: var(--abstand-3);
			--bild: 118px;
			grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
			padding: var(--abstand-1) var(--abstand-3) var(--abstand-4);
			row-gap: var(--abstand-4);
			margin-inline: calc(-1 * var(--inhalt-rand, 16px));
			border-radius: 0;
		}
		.karte {
			padding-top: calc(48px - var(--bild) * 0.07);
		}
		.klammer {
			scale: 0.82;
			transform-origin: 50% 0;
		}
		.bild {
			margin-bottom: -12px;
		}
		.name {
			font-size: 1.08rem;
		}
		.anhaenger {
			padding: 26px var(--abstand-2) var(--abstand-2);
		}
		.detail {
			grid-template-columns: 96px 1fr;
			gap: var(--abstand-3);
		}
		.zwei {
			grid-template-columns: 1fr;
		}
	}
</style>
