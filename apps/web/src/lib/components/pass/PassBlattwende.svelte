<script lang="ts">
	/*
	 * Umblättern wie bei echtem Papier (User 12.12.): Das Blatt besteht aus
	 * schmalen, ineinander verschachtelten Streifen. Jeder Streifen dreht sich
	 * ein Stück weiter als sein Vorgänger; so biegt sich das Blatt beim
	 * Anheben, wölbt sich in der Mitte der Drehung und legt sich am Ende glatt
	 * auf die andere Seite. Licht und Schatten folgen dem Winkel jedes
	 * Streifens, darunter zieht ein weicher Schatten über die Seite.
	 * Web Animations API, nur `transform` und `opacity`; läuft einmal.
	 * Rein dekorativ; bei reduzierter Bewegung blendet der Aufrufer es aus.
	 */
	let { richtung }: { richtung: 1 | -1 } = $props();

	const STREIFEN = 20;
	const DAUER = 1300;
	let blatt = $state<HTMLDivElement>();

	// Weich anfahren und auslaufen (smootherstep).
	const weich = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

	$effect(() => {
		const el = blatt;
		if (!el) return;
		const s = richtung; // +1 vorwärts (rechte Seite nach links), -1 zurück
		const streifen = [...el.querySelectorAll<HTMLElement>('.streifen')];
		const schritte = 40;
		const laeufe: Animation[] = [];
		// Winkel jedes Streifens gegenüber dem vorigen (verschachtelt = aufsummiert).
		const winkel: number[][] = streifen.map(() => []);
		const kumuliert: number[][] = streifen.map(() => []);
		for (let k = 0; k <= schritte; k++) {
			const t = k / schritte;
			const gesamt = 180 * weich(t);
			// Erst führt die Außenkante (man hebt das Blatt an der Ecke), nach dem
			// Hochstehen hängt sie im Luftzug nach; am Ende liegt alles glatt.
			const biegung = 34 * Math.sin(2 * Math.PI * t) * (1 - t) ** 0.35;
			let vorher = 0;
			for (let i = 0; i < STREIFEN; i++) {
				const a = Math.min(180, Math.max(0, gesamt + biegung * (i / (STREIFEN - 1)) ** 1.6));
				winkel[i].push(a - vorher);
				kumuliert[i].push(a);
				vorher = a;
			}
		}
		streifen.forEach((st, i) => {
			laeufe.push(
				st.animate(
					winkel[i].map((w, k) => ({
						transform: `rotateY(${(-s * w).toFixed(2)}deg)`,
						offset: k / schritte
					})),
					{ duration: DAUER, easing: 'linear', fill: 'forwards' }
				)
			);
			// Licht als eigene Schicht (nicht vererbt): hochkant dunkler, flach hell.
			const licht = st.querySelector<HTMLElement>(':scope > .licht');
			if (licht)
				laeufe.push(
					licht.animate(
						kumuliert[i].map((a, k) => ({
							opacity: (0.22 * Math.abs(Math.sin((a * Math.PI) / 180))).toFixed(3),
							offset: k / schritte
						})),
						{ duration: DAUER, easing: 'linear', fill: 'forwards' }
					)
				);
		});
		// Am Ende verschwindet das Blatt in die liegende Seite.
		laeufe.push(
			el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], {
				duration: DAUER,
				fill: 'forwards'
			})
		);
		return () => laeufe.forEach((a) => a.cancel());
	});
</script>

{#snippet streifen(i: number)}
	<span class="streifen" style:--i={i}>
		<span class="licht"></span>
		{#if i < STREIFEN - 1}{@render streifen(i + 1)}{/if}
	</span>
{/snippet}

<div class={['blattwende', richtung > 0 ? 'vor' : 'zurueck']} aria-hidden="true" bind:this={blatt}>
	{@render streifen(0)}
</div>
<span class={['schatten', richtung > 0 ? 'vor' : 'zurueck']} aria-hidden="true"></span>

<style>
	.blattwende {
		position: absolute;
		z-index: 4;
		top: 12px;
		bottom: 16px;
		width: calc(50% - 16px);
		pointer-events: none;
		transform-style: preserve-3d;
	}
	.blattwende.vor {
		left: 50%;
	}
	.blattwende.zurueck {
		right: 50%;
	}
	/* Erster Streifen am Falz, jeder weitere hängt als Kind am rechten (bzw. linken) Rand. */
	.blattwende > .streifen {
		width: calc(100% / 20 + 0.6px);
	}
	.streifen {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 100%;
		transform-style: preserve-3d;
		background: #fbf6ea;
	}
	.vor .streifen {
		left: 0;
		transform-origin: left center;
	}
	.vor .streifen .streifen {
		left: calc(100% - 0.5px);
	}
	.zurueck .streifen {
		right: 0;
		transform-origin: right center;
	}
	.zurueck .streifen .streifen {
		right: calc(100% - 0.5px);
		left: auto;
	}
	.licht {
		position: absolute;
		inset: 0;
		background: #3a2a10;
		opacity: 0;
		pointer-events: none;
	}
	/* Außenkante mit leichter Rundung. */
	.vor .streifen:not(:has(.streifen)) {
		border-radius: 0 6px 6px 0;
	}
	.zurueck .streifen:not(:has(.streifen)) {
		border-radius: 6px 0 0 6px;
	}

	/* Weicher Schatten unter dem Blatt, zieht mit zum Falz. */
	.schatten {
		position: absolute;
		z-index: 3;
		top: 12px;
		bottom: 16px;
		width: calc(50% - 16px);
		pointer-events: none;
		opacity: 0;
		animation: schatten 1.3s ease-in-out forwards;
	}
	.schatten.vor {
		left: 50%;
		transform-origin: left center;
		background: linear-gradient(90deg, rgb(40 25 5 / 0.3), rgb(40 25 5 / 0.08) 60%, transparent);
	}
	.schatten.zurueck {
		right: 50%;
		transform-origin: right center;
		background: linear-gradient(270deg, rgb(40 25 5 / 0.3), rgb(40 25 5 / 0.08) 60%, transparent);
	}
	@keyframes schatten {
		0% {
			opacity: 0;
			scale: 1 1;
		}
		30% {
			opacity: 1;
			scale: 0.75 1;
		}
		70% {
			opacity: 0.6;
			scale: 0.25 1;
		}
		100% {
			opacity: 0;
			scale: 0 1;
		}
	}
</style>
