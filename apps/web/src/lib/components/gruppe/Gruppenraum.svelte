<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import TerminDetail from '#lib/components/kalender/TerminDetail.svelte';
	import Zeitstreifen from '#lib/components/gruppe/Zeitstreifen.svelte';
	import { kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { demo, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import {
		geburtstageBald,
		letzteStunden,
		naechsteStunde,
		stundeOhneAnwesenheit,
		zeitstreifen
	} from '#lib/gruppe/ueberblick.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
	import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';

	/*
	 * Überblick der Gruppe (Entwurf „Gruppe A“, User 30.11.): oben der
	 * Zeitstreifen der nächsten zwei Wochen, dann die nächste Gruppenstunde,
	 * „Unsere Kinder“ mit Punkten für die letzten vier Gruppenstunden, daneben
	 * „Gerade wichtig“ (nur wenn etwas ansteht) und die Abzeichen des
	 * Arbeitsjahres. Die Erklärung der Punkte steht hinter ⓘ.
	 */
	type Teil = 'anwesenheit' | 'kinder' | 'abzeichen' | 'aufnehmen';
	let {
		gruppe,
		heute,
		offenAufnehmen = 0,
		onteil
	}: {
		gruppe: Verwaltungsgruppe;
		heute: string;
		offenAufnehmen?: number;
		onteil: (teil: Teil) => void;
	} = $props();

	const kinder = $derived(kinderDerGruppe(gruppe.id));
	const namen = $derived(anzeigeNamen(kinder));
	const tage = $derived(zeitstreifen(demo.termine, gruppe.id, heute));
	const naechste = $derived(naechsteStunde(demo.termine, gruppe.id, heute));
	const naechsteAbgesagt = $derived(!!naechste && demo.abgesagt.includes(naechste.id));
	const stunden = $derived(letzteStunden(demo.termine, demo.anwesenheit, gruppe.id, heute));
	const ohneAnwesenheit = $derived(
		glRechtFehlt('anwesenheit')
			? undefined
			: stundeOhneAnwesenheit(demo.termine, demo.anwesenheit, gruppe.id, heute)
	);
	const geburtstage = $derived(geburtstageBald(kinder, heute));
	const geburtstagVon = $derived(new Map(geburtstage.map((g) => [g.kindId, g])));
	const wichtig = $derived(
		(ohneAnwesenheit ? 1 : 0) + (offenAufnehmen > 0 ? 1 : 0) + geburtstage.length
	);

	// Arbeitsjahr ab 1. September (wie Jahreswechsel und Pass).
	const jahrBeginn = $derived(
		`${Number(heute.slice(5, 7)) >= 9 ? heute.slice(0, 4) : Number(heute.slice(0, 4)) - 1}-09-01`
	);
	const abzeichen = $derived.by(() => {
		const anzahl: Record<string, number> = {};
		for (const k of kinder)
			for (const a of demo.abzeichen[k.id] ?? [])
				if (a.datum >= jahrBeginn) anzahl[a.id] = (anzahl[a.id] ?? 0) + 1;
		return Object.entries(anzahl).flatMap(([id, n]) => {
			const art = demo.abzeichenKatalog.find((x) => x.id === id);
			return art ? [{ art, n }] : [];
		});
	});

	const tagKurz = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	});
	const wochentag = new Intl.DateTimeFormat('de-AT', { weekday: 'long' });
	const alsDatum = (tag: string) => new Date(`${tag.slice(0, 10)}T12:00`);
	function wannText(tag: string): string {
		if (tag === heute) return 'heute';
		return `am ${wochentag.format(alsDatum(tag))}`;
	}

	let detail = $state<KalenderTermin | null>(null);
	let detailOffen = $state(false);
	function oeffnen(t: KalenderTermin) {
		detail = t;
		detailOffen = true;
	}
	const detailAktuell = $derived(
		detail ? (demo.termine.find((t) => t.id === detail!.id) ?? null) : null
	);
</script>

<div class="raum">
	<section class="streifen-bereich" aria-labelledby="streifen-titel">
		<h2 class="unsichtbar" id="streifen-titel">Die nächsten zwei Wochen</h2>
		<Zeitstreifen
			{tage}
			{heute}
			gruppeId={gruppe.id}
			kurz={(titel) =>
				titel.endsWith(` ${gruppe.name}`) ? titel.slice(0, -gruppe.name.length - 1) : titel}
			onoeffnen={oeffnen}
		/>
	</section>

	<div class="spalten">
		<div class="haupt">
			<section class="naechste" aria-labelledby="naechste-titel">
				{#if naechste}
					<Datumsmarke datum={naechste.start} />
					<div class="naechste-text">
						<h2 class="ueberzeile" id="naechste-titel">
							{naechste.start.slice(0, 10) === heute ? 'Heute' : 'Nächste Gruppenstunde'}
						</h2>
						<button
							type="button"
							class="naechste-titel"
							aria-haspopup="dialog"
							onclick={() => oeffnen(naechste)}>{naechste.titel}</button
						>
						<p class="naechste-info">
							{#if naechsteAbgesagt}<span class="abgesagt">Abgesagt</span>{/if}
							{formatUhrzeit(naechste.start)}{naechste.ende
								? `–${formatUhrzeit(naechste.ende)}`
								: ''} · {naechste.ort}{naechste.hinweis ? ` · ${naechste.hinweis}` : ''}
						</p>
					</div>
				{:else}
					<div class="naechste-text">
						<h2 class="ueberzeile" id="naechste-titel">Nächste Gruppenstunde</h2>
						<p class="naechste-info">Noch nichts geplant.</p>
					</div>
					{#if !glRechtFehlt('planen')}
						<a class="knopf-link" href="{resolve('/kalender')}?neu">Termin anlegen</a>
					{/if}
				{/if}
			</section>

			<section class="kinder-bereich" aria-labelledby="kinder-titel">
				<div class="titelzeile">
					<h2 id="kinder-titel">Unsere Kinder</h2>
					<span class="anzahl">{kinder.length}</span>
					{#if stunden.length}
						<Erklaerung
							titel="Punkte bei den Kindern"
							text="Die Punkte zeigen die letzten {stunden.length === 1
								? 'Gruppenstunde'
								: `${stunden.length} Gruppenstunden`} mit eingetragener Anwesenheit, die älteste links. Gefüllt heißt: war da. Leer heißt: war nicht da."
						/>
					{/if}
				</div>
				{#if kinder.length}
					<ul class="kinder">
						{#each kinder as kind (kind.id)}
							{@const gb = geburtstagVon.get(kind.id)}
							{@const allergie =
								kind.notfall.allergene.length > 0 && gesundheitGueltig(kind.einwilligung, heute)}
							<li>
								<a class="kind" href={resolve('/leitung/gruppe/[kind]', { kind: kind.id })}>
									<Namensmarke
										vorname={namen.get(kind.id) ?? kind.vorname}
										groesse={40}
										mitName={false}
									/>
									<span class="kind-text">
										<span class="name">{namen.get(kind.id)}</span>
										{#if gb}
											<span class="zusatz fest">
												<Icon name="sparkles" groesse="0.95em" />wird {gb.alter}, {wannText(gb.tag)}
											</span>
										{/if}
									</span>
									{#if allergie}
										<span class="allergie" title="Allergie hinterlegt"
											><Icon name="heart-pulse" groesse={16} /><span class="unsichtbar"
												>Allergie hinterlegt</span
											></span
										>
									{/if}
									{#if stunden.length}
										<span class="punkte">
											{#each stunden as s (s.id)}
												{@const da = (demo.anwesenheit[s.id] ?? []).includes(kind.id)}
												<i class="punkt" class:da aria-hidden="true"></i>
											{/each}
											<span class="unsichtbar"
												>war bei {stunden.filter((s) =>
													(demo.anwesenheit[s.id] ?? []).includes(kind.id)
												).length} von {stunden.length} Gruppenstunden</span
											>
										</span>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="ruhig">In dieser Gruppe ist noch kein Kind.</p>
				{/if}
			</section>
		</div>

		<aside class="seite" aria-label="Zur Gruppe">
			{#if wichtig > 0}
				<section class="karte-seite wichtig" aria-labelledby="wichtig-titel">
					<h2 id="wichtig-titel">Gerade wichtig</h2>
					<ul class="wichtig-liste">
						{#if ohneAnwesenheit}
							<li>
								<button type="button" class="wichtig-zeile" onclick={() => onteil('anwesenheit')}>
									<span class="symbol warn" aria-hidden="true"
										><Icon name="clipboard-list" groesse={18} /></span
									>
									<span
										><b>Anwesenheit fehlt</b><br /><span class="leise"
											>{ohneAnwesenheit.titel}, {tagKurz.format(
												alsDatum(ohneAnwesenheit.start)
											)}</span
										></span
									>
									<Icon name="chevron-right" groesse="1em" />
								</button>
							</li>
						{/if}
						{#if offenAufnehmen > 0}
							<li>
								<button type="button" class="wichtig-zeile" onclick={() => onteil('aufnehmen')}>
									<span class="symbol" aria-hidden="true"><Icon name="users" groesse={18} /></span>
									<span
										><b>{mehrzahl(offenAufnehmen, 'Anfrage', 'Anfragen')}</b><br /><span
											class="leise">{offenAufnehmen === 1 ? 'wartet' : 'warten'} auf euch</span
										></span
									>
									<Icon name="chevron-right" groesse="1em" />
								</button>
							</li>
						{/if}
						{#each geburtstage as g (g.kindId)}
							<li class="wichtig-zeile still">
								<span class="symbol fest" aria-hidden="true"
									><Icon name="sparkles" groesse={18} /></span
								>
								<span
									><b>{namen.get(g.kindId)}</b> wird {g.alter}<br /><span class="leise"
										>{g.tag === heute ? 'heute' : tagKurz.format(alsDatum(g.tag))}</span
									></span
								>
							</li>
						{/each}
					</ul>
				</section>
			{/if}

			<section class="karte-seite abzeichen-bereich" aria-labelledby="abzeichen-titel">
				<h2 id="abzeichen-titel">Abzeichen in diesem Arbeitsjahr</h2>
				{#if abzeichen.length}
					<ul class="abzeichen">
						{#each abzeichen as { art, n } (art.id)}
							<li>
								<img
									src={asset(abzeichenBild(art.motiv ?? art.id))}
									alt=""
									width="44"
									height="44"
								/>
								<span
									><b>{art.titel}</b><br /><span class="leise">{mehrzahl(n, 'Kind', 'Kinder')}</span
									></span
								>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="ruhig">Seit September noch keine.</p>
				{/if}
				{#if !glRechtFehlt('abzeichen')}
					<Knopf onclick={() => onteil('abzeichen')}>Abzeichen vergeben</Knopf>
				{/if}
			</section>
		</aside>
	</div>
</div>

{#if detailAktuell}
	{#key detailAktuell.id}
		<TerminDetail bind:offen={detailOffen} termin={detailAktuell} {heute} />
	{/key}
{/if}

<style>
	.raum {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		min-width: 0;
	}
	.spalten {
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	@media (min-width: 960px) {
		.spalten {
			grid-template-columns: minmax(0, 1fr) 320px;
		}
	}
	/* Handy: eine Spalte, „Gerade wichtig“ gleich nach der nächsten Stunde. */
	@media (max-width: 959px) {
		.spalten,
		.spalten > .haupt,
		.spalten > .seite {
			display: contents;
		}
		.naechste {
			order: 1;
		}
		.wichtig {
			order: 2;
		}
		.kinder-bereich {
			order: 3;
		}
		.abzeichen-bereich {
			order: 4;
		}
	}
	.haupt,
	.seite {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h3);
	}

	/* Nächste Gruppenstunde: schlank, eine Zeile Info. */
	.naechste {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-left: 4px solid var(--farbe-ocker);
	}
	.naechste-text {
		flex: 1;
		min-width: 0;
	}
	.ueberzeile {
		font-family: inherit;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.naechste-titel {
		all: unset;
		display: block;
		font-family: var(--schrift-anzeige);
		font-size: var(--text-h3);
		line-height: 1.25;
		cursor: pointer;
		overflow-wrap: anywhere;
	}
	.naechste-titel:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.naechste-titel:focus-visible {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
		border-radius: 4px;
	}
	.naechste-info {
		margin: 2px 0 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.abgesagt {
		margin-right: var(--abstand-1);
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung);
		font-weight: 700;
	}
	.knopf-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 700;
	}

	/* Unsere Kinder */
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin-bottom: var(--abstand-2);
	}
	.anzahl {
		min-width: 24px;
		padding: 0 6px;
		border-radius: var(--radius-pille);
		background: var(--farbe-petrol-100);
		color: var(--akzent-dunkel);
		font-size: var(--text-klein);
		font-weight: 700;
		text-align: center;
	}
	.kinder {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.kind {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 64px;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		color: var(--text);
		text-decoration: none;
	}
	.kind:hover {
		border-color: var(--akzent);
	}
	.kind:focus-visible {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.kind-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.name {
		font-weight: 700;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.zusatz {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.zusatz.fest {
		color: var(--farbe-ocker-dunkel);
		font-weight: 700;
	}
	.allergie {
		flex-shrink: 0;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.punkte {
		display: flex;
		gap: 4px;
		flex-shrink: 0;
	}
	.punkt {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		border: 1.5px solid var(--farbe-petrol-500);
	}
	.punkt.da {
		background: var(--farbe-petrol-500);
	}

	/* Seitenleiste */
	.karte-seite {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
	}
	.wichtig {
		border-top: 4px solid var(--farbe-ocker);
	}
	.wichtig-liste,
	.abzeichen {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.wichtig-zeile {
		display: grid;
		grid-template-columns: 34px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
		width: 100%;
		min-height: 48px;
		padding: var(--abstand-1);
		border: none;
		border-radius: var(--radius-mittel);
		background: none;
		font: inherit;
		color: var(--text);
		text-align: left;
		line-height: 1.3;
		cursor: pointer;
	}
	button.wichtig-zeile:hover {
		background: var(--farbe-petrol-50);
	}
	.wichtig-zeile.still {
		cursor: default;
	}
	.symbol {
		width: 34px;
		height: 34px;
		border-radius: 10px;
		display: grid;
		place-items: center;
		background: var(--farbe-petrol-50);
		color: var(--akzent-dunkel);
	}
	.symbol.warn {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.symbol.fest {
		background: var(--farbe-ocker-hell);
		color: var(--farbe-ocker-dunkel);
	}
	.leise {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.abzeichen li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		line-height: 1.3;
	}
	.abzeichen img {
		flex-shrink: 0;
	}
	.ruhig {
		margin: 0;
		color: var(--text-leise);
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
