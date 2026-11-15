<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { aktionen, naechsteAktion } from '#lib/demo/aktionen.ts';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { eigeneKinder, meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import { naechsteDienstwoche, wochenZeitraum } from '#lib/demo/minis.ts';
	import { alleGottesdienste, jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { leitungsWerkzeuge } from '#lib/verwaltung/rechte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Rework P2 (Brief §9.1, Erweiterung §17): eine Übersicht mit zwei klar
	 * getrennten Zugängen. Die Inhalte bleiben auf /aktionen und /minis.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const aktion = $derived(naechsteAktion(aktionen, heute));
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
	// Leitungsrechte nur mit echter Leitungsperson (siehe Menüseite).
	const werkzeuge = $derived(
		navRolle() === 'leitung' && kontoSicht().leitung ? leitungsWerkzeuge(ich()) : []
	);
</script>

<svelte:head><title>Aktivitäten · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Aktivitäten" />

<div class="karten">
	<section class="karte">
		<a class="haupt" href={resolve('/aktionen')}>
			<span class="icon"><Icon name="aktionen" groesse={24} /></span>
			<span class="text">
				<strong>{wortschatz.aktionen.name}</strong>
				<span>Ausflüge, Lager, Feste</span>
				<span class="vorschau">
					{#if aktion}Als Nächstes: {aktion.titel} · {aktion.zeitraum}{:else}Gerade ist keine
						Anmeldung offen.{/if}
				</span>
			</span>
			<Icon name="chevron-right" groesse={18} />
		</a>
		{#if werkzeuge.includes('aktionen')}
			<a class="leitung" href={resolve('/leitung/aktionen')}>
				<Icon name="leitung" groesse={16} /><span>Anmeldungen & Küche</span>
			</a>
		{/if}
	</section>

	<section class="karte">
		<a class="haupt" href={resolve('/minis')}>
			<span class="icon"><Icon name="minis" groesse={24} /></span>
			<span class="text">
				<strong>Minis</strong>
				<span>Dienstwochen und Vertretung</span>
				<span class="vorschau">
					{#if woche}
						Nächste Dienstwoche{minis.length > 1 ? ` von ${wocheNamen}` : ''}: {wochenZeitraum(
							woche.beginn
						)}
					{:else}Keine Dienstwoche eingeteilt{/if}
				</span>
			</span>
			<Icon name="chevron-right" groesse={18} />
		</a>
		{#if werkzeuge.includes('minis')}
			<a class="leitung" href={resolve('/leitung/minis')}>
				<Icon name="minisplan" groesse={16} /><span>Plan führen</span>
			</a>
		{/if}
	</section>
</div>

<style>
	.karten {
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 960px) {
		.karten {
			grid-template-columns: 1fr 1fr;
			max-width: 960px;
		}
	}
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		overflow: hidden;
	}
	.haupt {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		color: var(--text);
		text-decoration: none;
	}
	.haupt > :global(svg:last-child) {
		margin-left: auto;
		align-self: center;
		flex-shrink: 0;
		color: var(--text-leise);
	}
	.haupt:hover,
	.haupt:focus-visible,
	.leitung:hover,
	.leitung:focus-visible {
		background: var(--akzent-hell);
	}
	.icon {
		width: 46px;
		height: 46px;
		flex-shrink: 0;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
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
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.text .vorschau {
		color: var(--text);
		font-weight: 600;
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
