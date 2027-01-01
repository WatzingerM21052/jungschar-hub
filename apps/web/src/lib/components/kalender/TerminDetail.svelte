<script lang="ts">
	import { verschickteEinladung } from '#lib/elternbriefe/abendKalender.ts';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import GruppenPunkt from '#lib/components/GruppenPunkt.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import TeilenKnopf from '#lib/components/TeilenKnopf.svelte';
	import { terminTeilbar, terminText } from '#lib/teilen.ts';
	import Knopf from '#lib/components/Knopf.svelte';
	import TerminBearbeiten from '#lib/components/leitung/TerminBearbeiten.svelte';
	import LastMinute from '#lib/components/gruppenstunden/LastMinute.svelte';
	import { planbar, programmSetzen, programmVon } from '#lib/demo/wochenplan.svelte.ts';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { alleBriefe } from '#lib/demo/elternbriefeAktionen.svelte.ts';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import { istAbgesagt } from '#lib/demo/termineJetzt.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import {
		absageZuruecknehmen,
		darfTerminPflegen,
		demo,
		terminAbsagen,
		terminLoeschen
	} from '#lib/demo/zustand.svelte.ts';
	import { formatUhrzeit } from '#lib/format.ts';
	import { anwesendZahl } from '#lib/demo/listenJetzt.svelte.ts';
	import { listeMerken } from '#lib/echt/listen.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { amServerLeeren } from '#lib/testraum/gruppe.ts';
	import { absageText } from '#lib/testraum/kinder.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { RueckArt } from '#lib/rueckmeldung.ts';
	import { darfMinisFuehren, istVerwaltung } from '#lib/verwaltung/rechte.ts';

	/*
	 * Termin im Detail (User 30.11.): Klick auf einen Termin im Kalender zeigt
	 * alles auf einen Blick. Wer den Termin pflegen darf (Leitung der Gruppe,
	 * bei Gottesdiensten die Minis-Leitung), bearbeitet, sagt ab oder löscht
	 * ihn hier, wie früher unter „Planen“. Vergangene Termine korrigiert nur
	 * die Verwaltung (E-P12b-5).
	 */
	let {
		offen = $bindable(false),
		termin,
		heute
	}: { offen?: boolean; termin: KalenderTermin; heute: string } = $props();

	const vergangen = $derived(termin.start.slice(0, 10) < heute);
	const abgesagt = $derived(istAbgesagt(termin.id));
	const teilText = $derived(
		terminText(
			termin,
			abgesagt,
			termin.aktionId && `${page.url.origin}${resolve('/aktionen/[id]', { id: termin.aktionId })}`
		)
	);
	const verwaltung = $derived(istVerwaltung(ich()));
	// Block F2: Elternabende pflegt man in ihrer Planung, nicht im Kalender.
	const darfPflegen = $derived(
		!termin.elternabendId && darfTerminPflegen(termin) && (!vergangen || verwaltung)
	);
	const einladung = $derived(
		termin.elternabendId ? verschickteEinladung(alleBriefe(), termin.elternabendId) : undefined
	);
	const eigener = $derived(demo.eigeneTermine.includes(termin.id));
	/*
	 * User 30.11.: Extra-Dienste (Hochzeit, Begräbnis …) und Proben haben eigene
	 * Daten (gesuchte Minis, Meldungen, Antworten). Bearbeitet werden sie im
	 * Minis-Plan; der Knopf öffnet dort gleich den passenden Dialog.
	 */
	const imMinisPlan = $derived(
		!!(termin.extra || termin.probe) &&
			demo.rolle === 'leitung' &&
			!vergangen &&
			darfMinisFuehren(ich())
	);

	const datumText = $derived(
		new Intl.DateTimeFormat('de-AT', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		}).format(new Date(termin.start))
	);
	const zeitText = $derived(
		formatUhrzeit(termin.start) + (termin.ende ? `–${formatUhrzeit(termin.ende)}` : '') + ' Uhr'
	);

	/*
	 * Block C: Programm aus der Ideenkiste, nur für die Leitung. Offen
	 * geblieben: Last-Minute-Vorschlag direkt für diesen Termin.
	 */
	const programm = $derived(programmVon(termin));
	const planen = $derived(!vergangen && !abgesagt && planbar(termin));
	let lastMinuteOffen = $state(false);
	function programmAbnehmen() {
		const titel = programm?.titel ?? 'Die Idee';
		const umkehr = programmSetzen(termin.id, null);
		if (umkehr) melden(`„${titel}“ ist nicht mehr eingeplant.`, { rueckgaengig: umkehr });
	}
	function lastMinute() {
		offen = false;
		lastMinuteOffen = true;
	}

	let bearbeitenOffen = $state(false);
	function bearbeiten() {
		offen = false;
		bearbeitenOffen = true;
	}

	type Frage = 'absagen' | 'zuruecknehmen' | 'loeschen';
	let frage = $state<Frage | null>(null);
	let frageOffen = $state(false);
	function nachfragen(art: Frage) {
		offen = false;
		frage = art;
		frageOffen = true;
	}
	const fragen: Record<
		Frage,
		{ titel: string; knopf: string; gefaehrlich: boolean; art: RueckArt; text: string }
	> = {
		absagen: {
			titel: 'Termin absagen?',
			knopf: 'Ja, absagen',
			gefaehrlich: true,
			art: 'absagen',
			text: 'Er bleibt als abgesagt im Kalender, und die Familien bekommen eine Nachricht.'
		},
		zuruecknehmen: {
			titel: 'Absage zurücknehmen?',
			knopf: 'Ja, findet statt',
			gefaehrlich: false,
			art: 'wiederherstellen',
			text: 'Der Termin findet doch statt. Die Familien bekommen eine Nachricht.'
		},
		loeschen: {
			titel: 'Termin löschen?',
			knopf: 'Ja, löschen',
			gefaehrlich: true,
			art: 'loeschen',
			text: 'Er verschwindet aus dem Kalender der Familien, im Archiv bleibt er.'
		}
	};
	/** Echte Konten: Zum Termin gehört eine Anwesenheitsliste am Server (Entscheidung 0018). */
	const mitListe = $derived(geraet.echt && anwesendZahl(termin.id) !== null);
	async function loeschen() {
		if (mitListe) {
			const text = absageText(await amServerLeeren(termin.id, false));
			if (text) return void melden(`Der Termin ist noch da. ${text}`);
			listeMerken(termin.id, null);
		}
		if (terminLoeschen(termin.id)) melden(`„${termin.titel}“ ist gelöscht.`);
	}
	function ausfuehren() {
		if (frage === 'absagen') {
			terminAbsagen(termin.id);
			melden(`„${termin.titel}“ ist abgesagt. Die Familien werden benachrichtigt.`);
		} else if (frage === 'zuruecknehmen') {
			absageZuruecknehmen(termin.id);
			melden(`„${termin.titel}“ findet wieder statt. Die Familien werden benachrichtigt.`);
		} else if (frage === 'loeschen') void loeschen();
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="calendar-days"
	titel={termin.titel}
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	<div class="detail">
		{#if abgesagt}<p class="abgesagt">Abgesagt</p>{/if}
		<dl class="fakten">
			<div>
				<dt><Icon name="calendar-days" groesse={18} /><span class="unsichtbar">Wann</span></dt>
				<dd><b>{datumText}</b><br />{zeitText}</dd>
			</div>
			<div>
				<dt><Icon name="map-pin" groesse={18} /><span class="unsichtbar">Wo</span></dt>
				<dd>{termin.ort}</dd>
			</div>
			<div>
				<dt><Icon name="users" groesse={18} /><span class="unsichtbar">Für</span></dt>
				<dd class="fuer">
					<GruppenPunkt gruppe={termin.gruppe} groesse={10} />{gruppenMarke(termin.gruppe)}
				</dd>
			</div>
			{#if termin.hinweis}
				<div>
					<dt><Icon name="info" groesse={18} /><span class="unsichtbar">Hinweis</span></dt>
					<dd class="hinweis">{termin.hinweis}</dd>
				</div>
			{/if}
		</dl>
		{#if programm || planen}
			<div class="programm" class:offen-noch={!programm}>
				<Icon name={programm ? 'notebook-pen' : 'circle-alert'} groesse={18} />
				<div class="programm-text">
					<span class="programm-titel">Programm</span>
					{#if programm?.titel}
						<a
							href={programm.art === 'gruppenstunde'
								? resolve('/gruppenstunden/[id]', { id: programm.id })
								: resolve('/spielgeschichten/[id]', { id: programm.id })}>{programm.titel}</a
						>
					{:else if programm}
						<span>Die Idee ist nicht mehr in der Sammlung.</span>
					{:else}
						<span>Noch offen</span>
					{/if}
				</div>
				{#if programm && planen}
					<button type="button" class="programm-knopf" onclick={programmAbnehmen}>Abnehmen</button>
				{:else if planen}
					<span class="programm-wege">
						<button type="button" class="programm-knopf" onclick={lastMinute}
							><Icon name="zap" groesse={16} /> Last-Minute</button
						>
						<a class="programm-knopf" href={resolve('/gruppenstunden')}>Aus der Sammlung</a>
					</span>
				{/if}
			</div>
		{/if}
		{#if termin.aktionId}
			<a class="aktion-link" href={resolve('/aktionen/[id]', { id: termin.aktionId })}
				>Zur Aktion mit Anmeldung</a
			>
		{/if}
		{#if termin.elternabendId && demo.rolle === 'leitung'}
			<a
				class="aktion-link"
				href={resolve('/leitung/elternabend/[id]', { id: termin.elternabendId })}
				>Zur Planung des Elternabends</a
			>
		{:else if einladung}
			<a class="aktion-link" href={resolve('/neuigkeiten/brief/[id]', { id: einladung.id })}
				>Zur Einladung mit Zusage</a
			>
		{/if}
		{#if terminTeilbar(termin)}<div class="teilen"><TeilenKnopf text={teilText} /></div>{/if}
		{#if imMinisPlan}
			<div class="pflege">
				<a
					class="minis-link"
					href="{resolve('/leitung/minis')}?bearbeiten={encodeURIComponent(termin.id)}"
					>Im Minis-Plan bearbeiten</a
				>
			</div>
		{/if}
		{#if darfPflegen}
			<div class="pflege" role="group" aria-label="Termin pflegen">
				<Knopf onclick={bearbeiten}>Bearbeiten</Knopf>
				{#if !vergangen}
					{#if abgesagt}
						<Knopf onclick={() => nachfragen('zuruecknehmen')}>Absage zurücknehmen</Knopf>
					{:else}
						<Knopf onclick={() => nachfragen('absagen')}>Absagen</Knopf>
					{/if}
					{#if eigener}
						<Knopf variante="gefahr" onclick={() => nachfragen('loeschen')}>Löschen</Knopf>
					{/if}
				{/if}
			</div>
		{/if}
	</div>
</Bestaetigung>

{#if lastMinuteOffen}
	<LastMinute bind:offen={lastMinuteOffen} {termin} />
{/if}

{#if bearbeitenOffen}
	<TerminBearbeiten
		bind:offen={bearbeitenOffen}
		{termin}
		{heute}
		vergangenErlaubt={verwaltung && vergangen}
	/>
{/if}

{#if frage}
	{@const f = fragen[frage]}
	<Bestaetigung
		bind:offen={frageOffen}
		rueckmeldung={f.art}
		titel={f.titel}
		bestaetigenText={f.knopf}
		gefaehrlich={f.gefaehrlich}
		onbestaetigen={ausfuehren}
	>
		<strong>{termin.titel}</strong>, {datumText}. {f.text}
		{#if frage === 'loeschen' && mitListe}Die Anwesenheitsliste dazu wird mit gelöscht.{/if}
	</Bestaetigung>
{/if}

<style>
	.programm {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--erfolg-flaeche);
		border-left: 4px solid var(--erfolg);
	}
	.programm > :global(svg) {
		color: var(--erfolg);
		flex: none;
	}
	.programm.offen-noch {
		background: var(--hinweis-flaeche);
		border-left-color: var(--hinweis);
	}
	.programm.offen-noch > :global(svg) {
		color: var(--hinweis-text);
	}
	.programm-text {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-width: 10em;
	}
	.programm-titel {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.programm-text a {
		color: var(--text);
		font-weight: 700;
	}
	.programm-wege {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.programm-knopf {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 40px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.programm-knopf:hover {
		background: var(--flaeche-zart);
	}
	.programm-knopf:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.detail {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.abgesagt {
		align-self: flex-start;
		margin: 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.fakten {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
	}
	.fakten div {
		display: grid;
		grid-template-columns: 34px minmax(0, 1fr);
		align-items: start;
		gap: var(--abstand-2);
	}
	.fakten dt {
		width: 34px;
		height: 34px;
		border-radius: 10px;
		display: grid;
		place-items: center;
		background: var(--flaeche-zart);
		color: var(--akzent-dunkel);
	}
	.fakten dd {
		margin: 0;
		padding-top: 6px;
		line-height: 1.4;
	}
	.fuer {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
	}
	.hinweis {
		white-space: pre-line;
	}
	.minis-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 700;
		color: var(--akzent);
	}
	.teilen {
		display: flex;
	}
	.aktion-link {
		font-weight: 700;
	}
	.pflege {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}
</style>
