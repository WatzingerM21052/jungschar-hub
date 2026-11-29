/**
 * Wanderkarte des Abenteuer-Passes (Entwurfsrunde 30.11., Variante A): ein
 * gewundener Weg vom Beitritt bis heute, von oben nach unten durch die
 * Jahreszeiten. Jeder Monat ist gleich hoch; die Abzeichen liegen dort am
 * Weg, wo sie vergeben wurden.
 *
 * Übergänge (User 30.11.): Der Boden blendet über einen Monat weich in die
 * nächste Jahreszeit, und die Deko jeder Stelle wird mit einer zufälligen
 * Verschiebung von gut einem halben Monat einer Jahreszeit zugeordnet. So
 * liegen an der Grenze Herbst/Winter Schneeflecken zwischen bunten Blättern,
 * unregelmäßig statt an einer geraden Linie. Alles ist aus einer Saat
 * erzeugt: dasselbe Kind sieht immer dieselbe Karte.
 */

export type Jahreszeit = 'winter' | 'fruehling' | 'sommer' | 'herbst';

export type DekoArt =
	| 'tanne-schnee'
	| 'schneefleck'
	| 'flocke'
	| 'schneemann'
	| 'bluetenbaum'
	| 'blumen'
	| 'tulpe'
	| 'laubbaum'
	| 'gras'
	| 'zelt'
	| 'teich'
	| 'schmetterling'
	| 'herbstbaum'
	| 'blatt'
	| 'pilz'
	| 'kuerbis';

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
};

export type Station = { id: string; x: number; y: number };
export type Zeitmarke = { y: number; titel: string; jahreszeit: Jahreszeit };
export type Bodenstufe = { anteil: number; jahreszeit: Jahreszeit };

export type Wanderkarte = {
	breite: number;
	hoehe: number;
	weg: string;
	/** Blasse Fortsetzung nach „noch frei“: Der Weg geht weiter. */
	weiter: string;
	start: { x: number; y: number };
	ende: { x: number; y: number };
	stationen: Station[];
	zeitmarken: Zeitmarke[];
	boden: Bodenstufe[];
	deko: Deko[];
};

export const BREITE = 400;
/** Höhe eines Monats auf der Karte. */
export const MONAT = 112;
const OBEN = 150;
const UNTEN_LUFT = 100;
/** Mindestabstand zweier Abzeichen am Weg (sonst überdecken sie sich). */
const ABSTAND = 92;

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
const JZ_NAME: Record<Jahreszeit, string> = {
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

/** Wo der Weg bei Höhe y verläuft: sanfte Schleifen, etwa alle drei Monate eine. */
export function wegX(y: number): number {
	return BREITE / 2 + 100 * Math.sin(((y - OBEN) / (MONAT * 3)) * 2 * Math.PI + 0.5);
}

const ARTEN: Record<Jahreszeit, { baum: DekoArt[]; klein: DekoArt[]; selten: DekoArt }> = {
	winter: {
		baum: ['tanne-schnee'],
		klein: ['schneefleck', 'schneefleck', 'flocke'],
		selten: 'schneemann'
	},
	fruehling: {
		baum: ['bluetenbaum', 'laubbaum'],
		klein: ['blumen', 'tulpe', 'gras'],
		selten: 'schmetterling'
	},
	sommer: { baum: ['laubbaum'], klein: ['gras', 'blumen', 'schmetterling'], selten: 'zelt' },
	herbst: {
		baum: ['herbstbaum', 'herbstbaum', 'laubbaum'],
		klein: ['blatt', 'blatt', 'blatt', 'gras', 'pilz'],
		selten: 'kuerbis'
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
	saat: string
): Wanderkarte {
	const [sj, sm] = teile(seit);
	const [hj, hm] = teile(heute);
	const monate = Math.max(1, (hj - sj) * 12 + (hm - sm) + 1);

	const yVon = (iso: string) => {
		const [j, m, t] = teile(iso);
		const i = (j - sj) * 12 + (m - sm);
		if (i < 0) return OBEN;
		if (i >= monate) return OBEN + monate * MONAT;
		return OBEN + (i + (t - 1) / tageIm(j, m - 1)) * MONAT;
	};

	// Abzeichen am Weg, ältestes zuerst, mit Mindestabstand.
	const sortiert = [...abzeichen].sort((a, b) => a.datum.localeCompare(b.datum));
	let letztes = OBEN - ABSTAND + 20;
	const stationen: Station[] = sortiert.map((a) => {
		const y = Math.max(yVon(a.datum), letztes + ABSTAND);
		letztes = y;
		return { id: a.id, x: wegX(y), y };
	});
	const yHeute = yVon(heute);
	const yEnde = Math.max(yHeute + 70, letztes + ABSTAND);
	const hoehe = Math.ceil(yEnde + UNTEN_LUFT);
	const yStart = 70;

	let weg = '';
	for (let y = yStart; y <= yEnde; y += 6) weg += `${weg ? 'L' : 'M'}${wegX(y).toFixed(1)} ${y}`;
	weg += `L${wegX(yEnde).toFixed(1)} ${yEnde}`;
	let weiter = '';
	for (let y = yEnde; y <= hoehe; y += 6)
		weiter += `${weiter ? 'L' : 'M'}${wegX(y).toFixed(1)} ${y}`;

	const jzVonMonat = (i: number) => jahreszeit(sm - 1 + Math.min(monate - 1, Math.max(0, i)));
	/** Die wievielte Jahreszeit auf der Karte ein Monat ist (für „ein Schneemann je Winter“). */
	const lauf: number[] = [];
	for (let i = 0; i < monate; i++)
		lauf.push(i === 0 ? 0 : lauf[i - 1] + (jzVonMonat(i) === jzVonMonat(i - 1) ? 0 : 1));
	const laufVon = (i: number) => lauf[Math.min(monate - 1, Math.max(0, i))];

	// Ein Schild am Anfang jeder Jahreszeit (und am Start).
	const zeitmarken: Zeitmarke[] = [];
	for (let i = 0; i < monate; i++) {
		const jz = jzVonMonat(i);
		if (i > 0 && jz === jzVonMonat(i - 1)) continue;
		const m0 = (sm - 1 + i) % 12;
		const jahr = sj + Math.floor((sm - 1 + i) / 12);
		const titel =
			jz === 'winter'
				? m0 === 11
					? `Winter ${jahr}/${String(jahr + 1).slice(2)}`
					: `Winter ${jahr - 1}/${String(jahr).slice(2)}`
				: `${JZ_NAME[jz]} ${jahr}`;
		zeitmarken.push({ y: i === 0 ? OBEN - 34 : OBEN + i * MONAT, titel, jahreszeit: jz });
	}

	// Boden: je Monatsmitte eine Farbstufe; dazwischen blendet der Verlauf weich.
	const boden: Bodenstufe[] = [{ anteil: 0, jahreszeit: jzVonMonat(0) }];
	for (let i = 0; i < monate; i++)
		boden.push({ anteil: (OBEN + (i + 0.5) * MONAT) / hoehe, jahreszeit: jzVonMonat(i) });
	boden.push({ anteil: 1, jahreszeit: jzVonMonat(monate - 1) });

	// Deko in Streifen über die ganze Karte, nie auf dem Weg oder an einem Abzeichen.
	const r = zufall(saat);
	const deko: Deko[] = [];
	const selten = new Set<string>();
	const frei = (x: number, y: number, abstand: number) =>
		Math.abs(x - wegX(y)) > abstand &&
		stationen.every((s) => Math.hypot(s.x - x, s.y - y) > 64) &&
		Math.hypot(wegX(yStart) - x, yStart - y) > 70 &&
		Math.hypot(wegX(yEnde) - x, yEnde - y) > 64;
	const STREIFEN = MONAT / 2;
	for (let y0 = 0; y0 < hoehe; y0 += STREIFEN) {
		for (let n = 0; n < 9; n++) {
			let x = 0;
			let y = 0;
			let ok = false;
			for (let versuch = 0; versuch < 5 && !ok; versuch++) {
				x = 12 + r() * (BREITE - 24);
				y = y0 + r() * STREIFEN;
				ok = y < hoehe - 8 && frei(x, y, 44);
			}
			if (!ok) continue;
			// Zufällige Verschiebung über die Monatsgrenze: der natürliche Übergang.
			const f = (y - OBEN) / MONAT + (r() - 0.5) * 1.3;
			const mi = Math.floor(f);
			const jz = jzVonMonat(mi);
			const arten = ARTEN[jz];
			const rand = x < 78 || x > BREITE - 78;
			let art: DekoArt;
			const schluessel = `${laufVon(mi)}`;
			if (rand && r() < 0.6) art = arten.baum[Math.floor(r() * arten.baum.length)];
			else if (!rand && !selten.has(schluessel) && r() < 0.12 && frei(x, y, 70)) {
				art = arten.selten;
				selten.add(schluessel);
			} else art = arten.klein[Math.floor(r() * arten.klein.length)];
			deko.push({
				art,
				x,
				y,
				s: 0.8 + r() * 0.45,
				r: Math.round(r() * 360),
				v: Math.floor(r() * 3)
			});
		}
	}
	deko.sort((a, b) => a.y - b.y);

	return {
		breite: BREITE,
		hoehe,
		weg,
		weiter,
		start: { x: wegX(yStart), y: yStart },
		ende: { x: wegX(yEnde), y: yEnde },
		stationen,
		zeitmarken,
		boden,
		deko
	};
}

/** „September 2025“ aus einem ISO-Tag. */
export function monatJahr(iso: string): string {
	const [j, m] = teile(iso);
	return `${monatsname(m - 1)} ${j}`;
}
