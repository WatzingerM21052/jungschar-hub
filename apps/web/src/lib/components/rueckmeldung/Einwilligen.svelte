<script lang="ts">
	/*
	 * Einwilligen: Auf der Linie schreibt sich eine Unterschrift; der Stift
	 * folgt genau der Schrift (gleicher Pfad als `offset-path`) und hebt am
	 * Ende ab.
	 */
	const SCHRIFT =
		'M19 18c2-5 4-9 5.5-7.5S22 18 23.5 17s3-7 5-6-1 6 1 6 3-4 5-4 .5 3 2.5 3 3.5-2 5-3 2 1 3.5 1 4-1.5 6-2.5';
</script>

<svg class="szene" viewBox="0 0 72 28">
	<path class="linie" d="M16 22h40" />
	<path class="schrift" d={SCHRIFT} pathLength="1" />
</svg>
<span class="stift" style:offset-path="path('{SCHRIFT}')">
	<svg viewBox="0 0 24 24">
		<path
			d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"
		/>
	</svg>
</span>

<style>
	.linie {
		stroke-width: 1.2;
		opacity: 0.55;
	}
	.schrift {
		stroke-width: 1.8;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: schreiben var(--rm-d) cubic-bezier(0.45, 0.05, 0.55, 0.95) both;
	}
	@keyframes schreiben {
		0%,
		10% {
			stroke-dashoffset: 1;
		}
		78%,
		100% {
			stroke-dashoffset: 0;
		}
	}
	/* Spitze des Stifts (unten links im Icon) liegt auf der Schrift. */
	.stift {
		position: absolute;
		left: 0;
		top: 0;
		width: 13px;
		height: 13px;
		offset-anchor: 10% 90%;
		offset-rotate: 0deg;
		animation: stift var(--rm-d) cubic-bezier(0.45, 0.05, 0.55, 0.95) both;
	}
	.stift svg {
		display: block;
		width: 100%;
		height: 100%;
		fill: currentColor;
		fill-opacity: 0.3;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}
	@keyframes stift {
		0% {
			offset-distance: 0%;
			opacity: 0;
			translate: 0 -4px;
		}
		10% {
			offset-distance: 0%;
			opacity: 1;
			translate: 0 0;
		}
		78% {
			offset-distance: 100%;
			opacity: 1;
			translate: 0 0;
		}
		100% {
			offset-distance: 100%;
			opacity: 0;
			translate: 3px -6px;
		}
	}
</style>
