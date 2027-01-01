<script module lang="ts">
	/** Auswahlen, die keine Gruppe sind. */
	export const [ALLE, OHNE, WEG] = ['', '-ohne', '-weg'];
</script>

<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MarkenKreis from '#lib/components/MarkenKreis.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import { allergenName } from '#lib/allergene.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { rechtFehlt } from '#lib/echt/offen.svelte.ts';
	import type { Antwort } from '#lib/testraum/konto.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		absageText,
		gruppeSetzen,
		fotoAnmerkung,
		fotosVomZettel,
		fotoStandVon,
		karteOeffnen,
		kindAnlegen,
		name,
		nameAendern,
		sperren,
		type Bestand,
		type EchtesKind,
		type Gruppe,
		type Karte
	} from '#lib/testraum/kinder.ts';
	import FotoZustimmungWahl from '#lib/components/meinkind/FotoZustimmungWahl.svelte';
	import { erkennungsAdresse } from '#lib/testraum/erkennung.ts';
	import { fotosMarke } from '#lib/verwaltung/fotos.ts';
	import KindLoeschenDialog from '#lib/components/verwaltung/KindLoeschenDialog.svelte';
	import GruppeDialog from './GruppeDialog.svelte';
	import { alterAm } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Gruppen und Kinder am Server (Entscheidung 0011) für die Leitung. Was hier
	 * zu sehen ist, bestimmt der Server. Eine Notfallkarte wird nur auf Tipp
	 * geholt, weil jeder Blick im Protokoll steht.
	 */
	let {
		daten,
		verwaltet,
		laden,
		fest,
		start,
		ongruppe,
		zusatz
	}: {
		daten: Bestand;
		/** Admin oder Verantwortliche in einer starken Sitzung. */
		verwaltet: boolean;
		laden: () => Promise<void>;
		/** Nur diese Auswahl zeigen, ohne eigene Gruppenwahl. */
		fest?: string;
		/** Kennung eines Kindes aus der Suche: Die Liste zeigt am Anfang nur dieses. */
		start?: string;
		/** Eine Gruppe wurde gerade angelegt. */
		ongruppe?: (id: string) => void;
		/** Weitere Knöpfe je Kind. */
		zusatz?: Snippet<[EchtesKind]>;
	} = $props();
	const heute = tagSchluessel(new Date());
	const darf = $derived({
		aufnehmen: !rechtFehlt('aufnehmen'),
		stammblatt: !rechtFehlt('stammblatt'),
		wechsel: !rechtFehlt('wechsel'),
		herausnehmen: !rechtFehlt('herausnehmen'),
		gruppe: !rechtFehlt('gruppe-bearbeiten')
	});
	const darfSpeichern = $derived(darf.stammblatt || darf.wechsel || darf.herausnehmen);
	/** Dazugeben und herausnehmen sind zwei Rechte: Es zählt, ob das Kind schon in der Gruppe ist. */
	const gruppeFest = (id: string) =>
		kind?.gruppen.includes(id) ? !darf.herausnehmen : !darf.wechsel;

	/** Was nicht ging. Hat sich inzwischen etwas geändert, auch ein Recht, stimmt danach die Ansicht. */
	async function absage(e: Antwort<unknown>) {
		if (e.art === 'inzwischen-geaendert' || e.art === 'nicht-gefunden') await laden();
		return absageText(e);
	}

	async function fertig(text: string) {
		melden(text);
		await laden();
	}

	const gruppen = $derived(daten.gruppen.filter((g) => g.leitung));
	const kinder = $derived(daten.kinder.filter((k) => k.leitung));
	const gruppennamen = (k: EchtesKind) =>
		gruppen
			.filter((g) => k.gruppen.includes(g.id))
			.map((g) => g.name)
			.join(', ');

	let gewaehlt = $state(ALLE);
	const auswahl = $derived(fest ?? gewaehlt);
	const optionen = $derived([
		{ wert: ALLE, text: 'Alle Gruppen' },
		...gruppen.map((g) => ({ wert: g.id, text: g.name })),
		...(verwaltet
			? [
					{ wert: OHNE, text: 'Ohne Gruppe' },
					{ wert: WEG, text: 'Nicht mehr dabei' }
				]
			: [])
	]);
	const gruppe = $derived(gruppen.find((g) => g.id === auswahl));
	const HOECHSTENS = 60;
	const gesucht = untrack(() => start && daten.kinder.find((k) => k.id === start));
	let suche = $state(gesucht ? name(gesucht) : '');
	let mehr = $state(HOECHSTENS);
	const klein = (t: string) => t.toLocaleLowerCase('de');
	const treffer = $derived(
		kinder.filter(
			(k) =>
				(auswahl === WEG) === (k.status === 'gesperrt') &&
				(auswahl === OHNE ? !k.gruppen.length : !gruppe || k.gruppen.includes(gruppe.id)) &&
				klein(`${name(k)} ${k.rufname}`).includes(klein(suche.trim()))
		)
	);

	let dialog = $state<GruppeDialog>();
	export const gruppeOeffnen = (g?: Gruppe) => dialog?.oeffnen(g);

	let vorname = $state('');
	let nachname = $state('');
	let neuOffen = $state(false);
	let neuGruppe = $state('');
	export function neuOeffnen() {
		vorname = nachname = '';
		namenVersucht = false;
		neuGruppe = gruppe?.id ?? gruppen[0]?.id ?? '';
		neuOffen = true;
	}
	let namenVersucht = $state(false);
	const namenFehler = $derived({
		vorname: namenVersucht && !vorname.trim() ? 'Bitte gib den Vornamen ein.' : undefined,
		nachname: namenVersucht && !nachname.trim() ? 'Bitte gib den Nachnamen ein.' : undefined
	});
	function namenPruefen() {
		namenVersucht = true;
		return !!vorname.trim() && !!nachname.trim();
	}
	async function neuSenden() {
		const e = await kindAnlegen({ vorname, nachname, gruppe: neuGruppe });
		if (e.art !== 'ok') return absage(e);
		await fertig('Kind angelegt.');
	}

	let kind = $state<EchtesKind>();
	let verwaltenOffen = $state(false);
	const nurAnsehen = $derived(!darf.stammblatt && gruppen.every((g) => gruppeFest(g.id)));
	let dabei = $state<string[]>([]);
	function verwalten(k: EchtesKind) {
		kind = k;
		({ vorname, nachname } = k);
		dabei = [...k.gruppen];
		namenVersucht = false;
		verwaltenOffen = true;
	}
	/** Aus dem Jahreswechsel: „Macht nicht weiter?“ */
	export function kindOeffnen(id: string) {
		const k = daten.kinder.find((x) => x.id === id);
		if (k) verwalten(k);
	}
	async function verwaltenSenden() {
		const k = kind;
		if (!k) return;
		if (darf.stammblatt && (vorname.trim() !== k.vorname || nachname.trim() !== k.nachname)) {
			const e = await nameAendern({ id: k.id, stand: k.stand, vorname, nachname });
			if (e.art !== 'ok') return absage(e);
			kind = { ...k, vorname: vorname.trim(), nachname: nachname.trim(), stand: e.daten.stand };
		}
		// Erst dazugeben, dann herausnehmen: Sonst fiele das Kind dazwischen aus der eigenen Zuständigkeit.
		const wechsel = gruppen
			.map((g) => ({ id: g.id, jetzt: dabei.includes(g.id), vorher: k.gruppen.includes(g.id) }))
			.filter((g) => g.jetzt !== g.vorher)
			.sort((a, b) => Number(b.jetzt) - Number(a.jetzt));
		for (const g of wechsel) {
			const e = await gruppeSetzen(k.id, g.id, g.jetzt);
			if (e.art !== 'ok') {
				await laden();
				return absageText(e);
			}
		}
		await fertig('Gespeichert.');
	}

	/* Ohne verbundene Eltern: die Foto-Zustimmung vom unterschriebenen Zettel. */
	let zettelOffen = $state(false);
	let zettelJa = $state(false);
	let zettelText = $state('');
	function zettelOeffnen(k: EchtesKind) {
		verwaltenOffen = false;
		zettelJa = k.fotos.seiten.eltern?.zugestimmt ?? false;
		zettelText = k.fotos.seiten.eltern?.anmerkung ?? '';
		zettelOffen = true;
	}
	async function zettelSenden() {
		if (!kind) return;
		const e = await fotosVomZettel(kind.id, zettelJa, zettelJa ? zettelText.trim() : '');
		if (e.art !== 'ok') return absage(e);
		await fertig('Gespeichert.');
	}

	/** Nur für die Verwaltung, danach liegt das Kind im Papierkorb. */
	let loeschen = $state<KindLoeschenDialog>();
	let wegOffen = $state(false);
	async function statusSetzen(k: EchtesKind, gesperrt: boolean) {
		const e = await sperren({ id: k.id, stand: k.stand, gesperrt });
		if (e.art !== 'ok') return absage(e);
		await fertig(
			gesperrt ? `${k.vorname} ist nicht mehr dabei.` : `${k.vorname} ist wieder dabei.`
		);
	}

	let karte = $state<Karte>();
	let karteOffen = $state(false);
	let beschaeftigt = $state(false);
	async function karteZeigen(k: EchtesKind) {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const e = await karteOeffnen(k.id);
		beschaeftigt = false;
		if (e.art !== 'ok' || !e.daten.karte) {
			melden(absageText(e) ?? 'Es gibt keine Notfallkarte mehr.');
			if (e.art === 'ok') await laden();
			return;
		}
		kind = k;
		karte = e.daten.karte;
		karteOffen = true;
	}
	/** Hat jemand ein Foto zum Erkennen, bekommen alle einen Kreis, damit die Namen in einer Linie stehen. */
	const mitFotos = $derived(treffer.some((k) => k.leitung && erkennungsAdresse(k)));
</script>

<section class="karte" aria-label="Kinder">
	<div class="filter" class:fest={fest !== undefined}>
		{#if fest === undefined}
			<Klappwahl
				art="feld"
				aria-label="Gruppe"
				wert={auswahl}
				{optionen}
				onwahl={(w) => {
					gewaehlt = w;
					mehr = HOECHSTENS;
				}}
			/>
		{/if}
		<input type="search" aria-label="Name suchen" placeholder="Name suchen" bind:value={suche} />
		{#if gruppe && darf.gruppe}<Knopf onclick={() => gruppeOeffnen(gruppe)}>Gruppe bearbeiten</Knopf
			>{/if}
	</div>
	<p class="leise" role="status">
		{treffer.length === 1 ? '1 Kind' : `${treffer.length} Kinder`}
	</p>
	<ul>
		{#each treffer.slice(0, mehr) as k (k.id)}
			<li>
				{#if mitFotos}<MarkenKreis
						zeichen={k.vorname.charAt(0)}
						farbe="var(--akzent)"
						groesse={48}
						foto={k.leitung ? erkennungsAdresse(k) : undefined}
						aria-hidden="true"
					/>{/if}
				<div class="inhalt">
					<strong>{name(k)}</strong>
					<span class="leise"
						>{[
							k.geburtsdatum ? `${alterAm(k.geburtsdatum, heute)} Jahre` : 'Alter offen',
							gruppennamen(k) || 'ohne Gruppe'
						].join(' · ')}</span
					>
					<span class="leise"
						>{fotosMarke(fotoStandVon(k.fotos))}{fotoAnmerkung(k.fotos)
							? ` · „${fotoAnmerkung(k.fotos)}“`
							: ''}</span
					>
				</div>
				<div class="knoepfe">
					{@render zusatz?.(k)}
					{#if k.karte}
						<Knopf
							disabled={beschaeftigt}
							aria-label="Notfallkarte: {name(k)}"
							onclick={() => void karteZeigen(k)}>Notfallkarte</Knopf
						>
					{:else}
						<span class="marke">Notfallkarte fehlt</span>
					{/if}
					{#if k.status === 'gesperrt'}
						{#if verwaltet}
							<Knopf
								aria-label="Wieder dabei: {name(k)}"
								onclick={async () => {
									const e = await statusSetzen(k, false);
									if (e) melden(e);
								}}>Wieder dabei</Knopf
							>
							<Knopf
								variante="gefahr"
								aria-label="Löschen: {name(k)}"
								onclick={() => void loeschen?.oeffnen(k)}>Löschen</Knopf
							>
						{/if}
					{:else if darfSpeichern || darf.aufnehmen}
						<Knopf aria-label="Verwalten: {name(k)}" onclick={() => verwalten(k)}>Verwalten</Knopf>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	{#if !treffer.length}
		<Leer
			titel={kinder.length ? 'Niemand gefunden.' : 'Noch keine Kinder.'}
			text={kinder.length
				? 'Wähle eine andere Gruppe oder such nach einem anderen Namen.'
				: 'Leg ein Kind an oder gib den Gruppen-Code an die Familien weiter.'}
		/>
	{:else if treffer.length > mehr}
		<Knopf onclick={() => (mehr += HOECHSTENS)}>Mehr anzeigen</Knopf>
	{/if}
</section>

{#snippet namen(id: string)}
	<Feld id="{id}-vorname" label="Vorname" pflicht fehler={namenFehler.vorname}>
		{#snippet children(a)}
			<input {...a} type="text" autocomplete="off" maxlength="40" bind:value={vorname} />
		{/snippet}
	</Feld>
	<Feld id="{id}-nachname" label="Nachname" pflicht fehler={namenFehler.nachname}>
		{#snippet children(a)}
			<input {...a} type="text" autocomplete="off" maxlength="40" bind:value={nachname} />
		{/snippet}
	</Feld>
{/snippet}

<GruppeDialog
	bind:this={dialog}
	{gruppen}
	{verwaltet}
	{laden}
	onfertig={(id, neu) => {
		gewaehlt = id;
		if (neu) ongruppe?.(id);
	}}
/>

<Bestaetigung
	bind:offen={neuOffen}
	titel="Kind anlegen"
	bestaetigenText="Anlegen"
	erklaerung="Alles andere ergänzt die Familie selbst."
	pruefen={namenPruefen}
	absenden={neuSenden}
>
	<div class="formular">
		{@render namen('neu')}
		<div class="feld">
			<label for="g-gruppe">Gruppe</label>
			<Klappwahl
				id="g-gruppe"
				art="feld"
				wert={neuGruppe}
				optionen={gruppen.map((g) => ({ wert: g.id, text: g.name }))}
				onwahl={(w) => (neuGruppe = w)}
			/>
		</div>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={verwaltenOffen}
	titel={kind ? name(kind) : ''}
	bestaetigenText={nurAnsehen ? 'Fertig' : 'Speichern'}
	abbrechen={!nurAnsehen}
	pruefen={nurAnsehen ? undefined : namenPruefen}
	absenden={nurAnsehen ? undefined : verwaltenSenden}
>
	<div class="formular">
		{#if darf.stammblatt}{@render namen('verwalten')}{/if}
		<fieldset>
			<legend>Gruppen</legend>
			{#each gruppen as g (g.id)}
				<label class="haken">
					<input type="checkbox" value={g.id} disabled={gruppeFest(g.id)} bind:group={dabei} />
					<span>{g.name}</span>
					{#if gruppeFest(g.id)}<Icon name="lock" groesse={14} />{/if}
				</label>
			{/each}
		</fieldset>
		<div class="knoepfe">
			{#if kind?.gruppen.length && darf.aufnehmen}
				<a class="weg" href="{resolve('/konto/einladen')}?kind={kind.id}">Eltern einladen</a>
			{/if}
			{#if verwaltet && kind}
				<a class="weg" href="{resolve('/leitung/verwaltung/protokoll')}?kind={kind.id}"
					>Protokoll ansehen</a
				>
			{/if}
			{#if kind?.fotos.aufPapier && darf.stammblatt}
				<Knopf onclick={() => kind && zettelOeffnen(kind)}>Foto-Zustimmung vom Zettel</Knopf>
			{/if}
			{#if darf.herausnehmen}
				<Knopf
					variante="gefahr"
					onclick={() => {
						verwaltenOffen = false;
						wegOffen = true;
					}}>Nicht mehr dabei</Knopf
				>
			{/if}
			{#if verwaltet}
				<Knopf
					variante="gefahr"
					onclick={() => {
						verwaltenOffen = false;
						if (kind) void loeschen?.oeffnen(kind);
					}}>Löschen…</Knopf
				>
			{/if}
		</div>
	</div>
</Bestaetigung>

{#if verwaltet}<KindLoeschenDialog bind:this={loeschen} onfertig={laden} />{/if}

<Bestaetigung
	bind:offen={zettelOffen}
	groesse="mittel"
	titel="Fotos von {kind?.vorname}"
	erklaerung="Trag ein, was die Eltern unterschrieben haben, und heb den Zettel auf."
	bestaetigenText="Speichern"
	absenden={zettelSenden}
>
	{#if kind}
		<FotoZustimmungWahl
			bind:zugestimmt={zettelJa}
			bind:anmerkung={zettelText}
			wer="eltern"
			vorname={kind.vorname}
		/>
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={wegOffen}
	titel="{kind?.vorname} ist nicht mehr dabei?"
	bestaetigenText="Nicht mehr dabei"
	gefaehrlich
	absenden={async () => (kind ? statusSetzen(kind, true) : undefined)}
>
	Nur die Verantwortlichen sehen {kind?.vorname} dann noch und können das zurücknehmen. Gelöscht wird
	nichts.
</Bestaetigung>

<Bestaetigung
	bind:offen={karteOffen}
	titel="Notfallkarte von {kind?.vorname}"
	bestaetigenText="Fertig"
	abbrechen={false}
	onbestaetigen={() => (karte = undefined)}
	onschliessen={() => (karte = undefined)}
>
	{#if karte}
		<dl>
			{#each karte.kontakte as k, i (i)}
				<div>
					<dt>{k.beziehung || 'Kontakt'}</dt>
					<dd>
						{k.name}, <a href="tel:{k.telefon.replace(/[^\d+]/g, '')}">{k.telefon}</a>
					</dd>
				</div>
			{/each}
			<div>
				<dt>Allergien</dt>
				<dd>{karte.allergene.map(allergenName).join(', ') || 'Keine bekannt'}</dd>
			</div>
			<div>
				<dt>Medikamente</dt>
				<dd>{karte.medikamente || 'Keine Angabe'}</dd>
			</div>
			<div>
				<dt>Ernährung</dt>
				<dd>{karte.ernaehrung || 'Keine Angabe'}</dd>
			</div>
			{#if karte.hinweis}<div>
					<dt>Hinweis</dt>
					<dd>{karte.hinweis}</dd>
				</div>{/if}
		</dl>
	{/if}
</Bestaetigung>

<style>
	.karte {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-3);
		min-width: 0;
		padding: var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
		overflow-wrap: anywhere;
	}
	.filter {
		display: grid;
		gap: var(--abstand-2);
		width: 100%;
	}
	@media (min-width: 700px) {
		.filter {
			grid-template-columns: 1fr 1fr auto;
			align-items: center;
		}
		.filter.fest {
			grid-template-columns: 1fr auto;
		}
	}
	input[type='search'] {
		width: 100%;
		min-width: 0;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie-stark, var(--farbe-linie));
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	input::placeholder {
		color: var(--text-leise);
		opacity: 1;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		width: 100%;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.inhalt {
		flex: 1 1 200px;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.inhalt strong {
		overflow-wrap: anywhere;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.marke {
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.formular,
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.feld {
		gap: var(--abstand-1);
	}
	.feld label,
	legend {
		padding: 0;
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--abstand-4);
	}
	.haken {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text);
	}
	.haken:has(:disabled) {
		color: var(--text-leise);
	}
	.haken input {
		width: 22px;
		height: 22px;
		accent-color: var(--akzent);
	}
	.weg {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		background: var(--akzent-hell);
		color: var(--akzent-dunkel);
		font-weight: 700;
		text-decoration: none;
	}
	dl {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	dt {
		color: var(--text-leise);
		font-size: var(--text-etikett);
	}
	dd {
		margin: 0;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	dd a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
</style>
