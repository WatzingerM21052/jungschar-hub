<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import TestdatenHinweis from './TestdatenHinweis.svelte';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { wortschatz } from '../wortschatz';
</script>

<!--
	Kopfleiste am Handy (Brief §5.3, Rework P2): kein Kontoname. Rechts vorerst
	nur Hilfe & Schutz als Icon-Knopf; P4/P5 setzen Glocke und Profilbild hierher.
	Die Wortmarke führt wie in der Seitenleiste zur Startseite des Kontos
	(Leitung: Leitungsraum).
-->
<header class="kopfleiste">
	<div class="marke">
		<a
			class="wortmarke"
			href={resolve(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)].start)}
			>Jungschar-Hub</a
		>
		<TestdatenHinweis />
	</div>
	<a
		class="hilfe"
		href={resolve('/hilfe')}
		aria-label={wortschatz.hilfe.name}
		title={wortschatz.hilfe.name}
	>
		<Icon name="hilfe" groesse={22} />
	</a>
</header>

<style>
	.kopfleiste {
		/* Bündig am oberen Rand, volle Breite (Spez. §1.1). */
		position: sticky;
		top: 0;
		z-index: 9;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: calc(6px + env(safe-area-inset-top, 0px)) 16px 6px;
		background: var(--navigation);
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
	.wortmarke {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		white-space: nowrap;
		font-family: var(--schrift-anzeige);
		font-size: 20px;
		line-height: 1.2;
		color: var(--navigation-text);
		text-decoration: none;
		border-radius: var(--radius-knopf);
	}
	.wortmarke:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	.hilfe {
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-knopf);
		color: var(--navigation-text);
	}
	.hilfe:hover,
	.hilfe:focus-visible {
		background: color-mix(in srgb, var(--navigation-text) 15%, transparent);
	}
</style>
