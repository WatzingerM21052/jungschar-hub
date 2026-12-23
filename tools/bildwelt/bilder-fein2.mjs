// Feinzeichnung Teil 2: Rezepte, Briefe, Fundstücke, Kirchweg, freies Abzeichen.
import { lies, schreib, strich, fl, mitDefs, vor, nach, ende } from './bilder-fein.mjs';
import { zufall, r1, fichte, laubbaum, svg as kitSvg } from './landschaft-kit.mjs';
const punkt = (ps, f, r, o = 1) => `<path d="${ps.map(([x, y]) => `M${r1(x)} ${r1(y)}h0`).join('')}" stroke="${f}" stroke-width="${r}" stroke-linecap="round" opacity="${o}"/>`;
const streu = (z, n, cx, cy, rx, ry) => Array.from({ length: n }, () => { const w = z() * 6.283, b = Math.sqrt(z()); return [cx + Math.cos(w) * rx * b, cy + Math.sin(w) * ry * b]; });
const TISCH = '<ellipse cx="150" cy="148" rx="150" ry="48"';
const SCHLUSS = '</g><rect width="320" height="200" fill="url(#';
/** Ferne mit Wald, Wiese und Sonnenlicht; Tisch mit feiner Maserung. Für Rezepte und Briefe gleich. */
function grund(t, saat) {
	const z = zufall(saat * 31);
	let wald = '';
	for (let x = -4; x < 324; x += 4.5 + z() * 4) { const h = 4 + z() * 5; wald += `M${r1(x)} 113l${r1(h * 0.34)} ${r1(-h)} ${r1(h * 0.34)} ${r1(h)}z`; }
	let feld = '';
	for (const [x, b, f] of [[-6, 70, '#b9d6a8'], [92, 58, '#d9e4b0'], [176, 74, '#9cc48c'], [262, 70, '#d9e4b0']]) feld += `<path d="M${x} 118q${b / 2} -${r1(6 + z() * 4)} ${b} 0z" fill="${f}" opacity=".6"/>`;
	const m = t.match(/<\/g><\/g><path d="M0 116H320V200H0Z"/);
	if (!m) throw new Error('Grund');
	t = t.replace(m[0], `</g>${fl(wald, '#5fa199', 0.65)}${feld}</g><g opacity=".5" filter="url(#fern)"><path d="M118 0L40 116H96zM168 0L150 116H192z" fill="#fffdf2" opacity=".35"/></g><path d="M0 116H320V200H0Z"`);
	let dunkel = '', hell = '';
	for (let i = 0; i < 95; i++) {
		const y = 118 + Math.pow(z(), 0.8) * 81, x = z() * 310 - 8, l = 10 + z() * 38, a = (z() - 0.5) * 1.6;
		const d = `M${r1(x)} ${r1(y)}q${r1(l / 2)} ${r1(a)} ${r1(l)} ${r1(a * 0.3)}`;
		if (i % 5 < 3) dunkel += d; else hell += d;
	}
	const naegel = [[18, 123.5], [302, 123.5], [18, 140.5], [302, 140.5], [18, 162], [302, 162]];
	return vor(t, TISCH, strich(dunkel, '#5a3f1a', 0.35, 0.34) + strich(hell, '#fbeccb', 0.35, 0.4) + punkt(naegel, '#3f2c12', 1.7, 0.6) + punkt(naegel.map(([x, y]) => [x - 0.3, y - 0.3]), '#d8c08e', 0.6, 0.8));
}
const oben = (t, neu) => vor(t, SCHLUSS, neu);
const R = {
	salat(t, z) {
		const blatt = (x, y, w, s, f, a) => `<g transform="translate(${x} ${y}) rotate(${w}) scale(${s})"><path d="M0 8q-5-1-6-5-4-2-3-6-3-4 1-7 0-5 5-6 3-4 6 0 5 1 5 6 4 3 1 7 1 4-3 6-1 4-6 5z" fill="${f}"/><path d="M0 7Q1-3 1-13M.500 1l-5-4M.700-3l5-4M1-7l-4-3" fill="none" stroke="${a}" stroke-width=".7" stroke-linecap="round" opacity=".85"/></g>`;
		let b = '';
		for (const [x, y, w, s, f] of [[106, 121, -50, 0.8, '#7fae72'], [118, 119, -14, 1, '#5f9458'], [131, 121, 18, 0.95, '#9cc48c'], [146, 119, -22, 1.05, '#7fae72'], [162, 121, 10, 1, '#b9d6a8'], [177, 119, -10, 1.05, '#5f9458'], [192, 121, 24, 0.95, '#9cc48c'], [206, 121, 40, 0.9, '#7fae72'], [216, 122, 62, 0.7, '#5f9458']]) b += blatt(x, y, w, s, f, '#e6efc4');
		const tomate = (x, y, q) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#a5241f"/><circle cx="${r1(x - q * 0.1)}" cy="${r1(y - q * 0.12)}" r="${r1(q * 0.86)}" fill="#cf4236"/><path d="M${r1(x - q * 0.5)} ${r1(y - q * 0.35)}q${r1(q * 0.25)} ${r1(-q * 0.4)} ${r1(q * 0.6)} ${r1(-q * 0.35)}" stroke="#ffe3da" stroke-width="1.1" stroke-linecap="round" fill="none"/>`;
		const gurke = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3.4" fill="#4f8549"/><ellipse cx="${x}" cy="${y - 0.3}" rx="5.2" ry="2.8" fill="#dcebb4"/><ellipse cx="${x}" cy="${y - 0.3}" rx="2.6" ry="1.4" fill="#c3dc93"/>${punkt([[x - 1.500, y - 0.7], [x + 1.500, y - 0.7], [x, y + 0.600], [x - 1.800, y + 0.300], [x + 1.900, y + 0.300]], '#8fb060', 0.6)}`;
		b += tomate(125, 120, 4.6) + tomate(183, 121, 4.4) + tomate(155, 122, 3.8) + gurke(140, 123.500) + gurke(170, 123.500) + gurke(199, 123) + `<g fill="none" stroke="#b86a8e" stroke-width="1.100" stroke-linecap="round"><path d="M112 122q5-5 9 0M187 117q5-4 9 1M147 115q5-5 9 0"/></g>`;
		return oben(mitDefs(t, '<clipPath id="schuessel"><path d="M60 40H260V121.700H223A63 6.200 0 0 1 97 121.700H60Z"/></clipPath>'),
			`<ellipse cx="160" cy="121.700" rx="63.500" ry="6.500" fill="#1f5a58"/><g clip-path="url(#schuessel)">${b}</g>` +
			strich('M96.500 122.500A63.500 6.500 0 0 0 223.500 122.500', '#a9cfd1', 1.300, 0.9) + strich('M104 134q56 11 112 0M107.500 138.500q52.500 10 105 0', '#cfe6e6', 0.8, 0.4) + 
			punkt(streu(z, 26, 164, 145, 40, 9), '#cfe6e6', 0.8, 0.3));
	},
	nudeln(t, z) {
		let s = '<ellipse cx="160" cy="148" rx="51" ry="14.500" fill="#a87f3e"/>';
		const ton = ['#f6e6bd', '#ecd49a', '#fbf0d2', '#e2c380'];
		for (let i = 0; i < 74; i++) {
			const rx = 50 * (1 - (i / 74) * 0.72), ry = rx * 0.29, cy = 148 - (1 - rx / 50) * 10 + (z() - 0.5) * 2, cx = 160 + (z() - 0.5) * 7;
			const a = z() * 6.283, b = a + 1.1 + z() * 1.9;
			const P = (w) => `${r1(cx + Math.cos(w) * rx)} ${r1(cy + Math.sin(w) * ry)}`;
			const d = `M${P(a)}A${r1(rx)} ${r1(ry)} 0 0 1 ${P(b)}`;
			s += `<path d="${d}" fill="none" stroke="#9b7332" stroke-width="2.400" stroke-linecap="round" opacity=".55"/><path d="${d}" fill="none" stroke="${ton[i % 4]}" stroke-width="1.700" stroke-linecap="round"/>`;
		}
		t = vor(t, '<path d="M136 138q4-10 24-10', s + '<path d="M133 141q4-9 27-9t29 9q0 9-14 11t-31-1q-11-3-11-10z" fill="#7a3a16" opacity=".35"/>');
		return oben(t, '<path d="M139 141q-2 6 2 9M180 143q3 5 0 8M160 147q0 4 2 6" stroke="#b8312f" stroke-width="2.800" stroke-linecap="round" fill="none"/>' + punkt(streu(z, 14, 160, 138, 20, 6), '#8c1f1c', 2.2, 0.55) + punkt(streu(z, 16, 158, 137, 20, 6), '#e8694a', 1.2, 0.7) + punkt(streu(z, 20, 160, 137, 19, 6), '#fff8e6', 0.9, 0.95) + strich('M85 158A82 24 0 0 0 225 160', '#d9c79c', 0.7, 0.8));
	},
	fruehstueck: (t, z) => oben(
		vor(t, '<path d="M156 160q-2-26 10-28', strich('M84 148q14 5 34 5M90 138q-3 6-3 12M108 146q12 4 26 3M126 138q10 4 22 3M144 148q8-2 12-7M110 134l3 5M128 133l4 6', '#5f4119', 0.6, 0.45) + strich('M96.500 126q5 8 5.500 14M114.500 120.500q5 8 5.500 15M132.500 120.500q5 8 4.500 15M148.500 126.500q4 6 3.800 11', '#f7dfa8', 0.8, 0.9) + punkt(streu(z, 40, 125, 132, 34, 13), '#fff3d6', 0.6, 0.6)),
		strich('M157 159q-1.500-24 9-26.500q11 2 11 26', '#5b3f16', 0.6, 0.7) + punkt(streu(z, 22, 167, 149, 6, 8), '#c9ab74', 0.9, 0.7) +
		punkt(streu(z, 34, 217, 141, 14, 17), '#e3f1f1', 0.7, 0.5) + strich('M194.500 117.200a19.500 4.600 0 0 0 39 0', '#d3ecee', 0.8, 0.8) +
		'<g transform="translate(-8.500 -2)"><rect x="266" y="146.500" width="15" height="11.500" rx="1.500" fill="#fbf3e0"/><path d="M273.500 149c2-1.600 4.500 0 3.600 2.500-.6 2-2.200 3.600-3.600 4.600-1.400-1-3-2.600-3.600-4.600-.9-2.500 1.600-4.100 3.600-2.500z" fill="#c8403a"/><path d="M271.500 148.700l2-1.300 2 1.300-2 .8z" fill="#5f9458"/></g>' + strich('M252 133.500v5M256 133.500v5M260 133.500v5M264 133.500v5M268 133.500v5M272 133.500v5M275.500 133.500v5', '#164a49', 0.6, 0.5) +
		punkt([[190, 161], [194, 163], [187, 164.500], [182, 159.500]], '#a17d49', 1.2) + punkt([[190, 160.700], [194, 162.700]], '#f1e7d2', 0.5)),
	jause: (t, z) => oben(t,
		`<g transform="rotate(4 126 146)">${punkt(streu(z, 26, 125.500, 145.800, 12, 4), '#c3a26a', 0.7, 0.8)}${strich('M112 143.500q13-4 27 0', '#f7dfa8', 0.6, 0.8)}</g><g transform="rotate(-6 104 152)">${punkt(streu(z, 26, 103.500, 151.800, 12, 4), '#c3a26a', 0.7, 0.8)}</g>` +
		'<path d="M160 154l40-8 0 5.500-40 8.500z" fill="#c98a2a"/><path d="M160 154l40-8" stroke="#fff0c4" stroke-width=".8"/>' + `<g fill="#c98d34" opacity=".75"><path d="M173.600 140a2.400 1.800 0 0 1 4.800 0q-2.400-1.200-4.800 0zM184.400 146a1.600 1.200 0 0 1 3.200 0q-1.600-.8-3.200 0zM168.200 150a1.800 1.400 0 0 1 3.600 0q-1.800-.8-3.600 0z"/></g>` +
		[[214, 151.600], [222, 145.600]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="1.400" fill="#c3dc93"/>` + punkt([[x - 2, y - 0.5], [x, y - 1], [x + 2, y - 0.5], [x - 1, y + 0.8], [x + 1.200, y + 0.8]], '#8fb060', 0.6) + strich(`M${x - 5} ${y - 1}q2-1.500 5-1.600`, '#f7fbe2', 0.5, 0.9)).join('') +
		strich('M78 140l-5 16M236 141l4 14M94 141h40M150 141h8M205 159h22', '#7a5626', 0.5, 0.45) +
		'<g transform="translate(7 0)"><path d="M247 137h20" stroke="#1f5a58" stroke-width="1" opacity=".55"/><path d="M247.500 158l5-7 3.500 4 4-6 6.500 9z" fill="#2f6f6a" opacity=".7"/><path d="M258.800 151.300l1.200-1.800 1.600 2.200-1.300-.4z" fill="#fff"/><circle cx="264" cy="146.500" r="1.500" fill="#fdc638"/></g>'),
	topf: (t, z) => oben(t,
		punkt(streu(z, 60, 165, 135, 46, 24), '#cfe6e6', 0.7, 0.32) + punkt([[97, 106.500], [223, 106.500]], '#a9cfd1', 1.6, 0.9) +
		'<g><ellipse cx="146" cy="96.500" rx="3.400" ry="1.500" fill="#e08a2a"/><ellipse cx="146" cy="96.200" rx="1.500" ry=".6" fill="#f6c06a"/><ellipse cx="128" cy="98" rx="3" ry="1.300" fill="#e08a2a"/><path d="M170 95.500q2-1.500 4 0q-2 1.300-4 0z" fill="#5f9458"/><path d="M135 100q2-1.500 4 0q-2 1.300-4 0zM158 95q2-1.500 4 0q-2 1.300-4 0z" fill="#7fae72"/></g>' + punkt(streu(z, 22, 156, 98, 36, 3.6), '#ffd98a', 0.8, 0.8) + punkt(streu(z, 14, 158, 98, 36, 3.6), '#7a3a16', 0.6, 0.6) +
		strich('M190 91l33-38', '#6b4a1e', 0.5, 0.6) + strich('M107 146.500q0 14 16 15h74', '#a9cfd1', 0.8, 0.45) + strich('M110 122h100', '#a9cfd1', 0.6, 0.35) +
		strich('M59 151q18 5 36 0', '#c9a96b', 0.9, 0.9) + strich('M61 154q16 4.500 32 0', '#4f928c', 0.8, 0.7) + punkt(streu(z, 18, 77, 146, 15, 1.6), '#d9d2bf', 0.7, 0.9)),
	suess(t, z) {
		const teile = [...t.matchAll(/<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="4" ry="1.4" fill="#f1e7d2" opacity=".7"\/>/g)];
		if (teile.length < 6) throw new Error('suess');
		for (const m of teile) {
			const [x, y] = [+m[1], +m[2]];
			t = t.replace(m[0], `<path d="M${r1(x - 3)} ${r1(y + 2.6)}q5 2.600 11-.6-3 3.600-8 3.200-2.600-.4-3-2.600z" fill="#b0651c" opacity=".55"/><path d="M${r1(x + 4)} ${r1(y + 0.6)}q3 .2 4 1.600" stroke="#c9822c" stroke-width="1" fill="none" stroke-linecap="round" opacity=".8"/>${punkt([[x - 1, y + 2], [x + 2.500, y + 1.700], [x + 0.800, y + 3.400], [x + 5, y + 2.900]], '#a55d18', 0.6, 0.6)}` + m[0]);
		}
		return oben(t, punkt(streu(z, 90, 156, 144, 48, 13), '#fff', 0.55, 0.9) + punkt(streu(z, 26, 156, 156, 62, 12), '#fff', 0.5, 0.8) + strich('M83 160A80 23 0 0 0 220 161', '#d9c79c', 0.7, 0.8) + '<g fill="#4d2f14"><ellipse cx="146" cy="142" rx="2" ry="1.300"/><ellipse cx="171" cy="146" rx="2" ry="1.300"/><ellipse cx="150" cy="148.500" rx="1.800" ry="1.200"/></g>' + punkt([[145.500, 141.500], [170.500, 145.500], [149.600, 148.100]], '#a07a50', 0.6));
	},
	pfanne: (t, z) => oben(t,
		[[122, 146, 1], [154, 141, 1.05], [178, 152, 0.95], [140, 158, 1], [110, 158, 0.85]].map(([x, y, s]) => strich(`M${x - 11 * s} ${y + 2.5}q10 5 21 0M${x + 3} ${y - 3.5}q5 .3 7 2.200`, '#6b3f12', 0.7, 0.6) + punkt(streu(z, 12, x, y, 11 * s, 4), '#7a4615', 0.8, 0.6) + punkt(streu(z, 9, x - 1, y - 1, 10 * s, 3.500), '#f4cd86', 0.7, 0.85) + punkt([[x - 14 * s, y + 5], [x + 13 * s, y + 5.500], [x + 16 * s, y + 1]], '#f0b859', 1, 0.7)).join('') +
		strich('M89 154a60 15.500 0 0 0 118 0', '#4f928c', 0.8, 0.6) + strich('M92 146a57 13 0 0 1 60-9', '#7fb5ad', 0.5, 0.4) + strich('M262 144.500l31-4.800M263 148.500l31-4.800', '#4d3414', 0.5, 0.5) + punkt([[230, 171.500], [241, 172.500], [236, 170.500], [233, 173.300], [245, 171]], '#5f9458', 1) + strich('M222 171.500q8-3 18-2', '#fff', 0.8, 0.8)),
	grill: (t, z) => oben(t,
		[[118, 104, 42], [140, 112, 44], [166, 104, 40]].map(([x, y, b]) => strich(`M${x + 5} ${y + 8.700}h${b - 10}`, '#4d2f10', 0.9, 0.5) + punkt(streu(z, 14, x + b / 2, y + 5, b / 2 - 4, 3), '#f0b45c', 0.7, 0.7) + strich(`M${x - 1} ${y + 5}h2M${x + b - 1} ${y + 5}h2`, '#6b4312', 1.6, 0.9)).join('') +
		`<g transform="rotate(-10 200 104)">${punkt(Array.from({ length: 33 }, (_, i) => [188.500 + (i % 11) * 2.300, 101.800 + Math.floor(i / 11) * 2.200]), '#e39f1c', 1.300, 0.8)}${punkt(Array.from({ length: 22 }, (_, i) => [188.200 + (i % 11) * 2.300, 101.500 + Math.floor(i / 11) * 2.200]), '#fff0b0', 0.6, 0.9)}</g>` +
		strich('M101 119q58 17 118 0', '#5fa09d', 0.9, 0.6) + strich('M99.500 116a62 11 0 0 0 121 0', '#7fb5ad', 1, 0.75) + '<path d="M150 136h20v3h-20z" fill="#07353a"/><circle cx="160" cy="137.500" r="2.600" fill="#a9cfd1"/><circle cx="160" cy="137.500" r="1.100" fill="#0b4a50"/>' +
		strich('M119 157h81', '#0b4a50', 2.2) + strich('M120 156.300h79', '#4f928c', 0.6, 0.8) + punkt([[131, 101], [146, 92], [176, 96], [190, 90], [155, 84]], '#f7a23a', 1.1, 0.85) + punkt([[118, 113], [133, 117], [190, 117], [204, 112], [198, 116]], '#ff8a3a', 1.7, 0.85) + punkt(streu(z, 16, 250, 170, 11, 3.200), '#fff0cf', 0.7, 0.8) + strich('M225 176a28 7 0 0 0 50 0', '#d9c79c', 0.7, 0.8))
};
let saat = 41;
for (const n of ['topf', 'pfanne', 'nudeln', 'grill', 'fruehstueck', 'suess', 'salat', 'jause']) {
	let t = grund(lies(`rezepte/${n}.svg`), ++saat);
	t = R[n](t, zufall(saat * 5));
	// Gabelzinken: zwischen den Zinken sieht man den Tisch.
	schreib(`rezepte/${n}.svg`, t);
}

/* ── Briefe ── */
const papier = (t, z) =>
	t.replace(/<rect x="(-[\d.]+)" y="(-[\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="(1\.5|2)" fill="url\(#[^)]+\)"\/>/g, (m, x, y, b, h, rx) => {
		[x, y, b, h] = [+x, +y, +b, +h];
		const f = Array.from({ length: 16 }, () => { const [a, c] = [x + 3 + z() * (b - 8), y + 3 + z() * (h - 6)]; return `M${r1(a)} ${r1(c)}l${r1(1 + z() * 2)} ${r1((z() - 0.5) * 2)}`; }).join('');
		return m + strich(f, '#a9956a', 0.35, 0.5) + `<path d="M${x} ${r1(y + h - 1)}h${b}v1h-${b}z" fill="#a08a5c" opacity=".45"/><path d="M${r1(x + 1)} ${r1(y + 0.6)}h${r1(b - 2)}" stroke="#fff" stroke-width=".9"/>` + (rx === '1.5' ? `<path d="M${x} ${r1(y + h * 0.66)}h${b}" stroke="#b9a87c" stroke-width=".5" opacity=".55"/><path d="M${x} ${r1(y + h * 0.66 + 0.8)}h${b}" stroke="#fff" stroke-width=".5" opacity=".9"/>` : '');
	});
const siegel = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0-4.500q3-1 4 1 2 2 0 4 0 3-3 3-2 2-4 0-3 0-3-3-2-3 1-4 2-2 5-1z" fill="#9c2624"/><circle r="2.800" cy="-.3" fill="#c2413a"/><path d="M0-2.200l.7 1.400 1.500.2-1.100 1 .3 1.500-1.400-.8-1.400.8.300-1.500-1.100-1 1.500-.2z" fill="#f0b0a4"/></g>`;
const BR = {
	aktion: (t, z) => oben(t, ''),
	lager(t, z) {
		let a = '', b = '';
		for (let i = 0; i < 34; i++) { const x = 3 + i * 1.42, l = 6.500 - i * 0.09; const d = `M${r1(x)} 0l${r1(l * 0.8)} ${r1(-l * (0.75 + z() * 0.3))}M${r1(x)} 0l${r1(l * 0.8)} ${r1(l * (0.75 + z() * 0.3))}`; if (i % 2) a += d; else b += d; }
		t = nach(t, '<path d="M0 0H52" stroke="#6e5226" stroke-width="1.6" stroke-linecap="round"/>', strich(a, '#1f5a58', 0.9) + strich(b, '#5fa199', 0.7));
		let zapfen = '<ellipse cx="243" cy="173.500" rx="15.500" ry="7.500" fill="#5a3f1c"/>';
		for (let r = 0; r < 4; r++) for (let i = 0; i < 7 - (r % 2); i++) { const x = 231 + i * 3.900 + (r % 2) * 1.900, y = 169 + r * 3; if (((x - 243) / 15) ** 2 + ((y - 173.500) / 7.300) ** 2 > 0.95) continue; zapfen += `<path d="M${r1(x - 2.400)} ${r1(y - 1)}q2.400-2.200 4.800 0-.4 3-2.400 3.600-2-.6-2.400-3.600z" fill="#8a6436"/><path d="M${r1(x - 2.100)} ${r1(y - 1)}q2.100-1.700 4.200 0" stroke="#d2b07a" stroke-width=".6" fill="none"/>`; }
		return oben(t, zapfen + '<path d="M257 172.500l6-.8" stroke="#5a3f1c" stroke-width="1.800" stroke-linecap="round"/>');
	},
	foto: (t, z) => oben(t, punkt(streu(z, 70, 200, 148, 10, 7).concat(streu(z, 40, 248, 148, 6, 7)), '#3a2c12', 0.6, 0.5) + strich('M189 140h15M189 156h18M239 140h16M238 156h17', '#cdb07a', 0.4, 0.8) + '<circle cx="222" cy="149" r="14.600" fill="none" stroke="#0b4a50" stroke-width="1.200" stroke-dasharray=".7 1.300" opacity=".7"/><circle cx="222" cy="149" r="9" fill="none" stroke="#5fa09d" stroke-width=".7" opacity=".7"/><circle cx="222" cy="149" r="5.500" fill="#06282c" opacity=".55"/><path d="M226 154q3-1.500 4-4.500" stroke="#8fc3e0" stroke-width="1.200" fill="none" stroke-linecap="round" opacity=".7"/><rect x="215" y="123.300" width="14" height="4" rx="1" fill="#0b3a40"/><path d="M216 124.300h6" stroke="#a9cfd1" stroke-width=".8" stroke-linecap="round"/><path d="M190 130.500h64" stroke="#7fb5ad" stroke-width=".7" opacity=".6"/><path d="M241 121.900h8M241.500 123.500v2.500M243.500 123.500v2.500M245.500 123.500v2.500M247.500 123.500v2.500" stroke="#7fb5ad" stroke-width=".6"/><path d="M188 133q-7 2-9 12t-13 14" stroke="#6e5226" stroke-width="2.200" fill="none" stroke-linecap="round"/><path d="M188 132.600q-7 2-9 12t-13 14" stroke="#b8925a" stroke-width=".6" fill="none" stroke-linecap="round"/>'),
	zahlung: (t, z) => oben(t, '<path d="M193 130q1-7 7-7 0 6-2 9z" fill="#d98d81"/><path d="M194.500 130q1-4 4-4.500 0 3-1.500 5z" fill="#b56a5f"/><ellipse cx="204" cy="150.500" rx="3.600" ry="2.200" fill="#e0705f" opacity=".45"/><circle cx="202.600" cy="140.400" r=".6" fill="#fff"/><path d="M208 155.500q3 1.500 5.500-.5" stroke="#8a4a41" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M160 156q10 11 27 11t26-9" stroke="#b56a5f" stroke-width="1.200" fill="none" opacity=".4"/><path d="M163.300 172h5.400M175.300 172h5.400M193.300 172h5.400M203.300 172h5.400" stroke="#7d3f37" stroke-width="1.300"/>' + strich([170.800, 174, 177.200, 180.400].map((y) => Array.from({ length: 10 }, (_, i) => { const x = 236.500 + i * 2.110; return `M${r1(x)} ${r1(y + 3.600 * Math.sqrt(Math.max(0, 1 - ((x - 246) / 11) ** 2)) - 0.300)}v1.900`; }).join('')).join(''), '#a86a14', 0.4, 0.75) + '<path d="M246 167.500l1 1.300 1.800.1-1.300.9.5 1.300-2-.7-2 .7.500-1.300-1.300-.9 1.800-.1z" fill="#c98a1c"/><path d="M238 167.500q3-1.700 7-1.900" stroke="#fff3c0" stroke-width=".7" fill="none" stroke-linecap="round"/>' + `<g transform="translate(108 170) scale(1 .5) rotate(-6)">${siegel(0, 2)}</g>`),
	jahr: (t, z) => oben(t, `<rect x="198" y="128" width="32" height="24" rx="1.500" fill="#f6ecd2"/>` + punkt(Array.from({ length: 28 }, (_, i) => [201.500 + (i % 7) * 4.200, 132 + Math.floor(i / 7) * 5.300]), '#7fb5ad', 2.4) + punkt([[214.100, 142.600]], '#d9952f', 3.6) + strich('M196 116.500h20', '#f7d79a', 1.4, 0.9) + strich('M196 124.500h36', '#7a5a10', 0.6, 0.35) + strich('M204 110v4M224 110v4', '#cfe6e6', 0.7) + strich('M190 161.500h47M189 164h50', '#5a3f1a', 0.4, 0.5)),
	erinnerung: (t) => oben(t, '<path d="M196.500 126q1-4 5-4.500M222.500 126q1-4 5-4.500" stroke="#f0a097" stroke-width="1.100" fill="none" stroke-linecap="round" opacity=".9"/><path d="M196 131.500q5 3.500 10-1M222 130q5 4.500 10 1.500" stroke="#6d1614" stroke-width=".7" fill="none" opacity=".7"/><circle cx="214" cy="148" r="17.800" fill="none" stroke="#7d1b19" stroke-width="1" opacity=".55"/><circle cx="214" cy="148" r="16.200" fill="none" stroke="#a9cfd1" stroke-width=".8"/><path d="M200.500 143.500a14.500 14.500 0 0 1 10-9.500l-3 11z" fill="#fff" opacity=".55"/><path d="M196.500 142a18.500 18.500 0 0 1 9-10.500" stroke="#f3aaa0" stroke-width="1.300" fill="none" stroke-linecap="round" opacity=".85"/><circle cx="213.600" cy="147.600" r=".6" fill="#f6c0b8"/>' + `<g transform="translate(122 164) scale(1 .5) rotate(-10)">${siegel(0, 2)}</g>`)
};
saat = 80;
for (const n of ['aktion', 'dank', 'elternabend', 'erinnerung', 'foto', 'jahr', 'lager', 'leer', 'protokoll', 'zahlung']) {
	const z = zufall(++saat * 5);
	let t = papier(grund(lies(`briefe/${n}.svg`), saat), z);
	// Feinere Mini-Landschaft auf Fotos und Marke: Zelt mit Schattenseite, Bäumchen.
	t = t.replace(/(<path d="M-([\d.]+) ([\d.]+)l[\d.]+ -([\d.]+) [\d.]+ [\d.]+z" fill="#b8312f"\/>)/g, (m, a, b, y, h) => `${m}<path d="M0 ${r1(+y - +h)}L${b} ${y}H${r1(b * 0.15)}z" fill="#8c1f1c"/><path d="M${r1(-b * 0.3)} ${y}L0 ${r1(+y - h * 0.6)}L${r1(b * 0.25)} ${y}z" fill="#f1e7d2"/><path d="M${r1(+b * 1.7)} ${y}l${r1(b * 0.4)} -${r1(h * 0.9)} ${r1(b * 0.4)} ${r1(h * 0.9)}zM${r1(+b * 2.4)} ${r1(+y + 0.6)}l${r1(b * 0.35)} -${r1(h * 0.7)} ${r1(b * 0.35)} ${r1(h * 0.7)}zM-${r1(b * 2.9)} ${y}l${r1(b * 0.4)} -${r1(h * 0.8)} ${r1(b * 0.4)} ${r1(h * 0.8)}z" fill="#2f6f6a"/>`);
	schreib(`briefe/${n}.svg`, (BR[n] ?? ((x) => x))(t, z));
}

/* ── Fundstücke ── */
const FUND = {
	federpennal: strich('M48 84q30 6 104 3M44 118q40 8 112 2M50 96l14 3M120 130l20-2M70 146q40-4 70 0', '#8c241c', 1, 0.28) + strich(Array.from({ length: 22 }, (_, i) => `M${40 + i * 5.800} 76l3 3M${38 + i * 6} 136l3 3`).join(''), '#f08a7c', 0.7, 0.35) + '<path d="M42 146q58 8 116 0" stroke="#7d2019" stroke-width="3" fill="none" stroke-linecap="round" opacity=".35"/><path d="M42 55.500q58-3 116 0" stroke="#ff9c8c" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".8"/><path d="M94.500 24q.5-9 5.500-9" stroke="#9aa6ac" stroke-width="1.400" fill="none" stroke-linecap="round"/><path d="M94 56h12" stroke="#c3ccd0" stroke-width="1.300" stroke-linecap="round"/><g transform="rotate(-18 100 108)"><path d="M72 110.500h54" stroke="#d99a14" stroke-width="3" opacity=".6"/><path d="M72 101.500h53" stroke="#fff0a8" stroke-width="1"/><path d="M70 100v14M72.500 100v14" stroke="#b9c0c4" stroke-width="1.600"/><path d="M127 104q3 3 0 6" stroke="#d0a868" stroke-width=".8" fill="none"/><path d="M66 102v10" stroke="#ffd0dc" stroke-width="1.200"/></g><path d="M64 119q34 6 78-20" stroke="#7d2019" stroke-width="4" fill="none" opacity=".12"/>',
	flasche: '<path d="M70 98h60M70 100.200h60" stroke="#24548f" stroke-width="1" opacity=".45"/><path d="M70 99h60" stroke="#a9cdf5" stroke-width=".7" opacity=".7"/><path d="M80 33q20-3 40 0" stroke="#8d999f" stroke-width="1.300" fill="none" stroke-linecap="round"/><path d="M80 49q20 3 40 0" stroke="#14181a" stroke-width="1.300" fill="none" opacity=".6"/><path d="M93 34q-1.500-17 6-18" stroke="#808b90" stroke-width="1.300" fill="none" stroke-linecap="round"/><path d="M84.500 52h31" stroke="#1d4a80" stroke-width="1.600" opacity=".7"/><rect x="78.800" y="118.800" width="42.400" height="38.400" rx="7.300" fill="none" stroke="#fff" stroke-width="1.200"/><path d="M80 157q22 3 42-2v3H80z" fill="#1d4a80" opacity=".3"/><path d="M82 153.500h36" stroke="#a7c98a" stroke-width="1.600" stroke-linecap="round"/><path d="M83 151l1.500-3 1.500 3M114 152l1.500-3 1.500 3" stroke="#6fa364" stroke-width="1" fill="none"/><path d="M103 128.500q2 1.200 4 .3" stroke="#1d3a20" stroke-width=".8" fill="none" stroke-linecap="round"/><path d="M92 144h.1M96 142h.1M100 145h.1M104 141h.1" stroke="#8fd08c" stroke-width="2" stroke-linecap="round"/><circle cx="105.400" cy="123.600" r=".5" fill="#fff"/><path d="M127 84q3 40 1 88" stroke="#1d4a80" stroke-width="4" fill="none" stroke-linecap="round" opacity=".28"/><path d="M69 178q31 8 62 0" stroke="#89b6ec" stroke-width="1" fill="none" opacity=".7"/><g fill="#dcebff" opacity=".75"><path d="M118 74q2.500 4 0 5.500-2.500-1.500 0-5.500zM112 88q2 3.300 0 4.500-2-1.200 0-4.500zM122 106q2 3.300 0 4.500-2-1.200 0-4.500z"/></g>',
	jacke: strich('M66 72q5 20 2 44M74 90q-4 12-3 24M84 66q-2 22-1 48M116 68q3 22 1 46M126 84q3 14 1 30M66 150q8-3 16 2M118 150q8-4 18-1', '#c98f10', 1.4, 0.55) + strich('M47 78q-4 30-4 58M52 92q-2 20-1 42M152 78q5 30 5 58M148 92q2 22 1 42', '#b97f08', 1.3, 0.5) + strich('M69 70q3 20 1 40M87 66q-2 20-1 46M113 66q3 20 1 44', '#fff0a0', 1, 0.7) + strich('M58 181q42 4 84 0M59.500 172h36M104.500 172h36', '#b8820c', 0.9, 0.8, ' stroke-dasharray="2 2"') + strich('M58 162h84', '#aebbc0', 0.8, 0.8, ' stroke-dasharray="1 1.500"') + strich('M37 150.500h19M144 150.500h19', '#a8730a', 0.9, 0.7) + '<path d="M79 116.500h0M121 116.500h0" stroke="#fff0a0" stroke-width="3.400" stroke-linecap="round"/><path d="M79 116.500h0M121 116.500h0" stroke="#9c6c08" stroke-width="1.200" stroke-linecap="round"/><path d="M83.500 53q-3-23 16.500-28 19.500 5 16.500 28" fill="none" stroke="#ffe48c" stroke-width="1.400" stroke-dasharray="2 2"/><path d="M120 28q4 12 1 24" stroke="#c98f10" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/><path d="M97 11.500q3-3 6 0l-1 4h-4z" fill="#3f4a50"/><path d="M97.500 73.500h5" stroke="#dfe4e6" stroke-width="1" stroke-linecap="round"/><path d="M54 60q8 4 16-10M146 60q-8 4-16-10" stroke="#b8820c" stroke-width="1" fill="none" stroke-dasharray="2 2" opacity=".8"/>',
	kappe: strich(Array.from({ length: 15 }, (_, i) => `M${50 + i * 7} ${114 - (i % 3)}q2-3 4 0M${54 + i * 6.300} ${98 - (i % 2) * 2}q2-3 4 0M${62 + i * 5.200} ${80 - (i % 2)}q1.600-2.400 3.200 0M${72 + i * 3.700} ${62}q1.200-2 2.400 0`).join(''), '#2f7036', 0.7, 0.45) + '<path d="M44 112q56 10 112-1l0 7q-56 12-112 0z" fill="#17391b" opacity=".35"/><path d="M46 124q60 20 128 4" stroke="#13301a" stroke-width="2" fill="none" opacity=".5"/><path d="M42 114.500q60 14 128-3.500" stroke="#7cc27f" stroke-width="1.200" fill="none" stroke-linecap="round" opacity=".7"/><path d="M46 122.500q64 19 130 1" stroke="#5aa35e" stroke-width=".8" stroke-dasharray="3 3" fill="none" opacity=".6"/><circle cx="118" cy="86" r="11.600" fill="none" stroke="#c9b98c" stroke-width=".8" stroke-dasharray="1.600 1.300"/><path d="M118 76l0 13.600-6.500 4.400 2.200-7-5.700-4.300h7z" fill="#f7c93a"/><circle cx="78" cy="56" r="3.300" fill="none" stroke="#7cc27f" stroke-width=".9"/><circle cx="122" cy="56" r="3.300" fill="none" stroke="#7cc27f" stroke-width=".9"/><path d="M144 60q9 24 8 50" stroke="#1f4a24" stroke-width="4" fill="none" stroke-linecap="round" opacity=".3"/>',
	sonst: strich('M62 88q30 5 76 1M60 128q14 4 18 2M122 126q12 4 24 0M58 158q40 6 86 1M84 76q3 14 1 24M108 74q-3 14-1 26M78 152q-3 14 0 26M116 152q4 14 1 26M94 152q2 12 0 26', '#235055', 1.200, 0.38) + strich('M66 84q-2 40 1 86M88 76q3 12 1 22M112 76q-3 12-1 22M98 152q2 12 0 24', '#8cc4c8', 1, 0.5) + '<path d="M50 172q50 6 100 0" stroke="#1d4448" stroke-width="1" stroke-dasharray="2.500 2.500" fill="none" opacity=".8"/><path d="M56.500 60q43.500-9 87 0" stroke="#7fbabf" stroke-width="1.200" fill="none" opacity=".8"/><rect x="82.500" y="106.500" width="35" height="39" rx="4.500" fill="none" stroke="#c9b98c" stroke-width="1" stroke-dasharray="2.400 1.800"/><path d="M82 148.500q18 2.500 37-.5v2.500q-18 3-37 0z" fill="#1d4448" opacity=".35"/><path d="M95 21L62 57M105 21l33 36" stroke="#a8946a" stroke-width="1" stroke-dasharray="2 2"/><path d="M52 172a3.200 3.200 0 1 0 6.400 0a3.200 3.200 0 1 0-6.400 0M141.600 172a3.200 3.200 0 1 0 6.400 0a3.200 3.200 0 1 0-6.400 0" fill="none" stroke="#d8c8a6" stroke-width="1.600"/><circle cx="98.500" cy="13.500" r="1.600" fill="#fff6dd"/>'
};
for (const [n, d] of Object.entries(FUND)) schreib(`fundstuecke/${n}.svg`, ende(lies(`fundstuecke/${n}.svg`), d));

/* ── Freier Platz im Pass: gestickter Kreis, weiter blass ── */
schreib('abzeichen/frei.svg', lies('abzeichen/frei.svg').replace(/(<circle[^>]*\/>)/, '$1<circle cx="100" cy="100" r="74" fill="none" stroke="#cfe3e3" stroke-width="1.500" stroke-dasharray="3 5"/><path d="M60 56q14-14 34-17M140 144q-14 14-34 17" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>').replace('fill="none" stroke="#a9cfd1" stroke-width="4" stroke-linejoin', 'fill="#e9f2f1" stroke="#a9cfd1" stroke-width="4" stroke-linejoin'));

/* ── Kirchweg: feinere Bäume, Kirche mit Fenstern im Dunst, Wiese mit Halmen ── */
for (const [n, w, h] of [['kirchweg', 1312, 300], ['kirchweg-schmal', 390, 96]]) {
	let t = lies(`szenen/${n}.svg`);
	const z = zufall(9);
	const gross = w > 400;
	let defs = '';
	const hol = (inhalt) => { const k = kitSvg(h, inhalt); defs += k.match(/<defs>(.*?)<\/defs>/s)?.[1] ?? ''; return k.replace(/^<svg[^>]*>/, '').replace(/<defs>.*?<\/defs>/s, '').replace('</svg>', ''); };
	const alle = [];
	// Alte Fichte: ein Pfad aus drei Dreiecken plus Stamm; Spitze und Fuß daraus lesen.
	t = t.replace(/<path d="M([\d.]+) ([\d.]+)L[^"]*Z[^"]*?[hH][^"]*z" fill="#2f6f6a"\/>/g, (m, x, y) => { const f = m.match(/M[\d.]+ ([\d.]+)h[\d.]+v([\d.]+)h-/); if (!f) return m; const fuss = +f[1] + +f[2]; alle.push(['f', +x, fuss, fuss - y]); return alle.length === 1 ? '@@BAEUME@@' : ''; });
	t = t.replace(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="#2f6f6a"\/><ellipse[^>]*cy="([\d.]+)"[^>]*ry="([\d.]+)"[^>]*\/><ellipse[^>]*\/>/g, (m, x, y, b, hh, cy, ry) => { alle.push(['l', +x + b / 2, +y + +hh, +y + +hh - (cy - ry)]); return ''; });
	console.log(n, alle.length, 'Bäume');
	const b = hol(alle.map(([a, x, y, g]) => (a === 'f' ? fichte(r1(x), r1(y), r1(g * 1.1), '#2f6f6a', '#5b9d96') : laubbaum(r1(x), r1(y), r1(g * 1.1), '#3f807a', '#6aa79f', '#a3cdc8', z))).join(''));
	t = t.replace('@@BAEUME@@', () => b);
	let halme = '';
	for (let i = 0; i < (gross ? 210 : 60); i++) { const x = z() * w, y = h - z() * (gross ? 30 : 7), g = gross ? 3 + z() * 5 : 1.500 + z() * 1.800; if (gross && x > 545 && x < 990) continue; halme += `M${r1(x)} ${r1(y)}q${r1(g * 0.1)} ${r1(-g * 0.6)} ${r1((z() - 0.3) * g * 0.6)} ${r1(-g)}`; }
	const bl = Array.from({ length: gross ? 34 : 9 }, () => [z() * w, h - 2 - z() * (gross ? 24 : 5)]).filter(([x]) => !gross || x < 545 || x > 990);
	t = ende(t, strich(halme, '#7fae72', gross ? 1.1 : 0.5, 0.75) + punkt(bl, '#fffdf4', gross ? 3 : 1.3) + punkt(bl, '#fdc638', gross ? 1.2 : 0.5));
	// Kirche bleibt im Dunst, bekommt aber Licht- und Schattenflächen, Fenster und Dachreihen.
	t = t.replace(/(<g transform="translate\([^"]*scale\([^"]*"><path d="M104 132V99)([\s\S]*?)<\/g>/, (m) => {
		const ton = ['#74aba3', '#5a9891', '#93c3bb', '#4f8f88', '#7cb1a9', '#a3cdc6', '#5a9891', '#4a8982', '#3d7a74', '#3d7a74'];
		let i = 0;
		return m.replace(/#7fb5ad/g, () => ton[i++] ?? '#7fb5ad').replace('</g>', fl('M69 132v-12a5 5 0 0 1 10 0v12zM71 80v-6a3 3 0 0 1 6 0v6zM54 121v-9a2.700 2.700 0 0 1 5.400 0v9zM92 121v-9.500a2.300 2.300 0 0 1 4.600 0v9.500z', '#2f6f6a', 0.75) + '<path d="M125.500 119.500v-9a2.600 2.600 0 0 1 5.200-.7v9.500z" fill="#fdc638"/>' + strich('M88 82q14-1 28-4M96 89q14-1 28-4.500M104 95q13-1 26-4.500M64 52h16M66.500 46h12M69 40h8', '#3d7a74', 0.8, 0.7) + '</g>');
	});
	if (gross) {
		// Sonne mit weichem Schein statt hartem Ring, Zeltbahnen, Bretter, Weg mit Steinen, Felder.
		defs += '<radialGradient id="sonne"><stop offset="0" stop-color="#fdc638" stop-opacity=".5"/><stop offset=".45" stop-color="#fdc638" stop-opacity=".2"/><stop offset="1" stop-color="#fdc638" stop-opacity="0"/></radialGradient>';
		t = t.replace(/<circle cx="720" cy="74" r="54"[^>]*\/>/, '<circle cx="720" cy="74" r="84" fill="url(#sonne)"/>');
		const wald = Array.from({ length: 150 }, (_, i) => { const x = i * 8.800 + z() * 5, y = 212 + Math.sin(x / 190) * 9, g = 5 + z() * 7; return x > 880 && x < 1000 ? '' : `M${r1(x)} ${r1(y + 12)}l${r1(g * 0.35)} ${r1(-g)} ${r1(g * 0.35)} ${r1(g)}z`; }).join('');
		t = t.replace(/(<g transform="translate\([^"]*scale\([^"]*"><path d="M104 132V99)/, (m) => fl(wald, '#8abdb8', 0.7) + m);
		t = ende(t, strich('M1112 229l27 50M1122 231l26 49M1131 233l24 47', '#b39a68', 0.8, 0.6) + strich('M1105 226l16 55', '#fffdf4', 1.100, 0.9) + strich('M347 236v5M350 262v18', '#4d3414', 0.7, 0.6) + strich('M350 238h22M331 254h20', '#a8854a', 0.6, 0.6) + punkt(streu(z, 26, 680, 285, 70, 10).filter(([x, y]) => x > 640 - (y - 285) * 3 && x < 730 - (y - 285) * 3), '#cdb888', 2.200, 0.8));
	}
	schreib(`szenen/${n}.svg`, mitDefs(t, defs));
}
