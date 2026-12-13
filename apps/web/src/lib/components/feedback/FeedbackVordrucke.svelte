<script lang="ts">
	import { feedbackArten, type FeedbackArt } from '#lib/feedback.ts';
	import FeedbackDanach from './FeedbackDanach.svelte';

	/*
	 * Feedback & Kontakt „Schreibtisch“ (Design-Runde 13.12.): auf dem Tisch im
	 * Leitungsraum liegen drei Vordrucke, eine Postkarte, ein abgerissener
	 * Reparaturzettel und ein Briefbogen. Sie zeigen schon, was im Formular
	 * kommt. Jeder Vordruck ist ein Knopf.
	 */
	let { onoeffnen }: { onoeffnen: (art: FeedbackArt) => void } = $props();
	const art = (a: FeedbackArt) => feedbackArten.find((f) => f.art === a)!;
</script>

<div class="tisch">
	<svg class="stift" viewBox="0 0 200 24" aria-hidden="true">
		<polygon points="0,12 22,5 22,19" fill="#e8c9a0" />
		<polygon points="0,12 7,9.8 7,14.2" fill="#2b2b2b" />
		<rect x="22" y="5" width="150" height="14" fill="#e3a51e" />
		<rect x="22" y="5" width="150" height="4" fill="#f4c64c" />
		<rect x="172" y="4" width="12" height="16" fill="#b9b9b9" />
		<rect x="184" y="4" width="14" height="16" rx="3" fill="#d76a74" />
	</svg>
	<ul class="vordrucke">
		<li>
			<button
				type="button"
				class="vordruck postkarte"
				aria-haspopup="dialog"
				onclick={() => onoeffnen('feedback')}
			>
				<span class="kopf"
					><strong>{art('feedback').titel}</strong><span>{art('feedback').hinweis}</span></span
				>
				<span class="linien" aria-hidden="true"
					><i>Mir gefällt …</i><i>Ich wünsche mir …</i><i></i></span
				>
				<span class="briefmarke" aria-hidden="true"></span>
				<span class="los" aria-hidden="true">Karte schreiben</span>
			</button>
		</li>
		<li>
			<button
				type="button"
				class="vordruck reparatur"
				aria-haspopup="dialog"
				onclick={() => onoeffnen('fehler')}
			>
				<span class="kopf"
					><strong>{art('fehler').titel}</strong><span>{art('fehler').hinweis}</span></span
				>
				<span class="kreuze" aria-hidden="true"
					><i class="x">geht nicht</i><i>sieht falsch aus</i><i>anderes</i></span
				>
				<span class="linien" aria-hidden="true"><i>Wo? …</i><i></i></span>
				<span class="los" aria-hidden="true">Zettel ausfüllen</span>
			</button>
		</li>
		<li>
			<button
				type="button"
				class="vordruck briefbogen"
				aria-haspopup="dialog"
				onclick={() => onoeffnen('kontakt')}
			>
				<span class="briefkopf" aria-hidden="true">An das Team des Jungschar-Hub</span>
				<span class="kopf"
					><strong>{art('kontakt').titel}</strong><span>{art('kontakt').hinweis}</span></span
				>
				<span class="linien" aria-hidden="true"><i>Liebes Team, …</i><i></i><i></i></span>
				<span class="los" aria-hidden="true">Brief schreiben</span>
			</button>
		</li>
	</ul>
</div>

<div class="danach-rahmen"><FeedbackDanach /></div>

<style>
	/* Tischplatte: Eiche mit Maserung und einer helleren Lichtzone. */
	.tisch {
		--holz: #b7834c;
		--holz-dunkel: #7d5329;
		--blatt: #fffdf6;
		--tinte: #1d2b2c;
		--leise: #5b6b6c;
		--linie: #d8cdb4;
		position: relative;
		margin-top: var(--abstand-4);
		padding: 34px var(--abstand-5) var(--abstand-5);
		border-radius: var(--radius-gross);
		background:
			radial-gradient(ellipse at 30% 10%, rgb(255 240 210 / 0.35), transparent 60%),
			repeating-linear-gradient(
				178deg,
				rgb(70 40 10 / 0.07) 0 2px,
				transparent 2px 9px,
				rgb(255 230 190 / 0.05) 9px 11px,
				transparent 11px 23px
			),
			linear-gradient(var(--holz), var(--holz-dunkel));
		box-shadow:
			inset 0 2px 0 rgb(255 255 255 / 0.2),
			0 14px 24px -16px rgb(0 0 0 / 0.5);
	}
	:global(:root[data-modus='dunkel']) .tisch {
		--holz: #5d4026;
		--holz-dunkel: #3a2714;
		--blatt: #ece5d3;
	}
	.stift {
		position: absolute;
		right: 6%;
		bottom: 14px;
		width: 190px;
		height: 23px;
		rotate: -7deg;
		filter: drop-shadow(2px 4px 2px rgb(0 0 0 / 0.35));
	}
	.vordrucke {
		list-style: none;
		margin: 0;
		padding: 0 0 26px;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--abstand-5);
		align-items: start;
	}
	.vordrucke li:nth-child(1) .vordruck {
		rotate: -1.8deg;
	}
	.vordrucke li:nth-child(2) .vordruck {
		rotate: 0.9deg;
		margin-top: 14px;
	}
	.vordrucke li:nth-child(3) .vordruck {
		rotate: -0.6deg;
	}
	.vordruck {
		position: relative;
		width: 100%;
		min-height: 236px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 18px 16px 16px;
		border: 0;
		border-radius: 2px;
		background: var(--blatt);
		color: var(--tinte);
		font: inherit;
		text-align: left;
		cursor: pointer;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.2),
			0 14px 18px -10px rgb(0 0 0 / 0.55);
		transition: box-shadow 0.15s;
	}
	.vordruck:hover {
		box-shadow:
			0 0 0 3px var(--farbe-gelb),
			0 14px 18px -10px rgb(0 0 0 / 0.55);
	}
	.vordruck:focus-visible {
		outline: 3px solid var(--farbe-gelb);
		outline-offset: 3px;
	}
	.kopf {
		display: grid;
		gap: 2px;
	}
	.kopf strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.25rem;
		line-height: 1.2;
	}
	.kopf span {
		font-size: var(--text-klein);
		color: var(--leise);
	}
	.linien {
		display: grid;
		gap: 4px;
	}
	.linien i {
		min-height: 26px;
		border-bottom: 1px solid var(--linie);
		font-family: 'Caveat', 'Segoe Print', cursive;
		font-style: normal;
		font-size: 1.15rem;
		color: #3d5f8f;
	}
	.los {
		margin-top: auto;
		align-self: flex-start;
		padding: 6px 14px;
		border-radius: var(--radius-pille);
		background: #0d4a50;
		color: #fff;
		font-size: var(--text-klein);
		font-weight: 700;
	}
	/* Postkarte: Marke mit Zähnung oben rechts. */
	.postkarte {
		padding-right: 70px;
	}
	.briefmarke {
		position: absolute;
		top: 14px;
		right: 14px;
		width: 42px;
		height: 50px;
		padding: 4px;
		background:
			radial-gradient(circle at 50% 40%, #fdf3d8 0 8px, transparent 9px) content-box,
			linear-gradient(#3c8f84, #1f6b62) content-box,
			#fffdf6;
		-webkit-mask:
			linear-gradient(#000 0 0) content-box,
			radial-gradient(circle 2.4px, transparent 96%, #000) -3.5px -3.5px / 7px 7px round;
		mask:
			linear-gradient(#000 0 0) content-box,
			radial-gradient(circle 2.4px, transparent 96%, #000) -3.5px -3.5px / 7px 7px round;
	}
	/* Reparaturzettel: oben abgerissen, rote Hilfslinien, Ankreuzfelder. */
	.reparatur {
		background:
			repeating-linear-gradient(transparent 0 25px, rgb(184 49 47 / 0.14) 25px 26px), var(--blatt);
		-webkit-mask: radial-gradient(circle 5px at 50% 0, transparent 98%, #000) 0 0 / 13px 100%
			repeat-x;
		mask: radial-gradient(circle 5px at 50% 0, transparent 98%, #000) 0 0 / 13px 100% repeat-x;
		border-top: 6px solid var(--farbe-wappen-rot);
	}
	.reparatur .los {
		background: var(--farbe-wappen-rot);
	}
	.kreuze {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 12px;
		font-size: 0.8rem;
		color: var(--leise);
	}
	.kreuze i {
		font-style: normal;
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.kreuze i::before {
		content: '';
		width: 12px;
		height: 12px;
		border: 1.5px solid var(--tinte);
		border-radius: 2px;
	}
	.kreuze i.x::before {
		background:
			linear-gradient(45deg, transparent 44%, var(--farbe-wappen-rot) 44% 56%, transparent 56%),
			linear-gradient(-45deg, transparent 44%, var(--farbe-wappen-rot) 44% 56%, transparent 56%);
	}
	/* Briefbogen: Kopfzeile mit Linie in Petrol. */
	.briefkopf {
		padding-bottom: 6px;
		border-bottom: 2px solid #0d4a50;
		font-size: 0.68rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--leise);
	}
	.danach-rahmen {
		margin-top: var(--abstand-4);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	@media (max-width: 859px) {
		.vordrucke {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--abstand-4);
		}
		.vordrucke li:nth-child(2) .vordruck {
			margin-top: 0;
		}
		.vordruck {
			min-height: 0;
		}
		.tisch {
			padding: 24px var(--abstand-3) var(--abstand-4);
		}
		.stift {
			width: 140px;
			bottom: 8px;
		}
	}
</style>
