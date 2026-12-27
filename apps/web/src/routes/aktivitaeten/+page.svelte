<script lang="ts">
	import { zeitraumText } from '#lib/aktionDatum.ts';
	import { meineWerkzeuge } from '#lib/demo/menue.svelte.ts';
	import { minisBekannt } from '#lib/echt/minis.svelte.ts';
	import { routeOffen } from '#lib/echt/offen.svelte.ts';
	import { asset, resolve } from '$app/paths';
	import { aktionsBild, bildSrc, szeneBild } from '#lib/bilder.ts';
	import Icon from '#lib/components/Icon.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { naechsteAktion } from '#lib/demo/aktionen.ts';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { eigeneKinder, meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import { naechsteDienstwoche, wochenZeitraum } from '#lib/demo/minis.ts';
	import { alleGottesdienste, jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Rework P2 (Brief §9.1, Erweiterung §17): eine Übersicht mit zwei klar
	 * getrennten Zugängen. Die Inhalte bleiben auf /aktionen und /minis.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const aktion = $derived(naechsteAktion(alleAktionen(), heute));
	// P9a (E-P9a-1): die nächste Dienstwoche der eigenen Minis statt eines Einzeldienstes.
	const minis = $derived(meineMiniIds());
	const woche = $derived(
		naechsteDienstwoche(demo.dienstwochen, minis, alleGottesdienste(), jetztLokal())
	);
	const wocheNamen = $derived(
		woche
			? eigeneKinder()
					.filter((k) => woche.minis.includes(k.id))
					.map((k) => k.vorname)
					.join(', ')
			: ''
	);
	const werkzeuge = $derived(meineWerkzeuge());
</script>

<svelte:head><title>Aktivitäten · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Aktivitäten" untertitel="Ausflüge, Lager und Minis auf einen Blick." />

<div class="karten">
	<section class="karte" data-ton="gruen">
		<a class="haupt" href={resolve('/aktionen')}>
			<!-- Paket 5 (Designplan 29.11.): große Bildkachel, das Bild der nächsten Aktion. -->
			<img
				class="bild"
				src={bildSrc(aktionsBild(aktion?.motiv), 'gross')}
				alt=""
				width="600"
				height="400"
			/>
			<span class="zeile">
				<span class="icon"><Icon name="aktionen" groesse={24} /></span>
				<span class="text">
					<strong>{wortschatz.aktionen.name}</strong>
					<span>Ausflüge, Lager, Feste</span>
					<span class="vorschau">
						{#if aktion}Als Nächstes: {aktion.titel} · {zeitraumText(aktion)}{:else}Gerade ist keine
							Anmeldung offen.{/if}
					</span>
				</span>
				<Icon name="chevron-right" groesse={18} />
			</span>
		</a>
		{#if werkzeuge.includes('aktionen') && routeOffen('/leitung/aktionen')}
			<a class="leitung" href={resolve('/leitung/aktionen')}>
				<Icon name="leitung" groesse={16} /><span>Anmeldungen & Küche</span>
			</a>
		{/if}
	</section>

	{#if routeOffen('/minis')}
		<section class="karte" data-ton="ocker">
			<a class="haupt" href={resolve('/minis')}>
				<img class="bild" src={asset(szeneBild('kirchweg'))} alt="" width="1312" height="300" />
				<span class="zeile">
					<span class="icon"><Icon name="minis" groesse={24} /></span>
					<span class="text">
						<strong>Minis</strong>
						<span>Dienstwochen und wo Minis gebraucht werden</span>
						<span class="vorschau">
							{#if woche}
								Nächste Dienstwoche{minis.length > 1 ? ` von ${wocheNamen}` : ''}: {wochenZeitraum(
									woche.beginn
								)}
							{:else if !minisBekannt()}Gerade nicht erreichbar{:else}Keine Dienstwoche eingeteilt{/if}
						</span>
					</span>
					<Icon name="chevron-right" groesse={18} />
				</span>
			</a>
			{#if werkzeuge.includes('minis') && routeOffen('/leitung/minis')}
				<a class="leitung" href={resolve('/leitung/minis')}>
					<Icon name="minisplan" groesse={16} /><span>Plan führen</span>
				</a>
			{/if}
		</section>
	{/if}
</div>

<style>
	.karten {
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 760px) {
		.karten {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			max-width: 1180px;
			align-items: start;
		}
	}
	/* Gleiche Optik wie `UebersichtKarten` (Durchsicht 15.11.): Farbton je Zugang, Titel in Serif. */
	.karte {
		--ton-flaeche: var(--akzent-hell);
		--ton-text: var(--text-stark);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		overflow: hidden;
	}
	.karte[data-ton='ocker'] {
		--ton-flaeche: var(--zweit-flaeche);
		--ton-text: var(--zweit-text);
	}
	.karte[data-ton='gruen'] {
		--ton-flaeche: var(--erfolg-flaeche);
		--ton-text: var(--erfolg);
	}
	.haupt {
		display: flex;
		flex-direction: column;
		color: var(--text);
		text-decoration: none;
	}
	/* Bildkachel (Paket 5): breites Bild oben, unten im Bild verankert. */
	/* Dunkel (Sichtung 8.12.): taghelle Szenen gedämpft, auf Papier wie hell. */
	:global(:root[data-modus='dunkel']) img.bild {
		filter: brightness(0.78) saturate(1.12);
	}
	:global(:root[data-modus='dunkel'] .hell-bleiben) img.bild {
		filter: none;
	}
	.bild {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 21 / 8;
		object-fit: cover;
		object-position: center 70%;
		background: var(--ton-flaeche);
	}
	.zeile {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-4);
		padding: var(--abstand-4);
	}
	.zeile > :global(svg:last-child) {
		margin-left: auto;
		align-self: center;
		flex-shrink: 0;
		color: var(--text-leise);
	}
	.haupt:hover,
	.haupt:focus-visible,
	.leitung:hover,
	.leitung:focus-visible {
		background: color-mix(in srgb, var(--ton-flaeche) 45%, var(--flaeche));
	}
	/* Das Symbol sitzt halb auf dem Bild, auch wenn es dunkel gedämpft ist (`filter` hebt es an). */
	.icon {
		position: relative;
		margin-top: calc(-1 * var(--abstand-4) - 28px);
		border: 3px solid var(--flaeche);
		width: 56px;
		height: 56px;
		flex-shrink: 0;
		border-radius: var(--radius-blatt-a);
		background: var(--ton-flaeche);
		color: var(--ton-text);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.text strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 20px;
		line-height: 1.2;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.text .vorschau {
		margin-top: var(--abstand-1);
		color: var(--text);
		font-weight: 700;
	}
	.leitung {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
		color: var(--akzent);
		font-weight: 700;
		font-size: var(--text-klein);
		text-decoration: none;
	}
</style>
