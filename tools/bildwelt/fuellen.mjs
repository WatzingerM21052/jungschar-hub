// Neue Bilder gegen leere Stellen: Wiese, Ränder beim Einloggen, Ferne hinter Briefen und Rezepten.
// Aufruf: node fuellen.mjs <quelle static/> <ziel>. Briefe und Rezepte nur einmal füllen:
// Die Bilder im Repo haben Bäume und Zweig schon.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { zufall, r1, fichte, laubbaum, fels, blume, sitzstamm, svg } from './landschaft-kit.mjs';
const [S, ZIEL] = process.argv.slice(2);
const schreib = (n, w, h, t, defs = '') => { mkdirSync(ZIEL + '/' + n.split('/').slice(0, -1).join('/'), { recursive: true }); const s = svg(h, t, defs).replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">`); writeFileSync(`${ZIEL}/${n}.svg`, s); console.log(n, s.length); };
const halm = (x, y, g, z) => `M${r1(x)} ${r1(y)}q${r1((z() - 0.5) * g * 0.3)} ${r1(-g * 0.6)} ${r1((z() - 0.5) * g)} ${r1(-g)}`;
const strich = (d, f, w, o = 1) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const bueschel = (x, y, g, z, n = 7) => { let a = '', b = ''; for (let i = 0; i < n; i++) { const h = halm(x + (z() - 0.5) * g * 0.9, y + (z() - 0.5) * 2, g * (0.6 + z() * 0.6), z); i % 2 ? (a += h) : (b += h); } return strich(a, '#2f6b45', 1.5, 0.6) + strich(b, '#e9f6c4', 1.3, 0.65); };
const FARBEN = ['#fffdf4', '#fdc638', '#fff3c4', '#a79ed6'];
const blumen = (x, y, z, n = 5) => { let t = ''; for (let i = 0; i < n; i++) { const bx = x + (z() - 0.5) * 90, by = y + (z() - 0.5) * 34; t += strich(`M${r1(bx)} ${r1(by)}q1 3 0 6`, '#2f6b45', 0.9, 0.55) + blume(bx, by, 1.3 + z() * 0.8, FARBEN[Math.floor(z() * 4)]); } return t; };
const busch = (x, y, b, z) => { let u = '', h = ''; for (let i = 0; i < 26; i++) { const a = Math.PI * (0.02 + z() * 0.96), q = Math.sqrt(z()); const px = x + Math.cos(a) * b * q, py = y - Math.sin(a) * b * 0.62 * q; u += `M${r1(px)} ${r1(py)}h0`; if (z() < 0.6) h += `M${r1(px - 2)} ${r1(py - 3)}h0`; } return `<ellipse cx="${x + 6}" cy="${y + 2}" rx="${b * 1.15}" ry="${b * 0.15}" fill="#1c3a28" opacity=".22"/>` + strich(u, '#3b7a4a', b * 0.42) + strich(h, '#5f9f62', b * 0.26, 0.85) + strich(h, '#9ccb83', b * 0.09, 0.7); };
const zaun = (x, y, n) => { let t = `<ellipse cx="${x + n * 19}" cy="${y + 2}" rx="${n * 22}" ry="4" fill="#1c3a28" opacity=".18"/>`; for (const v of [-31, -17]) t += `<path d="M${x - 8} ${y + v}q${n * 19} 3 ${n * 38} -1v6q-${n * 19} 4 -${n * 38} 1z" fill="#a17d49"/>` + strich(`M${x - 6} ${y + v + 1}q${n * 19} 3 ${n * 38 - 6} -1`, '#dcc08c', 1.2, 0.8) + strich(`M${x + 6} ${y + v + 4}h28M${x + 66} ${y + v + 4}h34`, '#6b4f28', 0.8, 0.6); for (let i = 0; i < n; i++) { const px = x + i * 38; t += `<path d="M${px} ${y + 2}V${y - 40}l4-5 4 4V${y + 2}z" fill="#8a6a3c"/><path d="M${px + 5} ${y + 2}V${y - 43}l3 3V${y + 2}z" fill="#5f4524" opacity=".7"/>` + strich(`M${px + 1.4} ${y - 37}V${y - 2}`, '#dcc08c', 0.9, 0.7); } return t; };

/* Wiese: durchscheinende Kachel, passt so auf jede Wiesenfarbe. Nichts berührt den Rand. */
{
	const z = zufall(77); let t = '';
	for (let i = 0; i < 9; i++) { const x = 60 + z() * 560, y = 40 + z() * 560, l = 150 + z() * 120; t += `<path d="M${r1(x)} ${r1(y)}q${r1(l / 2)} -9 ${r1(l)} 0q-${r1(l / 2)} 12 -${r1(l)} 0z" fill="${i % 2 ? '#fbffdf' : '#14463c'}" opacity="${i % 2 ? 0.16 : 0.055}"/>`; }
	for (let i = 0; i < 46; i++) t += bueschel(30 + z() * 900, 34 + z() * 590, 8 + z() * 7, z, 5 + Math.floor(z() * 4));
	for (let i = 0; i < 9; i++) t += blumen(50 + z() * 860, 40 + z() * 560, z, 3 + Math.floor(z() * 4));
	for (let i = 0; i < 5; i++) t += fels(60 + z() * 840, 60 + z() * 540, 0.35 + z() * 0.3, ['#8f9a90', '#b9c2b6', '#dfe5d9']);
	schreib('landschaft/wiese', 960, 640, t);
}
/* Ränder beim Einloggen */
const L = ['#2f6b45', '#4c8b57', '#8fc07c'];
{
	const z = zufall(5);
	schreib('landschaft/rand-links', 520, 620, '<path d="M-20 566C80 546 200 516 330 480C420 456 470 430 540 414V448C470 470 420 496 340 518C210 556 90 590-20 612Z" fill="#e6d3a4" opacity=".85"/>' + strich('M10 584q90-14 170-40M230 530q70-18 130-44M410 466q40-16 70-24', '#b9a06a', 2, 0.45) +
		'<ellipse cx="82" cy="191" rx="44" ry="7" fill="#1c3a28" opacity=".2"/><ellipse cx="162" cy="215" rx="36" ry="6" fill="#1c3a28" opacity=".2"/><ellipse cx="312" cy="301" rx="62" ry="10" fill="#1c3a28" opacity=".2"/>' + fichte(70, 190, 150, '#1f5a58', '#33756f') + fichte(150, 214, 118, '#2a6662', '#3f8478') + laubbaum(300, 300, 210, ...L, z) + busch(214, 316, 30, z) + busch(380, 322, 24, z) + zaun(30, 424, 6) + busch(16, 436, 26, z) + blumen(120, 452, z, 8) + blumen(300, 420, z, 7) + bueschel(60, 470, 22, z, 11) + bueschel(270, 442, 20, z, 11) + bueschel(400, 390, 18, z, 9) + fels(440, 402, 0.9, ['#8f9a90', '#b9c2b6', '#dfe5d9']) + blumen(420, 560, z, 8) + bueschel(330, 584, 22, z, 11) + bueschel(470, 520, 18, z, 9));
}
{
	const z = zufall(9);
	schreib('landschaft/rand-rechts', 520, 620, '<path d="M540 566C440 546 320 516 190 480C100 456 50 430-20 414V448C50 470 100 496 180 518C310 556 430 590 540 612Z" fill="#e6d3a4" opacity=".85"/>' + strich('M510 584q-90-14-170-40M290 530q-70-18-130-44M110 466q-40-16-70-24', '#b9a06a', 2, 0.45) +
		'<ellipse cx="412" cy="251" rx="58" ry="9" fill="#1c3a28" opacity=".2"/><ellipse cx="202" cy="215" rx="40" ry="6" fill="#1c3a28" opacity=".2"/><ellipse cx="274" cy="263" rx="50" ry="8" fill="#1c3a28" opacity=".2"/>' + laubbaum(400, 250, 190, ...L, z) + fichte(190, 214, 130, '#2a6662', '#3f8478') + fichte(262, 262, 172, '#1f5a58', '#33756f') + busch(330, 292, 28, z) + busch(470, 288, 32, z) + sitzstamm(150, 380, 96) + bueschel(100, 392, 18, z, 9) + blumen(290, 400, z, 8) + bueschel(360, 420, 22, z, 11) + fels(420, 418, 1.1, ['#8f9a90', '#b9c2b6', '#dfe5d9']) + busch(500, 446, 24, z) + blumen(110, 566, z, 8) + bueschel(60, 540, 20, z, 9) + bueschel(200, 590, 24, z, 11));
}
/* Ferne hinter Briefen und Rezepten: Wolken, nahe Bäume am Rand, Zweig. Unscharf wie der Hintergrund. */
// Quelle „-“: nur Wiese und Ränder (für die Jahreszeiten).
if (S !== '-') for (const d of ['briefe', 'rezepte']) readdirSync(`${S}bilder/${d}`).forEach((n, i) => {
	const t = readFileSync(`${S}bilder/${d}/${n}`, 'utf8'); const z = zufall(i * 19 + (d === 'briefe' ? 3 : 8)); const um = (i + (d === 'briefe' ? 0 : 1)) % 2;
	const w = (x, y, s) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s})"><path d="M-30 8C-36 1-28-7-21-5C-19-15-5-18 2-9C8-16 21-13 21-3C30-5 35 4 30 8Z" fill="#fff" opacity=".95"/><path d="M-30 8C-16 3 14 3 30 8Z" fill="#bcd8de" opacity=".7"/></g>`;
	const krone = (x, y, b, f, o) => { let p = ''; for (let k = 0; k < 34; k++) { const a = z() * 6.283, q = Math.sqrt(z()); p += `M${r1(x + Math.cos(a) * b * q)} ${r1(y + Math.sin(a) * b * 0.8 * q)}h0`; } return strich(p, f, b * 0.42, o); };
	let zweig = strich('M-6 6C30 10 62 6 96 20M40 9C50 16 60 18 72 28M20 8C28 16 32 22 34 32M66 10C80 8 92 6 108 8', '#6b5433', 1.500);
	let bl = ''; for (let k = 0; k < 34; k++) { const q = z(), x = -2 + q * 108, y = 8 + q * 9 + (z() - 0.4) * 22, a = r1(z() * 360), g = r1(3.500 + z() * 2.200); bl += `<path transform="translate(${r1(x)} ${r1(y)}) rotate(${a})" d="M0 0Q${g * 0.6}-${g * 0.7} ${g * 1.7} 0Q${g * 0.6} ${g * 0.7} 0 0" fill="${['#5f9458', '#7fae72', '#9cc48c', '#4b8258'][k % 4]}"/>`; }
	const neu = `<g filter="url(#fern)">${w(150 + z() * 30, 26 + z() * 12, 0.8)}${w(236 + z() * 30, 44 + z() * 10, 0.55)}<g${um ? ' transform="matrix(-1 0 0 1 320 0)"' : ''}><path d="M284 118L287 74h5l4 44z" fill="#6b5433"/>${krone(290, 62, 27, '#4b8a72', 1)}${krone(284, 55, 19, '#76ad84', 0.9)}${krone(316, 78, 20, '#3f7a68', 1)}<path d="M-6 118C4 104 26 102 40 118Z" fill="#5f9f7f"/><path d="M262 118C274 106 306 106 326 118Z" fill="#5f9f7f"/></g></g><g filter="url(#blatt)"${um ? ' transform="matrix(-1 0 0 1 320 0)"' : ''}>${zweig}${bl}</g>`;
	const m = '<path d="M0 116H320V200H0Z"'; if (t.split(m).length !== 2) throw new Error(n);
	mkdirSync(`${ZIEL}/bilder/${d}`, { recursive: true });
	writeFileSync(`${ZIEL}/bilder/${d}/${n}`, t.replace(m, neu + m).replace('<defs>', '<defs><filter id="blatt" x="-5%" y="-20%" width="110%" height="150%"><feGaussianBlur stdDeviation=".5"/></filter>'));
});

