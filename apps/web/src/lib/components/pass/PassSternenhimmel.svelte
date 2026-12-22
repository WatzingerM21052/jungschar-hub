<script lang="ts">
	import { asset } from '$app/paths';
	import { onMount, untrack } from 'svelte';
	import { abzeichenBild } from '#lib/bilder.ts';
	import PassAbzeichenDialog from '#lib/components/pass/PassAbzeichenDialog.svelte';
	import PassUmblaettern from '#lib/components/pass/PassUmblaettern.svelte';
	import PassWege from '#lib/components/pass/PassWege.svelte';
	import type { SeitAngaben } from '#lib/meinkind/ausweis.ts';
	import {
		jahrText,
		stempelDatum,
		wessenVon,
		type PassAbzeichen,
		type PassKind
	} from '#lib/pass/blaetter.ts';
	import { blattwahl } from '#lib/pass/blattwahl.svelte.ts';
	import {
		hash,
		himmelAnordnen,
		STERNE_PRO_BILD,
		sternbilderFuer,
		sternLage,
		ZELLE,
		type HimmelZelle
	} from '#lib/pass/sternbilder.ts';
	import { monatJahr } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als Sternenhimmel (User 12.12.): eine Sternkarte über der
	 * nächtlichen Landschaft der Startseite, mit der Maus zu verschieben und zu
	 * zoomen (am Handy waagrecht wischen, mit zwei Fingern zoomen). Jedes
	 * Abzeichen ist ein Stern, acht Sterne ergeben ein Sternbild (Tierkreis,
	 * Abenteuerfiguren, Jungschar-Sternbilder), gefüllt in zeitlicher
	 * Reihenfolge entlang der Linien. Jedes Jungscharjahr ist eine eigene
	 * Himmelsgegend, das aktuelle zuerst. Ein Sternbild ist immer gleich groß:
	 * wenige Abzeichen ergeben einen kleinen Himmel, viele einen großen, beim
	 * Öffnen steht das aktuelle Sternbild in angenehmer Größe in der Mitte.
	 *
	 * Gezeichnet wird auf einer Leinwand (nur, was zu sehen ist), als Knöpfe
	 * im DOM liegen nur die Sterne des gewählten Sternbilds (höchstens acht),
	 * damit es auch mit 100 000 Abzeichen flüssig bleibt. Ohne Zähler.
	 */
	let {
		kind,
		angaben,
		seit,
		abzeichen
	}: {
		kind: PassKind;
		angaben: SeitAngaben;
		seit: string;
		abzeichen: PassAbzeichen[];
	} = $props();

	const uid = $props.id();
	const titelId = `sternenhimmel-${uid}`;
	const hilfeId = `sternenhimmel-hilfe-${uid}`;
	const wessen = $derived(wessenVon(kind.vorname));
	const w = blattwahl(() => abzeichen, STERNE_PRO_BILD);

	const unterzeile = $derived(
		[
			angaben.jungschar
				? `Bei der Jungschar seit ${monatJahr(angaben.jungschar)}`
				: !angaben.minis && `Dabei seit ${monatJahr(seit)}`,
			angaben.minis && `bei den Minis seit ${monatJahr(angaben.minis)}`,
			kind.gruppen
		]
			.filter(Boolean)
			.join(' · ')
			.replace(/^b/, 'B')
	);

	const bilder = $derived(sternbilderFuer(w.blaetter, kind.vorname));
	const himmel = $derived(himmelAnordnen(w.blaetter));
	const zelle = $derived(himmel.zellen[w.index]);
	const bild = $derived(bilder[w.index]);

	// --- Ansicht: Mitte der Karte in Weltkoordinaten und Maßstab ---
	let breite = $state(0);
	let hoehe = $state(0);
	let ansicht = $state({ x: ZELLE.breite / 2, y: ZELLE.hoehe / 2, k: 1 });
	let bewegt = $state(false);
	let greift = $state(false);

	const K_MAX = 1.6;
	/** Gewähltes Sternbild ganz zu sehen, aber nie riesig. */
	const kBild = $derived(
		Math.max(0.2, Math.min(1, (breite - 40) / ZELLE.breite, (hoehe - 150) / ZELLE.hoehe))
	);
	/** Ganz hinaus: der ganze Himmel, aber nie Staub. */
	const kMin = $derived(
		Math.min(
			kBild,
			Math.max(0.04, Math.min(breite / (himmel.breite + 240), hoehe / (himmel.hoehe + 240)))
		)
	);

	const mitteVon = (z: HimmelZelle) => ({
		x: z.x + ZELLE.breite / 2,
		y: z.y + ZELLE.hoehe / 2 - 10
	});
	const zuBild = (x: number, y: number) => ({
		x: (x - ansicht.x) * ansicht.k + breite / 2,
		y: (y - ansicht.y) * ansicht.k + hoehe / 2
	});
	const zuWelt = (sx: number, sy: number) => ({
		x: ansicht.x + (sx - breite / 2) / ansicht.k,
		y: ansicht.y + (sy - hoehe / 2) / ansicht.k
	});

	function begrenzt(v: { x: number; y: number; k: number }) {
		const k = Math.min(K_MAX, Math.max(kMin, v.k));
		const rand = 160;
		return {
			k,
			x: Math.min(himmel.breite + rand, Math.max(-rand, v.x)),
			y: Math.min(himmel.hoehe + rand, Math.max(-rand, v.y))
		};
	}

	// --- Flug zu einem Ziel ---
	/*
	 * Wie bei guten Kartenprogrammen (van Wijk und Nuij, „Smooth and efficient
	 * zooming and panning“): bei weiten Sprüngen erst sanft hinaus, hinübergleiten
	 * und am Ziel wieder hinein, bei kurzen einfach gleiten. Die Dauer richtet
	 * sich nach dem Weg. Während des Flugs blendet das alte Sternbild aus, das
	 * neue ein, Namen erscheinen erst bei der Ankunft. Bei reduzierter Bewegung
	 * sofort. Jede Berührung, jedes Rad und jede Taste bricht den Flug ab.
	 */
	let flug = 0;
	let fliegt = $state(false);
	let hervor = $state({ von: -1, p: 1 });
	function flugEnde() {
		cancelAnimationFrame(flug);
		fliegt = false;
		if (hervor.p !== 1) hervor = { ...hervor, p: 1 };
	}
	function fliege(ziel: { x: number; y: number; k: number }, sanft = true) {
		cancelAnimationFrame(flug);
		const ende = begrenzt(ziel);
		const ruhig =
			typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!sanft || ruhig || !breite) {
			ansicht = ende;
			flugEnde();
			return;
		}
		const rho = 1.35;
		const r2 = rho * rho;
		const w0 = breite / ansicht.k;
		const w1 = breite / ende.k;
		const x0 = ansicht.x;
		const y0 = ansicht.y;
		const dx = ende.x - x0;
		const dy = ende.y - y0;
		const d2 = dx * dx + dy * dy;
		let weg: number;
		let punkt: (s: number) => { x: number; y: number; k: number };
		if (d2 < 1e-6) {
			weg = Math.abs(Math.log(w1 / w0)) / rho;
			punkt = (t) => ({ x: x0, y: y0, k: breite / (w0 * Math.pow(w1 / w0, t)) });
		} else {
			const d1 = Math.sqrt(d2);
			const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d2) / (2 * w0 * r2 * d1);
			const b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d2) / (2 * w1 * r2 * d1);
			const q0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
			const q1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
			weg = (q1 - q0) / rho;
			const c0 = Math.cosh(q0);
			punkt = (t) => {
				const sr = t * weg * rho + q0;
				const u = (w0 / (r2 * d1)) * (c0 * Math.tanh(sr) - Math.sinh(q0));
				return { x: x0 + u * dx, y: y0 + u * dy, k: breite / ((w0 * c0) / Math.cosh(sr)) };
			};
		}
		const dauer = Math.min(1500, Math.max(480, weg * 620));
		const t0 = performance.now();
		fliegt = true;
		const schritt = (t: number) => {
			const p = Math.min(1, (t - t0) / dauer);
			// Sanft an- und auslaufen (wie ein Kameraschwenk).
			const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
			ansicht = p < 1 ? punkt(e) : ende;
			hervor = { ...hervor, p: Math.min(1, e * 1.25) };
			if (p < 1) flug = requestAnimationFrame(schritt);
			else flugEnde();
		};
		flug = requestAnimationFrame(schritt);
	}
	const zumBild = (sanft = true) => zelle && fliege({ ...mitteVon(zelle), k: kBild }, sanft);
	function ganzerHimmel() {
		bewegt = true;
		fliege({ x: himmel.breite / 2, y: himmel.hoehe / 2, k: kMin });
	}

	/*
	 * Gewähltes Sternbild wechselt (Blättern, Suche, Jahr, Antippen): hinfliegen.
	 * Nur davon abhängig, nicht von Ansicht oder Größe, sonst springt die Karte
	 * beim Verschieben zurück (User 12.12.: „nicht buggy beim Umherbewegen“).
	 */
	const bereit = $derived(breite > 0 && hoehe > 0);
	let ersterFlug = true;
	let letztes = -1;
	$effect(() => {
		void w.index;
		void himmel;
		if (!bereit) return;
		untrack(() => {
			hervor = { von: letztes, p: ersterFlug ? 1 : 0 };
			letztes = w.index;
			zumBild(!ersterFlug);
			ersterFlug = false;
		});
	});

	function zoomUm(sx: number, sy: number, faktor: number) {
		flugEnde();
		bewegt = true;
		const vorher = zuWelt(sx, sy);
		const k = Math.min(K_MAX, Math.max(kMin, ansicht.k * faktor));
		ansicht = begrenzt({
			k,
			x: vorher.x - (sx - breite / 2) / k,
			y: vorher.y - (sy - hoehe / 2) / k
		});
	}
	function schiebe(dx: number, dy: number) {
		flugEnde();
		ansicht = begrenzt({
			...ansicht,
			x: ansicht.x - dx / ansicht.k,
			y: ansicht.y - dy / ansicht.k
		});
	}

	// --- Zeiger: ziehen, zwei Finger zoomen; Ziehen löst nie einen Klick aus ---
	let karte: HTMLDivElement | undefined = $state();
	// Bewusst nicht reaktiv: Zeigerlagen ändern sich bei jeder Bewegung.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const zeiger = new Map<number, { x: number; y: number }>();
	let gezogen = false;
	let weg = 0;
	let abstand = 0;

	function lage(e: PointerEvent) {
		const r = karte!.getBoundingClientRect();
		return { x: e.clientX - r.left, y: e.clientY - r.top };
	}
	function runter(e: PointerEvent) {
		if (e.button !== 0 && e.pointerType === 'mouse') return;
		flugEnde();
		zeiger.set(e.pointerId, lage(e));
		greift = true;
		if (zeiger.size === 1) {
			gezogen = false;
			weg = 0;
		}
		if (zeiger.size === 2) {
			const [a, b] = [...zeiger.values()];
			abstand = Math.hypot(a.x - b.x, a.y - b.y);
		}
	}
	function ziehen(e: PointerEvent) {
		const alt = zeiger.get(e.pointerId);
		if (!alt) return;
		const neu = lage(e);
		if (zeiger.size === 1) {
			const dx = neu.x - alt.x;
			const dy = neu.y - alt.y;
			weg += Math.abs(dx) + Math.abs(dy);
			if (!gezogen && weg > 6) {
				gezogen = true;
				bewegt = true;
				karte!.setPointerCapture(e.pointerId);
			}
			if (gezogen) schiebe(dx, dy);
			zeiger.set(e.pointerId, neu);
			return;
		}
		const [aId, bId] = [...zeiger.keys()];
		const a0 = zeiger.get(aId)!;
		const b0 = zeiger.get(bId)!;
		zeiger.set(e.pointerId, neu);
		const a1 = zeiger.get(aId)!;
		const b1 = zeiger.get(bId)!;
		const neuAbstand = Math.hypot(a1.x - b1.x, a1.y - b1.y);
		const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 };
		const m1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 };
		gezogen = true;
		bewegt = true;
		schiebe(m1.x - m0.x, m1.y - m0.y);
		if (abstand > 0) zoomUm(m1.x, m1.y, neuAbstand / abstand);
		abstand = neuAbstand;
	}
	function hoch(e: PointerEvent) {
		zeiger.delete(e.pointerId);
		greift = zeiger.size > 0;
		if (zeiger.size < 2) abstand = 0;
	}
	function klickAbfangen(e: MouseEvent) {
		if (gezogen) {
			e.stopPropagation();
			e.preventDefault();
			gezogen = false;
		}
	}
	/** Klick ins Leere: Sternbild an dieser Stelle wählen. */
	function klickHimmel(e: MouseEvent) {
		if (e.target !== leinwand) return;
		const r = karte!.getBoundingClientRect();
		const p = zuWelt(e.clientX - r.left, e.clientY - r.top);
		const treffer = himmel.zellen.find(
			(z) => p.x >= z.x && p.x < z.x + ZELLE.breite && p.y >= z.y && p.y < z.y + ZELLE.hoehe
		);
		if (treffer && treffer.index !== w.index) w.gehe(treffer.index);
	}
	function taste(e: KeyboardEvent) {
		if (e.target !== karte) return;
		const schrittweite = 70;
		const tasten: Record<string, () => void> = {
			ArrowLeft: () => schiebe(schrittweite, 0),
			ArrowRight: () => schiebe(-schrittweite, 0),
			ArrowUp: () => schiebe(0, schrittweite),
			ArrowDown: () => schiebe(0, -schrittweite),
			'+': () => zoomUm(breite / 2, hoehe / 2, 1.25),
			'=': () => zoomUm(breite / 2, hoehe / 2, 1.25),
			'-': () => zoomUm(breite / 2, hoehe / 2, 0.8),
			Home: () => zumBild(),
			'0': () => zumBild()
		};
		const tun = tasten[e.key];
		if (!tun) return;
		e.preventDefault();
		bewegt = true;
		tun();
	}

	onMount(() => {
		const rad = (e: WheelEvent) => {
			e.preventDefault();
			bewegt = true;
			const r = karte!.getBoundingClientRect();
			const delta = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
			zoomUm(e.clientX - r.left, e.clientY - r.top, Math.exp(-delta * 0.0016));
		};
		karte!.addEventListener('wheel', rad, { passive: false });
		return () => {
			karte?.removeEventListener('wheel', rad);
			cancelAnimationFrame(flug);
			cancelAnimationFrame(malen);
		};
	});

	// --- Leinwand: Hintergrundsterne, Jahresgegenden, alle sichtbaren Sternbilder ---
	let leinwand: HTMLCanvasElement | undefined = $state();
	let malen = 0;
	// Bewusst nicht reaktiv: nur ein Zwischenspeicher, neu gemalt wird über onload.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const bildCache = new Map<string, HTMLImageElement>();
	function bildVon(motiv: string) {
		let img = bildCache.get(motiv);
		if (!img) {
			img = new Image();
			img.src = asset(abzeichenBild(motiv));
			img.onload = () => neuMalen();
			bildCache.set(motiv, img);
		}
		return img.complete && img.naturalWidth ? img : null;
	}
	function neuMalen() {
		cancelAnimationFrame(malen);
		malen = requestAnimationFrame(zeichnen);
	}
	$effect(() => {
		void ansicht;
		void breite;
		void hoehe;
		void himmel;
		void bilder;
		void w.index;
		void hervor;
		void fliegt;
		neuMalen();
	});

	const FARBE_LINIE_LEER = 'rgba(185, 198, 230, 0.16)';

	function zeichnen() {
		const c = leinwand;
		if (!c || !breite || !hoehe) return;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		if (c.width !== Math.round(breite * dpr) || c.height !== Math.round(hoehe * dpr)) {
			c.width = Math.round(breite * dpr);
			c.height = Math.round(hoehe * dpr);
		}
		const g = c.getContext('2d');
		if (!g) return;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.clearRect(0, 0, breite, hoehe);
		const { k } = ansicht;

		// Ferne Sterne: fest verteilt, ziehen langsamer mit (Tiefe).
		const kachel = 220;
		const ox = ansicht.x * k * 0.22;
		const oy = ansicht.y * k * 0.22;
		const tx0 = Math.floor(ox / kachel) - 1;
		const ty0 = Math.floor(oy / kachel) - 1;
		for (let tx = tx0; tx <= tx0 + Math.ceil(breite / kachel) + 2; tx++) {
			for (let ty = ty0; ty <= ty0 + Math.ceil(hoehe / kachel) + 2; ty++) {
				for (let i = 0; i < 9; i++) {
					const h = hash(`${tx}/${ty}/${i}`);
					const x = tx * kachel + (h % kachel) - ox;
					const y = ty * kachel + ((h >>> 9) % kachel) - oy;
					const r = 0.35 + ((h >>> 18) % 10) / 10;
					const a = 0.25 + ((h >>> 22) % 50) / 100;
					const ton = (h >>> 28) % 8;
					g.fillStyle =
						ton === 0
							? `rgba(255, 214, 170, ${a})`
							: ton === 1
								? `rgba(170, 200, 255, ${a})`
								: `rgba(234, 240, 255, ${a})`;
					g.beginPath();
					g.arc(x, y, r, 0, Math.PI * 2);
					g.fill();
				}
			}
		}

		// Sichtbarer Ausschnitt in Weltkoordinaten (mit Rand).
		const links = ansicht.x - breite / 2 / k - ZELLE.breite;
		const rechts = ansicht.x + breite / 2 / k;
		const oben = ansicht.y - hoehe / 2 / k - ZELLE.hoehe;
		const unten = ansicht.y + hoehe / 2 / k;

		// Jahresgegenden: zarter Nebel und der Name des Jahres.
		for (const j of himmel.jahre) {
			if (j.x + j.breite < links || j.x > rechts + ZELLE.breite) continue;
			const a = zuBild(j.x, j.y + 130);
			const b = zuBild(j.x + j.breite, j.y + j.hoehe);
			const mx = (a.x + b.x) / 2;
			const my = (a.y + b.y) / 2;
			const rad = Math.max(b.x - a.x, b.y - a.y) * 0.6;
			const nebel = g.createRadialGradient(mx, my, 0, mx, my, rad);
			const aktuell = j.jahr === w.blatt.jahr;
			nebel.addColorStop(0, aktuell ? 'rgba(120, 150, 255, 0.10)' : 'rgba(120, 150, 255, 0.06)');
			nebel.addColorStop(1, 'rgba(120, 150, 255, 0)');
			g.fillStyle = nebel;
			g.fillRect(mx - rad, my - rad, rad * 2, rad * 2);
			const kopf = zuBild(j.x + j.breite / 2, j.y + 64);
			g.font = `700 ${k > 0.25 ? 13 : 11}px system-ui, sans-serif`;
			g.textAlign = 'center';
			g.fillStyle = aktuell ? 'rgba(244, 207, 106, 0.95)' : 'rgba(185, 198, 230, 0.75)';
			// Langer Name, wenn Platz ist, sonst nur das Jahr, sonst gar nichts.
			const platz = b.x - a.x;
			const lang = `JUNGSCHARJAHR ${jahrText(j.jahr)}`.split('').join(' ');
			const kurz = jahrText(j.jahr);
			const text =
				g.measureText(lang).width < platz - 12
					? lang
					: g.measureText(kurz).width < platz + 40
						? kurz
						: '';
			if (text) {
				// Ragt die Gegend über den Rand, rückt der Name in den sichtbaren Teil.
				const halb = g.measureText(text).width / 2;
				const lo = Math.max(a.x + halb, halb + 12);
				const hi = Math.min(b.x - halb, breite - halb - 12);
				const x = lo <= hi ? Math.min(Math.max(kopf.x, lo), hi) : kopf.x;
				g.fillText(text, x, kopf.y);
			}
		}

		const zellPixel = ZELLE.breite * k;
		const mitBildern = zellPixel > 300;
		const mitNamen = zellPixel > 90;
		for (const z of himmel.zellen) {
			if (z.x < links || z.x > rechts || z.y < oben || z.y > unten) continue;
			const blatt = w.blaetter[z.index];
			const sb = bilder[z.index];
			const gewaehlt = z.index === w.index;
			// Hervorhebung blendet beim Wechsel vom alten zum neuen Sternbild über.
			const glanz = gewaehlt ? hervor.p : z.index === hervor.von ? 1 - hervor.p : 0;
			const n = blatt.abzeichen.length;
			const punkte = sb.punkte.map((p) => {
				const l = sternLage(z, p);
				return zuBild(l.x, l.y);
			});
			// Linien: zwischen gefüllten Sternen golden, sonst zart gestrichelt.
			g.lineWidth = 1.1 + 0.5 * glanz;
			for (const [a, b] of sb.linien) {
				const voll = a < n && b < n;
				g.strokeStyle = voll ? `rgba(244, 207, 106, ${0.5 + 0.22 * glanz})` : FARBE_LINIE_LEER;
				g.setLineDash(voll ? [] : [3, 5]);
				g.beginPath();
				g.moveTo(punkte[a].x, punkte[a].y);
				g.lineTo(punkte[b].x, punkte[b].y);
				g.stroke();
			}
			g.setLineDash([]);
			// Sterne
			punkte.forEach((p, i) => {
				if (i >= n) {
					g.fillStyle = 'rgba(185, 198, 230, 0.35)';
					g.beginPath();
					g.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
					g.fill();
					return;
				}
				// Weit draußen: schlichte Punkte statt Verläufe (spart Rechenzeit, sieht gleich aus).
				if (zellPixel < 80) {
					g.fillStyle = 'rgba(255, 243, 196, 0.22)';
					g.beginPath();
					g.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
					g.fill();
					g.fillStyle = '#fff8e0';
					g.beginPath();
					g.arc(p.x, p.y, 1.3, 0, Math.PI * 2);
					g.fill();
					return;
				}
				const r = Math.max(6, Math.min(30, zellPixel * 0.06));
				const glanz = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 1.6);
				glanz.addColorStop(0, 'rgba(255, 243, 196, 0.55)');
				glanz.addColorStop(0.35, 'rgba(255, 243, 196, 0.14)');
				glanz.addColorStop(1, 'rgba(255, 243, 196, 0)');
				g.fillStyle = glanz;
				g.fillRect(p.x - r * 1.6, p.y - r * 1.6, r * 3.2, r * 3.2);
				const a = blatt.abzeichen[i];
				// Im Flug malt die Leinwand auch das neue Sternbild, die Knöpfe blenden erst bei der Ankunft ein.
				const img = mitBildern && (!gewaehlt || fliegt) ? bildVon(a.motiv ?? a.id) : null;
				if (img) {
					const d = 30;
					g.save();
					g.globalAlpha = 0.9;
					g.beginPath();
					g.arc(p.x, p.y, d / 2, 0, Math.PI * 2);
					g.clip();
					g.drawImage(img, p.x - d / 2, p.y - d / 2, d, d);
					g.restore();
				} else if (!gewaehlt || !mitBildern || fliegt) {
					g.fillStyle = '#fff8e0';
					g.beginPath();
					g.arc(p.x, p.y, zellPixel > 120 ? 2.4 : 1.6, 0, Math.PI * 2);
					g.fill();
				}
			});
			// Name unter dem Sternbild, wie auf einer Sternkarte
			if (mitNamen && (!gewaehlt || fliegt)) {
				const fuss = zuBild(z.x + ZELLE.breite / 2, z.y + ZELLE.hoehe - 34);
				g.font = '600 11px system-ui, sans-serif';
				g.textAlign = 'center';
				g.fillStyle = 'rgba(214, 222, 245, 0.6)';
				g.fillText(sb.name.toUpperCase().split('').join(' '), fuss.x, fuss.y);
			}
		}
	}

	// --- Sterne des gewählten Sternbilds als Knöpfe ---
	const zellPx = $derived(ZELLE.breite * ansicht.k);
	const knopfModus = $derived(zellPx > 380 ? 'voll' : zellPx > 300 ? 'bild' : 'punkt');
	const sterne = $derived(
		zelle && bild
			? w.blatt.abzeichen.map((a, i) => {
					const l = sternLage(zelle, bild.punkte[i]);
					return { a, i, ...zuBild(l.x, l.y) };
				})
			: []
	);
	const freiLage = $derived.by(() => {
		if (!zelle || !bild || !w.blatt.frei) return null;
		const i = Math.min(w.blatt.abzeichen.length, STERNE_PRO_BILD - 1);
		const l = sternLage(zelle, bild.punkte[i]);
		return zuBild(l.x, l.y);
	});
	const namensLage = $derived(
		zelle ? zuBild(zelle.x + ZELLE.breite / 2, zelle.y + ZELLE.hoehe - 30) : { x: 0, y: 0 }
	);

	let grob = $state(false);
	onMount(() => {
		grob = matchMedia('(pointer: coarse)').matches;
	});
</script>

<section class="sternenhimmel" aria-labelledby={titelId}>
	<div class="lager">
		<div class="brett">
			<div class="leiste">
				<PassWege
					blaetter={w.blaetter}
					index={w.index}
					{abzeichen}
					filter={w.filter}
					{wessen}
					wort="Sternbild"
					ton="holz"
					onfilter={w.filterSetzen}
					ongehe={w.gehe}
					onfinden={w.finden}
				/>
			</div>

			<div class="himmel">
				<header class="kopf">
					<h2 id={titelId}>{wessen} Sternenhimmel</h2>
					<p>{unterzeile}</p>
				</header>

				<!-- Karte: Ziehen, Rad und Pfeiltasten verschieben; alles auch über die Knöpfe erreichbar. -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
				<div
					class="karte"
					class:greift
					bind:this={karte}
					bind:clientWidth={breite}
					bind:clientHeight={hoehe}
					role="group"
					aria-label="Sternkarte"
					aria-describedby={hilfeId}
					tabindex="0"
					onpointerdown={runter}
					onpointermove={ziehen}
					onpointerup={hoch}
					onpointercancel={hoch}
					onclickcapture={klickAbfangen}
					onclick={klickHimmel}
					onkeydown={taste}
				>
					<canvas bind:this={leinwand} aria-hidden="true"></canvas>

					{#if bild && zelle}
						<p
							class="bildname"
							class:fliegt
							class:klein={knopfModus === 'punkt'}
							style:left="{namensLage.x}px"
							style:top="{namensLage.y}px"
						>
							<span class="name">{bild.name}</span>
							<span class="wann"
								>{jahrText(w.blatt.jahr)}{#if w.blatt.imJahr > 1}
									· {w.blatt.nr + 1} von {w.blatt.imJahr}{/if}</span
							>
						</p>
					{/if}

					<ol class="sterne {knopfModus}" class:fliegt>
						{#each sterne as s (s.a.id)}
							<li style:left="{s.x}px" style:top="{s.y}px" style:--i={s.i}>
								<button type="button" class="stern" onclick={() => w.waehle(s.a.id)}>
									<span class="licht" aria-hidden="true"></span>
									<img
										src={asset(abzeichenBild(s.a.motiv ?? s.a.id))}
										alt=""
										width="48"
										height="48"
										draggable="false"
									/>
									<span class="schrift">
										<strong
											>{s.a.titel}{#if w.istNeu(s.a)}<span class="unsichtbar">, neu</span
												>{/if}</strong
										>
										<span>{stempelDatum(s.a.datum)}</span>
									</span>
									{#if w.istNeu(s.a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
								</button>
							</li>
						{/each}
						{#if freiLage}
							<li
								class="frei"
								title="Noch frei für den nächsten Stern"
								style:left="{freiLage.x}px"
								style:top="{freiLage.y}px"
							>
								<span class="leer" aria-hidden="true"></span>
								<span class="schrift">
									<strong>noch frei</strong>
									<span>der {abzeichen.length ? 'nächste' : 'erste'} Stern</span>
								</span>
							</li>
						{/if}
					</ol>

					<p id={hilfeId} class="hilfe" class:weg={bewegt}>
						{grob
							? 'Waagrecht wischen zum Verschieben, mit zwei Fingern zoomen'
							: 'Ziehen zum Verschieben, Mausrad zum Zoomen, Sterne antippen'}
					</p>

					<div class="steuer">
						<button
							type="button"
							aria-label="Näher heran"
							title="Näher heran"
							onclick={() => zoomUm(breite / 2, hoehe / 2, 1.4)}
							disabled={ansicht.k >= K_MAX - 0.001}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
						</button>
						<button
							type="button"
							aria-label="Weiter weg"
							title="Weiter weg"
							onclick={() => zoomUm(breite / 2, hoehe / 2, 1 / 1.4)}
							disabled={ansicht.k <= kMin + 0.001}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
						</button>
						<span class="trenner" aria-hidden="true"></span>
						<button
							type="button"
							aria-label="Zum gewählten Sternbild"
							title="Zum gewählten Sternbild"
							onclick={() => zumBild()}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true"
								><circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="1.6" /><path
									d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"
								/></svg
							>
						</button>
						<button
							type="button"
							aria-label="Ganzen Himmel zeigen"
							title="Ganzen Himmel zeigen"
							onclick={ganzerHimmel}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true"
								><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg
							>
						</button>
					</div>
				</div>
			</div>

			<div class="fuss" hidden={w.blaetter.length < 2}>
				<PassUmblaettern
					blaetter={w.blaetter}
					index={w.index}
					was="Durch die Sternbilder blättern"
					ton="hell"
					wort="Sternbild"
					ongehe={w.gehe}
				/>
			</div>
		</div>
	</div>

	<PassAbzeichenDialog
		abzeichen={w.gewaehlt}
		neu={w.istNeu(w.gewaehlt)}
		onschliessen={() => w.waehle(null)}
		onvorher={w.vorher}
		onnachher={w.nachher}
	/>
</section>

<style>
	.sternenhimmel {
		container: sternenhimmel / inline-size;
		flex: 1;
		display: flex;
		flex-direction: column;
		--gold: #f4cf6a;
		--leise: #b9c6e6;
	}
	.lager {
		position: relative;
		flex: 1;
		display: flex;
		justify-content: center;
		align-items: flex-start;
		/* Unten bleibt der Lagerplatz der nächtlichen Landschaft frei. */
		padding: 4px clamp(8px, 2vw, 32px) 260px;
	}
	.brett {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: clamp(10px, 1.4vw, 16px);
		width: 100%;
	}
	.leiste {
		width: min(100%, 1240px);
	}

	/* Kein Kasten: ein Ausschnitt des Nachthimmels, der weich in die Landschaft übergeht. */
	.himmel {
		position: relative;
		width: 100%;
		color: #eef2ff;
	}
	.kopf {
		padding: 6px clamp(16px, 3cqi, 40px) 0;
		text-align: center;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(26px, 3.2cqi, 40px);
		line-height: 1.1;
		color: #fff;
		text-shadow:
			0 0 18px rgb(159 182 255 / 0.35),
			0 2px 8px rgb(0 0 0 / 0.5);
	}
	.kopf p {
		margin: 4px 0 0;
		font-size: var(--text-mittel);
		color: var(--leise);
		text-shadow: 0 1px 4px rgb(0 0 0 / 0.6);
	}

	.karte {
		position: relative;
		height: clamp(520px, 74vh, 760px);
		overflow: hidden;
		border-radius: 28px;
		/* Nur waagrecht übernimmt die Karte, senkrecht scrollt die Seite weiter. */
		touch-action: pan-y;
		cursor: grab;
		user-select: none;
		-webkit-user-select: none;
		/* Ein dunkler Himmelsfleck, der zu allen Rändern hin ganz ausläuft. */
		background: radial-gradient(
			closest-side,
			rgb(9 18 44 / 0.5) 0%,
			rgb(9 18 44 / 0.36) 55%,
			rgb(9 18 44 / 0.12) 85%,
			rgb(9 18 44 / 0) 100%
		);
	}
	.karte.greift {
		cursor: grabbing;
	}
	.karte:focus-visible {
		outline: 3px solid var(--gold);
		outline-offset: 3px;
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		/* Ränder laufen weich aus, damit die Karte im Nachthimmel aufgeht. */
		mask-image:
			linear-gradient(to right, transparent, #000 9%, #000 91%, transparent),
			linear-gradient(to bottom, transparent, #000 7%, #000 90%, transparent);
		mask-composite: intersect;
	}

	.bildname {
		position: absolute;
		z-index: 1;
		display: grid;
		justify-items: center;
		gap: 2px;
		margin: 0;
		translate: -50% 0;
		white-space: nowrap;
		pointer-events: none;
	}
	/* Knöpfe und Name erscheinen erst bei der Ankunft, weich eingeblendet. */
	.sterne,
	.bildname {
		transition: opacity 0.38s ease-out;
	}
	.sterne.fliegt,
	.bildname.fliegt {
		opacity: 0;
		transition: opacity 0.12s;
		pointer-events: none;
	}
	.sterne.fliegt li {
		pointer-events: none;
	}
	.bildname .name {
		font-family: var(--schrift-anzeige);
		font-size: var(--text-h2);
		color: var(--gold);
		letter-spacing: 0.04em;
		text-shadow: 0 0 14px rgb(244 207 106 / 0.35);
	}
	.bildname .wann {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.14em;
		color: var(--leise);
	}
	.bildname.klein .name {
		font-size: var(--text-lesen);
	}

	.sterne {
		position: absolute;
		inset: 0;
		z-index: 2;
		list-style: none;
		margin: 0;
		padding: 0;
		pointer-events: none;
	}
	.sterne li {
		position: absolute;
		translate: -50% -24px;
		pointer-events: auto;
	}
	.stern {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		width: 120px;
		padding: 0 2px 4px;
		border: 0;
		border-radius: 14px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
		transition: background-color 0.2s;
	}
	.stern:hover {
		background: rgb(255 255 255 / 0.07);
	}
	.stern:focus-visible {
		outline: 3px solid var(--gold);
		outline-offset: 2px;
	}
	.licht {
		position: absolute;
		top: 24px;
		left: 50%;
		width: 110px;
		height: 110px;
		translate: -50% -50%;
		background:
			radial-gradient(
				circle,
				rgb(255 243 196 / 0.5) 0 10%,
				rgb(255 243 196 / 0.1) 30%,
				transparent 60%
			),
			linear-gradient(90deg, transparent 48%, rgb(255 243 196 / 0.4) 50%, transparent 52%),
			linear-gradient(0deg, transparent 48%, rgb(255 243 196 / 0.4) 50%, transparent 52%);
		mask: radial-gradient(circle, #000 18%, transparent 68%);
		pointer-events: none;
	}
	.stern img {
		position: relative;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		filter: drop-shadow(0 0 10px rgb(255 243 196 / 0.55));
		-webkit-user-drag: none;
	}
	.schrift {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}
	.schrift strong {
		font-size: var(--text-klein);
		line-height: 1.2;
		color: #fff;
		overflow-wrap: anywhere;
		text-shadow: 0 1px 4px rgb(0 0 0 / 0.7);
	}
	.schrift > span {
		margin-top: 1px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.1em;
		color: var(--leise);
	}
	.neu-marke {
		position: absolute;
		top: -8px;
		right: 14px;
		padding: 2px 8px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: #15282a;
		font-size: var(--text-etikett);
		font-weight: 700;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.4);
	}
	/* Weiter weg: erst ohne Schrift, dann nur leuchtende Punkte (Schrift bleibt für Vorleser). */
	.sterne.bild .schrift,
	.sterne.punkt .schrift {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.sterne.punkt li {
		translate: -50% -50%;
	}
	.sterne.punkt .stern {
		width: 30px;
		height: 30px;
		padding: 0;
		border-radius: 50%;
	}
	.sterne.punkt .stern img {
		width: 12px;
		height: 12px;
		margin-top: 9px;
		opacity: 0;
	}
	.sterne.punkt .licht {
		top: 15px;
		width: 44px;
		height: 44px;
	}
	.sterne.punkt .neu-marke {
		display: none;
	}
	.frei {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		width: 120px;
	}
	.leer {
		width: 40px;
		height: 40px;
		margin-top: 4px;
		border-radius: 50%;
		border: 1.5px dashed rgb(185 198 230 / 0.55);
	}
	/* Nur der gestrichelte Platz ist zu sehen; der Text bleibt für Vorleser. */
	.frei .schrift {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.sterne.bild .frei .schrift,
	.sterne.punkt .frei .schrift {
		position: absolute;
	}
	.sterne.punkt .frei {
		translate: -50% -50%;
		width: 24px;
	}
	.sterne.punkt .leer {
		width: 14px;
		height: 14px;
		margin: 0;
	}

	.hilfe {
		position: absolute;
		z-index: 3;
		left: 50%;
		bottom: 18px;
		max-width: calc(100% - 140px);
		margin: 0;
		padding: 6px 14px;
		translate: -50% 0;
		border-radius: var(--radius-pille);
		background: rgb(9 18 44 / 0.7);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.12);
		color: var(--leise);
		font-size: var(--text-klein);
		text-align: center;
		pointer-events: none;
		transition: opacity 0.6s;
	}
	.hilfe.weg {
		opacity: 0;
	}

	.steuer {
		position: absolute;
		z-index: 3;
		right: 16px;
		bottom: 16px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 4px;
		border-radius: 16px;
		background: rgb(9 18 44 / 0.72);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.14),
			0 8px 20px -10px rgb(0 0 0 / 0.6);
		backdrop-filter: blur(6px);
	}
	.steuer button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 12px;
		background: transparent;
		color: #eef2ff;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.steuer button:hover:not(:disabled) {
		background: rgb(255 255 255 / 0.1);
	}
	.steuer button:focus-visible {
		outline: 3px solid var(--gold);
		outline-offset: -3px;
	}
	.steuer button:disabled {
		opacity: 0.35;
		cursor: default;
	}
	.steuer svg {
		width: 20px;
		height: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.trenner {
		width: 24px;
		height: 1px;
		margin: 2px 0;
		background: rgb(255 255 255 / 0.18);
	}

	.fuss {
		box-sizing: border-box;
		width: min(100%, 560px);
		padding: 4px 8px;
		border-radius: var(--radius-pille);
		background: rgb(255 250 238 / 0.85);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.6),
			0 8px 24px -12px rgb(0 0 0 / 0.35);
		backdrop-filter: blur(8px);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (prefers-reduced-motion: no-preference) {
		.sterne li {
			animation: aufleuchten 0.5s ease-out calc(0.05s + var(--i, 0) * 0.08s) backwards;
		}
	}
	@keyframes aufleuchten {
		from {
			opacity: 0;
		}
	}

	@container sternenhimmel (max-width: 599px) {
		.karte {
			height: 500px;
			border-radius: 20px;
		}
		.kopf {
			padding-inline: 16px;
		}
		.stern,
		.frei {
			width: 92px;
		}
		.schrift strong {
			font-size: var(--text-etikett);
		}
		.hilfe {
			bottom: 12px;
			left: 16px;
			max-width: calc(100% - 96px);
			translate: none;
			text-align: left;
		}
		.steuer {
			right: 10px;
			bottom: 10px;
		}
		.steuer button {
			width: 40px;
			height: 40px;
		}
		.lager {
			padding-bottom: 180px;
		}
	}
</style>
