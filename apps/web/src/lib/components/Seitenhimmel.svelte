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
	/* Ein paar helle Sterne: rund mit weichem Hof, kein Kreuz (sah aus wie ein Plus-Knopf). */
	const HELL = [
		[180, 90],
		[530, 60],
		[910, 140],
		[1210, 230],
		[330, 260],
		[760, 300]
	];
	/* Haufenwolken für den Tag: Rand aus weichen Ballen, flacher Boden, darunter ein zarter Schatten. */
	const r1 = (n: number) => n.toFixed(1);
	const BALLEN = [
		[0, 0],
		[0.03, -0.09],
		[0.13, -0.13],
		[0.2, -0.24],
		[0.34, -0.29],
		[0.46, -0.2],
		[0.56, -0.29],
		[0.72, -0.27],
		[0.82, -0.15],
		[0.93, -0.12],
		[1, 0]
	];
	const wolke = (x: number, y: number, b: number) => {
		let d = `M${r1(x)} ${r1(y)}`;
		for (let i = 1; i < BALLEN.length; i++) {
			const [ax, ay] = BALLEN[i - 1];
			const [bx, by] = BALLEN[i];
			const q = Math.hypot(bx - ax, by - ay) * b * 0.56;
			d += `A${r1(q)} ${r1(q)} 0 0 1 ${r1(x + bx * b)} ${r1(y + by * b)}`;
		}
		return `${d}Q${r1(x + b * 0.5)} ${r1(y + b * 0.035)} ${r1(x)} ${r1(y)}Z`;
	};
	const bauch = (x: number, y: number, b: number) =>
		`M${r1(x + b * 0.02)} ${r1(y - b * 0.01)}q${r1(b * 0.12)} ${r1(-b * 0.07)} ${r1(b * 0.24)} ${r1(-b * 0.03)}q${r1(b * 0.12)} ${r1(-b * 0.08)} ${r1(b * 0.3)} ${r1(-b * 0.02)}q${r1(b * 0.14)} ${r1(-b * 0.06)} ${r1(b * 0.42)} ${r1(b * 0.05)}q${r1(-b * 0.48)} ${r1(b * 0.04)} ${r1(-b * 0.96)} 0Z`;
	const STELLEN = [
		[140, 210, 290],
		[980, 120, 350],
		[1160, 330, 220]
	] as const;
	const WOLKEN = STELLEN.map(([x, y, b]) => wolke(x, y, b)).join('');
	const BAUCH = STELLEN.map(([x, y, b]) => bauch(x, y, b)).join('');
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
			<!-- Hinter Seitentitel und Untertitel keine Sterne: Sie sahen aus wie Satzzeichen (24.12.). -->
			<linearGradient id="sh-titelrand">
				<stop offset="0.88" stop-color="#000" />
				<stop offset="1" stop-color="#000" stop-opacity="0" />
			</linearGradient>
			<mask id="sh-titel" maskUnits="userSpaceOnUse" x="0" y="0" width="1440" height="900">
				<path d="M0 0h1440v900H0z" fill="#fff" />
				<path d="M0 0h960v250H0z" fill="url(#sh-titelrand)" />
			</mask>
			<mask id="sh-sichel" maskUnits="userSpaceOnUse" x="-40" y="-40" width="80" height="80">
				<circle r="24" fill="#fff" />
				<circle cx="10" cy="-8" r="20" fill="#000" />
			</mask>
		</defs>
		<g class="tag">
			<path class="wolken" d={WOLKEN} />
			<path class="bauch" d={BAUCH} />
		</g>
		<g class="nacht" mask="url(#sh-titel)">
			<path class="sterne" d={STERNE_A} />
			<path class="sterne leiser" d={STERNE_B} />
			{#each HELL as [x, y] (x)}
				<circle class="hof" cx={x} cy={y} r="6" />
				<circle class="sterne" cx={x} cy={y} r="2.1" />
			{/each}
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
	.bauch {
		fill: var(--sh-oben);
		opacity: 0.22;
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
	.hof {
		fill: #ffffff;
		opacity: 0.16;
	}
	/* Auf dem mondhellen Himmel brauchen die Sterne einen feinen Rand. */
	:global(:root:not([data-modus='dunkel'])) .sterne {
		stroke: #7f93c4;
		stroke-width: 0.6;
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
