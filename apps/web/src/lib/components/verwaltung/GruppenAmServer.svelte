<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import GruppeDialog from '#lib/components/gruppe/GruppeDialog.svelte';
	import GruppeLoeschen from './GruppeLoeschen.svelte';
	import { OHNE, WEG } from '#lib/components/gruppe/KinderAmServer.svelte';
	import { mehrzahl } from '#lib/format.ts';
	import type { Uebersicht } from '#lib/testraum/einladungen.ts';
	import type { Bestand, Gruppe } from '#lib/testraum/kinder.ts';

	/* Teil „Gruppen“ der Verwaltung für echte Konten, Aufbau wie in der Testversion. */
	let {
		bestand,
		konten,
		admin,
		tage,
		laden
	}: {
		bestand: Bestand;
		konten: Uebersicht['konten'];
		admin: boolean;
		/** Frist im Papierkorb. Fehlt sie, lässt sich gerade nichts löschen. */
		tage?: number;
		laden: () => Promise<void>;
	} = $props();

	let dialog = $state<GruppeDialog>();
	let weg = $state<GruppeLoeschen>();
	export const neuOeffnen = () => dialog?.oeffnen();

	const gruppen = $derived(bestand.gruppen.filter((g) => g.leitung));
	const aktive = $derived(bestand.kinder.filter((k) => k.leitung && k.status === 'aktiv'));
	const kinderIn = (id: string) => aktive.filter((k) => k.gruppen.includes(id)).length;
	const leitung = (id: string) =>
		konten
			.filter((k) => k.rollen.some((r) => r.art === 'gl' && r.gruppe === id))
			.map((k) => k.name);
	const alter = (g: Gruppe) =>
		g.alterVon != null && g.alterBis != null ? `${g.alterVon} bis ${g.alterBis} Jahre · ` : '';
	const weitere = $derived(
		[
			{ id: OHNE, text: 'Ohne Gruppe', anzahl: aktive.filter((k) => !k.gruppen.length).length },
			{
				id: WEG,
				text: 'Nicht mehr dabei',
				anzahl: bestand.kinder.filter((k) => k.leitung && k.status === 'gesperrt').length
			}
		].filter((w) => w.anzahl)
	);
</script>

{#if gruppen.length}
	<ul class="gruppen">
		{#each gruppen as g (g.id)}
			{@const namen = leitung(g.id)}
			<li class="gruppe">
				<span class="symbol" aria-hidden="true">{g.symbol || [...g.name][0]}</span>
				<div class="text">
					<strong
						><a class="ziel" href="{resolve('/leitung/gruppe')}?gruppe={encodeURIComponent(g.id)}"
							>{g.name}</a
						></strong
					>
					<span class="info">{alter(g)}{mehrzahl(kinderIn(g.id), 'Kind', 'Kinder')}</span>
					<div class="marken">
						{#if namen.length}
							<span class="info">Leitung {namen.join(', ')}</span>
						{:else}
							<span class="marke warnung">ohne Leitung</span>
						{/if}
						{#if g.minis}<span class="marke">Minis mit Dienstplan</span>{/if}
					</div>
				</div>
				<span class="menue"
					><MehrMenue
						bezeichnung="Gruppe {g.name}"
						eintraege={[
							{ text: 'Bearbeiten…', aktion: () => dialog?.oeffnen(g) },
							...(tage !== undefined && (admin || !kinderIn(g.id))
								? [
										{
											text: kinderIn(g.id) ? 'Auflösen…' : 'Löschen…',
											aktion: () => weg?.oeffnen(g),
											gefahr: true
										}
									]
								: [])
						]}
					/></span
				>
				<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse={18} /></span>
			</li>
		{/each}
	</ul>
{:else}
	<Leer
		titel="Noch keine Gruppe"
		text="Leg die erste Gruppe an. Danach kannst du Kinder eintragen und Familien einladen."
	/>
{/if}

{#if weitere.length}
	<p class="ohne">
		{#each weitere as w (w.id)}
			<a href="{resolve('/leitung/gruppe')}?gruppe={encodeURIComponent(w.id)}"
				>{w.text} ({w.anzahl}) <Icon name="chevron-right" groesse="1em" /></a
			>
		{/each}
	</p>
{/if}

<GruppeDialog bind:this={dialog} {gruppen} verwaltet {laden} />
<GruppeLoeschen bind:this={weg} {gruppen} {kinderIn} tage={tage ?? 0} {laden} />

<style>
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
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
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
