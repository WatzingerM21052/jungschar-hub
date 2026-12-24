// Gemeinsame Zeichen-Helfer der Landschafts-Ebenen (Wald: landschaft.mjs,
// Themes: landschaft-themes.mjs). Deterministisch: gleiche Saat, gleiche Form.
import { saisonFarbe } from '../../apps/web/src/lib/landschaft/saison.ts';

export const B = 2400;

export function zufall(seed) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
export const r1 = (n) => Math.round(n * 10) / 10;
export const wel = (amp, k, phase, x) => amp * Math.sin((2 * Math.PI * k * x) / B + phase);

export function linie(basis, wellen) {
	return (x) => basis + wellen.reduce((s, [amp, k, phase]) => s + wel(amp, k, phase, x), 0);
}
export function punkte(f, schritt = 16) {
	let d = `M0 ${r1(f(0))}`;
	for (let x = schritt; x <= B; x += schritt) d += `L${x} ${r1(f(x))}`;
	return d;
}
/** Mischt zwei Hex-Farben (`t` = 0 → `a`, 1 → `b`). */
export function mische(a, b, t) {
	const k = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
	const [x, y] = [k(a), k(b)];
	return `#${x
		.map((v, i) =>
			Math.round(v + (y[i] - v) * t)
				.toString(16)
				.padStart(2, '0')
		)
		.join('')}`;
}

/* Jahreszeit (24.12.): `SAISON=fruehling|herbst|winter node …` zeichnet dieselbe
   Landschaft mit Blüten, buntem Laub oder Schnee. Ohne Angabe ist Sommer.
   Farben, die schon zur Jahreszeit passen, stehen in Großbuchstaben: Die
   Umfärbung am Ende (`svg`) fasst nur die kleingeschriebenen an. */
export const SAISON = process.env.SAISON ?? 'sommer';
const fest = (f) => f.toUpperCase();
const HERBSTLAUB = [
	['#a8461f', '#cf6a2a', '#eda052'],
	['#b07a1c', '#dba734', '#f5d06c'],
	['#8f3322', '#bd4c30', '#e08058'],
	['#8a7a2c', '#b3a33e', '#d9cc6c']
];
const BLUETEN = [
	['#d98aa8', '#f0b3c8', '#fde4ec'],
	['#c9cdb0', '#eef0dc', '#ffffff']
];
/** Helligkeit 0–1: Ferne Bäume sind blasser gezeichnet und bleiben es auch bunt. */
const hell01 = (h) => [1, 3, 5].reduce((q, i) => q + parseInt(h.slice(i, i + 2), 16), 0) / 765;
function laubTon(x, y, farben) {
	const w = Math.abs(Math.round(x * 3.7 + y * 1.3));
	const dunst = Math.max(0, hell01(farben[0]) - 0.3) * 1.1;
	const wahl = SAISON === 'herbst' ? HERBSTLAUB[w % 4] : SAISON === 'fruehling' && w % 3 === 0 ? BLUETEN[(w >> 2) % 2] : null;
	if (wahl) return wahl.map((f) => fest(mische(f, '#e6ddd0', Math.min(0.5, dunst))));
	if (SAISON === 'fruehling') return farben.map((f) => fest(mische(f, '#b4dc5a', 0.34)));
	return farben;
}
const saisonText = (t) => (SAISON === 'sommer' ? t : t.replace(/#[0-9a-f]{6}(?![0-9a-fA-F])/g, (f) => (/[A-F]/.test(f) ? f : saisonFarbe(f, SAISON))));

/* Vorlagen: Bäume werden je Farbe und Größenklasse in wenigen Spielarten einmal
   gezeichnet und mit <use> gesetzt. `svg()` schreibt sie in die Datei. */
let vorlagen = new Map();
let hoechstens = 5;
/** Weniger Spielarten je Baum: hält kleine Bilder leicht. */
export const spielartenHoechstens = (n) => (hoechstens = n);
function setze(art, x, y, h, klasse, farben, zeichne, spielarten = 5) {
	const wahl = Math.abs(Math.round(x * 7 + y * 13)) % Math.min(spielarten, hoechstens);
	const schluessel = [art, klasse, wahl, ...farben].join();
	if (!vorlagen.has(schluessel)) {
		const id = `t${vorlagen.size}`;
		vorlagen.set(schluessel, { id, bild: zeichne(zufall(wahl * 77 + klasse * 13 + 3)) });
	}
	const s = Math.round(h * 10) / 1000;
	return `<use href="#${vorlagen.get(schluessel).id}" transform="translate(${r1(x)} ${r1(y)}) scale(${s})"/>`;
}

/** Ganzes Büschel Halme in einem Zug, `g` = Höhe. */
const halme = (x, y, g) =>
	`M${r1(x - g * 0.45)} ${r1(y)}q0 ${r1(-g * 0.5)} ${r1(-g * 0.35)} ${r1(-g * 0.85)}m${r1(g * 0.8)} ${r1(g * 0.85)}v${r1(-g * 1.1)}m${r1(g * 0.45)} ${r1(g * 1.1)}q0 ${r1(-g * 0.5)} ${r1(g * 0.4)} ${r1(-g * 0.8)}`;

/** Weiche Bodenwellen unter einem Kamm: flache Schattenmulden. */
function mulden(f, tief, n, deck, z, farbe = '#14463c') {
	let d = '';
	for (let i = 0; i < n; i++) {
		const l = 120 + z() * 230;
		const x = 6 + z() * (B - l - 12);
		const y = 6 + z() * tief;
		const dick = 2.5 + z() * 5;
		const p = (t, v) => `${r1(x + l * t)} ${r1(f(x + l * t) + y + v)}`;
		d += `M${p(0, 0)}Q${p(0.25, -dick * 0.3)} ${p(0.5, 0)}T${p(1, 0)}Q${p(0.55, dick * 2.2)} ${p(0, 0)}Z`;
	}
	return `<path d="${d}" fill="${farbe}" opacity="${deck}"/>`;
}

/** Gras in unregelmäßigen Nestern statt gleichmäßiger Streuung. */
function gras(f, tief, nester, gross, farbe, deck, z, bluete = false) {
	let hell = '';
	let dunkel = '';
	let punkt = '';
	for (let i = 0; i < nester; i++) {
		const nx = 24 + z() * (B - 48);
		const t = z();
		const n = 1 + Math.floor(z() * 5);
		for (let k = 0; k < n; k++) {
			const x = Math.min(B - 8, Math.max(8, nx + (z() - 0.5) * 54));
			const y = f(x) + 6 + Math.max(0, t + (z() - 0.5) * 0.14) * tief;
			const h = halme(x, y, gross * (0.55 + t * 0.6 + z() * 0.3));
			if (z() < 0.45) hell += h;
			else dunkel += h;
		}
		if (bluete && z() < 0.3) for (let k = 0; k < 3; k++) punkt += `M${r1(nx + (z() - 0.5) * 34)} ${r1(f(nx) + 6 + t * tief + (z() - 0.5) * 7)}h0`;
	}
	const st = r1(Math.max(0.8, gross * 0.2));
	return (
		`<path d="${dunkel}" stroke="#1c5a3c" stroke-width="${st}" stroke-linecap="round" fill="none" opacity="${r1(deck * 4) / 10}"/>` +
		`<path d="${hell}" stroke="${farbe}" stroke-width="${st}" stroke-linecap="round" fill="none" opacity="${deck}"/>` +
		(punkt ? `<path d="${punkt}" stroke="#fffdf0" stroke-width="2.3" stroke-linecap="round" opacity=".75"/>` : '')
	);
}

export function flaeche(f, h, farbe, extra = '') {
	return `<path d="M0 ${h}L${punkte(f).slice(1)}L${B} ${h}Z" fill="${farbe}"${extra}/>`;
}
/** Wiese des Lagerplatzes: Fläche mit Bodenwellen, Grasnestern und einzelnen Blüten. */
export function wiesenflaeche(f, h, farbe) {
	const z = zufall(611);
	return flaeche(f, h, farbe) + mulden(f, 104, 22, 0.06, z) + mulden(f, 104, 12, 0.13, z, '#fbffdf') + gras(f, 112, 120, 5, '#f4fbd6', 0.6, z, true);
}

let kanteNr = 0;
/**
 * Lichtkante auf einem Kamm mit weichem Lichtsaum. `tiefe`: `fern` nur Licht und
 * weiche Falten, `mittel` feine Struktur, `nah` Gras.
 */
export function kante(f, farbe, breite = 2, deck = 0.7, tiefe = 'nah') {
	const id = `k${kanteNr++}`;
	const z = zufall(Math.round(f(300) * 31));
	const zug = (v, b, o) => `<use href="#${id}" y="${v}" stroke-width="${b}" opacity="${o}"/>`;
	const innen =
		tiefe === 'fern'
			? mulden(f, 26, 14, 0.07, z) + mulden(f, 20, 8, 0.16, z, farbe)
			: tiefe === 'mittel'
				? mulden(f, 34, 16, 0.07, z) + mulden(f, 28, 8, 0.16, z, farbe) + gras(f, 34, 46, 2.6, farbe, 0.55, z)
				: mulden(f, 34, 14, 0.06, z) + gras(f, 30, 60, 4, farbe, 0.7, z);
	return (
		`<defs><path id="${id}" d="${punkte(f, 24)}"/></defs>` +
		innen +
		`<g fill="none" stroke="${farbe}" stroke-linecap="round">` +
		zug(3, 5, 0.2) +
		zug(7, 7, 0.12) +
		zug(12, 9, 0.07) +
		zug(r1(breite * 0.5), breite, deck) +
		'</g>'
	);
}

/** Schattenflanken: rechts von jedem Gipfel ein dunkler Streifen, Breite nach Steilheit. */
export function flanken(f, h, farbe, deck, d = 10, k = 2.6, max = 60) {
	let oben = `M0 ${r1(f(0))}`;
	let unten = '';
	for (let x = 4; x <= B; x += 4) oben += `L${x} ${r1(f(x))}`;
	for (let x = B; x >= 0; x -= 4) {
		const s = Math.min(max, Math.max(0, (f(x) - f(x - d)) * k));
		unten += `L${x} ${r1(Math.min(h, f(x) + s))}`;
	}
	return `<path d="${oben}${unten}Z" fill="${farbe}" opacity="${deck}"/>`;
}

/**
 * Fichte aus Aststockwerken mit hängenden, gezackten Zweigen: links im Licht,
 * rechts im Schatten, unter jedem Stockwerk ein dunkler Saum. Höhe 100, Fuß bei 0/0.
 */
function fichtenbild(z, klasse, dunkel, hell, breite = 42) {
	const n = [4, 6, 8, 10][klasse];
	const zahn = [2, 3, 4, 5][klasse];
	const hoch = 95;
	const mitteX = 4;
	let bild = `<path d="M-2.6-8h5.2V1.5h-5.2z" fill="${mische(dunkel, '#4a3420', 0.65)}"/>`;
	const ebenen = [];
	for (let i = 0; i < n; i++) {
		const t = (i + 1) / n;
		ebenen.push({
			top: -100 + hoch * Math.max(0, i / n - 0.1),
			bot: -100 + hoch * t,
			l: breite * (0.1 + 0.9 * t ** 0.95) * (0.88 + z() * 0.2),
			r: breite * (0.1 + 0.9 * t ** 0.95) * (0.88 + z() * 0.2)
		});
	}
	const st = (hoch / n) * 0.34;
	let schatten = '';
	let licht = '';
	let saum = '';
	let glanz = '';
	let schnee = '';
	// Von unten nach oben: jedes Stockwerk liegt über dem nächsten.
	for (let i = n - 1; i >= 0; i--) {
		const e = ebenen[i];
		const seite = (s, b) => {
			let d = `Q${r1(s * b * 0.42)} ${r1(e.bot - st * 2.1)} ${r1(s * b)} ${r1(e.bot + st * 0.25)}`;
			for (let k = 1; k <= zahn; k++) {
				const q = 1 - k / (zahn + 0.5);
				d += `L${r1(s * b * (q + 0.42 / zahn))} ${r1(e.bot - st * (0.3 + z() * 0.2))}L${r1(s * b * q)} ${r1(e.bot + st * (0.15 + z() * 0.5))}`;
			}
			return d;
		};
		schatten += `M0 ${r1(e.top)}${seite(1, e.r)}L${r1((mitteX * i) / n)} ${r1(e.bot)}L0 ${r1(e.top)}Z`;
		licht += `M0 ${r1(e.top)}${seite(-1, e.l)}L${r1(mitteX * (i / n))} ${r1(e.bot)}Z`;
		if (SAISON === 'winter') {
			// Polster auf jedem Stockwerk, links dicker
			const b = e.bot - st * 0.35;
			schnee += `M0 ${r1(e.top)}Q${r1(-e.l * 0.34)} ${r1(b - st * 1.9)} ${r1(-e.l * 0.86)} ${r1(b)}Q${r1(-e.l * 0.6)} ${r1(b - st * 0.1)} ${r1(-e.l * 0.45)} ${r1(b - st * 0.75)}Q${r1(-e.l * 0.2)} ${r1(b - st * 0.3)} ${r1(e.r * 0.02)} ${r1(b - st * 1.15)}Q${r1(e.r * 0.2)} ${r1(b - st * 0.7)} ${r1(e.r * 0.5)} ${r1(b - st * 0.55)}Q${r1(e.r * 0.2)} ${r1(b - st * 1.7)} 0 ${r1(e.top)}Z`;
		}
		if (i < n - 1) saum += `M${r1(-e.l * 0.8)} ${r1(e.bot + st * 0.1)}Q0 ${r1(e.bot + st * 2.2)} ${r1(e.r * 0.82)} ${r1(e.bot + st * 0.1)}L0 ${r1(e.bot - st)}Z`;
		if (klasse && i) {
			// Ein paar Zweige fangen Licht, nicht jeder.
			for (let k = 0; k < klasse; k++) {
				if (z() < 0.35) continue;
				const q = 0.35 + z() * 0.5;
				glanz += `M${r1(-e.l * q)} ${r1(e.bot - st * 0.25)}q${r1(e.l * 0.07)} ${r1(-st * 0.35)} ${r1(e.l * 0.17)} ${r1(-st * 0.75)}`;
			}
		}
	}
	return (
		bild +
		`<path d="${schatten}" fill="${dunkel}"/><path d="${licht}" fill="${hell}"/>${schnee ? `<path d="${schnee}" fill="#F4F8FC"/>` : ''}` +
		`<path d="${saum}" fill="${mische(dunkel, '#04201f', 0.5)}" opacity=".26"/>` +
		(glanz ? `<path d="${glanz}" stroke="${mische(hell, '#f4ffd8', 0.2)}" stroke-width="${[0, 1.1, 0.95, 0.75][klasse]}" stroke-linecap="round" fill="none" opacity=".7"/>` : '')
	);
}
export function fichte(x, y, h, dunkel0, hell0, sammel) {
	const [dunkel, hell] = SAISON === 'winter' ? [fest(mische(dunkel0, '#4a6a78', 0.3)), fest(mische(hell0, '#8fb0b8', 0.35))] : [fest(dunkel0), fest(hell0)];
	const klasse = h < 34 ? 0 : h < 72 ? 1 : h < 135 ? 2 : 3;
	const bild = setze('f', x, y, h, klasse, [dunkel, hell], (z) => fichtenbild(z, klasse, dunkel, hell));
	if (sammel) {
		(sammel.liste ??= []).push([y, bild]);
		return '';
	}
	return bild;
}
/** Gesammelte Bäume von hinten nach vorn. */
export const ausgabe = (sammel) =>
	(sammel.liste ?? [])
		.sort((a, b) => a[0] - b[0])
		.map((e) => e[1])
		.join('');

/** Krone aus belaubten Massen, Höhe 100, Fuß bei 0/0; `stamm` false = nur Krone. */
function laubbild(z, klasse, dunkel, mittel, hell, stamm) {
	const r = 30;
	const cy = -62;
	const kreis = (px, py, s) => `M${r1(px - s)} ${r1(py)}a${r1(s)} ${r1(s)} 0 1 0 ${r1(2 * s)} 0a${r1(s)} ${r1(s)} 0 1 0 ${r1(-2 * s)} 0`;
	/** Masse mit unregelmäßig gebuckeltem Rand. */
	const masse = (dx, dy, s) => {
		const [px, py, g] = [dx * r, cy + dy * r, s * r];
		const n = Math.round([6, 8, 10, 13][klasse] * (0.55 + s * 0.45));
		let d = kreis(px, py, g * 0.9);
		const start = z() * 6.28;
		for (let i = 0; i < n; i++) {
			const w = start + ((i + z() * 0.5) / n) * Math.PI * 2;
			d += kreis(px + Math.cos(w) * g * 0.78, py + Math.sin(w) * g * 0.78, g * (0.2 + z() * 0.13));
		}
		return d;
	};
	const j = () => (z() - 0.5) * 0.18;
	const schatten = masse(0, 0.15, 1) + masse(-0.62 + j(), 0.35, 0.68) + masse(0.66 + j(), 0.3, 0.7) + masse(0.05, -0.62, 0.72);
	const mitte = masse(-0.3 + j(), -0.25, 0.66) + masse(0.22 + j(), -0.6, 0.46) + masse(-0.7, 0.15 + j(), 0.42);
	const licht = masse(-0.42 + j(), -0.52, 0.32) + masse(-0.04, -0.88 + j(), 0.22);
	/** Laubtupfen in Büscheln. */
	const tupfen = (n, vx, vy, w, hh, g) => {
		let d = '';
		for (let i = 0; i < n; i++) {
			const a = z() * 6.28;
			const b = Math.sqrt(z());
			const [px, py] = [(vx + Math.cos(a) * b * w) * r, cy + (vy + Math.sin(a) * b * hh) * r];
			for (let k = 0; k < 3; k++) d += `M${r1(px + (z() - 0.5) * g * 5)} ${r1(py + (z() - 0.5) * g * 3)}l${r1(g * (0.4 + z() * 0.5))} ${r1(-g * (z() - 0.3) * 0.7)}`;
		}
		return d;
	};
	const m = [0, 5, 9, 15][klasse];
	const g = [0, 1.6, 1.4, 1.1][klasse];
	const strich = (d, f, o) => (d ? `<path d="${d}" stroke="${f}" stroke-width="${r1(g * 1.25)}" stroke-linecap="round" fill="none" opacity="${o}"/>` : '');
	return (
		(stamm
			? `<path d="M-5.2 1Q-2.4-6-2.1-60H2.1Q2.4-6 5.2 1z" fill="#6e5226"/><path d="M.6 1L.3-60H2.1Q2.4-6 5.2 1z" fill="#4c3718" opacity=".55"/>` +
				`<path d="M0-24L-14-48M0-28L13-49" stroke="#5f4620" stroke-width="2.1" stroke-linecap="round"/>`
			: '') +
		`<path d="${schatten}" fill="${dunkel}"/>` +
		strich(tupfen(m, 0.35, 0.4, 0.85, 0.5, g), mische(dunkel, '#04201f', 0.35), 0.45) +
		strich(tupfen(m, 0.5, 0.1, 0.6, 0.6, g), mittel, 0.7) +
		`<path d="${mitte}" fill="${mittel}"/>` +
		strich(tupfen(m, -0.15, 0, 0.6, 0.35, g), dunkel, 0.3) +
		`<path d="${licht}" fill="${hell}" opacity=".55"/>` +
		strich(tupfen(m, -0.3, -0.45, 0.65, 0.5, g), mische(hell, '#ffffe8', 0.2), 0.6)
	);
}
/** Kahler Laubbaum mit Schnee auf den Ästen, Höhe 100, Fuß bei 0/0. */
function kahlbild(z, klasse, stamm) {
	let holz = '';
	let schnee = '';
	let fein = '';
	const ast = (x, y, w, l, b, t) => {
		const ex = x + Math.sin(w) * l;
		const ey = y - Math.cos(w) * l;
		const mx = (x + ex) / 2 + Math.cos(w) * l * 0.08;
		const my = (y + ey) / 2;
		const d = `M${r1(x)} ${r1(y)}Q${r1(mx)} ${r1(my)} ${r1(ex)} ${r1(ey)}`;
		if (t > 1) fein += d;
		else holz += `<path d="${d}" stroke-width="${r1(b)}"/>`;
		if (Math.abs(w) > 0.35 && t < 3) schnee += `M${r1(x + (ex - x) * 0.2)} ${r1(y + (ey - y) * 0.2 - b * 0.5)}Q${r1(mx)} ${r1(my - b * 0.62)} ${r1(ex)} ${r1(ey - b * 0.3)}`;
		if (t >= [1, 2, 3, 3][klasse]) return;
		const n = 2 + (z() < 0.5 ? 1 : 0);
		for (let i = 0; i < n; i++) ast(ex, ey, w * 0.7 + (i - (n - 1) / 2) * (0.75 + z() * 0.3), l * (0.6 + z() * 0.16), b * 0.6, t + 1);
	};
	for (const [y, w, l] of [
		[-34, -0.95, 24],
		[-38, 0.9, 25],
		[-46, -0.5, 26],
		[-50, 0.12, 25],
		[-44, 0.55, 23]
	])
		ast(0, y, w, l, 3.2, 0);
	return (
		(stamm
			? '<path d="M-4.6 1Q-2.4-6-1.900-52H1.900Q2.400-6 4.600 1z" fill="#6E5A48"/><path d="M-4 1Q-2-8-1.700-48" fill="none" stroke="#F4F8FC" stroke-width="1.200" opacity=".7"/>'
			: '') +
		`<g fill="none" stroke="#6E5A48" stroke-linecap="round">${holz}<path d="${fein}" stroke-width="1.100"/></g><path d="${schnee}" fill="none" stroke="#F4F8FC" stroke-width="1.700" stroke-linecap="round"/>`
	);
}
/** Laubbaum. Zählt `z` wie früher dreimal weiter, damit die Szene an ihrem Platz bleibt. */
export function laubbaum(x, y, h, dunkel, mittel, hell, z, stamm = true) {
	z();
	z();
	z();
	const klasse = h < 40 ? 0 : h < 75 ? 1 : h < 125 ? 2 : 3;
	const farben = laubTon(x, y, [dunkel, mittel, hell]);
	if (SAISON === 'winter') return setze(stamm ? 'l' : 'k', x, y, h, klasse, farben, (q) => kahlbild(q, klasse, stamm));
	return setze(stamm ? 'l' : 'k', x, y, h, klasse, farben, (q) => laubbild(q, klasse, ...farben, stamm));
}
/* Werkstoffe: kleine Kacheln, die als zweite Lage über eine Fläche gelegt werden. */
const WERKSTOFF = {
	ziegel: [
		'12" height="8',
		'<path d="M0 0q3 6.5 6 0q3 6.5 6 0M-3 4q3 6.5 6 0q3 6.5 6 0q3 6.5 6 0" stroke="#3a0f08" stroke-width=".9" fill="none" opacity=".42"/><path d="M0 1.2q3 6.5 6 0M3 5.2q3 6.5 6 0" stroke="#ffd9b8" stroke-width=".6" fill="none" opacity=".4"/>'
	],
	schindel: [
		'15" height="10',
		'<path d="M0 5h15M0 10h15M4 0v5M11 0v5M1 5v5M8 5v5" stroke="#1c120a" stroke-width=".9" fill="none" opacity=".45"/><path d="M4.6.7h5.6M8.6 5.7h7" stroke="#fff1d6" stroke-width=".7" opacity=".28"/>'
	],
	stein: [
		'44" height="27',
		'<path d="M0 .5h44M0 9.5q22-1 44 0M0 18.5q22 1 44 0M9 0v9M24 0v9M37 0v9M3 9.5v9M17 9v9.5M31 9v9.5M11 19v8M26 19v8M40 19v8" stroke="#4c4434" stroke-width="1" fill="none" opacity=".38"/><path d="M10.5 2h11M25.5 2h9M4.5 11h10M19 11h10M12.5 20.5h11M27.5 20.5h10" stroke="#fffbea" stroke-width="1.1" opacity=".5"/><path d="M38 2h6v7h-7zM17.5 10h13v8h-13zM0 19h11v8H0z" fill="#3f3726" opacity=".1"/>'
	],
	putz: [
		'46" height="38',
		'<path d="M4 6h3M17 3h2M31 9h4M41 4h2M9 17h2M24 20h3M38 24h3M3 29h3M16 33h2M30 34h4" stroke="#8a7a58" stroke-width=".9" stroke-linecap="round" opacity=".26"/>'
	],
	holz: [
		'64" height="21',
		'<path d="M0 3.5q16 1.6 32 0t32 0M0 10.5q12-1.6 24 0t40 0M0 17.500q20 1.4 40 0t24 0M42 5.500q5-2.5 10 0q-5 2.5-10 0M10 13.500q4-2 8 0q-4 2-8 0" stroke="#3f2710" stroke-width=".7" fill="none" opacity=".32"/>'
	],
	holzsenk: [
		'21" height="64',
		'<path d="M3.5 0q1.6 16 0 32t0 32M10.5 0q-1.6 12 0 24t0 40M17.5 0q1.4 20 0 40t0 24M5.5 42q-2.5 5 0 10q2.5-5 0-10M13.5 10q-2 4 0 8q2-4 0-8" stroke="#3f2710" stroke-width=".7" fill="none" opacity=".34"/>'
	],
	stoff: [
		'26" height="60',
		'<path d="M4 0q3 30-1 60M15 0q-3 28 1 60" stroke="#5a4320" stroke-width="1.2" fill="none" opacity=".13"/><path d="M9 0q3 30-1 60M21 0q-3 28 1 60" stroke="#fff" stroke-width="1.2" fill="none" opacity=".22"/>'
	],
	erde: [
		'120" height="40',
		'<path d="M8 7h2M31 15h3M52 5h2M70 22h3M88 10h2M108 18h3M18 30h3M44 33h2M96 34h3M62 13h1M80 36h1M114 5h1M3 20h1" stroke="#fff0cf" stroke-width="1.5" stroke-linecap="round" opacity=".22"/><path d="M14 13h2M40 24h3M60 31h2M78 6h3M101 26h2M24 4h2M116 32h2M34 36h2" stroke="#1d1004" stroke-width="1.6" stroke-linecap="round" opacity=".25"/>'
	]
};
let werkstoffe = new Set();
/** Legt den Werkstoff `art` über die Fläche `d`. */
export function material(d, art, deck = 1) {
	// Im Winter liegt auf jedem Dach Schnee, unten schaut die Deckung heraus.
	const dach = SAISON === 'winter' && (art === 'ziegel' || art === 'schindel') ? `<path d="${d}" fill="#F2F7FB" opacity=".88"/>` : '';
	werkstoffe.add(art);
	return `<path d="${d}" fill="url(#w-${art})"${deck < 1 ? ` opacity="${deck}"` : ''}/>${dach}`;
}
/** Weicher Schatten unter einem Dachvorsprung. */
export const traufe = (x, y, b, h = 7) =>
	`<path d="M${r1(x)} ${r1(y)}h${r1(b)}v${r1(h * 0.5)}h${r1(-b)}z" fill="#1a1208" opacity=".16"/><path d="M${r1(x)} ${r1(y)}h${r1(b)}v${r1(h)}h${r1(-b)}z" fill="#1a1208" opacity=".14"/>`;

/** Lärche: schlank, gelbgrün, weiche Äste. */
export function laerche(x, y, h, dunkel0, hell0) {
	const [dunkel, hell] = { herbst: ['#C98A1E', '#EDBE4C'], winter: ['#8A9AA0', '#C3D0D6'] }[SAISON] ?? [fest(dunkel0), fest(hell0)];
	const klasse = h < 34 ? 0 : h < 72 ? 1 : 2;
	return setze('a', x, y, h, klasse, [dunkel, hell], (z) => fichtenbild(z, klasse, dunkel, hell, 29), 4);
}

/** Fels: Brocken mit Flächen im Licht, Rissen und etwas Moos am Fuß. */
export function fels(x, y, s, [dunkel, mittel, hell]) {
	return (
		`<g transform="translate(${r1(x)} ${r1(y)}) scale(${r1(s * 10) / 10})"><ellipse cx="3" cy=".5" rx="20" ry="2.8" fill="#12331f" opacity=".2"/>` +
		`<path d="M-14 0L-12-6L-9.5-10.500L-1-15L6-14.500L11-12L16-5L18 0z" fill="${dunkel}"/><path d="M-14 0L-12-6L-9.5-10.500L-1-15L3-9L-1-4L-3 0z" fill="${mittel}"/>` +
		`<path d="M-9.5-10.500L-1-15L6-14.500L3-9L-6-8z" fill="${hell}"/><path d="M3-9L11-12L16-5L8-4z" fill="${mittel}" opacity=".45"/>` +
		`<path d="M3-9L5-5L4-1M-6-8L-8-3M11-8L12-3" stroke="${mische(dunkel, '#1a1a1a', 0.45)}" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".6"/>` +
		`<path d="M-14 0q2-3 5-1.500q3-2 6 0q4-2 7 .3q4-1.5 7 .2q4-1.2 7 1z" fill="#5f8a48" opacity=".75"/></g>`
	);
}

/** Lagerfeuer im Steinring, Mitte bei (fx, fy). */
export function lagerfeuer(fx, fy, g = 1, stein = ['#8f8a80', '#c9c3b6']) {
	const steine = (hinten) => {
		let s = '';
		for (let i = 0; i < 11; i++) {
			const w = (i / 11) * Math.PI * 2 + 0.2;
			if (Math.sin(w) < 0 !== hinten) continue;
			const [sx, sy] = [fx + Math.cos(w) * 25 * g, fy + Math.sin(w) * 8.5 * g];
			const rx = 5.4 + ((i * 7) % 4) * 0.7;
			const ry = 4 + ((i * 5) % 3) * 0.6;
			s +=
				`<ellipse cx="${r1(sx)}" cy="${r1(sy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${mische(stein[0], '#2a2018', 0.25)}"/><ellipse cx="${r1(sx - 0.5)}" cy="${r1(sy - 0.7)}" rx="${r1(rx * 0.86)}" ry="${r1(ry * 0.78)}" fill="${stein[0]}"/>` +
				`<ellipse cx="${r1(sx - 1.4)}" cy="${r1(sy - 1.6)}" rx="${r1(rx * 0.5)}" ry="${r1(ry * 0.36)}" fill="${stein[1]}"/>`;
		}
		return s;
	};
	return (
		`<circle cx="${fx}" cy="${fy - 14}" r="${70 * g}" fill="url(#glut)"/>` +
		`<ellipse cx="${fx}" cy="${fy}" rx="${r1(23 * g)}" ry="${r1(7 * g)}" fill="#3a2c1e"/>` +
		steine(true) +
		`<g transform="translate(${fx} ${fy}) scale(${g})">` +
		// Scheite mit Rinde und Schnittfläche
		`<path d="M-19-2L15-11M19-2L-15-11M-5 3L4-13" stroke="#4a3418" stroke-width="6.4" stroke-linecap="round"/><path d="M-18-3.500L14-12M18-3.500L-14-12" stroke="#86632f" stroke-width="2" stroke-linecap="round"/>` +
		`<ellipse cx="-19" cy="-2" rx="2.3" ry="3" fill="#dcc08a"/><ellipse cx="19" cy="-2" rx="2.3" ry="3" fill="#dcc08a"/><path d="M-9-3l3-1M5-4l4 1M-2-1h3" stroke="#ff7a2a" stroke-width="1.8" stroke-linecap="round"/>` +
		// Flammen: außen orange, innen hell
		`<path d="M0-46c14 13 17 24 10.5 33.500c-5 6.5-16 6.5-20.5 0c-6.5-9.5-3-18 3.5-24c1 5 2.5 7.5 5 8c2.5-6 2.5-11 1.5-17.500z" fill="#f08a24"/>` +
		`<path d="M-12.5-20c-3-6-1-11 1.5-14c0 5 2 7 3.5 9zM11-22c4-4 4-8 2.5-12c-1 4-3 6-5 8z" fill="#f08a24"/>` +
		`<path d="M.5-37c10 11 12 18 7 25c-4 5-12 5-15 0c-4.5-7-1.5-13 3.5-17c.5 4 2 5.5 3.5 5.500c1.5-4 1.5-8 1-13.500z" fill="#fdc638"/>` +
		`<path d="M1-25c5.5 6 6 10 3 13.500c-2 2.5-7 2.5-8.5 0c-2-4 0-8 5.5-13.500z" fill="#fff1b0"/>` +
		`<path d="M-8-44h0M9-50h0M4-60h0M-4-56h0M13-41h0" stroke="#ffb43c" stroke-width="1.9" stroke-linecap="round"/>` +
		`<path d="M2-54c-8-12 7-18 1-32c-3-8 4-13 3-20" fill="none" stroke="#f3f7f6" stroke-width="5" stroke-linecap="round" opacity=".22"/><path d="M2-54c-8-12 7-18 1-32c-3-8 4-13 3-20" fill="none" stroke="#f3f7f6" stroke-width="2.2" stroke-linecap="round" opacity=".5"/></g>` +
		steine(false)
	);
}

/** Sitzstamm mit Rinde, Astloch, Moos und Jahresringen. */
export function sitzstamm(sx, sy, l = 50) {
	const e = sx + l - 14;
	return (
		`<ellipse cx="${r1(sx + l * 0.36)}" cy="${sy + 7}" rx="${r1(l * 0.68)}" ry="4" fill="#12331f" opacity=".24"/>` +
		`<rect x="${sx - 14}" y="${sy - 10}" width="${l}" height="16" rx="7" fill="#7f5f33"/>` +
		`<path d="M${sx - 12} ${sy + 1}h${l - 5}q-2 5-7 5h${-l + 16}q-5 0-7-5z" fill="#4a3418" opacity=".45"/>` +
		`<rect x="${sx - 12}" y="${sy - 10}" width="${l - 5}" height="4.5" rx="2.2" fill="#a3804c"/>` +
		`<path d="M${sx - 6} ${sy - 4}h11M${sx + 10} ${sy - 2}h9M${sx - 9} ${sy + 1}h8M${sx + 4} ${sy + 3}h12M${sx + 14} ${sy - 5}h8" stroke="#543c1c" stroke-width="1.1" stroke-linecap="round" opacity=".75"/>` +
		`<path d="M${sx - 12} ${sy - 7}q3-5 7-3.500q3-2 6 .5q4-1.5 6 1.500q-9 2.5-19 1.500z" fill="#6f9a4c"/>` +
		`<ellipse cx="${e}" cy="${sy - 2}" rx="5" ry="8" fill="#e3cc98"/><path d="M${e} ${sy - 10}a5 8 0 0 1 0 16a6 9 0 0 0 0-16z" fill="#b8975c" opacity=".6"/>` +
		`<g fill="none" stroke="#a8854c"><ellipse cx="${e}" cy="${sy - 2}" rx="3.5" ry="5.8" stroke-width=".7"/><ellipse cx="${e}" cy="${sy - 2}" rx="2.1" ry="3.5" stroke-width=".8"/><ellipse cx="${e}" cy="${sy - 2}" rx=".7" ry="1.2" stroke-width=".9"/></g>`
	);
}

/** Einzelne Blume, `r` = Größe der Blüte: Stiel, fünf Blätter, Mitte. */
export function blume(x, y, r, farbe) {
	if (SAISON === 'winter') return '';
	if (SAISON === 'herbst')
		return `<path transform="translate(${r1(x)} ${r1(y)}) rotate(${Math.abs(Math.round(x * 13)) % 360}) scale(${r1(r)})" d="M-2 0Q0-1.600 2.200 0Q0 1.600-2 0z" fill="${['#D1842E', '#BD5630', '#DFB13A'][Math.abs(Math.round(x)) % 3]}"/>`;
	return setze(
		'b',
		x,
		y,
		r * 10,
		0,
		[farbe],
		(z) => {
			let d = '';
			const s = z() * 1.2;
			for (let i = 0; i < 5; i++) {
				const w = s + (i / 5) * Math.PI * 2;
				d += `M${r1(Math.cos(w) * 6)} ${r1(Math.sin(w) * 5)}h0`;
			}
			return (
				`<path d="M0 3Q2 14-1 26M0 17q6-1 8-6q-7 0-8 6" stroke="#4c8a3c" stroke-width="2.4" fill="#4c8a3c" stroke-linecap="round"/>` +
				`<path d="${d}" stroke="${farbe}" stroke-width="8" stroke-linecap="round"/><circle r="3.2" fill="${farbe === '#fdc638' || farbe === '#ffd23f' ? '#b8741e' : '#f4c33a'}"/>`
			);
		},
		2
	);
}

/** Grasbüschel entlang einer Kante, zwei Töne. */
export function grasKante(f, z, farbe) {
	let d = '';
	let e = '';
	for (let x = 14; x < B; x += 22 + z() * 46) {
		const y = f(x) + 3;
		const g = 7 + z() * 8;
		d += `M${r1(x - g * 0.5)} ${r1(y)}q${r1(g * 0.1)} ${r1(-g * 0.8)} ${r1(-g * 0.3)} ${r1(-g)}M${r1(x)} ${r1(y)}q${r1(g * 0.1)} ${r1(-g * 0.7)} 0 ${r1(-g * 1.25)}M${r1(x + g * 0.5)} ${r1(y)}q${r1(-g * 0.1)} ${r1(-g * 0.8)} ${r1(g * 0.35)} ${r1(-g)}`;
		e += `M${r1(x - g * 0.2)} ${r1(y)}q0 ${r1(-g * 0.6)} ${r1(-g * 0.25)} ${r1(-g * 0.8)}M${r1(x + g * 0.8)} ${r1(y)}q0 ${r1(-g * 0.4)} ${r1(g * 0.3)} ${r1(-g * 0.55)}`;
	}
	return `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="1.9" stroke-linecap="round"/><path d="${e}" fill="none" stroke="${mische(farbe, '#f0ffc8', 0.38)}" stroke-width="1.5" stroke-linecap="round"/>`;
}

/** Stein im Erdreich: Schatten, Körper, Lichtseite, Sprung. */
export const erdstein = (x, y, rx, [f, h]) =>
	`<ellipse cx="${r1(x + rx * 0.08)}" cy="${r1(y + rx * 0.14)}" rx="${r1(rx * 1.04)}" ry="${r1(rx * 0.64)}" fill="#1d1004" opacity=".28"/><ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(rx * 0.62)}" fill="${f}"/>` +
	`<ellipse cx="${r1(x - rx * 0.2)}" cy="${r1(y - rx * 0.2)}" rx="${r1(rx * 0.62)}" ry="${r1(rx * 0.33)}" fill="${h}"/><path d="M${r1(x + rx * 0.2)} ${r1(y - rx * 0.4)}l${r1(rx * 0.18)} ${r1(rx * 0.36)}l${r1(-rx * 0.1)} ${r1(rx * 0.3)}" stroke="#1d1004" stroke-width=".7" fill="none" opacity=".3"/>`;

/** Lebendige Erdschichten: Krümel, Schichtschatten und ein Grasfransen-Saum. */
export function erdfein(h, narbe, schichten, gruen) {
	const z = zufall(77);
	let fransen = '';
	for (let x = 3; x < B - 4; x += 5 + z() * 7) fransen += `M${r1(x)} ${r1(narbe(x) - 2)}l${r1(2 + z() * 2)} ${r1(4 + z() * 5)}l${r1(1.5 + z() * 2)} ${r1(-4 - z() * 4)}z`;
	return (
		material(`M0 ${h}V12H${B}V${h}z`, 'erde') +
		schichten.map((s) => `<path d="${punkte((x) => s(x) + 2.5, 24)}" fill="none" stroke="#1d1004" stroke-width="5" opacity=".13"/>`).join('') +
		`<path d="${fransen}" fill="${gruen}"/>`
	);
}

/** Wasser: Tiefe zum Ufer hin, Wellenlinien nach vorn größer, Spiegelung am oberen Ufer. */
export function wasserfein(oben, unten, von, bis, z, dichte = 1, spiegel = '#2f6a64') {
	let hell = '';
	let dunkel = '';
	const n = Math.round(((bis - von) / 16) * dichte);
	for (let i = 0; i < n; i++) {
		const t = z();
		const x = von + 20 + z() * (bis - von - 60);
		const hoch = unten(x) - oben(x);
		if (hoch < 10) continue;
		const y = oben(x) + 5 + t * (hoch - 10);
		const l = 5 + t * 15 + z() * 6;
		const d = `M${r1(x)} ${r1(y)}q${r1(l * 0.25)} ${r1(-0.8 - t * 1.4)} ${r1(l * 0.5)} 0t${r1(l * 0.5)} 0`;
		if (z() < 0.5) hell += d;
		else dunkel += d;
	}
	const band = (a, b, o) => {
		let d = '';
		for (let x = von; x <= bis; x += 20) d += `${d ? 'L' : 'M'}${r1(x)} ${r1(oben(x) + a)}`;
		for (let x = bis; x >= von; x -= 20) d += `L${r1(x)} ${r1(oben(x) + b + 2 * Math.sin(x * 0.21))}`;
		return `<path d="${d}Z" fill="${spiegel}" opacity="${o}"/>`;
	};
	return (
		band(0, 16, 0.16) +
		band(0, 9, 0.16) +
		`<path d="${dunkel}" stroke="#2f7f90" stroke-width="1.1" stroke-linecap="round" fill="none" opacity=".38"/><path d="${hell}" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".62"/>`
	);
}

/** Haufenwolke: ein einziger Umriss mit flachem Boden, damit nachts keine Kanten durchscheinen. */
export function wolke(x, y, s, deck = 1) {
	return `<path transform="translate(${x} ${y}) scale(${s})" d="M-92 24c-24 0-26-30-2-32 0-24 30-32 44-17 11-28 55-32 67-4 21-13 47 0 45 21 28-2 32 32 4 32z" fill="url(#wolke)" opacity="${deck}"/>`;
}
export const svg = (h, inhalt, defs = '', b = B) => {
	const alle =
		defs +
		[...werkstoffe].map((a) => `<pattern id="w-${a}" patternUnits="userSpaceOnUse" width="${WERKSTOFF[a][0]}">${WERKSTOFF[a][1]}</pattern>`).join('') +
		[...vorlagen.values()].map((v) => `<g id="${v.id}">${v.bild}</g>`).join('');
	vorlagen = new Map();
	kanteNr = 0;
	werkstoffe = new Set();
	return saisonText(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}">${alle ? `<defs>${alle}</defs>` : ''}${inhalt}</svg>\n`);
};

export function pfadBand(oben, unten) {
	let d = `M0 ${r1(oben(0))}`;
	for (let x = 16; x <= B; x += 16) d += `L${x} ${r1(oben(x))}`;
	for (let x = B; x >= 0; x -= 16) d += `L${x} ${r1(unten(x) + 0.6)}`;
	return d + 'Z';
}

/** Äcker der Hügel-Ebene liegen im Winter unter Schnee; Häuser und Dächer bleiben. */
export const verschneit = (t) =>
	SAISON !== 'winter'
		? t
		: t.replace(/#[0-9a-f]{6}(?![0-9a-fA-F])/g, (f) => {
				const [a, b, c] = [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16));
				const acker = a > 150 && a >= b && b > c + 28 && b > a * 0.72 && a - c < 180;
				return acker ? mische(f, '#eaf0f6', 0.8) : f;
			});
