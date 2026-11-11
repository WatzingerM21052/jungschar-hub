// Erzeugt die SVG-Ebenen der Startseiten-Landschaft (Rework P6) nach
// docs/design-rework-2.0/art-direction.md. Aufruf: node landschaft.mjs <zielordner>
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ziel = process.argv[2];
mkdirSync(ziel, { recursive: true });
const B = 2400; // Breite jeder Ebene, nahtlos kachelbar wo nötig

function zufall(seed) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
const r1 = (n) => Math.round(n * 10) / 10;

/** Kachelbare Höhenlinie: Summe von Sinuswellen mit ganzzahligen Perioden über B. */
function linie(basis, wellen) {
	return (x) =>
		basis + wellen.reduce((s, [amp, k, phase]) => s + amp * Math.sin((2 * Math.PI * k * x) / B + phase), 0);
}
/** Gefüllte Fläche unter einer Höhenlinie bis zur Unterkante h. */
function flaeche(f, h, farbe, extra = '') {
	let d = `M0 ${h}L0 ${r1(f(0))}`;
	for (let x = 16; x <= B; x += 16) d += `L${x} ${r1(f(x))}`;
	d += `L${B} ${h}Z`;
	return `<path d="${d}" fill="${farbe}"${extra}/>`;
}

function fichte(x, y, h, farbe) {
	const w = h * 0.42;
	const s = (f, b) =>
		`M${r1(x)} ${r1(y - h * f)}L${r1(x + w * b)} ${r1(y - h * (f - 0.42))}L${r1(x - w * b)} ${r1(y - h * (f - 0.42))}Z`;
	return `<path d="${s(1, 0.55)}${s(0.74, 0.78)}${s(0.46, 1)}M${r1(x - h * 0.035)} ${r1(y - h * 0.06)}h${r1(h * 0.07)}v${r1(h * 0.08)}h${r1(-h * 0.07)}z" fill="${farbe}"/>`;
}
function laubbaum(x, y, h, farbe, licht) {
	const rx = h * 0.34;
	const ry = h * 0.4;
	return (
		`<rect x="${r1(x - h * 0.035)}" y="${r1(y - h * 0.4)}" width="${r1(h * 0.07)}" height="${r1(h * 0.42)}" fill="#6e5226"/>` +
		`<ellipse cx="${r1(x)}" cy="${r1(y - h * 0.62)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${farbe}"/>` +
		`<ellipse cx="${r1(x - rx * 0.28)}" cy="${r1(y - h * 0.72)}" rx="${r1(rx * 0.6)}" ry="${r1(ry * 0.55)}" fill="${licht}" opacity=".55"/>`
	);
}
function wolke(x, y, s, deck = 1) {
	const e = (dx, dy, rx, ry) =>
		`<ellipse cx="${r1(x + dx * s)}" cy="${r1(y + dy * s)}" rx="${r1(rx * s)}" ry="${r1(ry * s)}"/>`;
	return `<g fill="url(#wolke)" opacity="${deck}">${e(-58, 6, 46, 20)}${e(-14, -8, 44, 30)}${e(34, -2, 40, 24)}${e(74, 8, 34, 16)}<rect x="${r1(x - 100 * s)}" y="${r1(y + 6 * s)}" width="${r1(204 * s)}" height="${r1(20 * s)}" rx="${r1(10 * s)}"/></g>`;
}
const svg = (h, inhalt, defs = '') =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${h}" width="${B}" height="${h}">${defs ? `<defs>${defs}</defs>` : ''}${inhalt}</svg>\n`;

/* ── Wolken und Vögel (nicht gekachelt, Mitte bleibt am Handy sichtbar) ── */
{
	const h = 220;
	const defs =
		'<linearGradient id="wolke" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fcfefd"/><stop offset="1" stop-color="#e2efef"/></linearGradient>';
	const vogel = (x, y, s) =>
		`<path d="M${x - 9 * s} ${y}q${4.5 * s} ${-6 * s} ${9 * s} 0q${4.5 * s} ${-6 * s} ${9 * s} 0" fill="none" stroke="#4f928c" stroke-width="${r1(1.8 * s)}" stroke-linecap="round" stroke-linejoin="round"/>`;
	const inhalt =
		wolke(330, 120, 1.05, 0.8) +
		wolke(760, 64, 0.8, 0.7) +
		wolke(1085, 150, 0.62, 0.75) +
		wolke(1318, 70, 0.72, 0.95) +
		wolke(1700, 128, 1.0, 0.8) +
		wolke(2110, 60, 0.85, 0.7) +
		vogel(1290, 132, 1) +
		vogel(1316, 146, 0.75) +
		vogel(1262, 150, 0.6) +
		vogel(620, 150, 0.9) +
		vogel(1900, 96, 0.8);
	writeFileSync(join(ziel, 'ebene-wolken.svg'), svg(h, inhalt, defs));
}

/* ── Ferne Hügel (kachelbar) ── */
{
	const h = 200;
	const hinten = linie(52, [
		[22, 2, 0.4],
		[12, 5, 1.9],
		[5, 11, 0.3]
	]);
	const vorn = linie(96, [
		[20, 3, 2.2],
		[11, 7, 0.6],
		[4, 13, 1.1]
	]);
	const defs =
		'<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6e6"/><stop offset="1" stop-color="#bddbdc"/></linearGradient>' +
		'<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9cfd1"/><stop offset="1" stop-color="#93c2c1"/></linearGradient>';
	// Ferne Baumreihe als feine Zacken auf dem vorderen Kamm.
	const z = zufall(7);
	let zacken = '';
	for (let x = 10; x < B; x += 9 + z() * 16) {
		if (Math.sin((2 * Math.PI * 4 * x) / B + 1) < -0.15) continue; // Lücken: Wiesenhänge
		const hh = 7 + z() * 9;
		const y = vorn(x) + 2;
		zacken += `M${r1(x - hh * 0.36)} ${r1(y)}L${r1(x)} ${r1(y - hh)}L${r1(x + hh * 0.36)} ${r1(y)}Z`;
	}
	const inhalt =
		flaeche(hinten, h, 'url(#a)') + `<path d="${zacken}" fill="#8dbdbc"/>` + flaeche(vorn, h, 'url(#b)');
	writeFileSync(join(ziel, 'ebene-huegel.svg'), svg(h, inhalt, defs));
}

/* ── Waldrand und Übergang in die Wiese (kachelbar) ── */
{
	const h = 260;
	const kamm = linie(96, [
		[18, 2, 3.3],
		[10, 5, 0.2],
		[4, 9, 2.0]
	]);
	const hang = linie(150, [
		[16, 3, 0.9],
		[8, 6, 2.6],
		[3, 14, 0.5]
	]);
	const wiese = linie(206, [
		[12, 2, 1.7],
		[6, 5, 0.1],
		[2.5, 12, 2.4]
	]);
	const defs =
		'<linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb5ad"/><stop offset="1" stop-color="#6aa69c"/></linearGradient>' +
		'<linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc09a"/><stop offset="1" stop-color="#a6cc9c"/></linearGradient>' +
		'<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3dcae"/><stop offset=".7" stop-color="#b9d6a8"/></linearGradient>';
	const z = zufall(21);
	// Hintere Baumreihe auf dem Kamm (heller, kleiner), vordere am Hang (dunkler, größer).
	let hinten = '';
	for (let x = 6; x < B; x += 13 + z() * 22) {
		const dicht = Math.sin((2 * Math.PI * 3 * x) / B + 0.8);
		if (dicht < -0.35) continue;
		hinten += fichte(x, kamm(x) + 4, 22 + z() * 20, z() < 0.5 ? '#4f928c' : '#5c9d94');
	}
	let vorn = '';
	const baeume = [];
	for (let x = 20; x < B - 20; x += 26 + z() * 46) {
		const dicht = Math.sin((2 * Math.PI * 2 * x) / B + 2.4) + 0.4 * Math.sin((2 * Math.PI * 7 * x) / B);
		if (dicht < 0.05) continue;
		baeume.push({ x, y: hang(x) + 6 + z() * 10, h: 44 + z() * 34, laub: z() < 0.28, t: z() });
	}
	baeume.sort((a, b) => a.y - b.y);
	for (const b of baeume)
		vorn += b.laub
			? laubbaum(b.x, b.y, b.h * 0.8, '#3f8478', '#6aa69c')
			: fichte(b.x, b.y, b.h, b.t < 0.5 ? '#2f6f6a' : '#1f5a58');
	const inhalt =
		hinten + flaeche(kamm, h, 'url(#k)') + flaeche(hang, h, 'url(#h)') + vorn + flaeche(wiese, h, 'url(#w)');
	writeFileSync(join(ziel, 'ebene-wald.svg'), svg(h, inhalt, defs));
}

/* ── Lagerplatz: Zelt mit Wimpel, Wegweiser, Lagerfeuer (nicht gekachelt) ── */
{
	const h = 300;
	const M = B / 2;
	const wiese = (x) => 138 + 14 * Math.sin((2 * Math.PI * 2 * x) / B + 0.6) + 6 * Math.sin((2 * Math.PI * 5 * x) / B + 2);
	const vorn = (x) => 262 + 9 * Math.sin((2 * Math.PI * 3 * x) / B + 1.2) + 4 * Math.sin((2 * Math.PI * 8 * x) / B);
	const defs =
		'<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aed09d"/><stop offset="1" stop-color="#92bf84"/></linearGradient>' +
		'<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fae72"/><stop offset="1" stop-color="#6c9f63"/></linearGradient>' +
		'<linearGradient id="weg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9dcbd"/><stop offset="1" stop-color="#dcc79c"/></linearGradient>' +
		'<radialGradient id="glut" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fdc638" stop-opacity=".5"/><stop offset="1" stop-color="#fdc638" stop-opacity="0"/></radialGradient>';
	const z = zufall(44);

	// Bäume an den Rändern (am PC sichtbar), die Mitte bleibt frei für den Lagerplatz.
	const baeume = [];
	for (let x = 30; x < B - 30; x += 34 + z() * 58) {
		const abstand = Math.abs(x - M);
		if (abstand < 330) continue;
		if (z() < 0.25) continue;
		baeume.push({ x, y: wiese(x) + 16 + z() * 40, h: 70 + z() * 62, laub: z() < 0.34, t: z() });
	}
	baeume.sort((a, b) => a.y - b.y);
	let wald = '';
	for (const b of baeume) {
		wald += `<ellipse cx="${r1(b.x + b.h * 0.3)}" cy="${r1(b.y + 2)}" rx="${r1(b.h * 0.42)}" ry="${r1(b.h * 0.07)}" fill="#6c9f63" opacity=".45"/>`;
		wald += b.laub
			? laubbaum(b.x, b.y, b.h * 0.85, '#2f6f6a', '#4f928c')
			: fichte(b.x, b.y, b.h, b.t < 0.55 ? '#1f5a58' : '#0b4a50');
	}

	// Sandweg: kommt vorn aus der Mitte und verliert sich nach links hinten.
	const W = M - 96;
	const weg =
		`<path d="M${W - 70} ${h}C${W - 60} 262 ${W - 150} 232 ${W - 118} 204C${W - 96} 184 ${W - 160} 170 ${W - 186} 152` +
		`L${W - 178} 151C${W - 150} 166 ${W - 62} 180 ${W - 76} 206C${W - 92} 232 ${W + 36} 258 ${W + 62} ${h}Z" fill="url(#weg)"/>`;

	// Zelt (Firstzelt, Licht von links oben: Giebel hell, Dachseite im Schatten).
	const zx = M + 72;
	const zy = 226;
	const zelt =
		`<ellipse cx="${zx + 52}" cy="${zy + 3}" rx="96" ry="9" fill="#5f9458" opacity=".5"/>` +
		`<path d="M${zx} ${zy - 76}L${zx + 70} ${zy - 66}L${zx + 112} ${zy - 5}L${zx + 50} ${zy}Z" fill="#dccba2"/>` +
		`<path d="M${zx - 50} ${zy}L${zx} ${zy - 76}L${zx + 50} ${zy}Z" fill="#f1e7d2"/>` +
		`<path d="M${zx - 17} ${zy}L${zx} ${zy - 48}L${zx + 17} ${zy}Z" fill="#0b4a50"/>` +
		`<path d="M${zx} ${zy - 48}L${zx + 17} ${zy}L${zx + 27} ${zy}L${zx + 5} ${zy - 50}Z" fill="#e3d2ae"/>` +
		`<path d="M${zx - 50} ${zy}l-17 5M${zx + 112} ${zy - 5}l15 7" stroke="#cdb07a" stroke-width="1.6" stroke-linecap="round"/>` +
		`<path d="M${zx} ${zy - 76}V${zy - 104}" stroke="#7f5f33" stroke-width="2.6" stroke-linecap="round"/>` +
		`<path d="M${zx} ${zy - 104}l28 7.5l-28 7.5z" fill="#fdc638"/>`;

	// Wegweiser: zwei Bretter ohne Schrift.
	const wx = M - 180;
	const wy = 218;
	const wegweiser =
		`<ellipse cx="${wx + 14}" cy="${wy + 1}" rx="24" ry="4" fill="#5f9458" opacity=".5"/>` +
		`<rect x="${wx - 3.5}" y="${wy - 78}" width="7" height="79" rx="2" fill="#7f5f33"/>` +
		`<path d="M${wx - 6} ${wy - 74}h40l10 8.5l-10 8.5h-40z" fill="#cdb07a"/>` +
		`<path d="M${wx + 6} ${wy - 50}h-36l-10 8l10 8h36z" fill="#b8975c"/>`;

	// Lagerfeuer im Steinring.
	const fx = M - 22;
	const fy = 246;
	let steine = '';
	for (let i = 0; i < 9; i++) {
		const w = (i / 9) * Math.PI * 2;
		steine += `<ellipse cx="${r1(fx + Math.cos(w) * 24)}" cy="${r1(fy + Math.sin(w) * 8)}" rx="${r1(6 + (i % 3))}" ry="${r1(4 + (i % 2))}" fill="${i % 2 ? '#e3d2ae' : '#cdb07a'}"/>`;
	}
	const feuer =
		`<circle cx="${fx}" cy="${fy - 14}" r="62" fill="url(#glut)"/>` +
		steine +
		`<path d="M${fx - 19} ${fy - 2}l34 -9M${fx + 19} ${fy - 2}l-34 -9M${fx - 4} ${fy + 2}l8 -14" stroke="#6e5226" stroke-width="5.5" stroke-linecap="round"/>` +
		`<path d="M${fx} ${fy - 44}c13 12 15 22 9 31c-4 6 -14 6 -18 0c-6 -9 -2 -17 4 -22c1 5 3 7 5 7c2 -5 2 -10 0 -16z" fill="#fdc638"/>` +
		`<path d="M${fx + 1} ${fy - 26}c6 6 6 11 3 14c-2 3 -7 3 -9 0c-2 -4 0 -8 6 -14z" fill="#d9952f"/>` +
		`<path d="M${fx + 2} ${fy - 50}c-8 -12 7 -18 1 -32c-3 -8 4 -13 3 -20" fill="none" stroke="#f3f7f6" stroke-width="3" stroke-linecap="round" opacity=".6"/>`;

	// Grasbüschel auf der vorderen Welle.
	let gras = '';
	for (let x = 14; x < B; x += 22 + z() * 46) {
		const y = vorn(x) + 3;
		const g = 7 + z() * 8;
		gras += `M${r1(x - g * 0.5)} ${r1(y)}q${r1(g * 0.1)} ${r1(-g * 0.8)} ${r1(-g * 0.3)} ${r1(-g)}M${r1(x)} ${r1(y)}v${r1(-g * 1.25)}M${r1(x + g * 0.5)} ${r1(y)}q${r1(-g * 0.1)} ${r1(-g * 0.8)} ${r1(g * 0.35)} ${r1(-g)}`;
	}
	const inhalt =
		flaecheFrei(wiese, h, 'url(#w)') +
		wald +
		weg +
		wegweiser +
		zelt +
		feuer +
		flaecheFrei(vorn, h, 'url(#v)') +
		`<path d="${gras}" fill="none" stroke="#5f9458" stroke-width="2" stroke-linecap="round"/>`;
	writeFileSync(join(ziel, 'ebene-lager.svg'), svg(h, inhalt, defs));
}
function flaecheFrei(f, h, farbe) {
	let d = `M0 ${h}L0 ${r1(f(0))}`;
	for (let x = 16; x <= B; x += 16) d += `L${x} ${r1(f(x))}`;
	d += `L${B} ${h}Z`;
	return `<path d="${d}" fill="${farbe}"/>`;
}

/* ── Boden: Grasnarbe und Erdschichten im Schnitt (kachelbar) ── */
{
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
	const z = zufall(90);
	let steine = '';
	for (let x = 20; x < B - 20; x += 46 + z() * 110) {
		const tief = z();
		const y = 34 + tief * 74;
		const rx = 5 + z() * 11;
		steine += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(rx * 0.62)}" fill="${tief < 0.4 ? '#cdb07a' : tief < 0.75 ? '#b8975c' : '#8a6a3b'}" opacity=".85"/>`;
	}
	let wurzeln = '';
	for (let x = 60; x < B - 60; x += 150 + z() * 260) {
		const l = 22 + z() * 30;
		const k = (z() - 0.5) * 30;
		wurzeln += `M${r1(x)} 16q${r1(k)} ${r1(l * 0.5)} ${r1(k * 0.4)} ${r1(l)}M${r1(x + k * 0.3)} ${r1(16 + l * 0.45)}q${r1(-k * 0.6)} ${r1(l * 0.2)} ${r1(-k)} ${r1(l * 0.42)}`;
	}
	const inhalt =
		`<rect width="${B}" height="${h}" fill="#4d3a1c"/>` +
		flaeche(s3, h, '#4d3a1c') +
		`<path d="${pfadBand(s2, s3)}" fill="#6e5226"/>` +
		`<path d="${pfadBand(s1, s2)}" fill="#8a6a3b"/>` +
		`<path d="${pfadBand(narbe, s1)}" fill="#a17d49"/>` +
		`<path d="${pfadBand(() => 0, narbe)}" fill="#5f9458"/>` +
		steine +
		`<path d="${wurzeln}" fill="none" stroke="#cdb07a" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
	writeFileSync(join(ziel, 'ebene-boden.svg'), svg(h, inhalt));
}
function pfadBand(oben, unten) {
	let d = `M0 ${r1(oben(0))}`;
	for (let x = 16; x <= B; x += 16) d += `L${x} ${r1(oben(x))}`;
	for (let x = B; x >= 0; x -= 16) d += `L${x} ${r1(unten(x) + 0.6)}`;
	return d + 'Z';
}
console.log('fertig');
