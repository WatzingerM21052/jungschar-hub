// Szenen je Tageszeit für die Startseiten-Welten (User 6.12.: „je nach
// Tageszeit anders … schlafende Leute, wandernde, beim Lagerfeuer sitzende,
// essende … pro Tageszeit 3–7 Szenarien, die zufällig durchwechseln“).
//
// Jede Szene ist eine eigene Ebene über dem Lagerplatz (gleiche Maße und
// Parallax), mit Menschen und den Dingen, die nur zu ihr gehören. Was in der
// Szene leuchtet (Taschenlampen, Laternen), liegt in einer zweiten Datei
// über dem Ton der Tageszeit. Das Feuer steht in allen Welten an derselben
// Stelle, darum teilen sich die Welten die meisten Szenen; dazu kommen
// eigene je Welt.
//
// Regeln: Figuren stehen vorn (Füße bei y 250–262) und damit vor allem, was
// im Lagerbild steht; das Wichtige liegt in der Mitte (am Handy sichtbar:
// M ± 235). Tagsüber leuchtet nichts, nachts keine Schmetterlinge.
//
// Aufruf: node landschaft-szenen.mjs <static/landschaft> <src/lib/landschaft/szenen-liste.ts>
// danach die Liste formatieren: npx prettier --config apps/web/prettier.config.js --write <liste>
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { B, zufall, svg } from './landschaft-kit.mjs';
import {
	figur,
	POSE,
	HAUT,
	HAAR,
	DING,
	schlafsack,
	liegen,
	fussSchatten,
	ton
} from './landschaft-figuren.mjs';

const [zielBilder, zielListe] = process.argv.slice(2);
const M = B / 2;
const FX = M - 22;
const FY = 246;
const r1 = (n) => Math.round(n * 10) / 10;
const BODEN = 256;
const LIEGT = 263;
const KIND = 2.6;
const GROSS = 3.1;

const WELTEN = [
	'wald',
	'klar',
	'bento',
	'kirchenjahr',
	'abenteuer',
	'zelt',
	'alm',
	'hofkirchen',
	'wiese'
];
const ZEITEN = ['morgen', 'vormittag', 'nachmittag', 'abend', 'nacht'];

/* ── Sitzplätze am Feuer je Welt: [x, Sitzhöhe, Blick] ── */
const LINKS = [
	[FX - 76, FY - 4, 1],
	[FX - 54, FY - 4, 1]
];
const RECHTS = [
	[FX + 34, FY - 4, -1],
	[FX + 56, FY - 4, -1]
];
const SITZE = {
	zelt: {
		links: [
			[FX - 98, FY - 6, 1],
			[FX - 74, FY - 6, 1]
		],
		rechts: [
			[FX + 50, FY - 2, -1],
			[FX + 72, FY - 2, -1]
		]
	},
	hofkirchen: {
		links: [
			[FX - 82, FY - 4, 1],
			[FX - 60, FY - 4, 1]
		],
		rechts: [
			[FX + 58, FY + 4, -1],
			[FX + 80, FY + 4, -1]
		]
	},
	// Der Wald hat rechts keinen Stamm (seine Grafik bleibt unverändert): Die Szene bringt ihn mit.
	wald: { links: LINKS, rechts: RECHTS, stammRechts: true }
};
const sitzeVon = (welt) => SITZE[welt] ?? { links: LINKS, rechts: RECHTS };

/* ── Kleidung ── */
const JACKEN = [
	'#e2483a',
	'#2f6b8f',
	'#f2c14e',
	'#3f8a4a',
	'#7a4bc0',
	'#e98a3a',
	'#d63d72',
	'#3fa7a0',
	'#c0392b',
	'#5a7fbf',
	'#8a5a2e',
	'#f28c8c'
];
const FRISUREN = ['kurz', 'zopf', 'lang', 'locken', 'dutt', 'kurz'];
const HAARE = Object.values(HAAR).filter((h) => h !== HAAR.grau);
const LEITUNG = [
	{ jacke: '#0b5d63', haut: HAUT[1], haar: HAAR.braun, frisur: 'kurz', tuch: '#f2c14e' },
	{ jacke: '#1f4a6b', haut: HAUT[0], haar: HAAR.blond, frisur: 'zopf', tuch: '#f2c14e' },
	{ jacke: '#0b5d63', haut: HAUT[3], haar: HAAR.schwarz, frisur: 'locken', tuch: '#f2c14e' },
	{ jacke: '#3a5a40', haut: HAUT[2], haar: HAAR.dunkel, frisur: 'dutt', tuch: '#f2c14e' }
];

function hash(t) {
	let h = 2166136261;
	for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
	return h >>> 0;
}

/** Besetzung einer Szene: in jeder Welt andere Kinder, aber jedes Mal gleich. */
function besetzung(welt, id) {
	const z = zufall(hash(`${welt}/${id}`));
	const jacken = [...JACKEN].sort(() => z() - 0.5);
	let i = 0;
	const kind = (extra = {}) => {
		const k = {
			jacke: jacken[i++ % jacken.length],
			haut: HAUT[Math.floor(z() * HAUT.length)],
			haar: HAARE[Math.floor(z() * HAARE.length)],
			frisur: FRISUREN[Math.floor(z() * FRISUREN.length)],
			...(z() < 0.5 ? { tuch: '#f2c14e' } : {})
		};
		if (z() < 0.12) k.kappe = ['#1d4e89', '#c0392b', '#3f8a4a'][Math.floor(z() * 3)];
		return { ...k, ...extra };
	};
	const start = Math.floor(z() * LEITUNG.length);
	let j = 0;
	const leitung = (extra = {}) => ({ ...LEITUNG[(start + j++) % LEITUNG.length], ...extra });
	return { kind, leitung, z };
}

/* ── Bausteine ── */
const steht = (x, y, r, pose, k, dazu, s = KIND) =>
	fussSchatten(x, y, s, pose.startsWith('laufen') ? 3.5 : 4) +
	figur(x, y, s, r, POSE[pose], k, dazu).svg;
const sitzt = (sitz, pose, k, dazu, s = KIND) =>
	figur(sitz[0], sitz[1], s, sitz[2], POSE[pose], k, dazu).svg;
const zumFeuer = (h, s, r) => DING.stockbrot(h, s, r, [FX + (h[0] < FX ? -9 : 9), FY - 26]);

function stamm(sx, sy, l = 50) {
	return (
		`<ellipse cx="${sx + l * 0.36}" cy="${sy + 7}" rx="${l * 0.68}" ry="4" fill="#000" opacity=".12"/>` +
		`<rect x="${sx - 14}" y="${sy - 10}" width="${l}" height="16" rx="7" fill="#7f5f33"/>` +
		`<rect x="${sx - 14}" y="${sy - 10}" width="${l}" height="5" rx="2.5" fill="#9a7744"/>` +
		`<ellipse cx="${sx + l - 14}" cy="${sy - 2}" rx="5" ry="8" fill="#e3cc98"/><ellipse cx="${sx + l - 14}" cy="${sy - 2}" rx="2.4" ry="4" fill="none" stroke="#b8975c" stroke-width="1"/>`
	);
}

function hocker(x, y) {
	return `<path d="M${x - 6} ${y}h12v3h-12z" fill="#9a7744"/><path d="M${x - 4} ${y + 3}l-1 ${BODEN - y - 3}M${x + 4} ${y + 3}l1 ${BODEN - y - 3}" stroke="#7f5f33" stroke-width="2" stroke-linecap="round"/>`;
}

/** Tisch in Seitenansicht, Mitte x, Füße bei y; `auf`: was obendrauf liegt. */
function tisch(x, y, auf = 'fruehstueck') {
	const o = y - 16;
	let d =
		`<ellipse cx="${x}" cy="${y + 1}" rx="40" ry="3" fill="#1d2a1a" opacity=".14"/>` +
		`<path d="M${x - 26} ${y}L${x - 14} ${o + 3}M${x - 14} ${y}L${x - 26} ${o + 3}M${x + 26} ${y}L${x + 14} ${o + 3}M${x + 14} ${y}L${x + 26} ${o + 3}" stroke="#7f5f33" stroke-width="2.4" stroke-linecap="round"/>` +
		`<rect x="${x - 34}" y="${o}" width="68" height="4" rx="1.5" fill="#a8814f"/><rect x="${x - 34}" y="${o}" width="68" height="1.6" rx=".8" fill="#c9a26a"/>`;
	if (auf === 'fruehstueck')
		d +=
			`<ellipse cx="${x - 20}" cy="${o - 0.6}" rx="6" ry="1.6" fill="#f4f1ea"/><ellipse cx="${x + 16}" cy="${o - 0.6}" rx="6" ry="1.6" fill="#f4f1ea"/>` +
			`<path d="M${x - 8} ${o}l2 -7h10l2 7z" fill="#c9a26a"/><path d="M${x - 6} ${o - 7}q6 -5 12 0" fill="none" stroke="#8a6440" stroke-width="1.4"/><ellipse cx="${x - 1}" cy="${o - 7}" rx="5" ry="2.4" fill="#e7cc92"/>` +
			`<path d="M${x + 24} ${o}v-9q4 -3 8 0v9z" fill="#c9ced3"/><path d="M${x + 25} ${o - 9}h6v-2h-6z" fill="#8f969c"/>` +
			`<rect x="${x + 6}" y="${o - 5}" width="4" height="5" rx="1" fill="#c0392b"/><rect x="${x - 30}" y="${o - 5}" width="4" height="5" rx="1" fill="#3f8dbf"/>`;
	if (auf === 'basteln')
		d +=
			`<path d="M${x - 28} ${o}l4 -2h14l-2 2z" fill="#ffffff"/><path d="M${x - 6} ${o}l3 -2h12l-1 2z" fill="#ffe27a"/><path d="M${x + 12} ${o}l3 -2h12l-1 2z" fill="#9fd3d8"/>` +
			['#e2483a', '#3f8a4a', '#2f6b8f', '#f2c14e']
				.map(
					(f, i) =>
						`<path d="M${x - 2 + i * 3} ${o - 0.4}l7 -3" stroke="${f}" stroke-width="1.4" stroke-linecap="round"/>`
				)
				.join('') +
			`<path d="M${x + 22} ${o - 1}l4 -4M${x + 26} ${o - 1}l-4 -4" stroke="#8f969c" stroke-width="1.2"/>`;
	return d;
}

function waschtisch(x, y) {
	const o = y - 18;
	return (
		`<ellipse cx="${x}" cy="${y + 1}" rx="28" ry="2.6" fill="#1d2a1a" opacity=".14"/>` +
		`<path d="M${x - 20} ${y}v-18M${x + 20} ${y}v-18M${x - 20} ${y - 6}h40" stroke="#7f5f33" stroke-width="2.6" stroke-linecap="round"/>` +
		`<rect x="${x - 24}" y="${o - 2}" width="48" height="4" rx="1.5" fill="#a8814f"/>` +
		`<path d="M${x - 18} ${o - 2}q8 7 16 0z" fill="#3f8dbf"/><ellipse cx="${x - 10}" cy="${o - 2}" rx="8" ry="1.8" fill="#9fd3e8"/>` +
		`<path d="M${x + 4} ${o - 2}v-10h12v10z" fill="#3f8dbf"/><path d="M${x + 7} ${o - 12}h6v-2h-6z" fill="#e2483a"/><path d="M${x + 16} ${o - 8}h3v3" fill="none" stroke="#2f6b8f" stroke-width="1.4"/>` +
		`<path d="M${x + 20} ${o + 2}v10h-5v-10" fill="#f28c8c"/>`
	);
}

function decke(x, y, w, farbe = '#e2483a', streifen = '#f4f1ea') {
	let s = '';
	for (let i = 1; i < 5; i++) s += `M${r1(x + (w * i) / 5 + 4)} ${y - 9}l-6 11`;
	return (
		`<path d="M${x + 6} ${y - 9}h${w}l-8 11h${-w}z" fill="${farbe}"/>` +
		`<path d="${s}" stroke="${streifen}" stroke-width="2" opacity=".55"/>` +
		`<path d="M${x + 3} ${y - 4}h${w}" stroke="${streifen}" stroke-width="1.6" opacity=".55"/>`
	);
}

function holzstapel(x, y) {
	let d = `<ellipse cx="${x}" cy="${y + 1}" rx="18" ry="2.4" fill="#1d2a1a" opacity=".14"/>`;
	for (const [dx, dy] of [
		[-10, 0],
		[0, 0],
		[10, 0],
		[-5, -6],
		[5, -6],
		[0, -12]
	])
		d += `<circle cx="${x + dx}" cy="${y - 3 + dy}" r="4.2" fill="#7f5f33"/><circle cx="${x + dx}" cy="${y - 3 + dy}" r="2.6" fill="#e3cc98"/>`;
	return d;
}

function saegebock(x, y) {
	return (
		`<path d="M${x - 14} ${y}l14 -16M${x} ${y}l-14 -16M${x + 22} ${y}l14 -16M${x + 36} ${y}l-14 -16" stroke="#7f5f33" stroke-width="2.4" stroke-linecap="round"/>` +
		`<rect x="${x - 20}" y="${y - 19}" width="64" height="7" rx="3.5" fill="#9a7744"/><ellipse cx="${x + 44}" cy="${y - 15.5}" rx="2.4" ry="3.5" fill="#e3cc98"/>`
	);
}

function kessel(x, y) {
	return (
		`<path d="M${x - 9} ${y - 12}h18v7a7 7 0 0 1 -7 7h-4a7 7 0 0 1 -7 -7z" fill="#3a3a3a"/><path d="M${x - 10} ${y - 13}h20v2.4h-20z" fill="#5a5a5a"/>` +
		`<path d="M${x - 9} ${y - 12}q9 -10 18 0" fill="none" stroke="#5a5a5a" stroke-width="1.2"/>` +
		`<path d="M${x - 3} ${y - 16}c-3 -5 3 -7 0 -12M${x + 3} ${y - 15}c-3 -5 3 -7 0 -12" fill="none" stroke="#f3f7f6" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`
	);
}

function korb(x, y) {
	return (
		`<path d="M${x - 9} ${y}l-2 -9h22l-2 9z" fill="#c9a26a"/><path d="M${x - 10} ${y - 5}h20" stroke="#a8814f" stroke-width="1"/>` +
		`<path d="M${x - 8} ${y - 9}q8 -10 16 0" fill="none" stroke="#8a6440" stroke-width="1.8"/>` +
		`<circle cx="${x - 4}" cy="${y - 10}" r="2.6" fill="#e2483a"/><circle cx="${x + 2}" cy="${y - 11}" r="2.6" fill="#8fbf3a"/>`
	);
}

function rucksackAmBoden(x, y, f = '#3f7a4a') {
	return `<ellipse cx="${x}" cy="${y + 1}" rx="7" ry="1.6" fill="#1d2a1a" opacity=".14"/><path d="M${x - 6} ${y}v-9q0 -4 6 -4q6 0 6 4v9z" fill="${f}"/><path d="M${x - 6} ${y - 5}h12" stroke="${ton(f, 0.75)}" stroke-width="1.2"/>`;
}

function tor(x, y, r) {
	return `<path d="M${x} ${y}v-16h${r * 16}v16" fill="none" stroke="#f4f1ea" stroke-width="2"/><path d="M${x} ${y - 16}l${r * 16} 16M${x + r * 5} ${y - 16}v16M${x + r * 10} ${y - 16}v16" stroke="#f4f1ea" stroke-width=".7" opacity=".7"/>`;
}

function staffelei(x, y) {
	return (
		`<path d="M${x - 8} ${y}l8 -34l8 34M${x} ${y - 34}l3 34" stroke="#7f5f33" stroke-width="2" stroke-linecap="round" fill="none"/>` +
		`<rect x="${x - 10}" y="${y - 32}" width="20" height="16" fill="#f4f1ea"/><path d="M${x - 8} ${y - 19}l6 -7l4 4l3 -3l3 6z" fill="#3f8a4a"/><circle cx="${x + 5}" cy="${y - 27}" r="2.4" fill="#f2c14e"/>`
	);
}

function fernrohrStativ(x, y) {
	return (
		`<path d="M${x - 9} ${y}l9 -22l9 22M${x} ${y - 22}v22" stroke="#4a4a4a" stroke-width="1.6" fill="none"/>` +
		`<path d="M${x - 12} ${y - 18}l24 -12" stroke="#2f3b45" stroke-width="5" stroke-linecap="round"/><path d="M${x + 8} ${y - 28}l6 -3" stroke="#e9b949" stroke-width="6" stroke-linecap="round"/>`
	);
}

const zzz = (x, y, s = 1) =>
	[0, 1, 2]
		.map((i) => {
			const g = (3 + i * 1.6) * s;
			const xx = x + i * 6 * s;
			const yy = y - i * 8 * s;
			return `<path d="M${r1(xx)} ${r1(yy - g)}h${r1(g)}l${r1(-g)} ${r1(g)}h${r1(g)}" fill="none" stroke="#f4f1ea" stroke-width="${r1(1.2 * s)}" stroke-linejoin="round" opacity="${0.9 - i * 0.2}"/>`;
		})
		.join('');

const note = (x, y, f = '#3a3326') =>
	`<path d="M${x} ${y}v-9l6 -2v9" fill="none" stroke="${f}" stroke-width="1.2"/><ellipse cx="${x - 1.6}" cy="${y}" rx="2" ry="1.5" fill="${f}"/><ellipse cx="${x + 4.4}" cy="${y - 2}" rx="2" ry="1.5" fill="${f}"/>`;

function schmetterling(x, y, f) {
	return `<path d="M${x} ${y}c-5 -6 -9 -2 -6 2c-3 3 1 6 6 -2zM${x} ${y}c5 -6 9 -2 6 2c3 3 -1 6 -6 -2z" fill="${f}"/><path d="M${x} ${y - 3}v6" stroke="#3a3326" stroke-width="1"/>`;
}

/** Decke über den Schultern einer sitzenden Figur. */
function umhang(f, s, farbe) {
	const [sx, sy] = f.schulter;
	const [hx, hy] = f.huefte;
	return `<path d="M${r1(sx - 3.4 * s)} ${r1(sy - 0.4 * s)}q${r1(3.4 * s)} ${r1(-2 * s)} ${r1(6.8 * s)} 0l${r1(0.8 * s)} ${r1(hy - sy + 0.6 * s)}h${r1(-8.4 * s)}z" fill="${farbe}"/><path d="M${r1(sx - 3.6 * s)} ${r1(hy - 1.2 * s)}h${r1(8 * s)}" stroke="${ton(farbe, 1.3)}" stroke-width="${r1(0.5 * s)}" opacity=".7"/>`;
}

function gitarre(f, s, r) {
	const [hx, hy] = f.huefte;
	const bx = hx + r * 2.6 * s;
	const by = hy - 2.2 * s;
	const [nx, ny] = f.hand[0];
	return (
		`<path d="M${r1(bx)} ${r1(by)}L${r1(nx + r * 1.4 * s)} ${r1(ny - 1.6 * s)}" stroke="#5a3b20" stroke-width="${r1(0.8 * s)}" stroke-linecap="round"/>` +
		`<ellipse cx="${r1(bx)}" cy="${r1(by)}" rx="${r1(2.8 * s)}" ry="${r1(2.2 * s)}" transform="rotate(${r * -24} ${r1(bx)} ${r1(by)})" fill="#c98a3a"/>` +
		`<circle cx="${r1(bx + r * 0.6 * s)}" cy="${r1(by - 0.3 * s)}" r="${r1(0.7 * s)}" fill="#3a2a1e"/>` +
		`<circle cx="${r1(f.hand[1][0])}" cy="${r1(f.hand[1][1])}" r="${r1(0.82 * s)}" fill="${f.haut ?? HAUT[1]}"/>`
	);
}

/* ── Licht (über dem Ton) ── */
const LICHT_DEFS =
	'<radialGradient id="schein" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd77a" stop-opacity=".6"/><stop offset="1" stop-color="#ffd77a" stop-opacity="0"/></radialGradient>' +
	'<linearGradient id="kegelR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff6d0" stop-opacity=".55"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></linearGradient>' +
	'<linearGradient id="kegelL" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff6d0" stop-opacity=".55"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></linearGradient>';
const schein = (x, y, r) =>
	`<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="url(#schein)"/>`;
function kegel(h, s, r, laenge = 90, senkung = 26) {
	const x0 = h[0] + r * 2.2 * s;
	const y0 = h[1] - 0.6 * s;
	return (
		`<path d="M${r1(x0)} ${r1(y0)}L${r1(x0 + r * laenge)} ${r1(y0 + senkung - 16)}L${r1(x0 + r * laenge)} ${r1(y0 + senkung + 16)}Z" fill="url(#${r === 1 ? 'kegelR' : 'kegelL'})"/>` +
		schein(x0, y0, 8) +
		`<circle cx="${r1(x0)}" cy="${r1(y0)}" r="${r1(0.8 * s)}" fill="#fffbe6"/>`
	);
}
const laternenLicht = (h, s, r, f = '#ffe7a0') => {
	const cx = h[0] + r * 3 * s;
	const cy = h[1] - 0.4 * s;
	return (
		schein(cx, cy, 22) +
		`<rect x="${r1(cx - 1.2 * s)}" y="${r1(cy - 1.4 * s)}" width="${r1(2.4 * s)}" height="${r1(2.8 * s)}" rx="${r1(0.5 * s)}" fill="${f}"/>`
	);
};

/* ════════════════ Szenen ════════════════ */
// Plätze links und rechts vom Feuer (frei in allen Welten)
let L = M - 196;
const R = M + 156;
let T = M - 200;
// Masten im Lagerbild (Klar M − 200, Alm M − 168, Kirchenjahr M − 210, Hofkirchen M − 230)
// dürfen nicht in die Gruppen fallen (L − 40 … L + 60, Tisch T ± 52).
const ZONEN = {
	klar: { L: M - 272, T: M - 272 },
	alm: { L: M - 240, T: M - 232 },
	kirchenjahr: { L: M - 276, T: M - 270 },
	hofkirchen: { L: M - 176, T: M - 296 }
};
// Tauziehen ist breit: wo links ein Mast steht, findet es rechts statt.
const TAU = { klar: M + 168, alm: M + 152, kirchenjahr: M + 160, hofkirchen: M + 172 };

const SZENEN = [
	/* ── Morgen ── */
	{
		id: 'fruehstueck',
		zeit: 'morgen',
		zeichne({ kind, leitung, sitze }) {
			const hinten =
				steht(T - 14, BODEN - 6, 1, 'halten', kind(), { vorne: DING.teller }) +
				steht(T + 18, BODEN - 8, -1, 'halten', leitung(), { vorne: DING.kanne }, GROSS);
			return (
				hinten +
				tisch(T, BODEN) +
				hocker(T - 44, BODEN - 7) +
				hocker(T + 44, BODEN - 7) +
				sitzt([T - 44, BODEN - 7, 1], 'sitzenHalten', kind(), { vorne: DING.tasse }) +
				sitzt([T + 44, BODEN - 7, -1], 'sitzenHalten', kind(), { vorne: DING.teller }) +
				sitzt(sitze.links[1], 'sitzenHalten', kind({ muetze: '#c0392b' }), { vorne: DING.tasse }) +
				schmetterling(M + 120, 214, '#f2c14e')
			);
		}
	},
	{
		id: 'verschlafen',
		zeit: 'morgen',
		zeichne({ kind, leitung, sitze }) {
			return (
				schlafsack(M - 290, LIEGT, KIND, 1, '#2f6b8f', kind()) +
				zzz(M - 246, 236, 0.9) +
				schlafsack(M - 236, LIEGT, KIND, 1, '#c0501a', kind(), true) +
				schlafsack(M + 120, LIEGT, KIND, -1, '#3f7a4a', kind()) +
				zzz(M + 78, 238, 0.9) +
				sitzt(sitze.links[0], 'sitzenHalten', leitung(), { vorne: DING.tasse }, GROSS) +
				steht(R + 48, BODEN, -1, 'strecken', kind())
			);
		}
	},
	{
		id: 'zaehneputzen',
		zeit: 'morgen',
		zeichne({ kind, leitung }) {
			return (
				waschtisch(L + 8, BODEN - 4) +
				steht(L - 30, BODEN, 1, 'zaehne', kind(), { vorne: DING.zahnbuerste }) +
				steht(L + 46, BODEN + 2, -1, 'halten', kind(), { vorne: DING.handtuch }) +
				steht(R - 10, BODEN, -1, 'gehen', kind(), { vorne: DING.handtuch }) +
				steht(R + 34, BODEN - 2, -1, 'zaehne', kind(), { vorne: DING.zahnbuerste }) +
				steht(R + 80, BODEN, -1, 'warten', leitung(), {}, GROSS)
			);
		}
	},
	{
		id: 'gymnastik',
		zeit: 'morgen',
		zeichne({ kind, leitung }) {
			return (
				steht(R + 86, BODEN - 2, -1, 'armeHoch', leitung(), {}, GROSS) +
				steht(R - 64, BODEN + 2, 1, 'strecken', kind()) +
				steht(R - 22, BODEN, 1, 'armeHoch', kind()) +
				steht(R + 20, BODEN + 3, 1, 'strecken', kind()) +
				steht(L + 20, BODEN, 1, 'armeHoch', kind()) +
				steht(L - 24, BODEN + 2, 1, 'strecken', kind())
			);
		}
	},
	{
		id: 'fahne',
		zeit: 'morgen',
		nur: { zelt: M - 120, klar: M - 200 },
		zeichne({ kind, leitung, welt }) {
			const mast = this.nur[welt];
			const fuehrer = figur(mast + 14, BODEN - 4, GROSS, -1, POSE.zeigenHoch, leitung());
			return (
				fussSchatten(mast + 14, BODEN - 4, GROSS) +
				fuehrer.svg +
				`<path d="M${mast + 1} 100L${r1(fuehrer.hand[0][0])} ${r1(fuehrer.hand[0][1])}" stroke="#f4f1ea" stroke-width=".8"/>` +
				steht(mast - 44, BODEN, 1, 'stehen', kind()) +
				steht(mast - 80, BODEN + 2, 1, 'winken', kind()) +
				steht(mast + 60, BODEN + 2, -1, 'stehen', kind()) +
				steht(mast + 96, BODEN, -1, 'zeigenHoch', kind())
			);
		}
	},

	/* ── Vormittag ── */
	{
		id: 'aufbruch',
		zeit: 'vormittag',
		zeichne({ kind, leitung }) {
			const farben = ['#3f7a4a', '#c0501a', '#2f6b8f', '#7a4bc0', '#e2483a'];
			let d = steht(M - 300, BODEN - 2, -1, 'zeigen', leitung({ rucksack: '#3a5a40' }), {}, GROSS);
			[M - 252, M - 210, M - 168, M - 126, M - 84].forEach((x, i) => {
				d += steht(
					x,
					BODEN + (i % 2 ? 2 : -1),
					-1,
					i % 2 ? 'gehen2' : 'gehen',
					kind({ rucksack: farben[i], ...(i % 2 ? { isomatte: '#e98a3a' } : {}) }),
					i === 1 || i === 4 ? { vorne: DING.stock } : {}
				);
			});
			return d;
		}
	},
	{
		id: 'fangen',
		zeit: 'vormittag',
		zeichne({ kind, leitung, sitze }) {
			return (
				steht(L - 30, BODEN + 2, 1, 'fangen', kind()) +
				steht(L + 34, BODEN, 1, 'laufen', kind()) +
				steht(R - 34, BODEN + 3, 1, 'laufen2', kind()) +
				steht(R + 40, BODEN, 1, 'laufen', kind()) +
				sitzt(sitze.rechts[0], 'sitzenZurueck', leitung(), {}, GROSS) +
				schmetterling(M - 120, 210, '#f28c8c')
			);
		}
	},
	{
		id: 'holz',
		zeit: 'vormittag',
		zeichne({ kind, leitung }) {
			return (
				saegebock(L, BODEN) +
				steht(
					L - 30,
					BODEN,
					1,
					'halten',
					leitung(),
					{
						vorne: (h, s, r) =>
							`<path d="M${r1(h[0])} ${r1(h[1])}l${r * 22} 6" stroke="#9aa2a8" stroke-width="3"/><path d="M${r1(h[0] - r * 3)} ${r1(h[1])}h${r * 5}" stroke="#7f5f33" stroke-width="3" stroke-linecap="round"/>`
					},
					GROSS
				) +
				holzstapel(R - 50, BODEN + 2) +
				steht(R + 6, BODEN, -1, 'tragen', kind(), { vorne: DING.holz }) +
				steht(R + 56, BODEN + 2, 1, 'buecken', kind()) +
				steht(L + 56, BODEN + 3, -1, 'tragen', kind(), { vorne: DING.holz })
			);
		}
	},
	{
		id: 'basteln',
		zeit: 'vormittag',
		zeichne({ kind, leitung }) {
			return (
				steht(T + 4, BODEN - 7, -1, 'zeigen', leitung(), {}, GROSS) +
				tisch(T, BODEN, 'basteln') +
				hocker(T - 44, BODEN - 7) +
				hocker(T + 44, BODEN - 7) +
				sitzt([T - 44, BODEN - 7, 1], 'sitzenHalten', kind(), { vorne: DING.pinsel }) +
				sitzt([T + 44, BODEN - 7, -1], 'sitzenHalten', kind(), { vorne: DING.buch }) +
				staffelei(R + 10, BODEN) +
				steht(R + 40, BODEN + 1, -1, 'halten', kind(), { vorne: DING.pinsel }) +
				steht(R - 34, BODEN + 2, 1, 'halten', kind(), { vorne: DING.buch })
			);
		}
	},

	/* ── Nachmittag ── */
	{
		id: 'jause',
		zeit: 'nachmittag',
		zeichne({ kind, leitung, sitze }) {
			return (
				decke(L - 60, BODEN + 4, 96) +
				korb(L - 4, BODEN) +
				sitzt([L - 40, BODEN - 1, 1], 'schneider', kind(), { vorne: DING.teller }) +
				sitzt([L + 32, BODEN - 1, -1], 'schneider', kind(), { vorne: DING.tasse }) +
				steht(L + 4, BODEN + 4, 1, 'knien', kind()) +
				sitzt(sitze.rechts[1], 'sitzenHalten', leitung(), { vorne: DING.tasse }, GROSS) +
				steht(R + 40, BODEN, -1, 'halten', kind(), { vorne: DING.teller }) +
				schmetterling(L + 70, 214, '#7a4bc0') +
				schmetterling(R - 20, 206, '#f2c14e')
			);
		}
	},
	{
		id: 'tauziehen',
		zeit: 'nachmittag',
		zeichne({ kind, leitung, welt }) {
			const rechts = welt in TAU;
			const c = TAU[welt] ?? L + 10;
			const team = [
				figur(c - 76, BODEN, KIND, 1, POSE.ziehen, kind()),
				figur(c - 42, BODEN + 2, KIND, 1, POSE.ziehen, kind()),
				figur(c + 42, BODEN + 2, KIND, -1, POSE.ziehen, kind()),
				figur(c + 76, BODEN, KIND, -1, POSE.ziehen, kind())
			];
			const y = (team[1].hand[0][1] + team[2].hand[0][1]) / 2;
			const schiri = steht(c, BODEN - 8, 1, 'armeHoch', leitung(), {}, GROSS);
			return (
				schiri +
				team
					.map(
						(f, i) =>
							fussSchatten(
								[c - 76, c - 42, c + 42, c + 76][i],
								i === 0 || i === 3 ? BODEN : BODEN + 2,
								KIND
							) + f.svg
					)
					.join('') +
				`<path d="M${r1(team[0].hand[0][0] - 10)} ${r1(y + 1)}Q${c} ${r1(y + 5)} ${r1(team[3].hand[0][0] + 10)} ${r1(y + 1)}" fill="none" stroke="#c9a46a" stroke-width="2.2"/>` +
				`<path d="M${c} ${r1(y + 4)}l-3 8h6z" fill="#e2483a"/>` +
				(rechts
					? steht(L + 10, BODEN, 1, 'winken', kind()) +
						steht(L + 50, BODEN + 2, 1, 'armeHoch', kind())
					: steht(R + 20, BODEN, -1, 'winken', kind()) +
						steht(R + 60, BODEN + 2, -1, 'armeHoch', kind()))
			);
		}
	},
	{
		id: 'heimkehr',
		zeit: 'nachmittag',
		zeichne({ kind, leitung }) {
			const farben = ['#3f7a4a', '#c0501a', '#2f6b8f', '#7a4bc0'];
			let d = '';
			[R - 70, R - 26, R + 18, R + 62].forEach((x, i) => {
				d += steht(
					x,
					BODEN + (i % 2 ? 2 : -1),
					1,
					i % 2 ? 'gehen2' : 'gehen',
					kind({ rucksack: farben[i] }),
					i === 2 ? { vorne: DING.stock } : {}
				);
			});
			d += steht(R + 108, BODEN - 1, 1, 'gehen', leitung({ rucksack: '#3a5a40' }), {}, GROSS);
			d +=
				rucksackAmBoden(L + 26, BODEN + 3, '#e98a3a') +
				sitzt([L - 4, BODEN - 1, 1], 'schneider', kind(), { vorne: DING.tasse });
			return d;
		}
	},
	{
		id: 'ballspiel',
		zeit: 'nachmittag',
		zeichne({ kind, leitung }) {
			return (
				tor(L - 70, BODEN + 2, 1) +
				tor(R + 96, BODEN + 2, -1) +
				steht(L - 46, BODEN, 1, 'fangen', kind()) +
				steht(L + 20, BODEN + 2, 1, 'laufen', kind()) +
				steht(R - 40, BODEN + 3, -1, 'laufen2', kind()) +
				steht(R + 70, BODEN, -1, 'fangen', kind()) +
				DING.ball([R - 2, BODEN - 22], KIND) +
				steht(R + 20, BODEN - 4, -1, 'zeigenHoch', leitung(), {}, GROSS)
			);
		}
	},
	{
		id: 'schnitzen',
		zeit: 'nachmittag',
		zeichne({ kind, leitung, sitze }) {
			let spaene = '';
			for (const [x, y] of [
				[FX - 70, 262],
				[FX - 50, 260],
				[FX + 40, 262],
				[FX + 62, 261]
			])
				spaene += `<path d="M${x} ${y}q2 -3 4 0q2 3 4 0" fill="none" stroke="#e3cc98" stroke-width="1.2"/>`;
			return (
				sitzt(sitze.links[0], 'sitzenHalten', kind(), { vorne: DING.schnitzen }) +
				sitzt(sitze.links[1], 'sitzenHalten', kind(), { vorne: DING.schnitzen }) +
				sitzt(sitze.rechts[0], 'sitzenHalten', kind(), { vorne: DING.schnitzen }) +
				spaene +
				steht(L + 10, BODEN, 1, 'halten', leitung(), { vorne: DING.schnitzen }, GROSS) +
				steht(R + 20, BODEN + 2, -1, 'halten', kind(), { vorne: DING.stock })
			);
		}
	},

	/* ── Abend ── */
	{
		id: 'essen',
		zeit: 'abend',
		zeichne({ kind, leitung, sitze }) {
			return (
				[...sitze.links, ...sitze.rechts]
					.map((s) => sitzt(s, 'sitzenHalten', kind(), { vorne: DING.schuessel }))
					.join('') +
				kessel(L + 44, BODEN + 2) +
				steht(L + 16, BODEN, 1, 'halten', leitung(), { vorne: DING.schoepfer }, GROSS) +
				steht(R + 30, BODEN, -1, 'halten', kind(), { vorne: DING.schuessel })
			);
		}
	},
	{
		id: 'stockbrot',
		zeit: 'abend',
		zeichne({ kind, leitung, sitze }) {
			return (
				[...sitze.links, ...sitze.rechts]
					.map((s) => sitzt(s, 'sitzenStock', kind(), { vorne: zumFeuer }))
					.join('') +
				steht(L, BODEN, 1, 'halten', kind(), { vorne: DING.schuessel }) +
				steht(R + 24, BODEN, -1, 'halten', leitung(), { vorne: DING.tasse }, GROSS)
			);
		}
	},
	{
		id: 'gitarre',
		zeit: 'abend',
		zeichne({ kind, leitung, sitze }) {
			const k = leitung();
			const f = figur(sitze.rechts[0][0], sitze.rechts[0][1], GROSS, -1, POSE.sitzenGitarre, k);
			return (
				sitzt(sitze.links[0], 'sitzen', kind()) +
				sitzt(sitze.links[1], 'sitzen', kind()) +
				sitzt(sitze.rechts[1], 'sitzen', kind()) +
				f.svg +
				gitarre({ ...f, haut: k.haut }, GROSS, -1) +
				sitzt([L, BODEN + 1, 1], 'schneider', kind()) +
				sitzt([R + 20, BODEN + 1, -1], 'schneider', kind()) +
				note(FX - 30, 196) +
				note(FX + 14, 184) +
				note(FX + 50, 200)
			);
		}
	},
	{
		id: 'geschichte',
		zeit: 'abend',
		zeichne({ kind, leitung, sitze, z }) {
			let d = '';
			[...sitze.links, ...sitze.rechts.slice(1)].forEach((s, i) => {
				const k = kind();
				const f = figur(s[0], s[1], KIND, s[2], POSE[i === 1 ? 'sitzenZurueck' : 'sitzen'], k);
				d += f.svg + (i !== 1 ? umhang(f, KIND, ['#8a5a2e', '#3f6b8f', '#7a4bc0'][i % 3]) : '');
			});
			return (
				d +
				steht(R - 20, BODEN, -1, 'zeigen', leitung(), { vorne: DING.buch }, GROSS) +
				sitzt([L, BODEN + 1, 1], 'schneider', kind())
			);
		}
	},
	{
		id: 'abwasch',
		zeit: 'abend',
		zeichne({ kind, leitung, sitze }) {
			const stapel = `<path d="M${R + 40} ${BODEN}v-3h16v3zM${R + 41} ${BODEN - 3}v-3h14v3zM${R + 42} ${BODEN - 6}v-3h12v3z" fill="#f4f1ea"/>`;
			return (
				waschtisch(L + 8, BODEN - 4) +
				steht(L - 30, BODEN, 1, 'buecken', kind()) +
				steht(L + 46, BODEN + 2, -1, 'halten', kind(), { vorne: DING.teller }) +
				stapel +
				steht(R + 14, BODEN, 1, 'halten', leitung(), { vorne: DING.handtuch }, GROSS) +
				sitzt(sitze.links[0], 'sitzenHalten', kind(), { vorne: DING.tasse }) +
				sitzt(sitze.rechts[1], 'sitzenHalten', kind(), { vorne: DING.tasse })
			);
		}
	},

	/* ── Nacht ── */
	{
		id: 'schlafen',
		zeit: 'nacht',
		zeichne({ kind }) {
			return (
				schlafsack(M - 300, LIEGT, KIND, 1, '#2f6b8f', kind()) +
				schlafsack(M - 246, LIEGT + 1, KIND, 1, '#7a4bc0', kind()) +
				zzz(M - 206, 236, 0.9) +
				schlafsack(M + 104, LIEGT + 1, KIND, -1, '#3f7a4a', kind()) +
				schlafsack(M + 156, LIEGT, KIND, -1, '#c0501a', kind()) +
				zzz(M + 62, 238, 0.9)
			);
		}
	},
	{
		id: 'sterne',
		zeit: 'nacht',
		zeichne({ kind, leitung }) {
			return (
				decke(L - 76, LIEGT + 2, 120, '#3f6b8f', '#9fc3dd') +
				liegen(L - 66, LIEGT - 2, KIND, 1, kind()) +
				liegen(L - 12, LIEGT, KIND, 1, kind(), true) +
				fernrohrStativ(R + 30, BODEN) +
				steht(R + 8, BODEN, 1, 'buecken', leitung(), {}, GROSS) +
				steht(R + 66, BODEN + 2, -1, 'zeigenHoch', kind())
			);
		},
		licht: () => ''
	},
	{
		id: 'nachtwanderung',
		zeit: 'nacht',
		lampen: [],
		zeichne({ kind, leitung }) {
			const leute = [
				[R + 74, -1, 'gehen', true, true],
				[R + 30, -1, 'gehen2', false, false],
				[R - 14, -1, 'gehen', true, false],
				[R - 58, -1, 'gehen2', false, false],
				[R - 104, -1, 'gehen', true, false]
			];
			let d = '';
			this.lampen = [];
			for (const [x, r, pose, lampe, gross] of leute) {
				const k = gross
					? leitung()
					: kind({ muetze: ['#c0392b', '#2f6b8f', '#3f8a4a'][Math.floor(x) % 3] });
				const s = gross ? GROSS : KIND;
				const p = lampe ? { ...POSE[pose], arm: [[56, 66], POSE[pose].arm[1]] } : POSE[pose];
				const f = figur(x, BODEN, s, r, p, k, lampe ? { vorne: DING.taschenlampe } : {});
				d += fussSchatten(x, BODEN, s) + f.svg;
				if (lampe) this.lampen.push([f.hand[0], s, r]);
			}
			return d;
		},
		licht() {
			return this.lampen.map(([h, s, r]) => kegel(h, s, r, 84, 12)).join('');
		}
	},
	{
		id: 'wache',
		zeit: 'nacht',
		zeichne({ kind, leitung, sitze }) {
			const k = leitung();
			const f = figur(sitze.links[1][0], sitze.links[1][1], GROSS, 1, POSE.sitzenHalten, k, {
				vorne: DING.tasse
			});
			return (
				f.svg +
				umhang(f, GROSS, '#7a3a2a') +
				schlafsack(M + 96, LIEGT, KIND, -1, '#2f6b8f', kind(), true) +
				schlafsack(M + 150, LIEGT + 1, KIND, -1, '#c0501a', kind()) +
				zzz(M + 110, 238, 0.9) +
				schlafsack(M - 280, LIEGT, KIND, 1, '#3f7a4a', kind()) +
				zzz(M - 236, 236, 0.9)
			);
		}
	},
	{
		id: 'grusel',
		zeit: 'nacht',
		kopf: null,
		zeichne({ kind, leitung, sitze }) {
			const k = leitung();
			const p = {
				...POSE.halten,
				arm: [
					[40, 160],
					[10, 70]
				]
			};
			const f = figur(R - 14, BODEN, GROSS, -1, p, k, {
				vorne: (h, s) =>
					`<path d="M${r1(h[0])} ${r1(h[1] + 1.4 * s)}v${r1(-2.4 * s)}" stroke="#2f3b45" stroke-width="${r1(0.9 * s)}" stroke-linecap="round"/>`
			});
			this.kopf = [f.kopf, f.hand[0]];
			const angst = {
				rumpf: -12,
				bein: [
					[80, 10],
					[86, 2]
				],
				arm: [
					[150, 200],
					[140, 190]
				],
				sitzt: true
			};
			return (
				fussSchatten(R - 14, BODEN, GROSS) +
				f.svg +
				sitzt(sitze.links[0], 'sitzen', kind()) +
				figur(sitze.links[1][0], sitze.links[1][1], KIND, 1, angst, kind()).svg +
				sitzt(sitze.rechts[0], 'sitzenZurueck', kind()) +
				sitzt([L, BODEN + 1, 1], 'schneider', kind())
			);
		},
		licht() {
			const [[kx, ky], h] = this.kopf;
			return (
				schein(kx, ky + 3, 26) +
				schein(h[0], h[1] - 2, 8) +
				`<circle cx="${r1(h[0])}" cy="${r1(h[1] - 3)}" r="1.6" fill="#fffbe6"/>`
			);
		}
	},

	/* ── Eigene Szenen je Welt ── */
	{
		id: 'kajak',
		zeit: 'vormittag',
		nur: { klar: true },
		zeichne({ kind, leitung }) {
			return (
				steht(M + 270, BODEN, 1, 'halten', kind(), { vorne: DING.paddel }) +
				steht(M + 404, BODEN, -1, 'zeigen', kind()) +
				steht(R - 20, BODEN - 1, 1, 'zeigen', leitung(), {}, GROSS) +
				steht(R + 30, BODEN + 2, 1, 'gehen', kind(), { vorne: DING.paddel })
			);
		}
	},
	{
		id: 'baden',
		zeit: 'nachmittag',
		nur: { klar: true },
		zeichne({ kind, leitung }) {
			const reifen = (x, y, f) =>
				`<ellipse cx="${x}" cy="${y}" rx="11" ry="3.6" fill="none" stroke="${f}" stroke-width="3.6"/>`;
			const matte = (h, s, r) =>
				`<rect x="${r1(h[0] - 18)}" y="${r1(h[1] - 5)}" width="36" height="6" rx="3" fill="#ffd23f"/><path d="M${r1(h[0] - 14)} ${r1(h[1] - 2)}h28" stroke="#f2a33a" stroke-width="1"/>`;
			return (
				steht(L - 30, BODEN, -1, 'gehen', kind(), { vorne: DING.handtuch }) +
				steht(L + 12, BODEN + 2, -1, 'gehen2', kind()) +
				reifen(L + 12, BODEN - 17, '#e2483a') +
				steht(L + 56, BODEN, -1, 'tragen', kind(), { vorne: matte }) +
				steht(R + 10, BODEN, -1, 'gehen', leitung(), { vorne: DING.handtuch }, GROSS) +
				decke(R + 30, BODEN + 4, 50, '#3fa7a0', '#ffffff')
			);
		}
	},
	{
		id: 'baumhaus',
		zeit: 'vormittag',
		nur: { bento: true },
		zeichne({ kind, leitung }) {
			const ex = M + 110;
			const ey = 236;
			const py = ey - 122;
			const klettern = {
				rumpf: -4,
				bein: [
					[40, 0],
					[-6, -30]
				],
				arm: [
					[150, 170],
					[170, 190]
				]
			};
			return (
				figur(ex - 64, py, KIND, -1, POSE.winken, kind()).svg +
				figur(ex - 89, ey - 46, KIND, 1, klettern, kind()).svg +
				figur(ex + 122, ey - 34, KIND, -1, POSE.sitzen, kind()).svg +
				steht(ex + 150, BODEN, -1, 'zeigen', kind()) +
				steht(L + 30, BODEN, 1, 'zeigenHoch', leitung(), {}, GROSS)
			);
		}
	},
	{
		id: 'schatzsuche',
		zeit: 'vormittag',
		nur: { abenteuer: true },
		zeichne({ kind, leitung }) {
			const x = L + 6;
			return (
				`<path d="M${x - 8} ${BODEN - 2}l16 6M${x - 8} ${BODEN + 4}l16 -6" stroke="#b4521d" stroke-width="3" stroke-linecap="round"/>` +
				`<path d="M${x + 12} ${BODEN + 3}q8 -12 18 0z" fill="#7a5a32"/>` +
				steht(x - 26, BODEN, 1, 'graben', kind(), { vorne: DING.spaten }) +
				steht(x + 44, BODEN + 2, -1, 'halten', kind(), { vorne: DING.karte }) +
				figur(M + 300, 226, KIND, 1, POSE.zeigen, kind(), { vorne: DING.fernrohr }).svg +
				steht(R, BODEN, -1, 'warten', leitung(), {}, GROSS)
			);
		}
	},
	{
		id: 'kuehe',
		zeit: 'vormittag',
		nur: { alm: true },
		zeichne({ kind, leitung }) {
			return (
				steht(M + 290, 248, 1, 'zeigen', kind()) +
				steht(M + 256, 250, 1, 'halten', leitung(), { vorne: DING.kanne }, GROSS) +
				steht(L - 20, BODEN, -1, 'gehen', kind({ rucksack: '#c0392b' }), { vorne: DING.stock }) +
				steht(L + 24, BODEN + 2, -1, 'gehen2', kind({ rucksack: '#2f6b8f' }))
			);
		}
	},
	{
		id: 'almjause',
		zeit: 'nachmittag',
		nur: { alm: true },
		zeichne({ kind, leitung }) {
			const milch = (h, s, r) =>
				`<path d="M${r1(h[0] - 0.8 * s)} ${r1(h[1] - 2.4 * s)}h${r1(1.6 * s)}v${r1(2.4 * s)}h${r1(-1.6 * s)}z" fill="#ffffff"/>`;
			return (
				sitzt([M + 96, 216, 1], 'sitzenHalten', kind(), { vorne: milch }) +
				sitzt([M + 120, 216, 1], 'sitzenHalten', kind(), { vorne: DING.teller }) +
				sitzt([M + 140, 216, -1], 'sitzenHalten', kind(), { vorne: milch }) +
				steht(
					M + 176,
					224,
					-1,
					'halten',
					leitung({ kappe: '#3a5a40' }),
					{ vorne: DING.kanne },
					GROSS
				) +
				steht(L, BODEN, 1, 'halten', kind(), { vorne: DING.teller })
			);
		}
	},
	{
		id: 'pfarrfest',
		zeit: 'nachmittag',
		nur: { hofkirchen: true },
		zeichne({ kind, leitung }) {
			const kuchen = (h, s, r) => DING.teller(h, s, r).replace('#d98a3a', '#8a4a1e');
			const tischX = FX + 80;
			const tischY = FY - 6;
			return (
				sitzt(
					[FX + 50, FY + 4, 1],
					'sitzenHalten',
					leitung({ haar: HAAR.grau }),
					{ vorne: kuchen },
					GROSS
				) +
				sitzt([FX + 112, FY + 4, -1], 'sitzenHalten', leitung(), { vorne: DING.tasse }, GROSS) +
				`<path d="M${tischX - 10} ${tischY}v-5h20v5z" fill="#f4f1ea"/><path d="M${tischX - 8} ${tischY - 5}h16v-5h-16z" fill="#8a4a1e"/><path d="M${tischX - 8} ${tischY - 10}h16v-2h-16z" fill="#f4f1ea"/>` +
				steht(R + 40, BODEN, -1, 'halten', kind(), { vorne: kuchen }) +
				steht(L, BODEN, 1, 'laufen', kind()) +
				steht(L + 50, BODEN + 2, 1, 'fangen', kind())
			);
		}
	},
	{
		id: 'drachen',
		zeit: 'nachmittag',
		nur: { wiese: true, wald: true },
		zeichne({ kind, leitung }) {
			const f = figur(L - 10, BODEN, KIND, 1, POSE.zeigenHoch, kind());
			const kx = L + 110;
			const ky = 22;
			return (
				fussSchatten(L - 10, BODEN, KIND) +
				f.svg +
				`<path d="M${r1(f.hand[0][0])} ${r1(f.hand[0][1])}Q${L + 60} 150 ${kx} ${ky + 50}" fill="none" stroke="#6e5232" stroke-width="1" opacity=".75"/>` +
				`<path d="M${kx} ${ky}l16 22l-16 28l-16 -28z" fill="#ffd23f"/><path d="M${kx} ${ky}l16 22h-32z" fill="#d63d72"/><path d="M${kx} ${ky}v50M${kx - 16} ${ky + 22}h32" stroke="#7a4bc0" stroke-width="1.2"/>` +
				`<path d="M${kx} ${ky + 50}q-6 10 2 18t0 18" fill="none" stroke="#7a4bc0" stroke-width="1.2"/><path d="M${kx - 2} ${ky + 60}l-5 3l5 3zM${kx + 2} ${ky + 76}l5 3l-5 3z" fill="#ff8a3d"/>` +
				steht(L + 40, BODEN + 2, 1, 'laufen', kind()) +
				steht(R + 20, BODEN, -1, 'zeigenHoch', leitung(), {}, GROSS)
			);
		}
	},
	{
		id: 'schaukel',
		zeit: 'vormittag',
		nur: { wiese: true },
		zeichne({ kind, leitung }) {
			const bx = M + 150;
			const by = 232;
			return (
				figur(bx + 62, by - 30, KIND, -1, POSE.sitzen, kind()).svg +
				steht(bx + 96, BODEN - 6, -1, 'zeigen', kind()) +
				steht(L, BODEN, 1, 'laufen', kind()) +
				steht(L + 50, BODEN + 2, -1, 'winken', leitung(), {}, GROSS)
			);
		}
	},
	{
		id: 'kanu',
		zeit: 'nachmittag',
		nur: { zelt: true },
		zeichne({ kind, leitung }) {
			return (
				steht(M + 256, BODEN + 2, 1, 'knien', kind(), { vorne: DING.pinsel }) +
				steht(M + 392, BODEN, -1, 'halten', kind(), { vorne: DING.paddel }) +
				steht(R + 10, BODEN, 1, 'zeigen', leitung(), {}, GROSS) +
				steht(L, BODEN, 1, 'tragen', kind(), { vorne: DING.holz })
			);
		}
	},
	{
		id: 'laternen',
		zeit: 'abend',
		nur: { kirchenjahr: true },
		lampen: [],
		zeichne({ kind, leitung }) {
			const farben = ['#f2c14e', '#e98aa6', '#9fd3d8', '#f28c3a', '#c9a8ef'];
			this.lampen = [];
			let d = steht(M - 330, BODEN - 2, -1, 'gehen', leitung(), {}, GROSS);
			[M - 290, M - 248, M - 206, M - 164, M - 122].forEach((x, i) => {
				const f = figur(
					x,
					BODEN + (i % 2 ? 2 : 0),
					KIND,
					-1,
					{ ...POSE[i % 2 ? 'gehen2' : 'gehen'], arm: [[50, 40], POSE.gehen.arm[1]] },
					kind(),
					{ vorne: (h, s, r) => DING.laterne(h, s, r, farben[i]) }
				);
				d += fussSchatten(x, BODEN + (i % 2 ? 2 : 0), KIND) + f.svg;
				this.lampen.push([f.hand[0], farben[i]]);
			});
			return d;
		},
		licht() {
			return this.lampen.map(([h]) => laternenLicht(h, KIND, -1)).join('');
		}
	}
];

/* ── Zähne putzen: Hand am Mund ── */
POSE.zaehne = {
	rumpf: 2,
	bein: [
		[4, 2],
		[-4, -2]
	],
	arm: [
		[56, 168],
		[-6, -2]
	]
};

/* ════════════════ Ausgabe ════════════════ */
const liste = {};
let dateien = 0;
for (const welt of WELTEN) {
	liste[welt] = Object.fromEntries(ZEITEN.map((z) => [z, []]));
	const ordner = join(zielBilder, welt);
	mkdirSync(ordner, { recursive: true });
	const sitze = sitzeVon(welt);
	for (const sz of SZENEN) {
		if (sz.nur && !(welt in sz.nur)) continue;
		const b = besetzung(welt, sz.id);
		L = ZONEN[welt]?.L ?? M - 196;
		T = ZONEN[welt]?.T ?? M - 200;
		const fest = sitze.stammRechts ? stamm(FX + 30, FY + 6) : '';
		const inhalt = sz.zeichne.call(sz, { ...b, sitze, welt });
		const name = `szene-${sz.zeit}-${sz.id}`;
		writeFileSync(join(ordner, `${name}.svg`), svg(300, fest + inhalt));
		dateien++;
		let licht = false;
		if (sz.licht) {
			const l = sz.licht.call(sz);
			if (l) {
				writeFileSync(join(ordner, `${name}-licht.svg`), svg(300, l, LICHT_DEFS));
				licht = true;
				dateien++;
			}
		}
		liste[welt][sz.zeit].push({ id: sz.id, licht });
	}
}

// Liste für die App (Typen für asset(), Szenen je Welt und Tageszeit)
const bilder = [];
for (const [w, zeiten] of Object.entries(liste))
	for (const [z, l] of Object.entries(zeiten))
		for (const s of l) {
			bilder.push(`${w}/szene-${z}-${s.id}.svg`);
			if (s.licht) bilder.push(`${w}/szene-${z}-${s.id}-licht.svg`);
		}
const ts =
	`// Erzeugt von tools/bildwelt/landschaft-szenen.mjs, nicht von Hand ändern.\n` +
	`import type { Tageszeit } from '#lib/tageszeit.ts';\n\n` +
	`export type SzenenWelt = ${WELTEN.map((w) => `'${w}'`).join(' | ')};\n` +
	`export type Szene = { id: string; licht: boolean };\n` +
	`export type SzenenBild = ${bilder.map((b) => `'${b}'`).join(' | ')};\n\n` +
	`export const SZENEN: Record<SzenenWelt, Record<Tageszeit, readonly Szene[]>> = ${JSON.stringify(liste)};\n`;
writeFileSync(zielListe, ts);
const zahl = Object.fromEntries(
	WELTEN.map((w) => [w, ZEITEN.map((z) => liste[w][z].length).join('/')])
);
console.log(dateien, 'Dateien', JSON.stringify(zahl));
