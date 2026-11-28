<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { icons } from '#lib/icons.ts';
	import type { RueckArt } from '#lib/rueckmeldung.ts';

	/*
	 * Die sichtbare Rückmeldung in einem Knopf (siehe `#lib/rueckmeldung.ts`).
	 * Liegt absolut über dem ganzen Knopf, der Knopf braucht dafür
	 * `position: relative`. Bewegt wird nur, was hier drin liegt (Strich,
	 * Flieger, Konfetti) – der Knopf selbst bleibt stehen und behält Breite und
	 * Höhe. Die Fläche schneidet ihren Inhalt ab (`overflow: hidden`), nur das
	 * Konfetti fliegt ein Stück über den Rand. Ohne Bewegung (`prefers-reduced-
	 * motion`) steht sofort der fertige Zustand da, Flieger und Konfetti fehlen.
	 *
	 * Den Text des Knopfs blendet die umgebende Komponente aus (bei `entfernen`
	 * bleibt er stehen und wird grau).
	 */
	let {
		art = 'speichern',
		ton = 'gut',
		aktiv = false
	}: {
		art?: RueckArt;
		/** Grün für „geschafft“, neutral (grau) für Zurücknehmen. */
		ton?: 'gut' | 'neutral';
		aktiv?: boolean;
	} = $props();

	const HAKEN = icons.check[0] as string;

	/* Feste Bahnen statt Zufall: gleich bei jedem Mal, ruhige Streuung. */
	const TEILCHEN = [
		{ x: -58, y: -26, r: 140, f: 'var(--farbe-gelb)', form: 'streifen' },
		{ x: -40, y: -40, r: -90, f: 'var(--farbe-petrol-500)', form: 'punkt' },
		{ x: -18, y: -46, r: 200, f: 'var(--farbe-wappen-rot)', form: 'streifen' },
		{ x: 6, y: -50, r: -160, f: 'var(--farbe-kind-2)', form: 'punkt' },
		{ x: 28, y: -44, r: 120, f: 'var(--farbe-gelb)', form: 'streifen' },
		{ x: 48, y: -34, r: -200, f: 'var(--farbe-wappen-gruen)', form: 'punkt' },
		{ x: 62, y: -14, r: 180, f: 'var(--farbe-petrol-500)', form: 'streifen' },
		{ x: -64, y: -6, r: -120, f: 'var(--farbe-ocker)', form: 'punkt' },
		{ x: -34, y: 24, r: 160, f: 'var(--farbe-kind-1)', form: 'streifen' },
		{ x: 38, y: 22, r: -140, f: 'var(--farbe-gelb)', form: 'punkt' }
	] as const;
</script>

<span class="rm rm-{art}" class:aktiv class:neutral={ton === 'neutral'} aria-hidden="true">
	<span class="flaeche">
		{#if art === 'entfernen'}
			<span class="strich"></span>
		{:else}
			{#if art === 'senden'}<span class="flieger"><Icon name="send" groesse={18} /></span>{/if}
			<svg
				class="haken"
				width="22"
				height="22"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.5"
				stroke-linecap="round"
				stroke-linejoin="round"><path d={HAKEN} pathLength="1" /></svg
			>
		{/if}
	</span>
	{#if art === 'feiern' && aktiv}
		<span class="konfetti">
			{#each TEILCHEN as t, i (i)}
				<span
					class="teilchen {t.form}"
					style:--x="{t.x}px"
					style:--y="{t.y}px"
					style:--r="{t.r}deg"
					style:--f={t.f}
					style:--v="{(i % 3) * 40}ms"
				></span>
			{/each}
		</span>
	{/if}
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
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		border-radius: inherit;
		background: var(--erfolg);
		/* Weiß auf --erfolg bzw. --text-leise: beide über 6:1 (Review K5). */
		color: var(--akzent-text);
		opacity: 0;
		transition: opacity 0.2s ease-out;
	}
	.neutral .flaeche {
		background: var(--text-leise);
	}
	.aktiv .flaeche {
		opacity: 1;
	}

	/* Haken: zeichnet sich ein (speichern, feiern; bei senden nach dem Flieger). */
	.haken path {
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 0.35s ease-out 0.15s;
	}
	.aktiv .haken path {
		stroke-dashoffset: 0;
	}
	.rm-senden .haken path {
		transition-delay: 0.5s;
	}

	/* Senden: Flieger gleitet von links durch die Fläche und verschwindet rechts. */
	.flieger {
		position: absolute;
		top: 50%;
		left: 50%;
		margin: -9px 0 0 -9px;
		display: flex;
		opacity: 0;
	}
	.aktiv .flieger {
		animation: flug 0.6s ease-in-out 0.05s both;
	}
	@keyframes flug {
		0% {
			opacity: 0;
			transform: translate(-56px, 10px);
		}
		30% {
			opacity: 1;
		}
		65% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translate(56px, -10px);
		}
	}

	/* Entfernen: keine grüne Fläche, der Knopf wird grau, ein Strich zieht durch. */
	.rm-entfernen .flaeche {
		background: transparent;
		color: var(--text-leise);
	}
	.strich {
		position: absolute;
		top: 50%;
		left: 6px;
		right: 6px;
		height: 2px;
		margin-top: -1px;
		border-radius: 1px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left center;
		transition: transform 0.4s ease-out 0.1s;
	}
	.aktiv .strich {
		transform: scaleX(1);
	}

	/* Feiern: wenige Teilchen aus der Mitte heraus, kurz. */
	.konfetti {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 0;
		height: 0;
	}
	.teilchen {
		position: absolute;
		left: -3px;
		top: -2px;
		width: 7px;
		height: 3px;
		border-radius: 1px;
		background: var(--f);
		opacity: 0;
		animation: streuen 0.9s cubic-bezier(0.2, 0.7, 0.3, 1) calc(0.12s + var(--v)) both;
	}
	.teilchen.punkt {
		width: 5px;
		height: 5px;
		border-radius: 50%;
	}
	@keyframes streuen {
		0% {
			opacity: 0;
			transform: translate(0, 0) rotate(0deg);
		}
		15% {
			opacity: 1;
		}
		70% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translate(var(--x), calc(var(--y) + 10px)) rotate(var(--r));
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.flaeche,
		.haken path,
		.strich {
			transition: none;
		}
		.flieger,
		.konfetti {
			display: none;
		}
	}
</style>
