<script lang="ts">
	import FundArchiv from '#lib/components/archiv/FundArchiv.svelte';
	import { asset } from '$app/paths';
	import { fundBild } from '#lib/bilder.ts';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import type { Fundstueck } from '#lib/demo/fundbuero.ts';
	import {
		demo,
		fundAustragen,
		fundMelden,
		fundMeldungZurueckziehen
	} from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	const leitung = $derived(demo.rolle === 'leitung');

	// Betrifft nur die eigene Familie bzw. die App-Daten: sofort, mit Rückgängig (Spez. §4.1).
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
	const datum = new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'long' });
</script>

<svelte:head><title>Fundbüro · Jungschar-Hub</title></svelte:head>

<SeitenKopf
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
</SeitenKopf>

{#if demo.fundstuecke.length === 0}
	<div class="abstand">
		<Leer titel="Das Fundbüro ist leer" text="Alles ist wieder bei seinen Besitzer*innen." />
	</div>
{/if}

<ul class="raster">
	{#each demo.fundstuecke as f (f.id)}
		<li class="karte">
			<!-- Illustration des Gegenstands, bis es Fotos gibt (Brief §13.3: nie Personen). -->
			<img class="bild" src={asset(fundBild(f.bild))} alt="" width="200" height="200" />
			<div class="text">
				<div class="titelzeile">
					<h2>{f.was}</h2>
					{#if leitung}
						<MehrMenue
							bezeichnung={f.was}
							eintraege={[
								{ text: 'Abgeholt, austragen', aktion: () => austragen(f), gefahr: true }
							]}
						/>
					{/if}
				</div>
				<p>{f.beschreibung}</p>
				<p class="leise">{f.wo} · gefunden am {datum.format(new Date(f.gefunden + 'T12:00'))}</p>
			</div>
			{#if leitung}
				{#if demo.fundGemeldet.includes(f.id)}
					<p class="status">Eine Familie hat sich gemeldet. Bitte die Übergabe vereinbaren.</p>
				{/if}
			{:else if demo.fundGemeldet.includes(f.id)}
				<p class="status">
					Danke! Die Leitung meldet sich wegen der Übergabe.
					<ErfolgKnopf
						art="zurueckziehen"
						ansage="Zurückgenommen"
						variante="leise"
						onaktion={() => fundMeldungZurueckziehen(f.id)}>Zurücknehmen</ErfolgKnopf
					>
				</p>
			{:else}
				<ErfolgKnopf
					art="fundstueck"
					ansage="Gemeldet"
					variante="neben"
					class="unten"
					onaktion={() => melde(f)}>Das gehört uns!</ErfolgKnopf
				>
			{/if}
		</li>
	{/each}
</ul>

<FundArchiv />

<style>
	.abstand {
		margin-top: var(--abstand-4);
	}
	.raster {
		list-style: none;
		margin: var(--abstand-4) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr));
		gap: var(--abstand-3);
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-3);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.bild {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 9;
		object-fit: contain;
		padding: var(--abstand-2);
		border-radius: var(--radius-mittel);
		background: var(--farbe-petrol-50);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: 0 var(--abstand-1);
	}
	h2 {
		margin: 0 0 2px;
		font-size: var(--text-h3);
	}
	p {
		margin: 0;
	}
	.leise {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.karte :global(.unten) {
		margin-top: auto;
	}
	.titelzeile {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	/*
	 * Rework P11: Am Handy eine kompakte Zeile je Fundstück (Bild 72 px links),
	 * statt hoher Kacheln untereinander. Knopf bzw. Status stehen darunter.
	 */
	@media (max-width: 639px) {
		.raster {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--abstand-2);
		}
		.karte {
			display: grid;
			grid-template-columns: 72px minmax(0, 1fr);
			gap: var(--abstand-2) var(--abstand-3);
			align-items: start;
		}
		.bild {
			width: 72px;
			height: 72px;
			aspect-ratio: 1;
			padding: 6px;
		}
		.text {
			padding: 0;
		}
		.karte > :global(.unten),
		.karte > .status {
			grid-column: 1 / -1;
		}
	}
	.status {
		margin-top: auto;
		background: var(--akzent-hell);
		color: var(--navigation);
		border-radius: var(--radius-mittel);
		padding: var(--abstand-2) var(--abstand-3);
		font-size: 14px;
	}
</style>
