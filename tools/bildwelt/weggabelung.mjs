// Landschaft der Fehlerseite: ohne Himmel (der kommt von der App, mit Tageszeit) und ohne Wegweiser (der ist HTML mit Links).
// Aufruf: node weggabelung.mjs <zieldatei>
import { writeFileSync } from 'node:fs';
import { zufall, r1, fichte, laubbaum, fels, blume, svg } from './landschaft-kit.mjs';
const W = 2000, H = 760, M = 1000;
const strich = (d, f, w, o = 1) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const z = zufall(41);
const bueschel = (x, y, g, n = 7) => { let a = '', b = ''; for (let i = 0; i < n; i++) { const h = g * (0.6 + z() * 0.6); const d = `M${r1(x + (z() - 0.5) * g)} ${r1(y)}q${r1((z() - 0.5) * h * 0.3)} ${r1(-h * 0.6)} ${r1((z() - 0.5) * h)} ${r1(-h)}`; i % 2 ? (a += d) : (b += d); } return strich(a, '#2f6b45', 1.6, 0.6) + strich(b, '#e9f6c4', 1.4, 0.65); };
const blumen = (x, y, n = 6) => { const c = ['#fffdf4', '#fdc638', '#e98b7a', '#8f86c9'][Math.floor(z() * 4)]; let t = ''; for (let i = 0; i < n; i++) { const bx = x + (z() - 0.5) * 70, by = y + (z() - 0.5) * 22; t += strich(`M${r1(bx)} ${r1(by)}q1 6 0 11`, '#2f6b45', 1.2, 0.6) + blume(bx, by, 3 + z() * 1.4, c); } return t; };
const schatten = (x, y, b) => `<ellipse cx="${x + b * 0.2}" cy="${y + 1}" rx="${r1(b)}" ry="${r1(b * 0.15)}" fill="#1c3a28" opacity=".22"/>`;
const tanne = (x, y, h) => schatten(x, y, h * 0.27) + fichte(x, y, h, '#1f5a58', '#33756f');
const busch = (x, y, b) => { let u = '', h = ''; for (let i = 0; i < 26; i++) { const a = Math.PI * (0.02 + z() * 0.96), q = Math.sqrt(z()); const px = x + Math.cos(a) * b * q, py = y - Math.sin(a) * b * 0.62 * q; u += `M${r1(px)} ${r1(py)}h0`; if (z() < 0.6) h += `M${r1(px - 2)} ${r1(py - 3)}h0`; } return schatten(x, y, b * 1.1) + strich(u, '#3b7a4a', b * 0.42) + strich(h, '#5f9f62', b * 0.26, 0.85) + strich(h, '#9ccb83', b * 0.09, 0.7); };
let fern = '', mitte = '';
for (let x = 14; x < W - 14; x += 20 + z() * 22) fern += fichte(x, 236 + Math.sin(x / 150) * 9, 34 + z() * 30, '#6aa69c', '#8fbfb5');
for (let x = 30; x < W - 30; x += 60 + z() * 80) if (Math.abs(x - M) > 210) mitte += fichte(x, 292 + Math.sin(x / 170) * 8, 62 + z() * 40, '#3f8478', '#5c9d94');
const weg = `<path d="M${M - 240} 760C${M - 170} 640 ${M - 70} 560 ${M - 34} 486C${M - 90} 410 ${M - 330} 356 ${M - 640} 300L${M - 600} 292C${M - 280} 338 ${M - 70} 380 ${M + 2} 436C${M + 80} 370 ${M + 320} 326 ${M + 610} 282L${M + 652} 290C${M + 380} 344 ${M + 120} 404 ${M + 46} 484C${M + 90} 560 ${M + 190} 640 ${M + 260} 760Z" fill="#e8d6a8"/>`;
let boden = '';
for (let i = 0; i < 120; i++) { const x = z() * W, y = 340 + z() * 400; const frei = 90 + Math.max(0, y - 470) * 0.75; if (Math.abs(x - M) > frei && (y > 505 || (Math.abs(x - M) > 130 && Math.abs(x - M) < 330 && y > 400))) boden += bueschel(x, y, 9 + (y - 330) * 0.045 + z() * 6); }
for (const [x, y] of [[180, 470], [420, 560], [640, 640], [300, 690], [720, 520], [1290, 520], [1420, 640], [1620, 500], [1820, 600], [1300, 710], [1700, 700]]) boden += blumen(x, y, 8);
const st = ['#8f9a90', '#b9c2b6', '#dfe5d9'];
const inh = '<path d="M0 206C200 150 380 176 560 160S930 116 1160 150 1600 176 2000 134V400H0Z" fill="#a9cfd1"/><path d="M0 206C200 150 380 176 560 160S930 116 1160 150 1600 176 2000 134" fill="none" stroke="#fff" stroke-width="3" opacity=".4"/><path d="M0 236C260 200 500 226 760 204S1330 196 1560 218 1860 214 2000 200V420H0Z" fill="#8fc0b8"/>' + fern +
	'<path d="M0 262C300 226 700 262 1060 246S1700 232 2000 256V500H0Z" fill="#8dbf8f"/>' + mitte + '<path d="M0 300C320 262 720 296 1040 282S1700 268 2000 296V760H0Z" fill="url(#wi)"/>' +
	'<path d="M60 380q220-26 430 6-220 18-430-6zM1440 420q200-26 420 4-210 20-420-4zM240 620q170-20 330 4-160 16-330-4zM1330 590q160-18 320 4-160 14-320-4z" fill="#fbffdf" opacity=".22"/>' + weg +
	strich(`M${M - 150} 742q90-110 126-196M${M - 40} 750q10-90 20-170M${M + 150} 742q-70-110-110-196M${M - 90} 418q-120-50-260-78M${M + 110} 410q120-46 260-70`, '#b9a06a', 4, 0.35) +
	[[90, 440, 250], [230, 470, 200], [370, 420, 170], [1650, 420, 180], [1790, 470, 230], [1930, 440, 260]].map((a) => tanne(...a)).join('') +
	schatten(560, 452, 74) + laubbaum(560, 452, 230, '#2f6b45', '#4c8b57', '#8fc07c', z) + schatten(1480, 440, 66) + laubbaum(1480, 440, 200, '#2f6b45', '#4c8b57', '#8fc07c', z) + boden + busch(700, 470, 32) + busch(1330, 462, 36) + busch(470, 500, 28) + fels(780, 560, 1.3, st) + fels(1250, 610, 1.7, st) + fels(330, 610, 1.4, st);
let s = svg(H, inh, '<linearGradient id="wi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b5d798"/><stop offset="1" stop-color="#76ad69"/></linearGradient>').replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);
writeFileSync(process.argv[2], s);
