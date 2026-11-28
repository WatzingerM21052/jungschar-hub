<script lang="ts">
	import { icons } from '#lib/icons.ts';
	import type { RueckArt } from '#lib/rueckmeldung.ts';

	/*
	 * Die sichtbare Rückmeldung in einem Knopf (siehe `#lib/rueckmeldung.ts`).
	 * Liegt absolut über dem ganzen Knopf, der Knopf braucht dafür
	 * `position: relative`. Bewegt wird nur, was hier drin liegt – der Knopf
	 * selbst bleibt stehen und behält Breite und Höhe. Alles bleibt innerhalb
	 * der Knopffläche (`overflow: hidden`): Ein Dialog oder der Seitenrand
	 * schneidet so nichts ab, und am Handy wird die Seite nie breiter.
	 *
	 * Jede Art ist eine kleine Szene auf einer 72 × 28 px großen Bühne in der
	 * Mitte. Sie wird erst beim Start eingehängt, damit die Animation jedes
	 * Mal von vorn beginnt. Ohne Bewegung (`prefers-reduced-motion`) steht
	 * sofort das Endbild da.
	 *
	 * Den Text des Knopfs blendet die umgebende Komponente aus (bei
	 * `zuruecknehmen` bleibt er stehen, wird grau und durchgestrichen).
	 */
	let {
		art = 'speichern',
		ton = 'gut',
		aktiv = false
	}: {
		art?: RueckArt;
		/** Grün für „geschafft“, neutral (grau) für Wegnehmen und Zurücknehmen. */
		ton?: 'gut' | 'neutral';
		aktiv?: boolean;
	} = $props();

	const HAKEN = icons.check[0] as string;
	const FLIEGER = icons.send as readonly string[];

	/* Funkeln beim Feiern: feste Stellen auf der Bühne, gestaffelt. */
	const FUNKEN = [
		{ x: 14, y: 7, g: 1, v: 0 },
		{ x: 58, y: 6, g: 0.8, v: 60 },
		{ x: 10, y: 21, g: 0.7, v: 140 },
		{ x: 62, y: 21, g: 1, v: 100 },
		{ x: 24, y: 3, g: 0.6, v: 200 },
		{ x: 49, y: 24, g: 0.6, v: 240 }
	] as const;
	const funke = (x: number, y: number, g: number) => {
		const a = 3.2 * g;
		const b = 0.9 * g;
		return `M${x} ${y - a} Q${x + b} ${y - b} ${x + a} ${y} Q${x + b} ${y + b} ${x} ${y + a} Q${x - b} ${y + b} ${x - a} ${y} Q${x - b} ${y - b} ${x} ${y - a}Z`;
	};
	/** Kopf und Schultern einer Person, Mitte `x`. */
	const person = (x: number, k = 1) =>
		`M${x - 5.6 * k} ${21.5} a${5.6 * k} ${5 * k} 0 0 1 ${11.2 * k} 0`;
</script>

<span class="rm rm-{art}" class:aktiv class:neutral={ton === 'neutral'} aria-hidden="true">
	<span class="flaeche">
		{#if aktiv && art !== 'zuruecknehmen'}
			<span class="buehne">
				{#if art === 'speichern'}
					<svg class="szene" viewBox="0 0 72 28">
						<path class="haken" d={HAKEN} pathLength="1" transform="translate(24 2)" />
					</svg>
				{:else if art === 'loeschen'}
					<svg class="szene" viewBox="0 0 72 28">
						<g class="blatt">
							<path d="M0 0h5l2.5 2.5V9H0Z" class="blatt-flaeche" />
							<path d="M5 0v2.5h2.5" />
						</g>
						<g transform="translate(26 2.5) scale(0.95)">
							<path class="eimer" d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
							<path d="M10 11v6M14 11v6" />
							<g class="deckel">
								<path d="M3 6h18" />
								<path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
							</g>
						</g>
					</svg>
				{:else if art === 'senden' || art === 'verteilen'}
					{@const viele = art === 'verteilen'}
					<svg class="szene" viewBox="0 0 72 28">
						{#if viele}
							{#each [44, 54, 64] as x, i (x)}
								<g class="person" style:--v="{i * 90}ms">
									<circle cx={x} cy="10" r="2.6" />
									<path d={person(x, 0.82)} />
								</g>
							{/each}
						{:else}
							<g class="person">
								<circle cx="56" cy="9.5" r="3.2" />
								<path d={person(56)} />
							</g>
							<g class="abzeichen">
								<circle cx="63.5" cy="6" r="4.6" />
								<path d="M61.4 6.1l1.5 1.5 2.8-3" pathLength="1" />
							</g>
						{/if}
					</svg>
					<span class="flieger" class:viele>
						<svg viewBox="0 0 24 24">
							{#each FLIEGER as d (d)}<path {d} />{/each}
						</svg>
					</span>
				{:else if art === 'aufnehmen'}
					<svg class="szene" viewBox="0 0 72 28">
						<g class="gruppe">
							<g class="dabei">
								<circle cx="44" cy="10" r="2.8" />
								<path d={person(44, 0.86)} />
								<circle cx="56" cy="10" r="2.8" />
								<path d={person(56, 0.86)} />
							</g>
							<g class="neu">
								<circle cx="32" cy="10" r="2.8" />
								<path d={person(32, 0.86)} />
							</g>
						</g>
						<g class="plus"><path d="M19 7v6M16 10h6" /></g>
					</svg>
				{:else if art === 'feiern'}
					<svg class="szene" viewBox="0 0 72 28">
						<circle class="ring" cx="36" cy="14" r="9" />
						<path
							class="stern"
							d="M36 5.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z"
						/>
						{#each FUNKEN as f, i (i)}
							<path class="funke" d={funke(f.x, f.y, f.g)} style:--v="{f.v}ms" />
						{/each}
					</svg>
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
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-radius: inherit;
		background: var(--erfolg);
		/* Weiß auf --erfolg bzw. --text-leise: beide über 6:1 (Review K5). */
		color: var(--akzent-text);
		opacity: 0;
		transition: opacity 0.18s ease-out;
	}
	.neutral .flaeche {
		background: var(--text-leise);
	}
	.aktiv .flaeche {
		opacity: 1;
	}
	/* Zurücknehmen: keine Fläche, den Strich zeichnet die umgebende Komponente. */
	.rm-zuruecknehmen .flaeche {
		background: transparent;
	}
	/* Speichern: die Fläche wischt von links herein statt nur aufzublenden. */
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
	.szene {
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
	.szene :global(*) {
		transform-box: fill-box;
	}

	/* Speichern: Haken zeichnet sich nach dem Wischen. */
	.haken {
		stroke-width: 2.6;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: zeichnen 0.32s ease-out 0.2s both;
	}
	@keyframes zeichnen {
		to {
			stroke-dashoffset: 0;
		}
	}

	/* Löschen: Deckel auf, Blatt fällt im Bogen hinein, Deckel zu. */
	.eimer {
		fill: var(--text-leise);
	}
	.deckel {
		transform-origin: right bottom;
		animation: deckel 0.95s ease-in-out both;
	}
	@keyframes deckel {
		0%,
		12% {
			transform: rotate(0deg);
		}
		28%,
		58% {
			transform: rotate(32deg);
		}
		72% {
			transform: rotate(-4deg);
		}
		80%,
		100% {
			transform: rotate(0deg);
		}
	}
	.blatt {
		stroke-width: 1.4;
		animation: fallen 0.95s cubic-bezier(0.45, 0, 0.55, 1) both;
	}
	.blatt-flaeche {
		fill: currentColor;
		fill-opacity: 0.35;
	}
	@keyframes fallen {
		0% {
			opacity: 0;
			transform: translate(6px, 12px) rotate(-18deg);
		}
		14% {
			opacity: 1;
		}
		42% {
			transform: translate(22px, -1px) rotate(4deg);
		}
		62% {
			opacity: 1;
			transform: translate(34px, 6px) rotate(22deg) scale(0.85);
		}
		70%,
		100% {
			opacity: 0;
			transform: translate(35px, 13px) rotate(24deg) scale(0.8);
		}
	}

	/* Senden und Verteilen: Flieger im Bogen zu den Leuten. */
	.flieger {
		position: absolute;
		left: 0;
		top: 0;
		width: 15px;
		height: 15px;
		offset-path: path('M6 21 Q24 1 44 12');
		offset-anchor: center;
		offset-rotate: auto 45deg;
		animation: fliegen 1s cubic-bezier(0.4, 0, 0.3, 1) both;
	}
	.flieger.viele {
		offset-path: path('M4 22 Q20 1 37 10');
		animation-duration: 1.05s;
	}
	.flieger svg {
		display: block;
		width: 100%;
		height: 100%;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@keyframes fliegen {
		0% {
			offset-distance: 0%;
			opacity: 0;
		}
		10% {
			opacity: 1;
		}
		55% {
			opacity: 1;
			scale: 1;
		}
		62%,
		100% {
			offset-distance: 100%;
			opacity: 0;
			scale: 0.6;
		}
	}
	.person {
		opacity: 0.5;
		transform-origin: center bottom;
		animation: ankommen 1s ease-out both;
		animation-delay: var(--v, 0ms);
	}
	.person circle {
		fill: currentColor;
		fill-opacity: 0;
		animation: kopf 1s ease-out both;
		animation-delay: var(--v, 0ms);
	}
	@keyframes ankommen {
		0%,
		55% {
			opacity: 0.5;
			transform: scale(1);
		}
		66% {
			opacity: 1;
			transform: scale(1.16);
		}
		78%,
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}
	@keyframes kopf {
		0%,
		58% {
			fill-opacity: 0;
		}
		70%,
		100% {
			fill-opacity: 1;
		}
	}
	.abzeichen {
		transform-origin: center;
		animation: aufspringen 1s cubic-bezier(0.3, 1.5, 0.5, 1) both;
	}
	.abzeichen circle {
		fill: var(--akzent-text);
		stroke: none;
	}
	.abzeichen path {
		stroke: var(--erfolg);
		stroke-width: 1.9;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: zeichnen-spaet 1s ease-out both;
	}
	@keyframes aufspringen {
		0%,
		64% {
			opacity: 0;
			transform: scale(0.3);
		}
		78%,
		100% {
			opacity: 1;
			transform: scale(1);
		}
	}
	@keyframes zeichnen-spaet {
		0%,
		74% {
			stroke-dashoffset: 1;
		}
		92%,
		100% {
			stroke-dashoffset: 0;
		}
	}

	/* Aufnehmen: die neue Person rückt von links in die Gruppe. */
	.dabei {
		opacity: 0.6;
		animation: dazu 0.95s ease-out both;
	}
	.dabei circle,
	.neu circle {
		fill: currentColor;
	}
	.neu {
		animation: rueckt-ein 0.95s cubic-bezier(0.25, 0.8, 0.3, 1) both;
	}
	.plus {
		animation: plus 0.95s ease-out both;
	}
	@keyframes rueckt-ein {
		0% {
			opacity: 0;
			transform: translateX(-22px);
		}
		20% {
			opacity: 1;
		}
		55%,
		100% {
			opacity: 1;
			transform: translateX(0);
		}
	}
	@keyframes plus {
		0% {
			opacity: 0;
			transform: translateX(-8px);
		}
		20% {
			opacity: 1;
		}
		45%,
		100% {
			opacity: 0;
			transform: translateX(6px);
		}
	}
	.gruppe {
		transform-origin: center bottom;
		animation: zusammen 0.95s ease-out both;
	}
	@keyframes dazu {
		0%,
		55% {
			opacity: 0.6;
		}
		70%,
		100% {
			opacity: 1;
		}
	}
	@keyframes zusammen {
		0%,
		55% {
			transform: scale(1);
		}
		68% {
			transform: scale(1.08);
		}
		80%,
		100% {
			transform: scale(1);
		}
	}

	/* Feiern: Stern springt auf, Ring breitet sich aus, kurzes Funkeln. */
	.stern {
		fill: currentColor;
		stroke-width: 1.2;
		transform-origin: center;
		animation: stern 1.1s cubic-bezier(0.3, 1.6, 0.5, 1) both;
	}
	@keyframes stern {
		0% {
			opacity: 0;
			transform: scale(0.2) rotate(-40deg);
		}
		40%,
		100% {
			opacity: 1;
			transform: scale(1) rotate(0deg);
		}
	}
	.ring {
		stroke-width: 1.5;
		transform-origin: center;
		animation: ring 1.1s ease-out both;
	}
	@keyframes ring {
		0%,
		15% {
			opacity: 0;
			transform: scale(0.6);
		}
		25% {
			opacity: 0.9;
		}
		70%,
		100% {
			opacity: 0;
			transform: scale(1.9);
		}
	}
	.funke {
		fill: currentColor;
		stroke: none;
		transform-origin: center;
		animation: funkeln 1.1s ease-out both;
		animation-delay: calc(0.2s + var(--v));
	}
	@keyframes funkeln {
		0% {
			opacity: 0;
			transform: scale(0) rotate(0deg);
		}
		30% {
			opacity: 1;
			transform: scale(1) rotate(45deg);
		}
		60%,
		100% {
			opacity: 0;
			transform: scale(0.2) rotate(90deg);
		}
	}

	/* Weniger Bewegung: sofort das Endbild (Flieger und Funken sind dann weg). */
	@media (prefers-reduced-motion: reduce) {
		.flaeche {
			transition: none;
		}
		.flaeche,
		.flaeche :global(*) {
			animation-duration: 1ms !important;
			animation-delay: 0s !important;
		}
	}
</style>
