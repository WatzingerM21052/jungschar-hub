<script lang="ts">
	import { schultern } from './formen.ts';

	/*
	 * Daheim (Kommt nicht): Die Person geht mit kleinen Schritten zum Haus und
	 * hinein, die Tür schließt sich hinter ihr. Haus nach Lucide „house“.
	 */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="person">
		<circle cx="22" cy="12" r="2.6" />
		<path d={schultern(22, 0.8)} />
	</g>
	<g transform="translate(34 2)">
		<path
			class="haus"
			d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
		/>
		<rect class="tuer" x="9.5" y="13" width="5" height="8" rx="0.8" />
	</g>
</svg>

<style>
	.person circle {
		fill: currentColor;
	}
	.person {
		animation: heim var(--rm-d) linear both;
	}
	@keyframes heim {
		0%,
		6% {
			opacity: 1;
			transform: none;
		}
		16% {
			transform: translate(4px, -0.8px);
		}
		26% {
			transform: translate(8px, 0);
		}
		36% {
			transform: translate(12px, -0.8px);
		}
		46% {
			opacity: 1;
			transform: translate(16px, 0) scale(0.92);
		}
		58%,
		100% {
			opacity: 0;
			transform: translate(19px, 1px) scale(0.75);
		}
	}
	/* Die Tür steht offen (nur Umriss) und schwingt zu (gefüllt). */
	.tuer {
		fill: currentColor;
		transform-origin: left center;
		animation: tuer var(--rm-d) ease-in-out both;
	}
	@keyframes tuer {
		0%,
		52% {
			fill-opacity: 0;
			transform: scaleX(0.35);
		}
		70%,
		100% {
			fill-opacity: 0.85;
			transform: none;
		}
	}
</style>
