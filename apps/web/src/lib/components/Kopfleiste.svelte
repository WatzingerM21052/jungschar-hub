<script lang="ts">
	import { resolve } from '$app/paths';
	import Glocke from './Glocke.svelte';
	import Icon from './Icon.svelte';
	import ProfilMenue from './ProfilMenue.svelte';
	import { pwa } from '#lib/pwa/zustand.svelte.ts';
	import OfflineMarke from './OfflineMarke.svelte';
	import { serverStoerung } from '#lib/testraum/abgleich.svelte.ts';
	import ServerMarke from './ServerMarke.svelte';
	import TestdatenHinweis from './TestdatenHinweis.svelte';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { leiste, leisteUmschalten } from '#lib/shell/leiste.svelte.ts';

	/** `pc`: Variante für die Inhaltsspalte ab 960 px, sonst die Handy-Kopfleiste. */
	let { pc = false }: { pc?: boolean } = $props();

	const aus = $derived(leiste.modus === 'aus');
</script>

<!--
	Gemeinsame Kopfleiste (Brief §5.3, Rework P2–P5): kein Kontoname. Rechts
	die Glocke (P5) und das Profilbild, es öffnet das Profilmenü (P4). Hilfe & Kinderschutz steht nur im Profilmenü und im Footer. Die
	Wortmarke führt wie in der Seitenleiste zur Startseite des Kontos (Leitung:
	Leitungsraum).
	Am PC sitzt links der Knopf „Navigation“, der die Seitenleiste aus- und
	einblendet. Die Wortmarke steht dort nur, wenn die Leiste aus ist; der
	Testdaten-Hinweis immer (seit P4 hat die Seitenleiste keinen Kontoblock mehr).
	Jede Variante blendet sich bei der jeweils anderen Breite selbst aus, damit
	sie direkt im Fluss steht und wirklich klebt.
-->
<header class="kopfleiste" data-kopfleiste class:pc class:handy={!pc}>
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
			<a
				class="wortmarke"
				href={resolve(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)].start)}
				>Jungschar-Hub</a
			>
		{/if}
		<TestdatenHinweis />
		<OfflineMarke />
		<ServerMarke />
	</div>
	<Glocke fuer={pc ? 'pc' : 'handy'} />
	<ProfilMenue fuer={pc ? 'pc' : 'handy'} />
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
	 * Schmale Kopfleiste ohne Verbindung (P9e2): Die Marke „Offline“ braucht Platz
	 * vor der Glocke. Das Testdaten-Badge zeigt solange kein ⓘ, der Abstand ist 8 px;
	 * so überlappen sich weder die Marken noch ihre Trefferflächen.
	 */
	@media (max-width: 479px) {
		.marke.offline {
			gap: var(--abstand-2);
		}
		.marke.offline :global(.badge::after) {
			display: none;
		}
	}
	/* Kommt nichts am Server an, ist das am Handy wichtiger als das Testdaten-Badge. */
	@media (max-width: 479px) {
		.marke.stoerung :global(.badge) {
			display: none;
		}
	}
	/* Schmale Geräte: enger stellen, sonst liegt die Glocke auf dem Testdaten-Badge (H4). */
	@media (max-width: 379px) {
		.kopfleiste.handy {
			gap: 2px;
			padding-inline: 12px;
		}
		.marke {
			flex: 1;
			gap: var(--abstand-2);
		}
		.marke :global(.badge::after) {
			display: none;
		}
		/* Wie das Logo: gleich groß, sonst liegt es bei großer Schrift auf der Glocke. */
		.marke :global(.badge) {
			--schrift: 1;
			font-size: 12px;
		}
	}
	@media (max-width: 339px) {
		.handy .wortmarke {
			font-size: 18px;
		}
	}
	/* Sehr schmale Geräte (unter 375 px): Ohne Verbindung weicht das Testdaten-Badge der Marke. */
	@media (max-width: 374px) {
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
