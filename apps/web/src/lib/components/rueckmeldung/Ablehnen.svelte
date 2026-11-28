<script lang="ts">
	/*
	 * Ablehnen: Ein Stempel kommt von oben auf die Karte (Anfrage, Vorschlag),
	 * staucht sich beim Aufprall, die Karte zuckt; beim Abheben bleibt der
	 * Abdruck zurück – ein Kreis mit Kreuz, leicht schräg wie echt gestempelt.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="karte">
		<rect class="papier" x="20" y="5" width="26" height="18" rx="2.5" />
		<path d="M24 10h9M24 14h6M24 18h4" />
	</g>
	<g class="abdruck">
		<circle cx="39.5" cy="16" r="4.6" />
		<path d="M37.6 14.1l3.8 3.8M41.4 14.1l-3.8 3.8" />
	</g>
	<g class="stempel">
		<circle class="voll" cx="39.5" cy="2.6" r="2.1" />
		<path class="voll" d="M38.3 4.4h2.4v3.4h-2.4Z" />
		<rect class="voll" x="33.5" y="7.6" width="12" height="3.6" rx="1" />
		<path d="M34.2 12.4h10.6" />
	</g>
</svg>

<style>
	.papier {
		fill: var(--rm-grund);
	}
	.voll {
		fill: currentColor;
		stroke: none;
	}
	.karte {
		transform-origin: center;
		animation: karte var(--rm-d) ease-out both;
	}
	@keyframes karte {
		0% {
			opacity: 0;
			transform: translateY(3px);
		}
		14%,
		36% {
			opacity: 1;
			transform: none;
		}
		40% {
			transform: translateY(0.8px) scale(0.98);
		}
		50%,
		100% {
			transform: none;
		}
	}
	.stempel {
		transform-origin: center bottom;
		animation: stempel var(--rm-d) both;
	}
	/* Holt kurz aus, saust herunter (unten an der Karte), staucht, hebt ab. */
	@keyframes stempel {
		0% {
			opacity: 0;
			transform: translateY(-12px);
		}
		14% {
			opacity: 1;
			transform: translateY(-4px);
		}
		24% {
			transform: translateY(-7px);
			animation-timing-function: cubic-bezier(0.7, 0, 1, 0.6);
		}
		36% {
			transform: translateY(9px);
			animation-timing-function: ease-out;
		}
		42% {
			transform: translateY(9.4px) scale(1.06, 0.8);
		}
		52% {
			transform: translateY(9px);
			animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
		}
		76% {
			opacity: 1;
		}
		92%,
		100% {
			opacity: 0;
			transform: translateY(-12px);
		}
	}
	.abdruck {
		stroke-width: 1.7;
		transform-origin: center;
		animation: abdruck var(--rm-d) ease-out both;
	}
	@keyframes abdruck {
		0%,
		40% {
			opacity: 0;
			transform: rotate(-12deg) scale(1.15);
		}
		48%,
		100% {
			opacity: 1;
			transform: rotate(-12deg) scale(1);
		}
	}
</style>
