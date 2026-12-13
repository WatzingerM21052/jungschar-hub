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

/**
 * Reihenfolge im Wegweiser (User 30.11.: nicht mit Winter anfangen). Ein
 * Winter gehört zum Jahr seines Dezembers: „Winter 2026/27“ steht bei 2026.
 */
export const JAHRESZEITEN: Jahreszeit[] = ['fruehling', 'sommer', 'herbst', 'winter'];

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

export type Station = {
	id: string;
	x: number;
	y: number;
	/** Trampelpfad vom Weg zum Abzeichen, wenn es neben dem Weg liegt (Gedränge). */
	abzweig?: string;
};
export type Zeitmarke = {
	y: number;
	titel: string;
	jahreszeit: Jahreszeit;
	/** Jahr im Wegweiser; ein Winter zählt zum Jahr seines Dezembers. */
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
export type Monatsstein = { x: number; y: number; text: string; breit: number };

export type Wanderkarte = {
	breite: number;
	hoehe: number;
	monat: number;
	/** Bereich jedes Monats auf der Karte (oben = später); volle Monate sind höher. */
	monatsBereich: { oben: number; unten: number }[];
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
/** Wie weit ein Abzeichen im Gedränge neben dem Weg liegt (nur am PC). */
const SEITE = 132;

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
 * Wo der Weg bei Höhe y verläuft. Am Handy eine Schleife je drei Monate. Am
 * PC (User 30.11.: „nicht so weit in die Breite“) mäßige Bögen um eine
 * langsam wandernde Mitte, mit einer zweiten, kleineren Welle: so wirkt er
 * wie ein Feldweg statt wie eine Sinuskurve.
 */
export function wegX(y: number, breite: number): number {
	const schmal = breite < SCHMAL;
	const t = (y - OBEN) / monatHoehe(breite);
	if (schmal) {
		const amp = (breite / 2 - 92) * 0.88;
		const w = (t / 3) * 2 * Math.PI + 0.5;
		return breite / 2 + amp * (Math.sin(w) + 0.14 * Math.sin(2.3 * w + 1.3));
	}
	// User 13.12.: „eine Spur breiter“, mehr Schwung, aber nicht über die ganze Fläche.
	const amp = Math.min(280, breite * 0.19);
	const w = (t / 3.4) * 2 * Math.PI + 0.5;
	const mitte = breite / 2 + Math.min(140, breite * 0.08) * Math.sin(t / 7 + 1);
	return mitte + amp * (Math.sin(w) + 0.22 * Math.sin(2.6 * w + 2));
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
	const [hj, hm] = teile(heute < seit ? seit : heute);
	const monate = Math.max(1, (hj - sj) * 12 + (hm - sm) + 1);
	const schmal = B < SCHMAL;
	const monatIndex = (iso: string) => {
		const [j, m] = teile(iso);
		return Math.min(monate - 1, Math.max(0, (j - sj) * 12 + (m - sm)));
	};

	/*
	 * Monate mit vielen Abzeichen werden höher (User 30.11.: auch mal 2–3 in
	 * einem Monat), damit jedes in seinem Monat bleibt und der Weg nicht ins
	 * nächste Jahr rutscht. Am PC passen zwei nebeneinander (Weg + Seite).
	 */
	const anzahl = new Array<number>(monate).fill(0);
	for (const a of abzeichen) anzahl[monatIndex(a.datum)]++;
	const spuren = schmal ? 1 : 2;
	const hoeheVon = anzahl.map((n) =>
		Math.max(M, Math.ceil(n / spuren) * ABSTAND + (n > 1 ? 24 : 0))
	);
	const anfang: number[] = [];
	const anfaengeRechnen = () => {
		anfang.length = 0;
		for (let i = 0, y = OBEN; i <= monate; i++) {
			anfang.push(y);
			if (i < monate) y += hoeheVon[i];
		}
	};
	anfaengeRechnen();
	const yMonat = (i: number, anteil = 0) => {
		const k = Math.min(monate - 1, Math.max(0, i));
		return anfang[k] + anteil * hoeheVon[k];
	};
	/** Monat als Kommazahl an Höhe y (für Deko und Übergänge). */
	const monatBei = (y: number) => {
		if (y < OBEN) return (y - OBEN) / M;
		for (let i = 0; i < monate; i++)
			if (y < anfang[i + 1]) return i + (y - anfang[i]) / hoeheVon[i];
		return monate + (y - anfang[monate]) / M;
	};

	const yVon = (iso: string) => {
		const [j, m, t] = teile(iso);
		const i = (j - sj) * 12 + (m - sm);
		if (i < 0) return OBEN;
		if (i >= monate) return anfang[monate];
		return yMonat(i, (t - 1) / tageIm(j, m - 1));
	};

	/*
	 * Abzeichen am Weg, ältestes zuerst. Liegt das vorige zu nah, kommt das
	 * nächste am PC neben den Weg (zur Mitte hin, mit Trampelpfad); ist auch
	 * dort kein Platz, rückt es ein Stück weiter. Rutscht es dabei über das
	 * Monatsende (der Vormonat war schon voll), wird der Monat höher und alles
	 * neu gelegt: So bleibt jedes Abzeichen in seinem Monat.
	 */
	const sortiert = [...abzeichen].sort((a, b) => a.datum.localeCompare(b.datum));
	const stationen: Station[] = [];
	for (let runde = 0; runde < 12; runde++) {
		stationenLegen();
		let ueberlauf = false;
		stationen.forEach((st, n) => {
			const i = monatIndex(sortiert[n].datum);
			const ende = anfang[i + 1] - 4;
			if (st.y > ende) {
				hoeheVon[i] += Math.ceil(st.y - ende + 8);
				ueberlauf = true;
			}
		});
		if (!ueberlauf) break;
		anfaengeRechnen();
	}
	function stationenLegen() {
		stationen.length = 0;
		// Stationen liegen von oben nach unten: nur die letzten in Reichweite prüfen (auch bei Tausenden schnell).
		const kollidiert = (x: number, y: number) => {
			for (let k = stationen.length - 1; k >= 0; k--) {
				const st = stationen[k];
				if (y - st.y >= ABSTAND) return false;
				if (Math.abs(st.x - x) < 116 && Math.abs(st.y - y) < ABSTAND) return true;
			}
			return false;
		};
		let letztes = OBEN - ABSTAND;
		for (const a of sortiert) {
			let y = Math.max(yVon(a.datum), letztes + (schmal ? ABSTAND : ABSTAND * 0.45));
			for (;;) {
				const wx = X(y);
				if (!kollidiert(wx, y)) {
					stationen.push({ id: a.id, x: wx, y });
					break;
				}
				if (!schmal) {
					const seite = wx < B / 2 ? 1 : -1;
					const sx = Math.min(B - 64, Math.max(64, wx + seite * SEITE));
					if (!kollidiert(sx, y)) {
						const mx = (wx + sx) / 2;
						stationen.push({
							id: a.id,
							x: sx,
							y,
							abzweig: `M${wx.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${(y + 14).toFixed(1)} ${sx.toFixed(1)} ${y.toFixed(1)}`
						});
						break;
					}
				}
				y += 8;
			}
			letztes = y;
		}
	}
	const letzteY = stationen.reduce((m, st) => Math.max(m, st.y), OBEN - ABSTAND);
	const yHeute = yVon(heute);
	const yEnde = Math.max(yHeute + 70, letzteY + ABSTAND);
	const hoehe = Math.ceil(yEnde + UNTEN_LUFT);
	const yStart = 72;

	const linie = (von: number, bis: number) => {
		let d = '';
		for (let y = von; y <= bis; y += 5) d += `${d ? 'L' : 'M'}${X(y).toFixed(1)} ${y}`;
		return d;
	};
	const linieZurueck = (von: number, bis: number) => {
		let d = `M${X(von).toFixed(1)} ${von}`;
		for (let y = Math.floor(von / 5) * 5; y >= bis; y -= 5) d += `L${X(y).toFixed(1)} ${y}`;
		return d;
	};
	// Von heute zum Beitritt: Nach dem Umdrehen zeichnet sich der Weg von oben nach unten.
	const weg = linieZurueck(yEnde, yStart);
	const weiter = linie(yEnde, hoehe);

	const monatVon = (i: number) => sm - 1 + Math.min(monate - 1, Math.max(0, i));
	const jzVonMonat = (i: number) => jahreszeit(monatVon(i));
	const lauf: number[] = [];
	for (let i = 0; i < monate; i++)
		lauf.push(i === 0 ? 0 : lauf[i - 1] + (jzVonMonat(i) === jzVonMonat(i - 1) ? 0 : 1));
	const laufVon = (i: number) => lauf[Math.min(monate - 1, Math.max(0, i))];

	/*
	 * Ein Schild je Jahreszeit, auf der Seite ohne Weg. Es steht am späten Ende
	 * der Jahreszeit: Nach dem Umdrehen (neueste oben) ist das ihr oberer Rand.
	 */
	const zeitmarken: Zeitmarke[] = [];
	for (let i = 0; i < monate; i++) {
		const jz = jzVonMonat(i);
		if (i > 0 && jz === jzVonMonat(i - 1)) continue;
		let ende = i + 1;
		while (ende < monate && jzVonMonat(ende) === jz) ende++;
		const m0 = (sm - 1 + i) % 12;
		const jahr0 = sj + Math.floor((sm - 1 + i) / 12);
		const jahr = jz === 'winter' && m0 !== 11 ? jahr0 - 1 : jahr0;
		const titel =
			jz === 'winter' ? `Winter ${jahr}/${String(jahr + 1).slice(2)}` : `${JZ_NAME[jz]} ${jahr}`;
		const y = ende < monate ? yMonat(ende) - 2 : yEnde - 8;
		zeitmarken.push({ y, titel, jahreszeit: jz, jahr, seite: X(y) > B / 2 ? 'links' : 'rechts' });
	}

	// Boden (und Weg): je Monatsmitte eine Farbstufe; dazwischen blendet der Verlauf weich.
	const boden: Bodenstufe[] = [{ anteil: 0, jahreszeit: jzVonMonat(0) }];
	for (let i = 0; i < monate; i++)
		boden.push({ anteil: yMonat(i, 0.5) / hoehe, jahreszeit: jzVonMonat(i) });
	boden.push({ anteil: 1, jahreszeit: jzVonMonat(monate - 1) });

	const r = zufall(saat);
	/* Stationen in der Nähe von y (sortiert nach Höhe, binäre Suche): Deko-Prüfungen bleiben schnell. */
	const nahe = (y: number, r: number): Station[] => {
		let lo = 0;
		let hi = stationen.length;
		while (lo < hi) {
			const mid = (lo + hi) >> 1;
			if (stationen[mid].y < y - r) lo = mid + 1;
			else hi = mid;
		}
		const treffer: Station[] = [];
		for (let k = lo; k < stationen.length && stationen[k].y <= y + r; k++)
			treffer.push(stationen[k]);
		return treffer;
	};
	const nahStation = (y: number, abstand: number) =>
		nahe(y, abstand).some((s) => Math.abs(s.y - y) < abstand);

	// Bäche im April und Oktober, mit Holzbrücke dort, wo der Weg sie quert.
	const baeche: Bach[] = [];
	for (let i = 0; i < monate; i++) {
		const m0 = monatVon(i) % 12;
		if (m0 !== 3 && m0 !== 9) continue;
		// Dort, wo der Weg am steilsten nach unten läuft: dann quert er den Bach im rechten Winkel.
		let y = -1;
		let beste = Infinity;
		for (let f = 0.15; f <= 0.85; f += 0.05) {
			const yy = yMonat(i, f);
			const st = Math.abs(steigung(yy));
			if (st < beste && !nahStation(yy, 70) && yy < yEnde - 40) {
				beste = st;
				y = yy;
			}
		}
		if (y < 0) continue;
		const phase = r() * 6;
		let d = '';
		for (let x = -20; x <= B + 20; x += 16)
			d += `${d ? 'L' : 'M'}${x} ${(y + 7 * Math.sin(x / 70 + phase)).toFixed(1)}`;
		// Kreuzungspunkt von Weg und Bach (der Bach schwingt, also ein paar Mal nachrechnen).
		let bx = X(y);
		let by = y + 7 * Math.sin(bx / 70 + phase);
		for (let n = 0; n < 6; n++) {
			bx = X(by);
			by = y + 7 * Math.sin(bx / 70 + phase);
		}
		const winkel = (Math.atan2(1, steigung(by)) * 180) / Math.PI;
		baeche.push({ y, d, phase, jahreszeit: jzVonMonat(i), bruecke: { x: bx, y: by, winkel } });
	}
	const amBach = (x: number, y: number, abstand: number) =>
		baeche.some((b) => Math.abs(y - (b.y + 7 * Math.sin(x / 70 + b.phase))) < abstand);

	/*
	 * Monatsschilder am Weg (User 30.11.: gut sichtbar, auch bei Abzeichen):
	 * zuerst zur Mitte hin, sonst auf der anderen Seite oder weiter draußen,
	 * nie unter einem Abzeichen. Im Jänner mit Jahreszahl. Jedes Schild steht
	 * am späten Ende seines Monats, nach dem Umdrehen also oben im Monat.
	 */
	const monatssteine: Monatsstein[] = [];
	for (let i = 0; i < monate; i++) {
		// Der laufende Monat bekommt sein Schild knapp unter „heute“.
		const y = i < monate - 1 ? yMonat(i + 1) : Math.min(yEnde - 40, yMonat(i, 0.9));
		const m0 = monatVon(i) % 12;
		const jahr = sj + Math.floor((sm - 1 + i) / 12);
		const text = m0 === 0 ? `${MONATSKURZ[0]} ${jahr}` : MONATSKURZ[m0];
		const breit = Math.round(16 + text.length * 7.2);
		const seite = X(y) < B / 2 ? 1 : -1;
		const abstand = 26 + breit / 2;
		const versuche: [number, number][] = [];
		for (const dy of [0, 26, -22, 52])
			for (const dx of [abstand, -abstand, abstand + 70, -abstand - 70, abstand + 150])
				versuche.push([seite * dx, dy]);
		for (const [dx, dy] of versuche) {
			const x = X(y + dy) + dx;
			const yy = y + dy;
			const frei =
				x - breit / 2 > 6 &&
				x + breit / 2 < B - 6 &&
				!amBach(x, yy, 24) &&
				nahe(yy, 90).every(
					(st) => Math.abs(st.x - x) > 58 + breit / 2 || st.y - yy > 50 || yy - st.y > 86
				) &&
				// Auch nicht auf dem Trampelpfad zu einem Abzeichen neben dem Weg.
				nahe(yy, 45).every(
					(st) =>
						!st.abzweig ||
						Math.abs(st.y - yy) > 40 ||
						x < Math.min(st.x, X(st.y)) - breit / 2 ||
						x > Math.max(st.x, X(st.y)) + breit / 2
				);
			if (frei) {
				monatssteine.push({ x, y: yy, text, breit });
				break;
			}
		}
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
		nahe(y, 70).every((s) => Math.hypot(s.x - x, s.y - y) > 66) &&
		monatssteine.every((m) => Math.abs(m.x - x) > m.breit / 2 + 14 || Math.abs(m.y - y) > 34) &&
		nahe(y, 30).every(
			(st) =>
				!st.abzweig ||
				Math.abs(st.y - y) > 26 ||
				Math.abs((st.x + X(st.y)) / 2 - x) > SEITE / 2 + 20
		) &&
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
			const mi = Math.floor(monatBei(y) + (r() - 0.5) * 1.3);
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

	/*
	 * Umdrehen (User 30.11.): Das Neueste steht oben, der Beitritt ganz unten,
	 * damit man nicht bis ans Ende scrollen muss. Gerechnet wird oben wie
	 * bisher (alt → neu), hier wird jede Höhe gespiegelt.
	 */
	const H = hoehe;
	const u = (y: number) => H - y;
	const pfad = (d: string) =>
		d.replace(
			/(-?[\d.]+) (-?[\d.]+)/g,
			(_, x: string, y: string) => `${x} ${(H - Number(y)).toFixed(1)}`
		);
	const umgedreht = <T extends { y: number }>(liste: T[]) =>
		liste.map((e) => ({ ...e, y: u(e.y) })).sort((a, b) => a.y - b.y);

	return {
		breite: B,
		hoehe,
		monat: M,
		monatsBereich: Array.from({ length: monate }, (_, i) => ({
			oben: u(anfang[i + 1]),
			unten: u(anfang[i])
		})),
		weg: pfad(weg),
		weiter: pfad(weiter),
		start: { x: X(yStart), y: u(yStart) },
		ende: { x: X(yEnde), y: u(yEnde) },
		stationen: stationen
			.map((st) => ({ ...st, y: u(st.y), abzweig: st.abzweig && pfad(st.abzweig) }))
			.reverse(),
		zeitmarken: umgedreht(zeitmarken),
		boden: boden.map((b) => ({ ...b, anteil: 1 - b.anteil })).reverse(),
		flecken: flecken.map((f) => ({ ...f, y: u(f.y) })),
		baeche: baeche
			.map((b) => ({
				...b,
				y: u(b.y),
				d: pfad(b.d),
				bruecke: { x: b.bruecke.x, y: u(b.bruecke.y), winkel: -b.bruecke.winkel }
			}))
			.reverse(),
		wegrand: wegrand.map((w) => ({ ...w, y: u(w.y) })),
		monatssteine: monatssteine.map((m) => ({ ...m, y: u(m.y) })),
		deko: umgedreht(deko)
	};
}

/** Wo der Weg auf der (umgedrehten) Karte bei Höhe y verläuft. */
export const wegXAuf = (karte: Pick<Wanderkarte, 'hoehe' | 'breite'>, y: number) =>
	wegX(karte.hoehe - y, karte.breite);

/** Welche Jahreszeit bei Höhe y gilt: das letzte Schild darüber (oder das oberste). */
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
