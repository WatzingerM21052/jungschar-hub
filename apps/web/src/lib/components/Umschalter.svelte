<script lang="ts" generics="T extends string">
	let {
		optionen,
		wert = $bindable(),
		bezeichnung,
		id,
		beschrieben,
		ungueltig = false
	}: {
		/** `abgesetzt`: mit Trennstrich davor, z. B. „Hinweise“ in den Anfragen (Rework P12c). */
		optionen: { id: T; label: string; abgesetzt?: boolean }[];
		wert: T;
		bezeichnung: string;
		id?: string;
		/** id eines Hilfe- oder Fehlertexts (aria-describedby). */
		beschrieben?: string;
		ungueltig?: boolean;
	} = $props();

	// Eigener Gruppenname je Umschalter, damit gleich benannte Umschalter
	// (z. B. in Seitenleiste und Seite) sich nicht gegenseitig abwählen.
	const uid = $props.id();
	const name = `umschalter-${uid}`;

	/*
	 * Schmal (z. B. vier Reiter bei 390 px) passt die Reihe nicht in die Breite:
	 * Sie scrollt dann waagrecht, statt abgeschnitten zu werden (Brief §8), und
	 * der gewählte Reiter rückt ins Bild, samt dem Innenabstand der Reihe.
	 * Gemessen wird am Bildschirm (getBoundingClientRect), nicht mit
	 * offsetLeft: Das zählte Rand und Innenabstand doppelt, und nach dem
	 * Zurückwechseln blieb der erste Reiter ein Stück abgeschnitten (P9b-Fix).
	 */
	let reihe = $state<HTMLDivElement>();
	$effect(() => {
		void wert;
		const aktiv = reihe?.querySelector<HTMLElement>('label.aktiv');
		if (!reihe || !aktiv || reihe.scrollWidth <= reihe.clientWidth) return;
		const r = reihe.getBoundingClientRect();
		const a = aktiv.getBoundingClientRect();
		const innenLinks = r.left + reihe.clientLeft;
		const innenRechts = innenLinks + reihe.clientWidth;
		const rand = parseFloat(getComputedStyle(reihe).paddingLeft) || 0;
		if (a.left - rand < innenLinks) reihe.scrollLeft += a.left - rand - innenLinks;
		else if (a.right + rand > innenRechts) reihe.scrollLeft += a.right + rand - innenRechts;
	});

	/*
	 * Gleitende Markierung (User 28.11.): Die farbige Fläche des gewählten
	 * Reiters gleitet zum neuen Reiter, statt zu springen. Gemessen an der
	 * Reihe (offsetLeft/offsetWidth); beim ersten Anzeigen und bei
	 * Größenänderungen ohne Gleiten. Ohne JavaScript bleibt die Fläche am
	 * Reiter selbst.
	 */
	let zeiger = $state<{ x: number; w: number } | null>(null);
	let gleitet = $state(false);
	function zeigerMessen() {
		// Über die Position in `optionen`, nicht über `.aktiv`: Die Klasse kann
		// beim Wechsel noch den alten Reiter tragen, wenn dieser Effekt läuft.
		const i = optionen.findIndex((o) => o.id === wert);
		const aktiv = i < 0 ? null : reihe?.querySelectorAll<HTMLElement>('label')[i];
		zeiger = aktiv ? { x: aktiv.offsetLeft, w: aktiv.offsetWidth } : null;
	}
	$effect(() => {
		void wert;
		void optionen;
		zeigerMessen();
	});
	$effect(() => {
		if (!reihe) return;
		const beobachter = new ResizeObserver(() => {
			gleitet = false;
			zeigerMessen();
			randMessen();
			requestAnimationFrame(() => (gleitet = true));
		});
		beobachter.observe(reihe);
		randMessen();
		const t = requestAnimationFrame(() => (gleitet = true));
		return () => {
			beobachter.disconnect();
			cancelAnimationFrame(t);
		};
	});

	/*
	 * D5 (Spez. §3): Läuft die Reihe aus dem Bild, blendet ein Verlauf am Rand
	 * aus, solange es links bzw. rechts mehr gibt. So sieht man am Handy, dass
	 * man wischen kann (z. B. „Aufnehmen“ auf der Gruppenseite). Gemessen wird
	 * beim Scrollen und bei jeder Größenänderung (Beobachter oben); ohne
	 * Überlänge kein Verlauf.
	 */
	let mehrLinks = $state(false);
	let mehrRechts = $state(false);
	function randMessen() {
		if (!reihe) return;
		const ende = reihe.scrollWidth - reihe.clientWidth;
		mehrLinks = ende > 1 && reihe.scrollLeft > 1;
		mehrRechts = ende > 1 && reihe.scrollLeft < ende - 1;
	}
	$effect(() => {
		void optionen.length;
		randMessen();
	});
</script>

<!-- Segment-Umschalter als echte Radio-Gruppe (Tastatur: Pfeiltasten). -->
<div
	bind:this={reihe}
	{id}
	class="umschalter"
	class:mit-zeiger={zeiger}
	class:mehr-links={mehrLinks}
	class:mehr-rechts={mehrRechts}
	onscroll={randMessen}
	role="radiogroup"
	aria-label={bezeichnung}
	aria-describedby={beschrieben}
	aria-invalid={ungueltig ? 'true' : undefined}
>
	{#if zeiger}
		<span
			class="zeiger"
			class:gleitet
			aria-hidden="true"
			style:translate="{zeiger.x}px 0"
			style:width="{zeiger.w}px"
		></span>
	{/if}
	{#each optionen as option (option.id)}
		<label class:aktiv={wert === option.id} class:abgesetzt={option.abgesetzt}>
			<input type="radio" {name} value={option.id} bind:group={wert} />
			{option.label}
		</label>
	{/each}
</div>

<style>
	.umschalter {
		position: relative;
		display: inline-flex;
		max-width: 100%;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		padding: var(--abstand-1);
		gap: 2px;
	}
	/* Verlauf am Rand (D5): nur die Seite, auf der es weitergeht. */
	.umschalter.mehr-rechts {
		mask-image: linear-gradient(to left, transparent, black 40px);
	}
	.umschalter.mehr-links {
		mask-image: linear-gradient(to right, transparent, black 40px);
	}
	.umschalter.mehr-links.mehr-rechts {
		mask-image: linear-gradient(
			to right,
			transparent,
			black 40px,
			black calc(100% - 40px),
			transparent
		);
	}
	label {
		position: relative;
		display: flex;
		align-items: center;
		/* Trefferfläche mindestens 44 px (Designbrief, Rework P1). */
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		font-weight: 700;
		font-size: var(--text-mittel);
		color: var(--text-leise);
		cursor: pointer;
		white-space: nowrap;
		flex-shrink: 0;
	}
	/* Abgesetzte Option: Abstand und ein senkrechter Strich davor (nur Form, kein Status). */
	label.abgesetzt {
		margin-left: calc(var(--abstand-2) + 1px);
	}
	label.abgesetzt::before {
		content: '';
		position: absolute;
		left: calc(-1 * var(--abstand-1) - 2px);
		top: 25%;
		bottom: 25%;
		width: 1px;
		background: var(--farbe-linie);
	}
	label.aktiv {
		background: var(--navigation);
		color: var(--auf-navigation);
	}
	label {
		transition: color 0.2s;
	}
	/* Mit Markierung trägt sie die Farbe, der Reiter nur die Schrift. */
	.mit-zeiger label.aktiv {
		background: transparent;
	}
	.zeiger {
		position: absolute;
		top: var(--abstand-1);
		bottom: var(--abstand-1);
		left: 0;
		border-radius: var(--radius-pille);
		background: var(--navigation);
		pointer-events: none;
	}
	.zeiger.gleitet {
		transition:
			translate 0.28s cubic-bezier(0.3, 0, 0.2, 1),
			width 0.28s cubic-bezier(0.3, 0, 0.2, 1);
	}
	@media (prefers-reduced-motion: reduce) {
		label,
		.zeiger.gleitet {
			transition: none;
		}
	}
	input {
		position: absolute;
		opacity: 0;
		inset: 0;
		margin: 0;
		cursor: pointer;
	}
	label:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		/* Innerhalb des Rands, sonst schneidet die scrollbare Reihe den Ring ab. */
		outline-offset: 1px;
	}
</style>
