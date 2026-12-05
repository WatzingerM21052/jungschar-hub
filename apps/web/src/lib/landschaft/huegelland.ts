/**
 * Hügelland der Startseite und des Einloggens (Landschafts-Runde, Entwurf
 * 5.12. Qm2uLEhta2NzPS7d2LgkhV): Alpen mit Schnee, Waldkamm, Felder mit
 * Hecken und Kirche, ein See im Tal, vorn die Wiese mit Zeltlager, Feuer,
 * Weg und Bäumen. Die Formen bleiben immer gleich (1440 × 900, unten
 * verankert), nur Himmel, Licht und Farben folgen der Tageszeit. Die
 * Landfarben kommen aus `HIMMEL` (wie der Tageshimmel der Minis).
 */
import { HIMMEL, type Tageszeit } from '#lib/tageszeit.ts';
import { mische } from './kit.ts';

export const BREITE = 1440;
export const HOEHE = 900;

/** Himmel und Licht je Tageszeit (Gestirn in Szenen-Koordinaten). */
type Licht = {
	himmel: readonly [string, string, string, string];
	sonne: { x: number; y: number; r: number };
	wolken: number;
	sterne: number;
	mond: boolean;
	feuer: number;
	/** Wie weit die Zelte in den Schatten gehen (0 Tag … 1 Nacht). */
	zelt: number;
	glut: number;
	nebel: number;
	voegel: boolean;
	glanz: number;
};

const LICHT: Record<Tageszeit, Licht> = {
	morgen: {
		himmel: ['#a8c6e4', '#f3c9c3', '#fbe6d2', '#f2f6f3'],
		sonne: { x: 300, y: 400, r: 40 },
		wolken: 0.85,
		sterne: 0,
		mond: false,
		feuer: 0,
		zelt: 0.05,
		glut: 0.55,
		nebel: 0.75,
		voegel: true,
		glanz: 0.35
	},
	vormittag: {
		himmel: ['#9fd0e6', '#cfe8ef', '#e4f2f2', '#eef6f4'],
		sonne: { x: 520, y: 250, r: 38 },
		wolken: 0.9,
		sterne: 0,
		mond: false,
		feuer: 0,
		zelt: 0,
		glut: 0.12,
		nebel: 0.3,
		voegel: true,
		glanz: 0.35
	},
	nachmittag: {
		himmel: ['#7fbbe0', '#a8d2ea', '#c9e4f0', '#f1f7f4'],
		sonne: { x: 1000, y: 260, r: 40 },
		wolken: 0.8,
		sterne: 0,
		mond: false,
		feuer: 0,
		zelt: 0.05,
		glut: 0.18,
		nebel: 0.18,
		voegel: false,
		glanz: 0.35
	},
	abend: {
		himmel: ['#34557c', '#8a8fb3', '#e7b08c', '#f6dcc2'],
		sonne: { x: 1110, y: 420, r: 54 },
		wolken: 0.55,
		sterne: 0.25,
		mond: false,
		feuer: 0.75,
		zelt: 0.25,
		glut: 0.75,
		nebel: 0.4,
		voegel: false,
		glanz: 0.75
	},
	nacht: {
		himmel: ['#0f1f3d', '#16294a', '#1c3557', '#25465a'],
		sonne: { x: 1080, y: 230, r: 30 },
		wolken: 0,
		sterne: 1,
		mond: true,
		feuer: 1,
		zelt: 0.72,
		glut: 0.08,
		nebel: 0.35,
		voegel: false,
		glanz: 0.55
	}
};

/** Alle Farben und Stärken einer Tageszeit. */
export function farbenFuer(zeit: Tageszeit) {
	const l = HIMMEL[zeit].land;
	const nacht = HIMMEL[zeit].nacht;
	const li = LICHT[zeit];
	const schatten = nacht ? '#0c1a2c' : '#4f7d76';
	// Abends ist die Sonne wärmer als im Minis-Himmel, damit sie über den Bergen glüht.
	const gestirn = zeit === 'abend' ? '#ffc98a' : l.gestirn;
	return {
		...l,
		...li,
		gestirn,
		zeltLicht: mische('#eab37c', schatten, li.zelt),
		zeltSchatten: mische('#c98552', schatten, Math.min(1, li.zelt + 0.1)),
		zeltTuer: li.feuer > 0.5 ? '#ffcf7a' : mische('#8a5a36', schatten, li.zelt),
		alpenFern: mische(l.alpen, li.himmel[3], 0.55),
		alpenLicht: mische(l.alpen, l.licht, 0.6),
		nebelFarbe: nacht ? '#3d5f7a' : mische(l.dunst, '#ffffff', 0.5),
		vogel: mische(l.baum, '#2a3a3a', 0.4),
		seeOben: mische(li.himmel[2], li.himmel[3], 0.4),
		seeUnten: mische(li.himmel[3], l.mitte, 0.45)
	};
}
export type HuegelFarben = ReturnType<typeof farbenFuer>;

/* ---------- Formen (fest) ---------- */

const fern = (x: number) => 520 + 14 * Math.sin(x / 170) + 8 * Math.sin(x / 61 + 1);
const mitte = (x: number) => 608 + 22 * Math.sin(x / 230 + 2) + 7 * Math.sin(x / 83);
const nah = (x: number) => 716 + 26 * Math.sin(x / 300 + 4) + 6 * Math.sin(x / 97 + 1);
const z = (n: number) => n.toFixed(1);

function kamm(f: (x: number) => number): string {
	let s = '';
	for (let x = 0; x <= BREITE; x += 24) s += `${x ? 'L' : 'M'}${x} ${z(f(x))}`;
	return s;
}
const huegel = (f: (x: number) => number) => `${kamm(f)}L${BREITE} ${HOEHE}L0 ${HOEHE}Z`;
function band(f: (x: number) => number, oben: number, unten: number): string {
	let o = '';
	let u = '';
	for (let x = 0; x <= BREITE; x += 24) o += `${x ? 'L' : 'M'}${x} ${z(f(x) + oben)}`;
	for (let x = BREITE; x >= 0; x -= 24) u += `L${x} ${z(f(x) + unten)}`;
	return `${o}${u}Z`;
}
const kreis = (x: number, y: number, rx: number, ry = rx) =>
	`M${z(x - rx)} ${z(y)}a${z(rx)} ${z(ry)} 0 1 0 ${z(2 * rx)} 0a${z(rx)} ${z(ry)} 0 1 0 ${z(-2 * rx)} 0z`;

const GIPFEL = [
	[230, 398],
	[360, 378],
	[700, 370],
	[1040, 358],
	[1200, 380]
] as const;

function formenBauen() {
	const alpenFern =
		'M0 430L110 400L190 418L300 360L380 392L470 352L560 386L660 340L760 380L880 350L980 376L1090 330L1180 368L1290 344L1380 372L1440 360V480H0Z';
	const alpen =
		'M0 470L80 440L150 452L230 398L290 425L360 378L430 418L520 392L600 430L700 370L780 410L860 386L940 420L1040 358L1120 402L1200 380L1290 415L1370 395L1440 410V560H0Z';
	const schnee = GIPFEL.map(
		([x, y]) =>
			`M${x - 18} ${y + 13}L${x} ${y}L${x + 20} ${y + 14}L${x + 9} ${y + 10}L${x + 2} ${y + 16}L${x - 7} ${y + 9}Z`
	).join('');
	const alpenLicht = GIPFEL.map(
		([x, y]) => `M${x} ${y}L${x + 70} ${y + 52}L${x + 30} ${y + 44}Z`
	).join('');

	let fernWald = '';
	for (let x = 8, i = 0; x < BREITE; x += 13 + (i % 4) * 5, i++) {
		if (x > 600 && x < 760) continue;
		const y = fern(x) + 3;
		const h = 14 + ((i * 7) % 11);
		fernWald += `M${z(x - h * 0.32)} ${z(y)}L${x} ${z(y - h)}L${z(x + h * 0.32)} ${z(y)}Z`;
	}

	let hecken = '';
	for (const [a, e] of [
		[140, 360],
		[520, 700],
		[880, 1020],
		[1260, 1400]
	])
		for (let x = a; x < e; x += 14) hecken += `M${x} ${z(mitte(x) + 38)}a7 6 0 0 1 14 0Z`;

	const kx = 1110;
	const ky = mitte(kx) + 6;
	const kirche = {
		schiff: `M${kx - 6} ${z(ky)}V${z(ky - 22)}H${kx + 46}V${z(ky)}Z`,
		dach: `M${kx - 10} ${z(ky - 21)}L${kx + 4} ${z(ky - 36)}H${kx + 42}L${kx + 50} ${z(ky - 21)}Z`,
		turm: `M${kx - 24} ${z(ky)}V${z(ky - 52)}H${kx - 6}V${z(ky)}Z`,
		spitze: `M${kx - 27} ${z(ky - 51)}L${kx - 15} ${z(ky - 76)}L${kx - 3} ${z(ky - 51)}Z`,
		fenster: `M${kx - 18} ${z(ky - 40)}h6v9h-6zM${kx + 6} ${z(ky - 16)}h5v9h-5zM${kx + 18} ${z(ky - 16)}h5v9h-5zM${kx + 30} ${z(ky - 16)}h5v9h-5z`
	};

	const seeY = (x: number) => mitte(x) + 46;
	const see = `M600 ${z(seeY(600) + 6)}C660 ${z(seeY(660) - 4)} 840 ${z(seeY(840) - 6)} 930 ${z(seeY(930) + 4)}C900 ${z(seeY(900) + 26)} 690 ${z(seeY(690) + 30)} 600 ${z(seeY(600) + 6)}Z`;
	const seeUfer = `M612 ${z(seeY(612) + 8)}C700 ${z(seeY(700) + 26)} 880 ${z(seeY(880) + 24)} 924 ${z(seeY(924) + 6)}`;

	const zelt = (x: number, gr: number) => {
		const y = nah(x) + 8;
		const b = 38 * gr;
		const h = 44 * gr;
		return {
			licht: `M${z(x - b)} ${z(y)}L${x} ${z(y - h)}L${z(x + b * 0.06)} ${z(y)}Z`,
			schatten: `M${x} ${z(y - h)}L${z(x + b)} ${z(y)}H${z(x + b * 0.06)}Z`,
			tuer: `M${z(x - b * 0.16)} ${z(y)}L${x} ${z(y - h * 0.6)}L${z(x + b * 0.16)} ${z(y)}Z`
		};
	};
	const zs = [zelt(330, 1.1), zelt(420, 0.9)];
	const zelte = {
		licht: zs.map((q) => q.licht).join(''),
		schatten: zs.map((q) => q.schatten).join(''),
		tuer: zs.map((q) => q.tuer).join('')
	};

	const baeume = { stamm: '', schatten: '', krone: '', licht: '' };
	for (const [x, r] of [
		[70, 34],
		[128, 26],
		[178, 38],
		[1278, 30],
		[1338, 40],
		[1404, 28]
	]) {
		const y = nah(x) + 14;
		const cy = y - r * 1.25;
		baeume.stamm += `M${x - 4} ${z(y)}h8v${z(-r * 0.9)}h-8z`;
		baeume.schatten += kreis(x, cy + 4, r);
		baeume.krone += kreis(x, cy, r * 0.95, r * 0.92);
		baeume.licht += kreis(x - r * 0.2, cy - r * 0.18, r * 0.42, r * 0.38);
	}
	const tannen = { dunkel: '', hell: '' };
	for (const [x, h] of [
		[230, 70],
		[262, 54],
		[1220, 64],
		[1190, 50]
	]) {
		const y = nah(x) + 12;
		tannen.dunkel += `M${z(x - h * 0.34)} ${z(y)}L${x} ${z(y - h)}L${z(x + h * 0.34)} ${z(y)}Z`;
		tannen.hell += `M${z(x - h * 0.34)} ${z(y)}L${x} ${z(y - h)}L${z(x - h * 0.04)} ${z(y)}Z`;
	}

	let sterne = '';
	for (let i = 0; i < 46; i++) {
		const x = (i * 197 + 61) % BREITE;
		const y = 150 + ((i * 89) % 230);
		sterne += kreis(x, y, i % 5 === 0 ? 1.8 : 1.1);
	}
	let voegel = '';
	for (const [x, y, s] of [
		[600, 300, 7],
		[628, 288, 5],
		[650, 308, 6],
		[1180, 250, 5]
	])
		voegel += `M${x - s} ${y - s * 0.5}Q${x - s * 0.4} ${y - s * 0.7} ${x} ${y}Q${x + s * 0.4} ${y - s * 0.7} ${x + s} ${y - s * 0.5}`;

	return {
		alpenFern,
		alpen,
		alpenLicht,
		schnee,
		fern: huegel(fern),
		fernWald,
		mitte: huegel(mitte),
		feld: band(mitte, 8, 30),
		hecken,
		kirche,
		see,
		seeUfer,
		seeY,
		nah: huegel(nah),
		nahKante: kamm(nah),
		weg: 'M610 900C660 840 720 806 800 778C860 756 930 744 990 734L1004 739C944 752 884 766 830 790C760 820 712 856 690 900Z',
		zelte,
		feuer: { x: 505, y: Number(z(nah(505) + 22)) },
		baeume,
		tannen,
		sterne,
		voegel
	};
}

/** Die festen Formen, einmal berechnet. */
export const formen = formenBauen();

/** Glanzstreifen von Sonne oder Mond auf dem See (folgt dem Gestirn). */
export function seeGlanz(sonneX: number): string {
	const gx = Math.min(880, Math.max(650, sonneX * 0.6 + 120));
	let s = '';
	for (let i = 0; i < 4; i++) {
		const w = 34 - i * 7;
		s += `M${z(gx - w)} ${z(formen.seeY(gx) + 6 + i * 5)}h${2 * w}`;
	}
	return s;
}
