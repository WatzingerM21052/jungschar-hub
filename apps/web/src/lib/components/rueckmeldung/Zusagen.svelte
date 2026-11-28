<script lang="ts">
	import { funke, schultern } from './formen.ts';

	/* Zusagen (Kommt, Ich kann): Die Person hebt die Hand – „Ich bin dabei!“ */
</script>

<svg class="szene" viewBox="0 0 72 28">
	<g class="person">
		<circle cx="34" cy="10" r="3" />
		<path d={schultern(34)} />
		<g class="arm">
			<path d="M38.5 17.5V8" />
			<circle cx="38.5" cy="6.6" r="1.5" />
		</g>
	</g>
	<path class="funke" d={funke(47, 4.5, 0.8)} />
</svg>

<style>
	circle {
		fill: currentColor;
	}
	.person {
		transform-origin: center bottom;
		animation: wippen var(--rm-d) ease-out both;
	}
	@keyframes wippen {
		0% {
			opacity: 0;
			transform: translateY(4px);
		}
		18%,
		100% {
			opacity: 1;
			transform: none;
		}
	}
	/* Der Arm dreht um die Schulter von unten nach oben, mit kleinem Überschwung. */
	.arm {
		/* Die Unterkante des Arms ist die Schulter. */
		transform-origin: center bottom;
		animation: heben var(--rm-d) both;
	}
	@keyframes heben {
		0%,
		16% {
			transform: rotate(165deg);
			animation-timing-function: cubic-bezier(0.3, 0, 0.3, 1);
		}
		46% {
			transform: rotate(4deg);
		}
		58% {
			transform: rotate(26deg);
		}
		68% {
			transform: rotate(14deg);
		}
		78%,
		100% {
			transform: rotate(18deg);
		}
	}
	.funke {
		fill: currentColor;
		stroke: none;
		transform-origin: center;
		animation: funkeln var(--rm-d) ease-out both;
	}
	@keyframes funkeln {
		0%,
		44% {
			opacity: 0;
			transform: scale(0);
		}
		60% {
			opacity: 1;
			transform: scale(1.1) rotate(45deg);
		}
		90%,
		100% {
			opacity: 0;
			transform: scale(0.4) rotate(90deg);
		}
	}
</style>
