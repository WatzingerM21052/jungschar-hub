<script module lang="ts">
	/** Auswahlen, die keine Gruppe sind. */
	export const [ALLE, OHNE, WEG] = ['', '-ohne', '-weg'];
</script>

<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import MarkenKreis from '#lib/components/MarkenKreis.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { rechtFehlt } from '#lib/echt/offen.svelte.ts';
	import type { Antwort } from '#lib/testraum/konto.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		absageText,
		fotoAnmerkung,
		fotoStandVon,
		karteOeffnen,
		kindAnlegen,
		name,
		type Bestand,
		type EchtesKind,
		type Gruppe,
		type Karte
	} from '#lib/testraum/kinder.ts';
	import { erkennungsAdresse } from '#lib/testraum/erkennung.ts';
	import { fotosMarke } from '#lib/verwaltung/fotos.ts';
	import GruppeDialog from './GruppeDialog.svelte';
	import KindDialoge from './KindDialoge.svelte';
	import KindNamen from './KindNamen.svelte';
	import NotfallkarteAnsicht from './NotfallkarteAnsicht.svelte';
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
		verwalten: (['aufnehmen', 'stammblatt', 'wechsel', 'herausnehmen'] as const).some(
			(r) => !rechtFehlt(r)
		),
		gruppe: !rechtFehlt('gruppe-bearbeiten')
	});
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

	let felder = $state<KindNamen>();
	let vorname = $state('');
	let nachname = $state('');
	let neuOffen = $state(false);
	let neuGruppe = $state('');
	export function neuOeffnen() {
		vorname = nachname = '';
		felder?.zuruecksetzen();
		neuGruppe = gruppe?.id ?? gruppen[0]?.id ?? '';
		neuOffen = true;
	}
	async function neuSenden() {
		const e = await kindAnlegen({ vorname, nachname, gruppe: neuGruppe });
		if (e.art !== 'ok') return absage(e);
		await fertig('Kind angelegt.');
	}

	let dialoge = $state<KindDialoge>();
	/** Aus dem Jahreswechsel: „Macht nicht weiter?“ */
	export function kindOeffnen(id: string) {
		const k = daten.kinder.find((x) => x.id === id);
		if (k) dialoge?.verwalten(k);
	}

	let kind = $state<EchtesKind>();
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
					<strong
						><a
							href="{resolve('/leitung/gruppe/[kind]', { kind: k.id })}{gruppe
								? `?gruppe=${gruppe.id}`
								: ''}">{name(k)}</a
						></strong
					>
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
									const e = await dialoge?.statusSetzen(k, false);
									if (e) melden(e);
								}}>Wieder dabei</Knopf
							>
							<Knopf
								variante="gefahr"
								aria-label="Löschen: {name(k)}"
								onclick={() => dialoge?.loeschen(k)}>Löschen</Knopf
							>
						{/if}
					{:else if darf.verwalten}
						<Knopf aria-label="Verwalten: {name(k)}" onclick={() => dialoge?.verwalten(k)}
							>Verwalten</Knopf
						>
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

<KindDialoge bind:this={dialoge} {daten} {verwaltet} {laden} />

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
	pruefen={() => !!felder?.pruefen()}
	absenden={neuSenden}
>
	<div class="formular">
		<KindNamen bind:this={felder} id="neu" bind:vorname bind:nachname />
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
	bind:offen={karteOffen}
	titel="Notfallkarte von {kind?.vorname}"
	bestaetigenText="Fertig"
	abbrechen={false}
	onbestaetigen={() => (karte = undefined)}
	onschliessen={() => (karte = undefined)}
>
	{#if karte}
		<NotfallkarteAnsicht {karte} />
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
	strong a {
		display: inline-flex;
		align-items: center;
		min-height: 32px;
		color: inherit;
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
	.feld label {
		padding: 0;
		font-weight: 700;
		font-size: var(--text-mittel);
	}
</style>
