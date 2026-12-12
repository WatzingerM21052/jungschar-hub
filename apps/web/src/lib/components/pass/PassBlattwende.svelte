<script lang="ts">
	/*
	 * Umblättern wie bei echtem Papier (User 12.12.: „realistischer“). Technik
	 * eines Eselsohrs: Die alte Seite (eine Kopie samt Inhalt) wird an der
	 * unteren Außenecke angehoben; die Ecke wandert in einem flachen Bogen zum
	 * Falz. Die Falzlinie ist die Mittelsenkrechte zwischen Ecke und ihrem
	 * Ziel. Diesseits bleibt die Seite liegen (abgeschnitten), jenseits wird
	 * sie umgeschlagen: die Rückseite (Papier) gespiegelt an der Falzlinie.
	 * Dazu drei Schatten entlang der Falzlinie: Wölbung auf der liegenden
	 * Seite, Glanz und Schattierung auf der Rückseite, Schlagschatten auf der
	 * darunter erscheinenden Seite.
	 *
	 * Vorwärts liegt die neue Seite schon darunter, die Kopie der alten wird
	 * umgeschlagen. Rückwärts läuft es umgekehrt: Die Kopie der neuen Seite
	 * legt sich von links über die Kopie der alten.
	 *
	 * Jedes Bild rechnet `requestAnimationFrame` (Polygon-Ausschnitt und
	 * Spiegelmatrix), läuft einmal (1,25 s) und räumt sich danach weg.
	 * Rein dekorativ (`inert`, `aria-hidden`); bei reduzierter Bewegung legt
	 * der Aufrufer es gar nicht erst an.
	 */
	let {
		richtung,
		alt,
		neu,
		lage,
		onfertig
	}: {
		richtung: 1 | -1;
		/** Kopie der Seite vor dem Blättern. */
		alt: HTMLElement;
		/** Kopie der Seite danach (nur rückwärts nötig). */
		neu?: HTMLElement | null;
		/** Lage der rechten Seite im Heft (px). */
		lage: { links: number; oben: number; breite: number; hoehe: number };
		onfertig: () => void;
	} = $props();

	const DAUER = 1250;

	let unten = $state<HTMLDivElement>();
	let liegt = $state<HTMLDivElement>();
	let inhalt = $state<HTMLDivElement>();
	let lasche = $state<HTMLDivElement>();
	let woelbung = $state<HTMLDivElement>();
	let wurf = $state<HTMLDivElement>();
	let glanz = $state<HTMLDivElement>();

	type P = { x: number; y: number };

	/** Schneidet das Rechteck an der Geraden (Punkt m, Normale n): Teil mit n·(p-m) <= 0 bzw. > 0. */
	function schneiden(w: number, h: number, m: P, n: P, diesseits: boolean): P[] {
		const ecken: P[] = [
			{ x: 0, y: 0 },
			{ x: w, y: 0 },
			{ x: w, y: h },
			{ x: 0, y: h }
		];
		const seite = (p: P) => (p.x - m.x) * n.x + (p.y - m.y) * n.y;
		const drin = (p: P) => (diesseits ? seite(p) <= 0 : seite(p) > 0);
		const aus: P[] = [];
		for (let i = 0; i < 4; i++) {
			const a = ecken[i];
			const b = ecken[(i + 1) % 4];
			const da = seite(a);
			const db = seite(b);
			if (drin(a)) aus.push(a);
			if (da <= 0 !== db <= 0) {
				const t = da / (da - db);
				aus.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
			}
		}
		return aus;
	}
	const poly = (ps: P[]) =>
		ps.length
			? `polygon(${ps.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(',')})`
			: 'polygon(0 0)';
	// Weich anfahren, zügig in der Mitte, sanft ablegen.
	const weich = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

	$effect(() => {
		const w = lage.breite;
		const h = lage.hoehe;
		const els = { unten, liegt, inhalt, lasche, woelbung, wurf, glanz };
		if (!els.liegt || !els.lasche || !els.woelbung || !els.wurf || !els.glanz) return;
		// Kopien einhängen (ohne IDs, nicht bedienbar).
		const einhaengen = (ziel: HTMLElement | undefined, quelle: HTMLElement | null | undefined) => {
			if (!ziel || !quelle) return;
			quelle.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
			quelle.style.margin = '0';
			quelle.style.width = `${w}px`;
			quelle.style.height = `${h}px`;
			quelle.style.minHeight = '0';
			ziel.replaceChildren(quelle);
		};
		const vor = richtung > 0;
		einhaengen(els.inhalt, vor ? alt : neu);
		if (!vor) einhaengen(els.unten, alt);

		const ecke: P = { x: w, y: h };
		let start = 0;
		let rahmen = 0;
		const bild = (jetzt: number) => {
			if (!start) start = jetzt;
			const roh = Math.min(1, (jetzt - start) / DAUER);
			const p = weich(vor ? roh : 1 - roh);
			// Ziel der Ecke: flacher Bogen von der Ecke bis gespiegelt hinter den Falz.
			const ziel: P = {
				x: w - 2 * w * p,
				y: h - Math.sin(Math.PI * p) * h * 0.22
			};
			const mx = (ecke.x + ziel.x) / 2;
			const my = (ecke.y + ziel.y) / 2;
			let nx = ecke.x - ziel.x;
			let ny = ecke.y - ziel.y;
			const len = Math.hypot(nx, ny) || 1;
			nx /= len;
			ny /= len;
			const m = { x: mx, y: my };
			const n = { x: nx, y: ny };
			// Liegender Teil (zum Falz hin) und umgeschlagener Teil.
			const bleibt = schneiden(w, h, m, n, true);
			const weg = schneiden(w, h, m, n, false);
			els.liegt!.style.clipPath = poly(bleibt);
			// Spiegelung an der Falzlinie (Richtung d = Normale um 90° gedreht).
			const dx = -ny;
			const dy = nx;
			const a = 2 * dx * dx - 1;
			const b = 2 * dx * dy;
			const d = 2 * dy * dy - 1;
			const e = mx - (a * mx + b * my);
			const f = my - (b * mx + d * my);
			els.lasche!.style.clipPath = poly(weg);
			els.lasche!.style.transform = `matrix(${a},${b},${b},${d},${e},${f})`;
			// Schatten entlang der Falzlinie: gedrehte Streifen mit Verlauf.
			const winkel = (Math.atan2(dy, dx) * 180) / Math.PI;
			const tiefe = Math.min(1, len / (w * 0.5));
			// Lokal „unten“ zeigt zur liegenden Seite (Falz), „oben“ zur umgeschlagenen.
			const streifen = (el: HTMLElement, breite: number, deckkraft: number, nachOben: boolean) => {
				el.style.transform = `translate(${mx}px, ${my}px) rotate(${winkel}deg)${nachOben ? ' translateY(-100%)' : ''}`;
				el.style.height = `${breite}px`;
				el.style.opacity = String(deckkraft);
			};
			streifen(els.woelbung!, 24 + 46 * tiefe, 0.5 * tiefe + 0.12, false);
			streifen(els.wurf!, 28 + 80 * tiefe, 0.55 * Math.sin(Math.PI * p) + 0.2, true);
			streifen(els.glanz!, 22 + 50 * tiefe, 1, true);
			// Rückseite blendet am Ende (vorwärts) bzw. am Anfang (rückwärts) weich weg.
			els.lasche!.style.opacity = String(Math.min(1, (1 - p) / 0.1));
			if (roh < 1) rahmen = requestAnimationFrame(bild);
			else onfertig();
		};
		rahmen = requestAnimationFrame(bild);
		return () => cancelAnimationFrame(rahmen);
	});
</script>

<div
	class="blattwende"
	aria-hidden="true"
	inert
	style:left="{lage.links}px"
	style:top="{lage.oben}px"
	style:width="{lage.breite}px"
	style:height="{lage.hoehe}px"
>
	<!-- Rückwärts: die alte Seite liegt unten und wird zugedeckt. -->
	<div class="schicht" bind:this={unten}></div>
	<!-- Schlagschatten auf die darunter erscheinende Seite, auf die Seite begrenzt. -->
	<div class="schicht rahmen"><div class="falz wurf" bind:this={wurf}></div></div>
	<!-- Die liegende Seite mit Inhalt, am Falz abgeschnitten, mit Wölbung zur Falzlinie. -->
	<div class="schicht liegt" bind:this={liegt}>
		<div class="schicht" bind:this={inhalt}></div>
		<div class="falz woelbung" bind:this={woelbung}></div>
	</div>
	<!-- Rückseite des Blatts, an der Falzlinie gespiegelt. -->
	<div class="lasche" bind:this={lasche}>
		<div class="falz glanz" bind:this={glanz}></div>
	</div>
</div>

<style>
	.blattwende {
		position: absolute;
		z-index: 4;
		pointer-events: none;
		overflow: visible;
	}
	.schicht {
		position: absolute;
		inset: 0;
	}
	/* Kopien stehen still (keine Einblend-Animationen der Seite). */
	.schicht :global(*) {
		animation: none !important;
		transition: none !important;
	}
	.rahmen,
	.liegt {
		overflow: hidden;
	}
	.lasche {
		position: absolute;
		inset: 0;
		transform-origin: 0 0;
		overflow: hidden;
		/* Rückseite: Papier mit feiner Faser, etwas dunkler als die Vorderseite. */
		background:
			repeating-linear-gradient(0deg, rgb(120 90 40 / 0.025) 0 1px, transparent 1px 3px),
			linear-gradient(135deg, #f4ecda, #ebe0c8);
	}
	/* Falz-Streifen: Oberkante liegt genau auf der Falzlinie. */
	.falz {
		position: absolute;
		left: -2000px;
		top: 0;
		width: 4000px;
		transform-origin: 2000px 0;
		pointer-events: none;
	}
	/* Liegende Seite dunkelt zur Falzlinie hin ab (sie hebt sich dort). */
	.woelbung {
		background: linear-gradient(
			to bottom,
			rgb(50 32 8 / 0.3),
			rgb(50 32 8 / 0.08) 45%,
			transparent
		);
	}
	/* Schlagschatten der Lasche auf die neue Seite, am Falz am dunkelsten. */
	.wurf {
		background: linear-gradient(to top, rgb(30 18 4 / 0.5), rgb(30 18 4 / 0.14) 40%, transparent);
	}
	/* Rückseite: am Falz Schatten, dann Glanz der Wölbung, dann flach. */
	.glanz {
		background: linear-gradient(
			to top,
			rgb(60 40 10 / 0.32),
			rgb(255 250 235 / 0.6) 20%,
			rgb(255 250 235 / 0) 55%,
			rgb(60 40 10 / 0.1)
		);
	}
</style>
