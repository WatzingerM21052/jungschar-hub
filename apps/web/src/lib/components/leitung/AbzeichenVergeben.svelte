<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild, abzeichenMotive } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import type { AbzeichenArt } from '#lib/demo/gruppen.ts';
	import { kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import {
		abzeichenArtLoeschen,
		abzeichenArtSpeichern,
		abzeichenKatalogPflegbar,
		abzeichenTraeger,
		abzeichenVergeben,
		demo,
		glRechtFehlt
	} from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import type { Kind, Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { feiern } from '#lib/feier.svelte.ts';

	// Die Gruppe kommt von außen (Spez.: ein Gruppen-Umschalter pro Seite, nicht mehrere).
	// Paket 5c (Fix M-4): mit `aktion` statt `gruppe` für die Kinder einer
	// Einteilung; was jemand vergeben darf, prüft `abzeichenVergeben` selbst.
	let {
		gruppe,
		aktion
	}:
		| { gruppe: Verwaltungsgruppe; aktion?: undefined }
		| { gruppe?: undefined; aktion: { termin: KalenderTermin; kinder: Kind[] } } = $props();
	const uid = $props.id();
	// Ohne Recht „Abzeichen“ (Paket 5b Task 6): kein Vergeben, die Pässe bleiben im Stammblatt sichtbar.
	const gesperrt = $derived(glRechtFehlt('abzeichen'));
	const kinder = $derived(aktion ? aktion.kinder : kinderDerGruppe(gruppe!.id));
	const titel = $derived(aktion ? aktion.termin.titel : `Gruppe ${gruppe!.name}`);
	const kinderLegende = $derived(
		aktion ? `Kinder von ${aktion.termin.titel}` : `Kinder der Gruppe ${gruppe!.name}`
	);
	// Gleiche Vornamen bekommen das Nachnamen-Initial (Spez. §2).
	const namen = $derived(anzeigeNamen(kinder));
	const heute = demoStichtag(tagSchluessel(new Date()));

	// Nur, was noch im Katalog steht; gelöschte bleiben bei den Kindern (User 30.11.).
	const katalog = $derived(demo.abzeichenKatalog.filter((a) => !a.geloescht));
	let gewaehltId = $state(demo.abzeichenKatalog.find((a) => a.id === 'herbstwerkstatt')?.id);
	const abzeichenId = $derived(
		katalog.some((a) => a.id === gewaehltId) ? gewaehltId! : (katalog[0]?.id ?? '')
	);
	const abzeichen = $derived(katalog.find((a) => a.id === abzeichenId));
	const ohneTrennung = (t: string) => t.replaceAll('\u00ad', '');
	// Bei vielen Abzeichen eine Suche über dem Raster (die Auswahl bleibt sichtbar).
	let katalogSuche = $state('');
	const gefiltert = $derived.by(() => {
		const q = katalogSuche.trim().toLocaleLowerCase('de');
		if (!q) return katalog;
		return katalog.filter(
			(a) =>
				a.id === abzeichenId ||
				`${ohneTrennung(a.titel)} ${a.wofuer}`.toLocaleLowerCase('de').includes(q)
		);
	});
	const hatSchon = (kindId: string) =>
		demo.abzeichen[kindId]?.some((a) => a.id === abzeichenId) ?? false;

	// Auswahl der Kinder; wechselt das Abzeichen oder die Gruppe, beginnt sie neu.
	let auswahl = $derived.by(() => {
		void abzeichenId;
		void (aktion ? aktion.termin.id : gruppe!.id);
		return [] as string[];
	});
	const ohne = $derived(kinder.filter((k) => !hatSchon(k.id)));

	// Eingetragene Gruppenstunden dieser Gruppe, um die Anwesenden zu übernehmen.
	const stunden = $derived(
		aktion
			? aktion.termin.id in demo.anwesenheit
				? [aktion.termin]
				: []
			: demo.termine
					.filter((t) => t.gruppe === gruppe!.id && t.id in demo.anwesenheit)
					.sort((a, b) => b.start.localeCompare(a.start))
	);
	function ausStunde(terminId: string) {
		auswahl = (demo.anwesenheit[terminId] ?? []).filter((id) => !hatSchon(id));
	}

	let fragen = $state(false);
	function vergeben() {
		if (!abzeichen) return;
		const neu = abzeichenVergeben(abzeichenId, auswahl, heute);
		const titel = ohneTrennung(abzeichen.titel);
		melden(`„${titel}“ an ${neu} ${neu === 1 ? 'Kind' : 'Kinder'} vergeben.`);
		auswahl = [];
		if (neu > 0) feiern();
	}

	/* Katalog pflegen (User 30.11.): anlegen, bearbeiten, löschen. */
	const pflegbar = $derived(abzeichenKatalogPflegbar());
	let formOffen = $state(false);
	let formId = $state<string | undefined>();
	let formTitel = $state('');
	let formWofuer = $state('');
	let formMotiv = $state<string>(abzeichenMotive[0].id);
	let formFehler = $state('');
	function neuesAbzeichen() {
		formId = undefined;
		formTitel = '';
		formWofuer = '';
		formMotiv = abzeichenMotive[0].id;
		formFehler = '';
		formOffen = true;
	}
	function bearbeiten(a: AbzeichenArt) {
		formId = a.id;
		formTitel = ohneTrennung(a.titel);
		formWofuer = a.wofuer;
		formMotiv = a.motiv ?? a.id;
		formFehler = '';
		formOffen = true;
	}
	function formPruefen() {
		formFehler = formTitel.trim() ? '' : 'Gib dem Abzeichen einen Namen.';
		return !formFehler;
	}
	function formSpeichern() {
		const id = abzeichenArtSpeichern({
			id: formId,
			titel: formTitel,
			wofuer: formWofuer,
			motiv: formMotiv
		});
		if (!id) return;
		if (!formId) gewaehltId = id;
		melden(formId ? 'Abzeichen geändert.' : `„${formTitel.trim()}“ steht jetzt im Katalog.`);
	}

	let loeschen = $state<AbzeichenArt | null>(null);
	let loeschenOffen = $state(false);
	const loeschenTraeger = $derived(loeschen ? abzeichenTraeger(loeschen.id) : 0);
	function loeschenFragen(a: AbzeichenArt) {
		loeschen = a;
		loeschenOffen = true;
	}
	function loeschenAusfuehren() {
		if (!loeschen) return;
		const titel = ohneTrennung(loeschen.titel);
		const zurueck = abzeichenArtLoeschen(loeschen.id);
		if (zurueck) melden(`„${titel}“ aus dem Katalog gelöscht.`, { rueckgaengig: zurueck });
	}
</script>

{#if gesperrt}
	<div class="gesperrt"><NichtFreigeschaltet /></div>
{:else}
	<!-- User 30.11.: Erklärung hinter ⓘ statt als Kasten; gesperrt gibt es nichts zu erklären. -->
	<div class="erklaer-zeile">
		<Erklaerung
			titel="Abzeichen vergeben"
			label="So geht's"
			text="Abzeichen gibt es für Erlebnisse, nicht für Leistung. Gib sie allen, die dabei waren. Die Familien sehen sie im Abenteuer-Pass."
		/>
	</div>

	<section aria-labelledby="schritt-1-{uid}">
		<div class="abschnitt-kopf">
			<h2 class="abschnitt" id="schritt-1-{uid}"><span class="nr">1</span> Welches Abzeichen?</h2>
			{#if pflegbar}
				<Knopf onclick={neuesAbzeichen}><Icon name="plus" groesse={18} /> Neues Abzeichen</Knopf>
			{/if}
		</div>
		{#if katalog.length === 0}
			<p class="leise">Noch keine Abzeichen im Katalog. Leg das erste an.</p>
		{:else}
			{#if katalog.length > 8}
				<label class="katalog-suche">
					<Icon name="search" groesse={18} />
					<span class="unsichtbar">Abzeichen im Katalog suchen</span>
					<input type="search" bind:value={katalogSuche} placeholder="Abzeichen suchen" />
				</label>
			{/if}
			<div class="katalog" role="radiogroup" aria-labelledby="schritt-1-{uid}">
				{#each gefiltert as a (a.id)}
					{@const name = ohneTrennung(a.titel)}
					<div class="abzeichen" class:gewaehlt={abzeichenId === a.id}>
						<label class="wahl">
							<input
								type="radio"
								name="abzeichen-{uid}"
								value={a.id}
								checked={abzeichenId === a.id}
								onchange={() => (gewaehltId = a.id)}
							/>
							<img src={asset(abzeichenBild(a.motiv ?? a.id))} alt="" width="58" height="58" />
							<span class="wofuer">
								<strong>{name}</strong>
								{#if a.wofuer}<span>{a.wofuer}</span>{/if}
							</span>
						</label>
						{#if pflegbar}
							<MehrMenue
								bezeichnung={name}
								eintraege={[
									{ text: 'Bearbeiten', aktion: () => bearbeiten(a) },
									{ text: 'Aus dem Katalog löschen', gefahr: true, aktion: () => loeschenFragen(a) }
								]}
							/>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<section aria-labelledby="schritt-2-{uid}">
		<h2 class="abschnitt" id="schritt-2-{uid}"><span class="nr">2</span> Wer bekommt es?</h2>
		<div class="karte">
			<p class="gruppe-titel">{titel}</p>
			<div class="schnell">
				<span class="leise">Schnell auswählen:</span>
				{#each stunden as t (t.id)}
					<Knopf onclick={() => ausStunde(t.id)}>Alle von {formatTag(t.start)}</Knopf>
				{/each}
				<Knopf disabled={ohne.length === 0} onclick={() => (auswahl = ohne.map((k) => k.id))}
					>{aktion ? 'Alle Kinder' : 'Ganze Gruppe'}</Knopf
				>
			</div>
			<fieldset>
				<legend class="unsichtbar">{kinderLegende}</legend>
				<div class="kinder">
					{#each kinder as kind (kind.id)}
						{@const schon = hatSchon(kind.id)}
						<label class="kind" class:da={auswahl.includes(kind.id)} class:schon>
							<input type="checkbox" value={kind.id} bind:group={auswahl} disabled={schon} />
							{namen.get(kind.id)}{#if schon}<span class="hat"> · hat es schon</span>{/if}
						</label>
					{/each}
				</div>
			</fieldset>
			<Knopf
				variante="haupt"
				disabled={auswahl.length === 0 || !abzeichen}
				onclick={() => (fragen = true)}
			>
				{auswahl.length === 0
					? 'Erst Kinder auswählen'
					: `An ${auswahl.length} ${auswahl.length === 1 ? 'Kind' : 'Kinder'} vergeben`}
			</Knopf>
		</div>
	</section>
{/if}

<Bestaetigung
	bind:offen={fragen}
	rueckmeldung="feiern"
	titel="Abzeichen vergeben?"
	bestaetigenText="Ja, vergeben"
	onbestaetigen={vergeben}
>
	„{ohneTrennung(abzeichen?.titel ?? '')}“ für {auswahl.length}
	{auswahl.length === 1 ? 'Kind' : 'Kinder'}:
	{kinder
		.filter((k) => auswahl.includes(k.id))
		.map((k) => namen.get(k.id))
		.join(', ')}. Die Familien sehen es danach im Abenteuer-Pass.
</Bestaetigung>

<Bestaetigung
	bind:offen={formOffen}
	groesse="mittel"
	titel={formId ? 'Abzeichen bearbeiten' : 'Neues Abzeichen'}
	bestaetigenText={formId ? 'Speichern' : 'Anlegen'}
	rueckmeldung="speichern"
	pruefen={formPruefen}
	onbestaetigen={formSpeichern}
>
	<div class="formular">
		<Feld id="abz-titel-{uid}" label="Name" pflicht fehler={formFehler || undefined}>
			{#snippet children(a)}
				<input {...a} type="text" maxlength="30" bind:value={formTitel} autocomplete="off" />
			{/snippet}
		</Feld>
		<Feld
			id="abz-wofuer-{uid}"
			label="Woran es erinnert"
			hilfe="Ein kurzer Satz, z. B. „Beim Sommerfest dabei“."
		>
			{#snippet children(a)}
				<input {...a} type="text" maxlength="60" bind:value={formWofuer} autocomplete="off" />
			{/snippet}
		</Feld>
		<fieldset class="motive">
			<legend>Bild</legend>
			<div class="motiv-raster">
				{#each abzeichenMotive as m (m.id)}
					<label class="motiv" class:gewaehlt={formMotiv === m.id}>
						<input type="radio" name="abz-motiv-{uid}" value={m.id} bind:group={formMotiv} />
						<img src={asset(abzeichenBild(m.id))} alt="" width="48" height="48" />
						<span>{m.name}</span>
					</label>
				{/each}
			</div>
		</fieldset>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="Abzeichen aus dem Katalog löschen?"
	bestaetigenText="Ja, löschen"
	gefaehrlich
	rueckmeldung="loeschen"
	onbestaetigen={loeschenAusfuehren}
>
	„{ohneTrennung(loeschen?.titel ?? '')}“ kann danach nicht mehr vergeben werden.
	{#if loeschenTraeger > 0}
		{loeschenTraeger === 1
			? 'Ein Kind hat es schon und behält es im Abenteuer-Pass.'
			: `${loeschenTraeger} Kinder haben es schon und behalten es im Abenteuer-Pass.`}
		Einzeln abnehmen kannst du es im Stammblatt des Kindes.
	{/if}
</Bestaetigung>

<style>
	.abschnitt-kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		margin: var(--abstand-5) 0 var(--abstand-3);
	}
	.abschnitt-kopf .abschnitt {
		margin: 0;
	}
	.katalog-suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		max-width: 360px;
		min-height: 44px;
		margin-bottom: var(--abstand-3);
		padding: 0 var(--abstand-3);
		background: var(--flaeche);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		color: var(--text-leise);
	}
	.katalog-suche:focus-within {
		border-color: var(--akzent);
	}
	.katalog-suche input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		border: none;
		background: none;
		font: inherit;
		color: var(--text);
		outline: none;
	}
	.formular {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.motive {
		border: none;
		margin: 0;
		padding: 0;
	}
	.motive legend {
		font-weight: 700;
		margin-bottom: var(--abstand-2);
	}
	.motiv-raster {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
		gap: var(--abstand-2);
	}
	.motiv {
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
	.motiv.gewaehlt {
		border-color: var(--akzent);
		background: var(--farbe-petrol-50);
		font-weight: 700;
	}
	.motiv input {
		position: absolute;
		inset: 0;
		opacity: 0;
		margin: 0;
		cursor: pointer;
	}
	.motiv:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.gesperrt {
		margin-top: var(--abstand-4);
	}
	.abschnitt {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: var(--abstand-5) 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.nr {
		width: 30px;
		height: 30px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--navigation);
		color: var(--akzent-text);
		font-family: var(--schrift-text);
		font-size: 15px;
		font-weight: 700;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.katalog {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr));
		gap: var(--abstand-2);
	}
	.abzeichen {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		padding-right: var(--abstand-1);
		background: var(--flaeche);
		border: 2px solid transparent;
		border-radius: var(--radius-mittel);
	}
	.wahl {
		position: relative;
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-2);
		cursor: pointer;
	}
	.wahl img {
		flex-shrink: 0;
		filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.18));
	}
	.abzeichen.gewaehlt {
		border-color: var(--akzent);
		background: var(--farbe-petrol-50);
	}
	.abzeichen input {
		position: absolute;
		opacity: 0;
		inset: 0;
		margin: 0;
		cursor: pointer;
	}
	.wahl:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.wofuer {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.wofuer span {
		font-size: 14px;
		color: var(--text-leise);
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.gruppe-titel {
		margin: 0;
		font-weight: 700;
	}
	.schnell {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.leise {
		font-size: 14px;
		color: var(--text-leise);
	}
	fieldset {
		border: none;
		margin: 0;
		padding: 0;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.kinder {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.kind {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4) 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		font-weight: 700;
		cursor: pointer;
	}
	.kind.da {
		border-color: var(--akzent);
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.kind.schon {
		cursor: default;
		color: var(--text-leise);
		border-style: dashed;
	}
	.hat {
		font-weight: 400;
		font-size: var(--text-klein);
	}
	.kind input {
		width: 18px;
		height: 18px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.kind:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	/* Knöpfe über `Knopf.svelte` (B1 §5). Schnellauswahl etwas schmaler. */
	.schnell :global(.knopf) {
		padding: 0 var(--abstand-3);
		font-size: 14px;
	}
	.karte > :global(.knopf.haupt) {
		align-self: flex-start;
	}
	.erklaer-zeile {
		display: flex;
		justify-content: flex-end;
		margin-bottom: var(--abstand-2);
	}
</style>
