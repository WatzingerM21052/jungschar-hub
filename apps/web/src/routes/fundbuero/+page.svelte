<script lang="ts">
	import { asset } from '$app/paths';
	import { fundBild } from '#lib/bilder.ts';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { liegtSeit, type Fundstueck } from '#lib/demo/fundbuero.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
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
	const heute = tagSchluessel(new Date());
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
			<!-- Paket 4: Die Angaben stehen auf einem Papier-Anhänger, der am Fundstück hängt. -->
			<div class="text anhaenger">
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
				<p class="seit">{liegtSeit(f.gefunden, heute)}</p>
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
	/*
	 * Kofferanhänger aus Papier (Paket 4): warmer Karton, gestanztes Loch und
	 * eine Schnur hinauf zum Bild. Ohne clip-path, damit das ⋯-Menü nicht
	 * abgeschnitten wird.
	 */
	.anhaenger {
		position: relative;
		padding: var(--abstand-4) var(--abstand-3) var(--abstand-3);
		border: 1px solid #e6dabd;
		border-radius: 4px 4px var(--radius-mittel) var(--radius-mittel);
		background: #fbf5e6;
	}
	.anhaenger::before {
		content: '';
		position: absolute;
		top: 7px;
		left: 50%;
		width: 9px;
		height: 9px;
		margin-left: -4.5px;
		border-radius: 50%;
		border: 1.5px solid #d8c69c;
		background: var(--flaeche);
	}
	.anhaenger::after {
		content: '';
		position: absolute;
		top: calc(-1 * var(--abstand-3) - 1px);
		left: 50%;
		width: 1.5px;
		height: calc(var(--abstand-3) + 9px);
		margin-left: -0.75px;
		background: #b9a77d;
	}
	.seit {
		align-self: flex-start;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: #f1e5c6;
		color: #6b5526;
		font-size: var(--text-etikett);
		font-weight: 700;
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
		/* Am Handy hängt der Anhänger neben dem Bild: ohne Schnur, Loch links. */
		.anhaenger {
			padding: var(--abstand-2) var(--abstand-3) var(--abstand-2) var(--abstand-5);
		}
		.anhaenger::before {
			top: 50%;
			left: 10px;
			margin: -4.5px 0 0;
		}
		.anhaenger::after {
			display: none;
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
