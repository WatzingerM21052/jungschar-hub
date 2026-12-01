<script lang="ts">
	import { feier } from '#lib/feier.svelte.ts';

	/*
	 * Konfetti über der ganzen Seite für die wenigen großen Momente
	 * (`feiern()` aus `#lib/feier.svelte.ts`). Eine feste Ebene, die nichts
	 * abfängt (`pointer-events: none`) und nichts verbreitert (`overflow:
	 * hidden`); nach gut zwei Sekunden ist sie wieder weg. Rein dekorativ.
	 *
	 * Die Teile sind fest verteilt (keine Zufallszahlen), damit es ruhig und
	 * gleichmäßig wirkt: Streifen, Kreise und kleine Sterne in den Farben der
	 * Bildwelt.
	 */
	const TEILE = Array.from({ length: 40 }, (_, i) => ({
		x: (i * 37 + 11) % 100,
		v: (i * 53) % 420,
		d: 1500 + ((i * 71) % 650),
		r: (i * 97) % 360,
		dx: ((i * 29) % 36) - 18,
		form: (['streifen', 'kreis', 'stern'] as const)[i % 3],
		farbe: i % 5
	}));

	let aktiv = $state(0);

	$effect(() => {
		const nr = feier.nr;
		if (!nr) return;
		aktiv = nr;
		const t = setTimeout(() => {
			if (aktiv === nr) aktiv = 0;
		}, 2500);
		return () => clearTimeout(t);
	});
</script>

{#if aktiv}
	{#key aktiv}
		<div class="feier" aria-hidden="true">
			{#each TEILE as t, i (i)}
				<span
					class="teil {t.form} f{t.farbe}"
					style:left="{t.x}%"
					style:--v="{t.v}ms"
					style:--d="{t.d}ms"
					style:--r="{t.r}deg"
					style:--dx="{t.dx}px"
				></span>
			{/each}
		</div>
	{/key}
{/if}

<style>
	.feier {
		position: fixed;
		inset: 0;
		z-index: 200;
		overflow: hidden;
		pointer-events: none;
	}
	.teil {
		position: absolute;
		top: -24px;
		display: block;
		width: 8px;
		height: 8px;
		animation: fallen var(--d) cubic-bezier(0.25, 0.4, 0.45, 1) var(--v) both;
	}
	.streifen {
		width: 6px;
		height: 13px;
		border-radius: 2px;
	}
	.kreis {
		border-radius: 50%;
	}
	.stern {
		width: 11px;
		height: 11px;
		clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
	}
	.f0 {
		background: var(--farbe-gelb);
	}
	.f1 {
		background: var(--erfolg);
	}
	.f2 {
		background: var(--farbe-petrol-500);
	}
	.f3 {
		background: var(--farbe-ocker);
	}
	.f4 {
		background: var(--farbe-kind-1);
	}
	/* Fallen mit leichtem Taumeln, unten ausblenden. */
	@keyframes fallen {
		0% {
			opacity: 0;
			transform: translate(0, 0) rotate(var(--r));
		}
		8% {
			opacity: 1;
		}
		50% {
			transform: translate(var(--dx), 50vh) rotate(calc(var(--r) + 220deg));
		}
		80% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translate(calc(var(--dx) * -0.5), 92vh) rotate(calc(var(--r) + 420deg));
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.feier {
			display: none;
		}
	}
</style>
