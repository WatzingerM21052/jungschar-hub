<script lang="ts">
	import type { Component } from 'svelte';
	import { RUECK_DAUER, RUECK_NEUTRAL, type RueckArt } from '#lib/rueckmeldung.ts';
	import Ablehnen from './rueckmeldung/Ablehnen.svelte';
	import Absagen from './rueckmeldung/Absagen.svelte';
	import Aufnehmen from './rueckmeldung/Aufnehmen.svelte';
	import Einwilligen from './rueckmeldung/Einwilligen.svelte';
	import Erinnern from './rueckmeldung/Erinnern.svelte';
	import Erzeugen from './rueckmeldung/Erzeugen.svelte';
	import Feiern from './rueckmeldung/Feiern.svelte';
	import Herunterladen from './rueckmeldung/Herunterladen.svelte';
	import Kalender from './rueckmeldung/Kalender.svelte';
	import Loeschen from './rueckmeldung/Loeschen.svelte';
	import Senden from './rueckmeldung/Senden.svelte';
	import Speichern from './rueckmeldung/Speichern.svelte';
	import Tauschen from './rueckmeldung/Tauschen.svelte';
	import Verlassen from './rueckmeldung/Verlassen.svelte';
	import Verschieben from './rueckmeldung/Verschieben.svelte';
	import Wiederherstellen from './rueckmeldung/Wiederherstellen.svelte';
	import Zurueckziehen from './rueckmeldung/Zurueckziehen.svelte';
	import Zusagen from './rueckmeldung/Zusagen.svelte';
	import Passt from './rueckmeldung/Passt.svelte';
	import Abhaken from './rueckmeldung/Abhaken.svelte';
	import Gelesen from './rueckmeldung/Gelesen.svelte';
	import Anwesenheit from './rueckmeldung/Anwesenheit.svelte';
	import Hochladen from './rueckmeldung/Hochladen.svelte';
	import Foto from './rueckmeldung/Foto.svelte';
	import Oeffentlich from './rueckmeldung/Oeffentlich.svelte';
	import Gruenden from './rueckmeldung/Gruenden.svelte';
	import Schluessel from './rueckmeldung/Schluessel.svelte';
	import Entsperren from './rueckmeldung/Entsperren.svelte';
	import Sperren from './rueckmeldung/Sperren.svelte';
	import Plan from './rueckmeldung/Plan.svelte';
	import Abschliessen from './rueckmeldung/Abschliessen.svelte';
	import Bewahren from './rueckmeldung/Bewahren.svelte';
	import Abholen from './rueckmeldung/Abholen.svelte';
	import Karte from './rueckmeldung/Karte.svelte';
	import Verbinden from './rueckmeldung/Verbinden.svelte';
	import Gewand from './rueckmeldung/Gewand.svelte';
	import Fundstueck from './rueckmeldung/Fundstueck.svelte';
	import Kopieren from './rueckmeldung/Kopieren.svelte';
	import Daheim from './rueckmeldung/Daheim.svelte';

	/*
	 * Die sichtbare Rückmeldung in einem Knopf (siehe `#lib/rueckmeldung.ts`).
	 * Liegt absolut über dem ganzen Knopf, der Knopf braucht dafür
	 * `position: relative`. Bewegt wird nur, was hier drin liegt – der Knopf
	 * selbst bleibt stehen und behält Breite und Höhe. Alles bleibt innerhalb
	 * der Knopffläche (`overflow: hidden`): Ein Dialog oder der Seitenrand
	 * schneidet so nichts ab, und am Handy wird die Seite nie breiter.
	 *
	 * Jede Art ist eine eigene kleine Szene (`rueckmeldung/*.svelte`) auf einer
	 * 72 × 28 großen Bühne in der Mitte, alle in derselben Bildsprache: weiße
	 * Linien, 2 px, runde Enden. Die Szene wird erst beim Start eingehängt,
	 * damit sie jedes Mal von vorn beginnt; ihre Länge kommt aus `--rm-d`.
	 * Ohne Bewegung (`prefers-reduced-motion`) steht sofort das Endbild da.
	 */
	let {
		art = 'speichern',
		ton = 'gut',
		aktiv = false
	}: {
		art?: RueckArt;
		/** Grün für „geschafft“, grau für Wegnehmen; Wegnehmen ist immer grau. */
		ton?: 'gut' | 'neutral';
		aktiv?: boolean;
	} = $props();

	const SZENEN: Record<Exclude<RueckArt, 'senden' | 'verteilen'>, Component> = {
		speichern: Speichern,
		erinnern: Erinnern,
		aufnehmen: Aufnehmen,
		tauschen: Tauschen,
		verschieben: Verschieben,
		kalender: Kalender,
		herunterladen: Herunterladen,
		wiederherstellen: Wiederherstellen,
		einwilligen: Einwilligen,
		erzeugen: Erzeugen,
		feiern: Feiern,
		loeschen: Loeschen,
		absagen: Absagen,
		ablehnen: Ablehnen,
		zurueckziehen: Zurueckziehen,
		verlassen: Verlassen,
		zusagen: Zusagen,
		passt: Passt,
		abhaken: Abhaken,
		gelesen: Gelesen,
		anwesenheit: Anwesenheit,
		hochladen: Hochladen,
		foto: Foto,
		oeffentlich: Oeffentlich,
		gruenden: Gruenden,
		schluessel: Schluessel,
		entsperren: Entsperren,
		sperren: Sperren,
		plan: Plan,
		abschliessen: Abschliessen,
		bewahren: Bewahren,
		abholen: Abholen,
		karte: Karte,
		verbinden: Verbinden,
		gewand: Gewand,
		fundstueck: Fundstueck,
		kopieren: Kopieren,
		daheim: Daheim
	};
	const grau = $derived(ton === 'neutral' || RUECK_NEUTRAL.includes(art));
</script>

<span class="rm rm-{art}" class:aktiv class:neutral={grau} aria-hidden="true">
	<span class="flaeche">
		{#if aktiv}
			<span class="buehne" style:--rm-d="{RUECK_DAUER[art]}ms">
				{#if art === 'senden' || art === 'verteilen'}
					<Senden viele={art === 'verteilen'} />
				{:else}
					{@const Szene = SZENEN[art]}
					<Szene />
				{/if}
			</span>
		{/if}
	</span>
</span>

<style>
	.rm {
		position: absolute;
		inset: 0;
		border-radius: inherit;
		pointer-events: none;
	}
	/* Fläche über dem ganzen Knopf, zuerst unsichtbar. */
	.flaeche {
		/* Grund der Fläche: Szenen nutzen ihn zum Verdecken (Eimer, Blatt). */
		--rm-grund: var(--erfolg);
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-radius: inherit;
		background: var(--rm-grund);
		/* Weiß auf --erfolg bzw. --text-leise: beide über 6:1 (Review K5). */
		color: var(--akzent-text);
		opacity: 0;
		transition: opacity 0.18s ease-out;
	}
	.neutral .flaeche {
		--rm-grund: var(--text-leise);
	}
	.aktiv .flaeche {
		opacity: 1;
	}
	/* Speichern: Die Fläche wischt von links herein statt nur aufzublenden. */
	.aktiv.rm-speichern .flaeche {
		animation: wischen 0.28s cubic-bezier(0.3, 0.7, 0.3, 1) both;
	}
	@keyframes wischen {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}

	.buehne {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 72px;
		height: 28px;
		margin: -14px 0 0 -36px;
		/* Etwas größer als die Icons im Text, damit die Szene lesbar ist. */
		scale: 1.22;
	}
	/* Gemeinsame Bildsprache aller Szenen. */
	.buehne :global(.szene) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.buehne :global(.szene *) {
		transform-box: fill-box;
	}

	/* Weniger Bewegung: sofort das Endbild. */
	@media (prefers-reduced-motion: reduce) {
		.flaeche {
			transition: none;
		}
		.flaeche :global(*) {
			animation-duration: 1ms !important;
			animation-delay: 0s !important;
		}
	}
</style>
