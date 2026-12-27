<script lang="ts">
	import { feedbackArten, type FeedbackArt } from '#lib/feedback.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import FeedbackDanach from './FeedbackDanach.svelte';

	/*
	 * Feedback & Kontakt „Briefkasten“ (Design-Runde 13.12., Standard): an der
	 * verputzten Wand des Pfarrheims hängt ein Briefkasten aus lackiertem
	 * Stahl mit Messingklappe und Namensschild (bewusst kein Postkasten einer
	 * echten Post). Daneben liegen drei Sendungen: eine Postkarte für Feedback,
	 * ein Eil-Umschlag für Fehler, ein Brief für Fragen. Jede ist ein Knopf und
	 * öffnet das Formular.
	 */
	let { onoeffnen }: { onoeffnen: (art: FeedbackArt) => void } = $props();
	const art = (a: FeedbackArt) => feedbackArten.find((f) => f.art === a)!;
	const STEMPEL: Record<FeedbackArt, string> = {
		feedback: 'Lob · Idee',
		fehler: 'Eilt',
		kontakt: 'An das Team'
	};
</script>

<div class="wand">
	<figure class="kasten" aria-hidden="true">
		<svg viewBox="0 0 200 270" class="kasten-bild">
			<defs>
				<linearGradient id="bk-lack" x1="0" x2="1">
					<stop offset="0" stop-color="var(--bk-lack-dunkel)" />
					<stop offset="0.28" stop-color="var(--bk-lack)" />
					<stop offset="0.55" stop-color="var(--bk-lack-hell)" />
					<stop offset="1" stop-color="var(--bk-lack-dunkel)" />
				</linearGradient>
				<linearGradient id="bk-messing" x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stop-color="#f1d793" />
					<stop offset="0.5" stop-color="#c9a253" />
					<stop offset="1" stop-color="#8a6a2c" />
				</linearGradient>
				<linearGradient id="bk-glanz" x1="0" x2="1">
					<stop offset="0" stop-color="#fff" stop-opacity="0" />
					<stop offset="0.5" stop-color="#fff" stop-opacity="0.22" />
					<stop offset="1" stop-color="#fff" stop-opacity="0" />
				</linearGradient>
			</defs>
			<!-- Schatten an der Wand -->
			<ellipse cx="104" cy="262" rx="70" ry="6" fill="rgb(0 0 0 / 0.18)" />
			<rect x="26" y="18" width="156" height="236" rx="16" fill="rgb(0 0 0 / 0.16)" />
			<!-- Gehäuse mit gewölbtem Dach -->
			<path
				d="M20 70 Q20 14 100 10 Q180 14 180 70 V238 a12 12 0 0 1 -12 12 H32 a12 12 0 0 1 -12 -12 Z"
				fill="url(#bk-lack)"
			/>
			<path
				d="M20 70 Q20 14 100 10 Q180 14 180 70"
				fill="none"
				stroke="var(--bk-lack-hell)"
				stroke-width="3"
				opacity="0.7"
			/>
			<path
				d="M24 74 Q24 20 100 16"
				fill="none"
				stroke="#fff"
				stroke-opacity="0.35"
				stroke-width="2"
			/>
			<rect x="58" y="24" width="18" height="222" fill="url(#bk-glanz)" />
			<!-- Einwurf mit Messingklappe -->
			<rect x="40" y="74" width="120" height="30" rx="6" fill="#1d1a14" />
			<rect x="38" y="70" width="124" height="22" rx="5" fill="url(#bk-messing)" />
			<rect x="44" y="76" width="112" height="3" rx="1.5" fill="#fff6" />
			<text
				x="100"
				y="87"
				text-anchor="middle"
				font-size="10"
				font-weight="700"
				letter-spacing="4"
				fill="#5a4313">EINWURF</text
			>
			<!-- Namensschild -->
			<rect
				x="50"
				y="128"
				width="100"
				height="40"
				rx="4"
				fill="#fffdf3"
				stroke="url(#bk-messing)"
				stroke-width="4"
			/>
			<text
				x="100"
				y="146"
				text-anchor="middle"
				font-size="13"
				font-family="var(--schrift-anzeige)"
				fill="#1d2b2c">Jungschar-Hub</text
			>
			<text x="100" y="160" text-anchor="middle" font-size="8.5" letter-spacing="1.5" fill="#4c6366"
				>DAS TEAM</text
			>
			<!-- Leerungsschild -->
			<rect x="62" y="186" width="76" height="34" rx="3" fill="#f4efe1" />
			<text
				x="100"
				y="199"
				text-anchor="middle"
				font-size="7.5"
				font-weight="700"
				letter-spacing="1"
				fill="#1d2b2c">LEERUNG</text
			>
			<text x="100" y="211" text-anchor="middle" font-size="7" fill="#4c6366"
				>{geraet.echt ? 'laufend' : 'noch keine'}</text
			>
			<!-- Nieten und Schloss -->
			<circle cx="32" cy="236" r="3" fill="var(--bk-lack-dunkel)" />
			<circle cx="168" cy="236" r="3" fill="var(--bk-lack-dunkel)" />
			<circle cx="100" cy="236" r="7" fill="url(#bk-messing)" />
			<rect x="98.6" y="232" width="2.8" height="7" rx="1.2" fill="#3a2a0e" />
		</svg>
	</figure>

	<ul class="sendungen">
		<li>
			<button
				type="button"
				class="sendung postkarte"
				aria-haspopup="dialog"
				onclick={() => onoeffnen('feedback')}
			>
				<span class="text"
					><strong>{art('feedback').titel}</strong><span>{art('feedback').hinweis}</span></span
				>
				<span class="zeilen" aria-hidden="true"><i></i><i></i><i></i></span>
				<span class="marke" style:--m="var(--akzent)" aria-hidden="true">
					<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" /></svg>
				</span>
				<span class="stempel" aria-hidden="true">{STEMPEL.feedback}</span>
			</button>
		</li>
		<li>
			<button
				type="button"
				class="sendung eilt"
				aria-haspopup="dialog"
				onclick={() => onoeffnen('fehler')}
			>
				<span class="text"
					><strong>{art('fehler').titel}</strong><span>{art('fehler').hinweis}</span></span
				>
				<span class="marke" style:--m="var(--farbe-wappen-rot)" aria-hidden="true">
					<svg viewBox="0 0 24 24"><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17h.01" /></svg>
				</span>
				<span class="stempel rot" aria-hidden="true">{STEMPEL.fehler}</span>
			</button>
		</li>
		<li>
			<button
				type="button"
				class="sendung brief"
				aria-haspopup="dialog"
				onclick={() => onoeffnen('kontakt')}
			>
				<span class="text"
					><strong>{art('kontakt').titel}</strong><span>{art('kontakt').hinweis}</span></span
				>
				<span class="marke" style:--m="#9a6a2a" aria-hidden="true">
					<svg viewBox="0 0 24 24"
						><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg
					>
				</span>
				<span class="stempel" aria-hidden="true">{STEMPEL.kontakt}</span>
			</button>
		</li>
	</ul>
</div>

<div class="danach-rahmen"><FeedbackDanach /></div>

<style>
	/* Verputzte Wand: feines Korn, etwas Licht von links oben. */
	.wand {
		--bk-lack: #1f6b62;
		--bk-lack-hell: #3c8f84;
		--bk-lack-dunkel: #0f3f3a;
		--putz: #ede6d6;
		--umschlag: #fbf7ec;
		display: grid;
		grid-template-columns: 220px minmax(0, 1fr);
		gap: var(--abstand-5);
		align-items: center;
		margin-top: var(--abstand-4);
		padding: var(--abstand-5);
		border-radius: var(--radius-gross);
		background:
			radial-gradient(ellipse at 15% 0%, rgb(255 255 255 / 0.55), transparent 55%),
			radial-gradient(circle at 20% 30%, rgb(0 0 0 / 0.035) 1px, transparent 1.5px) 0 0 / 5px 5px,
			radial-gradient(circle at 70% 80%, rgb(0 0 0 / 0.03) 1px, transparent 1.4px) 0 0 / 7px 7px,
			var(--putz);
		box-shadow: inset 0 -30px 40px -30px rgb(0 0 0 / 0.12);
	}
	:global(:root[data-modus='dunkel']) .wand {
		--bk-lack: #1d5a53;
		--bk-lack-hell: #2f7a70;
		--bk-lack-dunkel: #0b2e2a;
		--putz: #2a3433;
		--umschlag: #e9e2d0;
		background:
			radial-gradient(ellipse at 15% 0%, rgb(255 255 255 / 0.06), transparent 55%),
			radial-gradient(circle at 20% 30%, rgb(0 0 0 / 0.2) 1px, transparent 1.5px) 0 0 / 5px 5px,
			var(--putz);
	}
	.kasten {
		margin: 0;
	}
	.kasten-bild {
		display: block;
		width: 100%;
		height: auto;
	}
	.sendungen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-4);
		min-width: 0;
	}
	.sendungen li:nth-child(1) .sendung {
		rotate: -0.8deg;
	}
	.sendungen li:nth-child(3) .sendung {
		rotate: 0.6deg;
	}
	/* Eine Sendung: Papier mit Faser, Marke oben rechts, Poststempel darüber. */
	.sendung {
		position: relative;
		width: 100%;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 92px;
		padding: 16px 92px 16px 20px;
		border: 0;
		border-radius: 3px;
		background:
			repeating-linear-gradient(90deg, rgb(120 100 60 / 0.03) 0 1px, transparent 1px 4px),
			var(--umschlag);
		color: #1d2b2c;
		font: inherit;
		text-align: left;
		cursor: pointer;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.12),
			0 10px 18px -10px rgb(0 0 0 / 0.45);
		transition: box-shadow 0.15s;
	}
	.sendung:hover {
		box-shadow:
			0 0 0 3px var(--akzent),
			0 10px 18px -10px rgb(0 0 0 / 0.45);
	}
	.sendung:focus-visible {
		outline: 3px solid var(--farbe-gelb);
		outline-offset: 3px;
	}
	.text {
		display: grid;
		gap: 2px;
		min-width: 0;
		position: relative;
		z-index: 1;
	}
	.text strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.3rem;
		line-height: 1.2;
	}
	.text span {
		font-size: var(--text-klein);
		color: #4c6366;
	}
	/* Postkarte: Trennlinie und Adresszeilen rechts. */
	.postkarte {
		background:
			linear-gradient(
				90deg,
				transparent calc(62% - 1px),
				#d9cfb8 calc(62% - 1px) 62%,
				transparent 62%
			),
			repeating-linear-gradient(90deg, rgb(120 100 60 / 0.03) 0 1px, transparent 1px 4px),
			var(--umschlag);
	}
	.zeilen {
		position: absolute;
		left: 66%;
		right: 92px;
		top: 44px;
		display: grid;
		gap: 12px;
	}
	.zeilen i {
		height: 1px;
		background: #cfc4aa;
	}
	/* Eil-Umschlag: Rand aus roten und hellen Streifen. */
	.eilt {
		border: 7px solid transparent;
		border-image: repeating-linear-gradient(
				-45deg,
				var(--farbe-wappen-rot) 0 10px,
				var(--umschlag) 10px 18px,
				#1f6b62 18px 28px,
				var(--umschlag) 28px 36px
			)
			8;
		padding: 9px 85px 9px 13px;
	}
	/* Brief: die Falzlinien der Rückseite. */
	.brief {
		background:
			linear-gradient(160deg, transparent 49.4%, #ddd2ba 49.6% 50.2%, transparent 50.4%) left / 50%
				100% no-repeat,
			linear-gradient(200deg, transparent 49.4%, #ddd2ba 49.6% 50.2%, transparent 50.4%) right / 50%
				100% no-repeat,
			repeating-linear-gradient(90deg, rgb(120 100 60 / 0.03) 0 1px, transparent 1px 4px),
			var(--umschlag);
	}
	/* Briefmarke mit gezähntem Rand. */
	.marke {
		position: absolute;
		top: 12px;
		right: 14px;
		width: 50px;
		height: 60px;
		display: grid;
		place-items: center;
		color: #fff;
		padding: 4px;
		background:
			linear-gradient(var(--m), var(--m)) content-box,
			#ffffff;
		-webkit-mask:
			linear-gradient(#000 0 0) content-box,
			radial-gradient(circle 2.6px, transparent 96%, #000) -4px -4px / 8px 8px round;
		mask:
			linear-gradient(#000 0 0) content-box,
			radial-gradient(circle 2.6px, transparent 96%, #000) -4px -4px / 8px 8px round;
	}
	.marke svg {
		width: 24px;
		height: 24px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	/* Poststempel: Kreis mit Text, Wellenlinien links, knapp über den Rand der Marke, das Bild bleibt frei. */
	.stempel {
		position: absolute;
		top: 30px;
		right: 55px;
		width: 58px;
		height: 58px;
		display: grid;
		place-items: center;
		padding: 6px;
		border: 1.5px solid rgb(40 50 70 / 0.55);
		border-radius: 50%;
		color: rgb(40 50 70 / 0.7);
		font-size: 9px;
		font-weight: 700;
		letter-spacing: 0.06em;
		line-height: 1.1;
		text-align: center;
		text-transform: uppercase;
		rotate: -14deg;
		pointer-events: none;
	}
	.stempel::before {
		content: '';
		position: absolute;
		right: 100%;
		top: 50%;
		width: 34px;
		height: 18px;
		margin-top: -9px;
		background: repeating-linear-gradient(transparent 0 3px, rgb(40 50 70 / 0.4) 3px 4.5px);
		-webkit-mask: radial-gradient(ellipse 18px 8px at 0 50%, #000 98%, transparent) 0 0 / 12px 100%
			repeat-x;
		mask: radial-gradient(ellipse 18px 8px at 0 50%, #000 98%, transparent) 0 0 / 12px 100% repeat-x;
	}
	.stempel.rot {
		border-color: color-mix(in srgb, var(--farbe-wappen-rot) 70%, transparent);
		color: var(--farbe-wappen-rot);
		font-size: 12px;
	}
	.danach-rahmen {
		margin-top: var(--abstand-4);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	@media (max-width: 719px) {
		.wand {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--abstand-4);
			padding: var(--abstand-4) var(--abstand-3);
		}
		.kasten {
			width: 130px;
			justify-self: center;
		}
		.sendung {
			padding-right: 76px;
			min-height: 84px;
		}
		.eilt {
			padding-right: 69px;
		}
		.text strong {
			font-size: 1.12rem;
		}
		.zeilen {
			display: none;
		}
		.postkarte {
			background:
				repeating-linear-gradient(90deg, rgb(120 100 60 / 0.03) 0 1px, transparent 1px 4px),
				var(--umschlag);
		}
		.marke {
			width: 42px;
			height: 50px;
			right: 10px;
		}
		.stempel {
			width: 48px;
			height: 48px;
			right: 44px;
			top: 34px;
			font-size: 8px;
		}
	}
</style>
