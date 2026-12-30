<script lang="ts" module>
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import { kartenbilder } from '#lib/darstellung/kartenbilder.svelte.ts';

	/** Wie Spielkarten gerade aussehen: Karteikarte, mit Bild oder mit farbigem Band. */
	export const spielKartenAufbau = () =>
		design('spiele') === 'kartei' ? 'kartei' : kartenbilder() ? 'mit-bild' : 'schlicht';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { klassikerKurz, klassikerOrte } from '#lib/demo/orte.ts';
	import type { Spiel } from '#lib/demo/spiele.ts';
	import MerkKnopf from './MerkKnopf.svelte';
	import SpielBild from './SpielBild.svelte';
	import SpielEckdaten from './SpielEckdaten.svelte';

	/*
	 * Karte eines Spiels in der Sammlung und in der Vorschau des Formulars.
	 * Design „Karteikarten“ (Entwurfsrunde 30.11., wählbar seit 6.12.): linierte
	 * Karteikarte mit Reiter nach Ort, ohne Stimmungsbild. Standard ist ein
	 * farbiges Band; mit Bild, wenn es in den Einstellungen an ist (24.12.).
	 */
	let {
		spiel,
		id,
		gezogen = false,
		menue
	}: {
		spiel: Spiel;
		id?: string;
		/** „Überrasch mich“ hat dieses Spiel gezogen: Es leuchtet kurz auf. */
		gezogen?: boolean;
		/** ⋯ der Leitung. */
		menue?: Snippet;
	} = $props();
	const aufbau = $derived(spielKartenAufbau());
	const ORT_ICON = { drinnen: 'start', draussen: 'tree-pine', beides: 'entdecken' } as const;
	const REITER = { drinnen: 'Drinnen', draussen: 'Draußen', beides: 'Überall' } as const;
</script>

<li class={['karte', aufbau, { gezogen }]} {id}>
	<!-- Entwurfsrunde 30.11. (A): Stimmungsbild aus den Daten, Lesezeichen in der Ecke. -->
	{#if aufbau === 'kartei'}
		<span class={['reiter', spiel.abends ? 'abend' : spiel.ort]}
			>{spiel.abends
				? 'Abends'
				: REITER[spiel.ort]}{#if klassikerOrte(spiel.klassiker).length}&nbsp;· Klassiker{/if}</span
		>
	{/if}
	{#if aufbau === 'mit-bild'}
		<div class="bild">
			<SpielBild {spiel} />
			{#if klassikerOrte(spiel.klassiker).length}<span class="klassiker"
					>{klassikerKurz(klassikerOrte(spiel.klassiker))}</span
				>{/if}
		</div>
	{:else if aufbau === 'schlicht'}
		<span class={['band', spiel.abends ? 'abend' : spiel.ort]}>
			<Icon name={spiel.abends ? 'moon' : ORT_ICON[spiel.ort]} groesse={18} />
			{[spiel.abends ? 'Abends' : REITER[spiel.ort], klassikerKurz(klassikerOrte(spiel.klassiker))]
				.filter(Boolean)
				.join(' · ')}
		</span>
	{/if}
	<div class="merkplatz"><MerkKnopf id={spiel.id} titel={spiel.titel} /></div>
	{#if menue}<div class="menueplatz">{@render menue()}</div>{/if}
	<div class="koerper">
		<!-- Paket 4: Die ganze Karte öffnet die Detailseite (Link im Titel, Fläche per ::after). -->
		<h2><a href={resolve('/spiele/[id]', { id: spiel.id })}>{spiel.titel}</a></h2>
		<p class="kurz">{spiel.kurz}</p>
		<SpielEckdaten {spiel} />
	</div>
</li>

<style>
	/* Das gezogene Spiel leuchtet einmal kurz auf. */
	.karte.gezogen {
		animation: gezogen 1.6s ease-out;
	}
	@keyframes gezogen {
		0%,
		15% {
			box-shadow:
				0 0 0 3px var(--farbe-gelb),
				0 0 0 10px rgb(253 198 56 / 0.25);
		}
		100% {
			box-shadow:
				0 0 0 3px transparent,
				0 0 0 14px transparent;
		}
	}
	/* Die ganze Karte ist die Klickfläche des Titel-Links; nichts bewegt sich. */
	.karte {
		position: relative;
		transition: box-shadow 0.15s ease;
	}
	.karte:hover,
	.karte:has(h2 a:focus-visible) {
		box-shadow: 0 0 0 2px var(--akzent);
	}
	h2 a {
		color: inherit;
		text-decoration: none;
	}
	h2 a::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--radius-gross);
	}
	h2 a:focus-visible {
		outline: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.karte.gezogen {
			animation: none;
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		display: flex;
		flex-direction: column;
	}
	/* Runde Ecken oben statt `overflow` an der Karte: sonst bleibt das ⋯-Menü darin gefangen. */
	.karte > .bild,
	.karte > .band {
		overflow: hidden;
		border-radius: var(--radius-gross) var(--radius-gross) 0 0;
	}
	.bild {
		position: relative;
		aspect-ratio: 16 / 7;
	}
	.merkplatz {
		position: absolute;
		top: 4px;
		right: 4px;
	}
	/* ⋯ der Leitung: links neben dem Lesezeichen, auf einem hellen Kreis über dem Bild. */
	.menueplatz {
		position: absolute;
		z-index: 2;
		top: 4px;
		right: 52px;
	}
	/* Offen: über den ⋯-Knöpfen der Karten darunter. */
	.menueplatz:has(:global([aria-expanded='true'])) {
		z-index: 5;
	}
	.menueplatz :global(.ausloeser) {
		/* Im Dunkeln dunkles Glas statt weißem Kreis (12.12.). */
		background: color-mix(in srgb, var(--flaeche) 92%, transparent);
		color: var(--text);
		border-radius: 50%;
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.15);
	}
	.koerper {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
	}
	@media (max-width: 559px) {
		.karte {
			flex-direction: row;
		}
		.bild {
			flex: none;
			width: 104px;
			aspect-ratio: auto;
			--kinder: 0.62;
		}
		.bild .klassiker {
			display: none;
		}
		.merkplatz {
			top: auto;
			bottom: 2px;
		}
		.menueplatz {
			top: 2px;
			right: 2px;
		}
		.menueplatz :global(.ausloeser) {
			background: none;
			box-shadow: none;
		}
		.koerper {
			padding: var(--abstand-3) 48px var(--abstand-3) var(--abstand-3);
		}
		h2 {
			font-size: var(--text-h3);
		}
	}
	.klassiker {
		position: absolute;
		top: 12px;
		left: 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 3px var(--abstand-3);
		border-radius: 0 var(--radius-pille) var(--radius-pille) 0;
		background: var(--hinweis);
		color: var(--auf-hinweis);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.kurz {
		margin: 0;
		color: var(--text-leise);
	}
	/* Ohne Bild (Standard seit 24.12.): Band nach Ort wie bei Ritualen und
	   Stunden, Lesezeichen und ⋯ daneben in der Titelzeile. */
	.band {
		--ton: var(--akzent);
		--ton-flaeche: var(--akzent-hell);
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-4);
		background: var(--ton-flaeche);
		color: color-mix(in srgb, var(--ton) 78%, var(--text));
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.band.drinnen {
		--ton: var(--zweit-text);
		--ton-flaeche: var(--zweit-flaeche);
	}
	.band.draussen {
		--ton: var(--erfolg);
		--ton-flaeche: color-mix(in srgb, var(--erfolg) 14%, var(--flaeche));
	}
	.karte.schlicht {
		flex-direction: column;
	}
	.schlicht .merkplatz {
		top: 38px;
		bottom: auto;
	}
	.schlicht .menueplatz {
		top: 38px;
		right: 48px;
	}
	.schlicht .menueplatz :global(.ausloeser) {
		background: none;
		box-shadow: none;
	}
	.schlicht .koerper {
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
	}
	/* Karteikarten: liniert, roter Randstrich, Reiter nach Ort. */
	.reiter {
		display: none;
	}
	.karte.kartei {
		overflow: visible;
		border-radius: 4px 4px 10px 10px;
		background-color: #fffdf7;
		background-image:
			linear-gradient(transparent 52px, #e7a3a0 52px 53px, transparent 53px),
			repeating-linear-gradient(transparent 0 23px, #dfe8ee 23px 24px);
		background-position:
			0 0,
			0 53px;
		box-shadow:
			0 2px 0 #e9dfc8,
			0 6px 14px rgb(110 82 38 / 0.1);
	}
	.karte.kartei:hover,
	.karte.kartei:has(h2 a:focus-visible) {
		box-shadow:
			0 0 0 2px var(--akzent),
			0 6px 14px rgb(110 82 38 / 0.1);
	}
	.kartei .reiter {
		position: absolute;
		top: -16px;
		left: 14px;
		display: flex;
		align-items: center;
		height: 17px;
		padding: 0 12px;
		border-radius: 6px 6px 0 0;
		color: #fff;
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.reiter.drinnen {
		background: #8a6a2f;
	}
	.reiter.draussen {
		background: #3b7a3f;
	}
	.reiter.beides {
		background: var(--farbe-petrol-700);
	}
	.reiter.abend {
		background: #2c3d63;
	}
	.kartei .koerper {
		padding: var(--abstand-3) 56px var(--abstand-4) var(--abstand-4);
	}
	.kartei h2 {
		padding-right: 40px;
	}
	.kartei .kurz {
		padding-top: 4px;
	}
	.kartei .menueplatz {
		right: 48px;
	}
	.kartei .menueplatz :global(.ausloeser) {
		background: none;
		box-shadow: none;
	}
	@media (max-width: 559px) {
		.karte.kartei {
			flex-direction: column;
		}
		.kartei .merkplatz {
			top: 4px;
			bottom: auto;
		}
	}
	.schlicht h2 {
		padding-right: 76px;
	}
</style>
