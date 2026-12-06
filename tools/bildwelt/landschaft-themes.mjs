// Eigene Startseiten-Welten je Theme (Wunsch 6.12.: „Hintergründe auch an
// Themes anpassen“). Gleiche Ebenen und Maße wie der Wald (landschaft.mjs),
// gleicher Stil: Dunst nach hinten, Lichtkanten, Licht links, Schatten rechts.
// In jeder Welt brennt bei x = Mitte − 22 ein Feuer: Dort sitzt das nächtliche
// Glühen aus Landschaft.svelte, und das Lagerfeuer verbindet alle Welten.
// Aufruf: node landschaft-themes.mjs <zielordner> [theme …]
// Ausgabe: <zielordner>/<theme>/ebene-*.svg (Wolken teilen sich die Welten).
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {
	B,
	zufall,
	r1,
	wel,
	linie,
	punkte,
	flaeche,
	kante,
	fichte,
	ausgabe,
	laubbaum,
	svg,
	pfadBand
} from './landschaft-kit.mjs';

const ziel = process.argv[2];
const gewaehlt = process.argv.slice(3);
const M = B / 2;
const FX = M - 22;
const FY = 246;

/* ── Gemeinsame Bausteine ── */

/** Schattenflanken: rechts von jedem Gipfel ein dunkler Streifen, Breite nach Steilheit. */
function flanken(f, h, farbe, deck, d = 10, k = 2.6, max = 60) {
	let oben = `M0 ${r1(f(0))}`;
	let unten = '';
	for (let x = 4; x <= B; x += 4) oben += `L${x} ${r1(f(x))}`;
	for (let x = B; x >= 0; x -= 4) {
		const s = Math.min(max, Math.max(0, (f(x) - f(x - d)) * k));
		unten += `L${x} ${r1(Math.min(h, f(x) + s))}`;
	}
	return `<path d="${oben}${unten}Z" fill="${farbe}" opacity="${deck}"/>`;
}

/** Lärche: schlanker Kegel in Gelbgrün, weiche Stufen. */
function laerche(x, y, h, dunkel, hell) {
	const w = h * 0.3;
	let l = '';
	let r = '';
	for (const [f, b] of [
		[1, 0.45],
		[0.72, 0.75],
		[0.45, 1]
	]) {
		const top = y - h * f;
		const bot = y - h * (f - 0.4);
		const hw = w * b;
		l += `M${r1(x)} ${r1(top)}Q${r1(x - hw * 0.7)} ${r1(bot - h * 0.12)} ${r1(x - hw)} ${r1(bot)}L${r1(x + hw * 0.1)} ${r1(bot + h * 0.02)}Z`;
		r += `M${r1(x)} ${r1(top)}L${r1(x + hw * 0.1)} ${r1(bot + h * 0.02)}L${r1(x + hw)} ${r1(bot)}Q${r1(x + hw * 0.7)} ${r1(bot - h * 0.12)} ${r1(x)} ${r1(top)}Z`;
	}
	const stamm = `M${r1(x - h * 0.025)} ${r1(y - h * 0.08)}h${r1(h * 0.05)}v${r1(h * 0.09)}h${r1(-h * 0.05)}z`;
	return `<path d="${r}${stamm}" fill="${dunkel}"/><path d="${l}" fill="${hell}"/>`;
}

/** Fels: Brocken mit Lichtseite oben links. */
function fels(x, y, s, [dunkel, mittel, hell]) {
	return (
		`<path d="M${r1(x - 14 * s)} ${r1(y)}l${r1(4 * s)} ${r1(-10 * s)}l${r1(9 * s)} ${r1(-5 * s)}l${r1(11 * s)} ${r1(2 * s)}l${r1(6 * s)} ${r1(8 * s)}l${r1(2 * s)} ${r1(5 * s)}z" fill="${dunkel}"/>` +
		`<path d="M${r1(x - 14 * s)} ${r1(y)}l${r1(4 * s)} ${r1(-10 * s)}l${r1(9 * s)} ${r1(-5 * s)}l${r1(4 * s)} ${r1(6 * s)}l${r1(-6 * s)} ${r1(9 * s)}z" fill="${mittel}"/>` +
		`<path d="M${r1(x - 10 * s)} ${r1(y - 10 * s)}l${r1(9 * s)} ${r1(-5 * s)}l${r1(3 * s)} ${r1(3 * s)}l${r1(-9 * s)} ${r1(4 * s)}z" fill="${hell}"/>`
	);
}

/** Feuer im Steinring an der Glüh-Stelle (wie im Wald, Farben wählbar). */
function feuer(gross = 1, stein = ['#8f8a80', '#c9c3b6']) {
	const fx = FX;
	const fy = FY;
	let steine = '';
	for (let i = 0; i < 9; i++) {
		const w = (i / 9) * Math.PI * 2;
		const sx = fx + Math.cos(w) * 24 * gross;
		const sy = fy + Math.sin(w) * 8 * gross;
		const rx = 6 + (i % 3);
		const ry = 4 + (i % 2);
		steine += `<ellipse cx="${r1(sx)}" cy="${r1(sy)}" rx="${rx}" ry="${ry}" fill="${stein[0]}"/><ellipse cx="${r1(sx - 1.2)}" cy="${r1(sy - 1.2)}" rx="${r1(rx * 0.7)}" ry="${r1(ry * 0.6)}" fill="${stein[1]}"/>`;
	}
	const g = gross;
	return (
		`<circle cx="${fx}" cy="${fy - 14}" r="${70 * g}" fill="url(#glut)"/>` +
		steine +
		`<path d="M${r1(fx - 19 * g)} ${fy - 2}l${r1(34 * g)} ${r1(-9 * g)}M${r1(fx + 19 * g)} ${fy - 2}l${r1(-34 * g)} ${r1(-9 * g)}M${fx - 4} ${fy + 2}l8 ${r1(-14 * g)}" stroke="#6e5226" stroke-width="5.5" stroke-linecap="round"/>` +
		`<g transform="translate(${fx} ${fy}) scale(${g}) translate(${-fx} ${-fy})">` +
		`<path d="M${fx} ${fy - 44}c13 12 15 22 9 31c-4 6 -14 6 -18 0c-6 -9 -2 -17 4 -22c1 5 3 7 5 7c2 -5 2 -10 0 -16z" fill="#fdc638"/>` +
		`<path d="M${fx + 1} ${fy - 26}c6 6 6 11 3 14c-2 3 -7 3 -9 0c-2 -4 0 -8 6 -14z" fill="#d9952f"/>` +
		`<path d="M${fx + 2} ${fy - 50}c-8 -12 7 -18 1 -32c-3 -8 4 -13 3 -20" fill="none" stroke="#f3f7f6" stroke-width="3" stroke-linecap="round" opacity=".6"/></g>`
	);
}

/** Sitzstamm mit Jahresringen. */
function sitzstamm(sx, sy, l = 50) {
	return (
		`<ellipse cx="${sx + l * 0.36}" cy="${sy + 7}" rx="${l * 0.68}" ry="4" fill="#000" opacity=".12"/>` +
		`<rect x="${sx - 14}" y="${sy - 10}" width="${l}" height="16" rx="7" fill="#7f5f33"/>` +
		`<rect x="${sx - 14}" y="${sy - 10}" width="${l}" height="5" rx="2.5" fill="#9a7744"/>` +
		`<ellipse cx="${sx + l - 14}" cy="${sy - 2}" rx="5" ry="8" fill="#e3cc98"/><ellipse cx="${sx + l - 14}" cy="${sy - 2}" rx="2.4" ry="4" fill="none" stroke="#b8975c" stroke-width="1"/>`
	);
}

/** Grasbüschel entlang einer Kante. */
function grasKante(f, z, farbe) {
	let d = '';
	for (let x = 14; x < B; x += 22 + z() * 46) {
		const y = f(x) + 3;
		const g = 7 + z() * 8;
		d += `M${r1(x - g * 0.5)} ${r1(y)}q${r1(g * 0.1)} ${r1(-g * 0.8)} ${r1(-g * 0.3)} ${r1(-g)}M${r1(x)} ${r1(y)}v${r1(-g * 1.25)}M${r1(x + g * 0.5)} ${r1(y)}q${r1(-g * 0.1)} ${r1(-g * 0.8)} ${r1(g * 0.35)} ${r1(-g)}`;
	}
	return `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="2" stroke-linecap="round"/>`;
}

/** Blumen in einem Feld um die Mitte. */
function blumen(z, n, breite, yVon, yBis, farben) {
	let s = '';
	for (let i = 0; i < n; i++) {
		const x = M - breite / 2 + z() * breite;
		const y = yVon + z() * (yBis - yVon);
		if (Math.abs(x - FX) < 44 && Math.abs(y - FY) < 20) continue;
		s += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(1.6 + z() * 1.3)}" fill="${farben[Math.floor(z() * farben.length)]}"/>`;
	}
	return s;
}

/* Kinder im Stil der Fußzeile (lib/landschaft/kit.ts): Beine, Jacke, Kopf, Haar. */
const HAUT = ['#f1c9a5', '#e2b08a', '#c9926a'];
const HOSE = '#3a4656';

/** Sitzendes Kind, Sitzfläche bei (x, y), Blick nach r (1 = rechts). Optional Stockbrot ins Feuer. */
function sitzKind(x, y, s, r, jacke, haar, haut = HAUT[0], stockbrot = false) {
	const kx = x + 0.4 * s * r;
	const ky = y - 10.2 * s;
	let stock = '';
	if (stockbrot) {
		const hx = x + 3 * s * r;
		const hy = y - 5 * s;
		const ex = FX + (hx < FX ? -10 : 10);
		const ey = FY - 22;
		stock =
			`<path d="M${r1(hx)} ${r1(hy)}L${r1(ex)} ${r1(ey)}" stroke="#7f5f33" stroke-width="${r1(0.7 * s)}" stroke-linecap="round"/>` +
			`<ellipse cx="${r1(ex)}" cy="${r1(ey)}" rx="${r1(2.2 * s)}" ry="${r1(1.3 * s)}" fill="#e9d3a0"/>`;
	}
	return (
		`<path d="M${r1(x)} ${r1(y)}h${r1(5 * s * r)}v${r1(3.2 * s)}" fill="none" stroke="${HOSE}" stroke-width="${r1(1.7 * s)}" stroke-linecap="round" stroke-linejoin="round"/>` +
		`<path d="M${r1(x - 3.2 * s)} ${r1(y)}L${r1(x - 2.4 * s)} ${r1(y - 6.6 * s)}Q${r1(x)} ${r1(y - 8.2 * s)} ${r1(x + 2.4 * s)} ${r1(y - 6.6 * s)}L${r1(x + 3.2 * s)} ${r1(y)}Z" fill="${jacke}"/>` +
		`<circle cx="${r1(kx)}" cy="${r1(ky)}" r="${r1(2.7 * s)}" fill="${haut}"/>` +
		`<path d="M${r1(kx - 2.8 * s)} ${r1(ky)}a${r1(2.8 * s)} ${r1(2.8 * s)} 0 0 1 ${r1(5.6 * s)} 0q${r1(-2.8 * s)} ${r1(-1.2 * s)} ${r1(-5.6 * s)} 0Z" fill="${haar}"/>` +
		stock
	);
}

/** Stehendes Kind, Füße bei (x, y). `rucksack`: Farbe eines Rucksacks auf dem Rücken. */
function stehKind(x, y, s, jacke, haar, haut = HAUT[0], rucksack = '') {
	const sack = rucksack
		? `<path d="M${r1(x - 4.6 * s)} ${r1(y - 4.6 * s)}v${r1(-5 * s)}q0 ${r1(-1.4 * s)} ${r1(1.4 * s)} ${r1(-1.4 * s)}h${r1(1.2 * s)}v${r1(6.6 * s)}z" fill="${rucksack}"/>`
		: '';
	return (
		`<ellipse cx="${r1(x + 2 * s)}" cy="${r1(y + 0.6)}" rx="${r1(5 * s)}" ry="${r1(1 * s)}" fill="#000" opacity=".12"/>` +
		`<path d="M${r1(x - 1.5 * s)} ${r1(y)}v${r1(-4.2 * s)}M${r1(x + 1.5 * s)} ${r1(y)}v${r1(-4.2 * s)}" stroke="${HOSE}" stroke-width="${r1(1.7 * s)}" stroke-linecap="round"/>` +
		sack +
		`<path d="M${r1(x - 3.4 * s)} ${r1(y - 3.8 * s)}L${r1(x - 2.6 * s)} ${r1(y - 10 * s)}Q${r1(x)} ${r1(y - 11.6 * s)} ${r1(x + 2.6 * s)} ${r1(y - 10 * s)}L${r1(x + 3.4 * s)} ${r1(y - 3.8 * s)}Z" fill="${jacke}"/>` +
		`<circle cx="${r1(x)}" cy="${r1(y - 13.6 * s)}" r="${r1(2.7 * s)}" fill="${haut}"/>` +
		`<path d="M${r1(x - 2.8 * s)} ${r1(y - 13.6 * s)}a${r1(2.8 * s)} ${r1(2.8 * s)} 0 0 1 ${r1(5.6 * s)} 0q${r1(-2.8 * s)} ${r1(-1.2 * s)} ${r1(-5.6 * s)} 0Z" fill="${haar}"/>`
	);
}

/** Schmetterling: zwei Flügelpaare. */
function schmetterling(x, y, f) {
	return `<path d="M${x} ${y}c-5 -6 -9 -2 -6 2c-3 3 1 6 6 -2zM${x} ${y}c5 -6 9 -2 6 2c3 3 -1 6 -6 -2z" fill="${f}"/><path d="M${x} ${y - 3}v6" stroke="#3a3326" stroke-width="1"/>`;
}

/* Lichtebene (nur Abend und Nacht, über dem Ton der Tageszeit): warme Fenster. */
const LICHT_DEFS =
	'<radialGradient id="schein" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd77a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd77a" stop-opacity="0"/></radialGradient>';
const LICHT = '#ffd77a';
const schein = (x, y, r) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="url(#schein)"/>`;
const lichtSvg = (inhalt) => svg(300, inhalt, LICHT_DEFS);

/** Boden im Schnitt, Farben je Welt. */
function boden(p, saat = 90) {
	const h = 120;
	const narbe = linie(10, [
		[3, 4, 0.2],
		[1.5, 11, 1.4]
	]);
	const s1 = linie(26, [
		[3, 3, 1.1],
		[1.5, 9, 0.4]
	]);
	const s2 = linie(58, [
		[6, 2, 2.3],
		[3, 7, 0.9]
	]);
	const s3 = linie(92, [
		[5, 3, 0.5],
		[2.5, 8, 2.8]
	]);
	const z = zufall(saat);
	let steine = '';
	for (let x = 20; x < B - 20; x += (p.steinAbstand ?? 46) + z() * 110) {
		const tief = z();
		const y = 34 + tief * 74;
		const rx = 5 + z() * (p.steinGroesse ?? 11);
		const f = tief < 0.4 ? p.stein[0] : tief < 0.75 ? p.stein[1] : p.stein[2];
		steine += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(rx * 0.62)}" fill="${f[0]}"/><ellipse cx="${r1(x - rx * 0.2)}" cy="${r1(y - rx * 0.2)}" rx="${r1(rx * 0.6)}" ry="${r1(rx * 0.32)}" fill="${f[1]}"/>`;
	}
	let wurzeln = '';
	for (let x = 60; x < B - 60; x += 150 + z() * 260) {
		const l = 22 + z() * 30;
		const k = (z() - 0.5) * 30;
		wurzeln += `M${r1(x)} 16q${r1(k)} ${r1(l * 0.5)} ${r1(k * 0.4)} ${r1(l)}M${r1(x + k * 0.3)} ${r1(16 + l * 0.45)}q${r1(-k * 0.6)} ${r1(l * 0.2)} ${r1(-k)} ${r1(l * 0.42)}`;
	}
	const [e0, e1, e2, e3] = p.erde;
	return svg(
		h,
		`<rect width="${B}" height="${h}" fill="${e0}"/>` +
			flaeche(s3, h, e0) +
			`<path d="${pfadBand(s2, s3)}" fill="${e1}"/>` +
			`<path d="${pfadBand(s1, s2)}" fill="${e2}"/>` +
			`<path d="${pfadBand(narbe, s1)}" fill="${e3}"/>` +
			`<path d="${pfadBand(() => 0, narbe)}" fill="${p.narbe}"/>` +
			`<path d="${punkte((x) => narbe(x) + 0.6)}" fill="none" stroke="${p.narbeKante}" stroke-width="1.4" opacity=".6"/>` +
			steine +
			`<path d="${wurzeln}" fill="none" stroke="${p.wurzel}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`
	);
}

const GLUT =
	'<radialGradient id="glut" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fdc638" stop-opacity=".5"/><stop offset="1" stop-color="#fdc638" stop-opacity="0"/></radialGradient>';
const verlauf = (id, a, b, c) =>
	`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/>${c ? `<stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>` : `<stop offset="1" stop-color="${b}"/>`}</linearGradient>`;

/* ════════════════════════════ ALM ════════════════════════════ */
const alm = {
	huegel() {
		const h = 200;
		// Gipfelkette aus einzelnen Spitzen (kachelbar: Abstand über den Rand gerechnet),
		// der Hauptgipfel mit Kreuz steht in der Mitte.
		const zg = zufall(17);
		const spitzen = [{ x: M, y: 10, s: 0.78 }];
		for (let x = 90; x < B; x += 170 + zg() * 90) {
			if (Math.abs(x - M) < 160) continue;
			spitzen.push({ x, y: 24 + zg() * 46, s: 0.62 + zg() * 0.3 });
		}
		const abstand = (a, b) => {
			const d = Math.abs(a - b) % B;
			return Math.min(d, B - d);
		};
		const gipfel = (x) =>
			Math.min(
				150,
				...spitzen.map((p) => p.y + p.s * abstand(x, p.x) * (1 + 0.25 * Math.sin(x * 0.05 + p.x)))
			) +
			wel(2.5, 37, 0.3, x) +
			wel(1.5, 71, 1.2, x);
		const fern = (x) =>
			84 -
			20 * Math.abs(Math.sin((Math.PI * 6 * x) / B + 2.1)) -
			8 * Math.abs(Math.sin((Math.PI * 17 * x) / B + 0.9));
		const vor = linie(150, [
			[12, 3, 1.4],
			[8, 7, 0.3],
			[3, 15, 2.2]
		]);
		const alm = linie(178, [
			[7, 2, 0.8],
			[4, 6, 2.6]
		]);
		const defs =
			verlauf('ferne', '#c4d3e3', '#d6e2ee') +
			verlauf('fels', '#7f97b3', '#93a9c3', '#adbfd4') +
			verlauf('vor', '#6f9f86', '#7fae8e') +
			verlauf('alm', '#a6cf8f', '#b4d79b') +
			`<clipPath id="gform"><path d="M0 ${h}L${punkte(gipfel, 4).slice(1)}L${B} ${h}Z"/></clipPath>` +
			`<clipPath id="fform"><path d="M0 ${h}L${punkte(fern, 6).slice(1)}L${B} ${h}Z"/></clipPath>`;
		const schneeLinie = (x) => 52 + wel(4, 13, 0.4, x) + wel(3, 29, 1.7, x);
		// Felsgrate: dunkle Linien von den Spitzen schräg nach unten (Schattenseite)
		let grate = '';
		for (const p of spitzen) {
			if (p.y > 62) continue;
			grate += `M${r1(p.x + 2)} ${r1(p.y + 6)}l${r1(14 + p.s * 10)} ${r1(30 + p.s * 18)}M${r1(p.x - 6)} ${r1(p.y + 14)}l${r1(-8)} ${r1(26)}`;
		}
		const schnee =
			`<g clip-path="url(#gform)">` +
			flanken(gipfel, h, '#4f6886', 0.5, 6, 3, 90) +
			`<path d="${punkte(schneeLinie, 8)}L${B} 0L0 0Z" fill="#f4f8fb"/>` +
			flanken((x) => Math.min(gipfel(x), schneeLinie(x)), h, '#b8c8da', 0.0, 6, 0, 0) +
			`<path d="${grate}" stroke="#55708f" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></g>` +
			`<path d="${punkte(gipfel, 4)}" fill="none" stroke="#ffffff" stroke-width="1.4" opacity=".8"/>`;
		// Gipfelkreuz auf dem Hauptgipfel
		let gx = M;
		for (let x = M - 40; x < M + 40; x += 1) if (gipfel(x) < gipfel(gx)) gx = x;
		const gy = gipfel(gx);
		const kreuz = `<path d="M${gx} ${r1(gy + 1)}v-15M${gx - 5} ${r1(gy - 10)}h10" stroke="#3c4a5c" stroke-width="1.8" stroke-linecap="round"/>`;
		// Waldzacken auf dem Vorberg
		const z = zufall(31);
		let zacken = '';
		for (let x = 8; x < B; x += 6 + z() * 10) {
			if (Math.sin((2 * Math.PI * 5 * x) / B + 0.4) < -0.25) continue;
			const hh = 7 + z() * 9;
			const y = vor(x) + 3;
			zacken += `M${r1(x - hh * 0.34)} ${r1(y)}L${r1(x)} ${r1(y - hh)}L${r1(x + hh * 0.34)} ${r1(y)}Z`;
		}
		// Almhütten und Kühe als Punkte auf der Almwiese
		let huetten = '';
		for (const hx of [380, 905, 1530, 2060]) {
			const y = alm(hx) + 4;
			huetten += `<path d="M${hx} ${y}v-6h12v6z" fill="#8a6a4a"/><path d="M${hx - 2} ${y - 6}l8 -5l8 5z" fill="#5d4a3a"/>`;
		}
		let kuehe = '';
		for (let i = 0; i < 18; i++) {
			const x = z() * B;
			const y = alm(x) + 8 + z() * 10;
			kuehe += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="2.6" ry="1.5" fill="${i % 3 ? '#f4efe6' : '#7a5a3c'}"/>`;
		}
		const inhalt =
			flaeche(fern, h, 'url(#ferne)') +
			`<g clip-path="url(#fform)">${flanken(fern, h, '#9fb2c8', 0.45, 10, 2, 40)}</g>` +
			flaeche(gipfel, h, 'url(#fels)') +
			schnee +
			kreuz +
			`<path d="${zacken}" fill="#4f7f6c"/>` +
			flaeche(vor, h, 'url(#vor)') +
			kante(vor, '#a9cdb3', 2, 0.85) +
			flaeche(alm, h, 'url(#alm)') +
			kante(alm, '#d3e9bf', 2, 0.9) +
			huetten +
			kuehe;
		return svg(h, inhalt, defs);
	},

	wald() {
		const h = 260;
		const kamm = linie(100, [
			[16, 2, 1.1],
			[9, 5, 2.4],
			[4, 11, 0.7]
		]);
		const hang = linie(154, [
			[14, 3, 2.8],
			[7, 7, 0.4],
			[3, 13, 1.9]
		]);
		const wiese = linie(208, [
			[11, 2, 0.3],
			[5, 6, 2.0],
			[2, 13, 1.1]
		]);
		const defs =
			verlauf('k', '#6f9e8a', '#5f9180') +
			verlauf('h', '#9cc98d', '#acd29a') +
			verlauf('w', '#bfe0a6', '#b4d99c');
		const z = zufall(52);
		// Lichter Bergwald am Kamm: Fichten und Lärchen gemischt, mit Lücken.
		const reihe = {};
		let laerchen = '';
		for (let x = 6; x < B; x += 16 + z() * 26) {
			if (Math.sin((2 * Math.PI * 4 * x) / B + 2.2) < -0.2) continue;
			const y = kamm(x) + 4;
			const hh = 24 + z() * 22;
			if (z() < 0.3) laerchen += laerche(x, y, hh, '#8aa64a', '#b5c96a');
			else fichte(x, y, hh, '#3f7466', '#56897a', reihe);
		}
		// Kreuzzaun (Schrägzaun) quer über den Hang
		let zaun = '';
		for (let x = 0; x < B; x += 24) {
			const y = hang(x) + 30;
			const y2 = hang(x + 24) + 30;
			zaun += `M${x} ${r1(y)}L${x + 30} ${r1(y2 - 14)}M${x + 8} ${r1(y - 14)}L${x + 32} ${r1(y2)}`;
		}
		const pfosten = (() => {
			let d = '';
			for (let x = 0; x < B; x += 48) d += `M${x} ${r1(hang(x) + 32)}v-18`;
			return d;
		})();
		// Einzelbäume auf dem Hang
		const baeume = [];
		for (let x = 40; x < B - 20; x += 60 + z() * 110) {
			if (z() < 0.35) continue;
			baeume.push({ x, y: hang(x) + 8 + z() * 16, h: 40 + z() * 30, art: z() });
		}
		baeume.sort((a, b) => a.y - b.y);
		let vorn = '';
		for (const b of baeume)
			vorn +=
				b.art < 0.4
					? laerche(b.x, b.y, b.h, '#7f9a3c', '#acc25e')
					: fichte(b.x, b.y, b.h, '#2c5f55', '#447a6a');
		// Felsbrocken
		let felsen = '';
		for (let i = 0; i < 14; i++) {
			const x = z() * B;
			felsen += fels(x, hang(x) + 18 + z() * 22, 0.6 + z() * 0.6, [
				'#8b919a',
				'#a9aeb5',
				'#d3d6da'
			]);
		}
		const inhalt =
			ausgabe(reihe) +
			laerchen +
			flaeche(kamm, h, 'url(#k)') +
			kante(kamm, '#9ec6b4', 2, 0.85) +
			flaeche(hang, h, 'url(#h)') +
			kante(hang, '#c6e3b4', 2, 0.9) +
			`<path d="${zaun}" stroke="#8a6a44" stroke-width="2" stroke-linecap="round" opacity=".85"/>` +
			`<path d="${pfosten}" stroke="#6e5232" stroke-width="2.6" stroke-linecap="round"/>` +
			felsen +
			vorn +
			flaeche(wiese, h, 'url(#w)') +
			kante(wiese, '#e2f2cf', 2.2, 0.9);
		return svg(h, inhalt, defs);
	},

	lager() {
		const h = 300;
		const wiese = (x) =>
			140 +
			12 * Math.sin((2 * Math.PI * 2 * x) / B + 0.3) +
			6 * Math.sin((2 * Math.PI * 5 * x) / B + 1.4);
		const vorn = (x) =>
			262 +
			9 * Math.sin((2 * Math.PI * 3 * x) / B + 0.6) +
			4 * Math.sin((2 * Math.PI * 8 * x) / B + 2);
		const defs =
			verlauf('w', '#b3d99a', '#9ccb86') +
			verlauf('v', '#84b673', '#72a964') +
			verlauf('weg', '#e6dcc4', '#d8c9a6') +
			verlauf('holz', '#9a6a3c', '#7d5330') +
			GLUT;
		const z = zufall(61);
		// Bäume an den Seiten: Lärchen und Fichten
		const baeume = [];
		for (let x = 30; x < B - 30; x += 40 + z() * 60) {
			if (Math.abs(x - M) < 360 || z() < 0.3) continue;
			baeume.push({
				x,
				y: wiese(x) + 18 + z() * 40,
				h: 74 + z() * 60,
				art: z()
			});
		}
		baeume.sort((a, b) => a.y - b.y);
		let wald = '';
		for (const b of baeume) {
			wald += `<ellipse cx="${r1(b.x + b.h * 0.3)}" cy="${r1(b.y + 2)}" rx="${r1(b.h * 0.38)}" ry="${r1(b.h * 0.06)}" fill="#6c9f5c" opacity=".45"/>`;
			wald +=
				b.art < 0.35
					? laerche(b.x, b.y, b.h, '#6f8c32', '#a0b852')
					: fichte(b.x, b.y, b.h, '#1f4f46', '#336a5c');
		}
		// Wanderweg
		const W = M - 120;
		const weg =
			`<path d="M${W - 60} ${h}C${W - 50} 262 ${W - 140} 236 ${W - 110} 206C${W - 86} 184 ${W - 150} 170 ${W - 176} 150L${W - 168} 149C${W - 140} 166 ${W - 56} 182 ${W - 70} 208C${W - 86} 234 ${W + 40} 258 ${W + 70} ${h}Z" fill="url(#weg)"/>` +
			`<path d="M${W - 60} ${h}C${W - 50} 262 ${W - 140} 236 ${W - 110} 206C${W - 86} 184 ${W - 150} 170 ${W - 176} 150" fill="none" stroke="#f4eddc" stroke-width="2.5" opacity=".8"/>`;
		// Almhütte: Steinsockel, Holzwände, breites Schindeldach, Geranien
		const hx = M + 70;
		const hy = 222;
		const bw = 150;
		const wh = 52;
		let bretter = '';
		for (let y = hy - 34; y > hy - wh - 32; y -= 7) bretter += `M${hx} ${y}h${bw}`;
		let schindeln = '';
		for (let i = 1; i < 6; i++) {
			const t = i / 6;
			schindeln += `M${r1(hx - 22 + 34 * t)} ${r1(hy - wh - 30 - 40 * t)}L${r1(hx + bw + 22 - 34 * t)} ${r1(hy - wh - 30 - 40 * t)}`;
		}
		const huette =
			`<ellipse cx="${hx + bw / 2 + 10}" cy="${hy + 4}" rx="${bw * 0.72}" ry="9" fill="#5f8f50" opacity=".5"/>` +
			// Sockel
			`<path d="M${hx - 4} ${hy}v-30h${bw + 8}v30z" fill="#9a958c"/>` +
			`<path d="M${hx - 4} ${hy - 30}h${bw + 8}v5h${-bw - 8}z" fill="#c4bfb4"/>` +
			`<path d="M${hx + 10} ${hy - 12}h22M${hx + 50} ${hy - 20}h30M${hx + 98} ${hy - 10}h26M${hx + 20} ${hy - 22}h14M${hx + 120} ${hy - 22}h18" stroke="#7d786f" stroke-width="1.4"/>` +
			// Holzwand
			`<path d="M${hx} ${hy - 30}v${-wh}h${bw}v${wh}z" fill="url(#holz)"/>` +
			`<path d="${bretter}" stroke="#6a4626" stroke-width="1.2" opacity=".7"/>` +
			`<path d="M${hx} ${hy - 30}v${-wh}h6v${wh}z" fill="#b07d4a" opacity=".6"/>` +
			// Giebelwand
			`<path d="M${hx + 18} ${hy - 30 - wh}L${hx + bw / 2} ${hy - 30 - wh - 34}L${hx + bw - 18} ${hy - 30 - wh}Z" fill="#8a5c33"/>` +
			// Dach (breit, Schindeln)
			`<path d="M${hx - 26} ${hy - wh - 26}L${hx + bw / 2} ${hy - wh - 74}L${hx + bw + 26} ${hy - wh - 26}L${hx + bw + 18} ${hy - wh - 20}L${hx + bw / 2} ${hy - wh - 62}L${hx - 18} ${hy - wh - 20}Z" fill="#5a4636"/>` +
			`<path d="M${hx - 26} ${hy - wh - 26}L${hx + bw / 2} ${hy - wh - 74}L${hx + bw / 2} ${hy - wh - 68}L${hx - 20} ${hy - wh - 23}Z" fill="#7a6250"/>` +
			`<path d="M${hx + bw / 2 - 20} ${hy - wh - 50}L${hx + bw / 2} ${hy - wh - 64}M${hx + bw / 2 + 20} ${hy - wh - 50}L${hx + bw / 2} ${hy - wh - 64}" stroke="#4a382a" stroke-width="1.2"/>` +
			`<path d="M${hx - 18} ${hy - wh - 20}h${bw + 36}" stroke="#3f3024" stroke-width="2.2"/>` +
			// Kamin mit Rauch
			`<path d="M${hx + bw - 46} ${hy - wh - 44}v-20h12v12z" fill="#9a958c"/><path d="M${hx + bw - 47} ${hy - wh - 66}h14v4h-14z" fill="#6f6a62"/>` +
			`<path d="M${hx + bw - 40} ${hy - wh - 70}c-8 -10 6 -16 0 -28c-4 -8 4 -12 2 -20" fill="none" stroke="#f3f7f6" stroke-width="3" stroke-linecap="round" opacity=".55"/>` +
			// Tür
			`<path d="M${hx + 96} ${hy - 30}v-40h24v40z" fill="#5a3b20"/><path d="M${hx + 96} ${hy - 70}h24v4h-24z" fill="#3f2a17"/><circle cx="${hx + 115}" cy="${hy - 50}" r="1.6" fill="#e0c27a"/>` +
			// Fenster mit Läden und Geranien
			[hx + 22, hx + 58]
				.map(
					(fx) =>
						`<rect x="${fx}" y="${hy - 72}" width="22" height="20" fill="#f6efd8"/><path d="M${fx + 11} ${hy - 72}v20M${fx} ${hy - 62}h22" stroke="#7d5330" stroke-width="1.6"/>` +
						`<rect x="${fx - 9}" y="${hy - 73}" width="8" height="22" fill="#2f6a4e"/><rect x="${fx + 23}" y="${hy - 73}" width="8" height="22" fill="#2f6a4e"/>` +
						`<rect x="${fx - 3}" y="${hy - 52}" width="28" height="6" fill="#7d5330"/>` +
						`<path d="M${fx - 2} ${hy - 52}a3 3 0 0 1 5 -3a3 3 0 0 1 5 0a3 3 0 0 1 5 -1a3 3 0 0 1 6 1a3 3 0 0 1 5 3z" fill="#2f7a3e"/>` +
						[0, 6, 12, 18, 24]
							.map(
								(d) =>
									`<circle cx="${fx + d}" cy="${hy - 55 - (d % 12 ? 1 : 0)}" r="2.2" fill="#d6283a"/>`
							)
							.join('')
				)
				.join('') +
			// Bank vor der Hütte
			`<path d="M${hx + 18} ${hy - 6}h56M${hx + 22} ${hy - 6}v6M${hx + 70} ${hy - 6}v6" stroke="#6a4626" stroke-width="3" stroke-linecap="round"/>`;
		// Holzbrunnen links
		const bx = M - 260;
		const by = 232;
		const brunnen =
			`<ellipse cx="${bx + 30}" cy="${by + 3}" rx="44" ry="5" fill="#5f8f50" opacity=".5"/>` +
			`<path d="M${bx} ${by}l4 -18h52l4 18z" fill="#7d5330"/><path d="M${bx + 4} ${by - 18}h52v4h-52z" fill="#a8794a"/>` +
			`<path d="M${bx + 8} ${by - 14}h44v3h-44z" fill="#6fa8c8"/>` +
			`<path d="M${bx + 52} ${by - 18}v-30" stroke="#6a4626" stroke-width="5" stroke-linecap="round"/>` +
			`<path d="M${bx + 52} ${by - 40}h-14" stroke="#8f8a80" stroke-width="2.4" stroke-linecap="round"/>` +
			`<path d="M${bx + 38} ${by - 40}q-2 10 -1 22" fill="none" stroke="#9cc9e0" stroke-width="2" stroke-linecap="round" opacity=".9"/>`;
		// Gelber Wanderwegweiser mit rot-weiß-roter Marke
		const wx = M - 168;
		const wy = 216;
		const schild = (y, rechts) =>
			rechts
				? `<path d="M${wx - 4} ${y}h46l9 7l-9 7h-46z" fill="#f3c63a"/><path d="M${wx + 2} ${y + 5}h22M${wx + 2} ${y + 9}h30" stroke="#3a3326" stroke-width="1.3"/><path d="M${wx + 31} ${y + 2}h7v10h-7z" fill="#c8102e"/><path d="M${wx + 33.3} ${y + 2}h2.4v10h-2.4z" fill="#ffffff"/>`
				: `<path d="M${wx + 4} ${y}h-46l-9 7l9 7h46z" fill="#e8b92e"/><path d="M${wx - 2} ${y + 5}h-24M${wx - 2} ${y + 9}h-32" stroke="#3a3326" stroke-width="1.3"/>`;
		const wegweiser =
			`<ellipse cx="${wx + 8}" cy="${wy + 1}" rx="22" ry="4" fill="#5f8f50" opacity=".5"/>` +
			`<rect x="${wx - 3}" y="${wy - 86}" width="6" height="87" rx="2" fill="#8a8f96"/>` +
			`<rect x="${wx - 3}" y="${wy - 86}" width="2" height="87" rx="1" fill="#b9bdc2"/>` +
			schild(wy - 82, true) +
			schild(wy - 64, false) +
			schild(wy - 46, true);
		// Kuh rechts, grasend
		const kx = M + 330;
		const ky = 250;
		const kuh =
			`<ellipse cx="${kx}" cy="${ky + 2}" rx="34" ry="4" fill="#5f8f50" opacity=".5"/>` +
			`<path d="M${kx - 26} ${ky}v-14M${kx - 18} ${ky}v-14M${kx + 14} ${ky}v-14M${kx + 22} ${ky}v-14" stroke="#5a4232" stroke-width="4" stroke-linecap="round"/>` +
			`<path d="M${kx - 32} ${ky - 12}c0 -18 10 -22 30 -22s32 4 32 20c0 8 -6 10 -30 10s-32 0 -32 -8z" fill="#f4efe6"/>` +
			`<path d="M${kx - 14} ${ky - 33}c6 4 8 12 2 18c-6 4 -14 0 -14 -8c0 -6 6 -12 12 -10zM${kx + 14} ${ky - 30}c8 0 14 6 12 14c-8 2 -16 0 -18 -6c0 -4 2 -8 6 -8z" fill="#8a5a36"/>` +
			`<path d="M${kx + 30} ${ky - 22}c8 2 12 12 10 22c-2 4 -10 4 -12 0c-2 -6 -4 -14 2 -22z" fill="#8a5a36"/>` +
			`<path d="M${kx + 34} ${ky - 2}c2 3 6 3 8 0" stroke="#e8b0a0" stroke-width="3" stroke-linecap="round" fill="none"/>` +
			`<path d="M${kx + 30} ${ky - 22}l-4 -6M${kx + 38} ${ky - 20}l4 -6" stroke="#e8dcc0" stroke-width="2" stroke-linecap="round"/>` +
			`<circle cx="${kx + 28}" cy="${ky - 8}" r="3.2" fill="#d9b23a"/>` +
			`<path d="M${kx - 32} ${ky - 18}q-8 4 -6 16" stroke="#8a5a36" stroke-width="2" fill="none" stroke-linecap="round"/>`;
		const felsen =
			fels(M + 250, 238, 1.3, ['#8b919a', '#a9aeb5', '#d3d6da']) +
			fels(M - 330, 252, 1, ['#8b919a', '#a9aeb5', '#d3d6da']) +
			fels(M + 470, 214, 0.9, ['#8b919a', '#a9aeb5', '#d3d6da']);
		const inhalt =
			flaeche(wiese, h, 'url(#w)') +
			wald +
			weg +
			blumen(z, 46, 900, 196, 268, [
				'#ffffff',
				'#ffffff',
				'#3b5bd6',
				'#2e48b8',
				'#f4d23c',
				'#e98aa6'
			]) +
			felsen +
			brunnen +
			wegweiser +
			huette +
			// Milchkannen neben der Hütte
			[hx - 22, hx - 10]
				.map(
					(x) =>
						`<path d="M${x - 5} ${hy}v-14q0 -3 3 -4v-3h4v3q3 1 3 4v14z" fill="#c9ced3"/><path d="M${x - 5} ${hy - 14}h3v14h-3z" fill="#e6e9ec"/><path d="M${x - 2} ${hy - 21}h4v2h-4z" fill="#8f969c"/>`
				)
				.join('') +
			kuh +
			stehKind(M - 138, 226, 2.6, '#c0392b', '#6b4a2f', HAUT[1], '#2f6a4e') +
			sitzstamm(FX - 78, FY + 6) +
			sitzKind(FX - 76, FY - 4, 2.6, 1, '#1d4e89', '#3b2a1e', HAUT[0], true) +
			sitzKind(FX - 54, FY - 4, 2.6, 1, '#f5c542', '#8a5a2e', HAUT[2]) +
			schmetterling(M - 300, 214, '#f5c542') +
			schmetterling(M + 210, 200, '#ffffff') +
			feuer(0.9, ['#8f8a80', '#c9c3b6']) +
			flaeche(vorn, h, 'url(#v)') +
			kante(vorn, '#a6d293', 2, 0.9) +
			grasKante(vorn, z, '#5f9250');
		return svg(h, inhalt, defs);
	},

	licht() {
		// Maße wie in lager(): Hütte bei hx = M + 70, hy = 222.
		const hx = M + 70;
		const hy = 222;
		let s = '';
		for (const fx of [hx + 22, hx + 58])
			s +=
				schein(fx + 11, hy - 63, 30) +
				`<rect x="${fx}" y="${hy - 72}" width="22" height="17" fill="${LICHT}"/>` +
				`<path d="M${fx + 11} ${hy - 72}v17M${fx} ${hy - 62}h22" stroke="#5a3b20" stroke-width="1.6"/>`;
		s += schein(hx + 108, hy - 50, 26) + `<path d="M${hx + 100} ${hy - 30}v-36h4v36z" fill="${LICHT}" opacity=".8"/>`;
		return lichtSvg(s);
	},

	boden: () =>
		boden({
			erde: ['#3f3a35', '#5b544c', '#7a7268', '#958b7c'],
			narbe: '#6a9e57',
			narbeKante: '#6a6258',
			wurzel: '#b9b0a2',
			steinGroesse: 15,
			steinAbstand: 30,
			stein: [
				['#b9bcc0', '#dadcdf'],
				['#9a9ea3', '#bfc2c6'],
				['#73777c', '#8f9398']
			]
		}),

	wiese: {
		oben: '#bfe0a6',
		mitte: '#b3d89a',
		unten: '#a8d18e',
		licht: 'rgba(226, 240, 190, 0.7)'
	}
};

/* ════════════════════════════ ZELTLAGER ════════════════════════════ */
const zelt = {
	huegel() {
		const h = 200;
		const fern = linie(72, [
			[16, 2, 2.6],
			[9, 5, 0.8],
			[3, 12, 1.9]
		]);
		const mitte = linie(108, [
			[18, 3, 0.4],
			[9, 7, 2.2],
			[3, 15, 0.9]
		]);
		const ufer = (x) => 150 + wel(4, 3, 1.1, x) + wel(2, 9, 0.2, x);
		const defs =
			verlauf('a', '#b9d1bf', '#a9c7b1') +
			verlauf('b', '#7ea88a', '#6d9a7a') +
			verlauf('see', '#9cc7d3', '#b9dae0') +
			verlauf('u', '#86b27a', '#78a86d');
		const z = zufall(73);
		// Dichter Wald als Zackenteppich auf beiden Hügelketten
		const zackenAuf = (f, dichte, hMin, hMax, farbe) => {
			let d = '';
			for (let x = 4; x < B; x += dichte + z() * dichte) {
				const hh = hMin + z() * (hMax - hMin);
				const y = f(x) + 3;
				d += `M${r1(x - hh * 0.34)} ${r1(y)}L${r1(x)} ${r1(y - hh)}L${r1(x + hh * 0.34)} ${r1(y)}Z`;
			}
			return `<path d="${d}" fill="${farbe}"/>`;
		};
		// See zwischen den Hügeln mit Steg, Boot und Glitzern
		const seeVon = 760;
		const seeBis = 1740;
		const see = `<path d="M${seeVon} ${r1(ufer(seeVon))}C${seeVon + 120} 128 ${seeBis - 120} 128 ${seeBis} ${r1(ufer(seeBis))}L${seeBis} 200L${seeVon} 200Z" fill="url(#see)"/>`;
		let glitzer = '';
		for (let i = 0; i < 26; i++) {
			const x = seeVon + 80 + z() * (seeBis - seeVon - 160);
			const y = 140 + z() * 14;
			glitzer += `M${r1(x)} ${r1(y)}h${r1(6 + z() * 14)}`;
		}
		const steg = `<path d="M${M + 140} 150h70" stroke="#8a6a44" stroke-width="3"/><path d="M${M + 148} 150v6M${M + 170} 150v6M${M + 192} 150v6M${M + 208} 150v6" stroke="#6e5232" stroke-width="2"/>`;
		const boot = `<path d="M${M - 230} 146h26l-4 5h-18z" fill="#c0501a"/><path d="M${M - 219} 146v-14l9 12z" fill="#fdfdf8"/>`;
		const inhalt =
			flaeche(fern, h, 'url(#a)') +
			zackenAuf(fern, 6, 6, 12, '#94b89f') +
			kante(fern, '#d6e6d8', 1.6, 0.8) +
			see +
			`<path d="${glitzer}" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity=".75"/>` +
			steg +
			boot +
			`<g>${zackenAuf(mitte, 5, 9, 18, '#4f7f5c')}</g>` +
			`<path d="M0 ${h}L${punkte((x) => (x > seeVon && x < seeBis ? Math.max(mitte(x), ufer(x) + 30) : mitte(x))).slice(1)}L${B} ${h}Z" fill="url(#b)"/>` +
			kante(
				(x) => (x > seeVon && x < seeBis ? Math.max(mitte(x), ufer(x) + 30) : mitte(x)),
				'#a9cbb0',
				2,
				0.8
			) +
			`<path d="M${seeVon} ${r1(ufer(seeVon))}C${seeVon + 120} 128 ${seeBis - 120} 128 ${seeBis} ${r1(ufer(seeBis))}" fill="none" stroke="#e3f0f2" stroke-width="1.6" opacity=".8"/>`;
		return svg(h, inhalt, defs);
	},

	wald() {
		const h = 260;
		const kamm = linie(92, [
			[16, 2, 0.6],
			[9, 5, 2.9],
			[4, 10, 1.3]
		]);
		const hang = linie(148, [
			[14, 3, 1.7],
			[7, 6, 0.2],
			[3, 14, 2.6]
		]);
		const wiese = linie(206, [
			[11, 2, 2.4],
			[6, 5, 1.0],
			[2.5, 12, 0.3]
		]);
		const defs =
			verlauf('k', '#5f9670', '#4f8862') +
			verlauf('h', '#7fb27a', '#8fbd84') +
			verlauf('w', '#bcd9a4', '#b2d39b');
		const z = zufall(83);
		// Sehr dichter Nadelwald: zwei Reihen, kaum Lücken
		const reihe = {};
		for (let x = 4; x < B; x += 10 + z() * 14)
			fichte(x, kamm(x) + 4, 26 + z() * 24, '#2f6648', '#45805e', reihe);
		const reihe2 = {};
		for (let x = 10; x < B; x += 16 + z() * 22) {
			if (Math.sin((2 * Math.PI * 3 * x) / B + 0.2) < -0.4) continue;
			fichte(
				x,
				hang(x) + 6 + z() * 8,
				48 + z() * 34,
				z() < 0.5 ? '#1d4f38' : '#235a40',
				'#3a7556',
				reihe2
			);
		}
		// Ein paar Birken als helle Akzente
		let birken = '';
		for (let x = 140; x < B; x += 280 + z() * 260) {
			const y = hang(x) + 12;
			const hh = 54 + z() * 20;
			birken +=
				`<path d="M${r1(x)} ${r1(y)}v${r1(-hh * 0.75)}" stroke="#f3f0e6" stroke-width="3.4"/>` +
				`<path d="M${r1(x - 1)} ${r1(y - hh * 0.2)}h3M${r1(x - 1)} ${r1(y - hh * 0.42)}h3M${r1(x - 1)} ${r1(y - hh * 0.6)}h3" stroke="#3b3a36" stroke-width="1.2"/>` +
				laubbaum(x, y - hh * 0.08, hh * 0.8, '#6c9a44', '#8dbb52', '#c3dc7a', z);
		}
		const inhalt =
			ausgabe(reihe) +
			flaeche(kamm, h, 'url(#k)') +
			kante(kamm, '#94c09c', 2, 0.85) +
			flaeche(hang, h, 'url(#h)') +
			kante(hang, '#b2d6a6', 2, 0.9) +
			ausgabe(reihe2) +
			birken +
			flaeche(wiese, h, 'url(#w)') +
			kante(wiese, '#dcecc8', 2.2, 0.9);
		return svg(h, inhalt, defs);
	},

	lager() {
		const h = 300;
		const wiese = (x) =>
			136 +
			14 * Math.sin((2 * Math.PI * 2 * x) / B + 1.1) +
			6 * Math.sin((2 * Math.PI * 5 * x) / B + 0.4);
		const vorn = (x) =>
			262 +
			9 * Math.sin((2 * Math.PI * 3 * x) / B + 2.2) +
			4 * Math.sin((2 * Math.PI * 8 * x) / B + 1);
		const defs =
			verlauf('w', '#b2d39c', '#97c287') +
			verlauf('v', '#7fae72', '#6c9f63') +
			verlauf('platz', '#d9cfa9', '#cbbd92') +
			GLUT;
		const z = zufall(94);
		const baeume = [];
		for (let x = 30; x < B - 30; x += 30 + z() * 46) {
			if (Math.abs(x - M) < 420 || z() < 0.2) continue;
			baeume.push({ x, y: wiese(x) + 14 + z() * 40, h: 80 + z() * 64, t: z() });
		}
		baeume.sort((a, b) => a.y - b.y);
		let wald = '';
		for (const b of baeume) {
			wald += `<ellipse cx="${r1(b.x + b.h * 0.3)}" cy="${r1(b.y + 2)}" rx="${r1(b.h * 0.4)}" ry="${r1(b.h * 0.07)}" fill="#6c9f63" opacity=".45"/>`;
			wald +=
				b.t < 0.5
					? fichte(b.x, b.y, b.h, '#164f3a', '#2a6648')
					: fichte(b.x, b.y, b.h, '#0f4430', '#1f5a40');
		}
		// Platz: festgetretene Fläche um das Feuer
		const platz = `<ellipse cx="${M + 10}" cy="248" rx="300" ry="34" fill="url(#platz)" opacity=".7"/>`;
		// Jurte: dunkle Zeltbahnen, Kreuz oben, Rauchloch
		const jx = M + 150;
		const jy = 214;
		const jurte =
			`<ellipse cx="${jx + 10}" cy="${jy + 4}" rx="110" ry="10" fill="#4f7f48" opacity=".5"/>` +
			`<path d="M${jx - 86} ${jy}v-46l86 -40l86 40v46z" fill="#2c2a26"/>` +
			`<path d="M${jx - 86} ${jy - 46}l86 -40v46l-86 40z" fill="#3c3933"/>` +
			`<path d="M${jx - 86} ${jy - 46}l86 -40l86 40" fill="none" stroke="#56524a" stroke-width="2"/>` +
			`<path d="M${jx - 58} ${jy}v-58M${jx - 29} ${jy}v-72M${jx + 29} ${jy}v-72M${jx + 58} ${jy}v-58" stroke="#1d1b18" stroke-width="1.4" opacity=".7"/>` +
			`<path d="M${jx - 18} ${jy}v-38h36v38z" fill="#c0501a"/><path d="M${jx - 18} ${jy - 38}l18 12l18 -12" fill="none" stroke="#8a3410" stroke-width="2"/>` +
			`<path d="M${jx - 6} ${jy - 86}h12l-2 -8h-8z" fill="#56524a"/>` +
			`<path d="M${jx} ${jy - 96}c-6 -10 6 -14 0 -26c-3 -8 4 -12 2 -18" fill="none" stroke="#f3f7f6" stroke-width="3" stroke-linecap="round" opacity=".5"/>` +
			`<path d="M${jx - 86} ${jy - 46}l-24 50M${jx + 86} ${jy - 46}l24 50" stroke="#8a7a5a" stroke-width="1.2" opacity=".8"/>`;
		// Kleine Zelte (Kohten-artig hell, Spitzzelte orange)
		const spitz = (x, y, s, hell, dunkel, tuer) =>
			`<ellipse cx="${x + 18 * s}" cy="${y + 2}" rx="${46 * s}" ry="${5 * s}" fill="#4f7f48" opacity=".45"/>` +
			`<path d="M${x} ${y - 46 * s}L${x + 34 * s} ${y - 42 * s}L${x + 54 * s} ${y - 3 * s}L${x + 22 * s} ${y}Z" fill="${dunkel}"/>` +
			`<path d="M${x - 28 * s} ${y}L${x} ${y - 46 * s}L${x + 28 * s} ${y}Z" fill="${hell}"/>` +
			`<path d="M${x - 9 * s} ${y}L${x} ${y - 26 * s}L${x + 9 * s} ${y}Z" fill="${tuer}"/>` +
			`<path d="M${x} ${y - 46 * s}l${-40 * s} ${48 * s}M${x + 34 * s} ${y - 42 * s}l${36 * s} ${44 * s}" stroke="#8a7a5a" stroke-width="1" opacity=".7"/>`;
		const zelte =
			spitz(M - 250, 194, 1.05, '#e88a4a', '#c0501a', '#23361f') +
			spitz(M - 340, 212, 1.4, '#f0e6cc', '#d4c499', '#2f5d2a') +
			spitz(M + 420, 190, 0.95, '#e88a4a', '#c0501a', '#23361f') +
			spitz(M + 330, 206, 1.3, '#f0e6cc', '#d4c499', '#2f5d2a');
		// Fahnenmast mit Lagerfahne (Wind von links)
		const fmx = M - 120;
		const fahne =
			`<path d="M${fmx} 230V92" stroke="#7f5f33" stroke-width="3.2" stroke-linecap="round"/>` +
			`<circle cx="${fmx}" cy="90" r="3" fill="#f2c14e"/>` +
			`<path d="M${fmx + 1} 96c14 -4 26 4 40 0s24 -4 30 0v30c-6 -4 -16 -4 -30 0s-26 -4 -40 0z" fill="#2f5d2a"/>` +
			`<path d="M${fmx + 1} 108c14 -4 26 4 40 0s24 -4 30 0v6c-6 -4 -16 -4 -30 0s-26 -4 -40 0z" fill="#f2c14e"/>` +
			`<path d="M${fmx + 34} 112l6 -10l6 10z" fill="#fdfdf8"/>` +
			`<path d="M${fmx} 230l-18 4M${fmx} 230l16 4" stroke="#8a7a5a" stroke-width="1.2"/>`;
		// Wäscheleine zwischen zwei Bäumen mit bunten Tüchern
		const lx = M - 420;
		const leine =
			`<path d="M${lx} 210V160M${lx + 140} 206V158" stroke="#7f5f33" stroke-width="3" stroke-linecap="round"/>` +
			`<path d="M${lx} 168Q${lx + 70} 184 ${lx + 140} 166" fill="none" stroke="#e8e0cc" stroke-width="1.2"/>` +
			[
				[lx + 22, '#c0501a'],
				[lx + 48, '#f2c14e'],
				[lx + 76, '#3f8dbf'],
				[lx + 104, '#fdfdf8']
			]
				.map(
					([x, f], i) =>
						`<path d="M${x} ${174 + (i === 1 || i === 2 ? 3 : 0)}h16v${18 + (i % 2) * 6}h-16z" fill="${f}"/>`
				)
				.join('');
		// Feuerkreis aus Sitzstämmen
		const sitze =
			sitzstamm(FX - 92, FY + 4, 54) +
			sitzstamm(FX + 44, FY + 8, 50) +
			`<rect x="${FX - 30}" y="${FY - 34}" width="60" height="12" rx="6" fill="#7f5f33" opacity=".95"/><rect x="${FX - 30}" y="${FY - 34}" width="60" height="4" rx="2" fill="#9a7744"/>`;
		// Wimpelkette von der Jurte zum Fahnenmast
		const A = [fmx, 132];
		const E = [jx - 4, jy - 84];
		const C = [(A[0] + E[0]) / 2, Math.max(A[1], E[1]) + 30];
		const q = (t) => [
			(1 - t) ** 2 * A[0] + 2 * (1 - t) * t * C[0] + t * t * E[0],
			(1 - t) ** 2 * A[1] + 2 * (1 - t) * t * C[1] + t * t * E[1]
		];
		let wimpel = `<path d="M${A[0]} ${A[1]}Q${r1(C[0])} ${r1(C[1])} ${E[0]} ${E[1]}" fill="none" stroke="#7f5f33" stroke-width="1.3"/>`;
		const farben = ['#c0501a', '#f2c14e', '#2f5d2a', '#fdfdf8'];
		for (let i = 1; i <= 9; i++) {
			const [x0, y0] = q(i / 10 - 0.03);
			const [x1, y1] = q(i / 10 + 0.03);
			const [xm, ym] = q(i / 10);
			wimpel += `<path d="M${r1(x0)} ${r1(y0)}L${r1(x1)} ${r1(y1)}L${r1(xm)} ${r1(ym + 12)}Z" fill="${farben[i % 4]}"/>`;
		}
		// Holzstapel neben der Jurte
		let holz = '';
		for (let r = 0; r < 3; r++)
			for (let i = 0; i < 4 - r; i++) {
				const x = jx + 104 + i * 11 + r * 5.5;
				const y = jy - 5 - r * 9;
				holz += `<circle cx="${x}" cy="${y}" r="5" fill="#9a7744"/><circle cx="${x}" cy="${y}" r="2.4" fill="#e3cc98"/>`;
			}
		const inhalt =
			flaeche(wiese, h, 'url(#w)') +
			wald +
			platz +
			blumen(z, 22, 1000, 196, 268, ['#fdfdf8', '#f2c14e', '#e7a0a0']) +
			leine +
			zelte +
			jurte +
			holz +
			fahne +
			wimpel +
			// Kanu kieloben im Gras, Paddel daneben
			`<path d="M${M + 96} 252q48 -16 104 0q-52 8 -104 0z" fill="#c0501a"/><path d="M${M + 96} 252q48 -16 104 0q-52 -6 -104 0z" fill="#e06a2c"/>` +
			`<path d="M${M + 112} 258l70 -4" stroke="#8a6a44" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="${M + 186}" cy="254" rx="7" ry="3" fill="#8a6a44"/>` +
			sitze +
			sitzKind(FX - 98, FY - 6, 2.7, 1, '#2f5d2a', '#3b2a1e', HAUT[0], true) +
			sitzKind(FX - 74, FY - 6, 2.7, 1, '#f2c14e', '#8a5a2e', HAUT[1]) +
			sitzKind(FX + 50, FY - 2, 2.7, -1, '#c0501a', '#2a1d14', HAUT[2], true) +
			sitzKind(FX + 72, FY - 2, 2.7, -1, '#3f8dbf', '#c9a26a', HAUT[0]) +
			stehKind(fmx + 18, 230, 2.6, '#fdfdf8', '#5a3b22', HAUT[1]) +
			// Dreibein mit Hordentopf über dem Feuer
			`<path d="M${FX - 34} ${FY + 4}L${FX} ${FY - 92}L${FX + 34} ${FY + 4}M${FX} ${FY - 92}l6 96" stroke="#6e5226" stroke-width="3" stroke-linecap="round" fill="none"/>` +
			`<path d="M${FX} ${FY - 92}v22" stroke="#3a3326" stroke-width="1.4"/>` +
			`<path d="M${FX - 13} ${FY - 70}h26v14a8 8 0 0 1 -8 8h-10a8 8 0 0 1 -8 -8z" fill="#3a3a3a"/><path d="M${FX - 15} ${FY - 71}h30v3h-30z" fill="#5a5a5a"/>` +
			`<path d="M${FX - 4} ${FY - 74}c-4 -8 4 -10 0 -18" fill="none" stroke="#f3f7f6" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>` +
			feuer(1.15, ['#9a8f7c', '#d2c8b2']) +
			flaeche(vorn, h, 'url(#v)') +
			kante(vorn, '#9cc68c', 2, 0.9) +
			grasKante(vorn, z, '#5f9458');
		return svg(h, inhalt, defs);
	},

	licht() {
		// Maße wie in lager(): Jurte bei jx = M + 150, jy = 214; Zelte und Wimpel wie dort.
		const jx = M + 150;
		const jy = 214;
		let s = schein(jx, jy - 20, 60) + `<path d="M${jx - 18} ${jy}v-38h36v38z" fill="${LICHT}"/><path d="M${jx - 18} ${jy - 38}l18 12l18 -12" fill="none" stroke="#c0501a" stroke-width="2"/>`;
		for (const [x, y, k] of [
			[M - 250, 194, 1.05],
			[M - 340, 212, 1.4],
			[M + 420, 190, 0.95],
			[M + 330, 206, 1.3]
		])
			s += schein(x, y - 10 * k, 30 * k) + `<path d="M${x - 9 * k} ${y}L${x} ${y - 26 * k}L${x + 9 * k} ${y}Z" fill="${LICHT}" opacity=".9"/>`;
		// Lichterkette entlang der Wimpelleine
		const fmx = M - 120;
		const A = [fmx, 132];
		const E = [jx - 4, jy - 84];
		const C = [(A[0] + E[0]) / 2, Math.max(A[1], E[1]) + 30];
		for (let i = 1; i < 20; i++) {
			const t = i / 20;
			const x = (1 - t) ** 2 * A[0] + 2 * (1 - t) * t * C[0] + t * t * E[0];
			const y = (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * C[1] + t * t * E[1];
			s += schein(x, y + 2, 7) + `<circle cx="${r1(x)}" cy="${r1(y + 2)}" r="1.8" fill="#fff3c4"/>`;
		}
		return lichtSvg(s);
	},

	boden: () =>
		boden(
			{
				erde: ['#4a3519', '#6b4c22', '#8a6534', '#a37a44'],
				narbe: '#5a8f52',
				narbeKante: '#7f5f33',
				wurzel: '#cdb07a',
				stein: [
					['#cdb07a', '#e3cc98'],
					['#b8975c', '#cdb07a'],
					['#8a6a3b', '#a17d49']
				]
			},
			91
		),

	wiese: {
		oben: '#b4d39e',
		mitte: '#a8cc93',
		unten: '#9ec58a',
		licht: 'rgba(214, 228, 170, 0.7)'
	}
};

/* ════════════════════════════ HOFKIRCHEN ════════════════════════════ */
const hofkirchen = {
	huegel() {
		const h = 200;
		const fern = linie(70, [
			[12, 2, 1.9],
			[7, 4, 0.4],
			[3, 9, 2.6]
		]);
		const vorn = linie(112, [
			[14, 2, 0.7],
			[8, 5, 2.3],
			[3, 11, 1.4]
		]);
		const defs = verlauf('a', '#cfdcca', '#bfd1b9') + verlauf('b', '#a9c79a', '#97bb88');
		const z = zufall(103);
		// Felder-Flickenteppich (Innviertel/Hausruck): Streifen in Grün, Gold, Braun
		const feldFarben = ['#b9d4a1', '#e1d08a', '#a9c98f', '#cbb57a', '#c3dba8', '#d9c27a'];
		let felder = '';
		for (let i = 0; i < 46; i++) {
			const x = (i / 46) * B + z() * 30;
			const y = vorn(x) + 10 + z() * 50;
			const w = 60 + z() * 80;
			const hh = 8 + z() * 9;
			const neig = (z() - 0.5) * 8;
			felder += `<path d="M${r1(x)} ${r1(y)}l${r1(w)} ${r1(neig)}l${r1(-8)} ${r1(hh)}l${r1(-w + 2)} ${r1(-neig + 1)}z" fill="${feldFarben[i % feldFarben.length]}" opacity=".85"/>`;
		}
		let fernFelder = '';
		for (let i = 0; i < 30; i++) {
			const x = z() * B;
			const y = fern(x) + 8 + z() * 26;
			fernFelder += `<path d="M${r1(x)} ${r1(y)}h${r1(40 + z() * 50)}l-5 ${r1(5 + z() * 4)}h${r1(-40)}z" fill="${i % 2 ? '#d7dfc0' : '#c6d6b7'}" opacity=".8"/>`;
		}
		// Waldstücke als dunkle Inseln
		let waelder = '';
		for (let x = 120; x < B; x += 260 + z() * 300) {
			const y = vorn(x) + 2;
			const w = 40 + z() * 70;
			let d = '';
			for (let t = 0; t < w; t += 6) {
				const hh = 6 + z() * 7;
				d += `M${r1(x + t - 4)} ${r1(y + 4)}a${r1(hh * 0.6)} ${r1(hh * 0.6)} 0 1 1 ${r1(hh * 1.2)} 0z`;
			}
			waelder += d;
		}
		// Kirchtürme ferner Orte
		const turm = (x, f) => {
			const y = f(x) + 2;
			return `<path d="M${x} ${y}v-16h5v16z" fill="#eef1ea"/><path d="M${x - 0.5} ${y - 16}l3 -9l3 9z" fill="#8aa08a"/>`;
		};
		const inhalt =
			flaeche(fern, h, 'url(#a)') +
			fernFelder +
			kante(fern, '#e3ecdf', 1.6, 0.8) +
			turm(560, fern) +
			turm(1780, fern) +
			flaeche(vorn, h, 'url(#b)') +
			felder +
			`<path d="${waelder}" fill="#6f9a72"/>` +
			kante(vorn, '#cfe2c2', 2, 0.9);
		return svg(h, inhalt, defs);
	},

	wald() {
		const h = 260;
		const kamm = linie(110, [
			[12, 2, 2.1],
			[7, 5, 0.6],
			[3, 11, 1.8]
		]);
		const hang = linie(160, [
			[12, 3, 0.4],
			[6, 6, 2.0],
			[3, 13, 1.2]
		]);
		const wiese = linie(210, [
			[10, 2, 1.2],
			[5, 5, 2.7],
			[2, 12, 0.6]
		]);
		const defs =
			verlauf('k', '#8fb88a', '#82ad7c') +
			verlauf('h', '#a9cc95', '#b5d39f') +
			verlauf('w', '#c7e0ae', '#bcd9a4');
		const z = zufall(113);
		// Vierkanthof (oberösterreichischer Hof): Vierkant mit Innenhof, rote Dächer
		const vierkant = (cx, s) => {
			const y = hang(cx) + 4;
			const b = 120 * s;
			const t = 36 * s;
			return (
				`<ellipse cx="${cx + b * 0.55}" cy="${y + 4}" rx="${b * 0.75}" ry="${6 * s}" fill="#6f9a62" opacity=".4"/>` +
				// hinterer Trakt (Dach sichtbar)
				`<path d="M${cx + 14 * s} ${y - t}l${10 * s} ${-14 * s}h${b - 20 * s}l${10 * s} ${14 * s}z" fill="#9c3a2c"/>` +
				// vordere Wand
				`<path d="M${cx} ${y}v${-t}h${b}v${t}z" fill="#f2ead8"/>` +
				`<path d="M${cx + b * 0.62} ${y}v${-t}h${b * 0.38}v${t}z" fill="#ddd3bd"/>` +
				// Dach vorne
				`<path d="M${cx - 6 * s} ${y - t}l${16 * s} ${-16 * s}h${b - 20 * s}l${16 * s} ${16 * s}z" fill="#b8473a"/>` +
				`<path d="M${cx - 6 * s} ${y - t}l${16 * s} ${-16 * s}h${b * 0.5}l${-4 * s} ${16 * s}z" fill="#c95a4a"/>` +
				// Tor und Fenster
				`<path d="M${cx + b * 0.42} ${y}v${-20 * s}a${8 * s} ${8 * s} 0 0 1 ${16 * s} 0v${20 * s}z" fill="#6e4a2a"/>` +
				[0.1, 0.2, 0.3, 0.68, 0.8, 0.9]
					.map(
						(f) =>
							`<rect x="${r1(cx + b * f)}" y="${r1(y - t + 9 * s)}" width="${r1(6 * s)}" height="${r1(7 * s)}" fill="#5b6a6a"/>`
					)
					.join('')
			);
		};
		// Streuobstwiese: runde Obstbäume in lockeren Reihen
		const obst = [];
		for (let x = 30; x < B - 30; x += 46 + z() * 50) {
			if (z() < 0.25) continue;
			obst.push({ x, y: hang(x) + 10 + z() * 22, h: 40 + z() * 20 });
		}
		obst.sort((a, b) => a.y - b.y);
		let baeume = '';
		for (const b of obst) {
			baeume += `<path d="M${r1(b.x)} ${r1(b.y)}v${r1(-b.h * 0.42)}" stroke="#6e5232" stroke-width="${r1(b.h * 0.07)}" stroke-linecap="round"/>`;
			baeume += laubbaum(b.x, b.y - b.h * 0.05, b.h, '#4f7f46', '#65964f', '#9fc779', z);
			if (z() < 0.5)
				for (let k = 0; k < 4; k++)
					baeume += `<circle cx="${r1(b.x + (z() - 0.5) * b.h * 0.5)}" cy="${r1(b.y - b.h * (0.55 + z() * 0.25))}" r="1.8" fill="${z() < 0.5 ? '#d6402e' : '#e8c33a'}"/>`;
		}
		// Hecke/Waldsaum am Kamm
		const reihe = {};
		for (let x = 6; x < B; x += 18 + z() * 30) {
			if (Math.sin((2 * Math.PI * 3 * x) / B + 1.4) < 0) continue;
			fichte(x, kamm(x) + 4, 20 + z() * 18, '#4f7f5c', '#669474', reihe);
		}
		const inhalt =
			ausgabe(reihe) +
			flaeche(kamm, h, 'url(#k)') +
			kante(kamm, '#b6d4ae', 2, 0.85) +
			vierkant(420, 1) +
			vierkant(1640, 0.85) +
			flaeche(hang, h, 'url(#h)') +
			kante(hang, '#d2e6c0', 2, 0.9) +
			baeume +
			flaeche(wiese, h, 'url(#w)') +
			kante(wiese, '#e6f1d6', 2.2, 0.9);
		return svg(h, inhalt, defs);
	},

	lager() {
		const h = 300;
		const wiese = (x) =>
			142 +
			10 * Math.sin((2 * Math.PI * 2 * x) / B + 2.0) +
			5 * Math.sin((2 * Math.PI * 5 * x) / B + 0.8);
		const vorn = (x) =>
			262 +
			9 * Math.sin((2 * Math.PI * 3 * x) / B + 0.2) +
			4 * Math.sin((2 * Math.PI * 8 * x) / B + 2.4);
		const defs =
			verlauf('w', '#bcdba4', '#a3cb8e') +
			verlauf('v', '#86b475', '#73a666') +
			verlauf('mauer', '#f6f1e6', '#e6decb') +
			verlauf('pflaster', '#d8d0bf', '#c8bfab') +
			GLUT;
		const z = zufall(124);
		// Kirche mit Turm (Satteldach-Schiff, Turm mit Uhr und Spitzhelm)
		const kx = M + 60;
		const ky = 214;
		const sl = 170;
		const sh = 58;
		const kirche =
			`<ellipse cx="${kx + 70}" cy="${ky + 5}" rx="170" ry="10" fill="#5f8f50" opacity=".45"/>` +
			// Schiff
			`<path d="M${kx} ${ky}v${-sh}h${sl}v${sh}z" fill="url(#mauer)"/>` +
			`<path d="M${kx + sl - 40} ${ky}v${-sh}h40v${sh}z" fill="#e2d9c4"/>` +
			`<path d="M${kx - 8} ${ky - sh}l${22} ${-34}h${sl - 28}l${22} ${34}z" fill="#9c3a2c"/>` +
			`<path d="M${kx - 8} ${ky - sh}l22 -34h${(sl - 28) * 0.55}l-6 34z" fill="#b8473a"/>` +
			`<path d="M${kx - 8} ${ky - sh}h${sl + 16}" stroke="#7d2a20" stroke-width="2"/>` +
			// Rundbogenfenster
			[30, 70, 110, 146]
				.map(
					(d) =>
						`<path d="M${kx + d} ${ky - 14}v-24a7 7 0 0 1 14 0v24z" fill="#6f8aa0"/><path d="M${kx + d + 7} ${ky - 45}v31" stroke="#f6f1e6" stroke-width="1"/>`
				)
				.join('') +
			// Turm
			`<path d="M${kx - 48} ${ky}v-118h48v118z" fill="url(#mauer)"/>` +
			`<path d="M${kx - 14} ${ky}v-118h14v118z" fill="#e2d9c4"/>` +
			`<path d="M${kx - 52} ${ky - 118}h56v6h-56z" fill="#d8ceb7"/>` +
			// Uhr
			`<circle cx="${kx - 24}" cy="${ky - 96}" r="10" fill="#1f4a2a"/><circle cx="${kx - 24}" cy="${ky - 96}" r="8" fill="none" stroke="#e8c33a" stroke-width="1.2"/><path d="M${kx - 24} ${ky - 96}v-6M${kx - 24} ${ky - 96}l4 2" stroke="#e8c33a" stroke-width="1.6" stroke-linecap="round"/>` +
			// Schallfenster
			`<path d="M${kx - 31} ${ky - 72}v-12a5 5 0 0 1 10 0v12zM${kx - 17} ${ky - 72}v-12a5 5 0 0 1 8 0v12z" fill="#3f4a4a"/>` +
			// Spitzhelm mit Kreuz
			`<path d="M${kx - 52} ${ky - 118}L${kx - 24} ${ky - 196}L${kx + 4} ${ky - 118}z" fill="#2f5f45"/>` +
			`<path d="M${kx - 52} ${ky - 118}L${kx - 24} ${ky - 196}L${kx - 26} ${ky - 118}z" fill="#3f7a58"/>` +
			`<path d="M${kx - 24} ${ky - 196}v-14M${kx - 29} ${ky - 205}h10" stroke="#c9a23a" stroke-width="2" stroke-linecap="round"/>` +
			// Portal
			`<path d="M${kx - 34} ${ky}v-26a10 10 0 0 1 20 0v26z" fill="#6e4a2a"/><path d="M${kx - 24} ${ky - 36}v36" stroke="#5a3b20" stroke-width="1.2"/>` +
			`<path d="M${kx - 44} ${ky + 2}h40l6 6h-52z" fill="url(#pflaster)"/>`;
		// Pfarrheim rechts daneben
		const px = kx + sl + 40;
		const pfarrheim =
			`<path d="M${px} ${ky + 6}v-42h96v42z" fill="#f2ead8"/><path d="M${px + 60} ${ky + 6}v-42h36v42z" fill="#ddd3bd"/>` +
			`<path d="M${px - 8} ${ky - 36}l20 -22h72l20 22z" fill="#b8473a"/>` +
			`<rect x="${px + 12}" y="${ky - 26}" width="12" height="12" fill="#6f8aa0"/><rect x="${px + 34}" y="${ky - 26}" width="12" height="12" fill="#6f8aa0"/>` +
			`<path d="M${px + 66} ${ky + 6}v-22h16v22z" fill="#6e4a2a"/>` +
			// Jungschar-Fahne am Pfarrheim
			`<path d="M${px + 96} ${ky - 30}l18 -6" stroke="#6e5232" stroke-width="2"/><path d="M${px + 112} ${ky - 36}l2 -2v22l-2 2z" fill="#6e5232"/><path d="M${px + 113} ${ky - 36}h22v14h-22z" fill="#c8102e"/><path d="M${px + 113} ${ky - 31.5}h22v5h-22z" fill="#ffffff"/>`;
		// Maibaum links: geschälter Stamm, Kranz, Wipfel
		const mx = M - 230;
		let spirale = '';
		for (let y = 228; y > 70; y -= 16) spirale += `M${mx - 4} ${y}l8 -8`;
		const maibaum =
			`<path d="M${mx} 232V70" stroke="#e8dcc0" stroke-width="7" stroke-linecap="round"/>` +
			`<path d="${spirale}" stroke="#2f6a4e" stroke-width="2.4"/>` +
			fichte(mx, 76, 40, '#2f6a3e', '#45874f') +
			`<ellipse cx="${mx}" cy="96" rx="22" ry="6" fill="none" stroke="#3f8a4a" stroke-width="5"/>` +
			[-20, -10, 0, 10, 20]
				.map(
					(d, i) =>
						`<path d="M${mx + d} ${98 + Math.abs(d) * 0.1}v${16 + (i % 2) * 6}" stroke="${['#c8102e', '#ffffff', '#e8c33a'][i % 3]}" stroke-width="3" stroke-linecap="round"/>`
				)
				.join('') +
			`<path d="M${mx - 18} 150h36v14h-36z" fill="#f6f1e6"/><path d="M${mx - 18} 150h36v4h-36z" fill="#c8102e"/>`;
		// Linde neben der Kirche
		const linde = laubbaum(M - 120, 232, 120, '#3f6f3e', '#55894f', '#8fbf73', z);
		// Gartenzaun (Staketen) vor dem Pfarrgarten
		let staketen = '';
		for (let x = M - 400; x < M - 260; x += 9) staketen += `M${x} 250v-16`;
		const zaun = `<path d="${staketen}" stroke="#f6f1e6" stroke-width="3.2" stroke-linecap="round"/><path d="M${M - 404} 240h148M${M - 404} 246h148" stroke="#e2d9c4" stroke-width="2"/>`;
		// Seitliche Bäume: Obstbäume und Laubbäume
		const baeume = [];
		for (let x = 30; x < B - 30; x += 46 + z() * 60) {
			if (Math.abs(x - M) < 440 || z() < 0.25) continue;
			baeume.push({ x, y: wiese(x) + 18 + z() * 40, h: 70 + z() * 50 });
		}
		baeume.sort((a, b) => a.y - b.y);
		let rand = '';
		for (const b of baeume) {
			rand += `<ellipse cx="${r1(b.x + b.h * 0.3)}" cy="${r1(b.y + 2)}" rx="${r1(b.h * 0.42)}" ry="${r1(b.h * 0.07)}" fill="#6c9f63" opacity=".45"/>`;
			rand += `<path d="M${r1(b.x)} ${r1(b.y)}v${r1(-b.h * 0.4)}" stroke="#6e5232" stroke-width="${r1(b.h * 0.07)}" stroke-linecap="round"/>`;
			rand += laubbaum(b.x, b.y - b.h * 0.04, b.h, '#3f6f3e', '#55894f', '#8fbf73', z);
		}
		// Weg aus Pflaster zur Kirche
		const weg = `<path d="M${M - 120} ${h}C${M - 110} 270 ${M - 40} 250 ${kx - 30} ${ky + 8}L${kx - 6} ${ky + 8}C${M - 10} 252 ${M - 50} 272 ${M - 40} ${h}Z" fill="url(#pflaster)"/>`;
		// Bierbank-Garnitur fürs Pfarrfest
		const bank = (x, y) =>
			`<path d="M${x} ${y}h60M${x + 4} ${y}v8M${x + 56} ${y}v8" stroke="#8a6a44" stroke-width="3" stroke-linecap="round"/><path d="M${x - 4} ${y + 10}h68" stroke="#7d5330" stroke-width="2.4" stroke-linecap="round"/>`;
		const inhalt =
			flaeche(wiese, h, 'url(#w)') +
			rand +
			weg +
			blumen(z, 30, 960, 200, 268, ['#fbf6ea', '#e8c33a', '#e7a0a0', '#c8102e']) +
			zaun +
			linde +
			kirche +
			pfarrheim +
			maibaum +
			// Fahrrad am Pfarrheim
			`<g fill="none" stroke="#2f3b45" stroke-width="2"><circle cx="${px - 34}" cy="${ky - 2}" r="9"/><circle cx="${px - 6}" cy="${ky - 2}" r="9"/><path d="M${px - 34} ${ky - 2}l10 -14h14l-4 14zM${px - 24} ${ky - 16}l-2 -5h-5M${px - 10} ${ky - 16}l2 -4h5" stroke="#c8102e"/></g>` +
			bank(FX + 50, FY - 6) +
			sitzKind(FX + 62, FY + 4, 3, 1, '#1f4a2a', '#8a8a8a', HAUT[0]) +
			sitzKind(FX + 104, FY + 4, 3, -1, '#a32a26', '#4a3424', HAUT[1]) +
			sitzstamm(FX - 84, FY + 6) +
			sitzKind(FX - 82, FY - 4, 2.6, 1, '#c8102e', '#3b2a1e', HAUT[2], true) +
			sitzKind(FX - 60, FY - 4, 2.6, 1, '#e8c33a', '#c9a26a', HAUT[0]) +
			stehKind(M - 190, 240, 2.6, '#1f4a2a', '#6b4a2f', HAUT[1]) +
			schmetterling(M - 330, 226, '#e8c33a') +
			feuer(0.85, ['#a39c90', '#d6d0c4']) +
			flaeche(vorn, h, 'url(#v)') +
			kante(vorn, '#a8d398', 2, 0.9) +
			grasKante(vorn, z, '#5f9458');
		return svg(h, inhalt, defs);
	},

	licht() {
		// Maße wie in lager(): Kirche kx = M + 60, ky = 214, Schiff 170 breit; Pfarrheim daneben.
		const kx = M + 60;
		const ky = 214;
		const px = kx + 170 + 40;
		let s = '';
		for (const d of [30, 70, 110, 146])
			s +=
				schein(kx + d + 7, ky - 28, 22) +
				`<path d="M${kx + d} ${ky - 14}v-24a7 7 0 0 1 14 0v24z" fill="${LICHT}" opacity=".85"/><path d="M${kx + d + 7} ${ky - 45}v31" stroke="#c9b48a" stroke-width="1"/>`;
		s += schein(kx - 24, ky - 96, 20) + `<circle cx="${kx - 24}" cy="${ky - 96}" r="8" fill="#fff3c4"/><path d="M${kx - 24} ${ky - 96}v-6M${kx - 24} ${ky - 96}l4 2" stroke="#1f4a2a" stroke-width="1.6" stroke-linecap="round"/>`;
		for (const x of [px + 12, px + 34]) s += schein(x + 6, ky - 20, 18) + `<rect x="${x}" y="${ky - 26}" width="12" height="12" fill="${LICHT}"/>`;
		return lichtSvg(s);
	},

	boden: () =>
		boden(
			{
				erde: ['#4d3a1c', '#6e5226', '#8a6a3b', '#a17d49'],
				narbe: '#5f9458',
				narbeKante: '#7f5f33',
				wurzel: '#cdb07a',
				stein: [
					['#cdb07a', '#e3cc98'],
					['#b8975c', '#cdb07a'],
					['#8a6a3b', '#a17d49']
				]
			},
			97
		),

	wiese: {
		oben: '#c3dea9',
		mitte: '#b4d59d',
		unten: '#a8cd92',
		licht: 'rgba(224, 234, 180, 0.7)'
	}
};

const WELTEN = { alm, zelt, hofkirchen };
const liste = gewaehlt.length ? gewaehlt : Object.keys(WELTEN);
const farben = {};
for (const id of liste) {
	const w = WELTEN[id];
	if (!w) throw new Error(`Unbekannte Welt: ${id}`);
	const ordner = join(ziel, id);
	mkdirSync(ordner, { recursive: true });
	writeFileSync(join(ordner, 'ebene-huegel.svg'), w.huegel());
	writeFileSync(join(ordner, 'ebene-wald.svg'), w.wald());
	writeFileSync(join(ordner, 'ebene-lager.svg'), w.lager());
	writeFileSync(join(ordner, 'ebene-boden.svg'), w.boden());
	writeFileSync(join(ordner, 'ebene-licht.svg'), w.licht());
	farben[id] = w.wiese;
}
console.log(JSON.stringify(farben));
