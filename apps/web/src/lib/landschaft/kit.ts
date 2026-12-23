/**
 * Baukasten der Hintergrund-Landschaften (P9f2c Teil C, Issue #145): Alle
 * Szenen (Tageshimmel der Minis, Dorf der Leitung, Lagerplatz der Familien,
 * Fußzeile) kommen aus derselben Welt – sanftes Hügelland mit Feldern,
 * Obstbäumen und Waldsäumen, die Alpen ganz hinten im Dunst.
 *
 * Tiefe entsteht ohne Filter (kein Blur, keine Turbulenz: die Szenen liegen
 * fest hinter dem ganzen Fenster): jede Ebene weiter hinten rückt in Richtung
 * Dunst, Kämme haben eine Lichtkante, Bäume eine Licht- und eine Schattenseite.
 *
 * Alles hier ist deterministisch (fester Zufall je Saat), damit die Formen bei
 * jedem Aufruf gleich bleiben und nur die Farben wechseln.
 */

export type Punkt = readonly [x: number, y: number];

/** Mischt zwei Hex-Farben (`t` = 0 → `a`, 1 → `b`). */
export function mische(a: string, b: string, t: number): string {
	const ka = kanaele(a);
	const kb = kanaele(b);
	return `#${ka
		.map((k, i) => Math.round(k + (kb[i] - k) * t))
		.map((k) => k.toString(16).padStart(2, '0'))
		.join('')}`;
}
function kanaele(hex: string): [number, number, number] {
	let h = hex.replace('#', '');
	if (h.length === 3) h = [...h].map((z) => z + z).join('');
	return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

/** Tiefes Nachtblau, das jede Nachtfarbe leicht tönt. */
export const NACHTBLAU = '#0e1c33';

/**
 * Nachtfassung einer Tagfarbe (12.12.): dunkler bei gleichem Farbton und
 * gedämpfter Sättigung (HSL, `satt`), dazu ein Hauch Nachtblau. Grün bleibt also tiefes
 * Grün, Creme wird warmes Dunkelbraun, nichts wird grau (anders als reines
 * Mischen mit Blau, das helle Farben vergraut).
 */
export function nachtTon(hex: string, hell = 0.42, blau = 0.18, satt = 0.85): string {
	const [r, g, b] = kanaele(hex).map((k) => k / 255);
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const l = (max + min) / 2;
	const d = max - min;
	const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
	let h = 0;
	if (d) {
		if (max === r) h = ((g - b) / d) % 6;
		else if (max === g) h = (b - r) / d + 2;
		else h = (r - g) / d + 4;
	}
	h *= 60;
	const l2 = l * hell;
	const c = (1 - Math.abs(2 * l2 - 1)) * Math.min(1, s * satt);
	const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
	const m = l2 - c / 2;
	const [r1, g1, b1] =
		h < 60
			? [c, x, 0]
			: h < 120
				? [x, c, 0]
				: h < 180
					? [0, c, x]
					: h < 240
						? [0, x, c]
						: h < 300
							? [x, 0, c]
							: [c, 0, x];
	const dunkel = `#${[r1, g1, b1]
		.map((k) =>
			Math.round(Math.min(1, Math.max(0, k + m)) * 255)
				.toString(16)
				.padStart(2, '0')
		)
		.join('')}`;
	return mische(dunkel, NACHTBLAU, blau);
}

/** Fester Zufall (Mulberry32): gleiche Saat, gleiche Folge. */
export function zufall(saat: number): () => number {
	let s = saat >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const z = (n: number) => Math.round(n * 10) / 10;

/** Glatte Kurve durch die Punkte (Catmull-Rom als kubische Béziers), ohne `M`. */
export function kamm(p: readonly Punkt[]): string {
	let d = `${z(p[0][0])} ${z(p[0][1])}`;
	for (let i = 0; i < p.length - 1; i++) {
		const p0 = p[i - 1] ?? p[i];
		const p1 = p[i];
		const p2 = p[i + 1];
		const p3 = p[i + 2] ?? p2;
		const c1: Punkt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
		const c2: Punkt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
		d += `C${z(c1[0])} ${z(c1[1])} ${z(c2[0])} ${z(c2[1])} ${z(p2[0])} ${z(p2[1])}`;
	}
	return d;
}

/** Kamm als offene Linie (für die Lichtkante). */
export const kammLinie = (p: readonly Punkt[]) => `M${kamm(p)}`;

/** Kamm als Fläche bis zum unteren Rand `unten`. */
export const kammFlaeche = (p: readonly Punkt[], unten: number) =>
	`M${kamm(p)}V${unten}H${p[0][0]}Z`;

/** Höhe des Kamms bei `x` (linear zwischen den Punkten, reicht für Baumfüße). */
export function hoeheBei(p: readonly Punkt[], x: number): number {
	if (x <= p[0][0]) return p[0][1];
	for (let i = 0; i < p.length - 1; i++) {
		const [x1, y1] = p[i];
		const [x2, y2] = p[i + 1];
		if (x <= x2) return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
	}
	return p[p.length - 1][1];
}

/**
 * Waldsaum aus Nadelbäumen entlang eines Kamms: eine geschlossene Fläche,
 * deren Oberkante aus Spitzen verschiedener Höhe besteht. `tiefe` reicht unter
 * den Kamm, damit der Saum im Hügel steht.
 */
export function waldsaum(
	p: readonly Punkt[],
	von: number,
	bis: number,
	{
		hoehe,
		breite,
		saat,
		tiefe = 10
	}: { hoehe: number; breite: number; saat: number; tiefe?: number }
): string {
	const r = zufall(saat);
	// An den Enden läuft der Wald flach aus.
	const rand = (x: number) => Math.min(1, (x - von) / (breite * 3), (bis - x) / (breite * 3));
	let x = von;
	let d = `M${z(x)} ${z(hoeheBei(p, x) + tiefe)}`;
	while (x < bis) {
		const b = breite * (0.7 + r() * 0.6);
		const h = hoehe * (0.55 + r() * 0.6) * Math.max(0.35, rand(x + b / 2));
		const fuss = hoeheBei(p, x + b / 2) + 2;
		d += `L${z(x)} ${z(fuss - h * 0.18)}L${z(x + b / 2)} ${z(fuss - h)}L${z(x + b)} ${z(fuss - h * 0.18)}`;
		x += b * (0.55 + r() * 0.25);
	}
	return `${d}L${z(bis)} ${z(hoeheBei(p, bis) + tiefe)}Z`;
}

/**
 * Laubwaldsaum (Hecken, Feldgehölze): runde Kronen nebeneinander.
 */
export function laubsaum(
	p: readonly Punkt[],
	von: number,
	bis: number,
	{
		hoehe,
		breite,
		saat,
		tiefe = 6
	}: { hoehe: number; breite: number; saat: number; tiefe?: number }
): string {
	const r = zufall(saat);
	let x = von;
	let d = `M${z(x)} ${z(hoeheBei(p, x) + tiefe)}L${z(x)} ${z(hoeheBei(p, x) + 1)}`;
	let erste = true;
	while (x < bis) {
		const b = Math.min(breite * (0.7 + r() * 0.6), bis - x);
		const h = hoehe * (0.6 + r() * 0.5);
		const fuss = hoeheBei(p, x + b / 2) + 1;
		const letzte = x + b >= bis - 0.5;
		// Die erste und letzte Krone laufen bis zum Boden rund aus.
		const start = erste ? fuss : fuss - h * 0.4;
		const ende = letzte ? fuss : fuss - h * 0.4;
		d += `L${z(x)} ${z(start)}Q${z(x + b / 2)} ${z(fuss - h * 1.55)} ${z(x + b)} ${z(ende)}`;
		x += letzte ? b : b * 0.8;
		erste = false;
	}
	return `${d}L${z(x)} ${z(hoeheBei(p, x) + tiefe)}Z`;
}

/**
 * Belaubte Krone als Pfad-Stück: ein Kreis, dessen Rand aus kleinen Bögen
 * besteht. Kleine Kronen bekommen weniger Bögen, sonst flimmert der Rand.
 */
function laubkreis(x: number, y: number, r: number, saat = 0): string {
	const n = Math.max(7, Math.min(15, Math.round(5 + r * 0.55)));
	const zf = zufall(Math.round(x * 13 + y * 7 + saat));
	const dreh = zf() * 6.283;
	const punkte = Array.from({ length: n }, (_, i): Punkt => {
		const w = dreh + ((i + (zf() - 0.5) * 0.35) / n) * 2 * Math.PI;
		const q = r * (0.9 + zf() * 0.08);
		return [x + Math.cos(w) * q, y + Math.sin(w) * q];
	});
	let d = `M${z(punkte[0][0])} ${z(punkte[0][1])}`;
	for (let i = 1; i <= n; i++) {
		const [ax, ay] = punkte[i - 1];
		const [bx, by] = punkte[i % n];
		const bogen = Math.hypot(bx - ax, by - ay) * 0.58;
		d += `A${z(bogen)} ${z(bogen)} 0 0 1 ${z(bx)} ${z(by)}`;
	}
	return `${d}Z`;
}

/** Einzelne Blattbüschel (kleine Bögen) in einer Krone, für Licht und Schatten. */
function blattwerk(x: number, y: number, r: number, saat: number): string {
	const zf = zufall(Math.round(x * 11 + y * 5 + saat));
	const n = Math.min(9, Math.round(r / 2.2));
	let d = '';
	for (let i = 0; i < n; i++) {
		const w = zf() * 6.283;
		const q = Math.sqrt(zf()) * r;
		const g = r * (0.1 + zf() * 0.09);
		d += `M${z(x + Math.cos(w) * q - g)} ${z(y + Math.sin(w) * q)}a${z(g)} ${z(g)} 0 0 1 ${z(2 * g)} 0q${z(-g)} ${z(-g * 0.7)} ${z(-2 * g)} 0Z`;
	}
	return d;
}

/**
 * Laubbaum (Obstbaum): belaubte Krone aus drei Ballen, eine Lichtseite (oben
 * rechts, die Sonne steht meist rechts) mit Blattbüscheln und ein Stamm mit
 * Wurzelansatz und Ästen. `x`, `y` = Fuß des Stamms.
 */
export function laubbaum(x: number, y: number, r: number) {
	const k = y - r * 1.55;
	return {
		stamm:
			`M${z(x - r * 0.2)} ${z(y)}Q${z(x - r * 0.09)} ${z(y - r * 0.12)} ${z(x - r * 0.08)} ${z(k)}H${z(x + r * 0.08)}Q${z(x + r * 0.09)} ${z(y - r * 0.12)} ${z(x + r * 0.2)} ${z(y)}Z` +
			`M${z(x - r * 0.04)} ${z(y - r * 0.6)}L${z(x - r * 0.42)} ${z(k + r * 0.3)}L${z(x - r * 0.34)} ${z(k + r * 0.26)}L${z(x + r * 0.04)} ${z(y - r * 0.72)}Z`,
		krone:
			laubkreis(x, k - r * 0.2, r * 0.78, 1) +
			laubkreis(x - r * 0.48, k + r * 0.18, r * 0.62, 2) +
			laubkreis(x + r * 0.5, k + r * 0.14, r * 0.66, 3),
		licht:
			laubkreis(x + r * 0.22, k - r * 0.42, r * 0.44, 4) +
			laubkreis(x + r * 0.62, k - r * 0.02, r * 0.34, 5) +
			blattwerk(x - r * 0.38, k - r * 0.06, r * 0.4, 6),
		schatten:
			laubkreis(x - r * 0.42, k + r * 0.42, r * 0.4, 7) +
			blattwerk(x + r * 0.42, k + r * 0.44, r * 0.32, 8)
	};
}

/**
 * Einzelne Tanne: vier Stockwerke mit hängenden Astspitzen, rechte Hälfte im
 * Licht. `x`, `y` = Fuß.
 */
export function tanne(x: number, y: number, h: number) {
	const b = h * 0.42;
	const s1 = y - h * 0.12;
	const oben = y - h;
	const stufen = 4;
	/** Außenkante einer Seite von der Spitze bis zum untersten Ast. */
	const seite = (r: 1 | -1) => {
		let d = '';
		for (let i = 1; i <= stufen; i++) {
			const t = i / stufen;
			const yy = oben + (s1 - oben) * t;
			const weit = (b / 2) * (0.3 + 0.7 * t);
			d += `L${z(x + r * weit)} ${z(yy)}`;
			if (i < stufen) d += `L${z(x + r * weit * 0.5)} ${z(yy - h * 0.035)}`;
		}
		return d;
	};
	const rueck = (d: string) =>
		d
			.split('L')
			.filter(Boolean)
			.reverse()
			.map((q) => `L${q}`)
			.join('');
	return {
		dunkel: `M${z(x)} ${z(oben)}${seite(1)}L${z(x + b * 0.2)} ${z(s1 - h * 0.03)}L${z(x)} ${z(s1 + h * 0.015)}L${z(x - b * 0.2)} ${z(s1 - h * 0.03)}${rueck(seite(-1))}Z`,
		hell: `M${z(x)} ${z(oben)}${seite(1)}L${z(x + b * 0.2)} ${z(s1 - h * 0.03)}L${z(x + b * 0.05)} ${z(s1)}L${z(x + b * 0.12)} ${z(s1 - h * 0.25)}L${z(x + b * 0.02)} ${z(s1 - h * 0.3)}L${z(x + b * 0.07)} ${z(s1 - h * 0.52)}Z`,
		stamm: `M${z(x - h * 0.03)} ${z(y)}V${z(s1 - 1)}h${z(h * 0.06)}V${z(y)}Z`
	};
}

/** Grasbüschel: drei kurze Halme. */
export const buschel = (x: number, y: number, h: number) =>
	`M${z(x - h * 0.4)} ${z(y)}l${z(h * 0.15)} ${z(-h * 0.8)}M${z(x)} ${z(y)}l${z(h * 0.05)} ${z(-h)}M${z(x + h * 0.4)} ${z(y)}l${z(-h * 0.12)} ${z(-h * 0.75)}`;

/** Viele einzelne Halme im Streifen unter einem Kamm, als ein Pfad. */
export function halme(
	p: readonly Punkt[],
	{ zahl, tief, hoehe, saat }: { zahl: number; tief: number; hoehe: number; saat: number }
): string {
	const zf = zufall(saat);
	const von = p[0][0];
	const breit = p[p.length - 1][0] - von;
	return Array.from({ length: zahl }, () => {
		const x = von + zf() * breit;
		const y = hoeheBei(p, x) + 3 + zf() * tief;
		const h = hoehe * (0.6 + zf() * 0.7);
		return `M${z(x)} ${z(y)}q${z(h * 0.05)} ${z(-h * 0.6)} ${z((zf() - 0.35) * h * 0.7)} ${z(-h)}`;
	}).join('');
}

/**
 * Giebelhaus mit dem Giebel zum Betrachter: Wand mit Lichtseite rechts,
 * Satteldach mit heller rechter Fläche, zwei Fenster und eins im Giebel.
 * `x`, `y` = linke untere Ecke.
 */
export function giebelhaus(x: number, y: number, b: number, h: number) {
	const first = y - h - b * 0.46;
	const fw = b * 0.16;
	const fh = h * 0.3;
	return {
		wand: `M${z(x)} ${z(y)}V${z(y - h)}H${z(x + b)}V${z(y)}Z`,
		wandLicht: `M${z(x + b * 0.55)} ${z(y)}V${z(y - h)}H${z(x + b)}V${z(y)}Z`,
		dach: `M${z(x - 3)} ${z(y - h + 1)}L${z(x + b / 2)} ${z(first)}L${z(x + b + 3)} ${z(y - h + 1)}Z`,
		dachLicht: `M${z(x + b / 2)} ${z(first)}L${z(x + b + 3)} ${z(y - h + 1)}H${z(x + b / 2)}Z`,
		fenster:
			`M${z(x + b * 0.18)} ${z(y - h * 0.68)}h${z(fw)}v${z(fh)}h${z(-fw)}Z` +
			`M${z(x + b * 0.66)} ${z(y - h * 0.68)}h${z(fw)}v${z(fh)}h${z(-fw)}Z` +
			`M${z(x + b * 0.44)} ${z(y - h - b * 0.24)}h${z(b * 0.12)}v${z(b * 0.12)}h${z(-b * 0.12)}Z`
	};
}

/**
 * Langhaus mit der Traufe zum Betrachter (Pfarrheim, Hof): Walmdach, dessen
 * oberer Streifen im Licht liegt, Fensterreihe. `x`, `y` = linke untere Ecke.
 */
export function langhaus(x: number, y: number, b: number, h: number, dachH: number, fenster = 5) {
	const fw = Math.min(b / (fenster * 2.2), h * 0.36);
	const abstand = b / fenster;
	return {
		wand: `M${z(x)} ${z(y)}V${z(y - h)}H${z(x + b)}V${z(y)}Z`,
		wandLicht: `M${z(x + b * 0.7)} ${z(y)}V${z(y - h)}H${z(x + b)}V${z(y)}Z`,
		dach: `M${z(x - 4)} ${z(y - h + 1)}L${z(x + dachH * 0.9)} ${z(y - h - dachH)}H${z(x + b - dachH * 0.9)}L${z(x + b + 4)} ${z(y - h + 1)}Z`,
		// Die obere Dachfläche liegt im Licht (Sonne von oben), als Streifen über die ganze Länge.
		dachLicht: `M${z(x + dachH * 0.9)} ${z(y - h - dachH)}H${z(x + b - dachH * 0.9)}L${z(x + b - dachH * 0.45)} ${z(y - h - dachH * 0.5)}H${z(x + dachH * 0.45)}Z`,
		fenster: Array.from(
			{ length: fenster },
			(_, i) =>
				`M${z(x + abstand * i + abstand / 2 - fw / 2)} ${z(y - h * 0.72)}h${z(fw)}v${z(h * 0.36)}h${z(-fw)}Z`
		).join('')
	};
}

/** Kind als kleine Figur, Füße bei (x, y), Größe s (Landschafts-Runde 5.12.). */
export function kind(x: number, y: number, s: number) {
	return {
		beine: `M${x - 1.5 * s} ${y}v${-4.2 * s}M${x + 1.5 * s} ${y}v${-4.2 * s}`,
		jacke: `M${x - 3.4 * s} ${y - 3.8 * s}L${x - 2.6 * s} ${y - 10 * s}Q${x} ${y - 11.6 * s} ${x + 2.6 * s} ${y - 10 * s}L${x + 3.4 * s} ${y - 3.8 * s}Z`,
		kopf: { cx: x, cy: y - 13.6 * s, r: 2.7 * s },
		haar: `M${x - 2.8 * s} ${y - 13.6 * s}a${2.8 * s} ${2.8 * s} 0 0 1 ${5.6 * s} 0q${-2.8 * s} ${-1.2 * s} ${-5.6 * s} 0Z`,
		hand: [x + 3 * s, y - 7.5 * s] as const
	};
}

/** Sitzendes Kind (am Lagerfeuer), Sitzfläche bei (x, y), Blick nach `richtung` (1 = rechts). */
export function sitzkind(x: number, y: number, s: number, richtung: 1 | -1 = 1) {
	const r = richtung;
	return {
		beine: `M${x} ${y}h${5 * s * r}v${3.2 * s}`,
		jacke: `M${x - 3.2 * s} ${y}L${x - 2.4 * s} ${y - 6.6 * s}Q${x} ${y - 8.2 * s} ${x + 2.4 * s} ${y - 6.6 * s}L${x + 3.2 * s} ${y}Z`,
		kopf: { cx: x + 0.4 * s * r, cy: y - 10.2 * s, r: 2.7 * s },
		haar: `M${x + 0.4 * s * r - 2.8 * s} ${y - 10.2 * s}a${2.8 * s} ${2.8 * s} 0 0 1 ${5.6 * s} 0q${-2.8 * s} ${-1.2 * s} ${-5.6 * s} 0Z`
	};
}
