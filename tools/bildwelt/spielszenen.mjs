// Kindergruppen für die Spielbilder (Grafik-Runde 24.12.2026): durchsichtige
// Bilder 320 × 140, die `SpielBild.svelte` vor Raum, Wiese oder Nachthimmel legt.
// Welche Szene zu welchem Spiel gehört, steht in `apps/web/src/lib/spielszene.ts`.
//
// Aufruf aus dem Repo-Wurzelordner:  node tools/bildwelt/spielszenen.mjs [Zielordner]
//
// Die Mitte liegt bei x 160: Am Handy zeigt die Karte nur einen schmalen
// Ausschnitt um die Mitte, darum steht das Wichtigste zwischen 100 und 220.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { optimize } from 'svgo';
import { lagerfeuer, r1 } from './landschaft-kit.mjs';
import { DING, LEITENDE, POSE, figur, fussSchatten, gitarre, kindNr } from './landschaft-figuren.mjs';

const ZIEL = process.argv[2] ?? fileURLToPath(new URL('../../apps/web/static/bilder/spiele/', import.meta.url));
const S = 3.3;
const kind = kindNr;
const steh = (x, y, r, pose, i, dazu, mehr, s = S) => fussSchatten(x, y, s, 3) + figur(x, y, s, r, typeof pose === 'string' ? POSE[pose] : pose, kind(i, mehr), dazu).svg;
const sitz = (x, y, r, pose, i, dazu, mehr, s = S) => figur(x, y, s, r, typeof pose === 'string' ? POSE[pose] : pose, kind(i, mehr), dazu).svg;
const schatten = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="2.4" fill="#1d2a1a" opacity=".2"/>`;

/** Sessel mit Lehne hinter dem Kind (r = Blickrichtung), Sitzfläche bei y. */
const sessel = (x, y, r) =>
	`${schatten(x, y + 17, 12)}<path d="M${x - r * 8} ${y - 19}V${y + 17}M${x + r * 8} ${y + 1}V${y + 17}M${x - r * 8} ${y - 17}h${-r * 0.1}" stroke="#8a6535" stroke-width="2.6" stroke-linecap="round"/><path d="M${x - r * 8} ${y - 18}v9" stroke="#b98f55" stroke-width="4.4" stroke-linecap="round"/><path d="M${x - 9.5} ${y + 1}h19" stroke="#c99d64" stroke-width="3.4" stroke-linecap="round"/>`;
const aufSessel = (x, y, r, pose, i, dazu) => sessel(x, y, r) + sitz(x - r, y - 1, r, pose, i, dazu);
const tisch = (x, y, b) =>
	`${schatten(x, y + 24, b * 0.55)}<path d="M${x - b / 2 + 5} ${y}v24M${x + b / 2 - 5} ${y}v24" stroke="#7f5f33" stroke-width="3.4" stroke-linecap="round"/><path d="M${x - b / 2} ${y - 4}h${b}l3 5h${-b - 6}z" fill="#d9b073"/><path d="M${x - b / 2 - 3} ${y + 1}h${b + 6}v2.600h${-b - 6}z" fill="#a17d49"/>`;
const ball = (x, y, g = 7, f = '#d5483c') =>
	`<circle cx="${x}" cy="${y}" r="${g}" fill="${f}"/><path d="M${x - g} ${y}q${g} ${g * 0.5} ${2 * g} 0" fill="none" stroke="#fff" stroke-width="${r1(g * 0.26)}"/><path d="M${r1(x + g * 0.7)} ${r1(y - g * 0.7)}a${g} ${g} 0 0 1 ${r1(-g * 1.1)} ${r1(g * 1.6)}a${r1(g * 1.2)} ${r1(g * 1.2)} 0 0 0 ${r1(g * 1.1)} ${r1(-g * 1.6)}" fill="#2b0f0c" opacity=".2"/><path d="M${r1(x - g * 0.6)} ${r1(y - g * 0.4)}q${r1(g * 0.2)} ${r1(-g * 0.3)} ${r1(g * 0.5)} ${r1(-g * 0.35)}" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".7"/>`;
const flug = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="1 5" opacity=".9"/>`;
const huetchen = (x, y) =>
	`${schatten(x, y, 6)}<path d="M${x - 6} ${y}h12l-1-2.500h-2L${x + 1} ${y - 12}h-2L${x - 3} ${y - 2.5}h-2z" fill="#e8752c"/><path d="M${x - 2.2} ${y - 6}h4.400l.7 2h-5.800z" fill="#fff"/>`;
/** Augenbinde über dem Gesicht der Figur. */
const blind = (x, y, r, pose, i) => {
	const f = figur(x, y, S, r, POSE[pose], kind(i));
	const [kx, ky] = f.kopf;
	return `${fussSchatten(x, y, S, 3)}${f.svg}<path d="M${r1(kx - r * 8.4)} ${r1(ky - 1.6)}L${r1(kx + r * 8.8)} ${r1(ky - 2.4)}v4.600L${r1(kx - r * 8.4)} ${r1(ky + 2.6)}z" fill="#f4efe2"/><path d="M${r1(kx - r * 8)} ${r1(ky)}l${-r * 6} -2M${r1(kx - r * 8)} ${r1(ky + 1)}l${-r * 5} 4" stroke="#f4efe2" stroke-width="2.6" stroke-linecap="round"/>`;
};
const busch = (x, y, g) =>
	`${schatten(x, y, 20 * g)}<path transform="translate(${x} ${y}) scale(${g})" d="M-20 0q-6-11 4-14q0-10 10-9q7-8 14 0q10-1 9 9q9 4 3 14z" fill="#3f7a45"/><path transform="translate(${x} ${y}) scale(${g})" d="M-14-5q-1-8 6-8q2-8 9-5q6-3 8 3" fill="none" stroke="#7fb567" stroke-width="2.6" stroke-linecap="round"/>`;
const note = (x, y, f) =>
	`<path d="M${x} ${y}v-13l9-2.500v12" fill="none" stroke="${f}" stroke-width="2.2"/><ellipse cx="${x - 2.6}" cy="${y}" rx="3.2" ry="2.4" fill="${f}"/><ellipse cx="${x + 6.4}" cy="${y - 3}" rx="3.2" ry="2.4" fill="${f}"/>`;
const blase = (x, y, r, inhalt) =>
	`<path d="M${x - 11} ${y - 15}h22q6 0 6 6v5q0 6-6 6h${r > 0 ? -7 : -6}l${r * -1} 8l${r > 0 ? -7 : -5} -8h${r > 0 ? -7 : -9}q-6 0-6-6v-5q0-6 6-6z" fill="#fffdf6" stroke="#cbb98e" stroke-width="1"/>${inhalt}`;

const stab = (x, y) =>
	`<path d="M${x - 8} ${y + 1.5}l17-3.500" stroke="#7a2a20" stroke-width="5.6" stroke-linecap="round"/><path d="M${x - 8} ${y + 1.2}l17-3.500" stroke="#f2c14e" stroke-width="4" stroke-linecap="round"/><path d="M${x - 2} ${y}l5-1" stroke="#d5483c" stroke-width="4"/>`;
/** Stift in der Hand, Spitze auf dem Blatt darunter. */
const stift = (h, r, f) =>
	`<path d="M${r1(h[0] + r * 3)} ${r1(h[1] + 5)}L${r1(h[0] - r * 4)} ${r1(h[1] - 9)}" stroke="${f}" stroke-width="2.6" stroke-linecap="round"/><path d="M${r1(h[0] + r * 3)} ${r1(h[1] + 5)}l${r * -1} -2" stroke="#f3d7a8" stroke-width="2.4" stroke-linecap="round"/>`;
/** Kartenfächer, unten in der Hand gehalten. */
const faecher = (x, y, f) =>
	[-30, -10, 10, 30].map((w) => `<path transform="translate(${x} ${y + 3}) rotate(${w})" d="M-4.500-18h9v17h-9z" fill="${f}" stroke="#fff" stroke-width="1.3"/>`).join('');

const schein = (id, f, a) =>
	`<radialGradient id="${id}"><stop offset="0" stop-color="${f}" stop-opacity="${a}"/><stop offset="1" stop-color="${f}" stop-opacity="0"/></radialGradient>`;

/** Diese Szenen füllen das Bild schon. */
const OHNE_ZOOM = new Set(['theater', 'zirkus', 'tauchen', 'nikolaus', 'sternsingen', 'zeitmaschine', 'weltraum', 'arche', 'dschungel', 'martin']);

const SZENEN = {
	// Laufen und Fangen
	fangen: () =>
		steh(86, 128, 1, 'fangen', 2) +
		steh(150, 122, 1, 'laufen', 0) +
		steh(206, 129, 1, 'laufen2', 1) +
		steh(262, 121, 1, 'laufen', 3) +
		`<path d="M118 108h12M116 116h9M176 104h10M174 112h8" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`,
	// Staffel, Hüpfen, Parcours
	staffel: () =>
		huetchen(50, 128) +
		huetchen(274, 128) +
		`<path d="M60 131H262" stroke="#fff" stroke-width="2.4" stroke-dasharray="9 6" opacity=".75"/>` +
		steh(126, 127, 1, 'laufen', 0, { griff: [[160, 100], null], vorne: () => stab(161, 100) }) +
		steh(200, 127, 1, 'gehen', 1, { griff: [null, [172, 101]] }) +
		steh(84, 121, 1, 'armeHoch', 4, {}, {}, 2.9) +
		steh(244, 121, -1, 'winken', 2, {}, {}, 2.9),
	// Kreis im Stehen: hinten kleiner, vorne größer
	kreis: () =>
		steh(
			136,
			100,
			1,
			'stehen',
			3,
			{
				griff: [
					[160, 84],
					[112, 88]
				]
			},
			{},
			2.7
		) +
		steh(
			184,
			100,
			-1,
			'stehen',
			4,
			{
				griff: [
					[160, 84],
					[208, 88]
				]
			},
			{},
			2.7
		) +
		steh(
			94,
			114,
			1,
			'stehen',
			0,
			{
				griff: [
					[112, 88],
					[98, 104]
				]
			},
			{},
			3
		) +
		steh(
			226,
			114,
			-1,
			'stehen',
			1,
			{
				griff: [
					[208, 88],
					[222, 104]
				]
			},
			{},
			3
		) +
		`<ellipse cx="160" cy="116" rx="34" ry="8" fill="#fff" opacity=".28"/>` +
		steh(124, 134, 1, 'stehen', 2, {
			griff: [
				[159, 112],
				[100, 106]
			]
		}) +
		steh(196, 134, -1, 'stehen', 5, {
			griff: [
				[161, 112],
				[220, 106]
			]
		}),
	// Sesselkreis
	sessel: () => aufSessel(130, 98, 1, 'sitzen', 3) + aufSessel(190, 98, -1, 'sitzen', 4) + aufSessel(84, 108, 1, 'sitzenErzaehlen', 0) + aufSessel(236, 108, -1, 'sitzen', 1),
	// Ball zuwerfen
	ball: () => steh(92, 126, 1, 'fangen', 0) + steh(228, 126, -1, 'armeHoch', 1) + steh(160, 113, 1, 'warten', 3, {}, {}, 2.8) + flug('M112 84Q150 50 184 62') + ball(192, 66, 8),
	// Auf ein Ziel werfen oder rollen
	zielen: () =>
		steh(96, 126, 1, 'zeigen', 2) +
		steh(58, 122, 1, 'armeHoch', 0, {}, {}, 2.9) +
		flug('M116 90Q146 66 176 84') +
		ball(182, 87, 5, '#3f8dbf') +
		tisch(222, 106, 62) +
		[
			[204, 102],
			[215, 102],
			[226, 102],
			[237, 102],
			[209.5, 91],
			[220.5, 91],
			[231.5, 91],
			[215, 80],
			[226, 80]
		]
			.map(
				([x, y], i) =>
					`<path d="M${x - 5} ${y - 10}h10v10h-10z" fill="${['#d5483c', '#f2c14e', '#2f8f86'][i % 3]}"/><path d="M${x - 5} ${y - 10}h10M${x - 5} ${y - 0.6}h10" stroke="#e8ecee" stroke-width="1.3"/>`
			)
			.join(''),
	// Zeichnen am Tisch
	zeichnen: () =>
		sitz(104, 108, 1, 'sitzenHalten', 0, {
			griff: [
				[134, 91],
				[122, 94]
			],
			vorne: (h) => stift(h, 1, '#2f8f86')
		}) +
		sitz(216, 108, -1, 'sitzenHalten', 1, {
			griff: [
				[186, 91],
				[198, 94]
			],
			vorne: (h) => stift(h, -1, '#d5483c')
		}) +
		tisch(160, 100, 104) +
		`<path d="M114 95l30-1 4 5h-38zM176 94l30 1 4 4h-38z" fill="#fffdf6" stroke="#d9cdb1" stroke-width=".8"/><path d="M124 97q6-3 11 0t9-1" stroke="#2f8f86" stroke-width="1.5" fill="none"/><path d="M178 97q5-3 9 0t9-1" stroke="#d5483c" stroke-width="1.5" fill="none"/>` +
		`<path d="M157 85v-11M160 85v-14M163 85v-10" stroke="#d5483c" stroke-width="2.4" stroke-linecap="round"/><path d="M157 85v-7M163 85v-5" stroke="#f2c14e" stroke-width="2.4"/><path d="M153 83h14l-1.500 13h-11z" fill="#3f8dbf"/><path d="M162 83h5l-1.500 13h-3.500z" fill="#1a1208" opacity=".16"/>`,
	// Karten und Tischspiele
	karten: () =>
		sitz(104, 108, 1, 'sitzenHalten', 3, {
			griff: [
				[130, 86],
				[126, 88]
			],
			hinten: () => faecher(131, 84, '#d5483c')
		}) +
		sitz(216, 108, -1, 'sitzenHalten', 4, {
			griff: [
				[190, 86],
				[194, 88]
			],
			hinten: () => faecher(189, 84, '#2f8f86')
		}) +
		tisch(160, 100, 100) +
		`<path d="M138 95l13-1 2 5h-17zM169 94l13 1 2 4h-17z" fill="#fff" stroke="#b9a880" stroke-width=".8"/><path d="M145 96.500h.1M175 96.500h.1" stroke="#d5483c" stroke-width="3" stroke-linecap="round"/><path d="M153 98v-6h14v6z" fill="#d5483c"/><path d="M153 92l2-3h14l-2 3z" fill="#e9836f"/><path d="M167 98v-6l2-3v6z" fill="#8f2f27"/>`,
	// Suchen, Spuren, Schatz
	suchen: () =>
		busch(270, 124, 1.35) +
		`${schatten(238, 130, 20)}<path d="M220 130v-14h36v14z" fill="#8a5a2e"/><path d="M218 116q2-13 20-13t20 13z" fill="#a9733c"/><path d="M218 116h40M226 105v25M250 105v25" stroke="#f2c14e" stroke-width="2.600"/><path d="M235 113h6v8h-6z" fill="#ffe08a" stroke="#8a6320" stroke-width=".8"/><path d="M238 116v3" stroke="#5a3a14" stroke-width="1.400"/>` +
		steh(168, 129, 1, 'buecken', 1, {
			vorne: (h) =>
				`<path d="M${r1(h[0])} ${r1(h[1])}l5-5" stroke="#6e4626" stroke-width="3" stroke-linecap="round"/><circle cx="${r1(h[0] + 10)}" cy="${r1(h[1] - 9)}" r="6.500" fill="#cfeaf2" fill-opacity=".7" stroke="#c98f24" stroke-width="2.2"/>`
		}) +
		steh(
			108,
			126,
			1,
			'halten',
			0,
			{
				griff: [
					[128, 98],
					[122, 101]
				],
				vorne: ([x, y]) =>
					`<path d="M${x - 5} ${y - 13}l9 2 9-2 9 2v18l-9-2-9 2-9-2z" fill="#f6ecd2" stroke="#b79b62" stroke-width="1"/><path d="M${x + 4} ${y - 11}v18M${x + 13} ${y - 13}v18" stroke="#d9c596" stroke-width="1"/><path d="M${x - 1} ${y + 1}q6-8 11-3t7-6" stroke="#d5483c" stroke-width="1.600" stroke-dasharray="2.500 2" fill="none"/><path d="M${x + 15} ${y - 10}l4 4m0-4l-4 4" stroke="#d5483c" stroke-width="1.800"/>`
			},
			{ rucksack: '#c0501a' }
		) +
		steh(66, 121, 1, 'zeigen', 2, {}, { kappe: '#2f6f9a' }, 2.9),
	// Mit verbundenen Augen
	blind: () => blind(150, 127, 1, 'fangen', 0) + steh(212, 124, -1, 'winken', 1) + steh(92, 121, 1, 'zeigen', 3, {}, {}, 3),
	// Wasser
	wasser: () => {
		const kuebel = (x, y) =>
			`${schatten(x, y, 13)}<ellipse cx="${x}" cy="${y - 18}" rx="12" ry="3" fill="#8fd0e6"/><path d="M${x - 12} ${y - 18}q12 6 24 0l-3 18h-18z" fill="#3f8dbf"/><path d="M${x - 12} ${y - 18}q12-20 24 0" fill="none" stroke="#6b7a84" stroke-width="1.5"/>`;
		const becher = {
			vorne: (h, s, r) =>
				`<path d="M${r1(h[0] - 4.5)} ${r1(h[1] - 10)}h11l-1.500 12h-8z" fill="#f2c14e"/><ellipse cx="${r1(h[0] + 1)}" cy="${r1(h[1] - 10)}" rx="5.500" ry="1.700" fill="#8fd0e6"/><path d="M${r1(h[0] + r * 8)} ${r1(h[1] - 14)}q${r * 5} 1 ${r * 6} 7M${r1(h[0] + r * 3)} ${r1(h[1] - 16)}h.1" stroke="#5fb4d4" stroke-width="2.4" stroke-linecap="round" fill="none"/>`
		};
		return (
			kuebel(56, 127) +
			kuebel(266, 127) +
			steh(104, 125, 1, 'laufen2', 2, becher) +
			steh(162, 129, 1, 'laufen', 0, becher) +
			steh(226, 124, 1, 'halten', 1, becher) +
			`<path d="M130 126q8-4 16 0M190 129q9-4 18 0" stroke="#8fd0e6" stroke-width="3" stroke-linecap="round" opacity=".8"/>`
		);
	},
	// Vorspielen, Pantomime
	theater: () =>
		`<path d="M176 126h118l6 8H170z" fill="#8a5a2e"/><path d="M176 122h118v5H176z" fill="#c99d64"/><path d="M178 34h114" stroke="#7f5f33" stroke-width="4" stroke-linecap="round"/><path d="M182 36v86M288 36v86" stroke="#7f5f33" stroke-width="3"/>` +
		`<path d="M181 36h26q0 40-15 84h-11zM289 36h-26q0 40 15 84h11z" fill="#c0392b"/><path d="M188 38q2 40-2 80M196 38q-1 32-7 62M282 38q-2 40 2 80M274 38q1 32 7 62" stroke="#8f2a20" stroke-width="2" fill="none"/>` +
		steh(
			222,
			123,
			-1,
			'strecken',
			5,
			{
				griff: [
					[206, 78],
					[238, 76]
				]
			},
			{ muetze: '#7a5ab0' }
		) +
		steh(254, 122, -1, 'knien', 2) +
		sitz(66, 122, 1, 'schneider', 3, {}, {}, 2.9) +
		sitz(104, 130, 1, 'schneider', 0) +
		sitz(144, 134, 1, 'schneider', 1),
	// Gemeinsam bauen
	bauen: () => {
		const kiste = (x, y, b, h, f) =>
			`<path d="M${x} ${y}h${b}v${-h}h${-b}z" fill="${f}"/><path d="M${x + b * 0.72} ${y}v${-h}h${r1(b * 0.28)}v${h}z" fill="#1a1208" opacity=".14"/><path d="M${r1(x + b / 2)} ${y - h}v${h}" stroke="#fff4e4" stroke-width="2" opacity=".5"/>`;
		return (
			schatten(160, 128, 34) +
			kiste(130, 128, 28, 20, '#c99d64') +
			kiste(160, 128, 30, 20, '#b98548') +
			kiste(142, 108, 30, 18, '#d9b073') +
			kiste(149, 90, 18, 15, '#c08c4e') +
			steh(104, 127, 1, 'strecken', 2) +
			steh(222, 127, -1, 'tragen', 0, {
				vorne: (h) => kiste(r1(h[0] - 10), r1(h[1] + 2), 18, 14, '#d5a45c')
			}) +
			steh(268, 122, -1, 'zeigen', 3, {}, {}, 2.9)
		);
	},
	// Seil und Kraft
	seil: () =>
		`<path d="M58 102Q70 97 92 99.600Q160 103 228 99.600Q250 97 262 102" stroke="#c9a26a" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M160 98v11l7-3-7-4z" fill="#d5483c"/>` +
		steh(116, 128, 1, 'ziehen', 0, {
			griff: [
				[142, 101.5],
				[132, 101.3]
			]
		}) +
		steh(76, 126, 1, 'ziehen', 4, {
			griff: [
				[100, 100],
				[92, 99.6]
			]
		}) +
		steh(204, 128, -1, 'ziehen', 1, {
			griff: [
				[178, 101.5],
				[188, 101.3]
			]
		}) +
		steh(244, 126, -1, 'ziehen', 2, {
			griff: [
				[220, 100],
				[228, 99.6]
			]
		}),
	// Stiller Kreis mit Kerze
	ruhig: () =>
		sitz(136, 112, 1, 'schneider', 3, {}, {}, 2.8) +
		sitz(186, 112, -1, 'schneider', 4, {}, {}, 2.8) +
		sitz(98, 126, 1, 'schneider', 0) +
		sitz(222, 126, -1, 'schneider', 1) +
		`${schein('k', '#ffd98a', 0.75)}<circle cx="160" cy="106" r="32" fill="url(#k)"/><ellipse cx="160" cy="128" rx="13" ry="3.4" fill="#d9b073"/><path d="M154 127v-15h12v15z" fill="#fff6e0"/><path d="M162 112h4v15h-4z" fill="#d9cba8"/><path d="M160 111q-5-5 0-13q5 8 0 13z" fill="#ffb53c"/><path d="M160 110q-2-3 0-7q2 4 0 7z" fill="#fff1b0"/>`,
	// Reden, Kennenlernen
	reden: () =>
		steh(112, 129, 1, 'zeigen', 0, { griff: [[136, 104], null] }) +
		steh(208, 129, -1, 'warten', 1) +
		steh(160, 118, 1, 'halten', 3, {}, {}, 2.9) +
		blase(112, 56, 1, '<path d="M103 47h17M103 52h12" stroke="#2f8f86" stroke-width="2.4" stroke-linecap="round"/>') +
		blase(208, 56, -1, '<path d="M208 55l-6-5.500a3.700 3.700 0 0 1 6-4.500a3.700 3.700 0 0 1 6 4.500z" fill="#d5483c"/>'),
	// Rätsel und Raten
	raten: () =>
		steh(214, 125, -1, 'warten', 5, {
			vorne: (h) =>
				`<path d="M${r1(h[0] - 15)} ${r1(h[1] - 14)}h18v21h-18z" fill="#fffdf6" stroke="#cbb98e"/><path d="M${r1(h[0] - 9.5)} ${r1(h[1] - 7)}q0-4 4-4t4 3.500q0 2.500-4 4.500v2M${r1(h[0] - 5.5)} ${r1(h[1] + 3.2)}h0" stroke="#d5483c" stroke-width="2.2" stroke-linecap="round" fill="none"/>`
		}) +
		steh(108, 127, 1, 'zeigenHoch', 2) +
		steh(152, 131, 1, 'warten', 1) +
		steh(68, 121, 1, 'halten', 3, {}, {}, 2.9),
	// Musik und Tanz
	tanz: () =>
		steh(110, 127, 1, 'armeHoch', 0) +
		steh(160, 131, -1, 'strecken', 1) +
		steh(212, 126, -1, 'armeHoch', 2) +
		note(82, 66, '#d5483c') +
		note(136, 52, '#2f8f86') +
		note(186, 58, '#7a5ab0') +
		note(242, 68, '#d28b2c'),
	// Luftballon
	ballon: () =>
		[
			[104, 127, 1, 3, 116, 40, '#f2c14e'],
			[160, 131, 1, 0, 166, 34, '#d5483c'],
			[216, 127, -1, 2, 206, 42, '#3f8dbf']
		]
			.map(([x, y, r, i, bx, by, f]) => {
				const hand = [x + r * 17, y - 47];
				return `<path d="M${hand[0]} ${hand[1]}Q${hand[0] + r * 5} ${r1((hand[1] + by + 14) / 2)} ${bx} ${by + 14}" stroke="#6d5d40" stroke-width="1.2" fill="none"/><ellipse cx="${bx}" cy="${by}" rx="12" ry="14.500" fill="${f}"/><path d="M${bx - 2.5} ${by + 17}l2.500-4 2.500 4z" fill="${f}"/><path d="M${bx + 5} ${by - 12}q8 11-3 25q-3 2-6 1.300q12-11 9-26.300z" fill="#1a1208" opacity=".14"/><ellipse cx="${bx - 4.5}" cy="${by - 5}" rx="2.6" ry="4.4" fill="#fff" opacity=".55"/>${steh(x, y, r, 'winken', i, { griff: [hand, null] })}`;
			})
			.join(''),
	// Natur: legen, sammeln, stapeln
	natur: () =>
		steh(104, 130, 1, 'knien', 0, {
			griff: [
				[138, 121],
				[130, 119]
			]
		}) +
		steh(218, 130, -1, 'knien', 1, {
			griff: [
				[184, 121],
				[192, 119]
			]
		}) +
		steh(
			256,
			121,
			-1,
			'tragen',
			2,
			{
				vorne: (h) =>
					`<path d="M${r1(h[0] - 8)} ${r1(h[1] - 2)}h16l-2 9h-12z" fill="#a9773c"/><path d="M${r1(h[0] - 5)} ${r1(h[1] - 4)}h0M${r1(h[0])} ${r1(h[1] - 6)}h0M${r1(h[0] + 5)} ${r1(h[1] - 4)}h0" stroke="#d1842e" stroke-width="6" stroke-linecap="round"/>`
			},
			{},
			2.9
		) +
		`<ellipse cx="161" cy="124" rx="30" ry="8" fill="#6b5a3a" opacity=".3"/>${Array.from({ length: 12 }, (_, i) => {
			const w = (i / 12) * 6.283;
			return `<ellipse cx="${r1(161 + Math.cos(w) * 25)}" cy="${r1(124 + Math.sin(w) * 6.4)}" rx="5" ry="2.8" fill="${['#d1842e', '#6a9a3c', '#bd5630', '#dfb13a'][i % 4]}"/>`;
		}).join(
			''
		)}<path d="M148 124h0M156 127h0M166 127h0M174 124h0M166 121h0M156 121h0" stroke="#a3a79c" stroke-width="6" stroke-linecap="round"/><circle cx="161" cy="124" r="3.4" fill="#d5483c"/>`,
	// Draußen im Dunkeln
	nacht: () => {
		const laterne = (x, y) =>
			`<path d="M${x} ${y}v5" stroke="#3a3326" stroke-width="1.400"/><path d="M${x - 6} ${y + 5}h12l1.500 3h-15z" fill="#3a3326"/><path d="M${x - 5.5} ${y + 8}h11v12h-11z" fill="#ffd873" stroke="#3a3326" stroke-width="1.400"/><path d="M${x} ${y + 18}q-4-3 0-8q4 5 0 8z" fill="#f08a2c"/><path d="M${x - 7} ${y + 20}h14v2.500h-14z" fill="#3a3326"/>`;
		const lampe = {
			vorne: (h, s, r) =>
				`<path d="M${r1(h[0] + r * 6)} ${r1(h[1] - 3)}L${r1(h[0] + r * 62)} ${r1(h[1] - 14)}V${r1(h[1] + 24)}z" fill="url(#l)"/><path d="M${r1(h[0] + r * 6)} ${r1(h[1] - 3)}L${r1(h[0] + r * 46)} ${r1(h[1] - 5)}V${r1(h[1] + 14)}z" fill="url(#l)"/>${DING.taschenlampe(h, s, r)}`
		};
		return (
			`${schein('la', '#ffd873', 0.7)}<linearGradient id="l"><stop offset="0" stop-color="#fff1b8" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></linearGradient>` +
			steh(70, 123, 1, 'gehen', 3, {}, { muetze: '#d5483c' }, 3) +
			steh(112, 128, 1, 'zeigen', 0, lampe) +
			steh(214, 128, -1, 'gehen2', 1, {}, { rucksack: '#c0501a' }) +
			`<circle cx="262" cy="100" r="26" fill="url(#la)"/>` +
			steh(284, 123, -1, 'halten', 2, { griff: [[264, 92], null], vorne: () => laterne(264, 92) }, {}, 3)
		);
	},
	// Lagerfeuerrunde
	feuer: () =>
		`${schein('g', '#ffb347', 0.5)}<ellipse cx="160" cy="110" rx="76" ry="30" fill="url(#g)"/><path d="M76 122h50M194 122h50" stroke="#7f5f33" stroke-width="8" stroke-linecap="round"/><path d="M76 120h50M194 120h50" stroke="#a9834c" stroke-width="2.4" stroke-linecap="round"/>` +
		sitz(86, 116, 1, 'sitzenErzaehlen', 3) +
		sitz(116, 117, 1, 'sitzen', 0) +
		lagerfeuer(160, 124, 0.62).replace(/<circle[^>]*url\(#glut\)[^>]*>/, '') +
		sitz(204, 117, -1, 'sitzen', 1) +
		sitz(236, 116, -1, 'sitzenHalten', 2),
	// Neutral: eine fröhliche Gruppe
	gruppe: () => steh(112, 126, 1, 'winken', 0) + steh(154, 131, 1, 'armeHoch', 2) + steh(200, 127, -1, 'zeigen', 1) + steh(236, 122, -1, 'winken', 3, {}, {}, 3)
};

/* ── Rituale, Gruppenstunden und Spielgeschichten (24.12.) ── */

/** Stehendes oder sitzendes Kind mit Kopfbedeckung (0/0 = Kopfmitte, Blick nach rechts). */
const mitHut = (x, y, r, pose, i, hut, dazu, mehr, s = S) => {
	const f = figur(x, y, s, r, POSE[pose], kind(i, mehr), dazu);
	const sitzt = /sitz|schneider/.test(pose);
	return `${sitzt ? '' : fussSchatten(x, y, s, 3)}${f.svg}<g transform="translate(${r1(f.kopf[0])} ${r1(f.kopf[1])}) scale(${r1((r * s * 100) / S) / 100} ${r1((s * 100) / S) / 100})">${hut}</g>`;
};
const HUT = {
	krone:
		'<path d="M-9-5l-1.500-11 5 4.500L0-19l5.500 7.500 5-4.500L9-5z" fill="#f2c14e" stroke="#b9811c" stroke-width=".9" stroke-linejoin="round"/><path d="M-5-8h0M0-8.500h0M5-8h0" stroke="#d5483c" stroke-width="2.600" stroke-linecap="round"/>',
	mitra:
		'<path d="M-8.500-4Q-10-17 0-27Q10-17 8.500-4z" fill="#fff6e0" stroke="#c98f24" stroke-width="1.200"/><path d="M0-24V-5M-5-14H5" stroke="#d5483c" stroke-width="2.200"/><path d="M-9-7H9v3.500H-9z" fill="#f2c14e"/>',
	pirat:
		'<path d="M-12-4Q-9-17 0-17T12-4Q0-9-12-4z" fill="#2b2f3a"/><path d="M-12-4Q0-9 12-4" stroke="#f2c14e" stroke-width="1.300" fill="none"/><circle cy="-11.500" r="2.400" fill="#fff"/><path d="M-3.500-7.500l7-2M3.500-7.500l-7-2" stroke="#fff" stroke-width="1.100"/>',
	forscher:
		'<path d="M-14-4Q0-9 14-4Q0 0-14-4z" fill="#b99557"/><path d="M-8.500-5Q-8-16 0-16T8.500-5Q0-8-8.500-5z" fill="#d9b878"/><path d="M-8.500-6.500Q0-9.500 8.500-6.500" stroke="#7a5a36" stroke-width="1.800" fill="none"/>',
	detektiv:
		'<path d="M-9-4Q-9-16 0-16T9-4z" fill="#8a6d46"/><path d="M7-6Q15-6 15-2.500Q10-4 6-3.500zM-7-6Q-14-6-14-2.500Q-9-4-6-3.500z" fill="#6e5333"/><path d="M-6-13L6-6M0-16V-4M6-13L-6-6" stroke="#6e5333" stroke-width=".9"/>',
	zauber:
		'<path d="M-12-3Q0-8 12-3Q0 0-12-3z" fill="#4b3f94"/><path d="M-8-5L2-30 8-5Q0-8-8-5z" fill="#6a5bc0"/><path d="M0-12h0M3-20h0M-3-8h0" stroke="#ffe08a" stroke-width="2.600" stroke-linecap="round"/>',
	helm: '<circle r="14.500" cy="-1" fill="#dff1f7" fill-opacity=".16" stroke="#e9edf0" stroke-width="3"/><path d="M-9-7Q-6-12 0-12.500" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>',
	ritter:
		'<path d="M-10 0Q-11-15 0-15T10-3L4-4V-1L-4 0V8H-9z" fill="#a9b4be"/><path d="M-10 0Q-11-15 0-15V-4L-4-2V8H-9z" fill="#c9d2d9"/><path d="M0-15q-3-10-13-8 7 2 8 9z" fill="#d5483c"/>',
	clown: '<path d="M-9-6a6 6 0 1 1 2-9a7 7 0 0 1 13 0a6 6 0 1 1 3 9Q0-10-9-6z" fill="#e8752c"/><circle cx="8.500" cy="1" r="2.600" fill="#d5483c"/>',
	taucher:
		'<path d="M1-4h9v7H1z" fill="#bfe6f2" stroke="#23465a" stroke-width="1.700"/><path d="M1-1H-9" stroke="#23465a" stroke-width="2"/><path d="M-6 6Q-13 6-12-14" stroke="#f2c14e" stroke-width="2.600" fill="none" stroke-linecap="round"/>',
	tuch: '<path d="M-10 9Q-13-13 1-13Q9-12 8-5Q0-9-4-2T-3 9z" fill="#4f78c4"/>',
	party:
		'<path d="M-7-6L1-25 7-7Q0-9-7-6z" fill="#2f8f86"/><path d="M-4-13l8 2M-1.500-19l4 1.500" stroke="#f2c14e" stroke-width="2"/><circle cx="1" cy="-25" r="3" fill="#d5483c"/>',
	winter:
		'<path d="M-9.500-3Q-10-15 0-15T9.500-4Q0-8-9.500-3z" fill="#d5483c"/><path d="M-10-3Q0-8 10-4" stroke="#fff" stroke-width="3.600" stroke-linecap="round" fill="none"/><circle cy="-16" r="3.200" fill="#fff"/>'
};
const herz = (x, y, g, f = '#d5483c') =>
	`<path transform="translate(${x} ${y}) scale(${g})" d="M0 6L-6.500-.500A3.900 3.900 0 0 1 0-4.500A3.900 3.900 0 0 1 6.500-.500z" fill="${f}"/>`;
const kerze = (x, y, h = 15, f = '#fff6e0') =>
	`<path d="M${x - 3.5} ${y}v${-h}h7v${h}z" fill="${f}"/><path d="M${x + 1} ${y}v${-h}h2.500v${h}z" fill="#3a2508" opacity=".12"/><path d="M${x} ${y - h - 1}q-4.200-4 0-10.500q4.200 6.500 0 10.500z" fill="#ffb02e"/><path d="M${x} ${y - h - 1.5}q-1.900-2.300 0-5.500q1.900 3.200 0 5.500z" fill="#fff3bf"/>`;
const glanz = (id, x, y, r, f = '#ffd98a', a = 0.7) => `${schein(id, f, a)}<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
const korb = (x, y, inhalt = '') =>
	`${schatten(x, y, 14)}${inhalt}<path d="M${x - 13} ${y - 11}h26l-3 11h-20z" fill="#b07a3c"/><path d="M${x - 12.5} ${y - 7.5}h25M${x - 11.5} ${y - 4}h23M${x - 6} ${y - 11}l1 11M${x} ${y - 11}v11M${x + 6} ${y - 11}l-1 11" stroke="#7f5226" stroke-width="1"/><path d="M${x - 14} ${y - 11}h28" stroke="#d3a05e" stroke-width="2.600" stroke-linecap="round"/>`;
const kuerbis = (x, y, g) =>
	`<g transform="translate(${x} ${y}) scale(${g})"><ellipse cx="0" cy="0" rx="15" ry="2.400" fill="#1d2a1a" opacity=".2"/><ellipse cy="-9" rx="14" ry="10" fill="#e07a1f"/><ellipse cy="-9" rx="6" ry="10" fill="#f09a3c"/><path d="M-9-16q-5 7 0 14M9-16q5 7 0 14" fill="none" stroke="#b5570f" stroke-width="1.100"/><path d="M0-18q0-5 4-6" stroke="#5c7a34" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
const palme = (x, y, g) =>
	`<g transform="translate(${x} ${y}) scale(${g})"><ellipse rx="13" ry="2.400" fill="#1d2a1a" opacity=".2"/><path d="M-4 0Q-2-30 5-58l5 1Q4-28 5 0z" fill="#9a7242"/><path d="M-3-10l8 1M-2-20l8 1M0-30l7 1M2-40l7 1M4-49l6 1" stroke="#6f4f2a" stroke-width="1.200"/>${[-160, -120, -60, -20, 20, 200].map((w, i) => `<path transform="translate(7 -58) rotate(${w})" d="M0 0Q16-11 34 5Q16-1 0 0z" fill="${i % 2 ? '#3f8a4e' : '#5aa85f'}"/>`).join('')}<circle cx="4" cy="-54" r="3.400" fill="#6e4626"/><circle cx="11" cy="-53" r="3.400" fill="#7f5430"/></g>`;
const zelt = (x, y, g, f = '#f0dfb4', d = '#d3b271') =>
	`<g transform="translate(${x} ${y}) scale(${g})"><ellipse cx="6" rx="46" ry="3.600" fill="#1d2a1a" opacity=".2"/><path d="M-38 0L-6-48 24-42 48-2 24 0z" fill="${d}"/><path d="M-38 0L-6-48 24 0z" fill="${f}"/><path d="M-18 0L-6-31 6 0z" fill="#4a3a26"/><path d="M-6-31L6 0h8z" fill="#fff6dd"/><path d="M-6-48v-10" stroke="#7f5f33" stroke-width="2.200"/><path d="M-6-58l14 3.500-14 3.500z" fill="#d5483c"/><path d="M-6-48L-48 3M24-42L56 2" stroke="#8a7a55" stroke-width="1"/></g>`;
const laterneAmStab = (f) => ({
	vorne: (h, s, r) =>
		`<path d="M${r1(h[0] - r * 3)} ${r1(h[1] + 4)}L${r1(h[0] + r * 14)} ${r1(h[1] - 12)}" stroke="#7a5a36" stroke-width="2" stroke-linecap="round"/><circle cx="${r1(h[0] + r * 14)}" cy="${r1(h[1])}" r="17" fill="url(#lt)"/><path d="M${r1(h[0] + r * 14)} ${r1(h[1] - 12)}v5" stroke="#3a3326"/><circle cx="${r1(h[0] + r * 14)}" cy="${r1(h[1])}" r="7.500" fill="${f}"/><path d="M${r1(h[0] + r * 14 - 3)} ${r1(h[1] - 6.8)}q-3 7 0 13.600M${r1(h[0] + r * 14 + 3)} ${r1(h[1] - 6.8)}q3 7 0 13.600" stroke="#fff" stroke-width="1" opacity=".6" fill="none"/>`
});
const amStab = (zeichne) => ({
	vorne: (h, s, r) =>
		`<path d="M${r1(h[0])} ${r1(h[1] + 12)}V${r1(h[1] - 24)}" stroke="#8a6535" stroke-width="2.400" stroke-linecap="round"/>${zeichne(r1(h[0]), r1(h[1] - 28), r)}`
});
const fisch = (x, y, r, f, g = 1) =>
	`<g transform="translate(${x} ${y}) scale(${r * g} ${g})"><path d="M-9 0l-8-6v12z" fill="${f}"/><ellipse rx="11" ry="6.500" fill="${f}"/><path d="M-1-6q3 6 0 12" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/><circle cx="6" cy="-1.500" r="1.500" fill="#1d2a3a"/></g>`;

Object.assign(SZENEN, {
	// Gemeinsam singen, mit Gitarre
	lied: () =>
		`<path d="M136 124h50" stroke="#7f5f33" stroke-width="8" stroke-linecap="round"/><path d="M136 122h50" stroke="#a9834c" stroke-width="2.400"/>` +
		figur(158, 119, 3.6, 1, POSE.sitzenGitarre, LEITENDE[0], { vorKoerper: gitarre(LEITENDE[0]) }).svg +
		sitz(88, 128, 1, 'schneider', 3) +
		sitz(228, 128, -1, 'schneider', 2) +
		steh(258, 118, -1, 'armeHoch', 5, {}, {}, 2.9) +
		steh(62, 116, 1, 'winken', 1, {}, {}, 2.9) +
		note(112, 62, '#d5483c') +
		note(196, 48, '#2f8f86') +
		note(224, 70, '#7a5ab0'),
	// Wollnetz im Sitzkreis
	wolle: () =>
		sitz(130, 108, 1, 'schneider', 3, {}, {}, 2.8) +
		sitz(192, 108, -1, 'schneider', 4, {}, {}, 2.8) +
		sitz(92, 124, 1, 'schneider', 0) +
		sitz(230, 124, -1, 'schneider', 1) +
		`<path d="M106 108L216 108 142 95 178 95 106 108M142 95L160 124 178 95M106 108L160 124 216 108" fill="none" stroke="#d5483c" stroke-width="1.800" stroke-linejoin="round"/>` +
		`${schatten(162, 130, 10)}<circle cx="162" cy="123" r="8" fill="#d5483c"/><path d="M155 120q7-5 14 1M155 125q7-6 14 0M158 130q2-7 9-12" stroke="#f3a79c" stroke-width="1.300" fill="none"/>`,
	// Bemalte Steine, Erzählstein
	steine: () =>
		sitz(104, 126, 1, 'schneider', 0, {
			griff: [
				[126, 107],
				[122, 109]
			],
			vorne: () => '<ellipse cx="128" cy="105" rx="8" ry="6" fill="#4f9fc4"/>' + herz(128, 105, 0.6, '#fff')
		}) +
		sitz(216, 126, -1, 'schneider', 2) +
		sitz(160, 110, 1, 'schneider', 4, {}, {}, 2.8) +
		[
			[142, 130, '#d5483c'],
			[160, 133, '#f2c14e'],
			[178, 130, '#2f8f86'],
			[151, 124, '#7a5ab0'],
			[170, 124, '#8f9a90']
		]
			.map(
				([x, y, f]) =>
					`<ellipse cx="${x}" cy="${y + 2}" rx="8.500" ry="3.500" fill="#1d2a1a" opacity=".2"/><ellipse cx="${x}" cy="${y}" rx="7.500" ry="5" fill="${f}"/><path d="M${x - 4} ${y - 2}q3-2 6-1" stroke="#fff" stroke-width="1.400" stroke-linecap="round" opacity=".7" fill="none"/>`
			)
			.join(''),
	// Basteln am Tisch: Schere, Papier, Kleber
	basteln: () =>
		sitz(100, 108, 1, 'sitzenHalten', 5, {
			griff: [
				[132, 84],
				[126, 90]
			],
			vorne: (h) =>
				`<path d="M${r1(h[0])} ${r1(h[1])}l13-8M${r1(h[0])} ${r1(h[1] - 5)}l14 3" stroke="#b9c4cc" stroke-width="2.400" stroke-linecap="round"/><circle cx="${r1(h[0] - 2)}" cy="${r1(h[1] + 2)}" r="3" fill="none" stroke="#d5483c" stroke-width="2"/><circle cx="${r1(h[0] - 2)}" cy="${r1(h[1] - 5)}" r="3" fill="none" stroke="#d5483c" stroke-width="2"/>`
		}) +
		sitz(220, 108, -1, 'sitzenHalten', 2, {
			griff: [
				[190, 82],
				[196, 86]
			],
			vorne: () =>
				'<path d="M174 66l4.500 9.500 10.500 1.300-7.800 7.200 2 10.400-9.200-5.200-9.200 5.200 2-10.400-7.800-7.200 10.500-1.300z" fill="#f2c14e" stroke="#c98f24" stroke-width="1"/>'
		}) +
		tisch(160, 100, 118) +
		'<path d="M108 95l22-1 3 5h-28z" fill="#2f8f86"/><path d="M198 94l18 1 3 4h-23z" fill="#d5483c"/><path d="M150 96v-15h9v15z" fill="#fff"/><path d="M150 90h9v4h-9z" fill="#3f8dbf"/><path d="M151.500 81h6l-1.500-6h-3z" fill="#f2c14e"/><path d="M168 95l8-3M182 96l6 2" stroke="#7a5ab0" stroke-width="3" stroke-linecap="round"/>',
	// Erntedank
	ernte: () =>
		kuerbis(238, 131, 1.25) +
		kuerbis(266, 133, 0.85) +
		'<path d="M56 130L48 78M60 130V74M64 130L73 78M58 130L41 86M62 130L80 87" stroke="#d9a93a" stroke-width="2.400" stroke-linecap="round"/><path d="M47 82l1-12M60 80V64M74 82l2-12M40 90l-3-11M81 91l5-10" stroke="#f2c14e" stroke-width="5.500" stroke-linecap="round" stroke-dasharray="3 3.200"/><path d="M52 106h16" stroke="#d5483c" stroke-width="4.500" stroke-linecap="round"/>' +
		steh(108, 127, 1, 'halten', 3, {
			griff: [
				[134, 100],
				[118, 101]
			],
			vorne: () =>
				korb(
					128,
					112,
					'<path d="M120 100h0M128 97h0M136 100h0" stroke="#d5483c" stroke-width="10" stroke-linecap="round"/><path d="M124 97h0M133 97h0" stroke="#7fae3c" stroke-width="8" stroke-linecap="round"/>'
				)
		}) +
		steh(186, 129, -1, 'halten', 1, {
			griff: [
				[166, 100],
				[176, 103]
			],
			vorne: () => '<ellipse cx="163" cy="99" rx="14" ry="8" fill="#b9773a"/><path d="M155 95l4 6M162 93l4 7M169 94l3 5" stroke="#f0d7a6" stroke-width="2" stroke-linecap="round"/>'
		}),
	// Martinsfest: Laternenumzug, der Mantel wird geteilt
	martin: () =>
		schein('lt', '#ffd873', 0.75) +
		steh(74, 124, 1, 'gehen', 2, laterneAmStab('#f28c38'), { muetze: '#2f8f86' }, 3) +
		steh(118, 129, 1, 'gehen2', 0, laterneAmStab('#ffd34e')) +
		'<path d="M170 92Q158 112 160 130Q178 136 192 130Q194 108 186 90z" fill="#c0392b"/><path d="M174 96q-6 18-5 33M184 96q2 16 1 34" stroke="#8f2a20" stroke-width="1.400" fill="none"/>' +
		steh(182, 129, 1, 'zeigen', 1, { griff: [[208, 98], null] }) +
		'<path d="M205 96q12-4 22 4l-4 22q-10-4-18-2z" fill="#d5483c"/>' +
		sitz(244, 128, -1, 'schneider', 4, {
			griff: [
				[224, 106],
				[228, 112]
			]
		}) +
		steh(280, 122, -1, 'gehen', 3, laterneAmStab('#8fd0e6'), {}, 2.9),
	// Advent: Kranz mit vier Kerzen
	advent: () =>
		sitz(98, 108, 1, 'sitzen', 3) +
		sitz(222, 108, -1, 'sitzen', 1) +
		steh(56, 126, 1, 'zeigen', 2, {}, {}, 2.9) +
		tisch(160, 100, 124) +
		glanz('ad', 160, 74, 46) +
		'<ellipse cx="160" cy="95" rx="36" ry="7.500" fill="#2f6b45"/><path d="M126 94q3-6 7 0q3-7 7-1q3-7 7-1q4-7 7 0q4-7 7 0q4-7 7 0q4-6 7 1q4-6 7 1q4-5 7 0" fill="none" stroke="#4c9a5c" stroke-width="3"/><path d="M130 97h0M150 100h0M170 100h0M190 97h0" stroke="#d5483c" stroke-width="5" stroke-linecap="round"/>' +
		kerze(136, 91, 14, '#8a4fa3') +
		kerze(152, 94, 15, '#8a4fa3') +
		kerze(168, 94, 15, '#e59ab8') +
		kerze(184, 91, 14, '#8a4fa3'),
	// Nikolaus mit Stab und Sackerl
	nikolaus: () =>
		'<path d="M150 74Q136 100 134 133h54Q186 100 172 74z" fill="#c0392b"/><path d="M161 76v57" stroke="#f2c14e" stroke-width="5"/>' +
		mitHut(
			160,
			131,
			1,
			'halten',
			1,
			`<path d="M-8 3Q-7 17 1 18T9 3Q0 9-8 3z" fill="#fff"/>${HUT.mitra}`,
			{
				griff: [
					[190, 96],
					[176, 102]
				],
				vorne: () => '<path d="M191 132V62q0-11 9-11t8 9q-1 6-6 5" fill="none" stroke="#c98f24" stroke-width="3.400" stroke-linecap="round"/>'
			},
			{ jacke: '#c0392b', haar: '#f1ede2' },
			3.9
		) +
		`${schatten(116, 132, 16)}<path d="M101 131q-3-22 9-28h12q12 6 9 28z" fill="#a9773c"/><path d="M109 103q7 4 14 0" stroke="#d5483c" stroke-width="3" fill="none"/><path d="M110 101h0M117 97h0M123 101h0" stroke="#d5483c" stroke-width="9" stroke-linecap="round"/>` +
		steh(236, 128, -1, 'zeigen', 0) +
		steh(276, 122, -1, 'winken', 4, {}, {}, 2.9) +
		steh(66, 124, 1, 'armeHoch', 2, {}, {}, 2.9),
	// Krippe: Maria, Josef, Hirte und Stern
	krippe: () =>
		glanz('kr', 160, 48, 34, '#ffe08a', 0.8) +
		'<path d="M160 34l3.500 9.500 9.500 3.500-9.500 3.500-3.500 9.500-3.500-9.500-9.500-3.500 9.500-3.500z" fill="#ffd34e"/>' +
		'<path d="M96 132V84M224 132V84" stroke="#6e4c26" stroke-width="6"/><path d="M84 88L160 58l76 30-3 6-73-28-73 28z" fill="#a97b42"/><path d="M84 88L160 58l76 30" fill="none" stroke="#d8b06c" stroke-width="2.600"/><path d="M99 90v42h122V90l-61-24z" fill="#4a3318" opacity=".28"/>' +
		mitHut(130, 129, 1, 'knien', 5, HUT.tuch, {}, { jacke: '#4f78c4' }) +
		mitHut(
			196,
			130,
			-1,
			'warten',
			4,
			'',
			{ griff: [[184, 98], null], vorne: (h) => `<path d="M${r1(h[0])} 130V70" stroke="#7a5a36" stroke-width="2.600" stroke-linecap="round"/>` },
			{ jacke: '#8a5a36' }
		) +
		`${schatten(162, 131, 16)}<path d="M150 131l5-10M174 131l-5-10" stroke="#6e4c26" stroke-width="3"/><path d="M146 112h32l-4 11h-24z" fill="#8a6535"/><path d="M144 113q4-7 9-3 4-6 9-1 5-5 9 0 5-3 9 4z" fill="#f2cf6a"/><path d="M154 111q8-7 16 0z" fill="#fff"/><circle cx="155.500" cy="108.500" r="3.600" fill="#f3c9a4"/>` +
		mitHut(262, 126, -1, 'gehen', 2, HUT.detektiv.replace(/#8a6d46/g, '#7a6a4a'), {}, {}, 3) +
		'<ellipse cx="70" cy="131" rx="15" ry="2.400" fill="#1d2a1a" opacity=".2"/><path d="M62 130v-9M77 130v-9" stroke="#4a4038" stroke-width="3"/><path d="M55 116a7 7 0 0 1 7-9a8 8 0 0 1 14 0a7 7 0 0 1 6 11a6 6 0 0 1-8 5h-11a6 6 0 0 1-8-7z" fill="#fbf7ec"/><ellipse cx="86" cy="109" rx="5" ry="6" fill="#4a4038"/>',
	// Sternsingen
	sternsingen: () =>
		mitHut(98, 128, 1, 'gehen', 0, HUT.krone, {}, { jacke: '#7a3f9a' }) +
		mitHut(
			146,
			131,
			1,
			'halten',
			1,
			HUT.krone,
			{
				vorne: (h) =>
					`<path d="M${r1(h[0] - 7)} ${r1(h[1] - 12)}h17v16h-17z" fill="#d9a93a"/><path d="M${r1(h[0] - 8)} ${r1(h[1] - 14)}h19v5h-19z" fill="#f2cf6a"/><path d="M${r1(h[0] - 2)} ${r1(h[1] - 11.5)}h7" stroke="#7f5226" stroke-width="1.800"/>`
			},
			{ jacke: '#2f7f6a' }
		) +
		mitHut(194, 130, 1, 'gehen2', 2, HUT.krone, {}, { jacke: '#c0392b' }) +
		glanz('st', 256, 52, 38, '#ffe08a', 0.75) +
		steh(238, 128, 1, 'zeigenHoch', 4, {
			griff: [
				[256, 92],
				[253, 104]
			],
			hinten: () =>
				'<path d="M253 124L257 62" stroke="#8a6535" stroke-width="3" stroke-linecap="round"/><path d="M256 28l6 15 15-6-6 15 15 6-15 6 6 15-15-6-6 15-6-15-15 6 6-15-15-6 15-6-6-15 15 6z" transform="translate(56.300 11.600) scale(.78)" fill="#f2b632" stroke="#c98f24" stroke-width="1"/><circle cx="256" cy="57" r="6" fill="#d5483c"/>'
		}),
	// Fasching
	fasching: () =>
		Array.from(
			{ length: 34 },
			(_, i) =>
				`<path transform="translate(${54 + ((i * 67) % 214)} ${10 + ((i * i * 7 + i * 23) % 62)}) rotate(${(i * 47) % 180})" d="M-2.500-1.200h5v2.400h-5z" fill="${['#d5483c', '#f2c14e', '#2f8f86', '#3f8dbf', '#7a5ab0'][i % 5]}"/>`
		).join('') +
		mitHut(102, 127, 1, 'armeHoch', 0, HUT.clown, {}, { jacke: '#f2c14e' }) +
		mitHut(158, 131, 1, 'winken', 1, HUT.pirat) +
		mitHut(210, 128, -1, 'strecken', 5, HUT.krone, {}, { jacke: '#e59ab8' }) +
		mitHut(256, 122, -1, 'zeigenHoch', 4, HUT.zauber, {}, {}, 3) +
		'<path d="M66 24q8 8 0 16t0 16 0 14M282 20q-8 8 0 16t0 16 0 16" fill="none" stroke="#d5483c" stroke-width="2.600" stroke-linecap="round"/>',
	// Teilen: Brot und Suppe am Tisch
	brot: () =>
		sitz(98, 108, 1, 'sitzenHalten', 2, { griff: [[126, 88], null] }) +
		sitz(222, 108, -1, 'sitzenHalten', 3, { griff: [[194, 88], null] }) +
		steh(160, 104, 1, 'warten', 0, {}, {}, 2.8) +
		tisch(160, 100, 124) +
		'<path d="M130 95q-3-13 13-14 14 0 14 14z" fill="#c98645"/><path d="M137 85l3 5M144 84l3 5" stroke="#f3dcae" stroke-width="2" stroke-linecap="round"/><path d="M196 90a9 7 0 0 0-17 0q8 5 17 0z" fill="#c98645"/><path d="M180 90q8-5 15 0-8 4-15 0z" fill="#f6e4bd"/><path d="M118 90a9 7 0 0 1 16-2q-7 6-16 2z" fill="#c98645"/><path d="M160 88h18q0 9-9 9t-9-9z" fill="#3f8dbf"/><ellipse cx="169" cy="88" rx="9" ry="2" fill="#e8a24e"/><path d="M166 82q-3-4 0-8M172 82q-3-4 0-8" stroke="#fff" stroke-width="1.500" fill="none" opacity=".8"/>',
	// Palmbuschen und Weg nach Ostern
	palmbuschen: () => {
		const buschen = amStab(
			(x, y) =>
				`<path d="M${x} ${y + 10}q-13-4-10-17 6 4 10 11 0-13 0-20 6 8 3 20 5-9 11-11 1 13-11 17z" fill="#4c8b57"/><path d="M${x - 7} ${y - 4}h0M${x + 1} ${y - 9}h0M${x + 9} ${y - 3}h0" stroke="#f5f1e0" stroke-width="5" stroke-linecap="round"/><path d="M${x} ${y + 9}q-7 4-6 12M${x} ${y + 9}q7 4 5 13" stroke="#d5483c" stroke-width="2.400" fill="none" stroke-linecap="round"/>`
		);
		return (
			steh(92, 125, 1, 'zeigenHoch', 1, buschen, {}, 3.1) +
			steh(142, 130, 1, 'zeigenHoch', 0, buschen) +
			steh(196, 128, 1, 'zeigenHoch', 2, buschen) +
			steh(246, 123, 1, 'winken', 5, {}, {}, 3)
		);
	},
	// Ostern: Eier suchen
	ostern: () => {
		const ei = (x, y, f, w = 0) =>
			`<g transform="translate(${x} ${y}) rotate(${w})"><path d="M-5 0q0-8 5-9t5 9a5 4.500 0 0 1-10 0z" fill="${f}"/><path d="M-4.600-1.500l2.300 2 2.300-2 2.300 2 2.300-2" fill="none" stroke="#fff" stroke-width="1.300"/></g>`;
		return (
			busch(258, 126, 1.25) +
			ei(236, 129, '#d5483c', -12) +
			ei(276, 131, '#f2c14e', 14) +
			steh(204, 129, 1, 'buecken', 5) +
			korb(150, 132, ei(144, 122, '#3f8dbf', -14) + ei(151, 120, '#d5483c') + ei(158, 122, '#f2c14e', 14)) +
			steh(114, 128, 1, 'zeigen', 1) +
			steh(72, 123, 1, 'halten', 3, { vorne: (h) => ei(r1(h[0] + 4), r1(h[1]), '#7a5ab0') }, {}, 3)
		);
	},
	// Pfingsten: Windräder
	wind: () => {
		const rad = (f, g) =>
			amStab(
				(x, y) =>
					`${[0, 90, 180, 270].map((w, i) => `<path transform="translate(${x} ${y}) rotate(${w + 20})" d="M0 0Q3-14 14-13L0 0z" fill="${i % 2 ? f : g}"/>`).join('')}<circle cx="${x}" cy="${y}" r="2.400" fill="#fff"/>`
			);
		return (
			steh(100, 127, 1, 'zeigenHoch', 2, rad('#d5483c', '#f2c14e')) +
			steh(162, 131, 1, 'zeigenHoch', 0, rad('#2f8f86', '#8fd0e6')) +
			steh(216, 127, 1, 'laufen2', 4, rad('#7a5ab0', '#e59ab8')) +
			'<path d="M50 62h42q9 0 8-7t-9-5M66 76h70q8 0 8 6M210 48h36q9 0 8-7t-9-5" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".8"/>'
		);
	},
	// Danke sagen: Blumen schenken
	danke: () =>
		steh(118, 129, 1, 'halten', 0, {
			griff: [
				[142, 100],
				[138, 104]
			],
			vorne: () =>
				'<path d="M136 108l11-4 2-16-18 3z" fill="#fffdf6" stroke="#d9cdb1"/><path d="M132 87h0M147 84h0M140 80h0" stroke="#d5483c" stroke-width="9" stroke-linecap="round"/><path d="M138 88h0M144 91h0" stroke="#f2c14e" stroke-width="7" stroke-linecap="round"/>'
		}) +
		figur(204, 130, 4.1, -1, POSE.zeigen, LEITENDE[1], { griff: [[176, 100], null] }).svg +
		steh(256, 124, -1, 'winken', 2, {}, {}, 2.9) +
		herz(160, 52, 1.6) +
		herz(184, 40, 0.9, '#e59ab8') +
		herz(138, 44, 0.8, '#e59ab8'),
	// Ferien: ab ins Freie
	ferien: () =>
		steh(104, 127, 1, 'laufen', 2, {}, { rucksack: '#c0501a' }) +
		mitHut(
			160,
			131,
			1,
			'armeHoch',
			0,
			'<path d="M-14-4Q0-9 14-4Q0 0-14-4z" fill="#e8cf8c"/><path d="M-8-5Q-8-15 0-15T8-5z" fill="#f2dfa8"/><path d="M-8-6.500Q0-9 8-6.500" stroke="#d5483c" stroke-width="2" fill="none"/>'
		) +
		'<ellipse cx="214" cy="102" rx="20" ry="7" fill="none" stroke="#fff" stroke-width="8"/><path d="M195 100q2-5 9-6M224 95q8 2 9 7M212 109.500q8 0 14-3" stroke="#d5483c" stroke-width="8" fill="none"/>' +
		steh(214, 128, -1, 'winken', 1) +
		ball(258, 122, 11, '#3f8dbf') +
		`${schatten(66, 131, 15)}<path d="M52 131v-21h28v21z" fill="#a9673c"/><path d="M60 110v-6h12v6" fill="none" stroke="#6e4022" stroke-width="2.600"/><path d="M58 110v21M74 110v21" stroke="#6e4022" stroke-width="2"/><path d="M63 117h6v6h-6z" fill="#f2c14e"/>`,
	// Schnee
	schnee: () =>
		`<ellipse cx="160" cy="133" rx="140" ry="9" fill="#fff" opacity=".92"/><path d="M40 131q20-9 38 0M232 132q22-10 46 0" fill="#fff"/>` +
		`<ellipse cx="160" cy="130" rx="24" ry="3" fill="#7c93ab" opacity=".35"/><circle cx="160" cy="114" r="18" fill="#fff"/><path d="M168 98a18 18 0 0 1 2 31a18 18 0 0 0-2-31z" fill="#c9d9e8"/><circle cx="160" cy="89" r="12.500" fill="#fff"/><path d="M165 78a12.500 12.500 0 0 1 1 22a14 14 0 0 0-1-22z" fill="#c9d9e8"/><path d="M155 86h0M164 86h0M160 107h0M160 116h0" stroke="#26303a" stroke-width="3.200" stroke-linecap="round"/><path d="M160 90l12 2.500-12 2z" fill="#e8752c"/><path d="M149 99q11 6 23 0" stroke="#d5483c" stroke-width="4.500" fill="none" stroke-linecap="round"/><path d="M168 101l4 12" stroke="#d5483c" stroke-width="4.500" stroke-linecap="round"/><path d="M149 79h22M153 78v-12h14v12z" stroke="#2b2f3a" stroke-width="3" fill="#2b2f3a"/><path d="M143 108l-16-9M177 108l17-11" stroke="#6e4c26" stroke-width="2.600" stroke-linecap="round"/>` +
		mitHut(104, 129, 1, 'zeigen', 3, HUT.winter) +
		mitHut(222, 129, -1, 'halten', 1, HUT.winter.replace('#d5483c', '#2f8f86'), { vorne: (h) => `<circle cx="${r1(h[0])}" cy="${r1(h[1] - 3)}" r="6" fill="#fff"/>` }) +
		mitHut(264, 123, -1, 'armeHoch', 2, HUT.winter.replace('#d5483c', '#7a5ab0'), {}, {}, 3) +
		'<path d="M70 40h0M96 24h0M126 52h0M190 34h0M214 58h0M246 28h0M274 50h0M112 74h0M58 70h0M230 80h0" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
	// Erinnern: Lichter am Boden
	lichter: () =>
		glanz('li', 160, 112, 52) +
		sitz(98, 124, 1, 'knien', 3, { griff: [[126, 112], null] }) +
		steh(216, 126, -1, 'warten', 1) +
		steh(256, 120, -1, 'stehen', 5, {}, {}, 2.9) +
		[
			[136, 128, '#d5483c'],
			[156, 131, '#f2c14e'],
			[176, 128, '#d5483c'],
			[146, 121, '#8fd0e6'],
			[167, 121, '#e59ab8']
		]
			.map(
				([x, y, f]) =>
					`${schatten(x, y, 7)}<path d="M${x} ${y - 11}q-3.600-3.500 0-9q3.600 5.500 0 9z" fill="#ffb02e"/><path d="M${x - 5.5} ${y - 13}h11l-1.200 13h-8.600z" fill="${f}" opacity=".82"/><path d="M${x - 3.5} ${y - 11}l.7 9" stroke="#fff" stroke-width="1.300" opacity=".7"/>`
			)
			.join(''),
	// Kinderrechte: Kinder mit Tafeln
	rechte: () => {
		const tafel = (inhalt, f) => amStab((x, y) => `<path d="M${x - 14} ${y - 17}h28v21h-28z" fill="#fffdf6" stroke="${f}" stroke-width="2.200"/>${inhalt(x, y - 6.5)}`);
		return (
			steh(
				96,
				126,
				1,
				'zeigenHoch',
				1,
				tafel((x, y) => herz(x, y, 1.1), '#d5483c')
			) +
			steh(
				158,
				131,
				1,
				'zeigenHoch',
				0,
				tafel((x, y) => `<path d="M${x - 9} ${y + 6}v-7l9-7 9 7v7z" fill="#2f8f86"/><path d="M${x - 2} ${y + 6}v-6h4v6z" fill="#fff"/>`, '#2f8f86')
			) +
			steh(
				218,
				127,
				1,
				'zeigenHoch',
				4,
				tafel(
					(x, y) =>
						`<path d="M${x - 9} ${y + 5}q4.500-4 9 0 4.500-4 9 0v-10q-4.500-4-9 0-4.500-4-9 0z" fill="#3f8dbf"/><path d="M${x} ${y - 5}v10" stroke="#fff" stroke-width="1.300"/>`,
					'#3f8dbf'
				)
			) +
			steh(272, 122, -1, 'winken', 3, {}, {}, 2.9)
		);
	},
	// Lager
	lager: () =>
		zelt(222, 126, 1.3) + steh(112, 129, 1, 'tragen', 1, { vorne: DING.holz }) + steh(160, 131, 1, 'winken', 5) + steh(72, 124, 1, 'gehen', 2, {}, { rucksack: '#2f6f9a' }, 3),
	// Zirkus
	zirkus: () =>
		'<path d="M44 26h232l-14 30q-14-10-24 2-12-12-26 0-14-12-26 0-13-12-26 0-14-12-26 0-13-12-26 0-12-10-26 0-9-10-24-2z" fill="#d5483c"/><path d="M74 26l-6 28q9-4 16 4l8-32zM128 26l-2 32q13-11 26 0l-1-32zM184 26l3 32q14-11 26 0l-9-32zM236 26l12 30q7-5 14-1l14-29z" fill="#fff4dc"/><path d="M44 26h232" stroke="#f2c14e" stroke-width="4"/>' +
		`${schatten(160, 132, 28)}<path d="M136 131l4-15h40l4 15z" fill="#3f8dbf"/><path d="M146 131l3-15h8v15zM167 131v-15h8l3 15z" fill="#f2c14e"/><path d="M138 116h44" stroke="#fff" stroke-width="3"/>` +
		steh(160, 115, 1, 'strecken', 3, {}, {}, 2.9) +
		mitHut(100, 129, 1, 'armeHoch', 0, HUT.clown, {}, { jacke: '#f2c14e' }, 2.7) +
		ball(76, 72, 4.5, '#d5483c') +
		ball(100, 60, 4.5, '#2f8f86') +
		ball(125, 72, 4.5, '#7a5ab0') +
		mitHut(
			224,
			129,
			-1,
			'zeigen',
			1,
			'<path d="M-10-5h20M-7-5.500V-19H7v13.500z" stroke="#2b2f3a" stroke-width="3" fill="#2b2f3a"/><path d="M-7-9H7" stroke="#d5483c" stroke-width="3"/>',
			{},
			{ jacke: '#c0392b' }
		),
	// Ritterburg und Märchen
	ritter: () =>
		'<path d="M214 132V62h8v7h9v-7h10v7h9v-7h8v70z" fill="#b3aa98"/><path d="M243 69h7v-7h8v70h-15z" fill="#8f8775"/><path d="M228 132v-17a8 8 0 0 1 16 0v17z" fill="#4a3a26"/><path d="M231 82h6v11h-6z" fill="#4a3a26"/><path d="M218 78h7M247 84h8M218 100h8M248 104h8M219 120h6" stroke="#7d7464" stroke-width="1.300"/><path d="M236 62V42" stroke="#6e4c26" stroke-width="2"/><path d="M236 42l17 5-17 5z" fill="#d5483c"/>' +
		mitHut(116, 129, 1, 'zeigen', 1, HUT.ritter, {
			vorne: (h) =>
				`<path d="M${r1(h[0] - 3)} ${r1(h[1])}l28-14" stroke="#cfd8de" stroke-width="3.400" stroke-linecap="round"/><path d="M${r1(h[0])} ${r1(h[1] - 6)}l4 9" stroke="#c98f24" stroke-width="3" stroke-linecap="round"/>`
		}) +
		'<path d="M88 98h22v13q0 12-11 16-11-4-11-16z" fill="#3f8dbf" stroke="#f2c14e" stroke-width="2.200"/><path d="M99 100v24M90 109h18" stroke="#f2c14e" stroke-width="2.600"/>' +
		mitHut(178, 131, -1, 'winken', 5, HUT.krone, {}, { jacke: '#e59ab8' }) +
		mitHut(62, 123, 1, 'halten', 4, HUT.zauber, {}, {}, 2.9),
	// Piraten und Schatzkarte
	piraten: () =>
		'<ellipse cx="236" cy="130" rx="56" ry="5" fill="#8fd0e6"/><path d="M186 104h98q-4 25-22 26h-54q-18-1-22-26z" fill="#8a5a2e"/><path d="M186 104h98l-1.500 7H187.500z" fill="#b98548"/><path d="M196 118h78" stroke="#6b431f" stroke-width="1.400"/><path d="M236 104V34" stroke="#6b431f" stroke-width="4"/><path d="M239 42q32 6 30 50-16-8-30-4z" fill="#fff6e0"/><path d="M233 50q-28 8-28 40 16-7 28-3z" fill="#efe0bd"/><path d="M236 24h24l-5 6 5 6h-24z" fill="#2b2f3a"/><circle cx="246" cy="30" r="2.600" fill="#fff"/>' +
		mitHut(112, 129, 1, 'halten', 0, HUT.pirat, {
			griff: [
				[134, 98],
				[128, 101]
			],
			vorne: () =>
				'<path d="M124 86l10 2 10-2 10 2v20l-10-2-10 2-10-2z" fill="#f6ecd2" stroke="#b79b62"/><path d="M129 101q6-8 11-3t8-6" stroke="#d5483c" stroke-width="1.800" stroke-dasharray="2.500 2.500" fill="none"/><path d="M146 90l5 5M151 90l-5 5" stroke="#d5483c" stroke-width="2"/>'
		}) +
		mitHut(
			170,
			131,
			-1,
			'zeigen',
			1,
			'<path d="M-9.500-4Q-9-15 0-15T9.500-5Q0-9-9.500-4z" fill="#d5483c"/><path d="M-9-5l-9 5 8 1z" fill="#b5372c"/><path d="M-4-11h0M2-12h0M6-9h0" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>'
		) +
		mitHut(66, 123, 1, 'zeigen', 3, HUT.pirat, {}, {}, 2.9),
	// Weltraum
	weltraum: () =>
		`${schatten(232, 132, 26)}<path d="M206 131l8-26 6 20zM258 131l-8-26-6 20z" fill="#d5483c"/><path d="M212 118Q208 56 232 26Q256 56 252 118z" fill="#eef2f4"/><path d="M232 26Q256 56 252 118h-9Q248 60 232 26z" fill="#c3ced6"/><path d="M220 44Q225 34 232 26q7 8 12 18z" fill="#d5483c"/><circle cx="231" cy="68" r="8.500" fill="#3f8dbf" stroke="#f2c14e" stroke-width="3"/><path d="M212 104h40v6h-40z" fill="#2f8f86"/>` +
		mitHut(118, 129, 1, 'winken', 1, HUT.helm, {}, { jacke: '#dfe6ea', hose: '#b9c4cc' }) +
		mitHut(172, 131, 1, 'zeigenHoch', 0, HUT.helm, {}, { jacke: '#dfe6ea', hose: '#b9c4cc' }) +
		mitHut(70, 123, 1, 'gehen', 4, HUT.helm, {}, { jacke: '#dfe6ea', hose: '#b9c4cc' }, 2.9) +
		'<path d="M92 34l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM150 24l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500zM186 44l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#ffd34e"/>',
	// Sternwarte
	sternwarte: () =>
		'<path d="M178 132l12-38M206 132l-12-38M192 132V94" stroke="#7f5f33" stroke-width="3.400" stroke-linecap="round"/><path d="M160 104l58-42 8 11-58 42z" fill="#3f6f9a"/><path d="M216 60l11-8 12 16-11 8z" fill="#f2c14e"/><path d="M163 108l58-42" stroke="#8fc0dd" stroke-width="2.400"/>' +
		steh(136, 130, 1, 'halten', 0, { griff: [[160, 108], null] }) +
		steh(88, 125, 1, 'zeigenHoch', 1, {}, {}, 3) +
		sitz(250, 128, -1, 'schneider', 3) +
		'<path d="M112 30l2.500 6.500 6.500 2.500-6.500 2.500-2.500 6.500-2.500-6.500-6.500-2.500 6.500-2.500zM264 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM170 34l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#ffe08a"/><path d="M60 34l24-10 20 8" stroke="#ffe08a" stroke-width="1" fill="none" opacity=".7"/><path d="M60 34h0M84 24h0M104 32h0" stroke="#ffe08a" stroke-width="4" stroke-linecap="round"/>',
	// Unter Wasser
	tauchen: () =>
		'<path d="M52 20h216q10 0 10 10v102H42V30q0-10 10-10z" fill="#3f9dbd" opacity=".5"/><path d="M42 126q30-9 60-2t60-1 58 0 58-1v11H42z" fill="#e6d3a4"/><path d="M212 128l6-34h44l10 34z" fill="#7a5a36"/><path d="M216 104h50M214 114h54" stroke="#543b1e" stroke-width="1.500"/><path d="M238 94V62M238 66l18 8-18 7" stroke="#543b1e" stroke-width="3" fill="#d9cba8"/><circle cx="232" cy="108" r="4.500" fill="#23465a"/><path d="M58 128q-7-14 0-24t0-22M70 128q6-12 0-20t0-16" stroke="#2f8f5f" stroke-width="4" fill="none" stroke-linecap="round"/>' +
		mitHut(116, 126, 1, 'strecken', 0, HUT.taucher) +
		mitHut(172, 128, 1, 'zeigen', 1, HUT.taucher) +
		fisch(196, 44, 1, '#f28c38') +
		fisch(88, 46, -1, '#f2c14e', 0.8) +
		fisch(148, 40, 1, '#d5483c', 0.7) +
		'<path d="M136 62h0M141 52h0M193 72h0M199 62h0" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/>',
	// Detektive auf Spurensuche
	detektiv: () => {
		const lupe = (h, r) =>
			`<path d="M${r1(h[0])} ${r1(h[1])}l${r * 7}-6" stroke="#6e4626" stroke-width="3.400" stroke-linecap="round"/><circle cx="${r1(h[0] + r * 14)}" cy="${r1(h[1] - 11)}" r="8.500" fill="#cfeaf2" fill-opacity=".7" stroke="#c98f24" stroke-width="2.600"/>`;
		return (
			'<path d="M214 130h0M226 127h0M239 130h0M251 127h0M264 130h0" stroke="#5a4326" stroke-width="7" stroke-linecap="round" opacity=".6"/><path d="M219 130h0M231 127h0M244 130h0M256 127h0M269 130h0" stroke="#5a4326" stroke-width="4" stroke-linecap="round" opacity=".6"/>' +
			mitHut(172, 129, 1, 'buecken', 0, HUT.detektiv, { vorne: (h, s, r) => lupe(h, r) }, { jacke: '#b58a4e' }) +
			mitHut(116, 128, 1, 'halten', 1, HUT.detektiv, {
				vorne: (h) =>
					`<path d="M${r1(h[0] - 5)} ${r1(h[1] - 13)}h15v19h-15z" fill="#fffdf6" stroke="#cbb98e"/><path d="M${r1(h[0] - 2)} ${r1(h[1] - 8)}h9M${r1(h[0] - 2)} ${r1(h[1] - 4)}h9M${r1(h[0] - 2)} ${r1(h[1])}h6" stroke="#8a7a5c" stroke-width="1.300"/>`
			}) +
			steh(72, 122, 1, 'zeigen', 3, {}, {}, 2.9)
		);
	},
	// Zeitmaschine
	zeitmaschine: () =>
		`${schatten(162, 132, 44)}<path d="M122 131V66q0-14 14-14h52q14 0 14 14v65z" fill="#8f9ba5"/><path d="M190 52q12 0 12 14v65h-14V52z" fill="#6f7b86"/><path d="M134 131V80h32v51z" fill="#2b3f55"/><path d="M137 128V83h26v45z" fill="#8fd0e6" opacity=".55"/><circle cx="184" cy="82" r="13" fill="#fffdf6" stroke="#c98f24" stroke-width="3"/><path d="M184 82v-8M184 82l6 3" stroke="#26303a" stroke-width="2.200" stroke-linecap="round"/><path d="M176 106h0M184 106h0M192 106h0" stroke="#d5483c" stroke-width="5.500" stroke-linecap="round"/><path d="M176 117h16" stroke="#f2c14e" stroke-width="4" stroke-linecap="round"/><path d="M148 52v-12M176 52v-12" stroke="#5a6670" stroke-width="3"/><circle cx="148" cy="37" r="4.500" fill="#f2c14e"/><circle cx="176" cy="37" r="4.500" fill="#d5483c"/><path d="M162 44l-6-10 9 3-4-11" fill="none" stroke="#ffe08a" stroke-width="2.200" stroke-linejoin="round"/>` +
		steh(150, 128, 1, 'winken', 0, {}, {}, 2.7) +
		steh(94, 129, 1, 'zeigen', 1) +
		mitHut(236, 129, -1, 'zeigenHoch', 2, HUT.ritter) +
		mitHut(276, 123, -1, 'winken', 5, HUT.krone, {}, {}, 2.9),
	// Dschungel und Safari
	dschungel: () =>
		palme(258, 130, 1.25) +
		palme(48, 130, 1.1) +
		busch(288, 131, 1) +
		mitHut(112, 128, 1, 'zeigen', 3, HUT.forscher, {}, { rucksack: '#c0501a' }) +
		mitHut(166, 131, 1, 'halten', 1, HUT.forscher, {
			vorne: (h) =>
				`<path d="M${r1(h[0] - 1)} ${r1(h[1] - 9)}h13v7h-13zM${r1(h[0] + 3)} ${r1(h[1] - 3)}h8v4h-8z" fill="#2b2f3a"/><circle cx="${r1(h[0] + 12)}" cy="${r1(h[1] - 5.5)}" r="3" fill="#8fd0e6"/>`
		}) +
		'<path d="M222 126q-12-1-11-13t12-11q10 1 9 13t-10 11z" fill="#8a5a36"/><circle cx="221" cy="93" r="10" fill="#8a5a36"/><circle cx="210" cy="92" r="4" fill="#d9a878"/><circle cx="232" cy="92" r="4" fill="#d9a878"/><path d="M214 95a7 6.500 0 0 1 14 0a7 6 0 0 1-14 0z" fill="#e6bd90"/><path d="M218 90h0M225 90h0" stroke="#26180e" stroke-width="2.600" stroke-linecap="round"/><path d="M218 97q3.500 3 7 0" stroke="#7a3a24" stroke-width="1.400" fill="none"/><path d="M230 122q14 2 12-12t-9-5" stroke="#8a5a36" stroke-width="3.400" fill="none" stroke-linecap="round"/><path d="M212 108l-12 6M232 108l4-12" stroke="#8a5a36" stroke-width="4" stroke-linecap="round"/>',
	// Marktstand
	markt: () =>
		'<path d="M116 132V46M204 132V46" stroke="#7f5f33" stroke-width="4"/>' +
		steh(160, 124, 1, 'winken', 5, {}, {}, 2.9) +
		`<path d="M108 106h104v26H108z" fill="#b98548"/><path d="M108 106h104v5H108z" fill="#dcb274"/><path d="M125 111v21M143 111v21M160 111v21M178 111v21M195 111v21" stroke="#8a5f2e" stroke-width="1.300"/><g transform="translate(0 -20)"><path d="M104 62h112l8 18H96z" fill="#d5483c"/><path d="M122 62l-4 18h16l2-18zM152 62l-1 18h18l-1-18zM184 62l2 18h16l-4-18z" fill="#fff4dc"/><path d="M96 80a7 6 0 0 0 16 0a8 6 0 0 0 16 0a8 6 0 0 0 16 0a8 6 0 0 0 16 0a8 6 0 0 0 16 0a8 6 0 0 0 16 0a8 6 0 0 0 16 0a8 6 0 0 0 16 0z" fill="#b5372c"/></g>` +
		'<path d="M116 103h0M124 101h0M132 103h0" stroke="#d5483c" stroke-width="9" stroke-linecap="round"/><path d="M184 103h0M192 101h0M200 103h0" stroke="#f2a53c" stroke-width="9" stroke-linecap="round"/><path d="M146 105v-9h9v9z" fill="#3f8dbf"/>' +
		steh(76, 128, 1, 'zeigen', 1) +
		steh(250, 128, -1, 'halten', 0, { vorne: (h) => korb(r1(h[0]), r1(h[1] + 10)) }),
	// Post austragen
	post: () => {
		const brief = (x, y, w) =>
			`<g transform="translate(${x} ${y}) rotate(${w})"><path d="M-9-6H9V6H-9z" fill="#fffdf6" stroke="#cbb98e"/><path d="M-9-6L0 1 9-6" fill="none" stroke="#b9a880" stroke-width="1.300"/><circle cy="2" r="2.200" fill="#d5483c"/></g>`;
		return (
			`${schatten(232, 132, 13)}<path d="M228 132V98h8v34z" fill="#7f5f33"/><path d="M212 100V80q0-10 10-10h20q10 0 10 10v20z" fill="#f2c14e"/><path d="M242 70q10 0 10 10v20h-10z" fill="#d9a22e"/><path d="M218 82h22" stroke="#6b4a12" stroke-width="3" stroke-linecap="round"/><path d="M252 82h8v-7" stroke="#d5483c" stroke-width="3" fill="none"/>` +
			steh(186, 130, 1, 'zeigen', 0, { griff: [[208, 92], null], vorne: () => brief(214, 86, -8) }) +
			steh(118, 128, 1, 'laufen', 1, { vorne: (h) => brief(r1(h[0] + 5), r1(h[1] - 3), 12) }, { rucksack: '#c0501a' }) +
			steh(72, 123, 1, 'winken', 3, { vorne: (h) => brief(r1(h[0]), r1(h[1] - 5), -14) }, {}, 2.9) +
			brief(150, 48, 18) +
			brief(98, 40, -20)
		);
	},
	// Arche Noah
	arche: () =>
		'<path d="M52 122q12-7 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0v12H52z" fill="#4f9fc4"/><path d="M84 92h152q-6 32-32 33H116q-26-1-32-33z" fill="#a9703a"/><path d="M84 92h152l-2 7H86z" fill="#cf9a5a"/><path d="M96 108h128M104 117h112" stroke="#7a4e24" stroke-width="1.500"/><path d="M128 92V70h64v22z" fill="#dcb274"/><path d="M120 72l40-20 40 20z" fill="#c0503a"/><path d="M150 92V78h18v14z" fill="#5a3a1c"/>' +
		'<path d="M210 92V62q0-7 8-8l6-3v6l-6 3v32z" fill="#f2b84a"/><path d="M213 68h0M216 77h0M212 85h0" stroke="#b5721c" stroke-width="3.400" stroke-linecap="round"/><path d="M92 92q0-14 13-14t13 14z" fill="#9aa5ad"/><circle cx="96" cy="78" r="8" fill="#9aa5ad"/><path d="M90 80q-7 3-5 12" stroke="#9aa5ad" stroke-width="4.500" fill="none" stroke-linecap="round"/><path d="M99 75a5 6 0 0 1 6 6l-5 2z" fill="#7f8a93"/><path d="M93 76h0" stroke="#26303a" stroke-width="2.200" stroke-linecap="round"/>' +
		'<path d="M52 123q12 7 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0v11H52z" fill="#7cc0dc"/>' +
		steh(140, 91, 1, 'winken', 1, {}, {}, 2.2) +
		steh(182, 91, -1, 'winken', 0, {}, {}, 2.2) +
		'<path d="M96 46a64 44 0 0 1 128 0" transform="translate(0 6)" fill="none" stroke="#d5483c" stroke-width="4" opacity=".85"/><path d="M101 52a59 39 0 0 1 118 0" fill="none" stroke="#f2c14e" stroke-width="4" opacity=".85"/><path d="M106 52a54 34 0 0 1 108 0" fill="none" stroke="#3f8dbf" stroke-width="4" opacity=".85"/>',
	// Forschen
	forscher: () =>
		steh(100, 122, 1, 'zeigen', 1, { griff: [[132, 78], null] }, { jacke: '#eef2f4' }) +
		steh(
			222,
			122,
			-1,
			'halten',
			3,
			{
				griff: [
					[194, 86],
					[200, 88]
				]
			},
			{ jacke: '#eef2f4' }
		) +
		tisch(160, 106, 112) +
		'<path d="M133 101l8-14v-10h8v10l8 14z" fill="#e8f4f8" stroke="#a9bcc6"/><path d="M137 95h16l4 6h-24z" fill="#5aa85f"/><path d="M140 77h10" stroke="#a9bcc6" stroke-width="2.400"/><path d="M143 71h0M148 62h0M141 55h0" stroke="#8fd08f" stroke-width="6" stroke-linecap="round"/><path d="M166 101V78h9v23z" fill="#e8f4f8" stroke="#a9bcc6"/><path d="M166.500 88h8v12.500h-8z" fill="#d5483c"/><path d="M180 101V84h9v17z" fill="#e8f4f8" stroke="#a9bcc6"/><path d="M180.500 92h8v8.500h-8z" fill="#3f8dbf"/><path d="M112 101q0-8 8-8t8 8z" fill="#8a6535"/><path d="M120 93q-1-7-7-8 0 7 7 8 0-9 7-11 1 8-7 11z" fill="#5aa85f"/>'
});

mkdirSync(ZIEL, { recursive: true });
for (const [name, zeichne] of Object.entries(SZENEN)) {
	const roh = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140" width="320" height="140"><g transform="translate(160 134) scale(${OHNE_ZOOM.has(name) ? 1 : 1.13}) translate(-160 -134)">${zeichne()}</g></svg>`;
	const { data } = optimize(roh, {
		multipass: true,
		plugins: ['preset-default']
	});
	writeFileSync(join(ZIEL, `${name}.svg`), `${data}\n`);
	console.log(name, `${r1(gzipSync(data).length / 1000)} KB gepackt`);
}
