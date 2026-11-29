/**
 * Wanderkarte des Abenteuer-Passes (Entwurfsrunde 30.11., Variante A): ein
 * Feldweg vom Beitritt bis heute, von oben nach unten durch die Jahreszeiten.
 * Die Karte rechnet in echten Pixeln (`breite` = Breite auf dem Bildschirm),
 * damit Bäume und Abzeichen am Handy und am PC gleich groß sind; am PC
 * schwingt der Weg über die ganze Breite und die Monate sind etwas flacher.
 *
 * Übergänge (User 30.11.): Boden und Weg blenden über einen Monat weich in
 * die nächste Jahreszeit, und die Deko jeder Stelle wird mit einer zufälligen
 * Verschiebung von gut einem halben Monat einer Jahreszeit zugeordnet. So
 * liegen an der Grenze Herbst/Winter Schneeflecken zwischen bunten Blättern,
 * unregelmäßig statt an einer geraden Linie.
 *
 * Feinschliff (User 30.11. abends): Bäche mit Holzbrücke im April und
 * Oktober, Monatssteine am Weg, Kiesel und Halme am Wegrand, Wiesenflecken,
 * mehr und vielfältigere Deko. Alles aus einer Saat je Kind: dasselbe Kind
 * sieht bei gleicher Breite immer dieselbe Karte.
 */

export type Jahreszeit = 'winter' | 'fruehling' | 'sommer' | 'herbst';

/** Reihenfolge im Wegweiser: so, wie ein Kalenderjahr beginnt. */
export const JAHRESZEITEN: Jahreszeit[] = ['winter', 'fruehling', 'sommer', 'herbst'];

export type DekoArt =
	| 'tanne'
	| 'tanne-schnee'
	| 'schneefleck'
	| 'flocke'
	| 'schneemann'
	| 'schlitten'
	| 'bluetenbaum'
	| 'blumen'
	| 'tulpe'
	| 'laubbaum'
	| 'gras'
	| 'busch'
	| 'stein'
	| 'vogel'
	| 'vogelhaus'
	| 'zelt'
	| 'lagerfeuer'
	| 'schmetterling'
	| 'herbstbaum'
	| 'blatt'
	| 'pilz'
	| 'kuerbis'
	| 'drachen';

export type Deko = {
	art: DekoArt;
	x: number;
	y: number;
	/** Größe (1 = normal). */
	s: number;
	/** Drehung in Grad (Blätter, Flocken). */
	r: number;
	/** Farbvariante 0–2. */
	v: number;
	/** Jahreszeit der Stelle (Busch und Stein färben sich danach). */
	jz: Jahreszeit;
};

export type Station = { id: string; x: number; y: number };
export type Zeitmarke = {
	y: number;
	titel: string;
	jahreszeit: Jahreszeit;
	/** Kalenderjahr im Wegweiser; ein Winter zählt zum Jahr seines Jänners. */
	jahr: number;
	/** Seite des Schilds, weg vom Weg. */
	seite: 'links' | 'rechts';
};
export type Bodenstufe = { anteil: number; jahreszeit: Jahreszeit };
export type Fleck = { x: number; y: number; rx: number; ry: number; hell: boolean };
export type Bach = {
	y: number;
	d: string;
	phase: number;
	jahreszeit: Jahreszeit;
	bruecke: { x: number; y: number; winkel: number };
};
export type Wegrand = { x: number; y: number; art: 'kiesel' | 'halm'; r: number };
export type Monatsstein = { x: number; y: number; text: string };

export type Wanderkarte = {
	breite: number;
	hoehe: number;
	monat: number;
	weg: string;
	/** Blasse Fortsetzung nach „noch frei“: Der Weg geht weiter. */
	weiter: string;
	start: { x: number; y: number };
	ende: { x: number; y: number };
	stationen: Station[];
	zeitmarken: Zeitmarke[];
	boden: Bodenstufe[];
	flecken: Fleck[];
	baeche: Bach[];
	wegrand: Wegrand[];
	monatssteine: Monatsstein[];
	deko: Deko[];
};

const OBEN = 150;
const UNTEN_LUFT = 110;
/** Mindestabstand zweier Abzeichen am Weg (sonst überdecken sie sich). */
const ABSTAND = 96;
const SCHMAL = 640;

const MONATSNAMEN = [
	'Jänner',
	'Februar',
	'März',
	'April',
	'Mai',
	'Juni',
	'Juli',
	'August',
	'September',
	'Oktober',
	'November',
	'Dezember'
];
const MONATSKURZ = [
	'Jän',
	'Feb',
	'Mär',
	'Apr',
	'Mai',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Okt',
	'Nov',
	'Dez'
];
export const JZ_NAME: Record<Jahreszeit, string> = {
	winter: 'Winter',
	fruehling: 'Frühling',
	sommer: 'Sommer',
	herbst: 'Herbst'
};

/** Jahreszeit eines Monats (0 = Jänner), meteorologisch. */
export function jahreszeit(monat: number): Jahreszeit {
	const m = ((monat % 12) + 12) % 12;
	if (m === 11 || m <= 1) return 'winter';
	if (m <= 4) return 'fruehling';
	if (m <= 7) return 'sommer';
	return 'herbst';
}

export const monatsname = (monat: number) => MONATSNAMEN[((monat % 12) + 12) % 12];

const teile = (iso: string) => iso.split('-').map(Number) as [number, number, number];
const tageIm = (jahr: number, monat0: number) => new Date(jahr, monat0 + 1, 0).getDate();

/** Höhe eines Monats: am PC etwas flacher, damit die Karte nicht endlos wird. */
export const monatHoehe = (breite: number) => (breite < SCHMAL ? 112 : 96);

/**
 * Wo der Weg bei Höhe y verläuft. Am Handy eine Schleife je drei Monate, am
 * PC weite Bögen über fast die ganze Breite.
 */
export function wegX(y: number, breite: number): number {
	const schmal = breite < SCHMAL;
	const amp = breite / 2 - (schmal ? 92 : Math.min(190, breite * 0.16));
	const periode = monatHoehe(breite) * (schmal ? 3 : 4);
	return breite / 2 + amp * Math.sin(((y - OBEN) / periode) * 2 * Math.PI + 0.5);
}

/** Seeded Zufall (mulberry32) aus einem Text. */
function zufall(saat: string): () => number {
	let h = 2166136261;
	for (const c of saat) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
	let a = h >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const ARTEN: Record<Jahreszeit, { baum: DekoArt[]; klein: DekoArt[]; selten: DekoArt[] }> = {
	winter: {
		baum: ['tanne-schnee', 'tanne-schnee', 'tanne'],
		klein: ['schneefleck', 'schneefleck', 'flocke', 'stein', 'busch'],
		selten: ['schneemann', 'schlitten']
	},
	fruehling: {
		baum: ['bluetenbaum', 'bluetenbaum', 'laubbaum', 'tanne'],
		klein: ['blumen', 'tulpe', 'gras', 'busch', 'blumen', 'vogel', 'stein'],
		selten: ['vogelhaus', 'schmetterling']
	},
	sommer: {
		baum: ['laubbaum', 'laubbaum', 'tanne'],
		klein: ['gras', 'blumen', 'schmetterling', 'busch', 'gras', 'vogel', 'stein'],
		selten: ['zelt', 'lagerfeuer']
	},
	herbst: {
		baum: ['herbstbaum', 'herbstbaum', 'laubbaum', 'tanne'],
		klein: ['blatt', 'blatt', 'blatt', 'gras', 'pilz', 'busch', 'stein'],
		selten: ['drachen', 'kuerbis']
	}
};

/**
 * Baut die Karte. `seit` und `heute` sind ISO-Tage; Abzeichen vor dem
 * Beitritt oder nach heute werden an den Rand der Karte gelegt.
 */
export function wanderkarte(
	seit: string,
	heute: string,
	abzeichen: readonly { id: string; datum: string }[],
	saat: string,
	breite = 400
): Wanderkarte {
	const B = Math.max(320, Math.round(breite));
	const M = monatHoehe(B);
	const X = (y: number) => wegX(y, B);
	const steigung = (y: number) => (X(y + 1) - X(y - 1)) / 2;
	const [sj, sm] = teile(seit);
	const [hj, hm] = teile(heute);
	const monate = Math.max(1, (hj - sj) * 12 + (hm - sm) + 1);

	const yVon = (iso: string) => {
		const [j, m, t] = teile(iso);
		const i = (j - sj) * 12 + (m - sm);
		if (i < 0) return OBEN;
		if (i >= monate) return OBEN + monate * M;
		return OBEN + (i + (t - 1) / tageIm(j, m - 1)) * M;
	};

	// Abzeichen am Weg, ältestes zuerst, mit Mindestabstand.
	const sortiert = [...abzeichen].sort((a, b) => a.datum.localeCompare(b.datum));
	let letztes = OBEN - ABSTAND + 20;
	const stationen: Station[] = sortiert.map((a) => {
		const y = Math.max(yVon(a.datum), letztes + ABSTAND);
		letztes = y;
		return { id: a.id, x: X(y), y };
	});
	const yHeute = yVon(heute);
	const yEnde = Math.max(yHeute + 70, letztes + ABSTAND);
	const hoehe = Math.ceil(yEnde + UNTEN_LUFT);
	const yStart = 72;

	const linie = (von: number, bis: number) => {
		let d = '';
		for (let y = von; y <= bis; y += 5) d += `${d ? 'L' : 'M'}${X(y).toFixed(1)} ${y}`;
		return d;
	};
	const weg = `${linie(yStart, yEnde)}L${X(yEnde).toFixed(1)} ${yEnde}`;
	const weiter = linie(yEnde, hoehe);

	const monatVon = (i: number) => sm - 1 + Math.min(monate - 1, Math.max(0, i));
	const jzVonMonat = (i: number) => jahreszeit(monatVon(i));
	const lauf: number[] = [];
	for (let i = 0; i < monate; i++)
		lauf.push(i === 0 ? 0 : lauf[i - 1] + (jzVonMonat(i) === jzVonMonat(i - 1) ? 0 : 1));
	const laufVon = (i: number) => lauf[Math.min(monate - 1, Math.max(0, i))];

	// Ein Schild am Anfang jeder Jahreszeit (und am Start), auf der Seite ohne Weg.
	const zeitmarken: Zeitmarke[] = [];
	for (let i = 0; i < monate; i++) {
		const jz = jzVonMonat(i);
		if (i > 0 && jz === jzVonMonat(i - 1)) continue;
		const m0 = (sm - 1 + i) % 12;
		const jahr0 = sj + Math.floor((sm - 1 + i) / 12);
		const jahr = jz === 'winter' && m0 === 11 ? jahr0 + 1 : jahr0;
		const titel =
			jz === 'winter' ? `Winter ${jahr - 1}/${String(jahr).slice(2)}` : `${JZ_NAME[jz]} ${jahr}`;
		const y = i === 0 ? OBEN - 30 : OBEN + i * M;
		zeitmarken.push({ y, titel, jahreszeit: jz, jahr, seite: X(y) > B / 2 ? 'links' : 'rechts' });
	}

	// Boden (und Weg): je Monatsmitte eine Farbstufe; dazwischen blendet der Verlauf weich.
	const boden: Bodenstufe[] = [{ anteil: 0, jahreszeit: jzVonMonat(0) }];
	for (let i = 0; i < monate; i++)
		boden.push({ anteil: (OBEN + (i + 0.5) * M) / hoehe, jahreszeit: jzVonMonat(i) });
	boden.push({ anteil: 1, jahreszeit: jzVonMonat(monate - 1) });

	const r = zufall(saat);
	const nahStation = (y: number, abstand: number) =>
		stationen.some((s) => Math.abs(s.y - y) < abstand);

	// Bäche im April und Oktober, mit Holzbrücke dort, wo der Weg sie quert.
	const baeche: Bach[] = [];
	for (let i = 0; i < monate; i++) {
		const m0 = monatVon(i) % 12;
		if (m0 !== 3 && m0 !== 9) continue;
		// Dort, wo der Weg am steilsten nach unten läuft: dann quert er den Bach im rechten Winkel.
		let y = -1;
		let beste = Infinity;
		for (let f = 0.15; f <= 0.85; f += 0.05) {
			const yy = OBEN + (i + f) * M;
			const st = Math.abs(steigung(yy));
			if (st < beste && !nahStation(yy, 62) && yy < yEnde - 40) {
				beste = st;
				y = yy;
			}
		}
		if (y < 0) continue;
		const phase = r() * 6;
		let d = '';
		for (let x = -20; x <= B + 20; x += 16)
			d += `${d ? 'L' : 'M'}${x} ${(y + 7 * Math.sin(x / 70 + phase)).toFixed(1)}`;
		const bx = X(y);
		const by = y + 7 * Math.sin(bx / 70 + phase);
		const winkel = (Math.atan2(1, steigung(by)) * 180) / Math.PI;
		baeche.push({ y, d, phase, jahreszeit: jzVonMonat(i), bruecke: { x: bx, y: by, winkel } });
	}
	const amBach = (x: number, y: number, abstand: number) =>
		baeche.some((b) => Math.abs(y - (b.y + 7 * Math.sin(x / 70 + b.phase))) < abstand);

	// Monatssteine am Weg, zur Mitte hin.
	const monatssteine: Monatsstein[] = [];
	for (let i = 1; i < monate; i++) {
		const y = OBEN + i * M;
		if (nahStation(y, 46) || amBach(X(y), y, 30)) continue;
		const seite = X(y) < B / 2 ? 1 : -1;
		monatssteine.push({ x: X(y) + seite * 30, y, text: MONATSKURZ[monatVon(i) % 12] });
	}

	// Wegrand: Kiesel dicht am Weg, Halme etwas weiter draußen.
	const wegrand: Wegrand[] = [];
	for (let y = yStart + 6; y < yEnde; y += 7) {
		if (amBach(X(y), y, 16)) continue;
		for (const seite of [-1, 1]) {
			const z = r();
			if (z < 0.22)
				wegrand.push({
					x: X(y) + seite * (12 + r() * 5),
					y: y + r() * 4,
					art: 'kiesel',
					r: r() * 180
				});
			else if (z < 0.42)
				wegrand.push({
					x: X(y) + seite * (19 + r() * 7),
					y: y + r() * 4,
					art: 'halm',
					r: r() * 30 - 15
				});
		}
	}

	// Wiesenflecken: große, weiche Flächen etwas heller oder dunkler.
	const flecken: Fleck[] = [];
	const fleckZahl = Math.round((B * hoehe) / 26000);
	for (let n = 0; n < fleckZahl; n++)
		flecken.push({
			x: r() * B,
			y: r() * hoehe,
			rx: 60 + r() * 120,
			ry: 20 + r() * 34,
			hell: r() < 0.5
		});

	// Deko in Streifen über die ganze Karte, nie auf dem Weg, am Bach oder an einem Abzeichen.
	const deko: Deko[] = [];
	const selten = new Map<number, number>();
	const seltenMax = B < SCHMAL ? 1 : 2;
	const frei = (x: number, y: number, abstand: number) =>
		Math.abs(x - X(y)) > abstand &&
		!amBach(x, y, 20) &&
		stationen.every((s) => Math.hypot(s.x - x, s.y - y) > 66) &&
		monatssteine.every((m) => Math.hypot(m.x - x, m.y - y) > 22) &&
		zeitmarken.every(
			(z) => Math.abs(z.y - y) > 26 || (z.seite === 'links' ? x > 190 : x < B - 190)
		) &&
		Math.hypot(X(yStart) - x, yStart - y) > 80 &&
		Math.hypot(X(yEnde) - x, yEnde - y) > 66;
	const STREIFEN = 48;
	const proStreifen = Math.max(6, Math.round((B * STREIFEN) / 2300));
	for (let y0 = 0; y0 < hoehe; y0 += STREIFEN) {
		for (let n = 0; n < proStreifen; n++) {
			let x = 0;
			let y = 0;
			let ok = false;
			for (let versuch = 0; versuch < 5 && !ok; versuch++) {
				x = 12 + r() * (B - 24);
				y = y0 + r() * STREIFEN;
				ok = y < hoehe - 8 && frei(x, y, 40);
			}
			if (!ok) continue;
			// Zufällige Verschiebung über die Monatsgrenze: der natürliche Übergang.
			const mi = Math.floor((y - OBEN) / M + (r() - 0.5) * 1.3);
			const jz = jzVonMonat(mi);
			const arten = ARTEN[jz];
			const rand = x < 80 || x > B - 80;
			const lid = laufVon(mi);
			const schonSelten = selten.get(lid) ?? 0;
			let art: DekoArt;
			if (r() < (rand ? 0.5 : 0.16) && frei(x, y, 52))
				art = arten.baum[Math.floor(r() * arten.baum.length)];
			else if (schonSelten < seltenMax && r() < 0.06 && frei(x, y, 80) && x > 50 && x < B - 50) {
				art = arten.selten[schonSelten % arten.selten.length];
				selten.set(lid, schonSelten + 1);
			} else art = arten.klein[Math.floor(r() * arten.klein.length)];
			deko.push({
				art,
				x,
				y,
				s: 0.8 + r() * 0.45,
				r: Math.round(r() * 360),
				v: Math.floor(r() * 3),
				jz
			});
		}
	}
	deko.sort((a, b) => a.y - b.y);

	return {
		breite: B,
		hoehe,
		monat: M,
		weg,
		weiter,
		start: { x: X(yStart), y: yStart },
		ende: { x: X(yEnde), y: yEnde },
		stationen,
		zeitmarken,
		boden,
		flecken,
		baeche,
		wegrand,
		monatssteine,
		deko
	};
}

/** Welche Jahreszeit bei Höhe y gilt: das letzte Schild darüber (oder das erste). */
export function zeitmarkeBei(karte: Pick<Wanderkarte, 'zeitmarken'>, y: number): Zeitmarke {
	let treffer = karte.zeitmarken[0];
	for (const z of karte.zeitmarken) if (z.y <= y) treffer = z;
	return treffer;
}

/** „September 2025“ aus einem ISO-Tag. */
export function monatJahr(iso: string): string {
	const [j, m] = teile(iso);
	return `${monatsname(m - 1)} ${j}`;
}
