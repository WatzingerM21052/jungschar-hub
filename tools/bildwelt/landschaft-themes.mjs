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
	wiesenflaeche,
	flanken,
	material,
	traufe,
	laerche,
	fels,
	lagerfeuer,
	sitzstamm,
	blume,
	grasKante,
	erdstein,
	erdfein,
	wasserfein,
	mische,
	kante,
	fichte,
	ausgabe,
	laubbaum,
	svg,
	SAISON,
	verschneit,
	pfadBand
} from './landschaft-kit.mjs';

import { bergkette, landleben } from './horizont.mjs';

const ziel = process.argv[2];
const gewaehlt = process.argv.slice(3);
const M = B / 2;
const FX = M - 22;
const FY = 246;

/* ── Gemeinsame Bausteine ── */

const feuer = (gross = 1, stein) => lagerfeuer(FX, FY, gross, stein);

/** Blumen in einem Feld um die Mitte. */
function blumen(z, n, breite, yVon, yBis, farben) {
	let s = '';
	for (let i = 0; i < n; i++) {
		const x = M - breite / 2 + z() * breite;
		const y = yVon + z() * (yBis - yVon);
		if (Math.abs(x - FX) < 44 && Math.abs(y - FY) < 20) continue;
		s += blume(x, y, 1.5 + z() * 1.2, farben[Math.floor(z() * farben.length)]);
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
		steine += erdstein(x, y, rx, f);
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
			erdfein(h, narbe, [s1, s2, s3], p.narbe) +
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
		const gipfel = (x) => Math.min(150, ...spitzen.map((p) => p.y + p.s * abstand(x, p.x) * (1 + 0.25 * Math.sin(x * 0.05 + p.x)))) + wel(2.5, 37, 0.3, x) + wel(1.5, 71, 1.2, x);
		const fern = (x) => 84 - 20 * Math.abs(Math.sin((Math.PI * 6 * x) / B + 2.1)) - 8 * Math.abs(Math.sin((Math.PI * 17 * x) / B + 0.9));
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
		const schneeLinie = (x) => 44 + wel(4, 13, 0.4, x) + 11 * Math.abs(Math.sin((Math.PI * 611 * x) / B)) + 6 * Math.abs(Math.sin((Math.PI * 109 * x) / B));
		// Felsgrate: dunkle Linien von den Spitzen schräg nach unten (Schattenseite)
		let grate = '';
		for (const p of spitzen) {
			if (p.y > 62) continue;
			for (let k = 0; k < 4; k++)
				grate += `M${r1(p.x + 8 + k * 15)} ${r1(gipfel(p.x + 8 + k * 15) + 12)}l${r1(3 + k * 2)} ${r1(14 + p.s * 8)}l-3 ${r1(9 + k * 3)}M${r1(p.x - 14 - k * 14)} ${r1(gipfel(p.x - 14 - k * 14) + 16)}l-4 ${r1(12 + k * 2)}`;
			grate += `M${r1(p.x + 2)} ${r1(p.y + 6)}l${r1(14 + p.s * 10)} ${r1(30 + p.s * 18)}M${r1(p.x - 6)} ${r1(p.y + 14)}l${r1(-8)} ${r1(26)}`;
		}
		const schnee =
			`<g clip-path="url(#gform)">` +
			flanken(gipfel, h, '#4f6886', 0.5, 6, 3, 90) +
			`<path d="${punkte(schneeLinie, 4)}L${B} 0L0 0Z" fill="#f8fbfd"/>` +
			flanken(gipfel, h, '#6f8bab', 0.3, 6, 3, 70) +
			flanken((x) => gipfel(x) + 20 + 6 * Math.sin(x * 0.11), h, '#46607f', 0.2, 7, 3.2, 26) +
			flanken((x) => gipfel(x) + 46 + 7 * Math.sin(x * 0.08 + 2), h, '#dfeaf5', 0.16, -7, 3, 24) +
			flanken((x) => Math.min(gipfel(x), schneeLinie(x)), h, '#b8c8da', 0.0, 6, 0, 0) +
			`<path d="${grate}" fill="none" stroke="#4d6888" stroke-width="1.2" stroke-linecap="round" opacity=".55"/></g>` +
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
			`<path d="${zacken}" fill="#4F7F6C"/>` +
			flaeche(vor, h, 'url(#vor)') +
			kante(vor, '#a9cdb3', 2, 0.85, 'fern') +
			flaeche(alm, h, 'url(#alm)') +
			kante(alm, '#d3e9bf', 2, 0.9, 'fern') +
			huetten +
			(SAISON === 'winter' ? '' : kuehe);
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
		const defs = verlauf('k', '#6f9e8a', '#5f9180') + verlauf('h', '#9cc98d', '#acd29a') + verlauf('w', '#bfe0a6', '#b4d99c');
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
		for (const b of baeume) vorn += b.art < 0.4 ? laerche(b.x, b.y, b.h, '#7f9a3c', '#acc25e') : fichte(b.x, b.y, b.h, '#2c5f55', '#447a6a');
		// Felsbrocken
		let felsen = '';
		for (let i = 0; i < 14; i++) {
			const x = z() * B;
			felsen += fels(x, hang(x) + 18 + z() * 22, 0.6 + z() * 0.6, ['#8b919a', '#a9aeb5', '#d3d6da']);
		}
		const inhalt =
			ausgabe(reihe) +
			laerchen +
			flaeche(kamm, h, 'url(#k)') +
			kante(kamm, '#9ec6b4', 2, 0.85, 'mittel') +
			flaeche(hang, h, 'url(#h)') +
			kante(hang, '#c6e3b4', 2, 0.9, 'mittel') +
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
		const wiese = (x) => 140 + 12 * Math.sin((2 * Math.PI * 2 * x) / B + 0.3) + 6 * Math.sin((2 * Math.PI * 5 * x) / B + 1.4);
		const vorn = (x) => 262 + 9 * Math.sin((2 * Math.PI * 3 * x) / B + 0.6) + 4 * Math.sin((2 * Math.PI * 8 * x) / B + 2);
		const defs = verlauf('w', '#b3d99a', '#9ccb86') + verlauf('v', '#84b673', '#72a964') + verlauf('weg', '#e6dcc4', '#d8c9a6') + verlauf('holz', '#9a6a3c', '#7d5330') + GLUT;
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
			wald += b.art < 0.35 ? laerche(b.x, b.y, b.h, '#6f8c32', '#a0b852') : fichte(b.x, b.y, b.h, '#1f4f46', '#336a5c');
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
			`<path d="M${hx - 4} ${hy}v-30h${bw + 8}v30z" fill="#aaa496"/>` +
			material(`M${hx - 4} ${hy}v-30h${bw + 8}v30z`, 'stein') +
			`<path d="M${hx - 4} ${hy - 30}h${bw + 8}v5h${-bw - 8}z" fill="#c4bfb4"/>` +
			// Holzwand
			`<path d="M${hx} ${hy - 30}v${-wh}h${bw}v${wh}z" fill="url(#holz)"/>` +
			material(`M${hx} ${hy - 30}v${-wh}h${bw}v${wh}z`, 'holz') +
			`<path d="${bretter}" stroke="#4f3218" stroke-width="1.2" opacity=".7"/><path d="${bretter}" transform="translate(0 1.4)" stroke="#d39a5e" stroke-width=".8" opacity=".55"/>` +
			`<path d="M${hx + bw - 7} ${hy - 30}v${-wh}h7v${wh}z" fill="#2e1b0a" opacity=".25"/>` +
			`<path d="M${hx} ${hy - 30}v${-wh}h6v${wh}z" fill="#b07d4a" opacity=".6"/>` +
			// Giebelwand
			`<path d="M${hx + 18} ${hy - 30 - wh}L${hx + bw / 2} ${hy - 30 - wh - 34}L${hx + bw - 18} ${hy - 30 - wh}Z" fill="#8a5c33"/>` +
			material(`M${hx + 18} ${hy - 30 - wh}L${hx + bw / 2} ${hy - 30 - wh - 34}L${hx + bw - 18} ${hy - 30 - wh}Z`, 'holzsenk') +
			traufe(hx, hy - 30 - wh, bw, 11) +
			`<path d="M${hx + bw / 2 - 5} ${hy - 30 - wh - 9}h10v9h-10z" fill="#3f2a17"/><path d="M${hx + bw / 2 - 5} ${hy - 30 - wh - 4.5}h10M${hx + bw / 2} ${hy - 30 - wh - 9}v9" stroke="#c99b62" stroke-width="1"/>` +
			// Dach (breit, Schindeln)
			`<path d="M${hx - 26} ${hy - wh - 26}L${hx + bw / 2} ${hy - wh - 74}L${hx + bw + 26} ${hy - wh - 26}L${hx + bw + 18} ${hy - wh - 20}L${hx + bw / 2} ${hy - wh - 62}L${hx - 18} ${hy - wh - 20}Z" fill="#5a4636"/>` +
			`<path d="M${hx - 26} ${hy - wh - 26}L${hx + bw / 2} ${hy - wh - 74}L${hx + bw / 2} ${hy - wh - 68}L${hx - 20} ${hy - wh - 23}Z" fill="#7a6250"/>` +
			material(
				`M${hx - 26} ${hy - wh - 26}L${hx + bw / 2} ${hy - wh - 74}L${hx + bw + 26} ${hy - wh - 26}L${hx + bw + 18} ${hy - wh - 20}L${hx + bw / 2} ${hy - wh - 62}L${hx - 18} ${hy - wh - 20}Z`,
				'schindel'
			) +
			[0.2, 0.45, 0.7]
				.map(
					(q) =>
						`<ellipse cx="${r1(hx - 24 + (bw / 2 + 24) * q)}" cy="${r1(hy - wh - 28 - 48 * q)}" rx="4" ry="2.4" fill="#a8a294"/><ellipse cx="${r1(hx + bw + 24 - (bw / 2 + 24) * q)}" cy="${r1(hy - wh - 28 - 48 * q)}" rx="4" ry="2.4" fill="#8d877a"/>`
				)
				.join('') +
			`<path d="M${hx + bw / 2 - 20} ${hy - wh - 50}L${hx + bw / 2} ${hy - wh - 64}M${hx + bw / 2 + 20} ${hy - wh - 50}L${hx + bw / 2} ${hy - wh - 64}" stroke="#4a382a" stroke-width="1.2"/>` +
			`<path d="M${hx - 18} ${hy - wh - 20}h${bw + 36}" stroke="#3f3024" stroke-width="2.2"/>` +
			// Kamin mit Rauch
			`<path d="M${hx + bw - 46} ${hy - wh - 44}v-20h12v12z" fill="#9a958c"/><path d="M${hx + bw - 47} ${hy - wh - 66}h14v4h-14z" fill="#6f6a62"/>` +
			`<path d="M${hx + bw - 40} ${hy - wh - 70}c-8 -10 6 -16 0 -28c-4 -8 4 -12 2 -20" fill="none" stroke="#f3f7f6" stroke-width="3" stroke-linecap="round" opacity=".55"/>` +
			// Tür
			`<path d="M${hx + 96} ${hy - 30}v-40h24v40z" fill="#5a3b20"/><path d="M${hx + 104} ${hy - 66}v36M${hx + 112} ${hy - 66}v36" stroke="#3f2a17" stroke-width="1"/><path d="M${hx + 94} ${hy - 30}h28v3h-28z" fill="#c4bfb4"/><path d="M${hx + 96} ${hy - 70}h24v4h-24z" fill="#3f2a17"/><circle cx="${hx + 115}" cy="${hy - 50}" r="1.6" fill="#e0c27a"/>` +
			// Fenster mit Läden und Geranien
			[hx + 22, hx + 58]
				.map(
					(fx) =>
						`<rect x="${fx}" y="${hy - 72}" width="22" height="20" fill="#cfe0e2"/><path d="M${fx} ${hy - 72}h22v3h-22z" fill="#1a1208" opacity=".22"/><path d="M${fx + 2} ${hy - 54}l7-15M${fx + 14} ${hy - 55}l5-11" stroke="#fff" stroke-width="2" opacity=".6"/><path d="M${fx + 11} ${hy - 72}v20M${fx} ${hy - 62}h22" stroke="#7d5330" stroke-width="1.6"/>` +
						`<rect x="${fx - 9}" y="${hy - 73}" width="8" height="22" fill="#2f6a4e"/><rect x="${fx + 23}" y="${hy - 73}" width="8" height="22" fill="#2f6a4e"/><path d="M${fx - 8} ${hy - 69}h6m-6 5h6m-6 5h6m-6 5h6M${fx + 24} ${hy - 69}h6m-6 5h6m-6 5h6m-6 5h6" stroke="#8fc0a0" stroke-width=".9" opacity=".7"/>` +
						`<rect x="${fx - 3}" y="${hy - 52}" width="28" height="6" fill="#7d5330"/>` +
						`<path d="M${fx - 2} ${hy - 52}a3 3 0 0 1 5 -3a3 3 0 0 1 5 0a3 3 0 0 1 5 -1a3 3 0 0 1 6 1a3 3 0 0 1 5 3z" fill="#2f7a3e"/>` +
						[0, 6, 12, 18, 24].map((d) => `<circle cx="${fx + d}" cy="${hy - 55 - (d % 12 ? 1 : 0)}" r="2.2" fill="#d6283a"/>`).join('')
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
			`<path d="M${bx + 38} ${by - 40}q-2 10 -1 22" fill="none" stroke="#9cc9e0" stroke-width="2" stroke-linecap="round" opacity=".9"/>` +
			material(`M${bx} ${by}l4 -18h52l4 18z`, 'holz') +
			`<path d="M${bx + 2} ${by - 6}h56" stroke="#4f3218" stroke-width="1.6"/><path d="M${bx + 32} ${by - 13}q5-1.6 10 0M${bx + 12} ${by - 12.5}h9" stroke="#e8f6fb" stroke-width="1.2" fill="none"/>`;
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
			`<path d="M${kx - 32} ${ky - 18}q-8 4 -6 16" stroke="#8a5a36" stroke-width="2" fill="none" stroke-linecap="round"/>` +
			`<path d="M${kx - 30} ${ky - 14}c0 6 4 8 14 8h28c12 0 18-2 20-8c0 9-6 11-32 11s-30-2-30-11z" fill="#8f7a62" opacity=".28"/><circle cx="${kx + 37}" cy="${ky - 13}" r="1.3" fill="#2a1a10"/><path d="M${kx + 28} ${ky - 21}q-6-1-7 3q5 2 7-3z" fill="#7a4c2c"/><path d="M${kx + 25} ${ky - 10}h6" stroke="#6a3a1c" stroke-width="1.6"/>` +
			`<path d="M${kx - 26} ${ky}h0M${kx - 18} ${ky}h0M${kx + 14} ${ky}h0M${kx + 22} ${ky}h0" stroke="#2e2018" stroke-width="4.6" stroke-linecap="round"/>`;
		const felsen =
			fels(M + 250, 238, 1.3, ['#8b919a', '#a9aeb5', '#d3d6da']) +
			fels(M - 330, 252, 1, ['#8b919a', '#a9aeb5', '#d3d6da']) +
			fels(M + 470, 214, 0.9, ['#8b919a', '#a9aeb5', '#d3d6da']);
		const inhalt =
			wiesenflaeche(wiese, h, 'url(#w)') +
			wald +
			weg +
			blumen(z, 46, 900, 196, 268, ['#ffffff', '#ffffff', '#3b5bd6', '#2e48b8', '#f4d23c', '#e98aa6']) +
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
			sitzstamm(FX - 78, FY + 6) +
			sitzstamm(FX + 30, FY + 6) +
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
		const defs = verlauf('a', '#b9d1bf', '#a9c7b1') + verlauf('b', '#7ea88a', '#6d9a7a') + verlauf('see', '#9cc7d3', '#b9dae0') + verlauf('u', '#86b27a', '#78a86d');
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
		// Das Ufer läuft flach aus, statt an den Seeenden abzubrechen.
		const amSee = (x) => {
			const t = Math.max(0, Math.min(1, (x - seeVon + 60) / 260, (seeBis + 60 - x) / 260));
			return mitte(x) + (Math.max(mitte(x), ufer(x) + 30) - mitte(x)) * t * t * (3 - 2 * t);
		};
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
			bergkette({ saat: 501, oben: 8, unten: 110, berg: '#a9c3cb', licht: '#cfe0e2' }) +
			flaeche(fern, h, 'url(#a)') +
			landleben(fern, { saat: 502, dicht: 9, g: 6, wald: '#8fb39a', waldLicht: '#a9c7ae', weiler: 2, tief: 20, wand: '#eef4ee', dach: '#b58d7c' }) +
			zackenAuf(fern, 6, 6, 12, '#94b89f') +
			kante(fern, '#d6e6d8', 1.6, 0.8, 'fern') +
			see +
			wasserfein(
				(x) => ufer(x) - 26 * Math.sin((Math.PI * (x - seeVon)) / (seeBis - seeVon)) + 6,
				() => 160,
				seeVon + 90,
				seeBis - 90,
				z,
				1.1,
				'#4f7f5c'
			) +
			steg +
			boot +
			`<g>${zackenAuf(mitte, 5, 9, 18, '#4f7f5c')}</g>` +
			`<path d="M0 ${h}L${punkte(amSee).slice(1)}L${B} ${h}Z" fill="url(#b)"/>` +
			kante(amSee, '#a9cbb0', 2, 0.8, 'fern') +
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
		const defs = verlauf('k', '#5f9670', '#4f8862') + verlauf('h', '#7fb27a', '#8fbd84') + verlauf('w', '#bcd9a4', '#b2d39b');
		const z = zufall(83);
		// Sehr dichter Nadelwald: zwei Reihen, kaum Lücken
		const reihe = {};
		for (let x = 4; x < B; x += 10 + z() * 14) fichte(x, kamm(x) + 4, 26 + z() * 24, '#2f6648', '#45805e', reihe);
		const reihe2 = {};
		for (let x = 10; x < B; x += 16 + z() * 22) {
			if (Math.sin((2 * Math.PI * 3 * x) / B + 0.2) < -0.4) continue;
			fichte(x, hang(x) + 6 + z() * 8, 48 + z() * 34, z() < 0.5 ? '#1d4f38' : '#235a40', '#3a7556', reihe2);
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
			kante(kamm, '#94c09c', 2, 0.85, 'mittel') +
			flaeche(hang, h, 'url(#h)') +
			kante(hang, '#b2d6a6', 2, 0.9, 'mittel') +
			ausgabe(reihe2) +
			birken +
			flaeche(wiese, h, 'url(#w)') +
			kante(wiese, '#dcecc8', 2.2, 0.9);
		return svg(h, inhalt, defs);
	},

	lager() {
		const h = 300;
		const wiese = (x) => 136 + 14 * Math.sin((2 * Math.PI * 2 * x) / B + 1.1) + 6 * Math.sin((2 * Math.PI * 5 * x) / B + 0.4);
		const vorn = (x) => 262 + 9 * Math.sin((2 * Math.PI * 3 * x) / B + 2.2) + 4 * Math.sin((2 * Math.PI * 8 * x) / B + 1);
		const defs = verlauf('w', '#b2d39c', '#97c287') + verlauf('v', '#7fae72', '#6c9f63') + verlauf('platz', '#d9cfa9', '#cbbd92') + GLUT;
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
			wald += b.t < 0.5 ? fichte(b.x, b.y, b.h, '#164f3a', '#2a6648') : fichte(b.x, b.y, b.h, '#0f4430', '#1f5a40');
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
			material(`M${jx - 86} ${jy}v-46l86 -40l86 40v46z`, 'stoff') +
			`<path d="M${jx - 86} ${jy}v-9h172v9z" fill="#000" opacity=".28"/><path d="M${jx - 86} ${jy - 46}L${jx + 86} ${jy - 46}" stroke="#6a655a" stroke-width="1.2" opacity=".8"/><path d="M${jx - 80} ${jy - 41}h52M${jx + 28} ${jy - 41}h54" stroke="#c9bf9e" stroke-width="1.6" stroke-dasharray="1 5" stroke-linecap="round" opacity=".7"/>` +
			`<path d="M${jx - 18} ${jy}v-38h36v38z" fill="#c0501a"/><path d="M${jx - 18} ${jy - 38}l18 12l18 -12" fill="none" stroke="#8a3410" stroke-width="2"/>` +
			`<path d="M${jx - 6} ${jy - 86}h12l-2 -8h-8z" fill="#56524a"/>` +
			`<path d="M${jx} ${jy - 96}c-6 -10 6 -14 0 -26c-3 -8 4 -12 2 -18" fill="none" stroke="#f3f7f6" stroke-width="3" stroke-linecap="round" opacity=".5"/>` +
			`<path d="M${jx - 86} ${jy - 46}l-24 50M${jx + 86} ${jy - 46}l24 50" stroke="#8a7a5a" stroke-width="1.2" opacity=".8"/>`;
		// Kleine Zelte (Kohten-artig hell, Spitzzelte orange)
		const spitz = (x, y, s, hell, dunkel, tuer) =>
			`<ellipse cx="${x + 18 * s}" cy="${y + 2}" rx="${46 * s}" ry="${5 * s}" fill="#4f7f48" opacity=".45"/>` +
			`<path d="M${x} ${y - 46 * s}L${x + 34 * s} ${y - 42 * s}L${x + 54 * s} ${y - 3 * s}L${x + 22 * s} ${y}Z" fill="${dunkel}"/>` +
			`<path d="M${x - 28 * s} ${y}L${x} ${y - 46 * s}L${x + 28 * s} ${y}Z" fill="${hell}"/>` +
			material(`M${x - 28 * s} ${y}L${x} ${y - 46 * s}L${x + 34 * s} ${y - 42 * s}L${x + 54 * s} ${y - 3 * s}L${x + 28 * s} ${y}Z`, 'stoff') +
			`<path d="M${x - 28 * s} ${y}l${3 * s} ${-5 * s}h${50 * s}l${3 * s} ${5 * s}z" fill="#3a2410" opacity=".16"/><path d="M${x} ${y - 46 * s}L${x + 28 * s} ${y}" stroke="#fff" stroke-width="1.2" opacity=".55"/>` +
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
				.map(([x, f], i) => `<path d="M${x} ${174 + (i === 1 || i === 2 ? 3 : 0)}h16v${18 + (i % 2) * 6}h-16z" fill="${f}"/>`)
				.join('');
		// Feuerkreis aus Sitzstämmen
		const sitze =
			sitzstamm(FX - 92, FY + 4, 54) +
			sitzstamm(FX + 44, FY + 8, 50) +
			`<rect x="${FX - 30}" y="${FY - 34}" width="60" height="12" rx="6" fill="#7f5f33"/><rect x="${FX - 30}" y="${FY - 34}" width="60" height="4" rx="2" fill="#9a7744"/>`;
		// Wimpelkette von der Jurte zum Fahnenmast
		const A = [fmx, 132];
		const E = [jx - 4, jy - 84];
		const C = [(A[0] + E[0]) / 2, Math.max(A[1], E[1]) + 30];
		const q = (t) => [(1 - t) ** 2 * A[0] + 2 * (1 - t) * t * C[0] + t * t * E[0], (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * C[1] + t * t * E[1]];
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
				holz += `<circle cx="${x}" cy="${y}" r="5" fill="#6e5226"/><circle cx="${x}" cy="${y}" r="4" fill="#dcc08a"/><circle cx="${x}" cy="${y}" r="2.3" fill="none" stroke="#a8854c" stroke-width=".8"/><circle cx="${x}" cy="${y}" r=".8" fill="#a8854c"/>`;
			}
		const inhalt =
			wiesenflaeche(wiese, h, 'url(#w)') +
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
			`<path d="M${M + 270} 252q48 -16 104 0q-52 8 -104 0z" fill="#c0501a"/><path d="M${M + 270} 252q48 -16 104 0q-52 -6 -104 0z" fill="#e06a2c"/>` +
			`<path d="M${M + 286} 258l70 -4" stroke="#8a6a44" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="${M + 360}" cy="254" rx="7" ry="3" fill="#8a6a44"/>` +
			sitze +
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
		let s =
			schein(jx, jy - 20, 60) +
			`<path d="M${jx - 18} ${jy}v-38h36v38z" fill="${LICHT}"/><path d="M${jx - 18} ${jy - 38}l18 12l18 -12" fill="none" stroke="#c0501a" stroke-width="2"/>`;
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
			return `<path d="M${x} ${y}v-16h5v16z" fill="#eef1ea"/><path d="M${x - 0.5} ${y - 16}l3 -9l3 9z" fill="#8AA08A"/>`;
		};
		const inhalt =
			bergkette({ saat: 511, oben: 6, unten: 112, berg: '#b6c9d2', licht: '#d8e4e6' }) +
			flaeche(fern, h, 'url(#a)') +
			landleben(fern, {
				saat: 512,
				dicht: 13,
				g: 6,
				wald: '#9db79c',
				waldLicht: '#b7ccb1',
				felder: ['#dcdcae', '#c9d9b2'],
				weiler: 4,
				tief: 26,
				wand: '#f3f4ea',
				dach: '#c0917c'
			}) +
			fernFelder +
			kante(fern, '#e3ecdf', 1.6, 0.8, 'fern') +
			turm(560, fern) +
			turm(1780, fern) +
			flaeche(vorn, h, 'url(#b)') +
			landleben(vorn, { saat: 513, dicht: 12, g: 9, wald: '#5f8f62', waldLicht: '#86ad78', weiler: 5, tief: 52 }) +
			felder +
			`<path d="${waelder}" fill="#6f9a72"/>` +
			kante(vorn, '#cfe2c2', 2, 0.9, 'fern');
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
		const defs = verlauf('k', '#8fb88a', '#82ad7c') + verlauf('h', '#a9cc95', '#b5d39f') + verlauf('w', '#c7e0ae', '#bcd9a4');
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
				[0.1, 0.2, 0.3, 0.68, 0.8, 0.9].map((f) => `<rect x="${r1(cx + b * f)}" y="${r1(y - t + 9 * s)}" width="${r1(6 * s)}" height="${r1(7 * s)}" fill="#5b6a6a"/>`).join('')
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
			kante(kamm, '#b6d4ae', 2, 0.85, 'mittel') +
			vierkant(420, 1) +
			vierkant(1640, 0.85) +
			flaeche(hang, h, 'url(#h)') +
			kante(hang, '#d2e6c0', 2, 0.9, 'mittel') +
			baeume +
			flaeche(wiese, h, 'url(#w)') +
			kante(wiese, '#e6f1d6', 2.2, 0.9);
		return svg(h, inhalt, defs);
	},

	lager() {
		const h = 300;
		const wiese = (x) => 142 + 10 * Math.sin((2 * Math.PI * 2 * x) / B + 2.0) + 5 * Math.sin((2 * Math.PI * 5 * x) / B + 0.8);
		const vorn = (x) => 262 + 9 * Math.sin((2 * Math.PI * 3 * x) / B + 0.2) + 4 * Math.sin((2 * Math.PI * 8 * x) / B + 2.4);
		const defs =
			verlauf('w', '#bcdba4', '#a3cb8e') + verlauf('v', '#86b475', '#73a666') + verlauf('mauer', '#f6f1e6', '#e6decb') + verlauf('pflaster', '#d8d0bf', '#c8bfab') + GLUT;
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
			material(`M${kx - 8} ${ky - sh}l22 -34h${sl - 28}l22 34z`, 'ziegel') +
			`<path d="M${kx + 14} ${ky - sh - 34}h${sl - 28}" stroke="#e08a6c" stroke-width="1.8" stroke-linecap="round"/><path d="M${kx - 8} ${ky - sh}h${sl + 16}" stroke="#7d2a20" stroke-width="2"/>` +
			material(`M${kx} ${ky}v${-sh}h${sl}v${sh}z`, 'putz') +
			traufe(kx, ky - sh + 1, sl, 8) +
			`<path d="M${kx} ${ky}v-7h${sl}v7z" fill="#b9ad95"/><path d="M${kx} ${ky - 7}h${sl}" stroke="#fffaf0" stroke-width="1"/>` +
			// Rundbogenfenster
			[30, 70, 110, 146]
				.map(
					(d) =>
						`<path d="M${kx + d} ${ky - 14}v-24a7 7 0 0 1 14 0v24z" fill="#6f8aa0"/><path d="M${kx + d + 7} ${ky - 45}v31" stroke="#f6f1e6" stroke-width="1"/><path d="M${kx + d} ${ky - 22}h14M${kx + d} ${ky - 31}h14" stroke="#dfe8ec" stroke-width=".7" opacity=".8"/><path d="M${kx + d - 1.2} ${ky - 13}v-25a8.2 8.2 0 0 1 16.4 0v25" fill="none" stroke="#fffaf0" stroke-width="1.8"/><path d="M${kx + d - 2.5} ${ky - 13}h19v2.4h-19z" fill="#cfc4ac"/><path d="M${kx + d + 2} ${ky - 18}l3.5-11" stroke="#fff" stroke-width="1.4" opacity=".5"/>`
				)
				.join('') +
			// Turm
			`<path d="M${kx - 48} ${ky}v-118h48v118z" fill="url(#mauer)"/>` +
			`<path d="M${kx - 14} ${ky}v-118h14v118z" fill="#e2d9c4"/>` +
			`<path d="M${kx - 52} ${ky - 118}h56v6h-56z" fill="#d8ceb7"/>` +
			material(`M${kx - 48} ${ky}v-118h48v118z`, 'putz') +
			[0, 1, 2, 3, 4, 5, 6, 7, 8]
				.map((q) =>
					`<path d="M${kx - 48} ${ky - 12 - q * 12}h${q % 2 ? 8 : 5}v6h${q % 2 ? -8 : -5}zM${kx} ${ky - 12 - q * 12}h${q % 2 ? -8 : -5}v6h${q % 2 ? 8 : 5}z" fill="#cbbf a4"/>`.replace(
						' a4',
						'a4'
					)
				)
				.join('') +
			`<path d="M${kx - 49} ${ky - 62}h50v3h-50z" fill="#d8ceb7"/><path d="M${kx - 48} ${ky - 59}h48v3h-48z" fill="#1a1208" opacity=".1"/><path d="M${kx - 48} ${ky - 112}h48v5h-48z" fill="#1a1208" opacity=".14"/><path d="M${kx - 49} ${ky}v-7h50v7z" fill="#b9ad95"/>` +
			// Uhr
			`<circle cx="${kx - 24}" cy="${ky - 96}" r="10" fill="#1f4a2a"/><circle cx="${kx - 24}" cy="${ky - 96}" r="8" fill="none" stroke="#e8c33a" stroke-width="1.2"/><path d="M${kx - 24} ${ky - 96}v-6M${kx - 24} ${ky - 96}l4 2" stroke="#e8c33a" stroke-width="1.6" stroke-linecap="round"/>` +
			// Schallfenster
			`<path d="M${kx - 31} ${ky - 72}v-12a5 5 0 0 1 10 0v12zM${kx - 17} ${ky - 72}v-12a5 5 0 0 1 8 0v12z" fill="#3f4a4a"/>` +
			// Spitzhelm mit Kreuz
			`<path d="M${kx - 52} ${ky - 118}L${kx - 24} ${ky - 196}L${kx + 4} ${ky - 118}z" fill="#2f5f45"/>` +
			`<path d="M${kx - 52} ${ky - 118}L${kx - 24} ${ky - 196}L${kx - 26} ${ky - 118}z" fill="#3f7a58"/>` +
			material(`M${kx - 52} ${ky - 118}L${kx - 24} ${ky - 196}L${kx + 4} ${ky - 118}z`, 'schindel') +
			`<circle cx="${kx - 24}" cy="${ky - 197}" r="2.6" fill="#e0bb4e"/>` +
			`<path d="M${kx - 24} ${ky - 196}v-14M${kx - 29} ${ky - 205}h10" stroke="#c9a23a" stroke-width="2" stroke-linecap="round"/>` +
			// Portal
			`<path d="M${kx - 34} ${ky}v-26a10 10 0 0 1 20 0v26z" fill="#6e4a2a"/><path d="M${kx - 24} ${ky - 36}v36" stroke="#5a3b20" stroke-width="1.2"/>` +
			`<path d="M${kx - 44} ${ky + 2}h40l6 6h-52z" fill="url(#pflaster)"/>`;
		// Pfarrheim rechts daneben
		const px = kx + sl + 40;
		const pfarrheim =
			`<path d="M${px} ${ky + 6}v-42h96v42z" fill="#f2ead8"/><path d="M${px + 60} ${ky + 6}v-42h36v42z" fill="#ddd3bd"/>` +
			`<path d="M${px - 8} ${ky - 36}l20 -22h72l20 22z" fill="#b8473a"/>` +
			material(`M${px - 8} ${ky - 36}l20 -22h72l20 22z`, 'ziegel') +
			material(`M${px} ${ky + 6}v-42h96v42z`, 'putz') +
			traufe(px, ky - 36, 96, 7) +
			`<path d="M${px + 10} ${ky - 28}h16v16h-16zM${px + 32} ${ky - 28}h16v16h-16z" fill="#fffaf0"/>` +
			`<rect x="${px + 12}" y="${ky - 26}" width="12" height="12" fill="#6f8aa0"/><rect x="${px + 34}" y="${ky - 26}" width="12" height="12" fill="#6f8aa0"/>` +
			`<path d="M${px + 66} ${ky + 6}v-22h16v22z" fill="#6e4a2a"/>` +
			// Jungschar-Fahne am Pfarrheim
			`<path d="M${px + 96} ${ky - 30}l18 -6" stroke="#6e5232" stroke-width="2"/><path d="M${px + 112} ${ky - 36}l2 -2v22l-2 2z" fill="#6e5232"/><path d="M${px + 113} ${ky - 36}h22v14h-22z" fill="#c8102e"/><path d="M${px + 113} ${ky - 31.5}h22v5h-22z" fill="#ffffff"/>`;
		// Maibaum links: geschälter Stamm, Kranz, Wipfel
		const mx = M - 230;
		let spirale = '';
		for (let y = 228; y > 70; y -= 16) spirale += `M${mx - 4} ${y}l8 -8`;
		const maibaum =
			`<path d="M${mx} 232V70" stroke="#e8dcc0" stroke-width="7" stroke-linecap="round"/><path d="M${mx + 2.2} 230V72" stroke="#a8946a" stroke-width="2" opacity=".5"/>` +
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
			wiesenflaeche(wiese, h, 'url(#w)') +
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
			sitzstamm(FX - 84, FY + 6) +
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
		s +=
			schein(kx - 24, ky - 96, 20) +
			`<circle cx="${kx - 24}" cy="${ky - 96}" r="8" fill="#fff3c4"/><path d="M${kx - 24} ${ky - 96}v-6M${kx - 24} ${ky - 96}l4 2" stroke="#1f4a2a" stroke-width="1.6" stroke-linecap="round"/>`;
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

/* ── Gemeinsam für die weiteren Welten ── */

/** Seitliche Bäume des Lagerplatzes, außerhalb der Mitte, von hinten nach vorn. */
function randBaeume(z, wiese, abstand, frei, zeichne) {
	const liste = [];
	for (let x = 30; x < B - 30; x += abstand + z() * abstand * 1.4) {
		if (Math.abs(x - M) < frei || z() < 0.25) continue;
		liste.push({ x, y: wiese(x) + 16 + z() * 40, h: 70 + z() * 60, t: z() });
	}
	liste.sort((a, b) => a.y - b.y);
	return liste.map((b) => zeichne(b)).join('');
}
const schatten = (x, y, rx, ry = rx * 0.16, f = '#000', o = 0.12) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${f}" opacity="${o}"/>`;

/** Wimpel- oder Lampionkette als durchhängende Kurve von A nach E. */
function kette(A, E, durchhang, n, zeichne) {
	const C = [(A[0] + E[0]) / 2, Math.max(A[1], E[1]) + durchhang];
	const q = (t) => [(1 - t) ** 2 * A[0] + 2 * (1 - t) * t * C[0] + t * t * E[0], (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * C[1] + t * t * E[1]];
	let s = `<path d="M${A[0]} ${A[1]}Q${r1(C[0])} ${r1(C[1])} ${E[0]} ${E[1]}" fill="none" stroke="#6e5232" stroke-width="1.2"/>`;
	for (let i = 1; i < n; i++) {
		const [x, y] = q(i / n);
		s += zeichne(x, y, i);
	}
	return { svg: s, punkt: q };
}

/* ════════════════════════════ KLAR: am See ════════════════════════════ */
const klar = {
	huegel() {
		const h = 200;
		const fern = linie(74, [
			[14, 2, 1.2],
			[7, 5, 2.9],
			[3, 11, 0.4]
		]);
		const ufer = linie(112, [
			[7, 2, 0.3],
			[4, 7, 1.8],
			[2, 15, 0.6]
		]);
		const defs = verlauf('a', '#c6dadd', '#d7e6e7') + verlauf('b', '#9cc1c2', '#8cb6b7');
		const z = zufall(141);
		// Häuser und eine weiße Kirche am fernen Ufer
		let orte = '';
		for (let i = 0; i < 34; i++) {
			const x = z() * B;
			const y = ufer(x) + 3;
			const b = 7 + z() * 6;
			orte += `<path d="M${r1(x)} ${r1(y)}v-5h${r1(b)}v5z" fill="#f2f6f6"/><path d="M${r1(x - 1)} ${r1(y - 5)}l${r1(b / 2 + 1)} -3.5l${r1(b / 2 + 1)} 3.5z" fill="#6f8f92"/>`;
		}
		for (const kx of [640, 1560]) {
			const y = ufer(kx) + 3;
			orte += `<path d="M${kx} ${y}v-9h14v9z" fill="#f7fafa"/><path d="M${kx - 6} ${y}v-18h6v18z" fill="#ffffff"/><path d="M${kx - 7} ${y - 18}l4 -11l4 11z" fill="#4f7f84"/>`;
		}
		const inhalt =
			bergkette({ saat: 521, oben: 8, unten: 114, berg: '#a8c4d2', licht: '#d3e3ea' }) +
			flaeche(fern, h, 'url(#a)') +
			landleben(fern, { saat: 522, dicht: 12, g: 6, wald: '#9dbfc4', waldLicht: '#b6d0d3', weiler: 3, tief: 24, wand: '#f4f9f9', dach: '#7fa5ad' }) +
			kante(fern, '#e4eff0', 1.6, 0.8, 'fern') +
			flaeche(ufer, h, 'url(#b)') +
			landleben(ufer, {
				saat: 523,
				dicht: 14,
				g: 9,
				wald: '#4f8a8c',
				waldLicht: '#77a9a7',
				felder: ['#b4d3cd', '#a3c9bd', '#c9ddcb'],
				furche: '#4f8a8c',
				weiler: 3,
				tief: 56,
				wand: '#fbfdfc',
				dach: '#4d7f88'
			}) +
			kante(ufer, '#c3dcdc', 1.6, 0.8, 'fern') +
			orte;
		return svg(h, inhalt, defs);
	},

	wald() {
		const h = 260;
		const ufer = linie(98, [
			[10, 2, 2.2],
			[6, 5, 0.9],
			[3, 12, 2.0]
		]);
		const seeOben = (x) => ufer(x) + 8;
		const nah = linie(196, [
			[8, 2, 1.4],
			[4, 6, 0.4],
			[2, 13, 2.2]
		]);
		const defs = verlauf('k', '#7aa9a3', '#6a9d96') + verlauf('see', '#88bfc8', '#a9d4da', '#c3e2e5') + verlauf('w', '#c4e3b4', '#b6daa6');
		const z = zufall(151);
		// Uferwald: runde Laubbäume und einzelne Fichten, ruhig gereiht
		let saum = '';
		const baeume = [];
		for (let x = 8; x < B; x += 20 + z() * 26) baeume.push({ x, h: 26 + z() * 20, t: z() });
		for (const b of baeume)
			saum += b.t < 0.65 ? laubbaum(b.x, ufer(b.x) + 6, b.h, '#3f7f78', '#559488', '#8cc0b2', z) : fichte(b.x, ufer(b.x) + 6, b.h * 1.2, '#2f6a64', '#468078');
		// See mit Glitzern, Segelbooten, Badeinsel und Bojen
		const see = `<path d="${pfadBand(seeOben, nah)}" fill="url(#see)"/>`;
		let glitzer = '';
		for (let i = 0; i < 70; i++) {
			const x = z() * B;
			const y = seeOben(x) + 10 + z() * (nah(x) - seeOben(x) - 18);
			glitzer += `M${r1(x)} ${r1(y)}h${r1(5 + z() * 16)}`;
		}
		const segel = (x, y, s, tuch) =>
			`<path d="M${x - 16 * s} ${y}h${32 * s}l${-5 * s} ${6 * s}h${-22 * s}z" fill="#f7fafa"/>` +
			`<path d="M${x} ${y - 1}v${-38 * s}" stroke="#55707a" stroke-width="${1.4 * s}"/>` +
			`<path d="M${x + 1} ${y - 36 * s}l${18 * s} ${32 * s}h${-18 * s}z" fill="${tuch}"/>` +
			`<path d="M${x - 1} ${y - 30 * s}l${-12 * s} ${26 * s}h${12 * s}z" fill="#f7fafa" opacity=".9"/>` +
			`<path d="M${x - 14 * s} ${y + 8 * s}h${28 * s}" stroke="#ffffff" stroke-width="1.2" opacity=".7"/>`;
		let boote = '';
		for (const [x, s, t] of [
			[380, 1, '#ffffff'],
			[930, 0.8, '#007883'],
			[1690, 1.1, '#ffffff'],
			[2140, 0.75, '#fdc638']
		])
			boote += segel(x, seeOben(x) + 30 * s + 8, s, t);
		const insel = (x) => {
			const y = seeOben(x) + 40;
			return `<path d="M${x} ${y}h44v5h-44z" fill="#d9c7a3"/><path d="M${x} ${y + 5}h44v3h-44z" fill="#8f7a58"/><path d="M${x + 36} ${y}v-16M${x + 36} ${y - 16}h-8" stroke="#c9ced3" stroke-width="2" fill="none"/>`;
		};
		let bojen = '';
		for (let x = 120; x < B; x += 190 + z() * 120) bojen += `<circle cx="${r1(x)}" cy="${r1(nah(x) - 12)}" r="2.6" fill="#e2483a"/>`;
		// Schilf am nahen Ufer
		let schilf = '';
		for (let x = 10; x < B; x += 6 + z() * 22) {
			if (Math.sin((2 * Math.PI * 5 * x) / B + 0.7) < 0.1) continue;
			const y = nah(x) + 2;
			const hh = 10 + z() * 14;
			schilf += `M${r1(x)} ${r1(y)}q${r1(-2)} ${r1(-hh * 0.6)} ${r1(1)} ${r1(-hh)}M${r1(x + 3)} ${r1(y)}q${r1(3)} ${r1(-hh * 0.5)} ${r1(5)} ${r1(-hh * 0.8)}`;
		}
		const inhalt =
			flaeche(ufer, h, 'url(#k)') +
			saum +
			see +
			wasserfein(seeOben, nah, 0, B, z, 1.7) +
			insel(1240) +
			boote +
			bojen +
			flaeche(nah, h, 'url(#w)') +
			kante(nah, '#e4f3d6', 2.2, 0.9) +
			`<path d="${schilf}" fill="none" stroke="#6f9a5a" stroke-width="1.6" stroke-linecap="round"/>`;
		return svg(h, inhalt, defs);
	},

	lager() {
		const h = 300;
		const wiese = (x) => 140 + 10 * Math.sin((2 * Math.PI * 2 * x) / B + 1.6) + 5 * Math.sin((2 * Math.PI * 5 * x) / B);
		const vorn = (x) => 262 + 8 * Math.sin((2 * Math.PI * 3 * x) / B + 1.0) + 4 * Math.sin((2 * Math.PI * 8 * x) / B + 0.3);
		const defs = verlauf('w', '#bfe0ac', '#a6d296') + verlauf('v', '#8abd7a', '#77b06a') + verlauf('glas', '#b9dfe3', '#8fc6cc') + verlauf('holz', '#d2ad80', '#bf9768') + GLUT;
		const z = zufall(161);
		const rand = randBaeume(z, wiese, 44, 430, (b) =>
			b.t < 0.6
				? schatten(b.x + b.h * 0.3, b.y + 2, b.h * 0.4, b.h * 0.07, '#5f9a5c', 0.4) +
					`<path d="M${r1(b.x)} ${r1(b.y)}v${r1(-b.h * 0.4)}" stroke="#6e5232" stroke-width="${r1(b.h * 0.06)}" stroke-linecap="round"/>` +
					laubbaum(b.x, b.y - b.h * 0.04, b.h, '#2f6f68', '#3f857a', '#7fbaa9', z)
				: fichte(b.x, b.y, b.h * 1.1, '#1f5a55', '#336f68')
		);
		// Modernes Jungscharhaus: Holzkubus, Flachdach, Fensterband, Terrasse
		const hx = M + 40;
		const hy = 220;
		const bw = 176;
		const bh = 66;
		let latten = '';
		for (let x = hx + 6; x < hx + bw; x += 7) latten += `M${x} ${hy - bh}v${bh}`;
		const haus =
			schatten(hx + bw / 2 + 14, hy + 5, bw * 0.7, 9, '#4f8a4c', 0.45) +
			`<path d="M${hx} ${hy}v${-bh}h${bw}v${bh}z" fill="url(#holz)"/>` +
			`<path d="${latten}" stroke="#a9825a" stroke-width="1" opacity=".55"/>` +
			material(`M${hx} ${hy}v${-bh}h${bw}v${bh}z`, 'holzsenk') +
			traufe(hx, hy - bh, bw, 9) +
			`<path d="M${hx + bw - 46} ${hy}v${-bh}h46v${bh}z" fill="#000" opacity=".08"/>` +
			`<path d="M${hx - 10} ${hy - bh - 9}h${bw + 20}v9h${-bw - 20}z" fill="#2e4446"/><path d="M${hx - 10} ${hy - bh - 9}h${bw + 20}v3h${-bw - 20}z" fill="#4a6466"/>` +
			// Solarpaneele
			`<path d="M${hx + 20} ${hy - bh - 9}l6 -8h44l-6 8zM${hx + 80} ${hy - bh - 9}l6 -8h44l-6 8z" fill="#2c4a6a"/><path d="M${hx + 34} ${hy - bh - 13}h30M${hx + 94} ${hy - bh - 13}h30" stroke="#5f86b0" stroke-width=".8"/>` +
			// Fensterband
			`<path d="M${hx + 14} ${hy - 22}v-34h104v34z" fill="url(#glas)"/>` +
			`<path d="M${hx + 40} ${hy - 56}v34M${hx + 66} ${hy - 56}v34M${hx + 92} ${hy - 56}v34" stroke="#2e4446" stroke-width="2"/>` +
			`<path d="M${hx + 20} ${hy - 26}l18 -26M${hx + 48} ${hy - 26}l14 -22M${hx + 98} ${hy - 30}l12 -18" stroke="#ffffff" stroke-width="2.4" opacity=".55"/>` +
			`<path d="M${hx + 14} ${hy - 56}h104v5h-104z" fill="#12302f" opacity=".22"/><path d="M${hx + 16} ${hy - 22}v-7q6-6 11 0q5-5 9 0q7-7 12 0q6-4 10 0q8-6 14 0q6-5 11 0q7-6 12 0q6-4 9 0q6-4 12 1v6z" fill="#3f857a" opacity=".45"/><path d="M${hx + 12} ${hy - 22}h108v3h-108z" fill="#8a6a44"/>` +
			// Tür
			`<path d="M${hx + 136} ${hy}v-46h24v46z" fill="#2e4446"/><path d="M${hx + 140} ${hy - 42}h16v18h-16z" fill="url(#glas)"/>` +
			// Terrasse
			`<path d="M${hx - 14} ${hy + 6}h${bw + 28}l-6 6h${-bw - 16}z" fill="#c9a37a"/><path d="M${hx - 14} ${hy + 6}h${bw + 28}" stroke="#a9825a" stroke-width="1.4"/>` +
			// Pflanzentöpfe
			`<path d="M${hx + 4} ${hy + 6}l2 -10h10l2 10z" fill="#e9eef0"/>` +
			laubbaum(hx + 11, hy - 4, 22, '#2f6f68', '#3f857a', '#7fbaa9', z);
		// Fahnenmast mit Jungscharfahne
		const fmx = M - 200;
		const fahne =
			`<path d="M${fmx} 234V104" stroke="#9aa6a8" stroke-width="3" stroke-linecap="round"/><circle cx="${fmx}" cy="102" r="3" fill="#fdc638"/>` +
			`<path d="M${fmx + 1} 108c14 -4 24 4 38 0s20 -4 26 0v26c-6 -4 -14 -4 -26 0s-24 -4 -38 0z" fill="#007883"/>` +
			`<path d="M${fmx + 14} 116h28v4h-28zM${fmx + 14} 124h18v4h-18z" fill="#ffffff" opacity=".9"/>`;
		// Hängematte zwischen zwei Bäumen (links außen), Kajak rechts
		const hm1 = M - 470;
		const hm2 = M - 370;
		const haengematte =
			laubbaum(hm1, 214, 96, '#2f6f68', '#3f857a', '#7fbaa9', z) +
			laubbaum(hm2, 218, 90, '#2f6f68', '#3f857a', '#7fbaa9', z) +
			`<path d="M${hm1} 214v-40M${hm2} 218v-38" stroke="#6e5232" stroke-width="7" stroke-linecap="round"/>` +
			`<path d="M${hm1 + 2} 186Q${(hm1 + hm2) / 2} 222 ${hm2 - 2} 188" fill="none" stroke="#e2483a" stroke-width="7" stroke-linecap="round"/>` +
			`<path d="M${hm1 + 2} 186Q${(hm1 + hm2) / 2} 218 ${hm2 - 2} 188" fill="none" stroke="#f4a03a" stroke-width="2"/>`;
		const kajak =
			`<path d="M${M + 282} 250q54 -12 108 0q-54 10 -108 0z" fill="#fdc638"/><path d="M${M + 316} 248q20 -4 40 0q-20 4 -40 0z" fill="#2e4446"/>` +
			`<path d="M${M + 296} 258l84 -14" stroke="#55707a" stroke-width="2.2" stroke-linecap="round"/><path d="M${M + 292} 260l-6 2l2 -6zM${M + 384} 243l6 -2l-2 6z" fill="#007883" stroke="#007883" stroke-width="4" stroke-linejoin="round"/>`;
		const inhalt =
			wiesenflaeche(wiese, h, 'url(#w)') +
			rand +
			blumen(z, 26, 900, 196, 268, ['#ffffff', '#fdc638', '#9fd3d8']) +
			haengematte +
			fahne +
			haus +
			kajak +
			sitzstamm(FX - 78, FY + 6) +
			sitzstamm(FX + 30, FY + 6) +
			feuer(0.9, ['#a7b0b2', '#d9dfe0']) +
			flaeche(vorn, h, 'url(#v)') +
			kante(vorn, '#ace09c', 2, 0.9) +
			grasKante(vorn, z, '#5f9a52');
		return svg(h, inhalt, defs);
	},

	licht() {
		const hx = M + 40;
		const hy = 220;
		return lichtSvg(
			schein(hx + 66, hy - 40, 70) +
				`<path d="M${hx + 14} ${hy - 22}v-34h104v34z" fill="${LICHT}" opacity=".9"/>` +
				`<path d="M${hx + 40} ${hy - 56}v34M${hx + 66} ${hy - 56}v34M${hx + 92} ${hy - 56}v34" stroke="#2e4446" stroke-width="2"/>` +
				schein(hx + 148, hy - 34, 24) +
				`<path d="M${hx + 140} ${hy - 42}h16v18h-16z" fill="${LICHT}"/>`
		);
	},

	boden: () =>
		boden(
			{
				erde: ['#4f3f2c', '#6f5a3e', '#927858', '#b29a74'],
				narbe: '#6aa45e',
				narbeKante: '#7f6a4a',
				wurzel: '#d6c09a',
				stein: [
					['#e0d6c2', '#f2ece0'],
					['#c9bea8', '#e0d6c2'],
					['#9a8f7a', '#b4a990']
				]
			},
			171
		),

	wiese: { oben: '#c4e3b2', mitte: '#b4d9a3', unten: '#a8d197', licht: 'rgba(222, 240, 205, 0.7)' }
};

/* ════════════════════════════ WALD-BENTO: Baumhaus ════════════════════════════ */
const bento = {
	huegel() {
		const h = 200;
		const k1 = linie(64, [
			[16, 2, 0.7],
			[8, 5, 2.4],
			[3, 12, 1.1]
		]);
		const k2 = linie(96, [
			[16, 3, 2.0],
			[9, 6, 0.3],
			[3, 14, 1.6]
		]);
		const k3 = linie(126, [
			[12, 2, 1.3],
			[7, 7, 2.7]
		]);
		const defs = verlauf('a', '#7fa3a0', '#6f9692') + verlauf('b', '#4f7b78', '#43706c') + verlauf('c', '#2f5a57', '#284f4c');
		const z = zufall(181);
		const zacken = (f, d, hMin, hMax, farbe) => {
			let p = '';
			for (let x = 2; x < B; x += d + z() * d) {
				const hh = hMin + z() * (hMax - hMin);
				const y = f(x) + 3;
				p += `M${r1(x - hh * 0.3)} ${r1(y)}L${r1(x)} ${r1(y - hh)}L${r1(x + hh * 0.3)} ${r1(y)}Z`;
			}
			return `<path d="${p}" fill="${farbe}"/>`;
		};
		const inhalt =
			zacken(k1, 5, 8, 16, '#6f9692') +
			bergkette({ saat: 531, oben: 4, unten: 104, berg: '#93b0b4', licht: '#b9cdcf' }) +
			flaeche(k1, h, 'url(#a)') +
			landleben(k1, { saat: 532, dicht: 0, wald: '#6f9692', waldLicht: '#87aaa5', weiler: 0 }) +
			zacken(k2, 5, 12, 24, '#43706c') +
			flaeche(k2, h, 'url(#b)') +
			kante(k2, '#8fb5b0', 1.6, 0.6, 'fern') +
			zacken(k3, 6, 16, 30, '#284f4c') +
			flaeche(k3, h, 'url(#c)');
		return svg(h, inhalt, defs);
	},

	wald() {
		const h = 260;
		const kamm = linie(94, [
			[14, 2, 2.6],
			[8, 5, 1.0],
			[3, 11, 0.2]
		]);
		const hang = linie(152, [
			[13, 3, 0.8],
			[7, 6, 2.3],
			[3, 13, 1.5]
		]);
		const wiese = linie(206, [
			[10, 2, 0.9],
			[5, 5, 2.2],
			[2, 12, 1.7]
		]);
		const defs = verlauf('k', '#2f5a52', '#284f48') + verlauf('h', '#4f8360', '#5c8f68') + verlauf('w', '#9cc489', '#8fbb7e');
		const z = zufall(191);
		const reihe = {};
		for (let x = 4; x < B; x += 9 + z() * 12) fichte(x, kamm(x) + 4, 34 + z() * 30, '#163f38', '#24544a', reihe);
		const reihe2 = {};
		for (let x = 8; x < B; x += 14 + z() * 20) fichte(x, hang(x) + 6 + z() * 10, 60 + z() * 40, '#0f322c', '#1d4a40', reihe2);
		// Pilze und Farne am Waldboden
		let pilze = '';
		for (let i = 0; i < 26; i++) {
			const x = z() * B;
			const y = wiese(x) + 2;
			pilze +=
				z() < 0.5
					? `<path d="M${r1(x)} ${r1(y)}v-5" stroke="#f3ead6" stroke-width="2"/><path d="M${r1(x - 5)} ${r1(y - 5)}a5 4 0 0 1 10 0z" fill="#c0392b"/><circle cx="${r1(x - 1.5)}" cy="${r1(y - 7)}" r=".9" fill="#fff"/><circle cx="${r1(x + 2)}" cy="${r1(y - 6.5)}" r=".8" fill="#fff"/>`
					: `<path d="M${r1(x)} ${r1(y)}q-8 -6 -12 -2M${r1(x)} ${r1(y)}q2 -10 -2 -14M${r1(x)} ${r1(y)}q8 -6 12 -2" fill="none" stroke="#3f7a4a" stroke-width="1.8" stroke-linecap="round"/>`;
		}
		const inhalt =
			ausgabe(reihe) +
			flaeche(kamm, h, 'url(#k)') +
			flaeche(hang, h, 'url(#h)') +
			kante(hang, '#7fb08a', 2, 0.7, 'mittel') +
			ausgabe(reihe2) +
			flaeche(wiese, h, 'url(#w)') +
			kante(wiese, '#c3dfae', 2.2, 0.8) +
			pilze;
		return svg(h, inhalt, defs);
	},

	lager() {
		const h = 300;
		const wiese = (x) => 132 + 12 * Math.sin((2 * Math.PI * 2 * x) / B + 0.2) + 6 * Math.sin((2 * Math.PI * 5 * x) / B + 2.4);
		const vorn = (x) => 262 + 9 * Math.sin((2 * Math.PI * 3 * x) / B + 1.7) + 4 * Math.sin((2 * Math.PI * 8 * x) / B + 0.9);
		const defs = verlauf('w', '#9cc489', '#86b276') + verlauf('v', '#6f9f62', '#5f9256') + verlauf('rinde', '#7a5a3a', '#5e4329') + verlauf('brett', '#c9a26a', '#a8814f') + GLUT;
		const z = zufall(201);
		const rand = randBaeume(
			z,
			wiese,
			30,
			470,
			(b) =>
				schatten(b.x + b.h * 0.3, b.y + 2, b.h * 0.4, b.h * 0.07, '#3f6f48', 0.45) +
				fichte(b.x, b.y, b.h * 1.25, b.t < 0.5 ? '#0f322c' : '#163f38', b.t < 0.5 ? '#1d4a40' : '#24544a')
		);
		// Große Eiche mit Baumhaus
		const ex = M + 110;
		const ey = 236;
		const krone = laubbaum(ex, ey - 36, 176, '#1f4a3a', '#2f6048', '#5f9a6a', z, false);
		const stamm =
			`<path d="M${ex - 18} ${ey}c4 -40 2 -90 6 -140h24c4 50 2 100 6 140z" fill="url(#rinde)"/>` +
			`<path d="M${ex - 18} ${ey}c-10 2 -18 4 -24 6M${ex + 18} ${ey}c10 2 18 4 26 7" stroke="#5e4329" stroke-width="6" stroke-linecap="round" fill="none"/>` +
			`<path d="M${ex - 6} ${ey - 30}c2 -20 0 -40 2 -60M${ex + 6} ${ey - 50}c-2 -16 0 -30 -2 -44" stroke="#4a3420" stroke-width="1.4" fill="none" opacity=".6"/>` +
			material(`M${ex - 18} ${ey}c4 -40 2 -90 6 -140h24c4 50 2 100 6 140z`, 'holzsenk') +
			`<path d="M${ex + 6} ${ey}c2-40 0-90 2-140h4c4 50 2 100 6 140z" fill="#2a1a0c" opacity=".3"/><path d="M${ex - 14} ${ey - 4}c3-40 2-84 5-126" stroke="#b08a5c" stroke-width="2.2" fill="none" opacity=".55"/><path d="M${ex - 22} ${ey + 5}q4-7 9-4q3-6 7-1q-6 6-16 5zM${ex + 10} ${ey + 4}q4-6 8-2q4-4 7 2z" fill="#5f8f4c"/>`;
		// Plattform und Hütte im Baum
		const py = ey - 122;
		let bretter = '';
		for (let x = ex - 56; x < ex + 50; x += 12) bretter += `M${x} ${py - 44}v40`;
		const baumhaus =
			`<path d="M${ex - 72} ${py}h144v8h-144z" fill="#8a6440"/><path d="M${ex - 72} ${py}h144v3h-144z" fill="#b48a58"/>` +
			material(`M${ex - 72} ${py}h144v8h-144z`, 'holz') +
			`<path d="M${ex - 60} ${py + 8}l20 26M${ex + 60} ${py + 8}l-20 26" stroke="#6e4e30" stroke-width="5" stroke-linecap="round"/>` +
			`<path d="M${ex - 56} ${py}v-44h106v44z" fill="url(#brett)"/>` +
			material(`M${ex - 56} ${py}v-44h106v44z`, 'holzsenk') +
			`<path d="${bretter}" stroke="#7a5430" stroke-width="1.2" opacity=".8"/><path d="${bretter}" transform="translate(1.3 0)" stroke="#f0cf98" stroke-width=".8" opacity=".5"/>` +
			`<path d="M${ex - 56} ${py - 44}h106v9h-106z" fill="#1a1208" opacity=".25"/><path d="M${ex - 42} ${py - 36}h26v22h-26z" fill="#8a6440"/>` +
			`<path d="M${ex - 66} ${py - 42}l62 -34l62 34l-6 4l-56 -30l-56 30z" fill="#3a2a1e"/><path d="M${ex - 66} ${py - 42}l62 -34l0 6l-56 31z" fill="#5a4230"/>` +
			material(`M${ex - 66} ${py - 42}l62 -34l62 34l-6 4l-56 -30l-56 30z`, 'schindel') +
			`<rect x="${ex - 40}" y="${py - 34}" width="22" height="18" fill="#2a1f16"/><path d="M${ex - 29} ${py - 34}v18M${ex - 40} ${py - 25}h22" stroke="#a8814f" stroke-width="1.6"/>` +
			`<path d="M${ex + 14} ${py}v-30h22v30z" fill="#2a1f16"/>` +
			// Geländer
			`<path d="M${ex - 72} ${py - 12}h16M${ex + 50} ${py - 12}h22M${ex - 68} ${py}v-12M${ex + 68} ${py}v-12" stroke="#6e4e30" stroke-width="2.4" stroke-linecap="round"/>` +
			// Fähnchen am Dach
			`<path d="M${ex - 4} ${py - 76}v-20" stroke="#3a2a1e" stroke-width="2"/><path d="M${ex - 3} ${py - 96}l18 5l-18 5z" fill="#fdc638"/>`;
		// Strickleiter
		let sprossen = '';
		for (let y = py + 18; y < ey - 4; y += 12) sprossen += `M${ex - 98} ${y}h18`;
		const leiter =
			`<path d="M${ex - 98} ${py + 8}V${ey - 2}M${ex - 80} ${py + 8}V${ey - 2}" stroke="#c9b48a" stroke-width="2"/>` +
			`<path d="${sprossen}" stroke="#8a6440" stroke-width="3" stroke-linecap="round"/>` +
			`<path d="M${ex - 98} ${py + 8}l26 -8M${ex - 80} ${py + 8}l8 -8" stroke="#c9b48a" stroke-width="2"/>`;
		// Hängebrücke zur Fichte links
		const fx2 = M - 160;
		const bruecke = kette([ex - 72, py + 2], [fx2 + 20, py + 18], 26, 14, (x, y) => `<path d="M${r1(x - 4)} ${r1(y)}h8v4h-8z" fill="#b48a58"/>`).svg;
		const haltFichte = fichte(fx2, ey - 4, 210, '#0f322c', '#1d4a40') + `<path d="M${fx2 + 4} ${py + 18}h40v6h-40z" fill="#8a6440"/>`;
		// Schaukel am Ast rechts
		const schaukel =
			`<path d="M${ex + 70} ${ey - 150}h70" stroke="#5e4329" stroke-width="9" stroke-linecap="round"/>` +
			`<path d="M${ex + 112} ${ey - 150}V${ey - 34}M${ex + 132} ${ey - 150}V${ey - 34}" stroke="#c9b48a" stroke-width="1.6"/>` +
			`<path d="M${ex + 106} ${ey - 34}h32v5h-32z" fill="#a8814f"/>`;
		// Laternen an der Plattform
		const laterne = (x, y) =>
			`<path d="M${x} ${y - 8}v6" stroke="#3a2a1e" stroke-width="1.2"/><path d="M${x - 4} ${y - 2}h8v10h-8z" fill="#7d7356"/><path d="M${x - 5} ${y - 3}h10v2h-10zM${x - 5} ${y + 8}h10v2h-10z" fill="#3a2a1e"/>`;
		const inhalt =
			wiesenflaeche(wiese, h, 'url(#w)') +
			rand +
			haltFichte +
			schatten(ex + 40, ey + 4, 130, 10, '#3f6f48', 0.45) +
			stamm +
			krone +
			schaukel +
			bruecke +
			baumhaus +
			laterne(ex - 64, py + 16) +
			laterne(ex + 64, py + 16) +
			leiter +
			sitzstamm(FX - 78, FY + 6) +
			sitzstamm(FX + 30, FY + 6) +
			feuer(0.95, ['#7d7a72', '#b5b0a5']) +
			flaeche(vorn, h, 'url(#v)') +
			kante(vorn, '#8fc07f', 2, 0.85) +
			grasKante(vorn, z, '#4f8248');
		return svg(h, inhalt, defs);
	},

	licht() {
		const ex = M + 110;
		const py = 236 - 122;
		const laterne = (x, y) => schein(x, y + 3, 26) + `<path d="M${x - 4} ${y - 2}h8v10h-8z" fill="#fff3c4"/>`;
		return lichtSvg(
			schein(ex - 29, py - 25, 34) +
				`<rect x="${ex - 40}" y="${py - 34}" width="22" height="18" fill="${LICHT}"/><path d="M${ex - 29} ${py - 34}v18M${ex - 40} ${py - 25}h22" stroke="#6e4e30" stroke-width="1.6"/>` +
				schein(ex + 25, py - 15, 26) +
				`<path d="M${ex + 18} ${py}v-26h4v26z" fill="${LICHT}" opacity=".85"/>` +
				laterne(ex - 64, py + 16) +
				laterne(ex + 64, py + 16)
		);
	},

	boden: () =>
		boden(
			{
				erde: ['#2f2416', '#4a3820', '#644c2c', '#7d6038'],
				narbe: '#4f8248',
				narbeKante: '#5e4329',
				wurzel: '#a8814f',
				stein: [
					['#8a7a60', '#a8987c'],
					['#6e604a', '#8a7a60'],
					['#4f4434', '#6e604a']
				]
			},
			211
		),

	wiese: { oben: '#9cc489', mitte: '#90bb7e', unten: '#84b274', licht: 'rgba(190, 214, 150, 0.55)' }
};

/* ════════════════════════════ KIRCHENJAHR: Kapelle ════════════════════════════ */
const kirchenjahr = {
	huegel() {
		const h = 200;
		const fern = linie(72, [
			[14, 2, 0.4],
			[8, 4, 2.1],
			[3, 10, 1.3]
		]);
		const vorn = linie(110, [
			[16, 2, 2.4],
			[8, 5, 0.6],
			[3, 12, 2.0]
		]);
		const defs = verlauf('a', '#d3ddd0', '#c5d4c2') + verlauf('b', '#aac6a0', '#98ba8e');
		const z = zufall(221);
		// Wallfahrtskirche mit zwei Türmen auf dem höchsten fernen Hügel nahe der Mitte
		let wx = M;
		for (let x = M - 300; x < M + 300; x += 4) if (fern(x) < fern(wx)) wx = x;
		const wy = fern(wx) + 3;
		const wallfahrt =
			`<path d="M${wx - 16} ${wy}v-12h32v12z" fill="#f4f1e8"/><path d="M${wx - 18} ${wy - 12}l18 -8l18 8z" fill="#8f9a8a"/>` +
			`<path d="M${wx - 24} ${wy}v-26h8v26zM${wx + 16} ${wy}v-26h8v26z" fill="#fbf9f3"/>` +
			`<path d="M${wx - 25} ${wy - 26}q5 -10 10 0zM${wx + 15} ${wy - 26}q5 -10 10 0z" fill="#6f8a72"/>` +
			`<path d="M${wx - 20} ${wy - 34}v-4M${wx + 20} ${wy - 34}v-4" stroke="#b49a4a" stroke-width="1.2"/>`;
		let felder = '';
		for (let i = 0; i < 34; i++) {
			const x = z() * B;
			const y = vorn(x) + 12 + z() * 40;
			felder += `<path d="M${r1(x)} ${r1(y)}l${r1(50 + z() * 60)} ${r1((z() - 0.5) * 6)}l-6 ${r1(8 + z() * 6)}h${r1(-46)}z" fill="${['#bcd3a6', '#d9cf96', '#aecb98'][i % 3]}" opacity=".8"/>`;
		}
		// Baumreihen (Alleen) zu den Höfen
		let allee = '';
		for (let x = 200; x < B; x += 380 + z() * 200)
			for (let k = 0; k < 6; k++) {
				const xx = x + k * 12;
				const y = vorn(xx) + 4;
				allee += `M${r1(xx - 4)} ${r1(y)}a4.5 4.5 0 1 1 9 0z`;
			}
		const inhalt =
			bergkette({ saat: 541, oben: 8, unten: 112, berg: '#b9c6d4', licht: '#dbe3ea' }) +
			flaeche(fern, h, 'url(#a)') +
			landleben(fern, {
				saat: 542,
				dicht: 12,
				g: 6,
				wald: '#a3b8a0',
				waldLicht: '#bccdb6',
				felder: ['#dfdcb6', '#cbd8bb'],
				weiler: 3,
				tief: 26,
				wand: '#f5f3ea',
				dach: '#b99aa8',
				frei: [[850, 960]]
			}) +
			kante(fern, '#e6ede3', 1.6, 0.8, 'fern') +
			wallfahrt +
			flaeche(vorn, h, 'url(#b)') +
			landleben(vorn, { saat: 543, dicht: 13, g: 9, wald: '#668f66', waldLicht: '#8eb081', felder: ['#dccb86', '#bcd59c'], weiler: 4, tief: 50, dach: '#8f5a86' }) +
			felder +
			`<path d="${allee}" fill="#6f9a6a"/>` +
			kante(vorn, '#cfe2c4', 2, 0.85, 'fern');
		return svg(h, inhalt, defs);
	},

	wald() {
		const h = 260;
		const kamm = linie(108, [
			[12, 2, 1.1],
			[7, 5, 2.8],
			[3, 11, 0.5]
		]);
		const hang = linie(158, [
			[12, 3, 2.4],
			[6, 6, 0.7],
			[3, 13, 1.6]
		]);
		const wiese = linie(208, [
			[10, 2, 2.0],
			[5, 5, 0.4],
			[2, 12, 1.2]
		]);
		const defs = verlauf('k', '#8db48a', '#7fa97c') + verlauf('h', '#a9cb98', '#b6d4a4') + verlauf('w', '#c8e0b0', '#bdd9a5');
		const z = zufall(231);
		const reihe = {};
		for (let x = 6; x < B; x += 16 + z() * 26) {
			if (Math.sin((2 * Math.PI * 3 * x) / B + 2.0) < -0.1) continue;
			fichte(x, kamm(x) + 4, 22 + z() * 18, '#4f7f5c', '#669474', reihe);
		}
		// Kreuzweg: Pfad über den Hang mit Bildstöcken
		const pfad = (x) => hang(x) + 26 + 10 * Math.sin((2 * Math.PI * 3 * x) / B);
		let weg = `M0 ${r1(pfad(0))}`;
		for (let x = 16; x <= B; x += 16) weg += `L${x} ${r1(pfad(x))}`;
		let bildstoecke = '';
		for (let x = 90; x < B; x += 170) {
			const y = pfad(x) - 2;
			bildstoecke +=
				`<path d="M${x - 2.5} ${y}v-20h5v20z" fill="#efe9dc"/><path d="M${x - 5} ${y - 20}h10v-10h-10z" fill="#f7f3ea"/>` +
				`<path d="M${x - 6} ${y - 30}l6 -5l6 5z" fill="#7d6a52"/><path d="M${x - 2.5} ${y - 28}h5v6h-5z" fill="#5b6f8a"/>`;
		}
		// Linden einzeln
		let linden = '';
		for (let x = 160; x < B; x += 300 + z() * 200)
			linden +=
				`<path d="M${x} ${hang(x) + 14}v-18" stroke="#6e5232" stroke-width="3.4" stroke-linecap="round"/>` + laubbaum(x, hang(x) + 12, 58, '#4f7f46', '#65964f', '#9fc779', z);
		const inhalt =
			ausgabe(reihe) +
			flaeche(kamm, h, 'url(#k)') +
			kante(kamm, '#b6d4ae', 2, 0.85, 'mittel') +
			flaeche(hang, h, 'url(#h)') +
			kante(hang, '#d2e6c0', 2, 0.9, 'mittel') +
			`<path d="${weg}" fill="none" stroke="#e6dcc2" stroke-width="5" stroke-linecap="round"/>` +
			bildstoecke +
			linden +
			flaeche(wiese, h, 'url(#w)') +
			kante(wiese, '#e6f1d6', 2.2, 0.9);
		return svg(h, inhalt, defs);
	},

	lager() {
		const h = 300;
		const wiese = (x) => 142 + 11 * Math.sin((2 * Math.PI * 2 * x) / B + 0.9) + 5 * Math.sin((2 * Math.PI * 5 * x) / B + 1.9);
		const vorn = (x) => 262 + 8 * Math.sin((2 * Math.PI * 3 * x) / B + 2.6) + 4 * Math.sin((2 * Math.PI * 8 * x) / B + 0.5);
		const defs = verlauf('w', '#c3dea9', '#a9ce93') + verlauf('v', '#86b475', '#73a666') + verlauf('mauer', '#fbf8f1', '#ece6d8') + GLUT;
		const z = zufall(241);
		const rand = randBaeume(
			z,
			wiese,
			50,
			440,
			(b) =>
				schatten(b.x + b.h * 0.3, b.y + 2, b.h * 0.42, b.h * 0.07, '#6c9f63', 0.4) +
				`<path d="M${r1(b.x)} ${r1(b.y)}v${r1(-b.h * 0.4)}" stroke="#6e5232" stroke-width="${r1(b.h * 0.07)}" stroke-linecap="round"/>` +
				laubbaum(b.x, b.y - b.h * 0.04, b.h, '#3f6f3e', '#55894f', '#8fbf73', z)
		);
		// Kapelle mit Dachreiter und sichtbarer Glocke
		const kx = M + 90;
		const ky = 218;
		const kb = 96;
		const kh = 62;
		const kapelle =
			schatten(kx + kb / 2 + 10, ky + 5, 90, 8, '#5f8f50', 0.45) +
			`<path d="M${kx} ${ky}v${-kh}h${kb}v${kh}z" fill="url(#mauer)"/>` +
			`<path d="M${kx + kb - 26} ${ky}v${-kh}h26v${kh}z" fill="#e6dfcf"/>` +
			// Giebel und Dach
			`<path d="M${kx - 8} ${ky - kh}l${kb / 2 + 8} -40l${kb / 2 + 8} 40z" fill="#7d4a3a"/><path d="M${kx - 8} ${ky - kh}l${kb / 2 + 8} -40v6l${-kb / 2 + 2} 34z" fill="#9a5c48"/>` +
			material(`M${kx - 8} ${ky - kh}l${kb / 2 + 8} -40l${kb / 2 + 8} 40z`, 'ziegel') +
			material(`M${kx} ${ky}v${-kh}h${kb}v${kh}z`, 'putz') +
			traufe(kx, ky - kh, kb, 7) +
			`<path d="M${kx} ${ky}v-6h${kb}v6z" fill="#b9ad95"/><path d="M${kx + 8.5} ${ky - 21}v-19a6.5 6.5 0 0 1 13 0v19zM${kx + 74.5} ${ky - 21}v-19a6.5 6.5 0 0 1 13 0v19z" fill="#fffdf6"/>` +
			// Dachreiter mit Glocke
			`<path d="M${kx + kb / 2 - 9} ${ky - kh - 36}v-24h18v24z" fill="#fbf8f1"/><path d="M${kx + kb / 2 - 5} ${ky - kh - 40}v-14a5 5 0 0 1 10 0v14z" fill="#3f4a4a"/>` +
			`<path d="M${kx + kb / 2 - 4} ${ky - kh - 42}q4 -10 8 0z" fill="#c9a23a"/>` +
			`<path d="M${kx + kb / 2 - 12} ${ky - kh - 60}l12 -22l12 22z" fill="#4f7a5a"/><path d="M${kx + kb / 2} ${ky - kh - 82}v-10M${kx + kb / 2 - 4} ${ky - kh - 88}h8" stroke="#c9a23a" stroke-width="1.8" stroke-linecap="round"/>` +
			// Rundfenster, Portal mit Vordach
			`<circle cx="${kx + kb / 2}" cy="${ky - kh - 14}" r="7" fill="#5b6f8a"/><path d="M${kx + kb / 2 - 7} ${ky - kh - 14}h14M${kx + kb / 2} ${ky - kh - 21}v14" stroke="#fbf8f1" stroke-width="1.2"/>` +
			`<path d="M${kx + 36} ${ky}v-30a12 12 0 0 1 24 0v30z" fill="#6e4a2a"/>` +
			`<path d="M${kx + 30} ${ky - 40}l18 -10l18 10z" fill="#7d4a3a"/>` +
			`<path d="M${kx + 10} ${ky - 22}v-18a5 5 0 0 1 10 0v18zM${kx + 76} ${ky - 22}v-18a5 5 0 0 1 10 0v18z" fill="#5b6f8a"/><path d="M${kx + 15} ${ky - 45}v23M${kx + 10} ${ky - 32}h10M${kx + 81} ${ky - 45}v23M${kx + 76} ${ky - 32}h10" stroke="#dfe6ee" stroke-width=".9"/><path d="M${kx + 48} ${ky - 42}v42M${kx + 42} ${ky - 38}v38M${kx + 54} ${ky - 38}v38" stroke="#4a3018" stroke-width="1"/><circle cx="${kx + 51}" cy="${ky - 18}" r="1.2" fill="#e0bb4e"/><path d="M${kx + 32} ${ky}h32v3h-32z" fill="#cfc4ac"/>` +
			// Bank neben der Kapelle
			`<path d="M${kx + kb + 12} ${ky - 4}h40M${kx + kb + 16} ${ky - 4}v8M${kx + kb + 48} ${ky - 4}v8M${kx + kb + 12} ${ky - 14}h40" stroke="#7d5330" stroke-width="3" stroke-linecap="round"/>`;
		// Feldkreuz mit Dach links
		const fkx = M - 210;
		const feldkreuz =
			schatten(fkx + 8, 226, 22, 4, '#5f8f50', 0.45) +
			`<path d="M${fkx} 226v-96M${fkx - 18} 160h36" stroke="#6e4a2a" stroke-width="5" stroke-linecap="round"/><path d="M${fkx - 1.4} 224v-92M${fkx - 17} 158.6h34" stroke="#a87c4e" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>` +
			`<path d="M${fkx - 14} 132l14 -12l14 12" fill="none" stroke="#5a3b20" stroke-width="4" stroke-linecap="round"/>` +
			`<path d="M${fkx} 168v-4M${fkx - 2} 166h4" stroke="#c9a23a" stroke-width="3"/>` +
			// Blumen am Kreuz
			`<circle cx="${fkx - 6}" cy="222" r="3" fill="#c8102e"/><circle cx="${fkx + 4}" cy="220" r="3" fill="#ffffff"/><circle cx="${fkx + 10}" cy="223" r="3" fill="#e8c33a"/>`;
		// Linde über der Bank
		const linde = laubbaum(M + 270, 222, 142, '#3f6f3e', '#55894f', '#8fbf73', z);
		const inhalt =
			wiesenflaeche(wiese, h, 'url(#w)') +
			rand +
			blumen(z, 30, 940, 198, 268, ['#fbf6ea', '#e8c33a', '#b49ad6', '#c8102e']) +
			feldkreuz +
			linde +
			`<g transform="translate(${kx + kb / 2} ${ky}) scale(1.3) translate(${-(kx + kb / 2)} ${-ky})">${kapelle}</g>` +
			sitzstamm(FX - 78, FY + 6) +
			sitzstamm(FX + 30, FY + 6) +
			feuer(0.85, ['#a39c90', '#d6d0c4']) +
			flaeche(vorn, h, 'url(#v)') +
			kante(vorn, '#a8d398', 2, 0.9) +
			grasKante(vorn, z, '#5f9458');
		return svg(h, inhalt, defs);
	},

	licht() {
		const kx = M + 90;
		const ky = 218;
		const kh = 62;
		const gross = (inhalt) => `<g transform="translate(${kx + 48} ${ky}) scale(1.3) translate(${-(kx + 48)} ${-ky})">${inhalt}</g>`;
		return lichtSvg(
			gross(
				[kx + 10, kx + 76].map((x) => schein(x + 5, ky - 30, 20) + `<path d="M${x} ${ky - 22}v-18a5 5 0 0 1 10 0v18z" fill="${LICHT}" opacity=".9"/>`).join('') +
					schein(kx + 48, ky - kh - 14, 18) +
					`<circle cx="${kx + 48}" cy="${ky - kh - 14}" r="6" fill="${LICHT}"/>`
			)
		);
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
			251
		),

	wiese: { oben: '#c6e0ac', mitte: '#b6d79f', unten: '#a9ce93', licht: 'rgba(226, 236, 186, 0.7)' }
};

/* ════════════════════════════ WALD-ABENTEUER: Burgruine und Schatz ════════════════════════════ */
const abenteuer = {
	huegel() {
		const h = 200;
		const fern = linie(70, [
			[16, 2, 1.7],
			[9, 5, 0.5],
			[3, 11, 2.3]
		]);
		const vorn = linie(108, [
			[18, 2, 0.2],
			[10, 5, 2.6],
			[4, 12, 1.0]
		]);
		const defs = verlauf('a', '#d6d3b4', '#c9c7a4') + verlauf('b', '#a3ad82', '#939f74');
		const z = zufall(261);
		// Burgruine auf dem höchsten vorderen Hügel nahe der Mitte
		let rx = M;
		for (let x = M - 320; x < M + 320; x += 4) if (vorn(x) < vorn(rx)) rx = x;
		const ry = vorn(rx) + 4;
		const zinnen = (x, y, b) => {
			let d = '';
			for (let i = 0; i < b; i += 6) d += `M${x + i} ${y}v-4h3v4z`;
			return d;
		};
		const ruine =
			`<path d="M${rx - 40} ${ry}v-26h22v26z" fill="#c9bf9e"/>` +
			`<path d="M${rx - 18} ${ry}v-14l10 -4l8 6l10 -2v14z" fill="#b8ae8c"/>` +
			`<path d="M${rx + 8} ${ry}v-44h18v20l-4 4l2 6l-6 4v10z" fill="#d3caa9"/>` +
			`<path d="M${rx + 22} ${ry}v-44h4v44z" fill="#a39978"/>` +
			`<path d="${zinnen(rx - 40, ry - 26, 22)}${zinnen(rx + 8, ry - 44, 18)}" fill="#c9bf9e"/>` +
			`<path d="M${rx - 32} ${ry - 16}v-5h4v5zM${rx + 14} ${ry - 34}v-6h4v6z" fill="#5a503e"/>` +
			`<path d="M${rx + 17} ${ry - 48}v-12" stroke="#5a503e" stroke-width="1.2"/><path d="M${rx + 17} ${ry - 60}l10 3l-10 3z" fill="#b4521d"/>`;
		// Felder als Karten-Schraffur
		let schraffur = '';
		for (let i = 0; i < 40; i++) {
			const x = z() * B;
			const y = vorn(x) + 12 + z() * 40;
			const l = 30 + z() * 40;
			for (let k = 0; k < 4; k++) schraffur += `M${r1(x + k * 5)} ${r1(y)}l${r1(l * 0.3)} ${r1(-6)}`;
		}
		let waelder = '';
		for (let x = 60; x < B; x += 140 + z() * 200) {
			const y = vorn(x) + 3;
			for (let t = 0; t < 40 + z() * 60; t += 7) {
				const hh = 7 + z() * 7;
				waelder += `M${r1(x + t - hh * 0.3)} ${r1(y)}L${r1(x + t)} ${r1(y - hh)}L${r1(x + t + hh * 0.3)} ${r1(y)}Z`;
			}
		}
		const inhalt =
			bergkette({ saat: 551, oben: 6, unten: 110, berg: '#c2b8a0', licht: '#e2d8bd' }) +
			flaeche(fern, h, 'url(#a)') +
			landleben(fern, { saat: 552, dicht: 13, g: 6, wald: '#b0ad84', waldLicht: '#c8c49c', felder: ['#ddcf9c'], weiler: 2, tief: 24, wand: '#f2ead2', dach: '#b0805c' }) +
			kante(fern, '#ece6cc', 1.6, 0.8, 'fern') +
			`<path d="${waelder}" fill="#6f7f5c"/>` +
			flaeche(vorn, h, 'url(#b)') +
			landleben(vorn, {
				saat: 553,
				dicht: 15,
				g: 10,
				wald: '#5f6d42',
				waldLicht: '#8a9560',
				felder: ['#c4b56c', '#aeb377'],
				weiler: 3,
				tief: 54,
				dach: '#8f4f30',
				weg: '#e4d2a0',
				frei: [[1040, 1150]]
			}) +
			`<path d="${schraffur}" stroke="#7f8a62" stroke-width="1" opacity=".55"/>` +
			kante(vorn, '#c9cfa6', 2, 0.85, 'fern') +
			ruine;
		return svg(h, inhalt, defs);
	},

	wald() {
		const h = 260;
		const kamm = linie(96, [
			[16, 2, 0.5],
			[9, 5, 1.9],
			[4, 11, 2.7]
		]);
		const hang = linie(150, [
			[14, 3, 2.1],
			[7, 6, 0.6],
			[3, 13, 1.4]
		]);
		const wiese = linie(206, [
			[11, 2, 1.0],
			[6, 5, 2.5],
			[2, 12, 0.3]
		]);
		const defs = verlauf('k', '#6f8a64', '#627e58') + verlauf('h', '#9aae7c', '#a9b98a') + verlauf('w', '#c9d2a4', '#bfca98') + verlauf('fluss', '#8fbcc0', '#a9cdd0');
		const z = zufall(271);
		const reihe = {};
		for (let x = 6; x < B; x += 13 + z() * 20) {
			if (Math.sin((2 * Math.PI * 3 * x) / B + 1.2) < -0.3) continue;
			fichte(x, kamm(x) + 4, 24 + z() * 22, '#3f5a3a', '#55704c', reihe);
		}
		// Fluss quer über den Hang mit Holzbrücke
		const fo = (x) => hang(x) + 22 + 6 * Math.sin((2 * Math.PI * 2 * x) / B);
		const fu = (x) => fo(x) + 12 + 3 * Math.sin((2 * Math.PI * 4 * x) / B);
		const fluss = `<path d="${pfadBand(fo, fu)}" fill="url(#fluss)"/>`;
		let wellen = '';
		for (let x = 10; x < B; x += 26 + z() * 30) wellen += `M${r1(x)} ${r1(fo(x) + 6)}q4 -2 8 0`;
		const bruecke = (x) => {
			const y = fo(x);
			return `<path d="M${x - 30} ${y + 4}q30 -14 60 0" fill="none" stroke="#8a5a2e" stroke-width="5"/><path d="M${x - 30} ${y - 4}q30 -14 60 0" fill="none" stroke="#6e4a2a" stroke-width="2"/><path d="M${x - 22} ${y + 1}v-8M${x} ${y - 4}v-8M${x + 22} ${y + 1}v-8" stroke="#6e4a2a" stroke-width="2"/>`;
		};
		// Höhle im Fels
		const hoehle = (x) => {
			const y = hang(x) + 18;
			return `<path d="M${x - 40} ${y}q6 -40 40 -42q34 2 40 42z" fill="#8a8470"/><path d="M${x - 40} ${y}q6 -40 40 -42q10 2 16 8q-30 4 -42 34z" fill="#a39d88"/><path d="M${x - 14} ${y}q2 -20 14 -22q12 2 14 22z" fill="#2a2620"/>`;
		};
		const vorn = [];
		for (let x = 20; x < B - 20; x += 34 + z() * 50) {
			if (Math.sin((2 * Math.PI * 2 * x) / B + 0.8) < 0) continue;
			vorn.push({ x, y: hang(x) + 4 + z() * 8, h: 44 + z() * 30, t: z() });
		}
		vorn.sort((a, b) => a.y - b.y);
		let baeume = '';
		for (const b of vorn) baeume += b.t < 0.4 ? laubbaum(b.x, b.y, b.h * 0.8, '#4f5f3a', '#66784a', '#a3b072', z) : fichte(b.x, b.y, b.h, '#2f4a30', '#46603f');
		const inhalt =
			ausgabe(reihe) +
			flaeche(kamm, h, 'url(#k)') +
			kante(kamm, '#a3b48c', 2, 0.8, 'mittel') +
			flaeche(hang, h, 'url(#h)') +
			kante(hang, '#c9d4a6', 2, 0.85, 'mittel') +
			baeume +
			hoehle(820) +
			hoehle(2010) +
			fluss +
			`<path d="${wellen}" fill="none" stroke="#e6f1f1" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>` +
			bruecke(480) +
			bruecke(1420) +
			flaeche(wiese, h, 'url(#w)') +
			kante(wiese, '#ece9c8', 2.2, 0.85);
		return svg(h, inhalt, defs);
	},

	lager() {
		const h = 300;
		const wiese = (x) => 138 + 13 * Math.sin((2 * Math.PI * 2 * x) / B + 2.3) + 6 * Math.sin((2 * Math.PI * 5 * x) / B + 0.6);
		const vorn = (x) => 262 + 9 * Math.sin((2 * Math.PI * 3 * x) / B + 0.4) + 4 * Math.sin((2 * Math.PI * 8 * x) / B + 1.8);
		const defs = verlauf('w', '#c3cd9c', '#aab887') + verlauf('v', '#8a9c6c', '#7a8e5f') + verlauf('weg', '#e6d6b0', '#d6c294') + GLUT;
		const z = zufall(281);
		const rand = randBaeume(
			z,
			wiese,
			38,
			440,
			(b) =>
				schatten(b.x + b.h * 0.3, b.y + 2, b.h * 0.4, b.h * 0.07, '#6f7f52', 0.4) +
				(b.t < 0.4 ? laubbaum(b.x, b.y, b.h * 0.85, '#3f4f30', '#56683f', '#8f9f62', z) : fichte(b.x, b.y, b.h, '#2b3a2f', '#3f5a3a'))
		);
		// Mauerrest der Ruine mit Bogen und Fackeln
		const mx = M + 50;
		const my = 222;
		let steine = '';
		for (let y = my - 8; y > my - 90; y -= 10) for (let x = mx + ((y / 10) % 2 ? 0 : 9); x < mx + 150; x += 18) steine += `M${x} ${y}h14`;
		const mauer =
			schatten(mx + 80, my + 4, 100, 8, '#6f7f52', 0.45) +
			`<path d="M${mx} ${my}v-80l14 -8v-10h12v10l16 4v-14h12v18l20 -4v-8h12v12l18 4v8l22 -10v20l14 2v60z" fill="#c9bf9e"/>` +
			`<path d="M${mx + 128} ${my}v-58l22 -10v20l14 2v46z" fill="#ada384"/>` +
			`<path d="M${mx + 44} ${my}v-36a22 22 0 0 1 44 0v36z" fill="#3f3a2e"/>` +
			material(`M${mx} ${my}v-80l14 -8v-10h12v10l16 4v-14h12v18l20 -4v-8h12v12l18 4v8l22 -10v20l14 2v60z`, 'stein') +
			`<path d="M${mx + 44} ${my}v-36a22 22 0 0 1 44 0v36z" fill="#3f3a2e"/><path d="M${mx + 41} ${my}v-36a25 25 0 0 1 50 0v36" fill="none" stroke="#ded4b4" stroke-width="6" stroke-dasharray="9 1.4"/><path d="M${mx + 44} ${my}v-36a22 22 0 0 1 44 0v36" fill="none" stroke="#6f664e" stroke-width="1.2"/><path d="M${mx + 47} ${my}v-34a19 19 0 0 1 12-17v51z" fill="#57503f"/>` +
			`<path d="M${mx} ${my - 80}l14-8M${mx + 26} ${my - 88}l16 4M${mx + 54} ${my - 80}l20-4M${mx + 86} ${my - 80}l18 4" stroke="#f2ead0" stroke-width="1.8" stroke-linecap="round"/><path d="M${mx - 3} ${my + 1}q6-7 11-3q5-6 10 0q6-4 9 3zM${mx + 118} ${my + 1}q5-6 10-2q6-6 11 0q6-4 8 2z" fill="#6f8a48"/>` +
			`<path d="M${mx + 6} ${my - 30}c10 -10 20 -6 26 -16M${mx + 120} ${my - 20}c8 -14 20 -8 24 -24" fill="none" stroke="#5f7a3a" stroke-width="3" stroke-linecap="round"/>` +
			[mx + 30, mx + 102]
				.map(
					(x) =>
						`<path d="M${x} ${my - 44}v-16" stroke="#5a3b20" stroke-width="3" stroke-linecap="round"/><path d="M${x - 4} ${my - 62}h8l-1 4h-6z" fill="#3a3326"/><path d="M${x - 3} ${my - 66}h6v4h-6z" fill="#5a3b20"/>`
				)
				.join('');
		// Schatzkiste offen mit Goldmünzen, X auf dem Boden, Spaten und Seil
		const sx = M - 330;
		const sy = 240;
		let muenzen = '';
		for (let i = 0; i < 9; i++) muenzen += `<circle cx="${r1(sx - 14 + z() * 34)}" cy="${r1(sy - 26 + z() * 8)}" r="3.2" fill="${i % 2 ? '#e9b949' : '#f6d36a'}"/>`;
		const schatz =
			`<path d="M${sx - 34} ${sy + 12}l20 -8M${sx - 34} ${sy + 4}l20 8" stroke="#b4521d" stroke-width="4" stroke-linecap="round"/>` +
			schatten(sx + 8, sy + 2, 32, 4, '#6f7f52', 0.5) +
			`<path d="M${sx - 16} ${sy}v-20h44v20z" fill="#8a4a1e"/>${material(`M${sx - 16} ${sy}v-20h44v20zM${sx - 16} ${sy - 20}l4 -16h36l4 16z`, 'holz')}<path d="M${sx - 16} ${sy - 20}h44v4h-44zM${sx - 16} ${sy - 6}h44v3h-44z" fill="#e9b949"/>` +
			`<path d="M${sx - 16} ${sy - 20}l4 -16h36l4 16z" fill="#a85a26"/><path d="M${sx - 12} ${sy - 36}h36v3h-36z" fill="#e9b949"/>` +
			muenzen +
			`<rect x="${sx + 3}" y="${sy - 14}" width="6" height="7" fill="#e9b949"/>` +
			`<path d="M${sx + 40} ${sy}l18 -42" stroke="#7f5f33" stroke-width="3" stroke-linecap="round"/><path d="M${sx + 36} ${sy + 4}l10 -6l-2 10z" fill="#8f969c"/>` +
			`<ellipse cx="${sx - 50}" cy="${sy + 2}" rx="12" ry="5" fill="none" stroke="#c9a46a" stroke-width="2.4"/><ellipse cx="${sx - 50}" cy="${sy}" rx="8" ry="3" fill="none" stroke="#c9a46a" stroke-width="2"/>`;
		// Kind mit Fernrohr auf einem Felsen, Kartenschild
		const fels1 = fels(M + 300, 236, 2, ['#8a8470', '#a39d88', '#cbc5ae']);
		const karte =
			`<path d="M${M - 430} 232v-56" stroke="#6e4a2a" stroke-width="4" stroke-linecap="round"/>` +
			`<path d="M${M - 456} 176h52v34h-52z" fill="#f2ead6"/><path d="M${M - 456} 176h52v34h-52z" fill="none" stroke="#8a6a44" stroke-width="2"/>` +
			`<path d="M${M - 448} 200c6 -10 12 2 18 -6s10 -4 16 -10" fill="none" stroke="#b4521d" stroke-width="1.6" stroke-dasharray="3 2"/><path d="M${M - 416} 182l6 6M${M - 410} 182l-6 6" stroke="#b4521d" stroke-width="2"/>`;
		const inhalt =
			wiesenflaeche(wiese, h, 'url(#w)') +
			rand +
			blumen(z, 20, 900, 200, 268, ['#f2ead6', '#e9b949', '#d98a5a']) +
			mauer +
			karte +
			schatz +
			fels1 +
			sitzstamm(FX - 78, FY + 6) +
			sitzstamm(FX + 30, FY + 6) +
			feuer(0.95, ['#8a8470', '#cbc5ae']) +
			flaeche(vorn, h, 'url(#v)') +
			kante(vorn, '#b3c290', 2, 0.85) +
			grasKante(vorn, z, '#66784a');
		return svg(h, inhalt, defs);
	},

	licht() {
		const mx = M + 50;
		const my = 222;
		const sx = M - 330;
		const sy = 240;
		return lichtSvg(
			[mx + 30, mx + 102].map((x) => schein(x, my - 66, 40) + `<path d="M${x} ${my - 72}c6 4 6 10 0 12c-6 -2 -6 -8 0 -12z" fill="#fff3c4"/>`).join('') + schein(sx + 6, sy - 26, 30)
		);
	},

	boden: () =>
		boden(
			{
				erde: ['#45351f', '#64502e', '#82693e', '#9e8452'],
				narbe: '#66784a',
				narbeKante: '#7f5f33',
				wurzel: '#d6c294',
				stein: [
					['#d6c294', '#ece0bf'],
					['#b8a274', '#d6c294'],
					['#8a7450', '#a38c62']
				]
			},
			291
		),

	wiese: { oben: '#c8d2a2', mitte: '#bbc794', unten: '#aebb88', licht: 'rgba(236, 228, 186, 0.65)' }
};

/* ════════════════════════════ SONNENWIESE: bunte Blumenwiese ════════════════════════════ */
const wiese = {
	huegel() {
		const h = 200;
		const fern = linie(76, [
			[18, 2, 2.0],
			[10, 4, 0.7],
			[3, 9, 1.6]
		]);
		const vorn = linie(114, [
			[16, 2, 0.9],
			[10, 5, 2.4],
			[3, 11, 0.2]
		]);
		const defs = verlauf('a', '#cfe6c4', '#c2dfb6') + verlauf('b', '#a8d68f', '#98cc80');
		const z = zufall(301);
		// Heißluftballon (Streifen pink/gelb) über den Hügeln
		const ballon = (x, y, s, a, b) =>
			`<path d="M${x} ${y - 30 * s}c${18 * s} 0 ${26 * s} ${12 * s} ${26 * s} ${26 * s}c0 ${14 * s} ${-14 * s} ${24 * s} ${-20 * s} ${32 * s}h${-12 * s}c${-6 * s} ${-8 * s} ${-20 * s} ${-18 * s} ${-20 * s} ${-32 * s}c0 ${-14 * s} ${8 * s} ${-26 * s} ${26 * s} ${-26 * s}z" fill="${a}"/>` +
			`<path d="M${x} ${y - 30 * s}c${6 * s} 0 ${9 * s} ${12 * s} ${9 * s} ${26 * s}c0 ${14 * s} ${-3 * s} ${24 * s} ${-3 * s} ${32 * s}h${-12 * s}c0 ${-8 * s} ${-3 * s} ${-18 * s} ${-3 * s} ${-32 * s}c0 ${-14 * s} ${3 * s} ${-26 * s} ${9 * s} ${-26 * s}z" fill="${b}"/>` +
			`<path d="M${x - 6 * s} ${y + 2 * s}l${2 * s} ${8 * s}M${x + 6 * s} ${y + 2 * s}l${-2 * s} ${8 * s}" stroke="#6e5232" stroke-width="1"/>` +
			`<path d="M${x - 5 * s} ${y + 10 * s}h${10 * s}v${7 * s}h${-10 * s}z" fill="#a8814f"/>`;
		// Kleine Höfe mit bunten Dächern
		let hoefe = '';
		for (let i = 0; i < 22; i++) {
			const x = z() * B;
			const y = vorn(x) + 4;
			hoefe += `<path d="M${r1(x)} ${r1(y)}v-6h11v6z" fill="#fff8ec"/><path d="M${r1(x - 1)} ${r1(y - 6)}l6.5 -4l6.5 4z" fill="${['#d63d72', '#ffb020', '#7a4bc0'][i % 3]}"/>`;
		}
		// Bunte Feldstreifen
		let streifen = '';
		for (let i = 0; i < 30; i++) {
			const x = z() * B;
			const y = vorn(x) + 14 + z() * 36;
			streifen += `<path d="M${r1(x)} ${r1(y)}l${r1(50 + z() * 60)} ${r1((z() - 0.5) * 6)}l-6 ${r1(7 + z() * 5)}h${r1(-46)}z" fill="${(SAISON === 'winter' ? ['#e6eef4', '#dbe6ee', '#eef3f7', '#d3dfe8'] : ['#ffe27a', '#f6b6cf', '#c9a8ef', '#bfe6a8'])[i % 4]}" opacity=".85"/>`;
		}
		const inhalt =
			bergkette({ saat: 561, oben: 8, unten: 114, berg: '#b3d3dc', licht: '#dcecec' }) +
			flaeche(fern, h, 'url(#a)') +
			landleben(fern, { saat: 562, dicht: 12, g: 6, wald: '#9fcaa0', waldLicht: '#bbdcb4', felder: ['#f3e6a6', '#f1c9d6'], weiler: 3, tief: 26, dach: '#c98aa6' }) +
			kante(fern, '#eaf5e2', 1.6, 0.8, 'fern') +
			ballon(520, 60, 1.2, '#d63d72', '#ffd23f') +
			ballon(1780, 40, 0.8, '#7a4bc0', '#ffb020') +
			flaeche(vorn, h, 'url(#b)') +
			landleben(vorn, { saat: 563, dicht: 14, g: 9, wald: '#5aa05f', waldLicht: '#8cc67a', weiler: 3, tief: 52, dach: '#7a4bc0' }) +
			streifen +
			hoefe +
			kante(vorn, '#d6efc6', 2, 0.9, 'fern');
		return svg(h, inhalt, defs);
	},

	wald() {
		const h = 260;
		const kamm = linie(104, [
			[14, 2, 1.8],
			[8, 5, 0.3],
			[3, 11, 2.5]
		]);
		const hang = linie(156, [
			[12, 3, 0.6],
			[7, 6, 2.0],
			[3, 13, 1.1]
		]);
		const wiese = linie(208, [
			[10, 2, 2.6],
			[5, 5, 1.2],
			[2, 12, 0.5]
		]);
		const defs = verlauf('k', '#8fca86', '#80c078') + verlauf('h', '#b2dc96', '#bfe2a2') + verlauf('w', '#d2ecb4', '#c6e6a8');
		const z = zufall(311);
		// Runde, bunte Bäume (Laubbäume in sattem Grün, einige blühend)
		let baeume = '';
		for (let x = 10; x < B; x += 24 + z() * 30) {
			const bluehend = z() < 0.25;
			baeume += bluehend
				? laubbaum(x, kamm(x) + 8, 34 + z() * 20, '#d06a9a', '#e88ab4', '#fbd0e2', z)
				: laubbaum(x, kamm(x) + 8, 34 + z() * 20, '#3f9a5a', '#5ab26a', '#9ad88a', z);
		}
		// Sonnenblumenreihe auf dem Hang, nicht im Schnee
		let sonnen = '';
		for (let x = 30; x < B; x += 18 + z() * 26) {
			if (Math.sin((2 * Math.PI * 4 * x) / B + 0.5) < 0.2) continue;
			if (SAISON === 'winter') continue;
			const y = hang(x) + 20 + z() * 8;
			const hh = 22 + z() * 12;
			sonnen += `<path d="M${r1(x)} ${r1(y)}v${r1(-hh)}" stroke="#4f8a3a" stroke-width="2"/><path d="M${r1(x)} ${r1(y - hh * 0.5)}q-6 -2 -8 -6q6 0 8 4z" fill="#5a9a42"/>`;
			for (let k = 0; k < 8; k++) {
				const w = (k / 8) * Math.PI * 2;
				sonnen += `<ellipse cx="${r1(x + Math.cos(w) * 5)}" cy="${r1(y - hh + Math.sin(w) * 5)}" rx="3.4" ry="1.8" transform="rotate(${r1((w * 180) / Math.PI)} ${r1(x + Math.cos(w) * 5)} ${r1(y - hh + Math.sin(w) * 5)})" fill="#ffd23f"/>`;
			}
			sonnen += `<circle cx="${r1(x)}" cy="${r1(y - hh)}" r="3.6" fill="#7a4a1e"/>`;
		}
		const inhalt =
			baeume +
			flaeche(kamm, h, 'url(#k)') +
			kante(kamm, '#c2e6b4', 2, 0.85, 'mittel') +
			flaeche(hang, h, 'url(#h)') +
			kante(hang, '#e0f2cc', 2, 0.9, 'mittel') +
			sonnen +
			flaeche(wiese, h, 'url(#w)') +
			kante(wiese, '#eef8de', 2.2, 0.9);
		return svg(h, inhalt, defs);
	},

	lager() {
		const h = 300;
		const wiese = (x) => 142 + 12 * Math.sin((2 * Math.PI * 2 * x) / B + 1.3) + 6 * Math.sin((2 * Math.PI * 5 * x) / B + 2.8);
		const vorn = (x) => 262 + 9 * Math.sin((2 * Math.PI * 3 * x) / B + 1.5) + 4 * Math.sin((2 * Math.PI * 8 * x) / B + 0.7);
		const defs = verlauf('w', '#cdeaa8', '#b6dd94') + verlauf('v', '#94cc7a', '#80bf6a') + GLUT;
		const z = zufall(321);
		const rand = randBaeume(
			z,
			wiese,
			46,
			430,
			(b) =>
				schatten(b.x + b.h * 0.3, b.y + 2, b.h * 0.42, b.h * 0.07, '#7fb860', 0.4) +
				`<path d="M${r1(b.x)} ${r1(b.y)}v${r1(-b.h * 0.4)}" stroke="#7a5232" stroke-width="${r1(b.h * 0.07)}" stroke-linecap="round"/>` +
				(b.t < 0.3 ? laubbaum(b.x, b.y - b.h * 0.04, b.h, '#c0507e', '#e07aa6', '#fbc9dc', z) : laubbaum(b.x, b.y - b.h * 0.04, b.h, '#2f8a4e', '#48a85e', '#8fd47e', z))
		);
		// Großer Baum mit Schaukel und Lampionkette
		const bx = M + 150;
		const by = 232;
		const baum =
			schatten(bx + 40, by + 4, 120, 9, '#7fb860', 0.45) +
			`<path d="M${bx - 14} ${by}c4 -40 2 -80 6 -120h18c4 40 2 80 6 120z" fill="#8a5a36"/>` +
			material(`M${bx - 14} ${by}c4 -40 2 -80 6 -120h18c4 40 2 80 6 120z`, 'holzsenk') +
			`<path d="M${bx + 5} ${by}c2-40 0-80 2-120h3c4 40 2 80 6 120z" fill="#2a1a0c" opacity=".26"/>` +
			laubbaum(bx, by - 62, 158, '#2f8a4e', '#48a85e', '#8fd47e', z, false) +
			`<path d="M${bx + 6} ${by - 104}h76" stroke="#7a4a2a" stroke-width="8" stroke-linecap="round"/>` +
			`<path d="M${bx + 52} ${by - 104}V${by - 30}M${bx + 72} ${by - 104}V${by - 30}" stroke="#f2e6d0" stroke-width="1.6"/>` +
			`<path d="M${bx + 46} ${by - 30}h32v5h-32z" fill="#d63d72"/>`;
		const lampions = kette(
			[bx - 30, by - 120],
			[M - 120, 150],
			30,
			9,
			(x, y, i) =>
				`<path d="M${r1(x)} ${r1(y)}v4" stroke="#6e5232" stroke-width="1"/><ellipse cx="${r1(x)}" cy="${r1(y + 10)}" rx="6" ry="7" fill="${['#d63d72', '#ffd23f', '#7a4bc0', '#ff8a3d'][i % 4]}"/><path d="M${r1(x - 6)} ${r1(y + 10)}h12" stroke="#fff" stroke-width=".8" opacity=".6"/>`
		);
		const pfosten = `<path d="M${M - 120} 236V146" stroke="#8a5a36" stroke-width="4" stroke-linecap="round"/>`;
		// Viele Blumen: Tulpen und Margeriten
		let tulpen = '';
		for (let i = 0; i < 46; i++) {
			const x = M - 520 + z() * 1040;
			const y = 206 + z() * 54;
			if (Math.abs(x - FX) < 50 && Math.abs(y - FY) < 24) continue;
			const f = ['#d63d72', '#ffd23f', '#ff8a3d', '#7a4bc0', '#ffffff'][i % 5];
			tulpen += `<path d="M${r1(x)} ${r1(y)}v-8" stroke="#4f9a3a" stroke-width="1.4"/><path d="M${r1(x - 3)} ${r1(y - 8)}v-4l1.5 2l1.5 -3l1.5 3l1.5 -2v4a3 3 0 0 1 -6 0z" fill="${f}"/>`;
		}
		const inhalt =
			wiesenflaeche(wiese, h, 'url(#w)') +
			rand +
			blumen(z, 40, 1040, 196, 268, ['#ffffff', '#ffd23f', '#f6b6cf', '#c9a8ef']) +
			pfosten +
			baum +
			lampions.svg +
			tulpen +
			sitzstamm(FX - 78, FY + 6) +
			sitzstamm(FX + 30, FY + 6) +
			feuer(0.85, ['#c9b49a', '#efe2cc']) +
			flaeche(vorn, h, 'url(#v)') +
			kante(vorn, '#bfe8a6', 2, 0.9) +
			grasKante(vorn, z, '#5fa04a');
		return svg(h, inhalt, defs);
	},

	licht() {
		const bx = M + 150;
		const by = 232;
		let s = '';
		const k = kette(
			[bx - 30, by - 120],
			[M - 120, 150],
			30,
			9,
			(x, y) => schein(x, y + 10, 18) + `<ellipse cx="${r1(x)}" cy="${r1(y + 10)}" rx="4" ry="5" fill="#fff3c4" opacity=".85"/>`
		);
		s += k.svg.replace(/<path d="M[^"]*Q[^"]*" fill="none"[^>]*\/>/, '');
		return lichtSvg(s);
	},

	boden: () =>
		boden(
			{
				erde: ['#5a3a24', '#7a5232', '#9a6c44', '#b88a5a'],
				narbe: '#6aae52',
				narbeKante: '#8a5a36',
				wurzel: '#e2c49a',
				stein: [
					['#f2d7a8', '#fbe9c8'],
					['#e0b98a', '#f2d7a8'],
					['#b88a5a', '#d2a476']
				]
			},
			331
		),

	wiese: { oben: '#d2ecb0', mitte: '#c2e49e', unten: '#b4dc90', licht: 'rgba(255, 240, 190, 0.6)' }
};

const WELTEN = { alm, zelt, hofkirchen, klar, bento, kirchenjahr, abenteuer, wiese };
const liste = gewaehlt.length ? gewaehlt : Object.keys(WELTEN);
const farben = {};
for (const id of liste) {
	const w = WELTEN[id];
	if (!w) throw new Error(`Unbekannte Welt: ${id}`);
	const ordner = join(ziel, id);
	mkdirSync(ordner, { recursive: true });
	writeFileSync(join(ordner, 'ebene-huegel.svg'), verschneit(w.huegel()));
	writeFileSync(join(ordner, 'ebene-wald.svg'), w.wald());
	writeFileSync(join(ordner, 'ebene-lager.svg'), w.lager());
	writeFileSync(join(ordner, 'ebene-boden.svg'), w.boden());
	writeFileSync(join(ordner, 'ebene-licht.svg'), w.licht());
	farben[id] = w.wiese;
}
console.log(JSON.stringify(farben));
