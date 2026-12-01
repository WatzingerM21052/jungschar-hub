// Erzeugt die SVG-Ebenen der Startseiten-Landschaft (Rework P6) nach
// docs/design-rework-2.0/art-direction.md, seit P9f2c Teil C im Stil der übrigen
// Landschaften: Alpen im Dunst, Lichtkanten, Bäume mit Licht- und Schattenseite.
// Aufruf: node landschaft.mjs <zielordner>
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ziel = process.argv[2];
mkdirSync(ziel, { recursive: true });
const B = 2400;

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
const wel = (amp, k, phase, x) => amp * Math.sin((2 * Math.PI * k * x) / B + phase);

function linie(basis, wellen) {
	return (x) => basis + wellen.reduce((s, [amp, k, phase]) => s + wel(amp, k, phase, x), 0);
}
function punkte(f, schritt = 16) {
	let d = `M0 ${r1(f(0))}`;
	for (let x = schritt; x <= B; x += schritt) d += `L${x} ${r1(f(x))}`;
	return d;
}
function flaeche(f, h, farbe, extra = '') {
	return `<path d="M0 ${h}L${punkte(f).slice(1)}L${B} ${h}Z" fill="${farbe}"${extra}/>`;
}
/** Lichtkante auf einem Kamm: heller Strich, leicht unter der Kante. */
function kante(f, farbe, breite = 2, deck = 0.7) {
	return `<path d="${punkte((x) => f(x) + breite * 0.5)}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round" opacity="${deck}"/>`;
}

/** Fichte in drei Stufen, links im Licht, rechts im Schatten. */
function fichte(x, y, h, dunkel, hell, sammel) {
	const w = h * 0.42;
	let l = '';
	let r = '';
	for (const [f, b] of [
		[1, 0.55],
		[0.74, 0.78],
		[0.46, 1]
	]) {
		const top = y - h * f;
		const bot = y - h * (f - 0.42);
		const hw = w * b;
		const mitte = x + hw * 0.12;
		l += `M${r1(x)} ${r1(top)}L${r1(x - hw)} ${r1(bot)}Q${r1(x - hw * 0.5)} ${r1(bot + h * 0.03)} ${r1(mitte)} ${r1(bot + h * 0.02)}Z`;
		r += `M${r1(x)} ${r1(top)}L${r1(mitte)} ${r1(bot + h * 0.02)}Q${r1(x + hw * 0.55)} ${r1(bot + h * 0.03)} ${r1(x + hw)} ${r1(bot)}Z`;
	}
	const stamm = `M${r1(x - h * 0.035)} ${r1(y - h * 0.06)}h${r1(h * 0.07)}v${r1(h * 0.08)}h${r1(-h * 0.07)}z`;
	if (sammel) {
		sammel[dunkel] = (sammel[dunkel] ?? '') + r + stamm;
		sammel[hell] = (sammel[hell] ?? '') + l;
		return '';
	}
	return `<path d="${r}${stamm}" fill="${dunkel}"/><path d="${l}" fill="${hell}"/>`;
}
/** Gesammelte Pfade je Farbe ausgeben: kleinere Datei, gleiche Zeichnung. */
const ausgabe = (sammel) =>
	Object.entries(sammel)
		.map(([f, d]) => `<path d="${d}" fill="${f}"/>`)
		.join('');
/** Laubbaum aus Kugeln: Schattenmasse, Mittelton oben links, Lichtflecken. */
function laubbaum(x, y, h, dunkel, mittel, hell, z) {
	const r = h * 0.3;
	const cy = y - h * 0.62;
	const k = (dx, dy, s) =>
		`M${r1(x + dx * r - s * r)} ${r1(cy + dy * r)}a${r1(s * r)} ${r1(s * r)} 0 1 0 ${r1(2 * s * r)} 0a${r1(s * r)} ${r1(s * r)} 0 1 0 ${r1(-2 * s * r)} 0`;
	const j = () => (z() - 0.5) * 0.16;
	const schatten =
		k(0, 0.15, 1) + k(-0.62 + j(), 0.35, 0.68) + k(0.66 + j(), 0.3, 0.7) + k(0.05, -0.62, 0.72);
	const mitte = k(-0.3 + j(), -0.25, 0.68) + k(0.2, -0.6, 0.5) + k(-0.7, 0.15, 0.46);
	const licht = k(-0.42, -0.52, 0.34) + k(-0.06, -0.86, 0.26);
	return (
		`<path d="M${r1(x - h * 0.04)} ${r1(y)}L${r1(x - h * 0.025)} ${r1(cy)}h${r1(h * 0.05)}L${r1(x + h * 0.04)} ${r1(y)}z" fill="#6e5226"/>` +
		`<path d="${schatten}" fill="${dunkel}"/><path d="${mitte}" fill="${mittel}"/><path d="${licht}" fill="${hell}" opacity=".75"/>`
	);
}
/** Haufenwolke: Kuppen mit flacher, leicht schattiger Unterseite. */
function wolke(x, y, s, deck = 1) {
	const k = (dx, dy, r) =>
		`M${r1(x + (dx - r) * s)} ${r1(y + dy * s)}a${r1(r * s)} ${r1(r * s)} 0 1 0 ${r1(2 * r * s)} 0a${r1(r * s)} ${r1(r * s)} 0 1 0 ${r1(-2 * r * s)} 0`;
	const koerper = k(-62, 4, 26) + k(-26, -10, 36) + k(18, -18, 42) + k(60, -2, 30) + k(92, 8, 20);
	const boden = `M${r1(x - 94 * s)} ${r1(y + 12 * s)}h${r1(204 * s)}a${r1(14 * s)} ${r1(14 * s)} 0 0 1 0 ${r1(16 * s)}h${r1(-204 * s)}a${r1(14 * s)} ${r1(14 * s)} 0 0 1 0 ${r1(-16 * s)}z`;
	const schatten = `M${r1(x - 90 * s)} ${r1(y + 18 * s)}h${r1(196 * s)}a${r1(10 * s)} ${r1(10 * s)} 0 0 1 0 ${r1(10 * s)}h${r1(-196 * s)}a${r1(10 * s)} ${r1(10 * s)} 0 0 1 0 ${r1(-10 * s)}z`;
	const licht = k(-30, -16, 22) + k(12, -28, 26);
	return `<g opacity="${deck}"><path d="${koerper}${boden}" fill="url(#wolke)"/><path d="${schatten}" fill="#d6e7e8" opacity=".55"/></g>`;
}
const svg = (h, inhalt, defs = '') =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${h}" width="${B}" height="${h}">${defs ? `<defs>${defs}</defs>` : ''}${inhalt}</svg>\n`;

/* ── Wolken und Vögel ── */
{
	const h = 220;
	const defs =
		'<linearGradient id="wolke" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6f1f1"/></linearGradient>';
	const vogel = (x, y, s) =>
		`<path d="M${x - 9 * s} ${y}q${4.5 * s} ${-6 * s} ${9 * s} 0q${4.5 * s} ${-6 * s} ${9 * s} 0" fill="none" stroke="#4f928c" stroke-width="${r1(1.8 * s)}" stroke-linecap="round" stroke-linejoin="round"/>`;
	const inhalt =
		wolke(330, 120, 1.05, 0.85) +
		wolke(760, 64, 0.8, 0.75) +
		wolke(1085, 150, 0.62, 0.8) +
		wolke(1318, 70, 0.72, 0.95) +
		wolke(1700, 128, 1.0, 0.85) +
		wolke(2110, 60, 0.85, 0.75) +
		vogel(1290, 132, 1) +
		vogel(1316, 146, 0.75) +
		vogel(1262, 150, 0.6) +
		vogel(620, 150, 0.9) +
		vogel(1900, 96, 0.8);
	writeFileSync(join(ziel, 'ebene-wolken.svg'), svg(h, inhalt, defs));
}

/* ── Alpen im Dunst, ferne Hügel mit Dorf und Feldern (kachelbar) ── */
{
	const h = 200;
	// Spitze Gipfel: |sin| hat Spitzen nach oben (y wächst nach unten).
	const alpen = (x) =>
		18 +
		36 * Math.abs(Math.sin((Math.PI * 5 * x) / B + 0.3)) +
		14 * Math.abs(Math.sin((Math.PI * 13 * x) / B + 1.1)) +
		5 * Math.abs(Math.sin((Math.PI * 31 * x) / B + 0.4));
	const hinten = linie(66, [
		[20, 2, 0.4],
		[10, 5, 1.9],
		[4, 11, 0.3]
	]);
	const vorn = linie(104, [
		[18, 3, 2.2],
		[10, 7, 0.6],
		[3.5, 13, 1.1]
	]);
	const defs =
		'<linearGradient id="alp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9d0d8"/><stop offset=".6" stop-color="#d2e3e7"/><stop offset="1" stop-color="#e3eff0"/></linearGradient>' +
		'<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9e2e2"/><stop offset="1" stop-color="#b9d9da"/></linearGradient>' +
		'<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7cfd0"/><stop offset="1" stop-color="#93c2c1"/></linearGradient>' +
		`<clipPath id="alpform"><path d="M0 ${h}L${punkte(alpen, 6).slice(1)}L${B} ${h}Z"/></clipPath>` +
		`<clipPath id="vornform"><path d="M0 ${h}L${punkte(vorn).slice(1)}L${B} ${h}Z"/></clipPath>`;

	// Schnee: helles Band oberhalb der Schneegrenze, auf die Gipfel geschnitten.
	const schnee =
		`<g clip-path="url(#alpform)"><path d="${punkte((x) => 38 + wel(3, 9, 0.7, x) + wel(2, 23, 1.4, x), 8)}L${B} 0L0 0Z" fill="#e6eff2"/></g>` +
		`<path d="${punkte(alpen, 6)}" fill="none" stroke="#a7c0c9" stroke-width="1.3" opacity=".9"/>`;

	// Waldsaum als feine Zacken auf dem hinteren Kamm, Lücken für Wiesenhänge.
	const z = zufall(7);
	let zacken = '';
	for (let x = 10; x < B; x += 8 + z() * 14) {
		if (Math.sin((2 * Math.PI * 4 * x) / B + 1) < -0.15) continue;
		const hh = 6 + z() * 8;
		const y = vorn(x) + 2;
		zacken += `M${r1(x - hh * 0.36)} ${r1(y)}L${r1(x)} ${r1(y - hh)}L${r1(x + hh * 0.36)} ${r1(y)}Z`;
	}

	// Felder als Flickenteppich auf dem vorderen Hügel (blass, nur Struktur).
	let felder = '';
	for (let i = 0; i < 26; i++) {
		const x = (i / 26) * B + z() * 50;
		const y = vorn(x) + 14 + z() * 30;
		const w = 50 + z() * 70;
		const hh = 7 + z() * 6;
		const neig = (z() - 0.5) * 6;
		felder += `<path d="M${r1(x)} ${r1(y)}l${r1(w)} ${r1(neig)}l${r1(-6)} ${r1(hh)}l${r1(-w + 2)} ${r1(-neig + 1)}z" fill="${i % 3 ? '#b6d8d6' : '#9ec9c6'}" opacity=".75"/>`;
	}

	// Kleines Dorf mit Kirche auf dem Kamm in der Mitte (am Handy sichtbar).
	const dorf = (cx) => {
		const y = vorn(cx) + 3;
		const haus = (x, b, hh) =>
			`<path d="M${r1(x)} ${r1(y)}v${-hh}l${b / 2} ${-hh * 0.7}l${b / 2} ${hh * 0.7}v${hh}z" fill="#e4efee"/>` +
			`<path d="M${r1(x - 1.5)} ${r1(y - hh)}l${b / 2 + 1.5} ${-hh * 0.7 - 1}l${b / 2 + 1.5} ${hh * 0.7 + 1}h-3l${-b / 2} ${-hh * 0.7 + 1}l${-b / 2} ${hh * 0.7 - 1}z" fill="#7fb0b0"/>`;
		const kirche =
			`<path d="M${cx - 2} ${y}v-14h22v14z" fill="#eef5f4"/><path d="M${cx - 3.5} ${y - 14}l12.5 -8l12.5 8z" fill="#7fb0b0"/>` +
			`<path d="M${cx - 10} ${y}v-26h8v26z" fill="#f3f8f7"/><path d="M${cx - 11} ${y - 26}l5 -16l5 16z" fill="#6aa6a5"/>` +
			`<rect x="${cx - 7}" y="${y - 21}" width="2" height="3" fill="#7fb0b0"/>`;
		return (
			haus(cx - 46, 13, 7) +
			haus(cx - 28, 11, 6) +
			kirche +
			haus(cx + 26, 13, 7) +
			haus(cx + 44, 10, 5)
		);
	};

	const inhalt =
		flaeche(alpen, h, 'url(#alp)') +
		schnee +
		flaeche(hinten, h, 'url(#a)') +
		kante(hinten, '#e2f0ef', 2, 0.8) +
		`<path d="${zacken}" fill="#8dbdbc"/>` +
		flaeche(vorn, h, 'url(#b)') +
		kante(vorn, '#c6e2e1', 2, 0.9) +
		dorf(1210);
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
		'<linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93c39c"/><stop offset="1" stop-color="#a6cc9c"/></linearGradient>' +
		'<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3dcae"/><stop offset=".7" stop-color="#b9d6a8"/></linearGradient>';
	const z = zufall(21);
	const reihe = {};
	for (let x = 6; x < B; x += 13 + z() * 22) {
		const dicht = Math.sin((2 * Math.PI * 3 * x) / B + 0.8);
		if (dicht < -0.35) continue;
		fichte(x, kamm(x) + 4, 22 + z() * 20, '#4f928c', '#6aa69c', reihe);
	}
	const hinten = ausgabe(reihe);
	// Zufallsfolge wie im freigegebenen Entwurf weiterzählen (dort folgten hier Hecken).
	for (let x = 90; x < B; x += 320 + z() * 260) {
		const l = 34 + z() * 40;
		z();
		for (let t = 0; t <= l; t += 7) z();
	}
	let vorn = '';
	const baeume = [];
	for (let x = 20; x < B - 20; x += 26 + z() * 46) {
		const dicht =
			Math.sin((2 * Math.PI * 2 * x) / B + 2.4) + 0.4 * Math.sin((2 * Math.PI * 7 * x) / B);
		if (dicht < 0.05) continue;
		baeume.push({
			x,
			y: hang(x) + 6 + z() * 10,
			h: 44 + z() * 34,
			laub: z() < 0.28,
			t: z()
		});
	}
	baeume.sort((a, b) => a.y - b.y);
	for (const b of baeume)
		vorn += b.laub
			? laubbaum(b.x, b.y, b.h * 0.8, '#2f6f6a', '#3f8478', '#79b3a6', z)
			: b.t < 0.5
				? fichte(b.x, b.y, b.h, '#2a6662', '#3f8478')
				: fichte(b.x, b.y, b.h, '#1f5a58', '#33756f');
	const inhalt =
		hinten +
		flaeche(kamm, h, 'url(#k)') +
		kante(kamm, '#a3cbc3', 2, 0.85) +
		flaeche(hang, h, 'url(#h)') +
		kante(hang, '#b7d8b4', 2, 0.9) +
		vorn +
		flaeche(wiese, h, 'url(#w)') +
		kante(wiese, '#dcebc9', 2.2, 0.9);
	writeFileSync(join(ziel, 'ebene-wald.svg'), svg(h, inhalt, defs));
}

/* ── Lagerplatz (nicht gekachelt) ── */
{
	const h = 300;
	const M = B / 2;
	const wiese = (x) =>
		138 +
		14 * Math.sin((2 * Math.PI * 2 * x) / B + 0.6) +
		6 * Math.sin((2 * Math.PI * 5 * x) / B + 2);
	const vorn = (x) =>
		262 + 9 * Math.sin((2 * Math.PI * 3 * x) / B + 1.2) + 4 * Math.sin((2 * Math.PI * 8 * x) / B);
	const defs =
		'<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aed09d"/><stop offset="1" stop-color="#92bf84"/></linearGradient>' +
		'<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fae72"/><stop offset="1" stop-color="#6c9f63"/></linearGradient>' +
		'<linearGradient id="weg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9dcbd"/><stop offset="1" stop-color="#dcc79c"/></linearGradient>' +
		'<radialGradient id="glut" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fdc638" stop-opacity=".5"/><stop offset="1" stop-color="#fdc638" stop-opacity="0"/></radialGradient>';
	const z = zufall(44);

	const baeume = [];
	for (let x = 30; x < B - 30; x += 34 + z() * 58) {
		const abstand = Math.abs(x - M);
		if (abstand < 330) continue;
		if (z() < 0.25) continue;
		baeume.push({
			x,
			y: wiese(x) + 16 + z() * 40,
			h: 70 + z() * 62,
			laub: z() < 0.4,
			t: z()
		});
	}
	baeume.sort((a, b) => a.y - b.y);
	let wald = '';
	for (const b of baeume) {
		wald += `<ellipse cx="${r1(b.x + b.h * 0.3)}" cy="${r1(b.y + 2)}" rx="${r1(b.h * 0.42)}" ry="${r1(b.h * 0.07)}" fill="#6c9f63" opacity=".45"/>`;
		wald += b.laub
			? laubbaum(b.x, b.y, b.h * 0.85, '#1f5a58', '#2f6f6a', '#5c9d94', z)
			: b.t < 0.55
				? fichte(b.x, b.y, b.h, '#164f4e', '#2a6662')
				: fichte(b.x, b.y, b.h, '#0b4a50', '#1f5a58');
	}

	// Sandweg mit heller Randkante links.
	const W = M - 96;
	const wegD =
		`M${W - 70} ${h}C${W - 60} 262 ${W - 150} 232 ${W - 118} 204C${W - 96} 184 ${W - 160} 170 ${W - 186} 152` +
		`L${W - 178} 151C${W - 150} 166 ${W - 62} 180 ${W - 76} 206C${W - 92} 232 ${W + 36} 258 ${W + 62} ${h}Z`;
	const weg =
		`<path d="${wegD}" fill="url(#weg)"/>` +
		`<path d="M${W - 70} ${h}C${W - 60} 262 ${W - 150} 232 ${W - 118} 204C${W - 96} 184 ${W - 160} 170 ${W - 186} 152" fill="none" stroke="#f3ead3" stroke-width="2.5" opacity=".8"/>`;

	// Zelt: Giebel im Licht, Dachseite im Schatten, offene Tür mit Klappe, Spannschnüre.
	const zx = M + 72;
	const zy = 226;
	const zelt =
		`<ellipse cx="${zx + 52}" cy="${zy + 3}" rx="96" ry="9" fill="#5f9458" opacity=".5"/>` +
		`<path d="M${zx} ${zy - 76}L${zx + 70} ${zy - 66}L${zx + 112} ${zy - 5}L${zx + 50} ${zy}Z" fill="#d6c398"/>` +
		`<path d="M${zx} ${zy - 76}L${zx + 70} ${zy - 66}L${zx + 74} ${zy - 60}L${zx + 4} ${zy - 70}Z" fill="#e6d7b4"/>` +
		`<path d="M${zx + 22} ${zy - 72}L${zx + 72} ${zy - 3}M${zx + 46} ${zy - 69}L${zx + 94} ${zy - 4}" stroke="#c7b182" stroke-width="1.4"/>` +
		`<path d="M${zx - 50} ${zy}L${zx} ${zy - 76}L${zx + 50} ${zy}Z" fill="#f3ead6"/>` +
		`<path d="M${zx - 50} ${zy}L${zx} ${zy - 76}L${zx - 6} ${zy - 66}L${zx - 42} ${zy}Z" fill="#fbf6ea"/>` +
		`<path d="M${zx - 17} ${zy}L${zx} ${zy - 48}L${zx + 17} ${zy}Z" fill="#0b4a50"/>` +
		`<path d="M${zx - 8} ${zy}L${zx} ${zy - 24}L${zx + 8} ${zy}Z" fill="#164f4e"/>` +
		`<path d="M${zx} ${zy - 48}L${zx + 17} ${zy}L${zx + 29} ${zy}L${zx + 5} ${zy - 50}Z" fill="#e3d2ae"/>` +
		`<path d="M${zx} ${zy - 76}L${zx - 66} ${zy + 4}M${zx + 70} ${zy - 66}L${zx + 136} ${zy + 2}M${zx - 50} ${zy}l-17 5M${zx + 112} ${zy - 5}l15 7" stroke="#b9a072" stroke-width="1.2" stroke-linecap="round" opacity=".85"/>` +
		`<path d="M${zx - 67} ${zy + 5}v-5M${zx + 136} ${zy + 2}v-5" stroke="#7f5f33" stroke-width="2" stroke-linecap="round"/>` +
		`<path d="M${zx} ${zy - 76}V${zy - 104}" stroke="#7f5f33" stroke-width="2.6" stroke-linecap="round"/>` +
		`<path d="M${zx} ${zy - 104}l28 7.5l-28 7.5z" fill="#fdc638"/><path d="M${zx} ${zy - 96.5}l28 -0l-28 7.5z" fill="#e8ae2c"/>`;

	// Kleines Zweitzelt rechts hinten.
	const kx = M + 262;
	const ky = 196;
	const zelt2 =
		`<ellipse cx="${kx + 26}" cy="${ky + 2}" rx="52" ry="5" fill="#5f9458" opacity=".45"/>` +
		`<path d="M${kx} ${ky - 40}L${kx + 38} ${ky - 35}L${kx + 60} ${ky - 3}L${kx + 26} ${ky}Z" fill="#c9b07c"/>` +
		`<path d="M${kx - 26} ${ky}L${kx} ${ky - 40}L${kx + 26} ${ky}Z" fill="#e9d9b4"/>` +
		`<path d="M${kx - 8} ${ky}L${kx} ${ky - 22}L${kx + 8} ${ky}Z" fill="#164f4e"/>`;

	// Wegweiser mit Lichtkante auf den Brettern.
	const wx = M - 180;
	const wy = 218;
	const wegweiser =
		`<ellipse cx="${wx + 14}" cy="${wy + 1}" rx="24" ry="4" fill="#5f9458" opacity=".5"/>` +
		`<rect x="${wx - 3.5}" y="${wy - 78}" width="7" height="79" rx="2" fill="#7f5f33"/>` +
		`<rect x="${wx - 3.5}" y="${wy - 78}" width="2.5" height="79" rx="1" fill="#9a7744"/>` +
		`<path d="M${wx - 6} ${wy - 74}h40l10 8.5l-10 8.5h-40z" fill="#cdb07a"/><path d="M${wx - 6} ${wy - 74}h40l3 2.5h-43z" fill="#e3cc98"/>` +
		`<path d="M${wx + 6} ${wy - 50}h-36l-10 8l10 8h36z" fill="#b8975c"/><path d="M${wx + 6} ${wy - 50}h-36l-3 2.4h39z" fill="#cdb07a"/>`;

	// Wimpelkette vom Wegweiser zum Zeltmast, hängt leicht durch.
	const A = [wx, wy - 76];
	const E = [zx, zy - 98];
	const C = [(A[0] + E[0]) / 2, Math.max(A[1], E[1]) + 34];
	const q = (t) => [
		(1 - t) ** 2 * A[0] + 2 * (1 - t) * t * C[0] + t * t * E[0],
		(1 - t) ** 2 * A[1] + 2 * (1 - t) * t * C[1] + t * t * E[1]
	];
	const farben = ['#fdc638', '#4f928c', '#d9952f', '#f3ead6'];
	let wimpel = `<path d="M${A[0]} ${A[1]}Q${r1(C[0])} ${r1(C[1])} ${E[0]} ${E[1]}" fill="none" stroke="#7f5f33" stroke-width="1.3"/>`;
	for (let i = 1; i <= 11; i++) {
		const t = i / 12;
		const [x0, y0] = q(t - 0.028);
		const [x1, y1] = q(t + 0.028);
		const [xm, ym] = q(t);
		wimpel += `<path d="M${r1(x0)} ${r1(y0)}L${r1(x1)} ${r1(y1)}L${r1(xm)} ${r1(ym + 13)}Z" fill="${farben[i % 4]}"/>`;
	}

	// Lagerfeuer im Steinring, Steine mit Lichtseite.
	const fx = M - 22;
	const fy = 246;
	let steine = '';
	for (let i = 0; i < 9; i++) {
		const w = (i / 9) * Math.PI * 2;
		const sx = fx + Math.cos(w) * 24;
		const sy = fy + Math.sin(w) * 8;
		const rx = 6 + (i % 3);
		const ry = 4 + (i % 2);
		steine += `<ellipse cx="${r1(sx)}" cy="${r1(sy)}" rx="${rx}" ry="${ry}" fill="#b8975c"/><ellipse cx="${r1(sx - 1.2)}" cy="${r1(sy - 1.2)}" rx="${r1(rx * 0.7)}" ry="${r1(ry * 0.6)}" fill="#e3d2ae"/>`;
	}
	const feuer =
		`<circle cx="${fx}" cy="${fy - 14}" r="70" fill="url(#glut)"/>` +
		steine +
		`<path d="M${fx - 19} ${fy - 2}l34 -9M${fx + 19} ${fy - 2}l-34 -9M${fx - 4} ${fy + 2}l8 -14" stroke="#6e5226" stroke-width="5.5" stroke-linecap="round"/>` +
		`<path d="M${fx} ${fy - 44}c13 12 15 22 9 31c-4 6 -14 6 -18 0c-6 -9 -2 -17 4 -22c1 5 3 7 5 7c2 -5 2 -10 0 -16z" fill="#fdc638"/>` +
		`<path d="M${fx + 1} ${fy - 26}c6 6 6 11 3 14c-2 3 -7 3 -9 0c-2 -4 0 -8 6 -14z" fill="#d9952f"/>` +
		`<path d="M${fx + 2} ${fy - 50}c-8 -12 7 -18 1 -32c-3 -8 4 -13 3 -20" fill="none" stroke="#f3f7f6" stroke-width="3" stroke-linecap="round" opacity=".6"/>`;

	// Sitzstamm neben dem Feuer: Rinde, Schnittfläche mit Jahresringen.
	const sx = fx - 78;
	const sy = fy + 6;
	const stamm =
		`<ellipse cx="${sx + 18}" cy="${sy + 7}" rx="34" ry="4" fill="#5f9458" opacity=".45"/>` +
		`<rect x="${sx - 14}" y="${sy - 10}" width="50" height="16" rx="7" fill="#7f5f33"/>` +
		`<rect x="${sx - 14}" y="${sy - 10}" width="50" height="5" rx="2.5" fill="#9a7744"/>` +
		`<ellipse cx="${sx + 36}" cy="${sy - 2}" rx="5" ry="8" fill="#e3cc98"/><ellipse cx="${sx + 36}" cy="${sy - 2}" rx="2.4" ry="4" fill="none" stroke="#b8975c" stroke-width="1"/>`;

	// Blumen auf der Wiese, nur in Platznähe, sparsam.
	let blumen = '';
	for (let i = 0; i < 34; i++) {
		const x = M - 420 + z() * 840;
		const y = 196 + z() * 70;
		if (Math.abs(x - fx) < 44 && Math.abs(y - fy) < 20) continue;
		const f = z() < 0.5 ? '#fbf6ea' : z() < 0.6 ? '#fdc638' : '#e7a0a0';
		blumen += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(1.6 + z() * 1.3)}" fill="${f}"/>`;
	}

	let gras = '';
	for (let x = 14; x < B; x += 22 + z() * 46) {
		const y = vorn(x) + 3;
		const g = 7 + z() * 8;
		gras += `M${r1(x - g * 0.5)} ${r1(y)}q${r1(g * 0.1)} ${r1(-g * 0.8)} ${r1(-g * 0.3)} ${r1(-g)}M${r1(x)} ${r1(y)}v${r1(-g * 1.25)}M${r1(x + g * 0.5)} ${r1(y)}q${r1(-g * 0.1)} ${r1(-g * 0.8)} ${r1(g * 0.35)} ${r1(-g)}`;
	}
	const inhalt =
		flaeche(wiese, h, 'url(#w)') +
		wald +
		weg +
		blumen +
		zelt2 +
		wegweiser +
		zelt +
		wimpel +
		stamm +
		feuer +
		flaeche(vorn, h, 'url(#v)') +
		kante(vorn, '#9cc68c', 2, 0.9) +
		`<path d="${gras}" fill="none" stroke="#5f9458" stroke-width="2" stroke-linecap="round"/>`;
	writeFileSync(join(ziel, 'ebene-lager.svg'), svg(h, inhalt, defs));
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
		const f =
			tief < 0.4
				? ['#cdb07a', '#e3cc98']
				: tief < 0.75
					? ['#b8975c', '#cdb07a']
					: ['#8a6a3b', '#a17d49'];
		steine += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(rx * 0.62)}" fill="${f[0]}"/><ellipse cx="${r1(x - rx * 0.2)}" cy="${r1(y - rx * 0.2)}" rx="${r1(rx * 0.6)}" ry="${r1(rx * 0.32)}" fill="${f[1]}"/>`;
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
		`<path d="${punkte((x) => narbe(x) + 0.6)}" fill="none" stroke="#7f5f33" stroke-width="1.4" opacity=".6"/>` +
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
