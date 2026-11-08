<script lang="ts">
	import { resolve } from '$app/paths';
	import Angemeldet from '#lib/components/Angemeldet.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import RollenSchalter from '#lib/components/RollenSchalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { menueNavigation, uebersichtPfade, type MenueKategorie } from '#lib/navigation.ts';
	import { leitungsWerkzeuge } from '#lib/verwaltung/rechte.ts';

	// Nach Hauptrolle und Konto, nie nach der wirkenden Rolle (GL zugleich Elternteil, #79).
	// Leitungsrechte nur mit echter Leitungsperson: Bei Eltern- und Jugendkonten
	// steht `demo.ichId` weiter auf der Standardperson.
	const rolle = $derived(navRolle());
	const sicht = $derived(kontoSicht());
	const kategorien = $derived(
		menueNavigation(
			rolle,
			rolle === 'leitung' && !!sicht.elternKonto,
			rolle === 'leitung' && sicht.leitung ? leitungsWerkzeuge(ich()) : []
		)
	);

	/*
	 * Rework P3: Die Kategorietitel führen zur Übersicht der Kategorie, außer
	 * „Konto & Hilfe“ (keine Übersicht) und Kategorien mit nur einem Eintrag
	 * (eine Übersicht mit einer einzigen Karte gibt es nicht).
	 */
	const uebersicht = (k: MenueKategorie) =>
		k.id !== 'konto' && k.eintraege.length > 1 ? uebersichtPfade[k.id] : undefined;
</script>

<svelte:head><title>Menü · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Menü" />

{#each kategorien as k (k.id)}
	{@const ziel = uebersicht(k)}
	<section class="kategorie" aria-labelledby="menue-{k.id}">
		<h2 id="menue-{k.id}">
			{#if ziel}
				<a class="titel" href={resolve(ziel)}>{k.titel}<Icon name="chevron-right" groesse={16} /></a
				>
			{:else}
				{k.titel}
			{/if}
		</h2>
		<div class="karte">
			{#if k.id === 'konto'}
				<div class="wer"><Angemeldet hell /></div>
			{/if}
			<ul>
				{#each k.eintraege as e (e.id)}
					<li>
						<a href={resolve(e.pfad as '/')} class="zeile" class:hilfe={e.id === 'hilfe'}>
							<span class="icon"><Icon name={e.icon} groesse={20} /></span>
							<span class="text"><strong>{e.label}</strong><span>{e.hinweis}</span></span>
							<Icon name="chevron-right" groesse={18} />
						</a>
					</li>
				{/each}
			</ul>
			{#if k.id === 'konto'}
				<div class="rolle"><RollenSchalter /></div>
			{/if}
		</div>
	</section>
{/each}

<footer class="fuss">Impressum und Datenschutz folgen vor dem Echtbetrieb.</footer>

<style>
	.kategorie + .kategorie {
		margin-top: var(--abstand-5);
	}
	h2 {
		margin: 0 0 var(--abstand-2) var(--abstand-2);
		font-size: var(--text-klein);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	/* Titel als Link zur Übersicht: gleiche Optik, aber volle Klickfläche (44 px). */
	h2 .titel {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		color: inherit;
		text-decoration: none;
		border-radius: var(--radius-knopf);
	}
	h2 .titel:hover,
	h2 .titel:focus-visible {
		color: var(--akzent);
	}
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		overflow: hidden;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li .zeile,
	.wer + ul li:first-child .zeile {
		border-top: 1px solid var(--farbe-linie);
	}
	.zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: var(--abstand-2) var(--abstand-3);
		color: var(--text);
		text-decoration: none;
	}
	.zeile:hover,
	.zeile:focus-visible {
		background: var(--akzent-hell);
	}
	.zeile:active {
		background: var(--farbe-petrol-100);
	}
	.zeile > :global(svg:last-child) {
		margin-left: auto;
		flex-shrink: 0;
		color: var(--text-leise);
	}
	.icon {
		width: 36px;
		height: 36px;
		flex-shrink: 0;
		border-radius: var(--radius-klein);
		background: var(--akzent-hell);
		color: var(--navigation);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.hilfe .icon {
		background: var(--warnung-flaeche);
		color: var(--farbe-wappen-rot);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	/* Hinweis immer einzeilig (Spez. §1.1, Review P2 M5). */
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.wer {
		padding: var(--abstand-3);
	}
	.rolle {
		padding: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.fuss {
		padding-top: var(--abstand-5);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	@media (min-width: 960px) {
		.kategorie {
			max-width: 640px;
		}
	}
</style>
