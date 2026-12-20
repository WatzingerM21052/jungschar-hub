<!--
	Seitenhimmel (Entwurf „Tageszeit überall“, 12.12., User: „alle Seiten so
	dynamisch wie die Familien-Startseite“): ein echter Himmel über die ganze
	Fensterhöhe hinter dem Inhalt, die Kulisse steht unten an der Fußzeile.
	Morgenrot, klarer Vormittag, goldener Nachmittag, Abendrot, Nacht mit Mond
	und Sternen über die ganze Höhe. Im dunklen Modus die tiefe Nacht, die in
	den Seitengrund übergeht. Nichts wird ausgebleicht: Lesbar bleibt Text,
	weil der dunkle Modus helle Schrift hat und der helle Himmel dunkle.

	Reine Dekoration (`aria-hidden`), fest am Fenster, fängt keine Klicks.
	Ohne Dauerbewegung: Beim Wechsel der Tageszeit blendet alles weich über. Die Tageszeit kommt über `data-tageszeit` am <html>.
-->
<script module lang="ts">
	/* Sterne fest verteilt (gleich bei jedem Laden), oben dicht, nach unten lichter. */
	function zufall(saat: number) {
		let x = saat;
		return () => {
			x = (x * 16807) % 2147483647;
			return x / 2147483647;
		};
	}
	const z = zufall(20261212);
	const punkte: { x: number; y: number; r: number }[] = [];
	for (let i = 0; i < 220; i++) {
		const y = Math.pow(z(), 1.7) * 820;
		punkte.push({ x: z() * 1440, y, r: 0.5 + z() * (y < 300 ? 1.2 : 0.8) });
	}
	const kreis = (p: { x: number; y: number; r: number }) =>
		`M${(p.x - p.r).toFixed(1)} ${p.y.toFixed(1)}a${p.r.toFixed(2)} ${p.r.toFixed(2)} 0 1 0 ${(2 * p.r).toFixed(2)} 0a${p.r.toFixed(2)} ${p.r.toFixed(2)} 0 1 0 ${(-2 * p.r).toFixed(2)} 0`;
	const STERNE_A = punkte
		.filter((_, i) => i % 3 !== 0)
		.map(kreis)
		.join('');
	const STERNE_B = punkte
		.filter((_, i) => i % 3 === 0)
		.map(kreis)
		.join('');
	/* Ein paar helle Sterne als feines Glanzkreuz. */
	const HELL = [
		[180, 90],
		[530, 60],
		[910, 140],
		[1210, 230],
		[330, 260],
		[760, 300]
	]
		.map(([x, y]) => `M${x - 5} ${y}H${x + 5}M${x} ${y - 5}V${y + 5}`)
		.join('');
	/* Weiche Wolkenbänke für den Tag. */
	const wolke = (x: number, y: number, b: number) =>
		`M${x} ${y}c${b * 0.1} ${-b * 0.22} ${b * 0.34} ${-b * 0.26} ${b * 0.46} ${-b * 0.1}c${b * 0.1} ${-b * 0.2} ${b * 0.38} ${-b * 0.22} ${b * 0.48} ${-b * 0.02}c${b * 0.12} ${-b * 0.02} ${b * 0.2} ${b * 0.06} ${b * 0.2} ${b * 0.12}Z`;
	const WOLKEN = [wolke(140, 210, 260), wolke(980, 120, 320), wolke(1160, 330, 200)].join('');
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { dunkel } from '#lib/darstellung/modus.svelte.ts';
	import { seitenhimmelStil } from '#lib/landschaft/seitenhimmel.ts';
	import { tageszeitJetzt, type Tageszeit } from '#lib/tageszeit.ts';
	import { tageszeitBeobachten } from '#lib/tageszeitDokument.ts';

	let zeit = $state<Tageszeit>(tageszeitJetzt(new Date()));
	onMount(() => tageszeitBeobachten((z) => (zeit = z)));
	const stil = $derived(seitenhimmelStil(zeit, dunkel()));
</script>

<div class="seitenhimmel" style={stil} aria-hidden="true">
	<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice">
		<defs>
			<radialGradient id="sh-schein">
				<stop offset="0" style="stop-color: var(--sh-gestirn)" stop-opacity="0.55" />
				<stop offset="0.35" style="stop-color: var(--sh-gestirn)" stop-opacity="0.18" />
				<stop offset="1" style="stop-color: var(--sh-gestirn)" stop-opacity="0" />
			</radialGradient>
			<mask id="sh-sichel" maskUnits="userSpaceOnUse" x="-40" y="-40" width="80" height="80">
				<circle r="24" fill="#fff" />
				<circle cx="10" cy="-8" r="20" fill="#000" />
			</mask>
		</defs>
		<g class="tag">
			<path class="wolken" d={WOLKEN} />
		</g>
		<g class="nacht">
			<path class="sterne" d={STERNE_A} />
			<path class="sterne leiser" d={STERNE_B} />
			<path class="sterne-hell" d={HELL} />
		</g>
		<g class="gestirn">
			<circle class="schein" r="150" fill="url(#sh-schein)" />
			<circle class="scheibe tagscheibe" r="26" />
			<!-- Mondsichel: Scheibe minus versetzte Scheibe (Maske), nur nachts. -->
			<circle class="scheibe mondscheibe" r="24" mask="url(#sh-sichel)" />
		</g>
	</svg>
</div>

<style>
	.seitenhimmel {
		position: fixed;
		z-index: -2;
		inset: 0;
		left: var(--leiste-breite, 0px);
		pointer-events: none;
		background: linear-gradient(
			to bottom,
			var(--sh-oben) 0,
			var(--sh-mitte) 45%,
			var(--sh-unten) 100%
		);
		transition: background 2s ease;
	}
	/* Muster des Themes (z. B. Kartenraster) liegt weiter über dem Himmel. */
	.seitenhimmel::after {
		content: '';
		position: absolute;
		inset: 0;
		background-image: var(--muster-bild);
		background-size: var(--muster-groesse);
		background-repeat: var(--muster-wiederholung);
		background-position: var(--muster-position);
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.wolken {
		fill: #ffffff;
		opacity: 0.75;
		transition: opacity 2s ease;
	}
	:global(:root[data-tageszeit='abend']) .wolken {
		fill: #fff6ef;
		opacity: 0.85;
	}
	.nacht {
		opacity: 0;
		transition: opacity 2s ease;
	}
	:global(:root[data-tageszeit='nacht']) .nacht {
		opacity: 1;
	}
	:global(:root[data-tageszeit='nacht']) .tag {
		opacity: 0;
	}
	.sterne {
		fill: #ffffff;
	}
	.leiser {
		opacity: 0.6;
	}
	.sterne-hell {
		fill: none;
		stroke: #ffffff;
		stroke-width: 1.2;
		stroke-linecap: round;
	}
	/* Auf dem mondhellen Himmel brauchen die Sterne einen feinen Rand. */
	:global(:root:not([data-modus='dunkel'])) .sterne {
		stroke: #7f93c4;
		stroke-width: 0.6;
	}
	:global(:root:not([data-modus='dunkel'])) .sterne-hell {
		stroke: #6f84b8;
	}
	.gestirn {
		transform: translate(var(--sh-x), var(--sh-y));
		transition: transform 2s ease;
	}
	/* Am Handy zeigt der Ausschnitt nur die Mitte der Szene. */
	@media (max-width: 700px) {
		.gestirn {
			transform: translate(var(--sh-x-handy), var(--sh-y-handy, var(--sh-y)));
		}
	}
	.scheibe {
		fill: var(--sh-gestirn);
	}
	.mondscheibe {
		opacity: 0;
	}
	:global(:root[data-tageszeit='nacht']) .mondscheibe {
		opacity: 1;
	}
	:global(:root[data-tageszeit='nacht']) .tagscheibe {
		opacity: 0;
	}
	.tagscheibe,
	.mondscheibe {
		transition: opacity 2s ease;
	}
</style>
