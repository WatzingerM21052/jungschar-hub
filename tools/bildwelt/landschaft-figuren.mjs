// Figuren für die Szenen der Startseiten-Welten (Szenen je Tageszeit, 6.12.):
// Menschen in Seitenansicht mit Gelenken, damit dieselbe Figur stehen, gehen,
// laufen, sitzen, liegen, ziehen oder tragen kann. Stil wie die Landschaft:
// flache Formen, eine Licht- und eine Schattenseite, kein Umriss.
//
// Maße in Einheiten, `s` macht daraus Pixel (Kind 2.6, Jugendliche 2.9,
// Leitung 3.1). Winkel in Grad: 0 = gerade nach unten, positiv = in
// Blickrichtung nach vorn, 180 = gerade nach oben.

const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;

// Haut hell bis leicht gebräunt, Haare nie heller als Honigblond: So heben sich
// Gesicht, Haar, Gewand und heller Weg auch klein noch voneinander ab.
export const HAUT = ['#f6d3b3', '#f0c5a0', '#ecbd96', '#e6b48b'];
export const HAAR = {
	schwarz: '#231912',
	dunkel: '#3b2a1e',
	braun: '#6b4a2f',
	blond: '#94622c',
	hell: '#a8702f',
	rot: '#a5502a',
	grau: '#77716a'
};
/**
 * Die feste Besetzung: sechs Kinder, die in allen Bildern gleich aussehen
 * (Jacke, Haar, Frisur, Hose), dazu eine Leiterin und ein Leiter mit Halstuch.
 */
export const KINDER = [
	{ jacke: '#d5483c', haut: HAUT[0], haar: HAAR.braun, frisur: 'zopf', hose: '#46618a' },
	{ jacke: '#3f8dbf', haut: HAUT[2], haar: HAAR.schwarz, frisur: 'locken', hose: '#5a4a3a' },
	{ jacke: '#f2b53c', haut: HAUT[1], haar: HAAR.rot, frisur: 'kurz', hose: '#3f5a8a' },
	{ jacke: '#2f8f86', haut: HAUT[0], haar: HAAR.dunkel, frisur: 'dutt', hose: '#6a4a5a' },
	{ jacke: '#7a5ab0', haut: HAUT[1], haar: HAAR.braun, frisur: 'kurz', hose: '#4a5a4a' },
	{ jacke: '#b84a7a', haut: HAUT[3], haar: HAAR.dunkel, frisur: 'lang', hose: '#3a4656' }
];
export const LEITENDE = [
	{ jacke: '#6a7f3c', haut: HAUT[1], haar: HAAR.braun, frisur: 'kurz', hose: '#4a4238', tuch: '#f2c14e' },
	{ jacke: '#1f5a6b', haut: HAUT[0], haar: HAAR.blond, frisur: 'lang', hose: '#3a4656', tuch: '#f2c14e' }
];
/** Kind aus der Besetzung, mit Zusätzen (Mütze, Rucksack …). */
export const kindNr = (i, mehr = {}) => ({ ...KINDER[i % KINDER.length], ...mehr });

const HOSE = '#3a4656';
const SCHUH = '#2f2722';

/** Farbe abdunkeln (f < 1) oder aufhellen (f > 1). */
export function ton(hex, f) {
	const n = parseInt(hex.slice(1), 16);
	const k = (c) => Math.max(0, Math.min(255, Math.round(f > 1 ? c + (255 - c) * (f - 1) : c * f)));
	const [rr, gg, bb] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(k);
	return `#${((1 << 24) | (rr << 16) | (gg << 8) | bb).toString(16).slice(1)}`;
}

/* ── Posen: rumpf (Neigung), bein vorne/hinten [Oberschenkel, Unterschenkel], arm vorne/hinten [Oberarm, Unterarm] ── */
export const POSE = {
	stehen: {
		rumpf: 0,
		bein: [
			[4, 2],
			[-4, -2]
		],
		arm: [
			[8, 14],
			[-6, -2]
		]
	},
	warten: {
		rumpf: -2,
		bein: [
			[6, 4],
			[-3, -3]
		],
		arm: [
			[22, 70],
			[-4, 6]
		]
	},
	gehen: {
		rumpf: 4,
		bein: [
			[24, 6],
			[-20, -38]
		],
		arm: [
			[-22, -6],
			[24, 44]
		]
	},
	gehen2: {
		rumpf: 4,
		bein: [
			[-6, -22],
			[16, 14]
		],
		arm: [
			[16, 34],
			[-14, -4]
		]
	},
	laufen: {
		rumpf: 14,
		bein: [
			[50, -8],
			[-34, -92]
		],
		arm: [
			[-40, 40],
			[56, 110]
		]
	},
	laufen2: {
		rumpf: 14,
		bein: [
			[-20, -70],
			[40, 10]
		],
		arm: [
			[52, 110],
			[-36, 30]
		]
	},
	fangen: {
		rumpf: 10,
		bein: [
			[34, 4],
			[-24, -50]
		],
		arm: [
			[96, 104],
			[80, 90]
		]
	},
	armeHoch: {
		rumpf: 0,
		bein: [
			[6, 2],
			[-6, -2]
		],
		arm: [
			[126, 152],
			[228, 206]
		]
	},
	strecken: {
		rumpf: -6,
		bein: [
			[10, 4],
			[-10, -4]
		],
		arm: [
			[136, 156],
			[224, 204]
		]
	},
	winken: {
		rumpf: 0,
		bein: [
			[4, 2],
			[-4, -2]
		],
		arm: [
			[122, 156],
			[-6, -2]
		]
	},
	zeigen: {
		rumpf: 0,
		bein: [
			[6, 2],
			[-4, -2]
		],
		arm: [
			[100, 100],
			[-4, 4]
		]
	},
	zeigenHoch: {
		rumpf: -4,
		bein: [
			[6, 2],
			[-4, -2]
		],
		arm: [
			[118, 126],
			[-4, 4]
		]
	},
	halten: {
		rumpf: 0,
		bein: [
			[4, 2],
			[-4, -2]
		],
		arm: [
			[24, 92],
			[10, 70]
		]
	},
	tragen: {
		rumpf: -4,
		bein: [
			[10, 4],
			[-8, -6]
		],
		arm: [
			[30, 96],
			[22, 92]
		]
	},
	ziehen: {
		rumpf: -26,
		bein: [
			[34, 12],
			[-4, -4]
		],
		arm: [
			[74, 82],
			[66, 76]
		]
	},
	buecken: {
		rumpf: 52,
		bein: [
			[10, -6],
			[-8, -10]
		],
		arm: [
			[50, 30],
			[40, 20]
		]
	},
	graben: {
		rumpf: 34,
		bein: [
			[30, 2],
			[-12, -16]
		],
		arm: [
			[60, 30],
			[40, 60]
		]
	},
	knien: {
		rumpf: 8,
		bein: [
			[80, 0],
			[-10, -96]
		],
		arm: [
			[40, 70],
			[30, 60]
		],
		kniet: true
	},
	// sitzend (Ursprung = Sitzfläche)
	sitzen: {
		rumpf: 4,
		bein: [
			[88, 6],
			[84, -2]
		],
		arm: [
			[22, 70],
			[10, 56]
		],
		sitzt: true
	},
	sitzenHalten: {
		rumpf: 8,
		bein: [
			[88, 6],
			[84, -2]
		],
		arm: [
			[40, 96],
			[30, 90]
		],
		sitzt: true
	},
	sitzenStock: {
		rumpf: 10,
		bein: [
			[88, 6],
			[84, -2]
		],
		arm: [
			[60, 76],
			[52, 70]
		],
		sitzt: true
	},
	sitzenZurueck: {
		rumpf: -10,
		bein: [
			[80, 10],
			[86, 2]
		],
		arm: [
			[-30, -10],
			[-40, -20]
		],
		sitzt: true
	},
	sitzenErzaehlen: {
		rumpf: 6,
		bein: [
			[88, 6],
			[84, -2]
		],
		arm: [
			[110, 130],
			[20, 60]
		],
		sitzt: true
	},
	// griff: Hände an festen Stellen (nach vorn, nach oben, ab Hüfte) statt nach Winkeln
	sitzenGitarre: {
		rumpf: -3,
		bein: [
			[88, 4],
			[80, -4]
		],
		arm: [
			[0, 0],
			[0, 0]
		],
		griff: [
			[2.5, 2.5],
			[5.1, 4.5]
		],
		sitzt: true
	},
	schneider: {
		rumpf: 3,
		bein: [
			[84, -70],
			[80, -96]
		],
		arm: [
			[26, 70],
			[16, 60]
		],
		sitzt: true,
		gekreuzt: true
	},
	sitzenGestreckt: {
		rumpf: 2,
		bein: [
			[90, 90],
			[88, 88]
		],
		arm: [
			[20, 40],
			[-20, -10]
		],
		sitzt: true
	}
};

const L = { ober: 2.3, unter: 2.25, rumpf: 5.6, hals: 0.9, kopf: 2.65, oberarm: 2.7, unterarm: 2.55 };

/**
 * Eine Figur. (x, y): Füße (stehend) bzw. Sitzfläche (Pose mit `sitzt`).
 * k: { jacke, hose, haut, haar, frisur ('kurz' | 'zopf' | 'lang' | 'locken' | 'dutt'),
 *      muetze?, tuch? (Halstuch), kappe? (Schirmkappe), rucksack? }
 * dazu.vorne / dazu.hinten(hand, s, r): etwas in der Hand; dazu.vorKopf: über allem.
 * Gibt { svg, hand: [vorne, hinten], kopf, schulter } zurück.
 */
export function figur(x, y, s, r, p, k, dazu = {}) {
	const vec = (len, ang) => {
		const a = (ang * Math.PI) / 180;
		return [Math.sin(a) * len * r, Math.cos(a) * len];
	};
	const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
	const mal = (a, f) => [a[0] * f, a[1] * f];
	const lean = p.rumpf;
	const oben = vec(1, 180 - lean);
	const quer = vec(1, 90 - lean);

	// Hüfte: sitzend am Ursprung, sonst so hoch, dass der tiefste Fuß den Boden berührt.
	let H = p.gekreuzt ? [0, -1.1] : [0, 0];
	// Sitzend muss der Oberschenkel vor der Jacke herausschauen.
	const ober = p.sitzt ? 3.9 : L.ober;
	const beine = p.bein.map(([a, b]) => {
		const K = plus(H, vec(ober, a));
		return [K, plus(K, vec(L.unter, b))];
	});
	if (!p.sitzt) {
		const tief = p.kniet ? Math.max(beine[0][1][1], beine[1][0][1]) : Math.max(beine[0][1][1], beine[1][1][1]);
		H = [0, -tief];
	}
	const bein = p.bein.map(([a, b], i) => {
		if (p.gekreuzt)
			return i === 0 ? [plus(H, [0.9 * r, 0.1]), plus(H, [4.3 * r, 0.1]), plus(H, [0.6 * r, 0.85])] : [plus(H, [-0.9 * r, 0.1]), plus(H, [-3.9 * r, 0.1]), plus(H, [1.4 * r, 0.6])];
		const h = plus(H, mal(quer, i === 0 ? 0.45 : -0.45));
		const K = plus(h, vec(ober, a));
		return [h, K, plus(K, vec(L.unter, b))];
	});
	const S = plus(H, mal(oben, L.rumpf));
	const A = plus(H, mal(oben, L.rumpf - 0.6));
	const N = plus(S, mal(oben, L.hals));
	const KOPF = plus(N, mal(oben, L.kopf - 0.3));
	/** Arm, dessen Hand genau am Ziel liegt; der Ellbogen hängt nach unten. */
	const greife = (sch, z) => {
		const d0 = Math.hypot(z[0] - sch[0], z[1] - sch[1]) || 0.01;
		const d = Math.min(d0, L.oberarm + L.unterarm - 0.05);
		const e = [(z[0] - sch[0]) / d0, (z[1] - sch[1]) / d0];
		const a = Math.max(-L.oberarm, Math.min(L.oberarm, (L.oberarm ** 2 - L.unterarm ** 2 + d * d) / (2 * d)));
		const h = Math.sqrt(Math.max(0, L.oberarm ** 2 - a * a));
		const n = e[0] >= 0 ? [-e[1], e[0]] : [e[1], -e[0]];
		return [sch, [sch[0] + e[0] * a + n[0] * h, sch[1] + e[1] * a + n[1] * h], [sch[0] + e[0] * d, sch[1] + e[1] * d]];
	};
	const arm = p.arm.map(([a, b], i) => {
		const sch = plus(A, mal(quer, i === 0 ? 0.5 : -0.5));
		const z = dazu.griff?.[i] ? [(dazu.griff[i][0] - x) / s, (dazu.griff[i][1] - y) / s] : p.griff?.[i] ? plus(H, [p.griff[i][0] * r, -p.griff[i][1]]) : null;
		if (z) return greife(sch, z);
		const E = plus(sch, vec(L.oberarm, a));
		return [sch, E, plus(E, vec(L.unterarm, b))];
	});

	const P = (q) => `${r1(x + q[0] * s)} ${r1(y + q[1] * s)}`;
	const ab = (q) => [x + q[0] * s, y + q[1] * s];
	const glied = (pk, farbe, breite) =>
		`<path d="M${P(pk[0])}L${P(pk[1])}L${P(pk[2])}" fill="none" stroke="${farbe}" stroke-width="${r1(breite * s)}" stroke-linecap="round" stroke-linejoin="round"/>`;
	const schuh = (F, farbe) => {
		const v = plus(F, [0.55 * r, -0.15]);
		return (
			`<ellipse cx="${r1(x + v[0] * s)}" cy="${r1(y + v[1] * s)}" rx="${r1(1.05 * s)}" ry="${r1(0.55 * s)}" fill="${farbe}"/>` +
			// Sohle und Lichtkante
			`<path d="M${r1(x + (v[0] - 0.8) * s)} ${r1(y + (v[1] + 0.42) * s)}h${r1(1.6 * s)}" stroke="#b9ab94" stroke-width="${r2(0.22 * s)}" stroke-linecap="round"/><path d="M${r1(x + (v[0] + 0.1 * r - 0.3) * s)} ${r1(y + (v[1] - 0.25) * s)}h${r1(0.6 * s)}" stroke="#7d6c5a" stroke-width="${r2(0.18 * s)}" stroke-linecap="round"/>`
		);
	};
	/** Falten und Licht auf einem Glied: feine Linie neben der Mitte, Bund am Ende. */
	const naht = (pk, farbe, breite) => {
		const m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
		const v = -breite * 0.24;
		const q = (a) => P([a[0] + v, a[1]]);
		return (
			`<path d="M${q(m(pk[0], pk[1], 0.25))}L${q(pk[1])}L${q(m(pk[1], pk[2], 0.7))}" fill="none" stroke="${ton(farbe, 1.22)}" stroke-width="${r2(breite * 0.2 * s)}" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>` +
			`<path d="M${P(m(pk[1], pk[2], 0.86))}L${P(m(pk[1], pk[2], 0.98))}" stroke="${ton(farbe, 0.68)}" stroke-width="${r1(breite * s)}"/>`
		);
	};
	const hand = (q) => `<circle cx="${r1(x + q[0] * s)}" cy="${r1(y + q[1] * s)}" r="${r1(0.82 * s)}" fill="${k.haut}"/>`;

	const hose = k.hose ?? HOSE;
	const jacke = k.jacke;
	const jackeD = ton(jacke, 0.8);
	const jackeH = ton(jacke, 1.18);

	// Jacke: Trapez von der Hüfte zur Schulter, oben gerundet.
	const unten = p.sitzt ? 0.1 : 0.7;
	const hv = plus(plus(H, mal(quer, 2.95)), mal(oben, -unten));
	const hh = plus(plus(H, mal(quer, -2.95)), mal(oben, -unten));
	const sv = plus(S, mal(quer, 2.35));
	const sh = plus(S, mal(quer, -2.35));
	const sk = plus(S, mal(oben, 1.1));
	const rumpf = `<path d="M${P(hh)}L${P(sh)}Q${P(sk)} ${P(sv)}L${P(hv)}Z" fill="${jacke}"/>`;
	// Schattenseite: das Drittel rechts im Bild (Licht von links oben, wie die Landschaft).
	const rechtsV = r === 1;
	const sch1 = rechtsV ? [plus(H, mal(quer, 1.0)), plus(S, mal(quer, 0.8))] : [plus(H, mal(quer, -1.0)), plus(S, mal(quer, -0.8))];
	const schatten = rechtsV
		? `<path d="M${P(plus(sch1[0], mal(oben, -unten)))}L${P(sch1[1])}L${P(sv)}L${P(hv)}Z" fill="${jackeD}" opacity=".55"/>`
		: `<path d="M${P(plus(sch1[0], mal(oben, -unten)))}L${P(sch1[1])}L${P(sh)}L${P(hh)}Z" fill="${jackeD}" opacity=".55"/>`;
	// Lichtkante links
	const kante = rechtsV
		? `<path d="M${P(plus(hh, mal(quer, 0.4)))}L${P(plus(sh, mal(quer, 0.35)))}" stroke="${jackeH}" stroke-width="${r1(0.5 * s)}" stroke-linecap="round" opacity=".7"/>`
		: `<path d="M${P(plus(hv, mal(quer, -0.4)))}L${P(plus(sv, mal(quer, -0.35)))}" stroke="${jackeH}" stroke-width="${r1(0.5 * s)}" stroke-linecap="round" opacity=".7"/>`;

	// Jacke: Saum, Tasche, Reißverschluss auf der Brust, eine Falte.
	const J = (q, o) => P(plus(plus(H, mal(quer, q)), mal(oben, o)));
	const jackenDetail =
		`<path d="M${J(-2.75, 0.1 - unten)}L${J(2.75, 0.1 - unten)}" stroke="${ton(jacke, 0.66)}" stroke-width="${r2(0.34 * s)}" opacity=".8"/>` +
		`<path d="M${J(1.75, 0.3)}L${J(1.55, L.rumpf - 1)}" stroke="${ton(jacke, 0.62)}" stroke-width="${r2(0.2 * s)}" stroke-linecap="round" opacity=".8"/>` +
		`<path d="M${J(-0.9, 1.5)}L${J(0.7, 1.7)}" stroke="${ton(jacke, 0.62)}" stroke-width="${r2(0.24 * s)}" stroke-linecap="round" opacity=".7"/>` +
		`<path d="M${J(-1.5, 3.9)}L${J(-0.7, 2.7)}" stroke="${ton(jacke, 0.72)}" stroke-width="${r2(0.22 * s)}" stroke-linecap="round" opacity=".6"/>`;

	let ruecken = '';
	if (k.rucksack) {
		const m = plus(plus(H, mal(oben, 3.3)), mal(quer, -3.1));
		const ecke = (dq, dob) => plus(plus(m, mal(quer, dq)), mal(oben, dob));
		ruecken =
			`<path d="M${P(ecke(-1.3, -2.3))}L${P(ecke(-1.4, 1.8))}Q${P(ecke(-0.2, 2.9))} ${P(ecke(1.1, 1.9))}L${P(ecke(1.1, -2.3))}Z" fill="${k.rucksack}"/>` +
			`<path d="M${P(ecke(-1.3, -0.4))}L${P(ecke(1.1, -0.4))}" stroke="${ton(k.rucksack, 0.75)}" stroke-width="${r1(0.4 * s)}"/>` +
			(k.isomatte ? `<path d="M${P(ecke(-0.9, -2.9))}L${P(ecke(0.9, -2.9))}" stroke="${k.isomatte}" stroke-width="${r1(1.4 * s)}" stroke-linecap="round"/>` : '');
	}

	// Kopf, Haare, Auge, Halstuch, Mütze
	const [kx, ky] = ab(KOPF);
	const kr = L.kopf * s;
	const g = (inhalt) => `<g transform="translate(${r1(kx)} ${r1(ky)}) scale(${r1(r * s)} ${r1(s)})">${inhalt}</g>`;
	const haarFarbe = k.haar;
	let haar = '';
	const kappe = `<path d="M-2.75 0.35A2.75 2.75 0 0 1 2.55 -1.15Q1.2 -1.55 0.1 -0.9Q-0.9 -0.25 -1.35 1.2Q-2.45 1.15 -2.75 0.35Z" fill="${haarFarbe}"/>`;
	switch (k.frisur ?? 'kurz') {
		case 'zopf':
			haar = `<ellipse cx="-3.1" cy="0.2" rx="1.05" ry="1.9" transform="rotate(24 -3.1 0.2)" fill="${haarFarbe}"/>` + kappe;
			break;
		case 'lang':
			haar = `<path d="M-2.7 -0.2Q-3.1 2.6 -2.2 4.1Q-1.0 4.0 -0.7 3.4Q-1.3 1.6 -0.9 0.3Z" fill="${haarFarbe}"/>` + kappe;
			break;
		case 'locken':
			haar = [
				[-2.3, -0.4, 1.1],
				[-1.4, -1.9, 1.1],
				[0.1, -2.5, 1.05],
				[1.5, -2.0, 0.95],
				[-2.5, 1.0, 0.95]
			]
				.map(([cx, cy, rr]) => `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${haarFarbe}"/>`)
				.join('');
			break;
		case 'dutt':
			haar = `<circle cx="-1.6" cy="-2.6" r="1.15" fill="${haarFarbe}"/>` + kappe;
			break;
		default:
			haar = kappe;
	}
	let kopfDeko = '';
	if (k.muetze)
		kopfDeko = `<path d="M-2.85 0Q-2.9 -3.1 0 -3.15Q2.9 -3.1 2.85 0Z" fill="${k.muetze}"/><path d="M-2.95 -0.1h5.9v1.0h-5.9z" fill="${ton(k.muetze, 0.8)}"/><circle cx="0" cy="-3.3" r="0.8" fill="${ton(k.muetze, 1.3)}"/>`;
	if (k.kappe)
		kopfDeko = `<path d="M-2.7 -0.1Q-2.7 -2.95 0 -2.95Q2.6 -2.9 2.75 -0.3Z" fill="${k.kappe}"/><path d="M1.6 -0.55h2.6q0.4 0.45 -0.2 0.75h-2.6z" fill="${ton(k.kappe, 0.75)}"/>`;
	const auge =
		`<circle cx="1.45" cy="-0.15" r="0.3" fill="#2f2722"/><circle cx="1.54" cy="-0.25" r="0.09" fill="#fff"/><path d="M1.05 -0.75q0.45 -0.25 0.85 -0.05" fill="none" stroke="${ton(haarFarbe, 0.8)}" stroke-width="0.2" stroke-linecap="round"/>` +
		`<circle cx="1.0" cy="0.8" r="0.5" fill="#d9674f" opacity=".28"/><path d="M2.5 -0.1q0.5 0.35 0.05 0.6" fill="${k.haut}" stroke="${ton(k.haut, 0.78)}" stroke-width="0.16"/>` +
		`<ellipse cx="-0.75" cy="0.35" rx="0.42" ry="0.58" fill="${ton(k.haut, 0.9)}"/><path d="M-0.85 0.1q0.35 0.2 0.05 0.5" fill="none" stroke="${ton(k.haut, 0.68)}" stroke-width="0.14"/>`;
	// Strähnen im Haar, nur wo Haar liegt
	const straehnen = `<path d="M-2.3 -0.35Q-1.5 -2.1 0.3 -2.2M-1.75 -0.1Q-1.1 -1.3 0.5 -1.65" fill="none" stroke="${ton(haarFarbe, 1.32)}" stroke-width="0.2" stroke-linecap="round" opacity=".75"/>`;
	const mutzenDeko = k.muetze
		? `<path d="M-1.9 -0.4V-1.9M-0.9 -0.4V-2.7M0.2 -0.4V-2.9M1.3 -0.4V-2.5" stroke="${ton(k.muetze, 0.78)}" stroke-width="0.2" stroke-linecap="round"/>`
		: k.kappe
			? `<path d="M0 -2.9V-0.6M-1.3 -2.5Q-1.7 -1.5 -1.6 -0.4" fill="none" stroke="${ton(k.kappe, 0.76)}" stroke-width="0.18"/>`
			: '';
	const kopf =
		`<circle cx="${r1(kx)}" cy="${r1(ky)}" r="${r1(kr)}" fill="${k.haut}"/>` +
		g(
			haar +
				straehnen +
				auge +
				kopfDeko +
				mutzenDeko +
				`<path d="M1.3 1.25q0.6 0.25 1.1 -0.05" fill="none" stroke="${ton(k.haut, 0.7)}" stroke-width="0.22" stroke-linecap="round"/>`
		);
	let tuch = '';
	if (k.tuch) {
		const t1 = plus(S, mal(quer, 1.5));
		const t2 = plus(S, mal(quer, -1.3));
		const t3 = plus(plus(S, mal(quer, 0.9)), mal(oben, -2.2));
		tuch = `<path d="M${P(t2)}L${P(t1)}L${P(t3)}Z" fill="${k.tuch}"/><circle cx="${r1(x + plus(S, mal(quer, 0.9))[0] * s)}" cy="${r1(y + plus(S, mal(oben, -0.5))[1] * s)}" r="${r1(0.42 * s)}" fill="${ton(k.tuch, 0.75)}"/>`;
	}

	const handV = ab(arm[0][2]);
	const beinH = glied(bein[1], ton(hose, 0.8), 1.75) + schuh(bein[1][2], SCHUH);
	const beinV = glied(bein[0], hose, 1.75) + naht(bein[0], hose, 1.75) + schuh(bein[0][2], SCHUH);
	const handH = ab(arm[1][2]);
	const svg =
		(dazu.hinten ? dazu.hinten(handH, s, r) : '') +
		glied(arm[1], jackeD, 1.45) +
		hand(arm[1][2]) +
		(p.gekreuzt ? '' : beinH) +
		ruecken +
		(p.gekreuzt ? '' : beinV) +
		rumpf +
		schatten +
		kante +
		jackenDetail +
		(p.gekreuzt ? beinH + beinV : '') +
		tuch +
		kopf +
		(dazu.vorKoerper ? dazu.vorKoerper(handV, s, r, handH, ab(H)) : '') +
		glied(arm[0], jacke, 1.45) +
		naht(arm[0], jacke, 1.45) +
		hand(arm[0][2]) +
		(dazu.vorne ? dazu.vorne(handV, s, r, handH) : '');
	return { svg, hand: [handV, handH], kopf: [kx, ky], schulter: ab(S), huefte: ab(H) };
}

/** Bodenschatten unter stehenden Figuren. */
export const fussSchatten = (x, y, s, breite = 5) => `<ellipse cx="${r1(x)}" cy="${r1(y + 0.4)}" rx="${r1(breite * s)}" ry="${r1(0.9 * s)}" fill="#1d2a1a" opacity=".16"/>`;

/** Liegende Figur im Schlafsack, Kopf in Richtung r. `wach`: richtet sich halb auf. */
export function schlafsack(x, y, s, r, farbe, k, wach = false) {
	const l = 14 * s;
	const h = 4.2 * s;
	const x0 = r === 1 ? x : x - l;
	const kopfX = r === 1 ? x + l - 0.6 * s : x + 0.6 * s;
	let svg =
		`<ellipse cx="${r1(x0 + l / 2)}" cy="${r1(y + 0.4 * s)}" rx="${r1(l * 0.55)}" ry="${r1(1.2 * s)}" fill="#1d2a1a" opacity=".16"/>` +
		`<path d="M${r1(x0)} ${r1(y)}q0 ${r1(-h)} ${r1(h)} ${r1(-h)}h${r1(l - h * 1.6)}q${r1(h * 0.6)} 0 ${r1(h * 0.6)} ${r1(h)}z" fill="${farbe}"/>` +
		`<path d="M${r1(x0 + h * 0.4)} ${r1(y - h * 0.62)}h${r1(l - h * 1.4)}" stroke="${ton(farbe, 1.25)}" stroke-width="${r1(0.5 * s)}" stroke-linecap="round" opacity=".7"/>` +
		`<path d="M${r1(x0 + l * 0.3)} ${r1(y - h)}v${r1(h)}M${r1(x0 + l * 0.55)} ${r1(y - h)}v${r1(h)}" stroke="${ton(farbe, 0.82)}" stroke-width="${r1(0.35 * s)}"/>`;
	if (!wach) {
		// Kopf liegt auf dem Kissen am Ende
		const kx = kopfX + (r === 1 ? 0.8 * s : -0.8 * s);
		const ky = y - h * 0.62;
		svg +=
			`<ellipse cx="${r1(kx)}" cy="${r1(y - 1.1 * s)}" rx="${r1(3.4 * s)}" ry="${r1(1.4 * s)}" fill="#eef0f2"/>` +
			`<circle cx="${r1(kx)}" cy="${r1(ky)}" r="${r1(2.4 * s)}" fill="${k.haut}"/>` +
			`<g transform="translate(${r1(kx)} ${r1(ky)}) rotate(${r === 1 ? -80 : 80}) scale(${r1(r * s * 0.9)} ${r1(s * 0.9)})"><path d="M-2.75 0.35A2.75 2.75 0 0 1 2.55 -1.15Q1.2 -1.55 0.1 -0.9Q-0.9 -0.25 -1.35 1.2Q-2.45 1.15 -2.75 0.35Z" fill="${k.haar}"/></g>` +
			`<path d="M${r1(kx + r * 0.6 * s)} ${r1(ky - 0.2 * s)}q${r1(r * 0.5 * s)} ${r1(0.35 * s)} ${r1(r * 1 * s)} 0" fill="none" stroke="#2f2722" stroke-width="${r1(0.25 * s)}" stroke-linecap="round"/>`;
	} else {
		// sitzt am Kopfende, Blick zum Fußende, Beine im Sack
		const sitzX = r === 1 ? x0 + l - 3.6 * s : x0 + 3.6 * s;
		const f = figur(sitzX, y - 1.6 * s, s, -r, POSE.sitzenGestreckt, k);
		svg +=
			f.svg +
			`<path d="M${r1(x0)} ${r1(y)}q0 ${r1(-h)} ${r1(h)} ${r1(-h)}h${r1(l - h * 1.6)}q${r1(h * 0.6)} 0 ${r1(h * 0.6)} ${r1(h)}z" fill="${farbe}"/>` +
			`<path d="M${r1(x0 + h * 0.4)} ${r1(y - h * 0.62)}h${r1(l - h * 1.4)}" stroke="${ton(farbe, 1.25)}" stroke-width="${r1(0.5 * s)}" stroke-linecap="round" opacity=".7"/>`;
	}
	return svg;
}

/** Liegt auf dem Rücken (Sterne schauen), Füße bei (x, y), Kopf in Richtung r. Arm vorne zeigt nach oben, wenn `zeigt`. */
export function liegen(x, y, s, r, k, zeigt = false) {
	const p = {
		rumpf: 0,
		bein: [
			[3, 0],
			[-3, 6]
		],
		arm: zeigt
			? [
					[100, 98],
					[-8, -30]
				]
			: [
					[14, 40],
					[-8, -30]
				]
	};
	const f = figur(0, 0, s, 1, p, k);
	// Steht bei (0,0) mit Blick nach rechts; um -90° gedreht liegt sie mit dem
	// Kopf nach links und dem Gesicht nach oben, gespiegelt mit dem Kopf nach rechts.
	return `<g transform="translate(${r1(x)} ${r1(y - 2.7 * s)}) scale(${-r} 1) rotate(-90)">${f.svg}</g>`;
}

/* ── Dinge in der Hand: Funktionen (hand, s, r) → SVG ── */
export const DING = {
	teller: (h, s, r) =>
		`<ellipse cx="${r1(h[0] + r * 1.2 * s)}" cy="${r1(h[1] - 0.6 * s)}" rx="${r1(2.2 * s)}" ry="${r1(0.6 * s)}" fill="#f4f1ea"/><ellipse cx="${r1(h[0] + r * 1.2 * s)}" cy="${r1(h[1] - 1.0 * s)}" rx="${r1(1.2 * s)}" ry="${r1(0.5 * s)}" fill="#d98a3a"/>`,
	schuessel: (h, s, r) =>
		`<path d="M${r1(h[0] + r * 0.2 * s - 1.9 * s)} ${r1(h[1] - 1.1 * s)}h${r1(3.8 * s)}a${r1(1.9 * s)} ${r1(1.5 * s)} 0 0 1 ${r1(-3.8 * s)} 0z" fill="#e2483a"/><ellipse cx="${r1(h[0] + r * 0.2 * s)}" cy="${r1(h[1] - 1.1 * s)}" rx="${r1(1.9 * s)}" ry="${r1(0.45 * s)}" fill="#f2c14e"/>`,
	tasse: (h, s, r) =>
		`<path d="M${r1(h[0] - 0.8 * s)} ${r1(h[1] - 2.2 * s)}h${r1(1.8 * s)}v${r1(2 * s)}h${r1(-1.8 * s)}z" fill="#3f8dbf"/><path d="M${r1(h[0] + r * 1.0 * s + (r === 1 ? 0 : 0))} ${r1(h[1] - 1.8 * s)}q${r1(r * 0.9 * s)} ${r1(0.6 * s)} 0 ${r1(1.2 * s)}" fill="none" stroke="#3f8dbf" stroke-width="${r1(0.35 * s)}"/>`,
	stockbrot: (h, s, r, ziel) => {
		const [ex, ey] = ziel ?? [h[0] + r * 9 * s, h[1] - 3 * s];
		return `<path d="M${r1(h[0] - r * 1.5 * s)} ${r1(h[1] + 0.6 * s)}L${r1(ex)} ${r1(ey)}" stroke="#7f5f33" stroke-width="${r1(0.4 * s)}" stroke-linecap="round"/><ellipse cx="${r1(ex - r * 0.6 * s)}" cy="${r1(ey + 0.2 * s)}" rx="${r1(1.4 * s)}" ry="${r1(0.75 * s)}" transform="rotate(${r1(Math.atan2(ey - h[1], ex - h[0]) * 57.3)} ${r1(ex - r * 0.6 * s)} ${r1(ey + 0.2 * s)})" fill="#e7cc92"/>`;
	},
	zahnbuerste: (h, s, r) =>
		`<path d="M${r1(h[0])} ${r1(h[1])}l${r1(r * 1.6 * s)} ${r1(-1.6 * s)}" stroke="#3fb0c9" stroke-width="${r1(0.45 * s)}" stroke-linecap="round"/><path d="M${r1(h[0] + r * 1.4 * s)} ${r1(h[1] - 1.9 * s)}l${r1(r * 0.6 * s)} ${r1(-0.5 * s)}" stroke="#ffffff" stroke-width="${r1(0.7 * s)}" stroke-linecap="round"/>`,
	handtuch: (h, s, r) =>
		`<path d="M${r1(h[0] - 0.9 * s)} ${r1(h[1])}h${r1(1.8 * s)}v${r1(3.6 * s)}h${r1(-1.8 * s)}z" fill="#f28c8c"/><path d="M${r1(h[0] - 0.9 * s)} ${r1(h[1] + 2.8 * s)}h${r1(1.8 * s)}" stroke="#ffffff" stroke-width="${r1(0.3 * s)}"/>`,
	karte: (h, s, r) =>
		`<path d="M${r1(h[0] - 0.2 * s)} ${r1(h[1] - 3 * s)}h${r1(r * 4 * s)}v${r1(3 * s)}h${r1(-r * 4 * s)}z" fill="#f2ead6"/><path d="M${r1(h[0] + r * 0.6 * s)} ${r1(h[1] - 1.2 * s)}l${r1(r * 1.2 * s)} ${r1(-0.9 * s)}l${r1(r * 1.2 * s)} ${r1(0.6 * s)}" fill="none" stroke="#b4521d" stroke-width="${r1(0.25 * s)}" stroke-dasharray="${r1(0.5 * s)} ${r1(0.35 * s)}"/>`,
	stock: (h, s, r) =>
		`<path d="M${r1(h[0])} ${r1(h[1] - 1.4 * s)}L${r1(h[0] + r * 1.6 * s)} ${r1(h[1] + 5.6 * s)}" stroke="#7f5f33" stroke-width="${r1(0.45 * s)}" stroke-linecap="round"/>`,
	ball: (h, s) =>
		`<circle cx="${r1(h[0])}" cy="${r1(h[1] - 1.6 * s)}" r="${r1(1.6 * s)}" fill="#ffffff"/><path d="M${r1(h[0] - 1.6 * s)} ${r1(h[1] - 1.6 * s)}a${r1(1.6 * s)} ${r1(1.6 * s)} 0 0 0 ${r1(3.2 * s)} 0" fill="#e2483a"/>`,
	holz: (h, s, r) => {
		let d = '';
		for (let i = 0; i < 4; i++) {
			const yy = h[1] - 0.6 * s - i * 0.9 * s;
			d += `<rect x="${r1(h[0] - 3.4 * s + (i % 2) * 0.5 * s)}" y="${r1(yy - 0.45 * s)}" width="${r1(6.2 * s)}" height="${r1(0.9 * s)}" rx="${r1(0.45 * s)}" fill="${i % 2 ? '#9a7744' : '#7f5f33'}"/><circle cx="${r1(h[0] + (r === 1 ? 2.8 : -3.0) * s)}" cy="${r1(yy)}" r="${r1(0.42 * s)}" fill="#e3cc98"/>`;
		}
		return d;
	},
	buch: (h, s, r) =>
		`<path d="M${r1(h[0] - r * 0.2 * s)} ${r1(h[1] - 0.4 * s)}l${r1(r * 2 * s)} ${r1(-1.4 * s)}l${r1(r * 2 * s)} ${r1(1.4 * s)}v${r1(-2.6 * s)}l${r1(-r * 2 * s)} ${r1(-1.2 * s)}l${r1(-r * 2 * s)} ${r1(1.2 * s)}z" fill="#f4f1ea"/><path d="M${r1(h[0] + r * 1.8 * s)} ${r1(h[1] - 1.8 * s)}v${r1(-2.6 * s)}" stroke="#b4521d" stroke-width="${r1(0.3 * s)}"/>`,
	taschenlampe: (h, s, r) =>
		`<path d="M${r1(h[0] - r * 0.4 * s)} ${r1(h[1])}l${r1(r * 2.2 * s)} ${r1(-0.6 * s)}" stroke="#2f3b45" stroke-width="${r1(0.9 * s)}" stroke-linecap="round"/>`,
	laterne: (h, s, r, f = '#f2c14e') =>
		`<path d="M${r1(h[0])} ${r1(h[1])}l${r1(r * 3 * s)} ${r1(-3 * s)}" stroke="#6e5232" stroke-width="${r1(0.35 * s)}" stroke-linecap="round"/><path d="M${r1(h[0] + r * 3 * s)} ${r1(h[1] - 3 * s)}v${r1(1.2 * s)}" stroke="#3a3326" stroke-width="${r1(0.2 * s)}"/><rect x="${r1(h[0] + r * 3 * s - 1.2 * s)}" y="${r1(h[1] - 1.8 * s)}" width="${r1(2.4 * s)}" height="${r1(2.8 * s)}" rx="${r1(0.5 * s)}" fill="${f}"/>`,
	seil: (h, s) => '',
	paddel: (h, s, r) =>
		`<path d="M${r1(h[0] - r * 2 * s)} ${r1(h[1] + 4 * s)}L${r1(h[0] + r * 2 * s)} ${r1(h[1] - 6 * s)}" stroke="#8a6a44" stroke-width="${r1(0.5 * s)}" stroke-linecap="round"/><ellipse cx="${r1(h[0] + r * 2.3 * s)}" cy="${r1(h[1] - 7 * s)}" rx="${r1(0.8 * s)}" ry="${r1(1.8 * s)}" fill="#c0501a"/>`,
	spaten: (h, s, r) =>
		`<path d="M${r1(h[0] - r * 1 * s)} ${r1(h[1] - 2 * s)}L${r1(h[0] + r * 2.4 * s)} ${r1(h[1] + 4.6 * s)}" stroke="#7f5f33" stroke-width="${r1(0.45 * s)}" stroke-linecap="round"/><path d="M${r1(h[0] + r * 2.0 * s)} ${r1(h[1] + 4.2 * s)}l${r1(r * 1.6 * s)} ${r1(0.4 * s)}l${r1(-r * 0.4 * s)} ${r1(2.2 * s)}l${r1(-r * 1.6 * s)} ${r1(-0.6 * s)}z" fill="#9aa2a8"/>`,
	fernrohr: (h, s, r) =>
		`<path d="M${r1(h[0] - r * 0.6 * s)} ${r1(h[1] + 0.3 * s)}l${r1(r * 4.4 * s)} ${r1(-1.6 * s)}" stroke="#5a503e" stroke-width="${r1(0.95 * s)}" stroke-linecap="round"/><path d="M${r1(h[0] + r * 2.8 * s)} ${r1(h[1] - 0.7 * s)}l${r1(r * 1.6 * s)} ${r1(-0.6 * s)}" stroke="#e9b949" stroke-width="${r1(1.3 * s)}" stroke-linecap="round"/>`,
	pinsel: (h, s, r) =>
		`<path d="M${r1(h[0])} ${r1(h[1])}l${r1(r * 1.4 * s)} ${r1(-1.8 * s)}" stroke="#c9a26a" stroke-width="${r1(0.35 * s)}" stroke-linecap="round"/><circle cx="${r1(h[0] + r * 1.5 * s)}" cy="${r1(h[1] - 1.9 * s)}" r="${r1(0.4 * s)}" fill="#e2483a"/>`,
	schnitzen: (h, s, r) =>
		`<path d="M${r1(h[0] - r * 0.6 * s)} ${r1(h[1] + 0.4 * s)}l${r1(r * 4.4 * s)} ${r1(-2.4 * s)}" stroke="#c9a26a" stroke-width="${r1(0.5 * s)}" stroke-linecap="round"/>`,
	kanne: (h, s, r) =>
		`<path d="M${r1(h[0] - 1.1 * s)} ${r1(h[1] + 0.2 * s)}v${r1(-3 * s)}q${r1(1.1 * s)} ${r1(-0.8 * s)} ${r1(2.2 * s)} 0v${r1(3 * s)}z" fill="#c9ced3"/><path d="M${r1(h[0] + r * 1.1 * s)} ${r1(h[1] - 2.2 * s)}l${r1(r * 1.2 * s)} ${r1(-0.8 * s)}" stroke="#c9ced3" stroke-width="${r1(0.5 * s)}" stroke-linecap="round"/>`,
	schoepfer: (h, s, r) =>
		`<path d="M${r1(h[0])} ${r1(h[1])}l${r1(r * 2.6 * s)} ${r1(2.2 * s)}" stroke="#8f969c" stroke-width="${r1(0.4 * s)}" stroke-linecap="round"/><path d="M${r1(h[0] + r * 2.2 * s)} ${r1(h[1] + 2.2 * s)}a${r1(0.9 * s)} ${r1(0.7 * s)} 0 0 0 ${r1(r * 1.8 * s)} 0z" fill="#8f969c"/>`
};

/**
 * Gitarre für die Pose `sitzenGitarre`: Korpus auf dem Schenkel vor dem Bauch,
 * Hals schräg nach oben, hintere Hand am Hals, vordere über dem Schallloch.
 * Aufruf: figur(…, POSE.sitzenGitarre, k, { vorKoerper: gitarre(k) })
 */
export const gitarre =
	(k, holz = '#d9964c') =>
	(h, s, r, hh, huefte) => {
		const g = (inhalt) => `<g transform="translate(${r1(huefte[0] + r * 1.9 * s)} ${r1(huefte[1] - 2.3 * s)}) scale(${r2(r * s)} ${r2(s)}) rotate(-31)">${inhalt}</g>`;
		return (
			g(
				`<path d="M1.500 -0.340H8.300V0.340H1.500z" fill="#5a3820"/><path d="M8.200 -0.520L10 -0.660V0.660L8.200 0.520z" fill="#3f2615"/>` +
					`<path d="M8.700 -0.950v0.500M9.500 -1v0.500M8.700 0.950v-0.500M9.500 1v-0.500" stroke="#e8dcc0" stroke-width="0.360" stroke-linecap="round"/>` +
					`<path d="M2.700 0C2.700 -1.600 1.300 -1.900 0.500 -1.350C-0.300 -2.350 -3 -2.300 -3 0C-3 2.300 -0.300 2.350 0.500 1.350C1.300 1.900 2.700 1.600 2.700 0z" fill="${holz}" stroke="#7a4a20" stroke-width="0.260"/>` +
					`<circle cx="0.700" cy="0" r="0.720" fill="#3a2415"/><path d="M-1.900 -0.750v1.500" stroke="#5a3820" stroke-width="0.420" stroke-linecap="round"/>` +
					`<path d="M-1.900 -0.180H9M-1.900 0.180H9" stroke="#f6ead0" stroke-width="0.090"/><path d="M-2.400 -0.900Q-1.900 -1.700 -0.700 -1.600" fill="none" stroke="#f7c98c" stroke-width="0.260" stroke-linecap="round"/>`
			) +
			`<circle cx="${r1(hh[0])}" cy="${r1(hh[1])}" r="${r1(0.8 * s)}" fill="${k.haut}"/><path d="M${r1(hh[0] - 0.3 * s)} ${r1(hh[1] - 0.6 * s)}v${r1(0.9 * s)}M${r1(hh[0] + 0.2 * s)} ${r1(hh[1] - 0.6 * s)}v${r1(0.9 * s)}" stroke="${ton(k.haut, 0.75)}" stroke-width="${r2(0.14 * s)}"/>`
		);
	};
