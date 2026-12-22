<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { mehrzahl } from '#lib/format.ts';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import GruppeBearbeiten from '#lib/components/gruppe/GruppeBearbeiten.svelte';
	import GruppeAnlegen from '#lib/components/verwaltung/GruppeAnlegen.svelte';
	import GruppeAufloesen from '#lib/components/verwaltung/GruppeAufloesen.svelte';
	import GruppeMassenLoeschen from '#lib/components/verwaltung/GruppeMassenLoeschen.svelte';
	import {
		gruppeOhneLeitung,
		ich,
		leitungNamen,
		nichtZugeordneteKinder,
		offeneAufloesungen
	} from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { leereGruppeLoeschen } from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { alterText, type Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { istAdmin } from '#lib/verwaltung/rechte.ts';

	/*
	 * Teil „Gruppen“ der Verwaltung (Paket 5a, Spez. §2, §2.3, §5): alle
	 * Gruppen mit Alter, Kindern und Leitung. Je Gruppe ein ⋯-Menü mit
	 * Bearbeiten, Löschen (nur leer), Auflösen (mit Kindern) und, nur für den
	 * Admin, „Samt Kindern löschen“. Hauptaktion: „Gruppe anlegen“.
	 */
	const admin = $derived(istAdmin(ich()));
	const ohneGruppe = $derived(nichtZugeordneteKinder().length);

	// Wie die Aktionen: zählt jedes Kind mit dieser Gruppe, auch gesperrte.
	const anzahlKinder = (id: string) => demo.kinder.filter((k) => k.gruppen.includes(id)).length;
	const beantragt = (id: string) => offeneAufloesungen().some((a) => a.gruppeId === id);

	let gewaehlt = $state<Verwaltungsgruppe>();
	let bearbeitenOffen = $state(false);
	let loeschenOffen = $state(false);
	let aufloesenOffen = $state(false);
	let massenOffen = $state(false);

	function eintraege(g: Verwaltungsgruppe) {
		const leer = anzahlKinder(g.id) === 0;
		const waehle = (offen: () => void) => () => {
			gewaehlt = g;
			offen();
		};
		return [
			{ text: 'Bearbeiten…', aktion: waehle(() => (bearbeitenOffen = true)) },
			...(leer
				? [{ text: 'Löschen…', aktion: waehle(() => (loeschenOffen = true)), gefahr: true }]
				: []),
			// Nicht-Admins stellen eine Anfrage, und es gibt höchstens eine offene je Gruppe.
			...(!leer && (admin || !beantragt(g.id))
				? [{ text: 'Auflösen…', aktion: waehle(() => (aufloesenOffen = true)) }]
				: []),
			...(admin && !leer
				? [
						{
							text: 'Samt Kindern löschen…',
							aktion: waehle(() => (massenOffen = true)),
							gefahr: true
						}
					]
				: [])
		];
	}

	function loeschen() {
		if (!gewaehlt) return;
		const name = gewaehlt.name;
		const heute = demoStichtag(tagSchluessel(new Date()));
		if (leereGruppeLoeschen(gewaehlt.id, heute)) melden(`Gruppe ${name} gelöscht.`);
		else melden('Das war nicht möglich.');
	}
</script>

<div class="leiste"><GruppeAnlegen /></div>

<ul class="gruppen">
	{#each demo.gruppen as g (g.id)}
		<li class="gruppe">
			<span class="symbol" aria-hidden="true">{g.symbol ?? '·'}</span>
			<div class="text">
				<!-- Wunschliste 30.11.: Die ganze Zeile führt zur Gruppe, das ⋯-Menü bleibt eigen. -->
				<strong
					><a class="ziel" href="{resolve('/leitung/gruppe')}?gruppe={encodeURIComponent(g.id)}"
						>{g.name}</a
					></strong
				>
				<span class="info">{alterText(g)} · {mehrzahl(anzahlKinder(g.id), 'Kind', 'Kinder')}</span>
				<div class="marken">
					{#if gruppeOhneLeitung(g)}
						<span class="marke warnung">ohne Leitung</span>
					{:else}
						<span class="info">Leitung {leitungNamen(g).join(', ')}</span>
					{/if}
					{#if beantragt(g.id)}<span class="marke">Auflösung beantragt</span>{/if}
				</div>
			</div>
			<span class="menue"><MehrMenue bezeichnung="Gruppe {g.name}" eintraege={eintraege(g)} /></span
			>
			<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse={18} /></span>
		</li>
	{/each}
</ul>

{#if ohneGruppe > 0}
	<p class="ohne">
		<a href={resolve('/leitung/gruppe#nicht-zugeordnet' as '/leitung/gruppe')}
			>Nicht zugeordnet ({ohneGruppe}) <Icon name="chevron-right" groesse="1em" /></a
		>
	</p>
{/if}

{#if gewaehlt}
	{#key gewaehlt.id}
		<GruppeBearbeiten gruppe={gewaehlt} knopf={false} bind:offen={bearbeitenOffen} />
		<Bestaetigung
			bind:offen={loeschenOffen}
			rueckmeldung="loeschen"
			titel="Gruppe {gewaehlt.name} löschen?"
			bestaetigenText="Löschen"
			gefaehrlich
			onbestaetigen={loeschen}
		>
			Die Gruppe {gewaehlt.name} wird gelöscht. Der Admin kann sie 30 Tage lang wiederherstellen.
		</Bestaetigung>
		<GruppeAufloesen gruppe={gewaehlt} bind:offen={aufloesenOffen} />
		{#if admin}<GruppeMassenLoeschen gruppe={gewaehlt} bind:offen={massenOffen} />{/if}
	{/key}
{/if}

<style>
	.leiste {
		margin-bottom: var(--abstand-3);
	}
	.gruppen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
		max-width: 760px;
	}
	.gruppe {
		position: relative;
		border: 1px solid transparent;
		transition: border-color 0.15s ease;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 64px;
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-3);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.gruppe:hover {
		border-color: var(--akzent);
	}
	.ziel {
		color: inherit;
		text-decoration: none;
	}
	.ziel::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
	}
	.ziel:focus-visible {
		outline: none;
	}
	.gruppe:has(.ziel:focus-visible) {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.menue {
		position: relative;
		z-index: 1;
	}
	.pfeil {
		flex: none;
		display: grid;
		place-items: center;
		color: var(--text-leise);
	}
	.symbol {
		width: 40px;
		height: 40px;
		flex-shrink: 0;
		border-radius: var(--radius-klein);
		background: var(--akzent-hell);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: var(--text-h2);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: grid;
		gap: var(--abstand-1);
	}
	.info {
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-2);
		align-items: center;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	.marke.warnung {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.ohne {
		margin: var(--abstand-4) 0 0;
	}
	.ohne a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--akzent);
		font-weight: 700;
		text-underline-offset: 3px;

		/* Eigene Fläche: Darunter liegt die Landschaft (H-FAD-14). */
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
	}
</style>
