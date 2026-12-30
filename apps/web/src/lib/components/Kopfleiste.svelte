<script lang="ts">
	import { resolve } from '$app/paths';
	import Glocke from './Glocke.svelte';
	import Icon from './Icon.svelte';
	import ProfilMenue from './ProfilMenue.svelte';
	import AppSuche from './suche/AppSuche.svelte';
	import { pwa } from '#lib/pwa/zustand.svelte.ts';
	import OfflineMarke from './OfflineMarke.svelte';
	import { serverStoerung } from '#lib/testraum/abgleich.svelte.ts';
	import ServerMarke from './ServerMarke.svelte';
	import AnsichtStreifen from './elternansicht/AnsichtStreifen.svelte';
	import { inElternansicht } from '#lib/echt/elternansicht.ts';
	import TestdatenHinweis from './TestdatenHinweis.svelte';
	import { geraet } from '#lib/testraum/art.ts';
	import { meinKonto } from '#lib/demo/meinKonto.svelte.ts';
	import { leiste, leisteUmschalten } from '#lib/shell/leiste.svelte.ts';

	/** `pc`: Variante für die Inhaltsspalte ab 960 px, sonst die Handy-Kopfleiste. */
	let { pc = false }: { pc?: boolean } = $props();

	const aus = $derived(leiste.modus === 'aus');
</script>

<!--
	Gemeinsame Kopfleiste (Brief §5.3, Rework P2–P5): kein Kontoname. Rechts
	die Suche (Entscheidung 0030), die Glocke (P5) und das Profilbild, es öffnet das Profilmenü (P4). Hilfe & Kinderschutz steht nur im Profilmenü und im Footer. Die
	Wortmarke führt wie in der Seitenleiste zur Startseite des Kontos (Leitung:
	Leitungsraum).
	Am PC sitzt links der Knopf „Navigation“, der die Seitenleiste aus- und
	einblendet. Die Wortmarke steht dort nur, wenn die Leiste aus ist; der
	Testdaten-Hinweis immer (seit P4 hat die Seitenleiste keinen Kontoblock mehr).
	Jede Variante blendet sich bei der jeweils anderen Breite selbst aus, damit
	sie direkt im Fluss steht und wirklich klebt.
-->
<header
	class="kopfleiste"
	data-kopfleiste
	class:pc
	class:handy={!pc}
	class:mit-ansicht={inElternansicht()}
>
	<div class="links">
		{#if pc}
			<button
				type="button"
				class="icon-knopf"
				aria-label={aus ? 'Navigation einblenden' : 'Navigation ausblenden'}
				title={aus ? 'Navigation einblenden' : 'Navigation ausblenden'}
				aria-expanded={!aus}
				aria-controls={aus ? undefined : 'hauptnavigation'}
				onclick={leisteUmschalten}
			>
				<Icon name="panel-left" groesse={24} />
			</button>
		{/if}
		<div class="marke" class:offline={!pwa.online} class:stoerung={serverStoerung()}>
			{#if !pc || aus}
				<a class="wortmarke" href={resolve(meinKonto().start)}>Jungschar-Hub</a>
			{/if}
			{#if !geraet.echt}<TestdatenHinweis />{/if}
			<OfflineMarke />
			<ServerMarke />
		</div>
	</div>
	<AppSuche fuer={pc ? 'pc' : 'handy'} />
	<div class="rechts">
		<Glocke fuer={pc ? 'pc' : 'handy'} />
		<ProfilMenue fuer={pc ? 'pc' : 'handy'} />
	</div>
	<AnsichtStreifen />
</header>

<style>
	.kopfleiste {
		/* Bündig am oberen Rand, volle Breite (Spez. §1.1). */
		position: sticky;
		top: 0;
		z-index: 9;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: calc(6px + env(safe-area-inset-top, 0px)) 16px 6px;
		background: var(--leiste);
		border-bottom: 1px solid var(--leiste-rand);
	}
	.kopfleiste.pc {
		display: none;
		padding: 6px var(--abstand-4);
	}
	@media (min-width: 960px) {
		.kopfleiste.handy {
			display: none;
		}
		.kopfleiste.pc {
			display: flex;
		}
	}
	/* Elternansicht: Der Streifen ist die zweite Zeile und reicht bis an die Ränder. */
	.kopfleiste.mit-ansicht {
		flex-wrap: wrap;
		padding-inline: 0;
		padding-bottom: 0;
	}
	.mit-ansicht > .links {
		padding-left: 16px;
	}
	.mit-ansicht > .rechts {
		padding-right: 16px;
	}
	@media (max-width: 409px) {
		.mit-ansicht > .links {
			padding-left: 8px;
		}
		.mit-ansicht > .rechts {
			padding-right: 8px;
		}
	}
	/* PC: Beide Seiten gleich breit, so sitzt die Suche in der Mitte. */
	.links,
	.rechts {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
	}
	.pc :is(.links, .rechts) {
		flex: 1 1 0;
	}
	/* Handy: Lupe, Glocke und Profil dicht beisammen, die Marke nimmt den Rest. */
	.handy {
		gap: 2px;
	}
	.handy .links {
		flex: 1;
		min-width: 0;
	}
	.handy .rechts {
		gap: 2px;
	}
	/*
	 * Wortmarke und Testdaten-Badge nebeneinander (Review P2, I2). Der Abstand von
	 * 12 px ist größer als die Trefferfläche des Badges nach links (4 px), so
	 * überlappen sich die beiden Klickziele nicht.
	 */
	.marke {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	/*
	 * Die Grenzen richten sich nach der breitesten Wortmarke (Alm, Sternenlager).
	 * Schmale Kopfleiste (P9e2): Suche, Glocke und Profil brauchen
	 * den Platz. Das Testdaten-Badge zeigt kein ⓘ, der Abstand ist 8 px; so überlappen sich weder die Marken noch ihre Trefferflächen.
	 */
	@media (max-width: 539px) {
		.marke {
			gap: var(--abstand-2);
		}
		.marke :global(.badge::after),
		.marke.offline :global(.badge .lang) {
			display: none;
		}
		/* Wie das Logo: gleich groß, sonst liegt es bei großer Schrift auf der Lupe. */
		.marke :global(.badge) {
			--schrift: 1;
			font-size: 12px;
		}
	}
	/* Ohne Netz und mit wartenden Änderungen genügt am Handy deren Marke, für beide ist kein Platz. */
	.handy .marke:has(:global(.server-marke)) :global(.offline-marke) {
		display: none;
	}
	/* Kommt nichts am Server an, ist das am Handy wichtiger als das Testdaten-Badge. */
	@media (max-width: 539px) {
		.marke.stoerung :global(.badge) {
			display: none;
		}
	}
	/* Schmale Geräte: enger stellen, sonst liegt die Lupe auf dem Testdaten-Badge (H4). */
	@media (max-width: 409px) {
		.kopfleiste.handy {
			padding-inline: 8px;
		}
		.marke :global(.badge .lang) {
			display: none;
		}
		.marke :global(.badge) {
			padding: 3px 5px;
		}
	}
	@media (max-width: 345px) {
		.marke {
			gap: var(--abstand-1);
		}
		.handy .wortmarke {
			font-size: 17px;
		}
	}
	/* Schmale Geräte (unter 390 px): Ohne Verbindung weicht das Testdaten-Badge der Marke. */
	@media (max-width: 389px) {
		.marke.offline :global(.badge) {
			display: none;
		}
	}
	/* Das Logo bleibt am Handy gleich groß, sonst fehlt bei großer Schrift der Platz. */
	.handy .wortmarke {
		--schrift: 1;
	}
	.wortmarke {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		white-space: nowrap;
		font-family: var(--schrift-anzeige);
		font-size: 20px;
		line-height: 1.2;
		color: var(--leiste-text);
		text-decoration: none;
		border-radius: var(--radius-knopf);
	}
	.wortmarke:focus-visible {
		outline: 2px solid var(--leiste-stark);
		outline-offset: 2px;
	}
	.icon-knopf {
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border: 0;
		border-radius: var(--radius-knopf);
		background: none;
		color: var(--leiste-text);
		cursor: pointer;
	}
	.icon-knopf:hover,
	.icon-knopf:focus-visible {
		background: color-mix(in srgb, var(--leiste-text) 15%, transparent);
	}
	.icon-knopf:focus-visible {
		outline: 2px solid var(--leiste-stark);
		outline-offset: 2px;
	}
</style>
