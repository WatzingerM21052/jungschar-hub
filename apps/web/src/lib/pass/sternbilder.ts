import { zeitVon, type PassBlatt } from '#lib/pass/blaetter.ts';
import { WEITERE_STERNBILDER } from '#lib/pass/sternbilder-sammlung.ts';

/**
 * Sternbilder für den Sternenhimmel im Abenteuer-Pass (User 12.12.): jedes
 * Abzeichen ist ein Stern, acht Sterne ergeben ein Sternbild. Die Sterne
 * füllen die Punkte eines Sternbilds in zeitlicher Reihenfolge, die Punkte
 * sind so nummeriert, dass das Bild in einer ruhigen Linie wächst. Drei
 * Familien: die zwölf Tierkreiszeichen (vereinfacht), eigene Figuren im
 * Stil von Abenteuerspielen und Jungschar-Sternbilder.
 *
 * Punkte liegen in einem Feld von 0 bis 100 (y nach unten).
 */
export const STERNE_PRO_BILD = 8;

type Punkt = readonly [number, number];
export type Sternbild = {
	id: string;
	name: string;
	familie: 'tierkreis' | 'himmel' | 'spiel' | 'jungschar';
	/** Nur in dieser Jahreszeit (sonst ganzjährig). */
	zeit?: ReadonlyArray<'fruehling' | 'sommer' | 'herbst' | 'winter'>;
	/** Passt besonders zu diesen Abzeichen (Motiv oder id enthält das Wort). */
	anlass?: readonly string[];
	punkte: readonly Punkt[];
	linien: ReadonlyArray<readonly [number, number]>;
};

const ring = (n: number): Array<[number, number]> =>
	Array.from({ length: n }, (_, i) => [i, (i + 1) % n] as [number, number]);
const pfad = (n: number): Array<[number, number]> =>
	Array.from({ length: n - 1 }, (_, i) => [i, i + 1] as [number, number]);

const GRUNDSTOCK: readonly Sternbild[] = [
	// --- Jungschar ---
	{
		id: 'zelt',
		name: 'Zelt',
		familie: 'jungschar',
		zeit: ['sommer', 'fruehling'],
		anlass: ['lager', 'zelt'],
		punkte: [
			[8, 86],
			[29, 54],
			[50, 14],
			[71, 54],
			[92, 86],
			[62, 86],
			[50, 60],
			[38, 86]
		],
		linien: [...ring(8), [2, 6]]
	},
	{
		id: 'lagerfeuer',
		name: 'Lagerfeuer',
		familie: 'jungschar',
		anlass: ['lager', 'feuer', 'stockbrot'],
		punkte: [
			[16, 90],
			[50, 76],
			[84, 90],
			[30, 66],
			[38, 38],
			[50, 50],
			[58, 12],
			[72, 62]
		],
		linien: [
			[0, 1],
			[1, 2],
			[1, 3],
			[3, 4],
			[4, 5],
			[5, 6],
			[6, 7],
			[7, 1]
		]
	},
	{
		id: 'laterne',
		name: 'Laterne',
		familie: 'jungschar',
		zeit: ['herbst', 'winter'],
		anlass: ['martin', 'laterne'],
		punkte: [
			[12, 8],
			[50, 12],
			[50, 30],
			[30, 46],
			[36, 82],
			[64, 82],
			[70, 46],
			[50, 62]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 4],
			[4, 5],
			[5, 6],
			[6, 2],
			[3, 7],
			[7, 6]
		]
	},
	{
		id: 'schneemann',
		name: 'Schneemann',
		familie: 'jungschar',
		zeit: ['winter'],
		anlass: ['schnee', 'winter'],
		punkte: [
			[50, 6],
			[38, 26],
			[62, 26],
			[30, 52],
			[70, 52],
			[22, 80],
			[50, 95],
			[78, 80]
		],
		linien: [
			[0, 1],
			[0, 2],
			[1, 2],
			[1, 3],
			[2, 4],
			[3, 4],
			[3, 5],
			[5, 6],
			[6, 7],
			[7, 4]
		]
	},
	{
		id: 'blume',
		name: 'Blume',
		familie: 'jungschar',
		zeit: ['fruehling', 'sommer'],
		anlass: ['blume', 'garten', 'mutter'],
		punkte: [
			[50, 95],
			[50, 68],
			[28, 76],
			[50, 44],
			[28, 30],
			[50, 10],
			[72, 30],
			[68, 58]
		],
		linien: [
			[0, 1],
			[1, 2],
			[1, 3],
			[3, 4],
			[4, 5],
			[5, 6],
			[6, 7],
			[7, 3]
		]
	},
	{
		id: 'rucksack',
		name: 'Rucksack',
		familie: 'jungschar',
		anlass: ['wander', 'ausflug'],
		punkte: [
			[36, 8],
			[64, 8],
			[80, 30],
			[82, 90],
			[18, 90],
			[20, 30],
			[34, 54],
			[66, 54]
		],
		linien: [...ring(6), [5, 6], [6, 7], [7, 2]]
	},
	{
		id: 'kompass',
		name: 'Kompass',
		familie: 'jungschar',
		anlass: ['rallye', 'orientier', 'schnitzeljagd'],
		punkte: [
			[50, 6],
			[88, 28],
			[88, 72],
			[50, 94],
			[12, 72],
			[12, 28],
			[50, 24],
			[50, 76]
		],
		linien: [...ring(6), [6, 7]]
	},
	{
		id: 'taube',
		name: 'Taube',
		familie: 'jungschar',
		anlass: ['firm', 'pfingst', 'messe', 'gottesdienst'],
		punkte: [
			[20, 34],
			[32, 42],
			[50, 56],
			[42, 10],
			[66, 34],
			[76, 62],
			[96, 52],
			[88, 78]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 4],
			[4, 2],
			[2, 5],
			[5, 6],
			[5, 7]
		]
	},
	{
		id: 'fisch',
		name: 'Fisch',
		familie: 'jungschar',
		zeit: ['sommer'],
		anlass: ['schwimm', 'bad', 'see'],
		punkte: [
			[6, 50],
			[30, 28],
			[58, 30],
			[78, 50],
			[96, 26],
			[96, 74],
			[58, 70],
			[30, 72]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 4],
			[4, 5],
			[5, 3],
			[3, 6],
			[6, 7],
			[7, 0]
		]
	},
	{
		id: 'fahne',
		name: 'Fahne',
		familie: 'jungschar',
		anlass: ['fest', 'feier', 'fahne'],
		punkte: [
			[20, 95],
			[20, 64],
			[20, 42],
			[20, 8],
			[54, 14],
			[88, 20],
			[70, 32],
			[86, 46]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 4],
			[4, 5],
			[5, 6],
			[6, 7],
			[7, 2]
		]
	},
	{
		id: 'drachen',
		name: 'Drachen',
		familie: 'jungschar',
		zeit: ['herbst'],
		anlass: ['herbst', 'drachen'],
		punkte: [
			[50, 4],
			[80, 32],
			[50, 60],
			[20, 32],
			[42, 72],
			[56, 82],
			[44, 92],
			[58, 98]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 0],
			[0, 2],
			[1, 3],
			[2, 4],
			[4, 5],
			[5, 6],
			[6, 7]
		]
	},
	{
		id: 'kerze',
		name: 'Kerze',
		familie: 'jungschar',
		zeit: ['winter', 'herbst'],
		anlass: ['advent', 'kerze', 'rorate'],
		punkte: [
			[36, 94],
			[64, 94],
			[64, 48],
			[36, 48],
			[50, 40],
			[42, 26],
			[50, 6],
			[58, 26]
		],
		linien: [...ring(4), [3, 4], [4, 2], [4, 5], [5, 6], [6, 7], [7, 4]]
	},
	{
		id: 'tanne',
		name: 'Tanne',
		familie: 'jungschar',
		zeit: ['winter'],
		anlass: ['weihnacht', 'advent'],
		punkte: [
			[50, 6],
			[28, 40],
			[40, 40],
			[16, 76],
			[50, 76],
			[84, 76],
			[60, 40],
			[72, 40]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 4],
			[4, 5],
			[5, 7],
			[7, 6],
			[6, 0]
		]
	},
	{
		id: 'stern',
		name: 'Stern',
		familie: 'jungschar',
		zeit: ['winter'],
		anlass: ['stern', 'dreik'],
		punkte: [
			[50, 4],
			[60, 40],
			[96, 50],
			[60, 60],
			[50, 96],
			[40, 60],
			[4, 50],
			[40, 40]
		],
		linien: ring(8)
	},
	{
		id: 'gitarre',
		name: 'Gitarre',
		familie: 'jungschar',
		anlass: ['sing', 'musik', 'lied', 'chor'],
		punkte: [
			[50, 4],
			[50, 30],
			[38, 46],
			[26, 70],
			[40, 94],
			[60, 94],
			[74, 70],
			[62, 46]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 4],
			[4, 5],
			[5, 6],
			[6, 7],
			[7, 1]
		]
	},
	{
		id: 'arche',
		name: 'Arche',
		familie: 'jungschar',
		anlass: ['tier', 'zoo'],
		punkte: [
			[6, 60],
			[22, 86],
			[78, 86],
			[94, 60],
			[50, 8],
			[50, 60],
			[80, 52],
			[24, 50]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 0],
			[4, 5],
			[4, 6],
			[6, 5],
			[4, 7],
			[7, 5]
		]
	},
	{
		id: 'schmetterling',
		name: 'Schmetterling',
		familie: 'jungschar',
		zeit: ['fruehling', 'sommer'],
		punkte: [
			[50, 28],
			[50, 72],
			[16, 10],
			[6, 48],
			[22, 88],
			[84, 10],
			[94, 48],
			[78, 88]
		],
		linien: [
			[0, 1],
			[0, 2],
			[2, 3],
			[3, 0],
			[3, 4],
			[4, 1],
			[0, 5],
			[5, 6],
			[6, 0],
			[6, 7],
			[7, 1]
		]
	},
	{
		id: 'herz',
		name: 'Herz-Karte',
		familie: 'jungschar',
		anlass: ['spiel', 'karte', 'freund'],
		punkte: [
			[50, 30],
			[30, 12],
			[10, 30],
			[20, 58],
			[50, 90],
			[80, 58],
			[90, 30],
			[70, 12]
		],
		linien: ring(8)
	},
	// --- Abenteuer (eigene Figuren im Stil von Spielen) ---
	{
		id: 'krone',
		name: 'Krone',
		familie: 'spiel',
		punkte: [
			[10, 82],
			[10, 30],
			[30, 56],
			[50, 16],
			[70, 56],
			[90, 30],
			[90, 82],
			[50, 82]
		],
		linien: ring(8)
	},
	{
		id: 'schwert',
		name: 'Schwert',
		familie: 'spiel',
		punkte: [
			[50, 4],
			[50, 32],
			[50, 58],
			[20, 56],
			[80, 56],
			[50, 76],
			[40, 94],
			[60, 94]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[2, 4],
			[2, 5],
			[5, 6],
			[6, 7],
			[7, 5]
		]
	},
	{
		id: 'schild',
		name: 'Schild',
		familie: 'spiel',
		punkte: [
			[10, 12],
			[50, 6],
			[90, 12],
			[86, 52],
			[50, 94],
			[14, 52],
			[50, 30],
			[50, 70]
		],
		linien: [...ring(6), [1, 6], [6, 7], [7, 4]]
	},
	{
		id: 'trank',
		name: 'Zaubertrank',
		familie: 'spiel',
		punkte: [
			[40, 6],
			[60, 6],
			[58, 34],
			[86, 72],
			[70, 94],
			[30, 94],
			[14, 72],
			[42, 34]
		],
		linien: ring(8)
	},
	{
		id: 'drache',
		name: 'Feuerdrache',
		familie: 'spiel',
		punkte: [
			[6, 46],
			[18, 34],
			[32, 52],
			[44, 8],
			[56, 50],
			[70, 38],
			[84, 56],
			[96, 74]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 4],
			[2, 4],
			[4, 5],
			[5, 6],
			[6, 7]
		]
	},
	{
		id: 'wuerfel',
		name: 'Würfel',
		familie: 'spiel',
		anlass: ['spiel'],
		punkte: [
			[12, 38],
			[62, 38],
			[62, 88],
			[12, 88],
			[38, 12],
			[88, 12],
			[88, 62],
			[38, 62]
		],
		linien: [...ring(4), [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]
	},
	{
		id: 'rakete',
		name: 'Rakete',
		familie: 'spiel',
		punkte: [
			[50, 4],
			[64, 28],
			[64, 68],
			[82, 90],
			[50, 78],
			[18, 90],
			[36, 68],
			[36, 28]
		],
		linien: [...ring(8), [2, 6]]
	},
	// --- Tierkreis (vereinfacht auf acht Sterne) ---
	{
		id: 'widder',
		name: 'Widder',
		familie: 'tierkreis',
		punkte: [
			[8, 72],
			[26, 56],
			[46, 44],
			[62, 38],
			[78, 42],
			[88, 56],
			[80, 70],
			[66, 70]
		],
		linien: pfad(8)
	},
	{
		id: 'stier',
		name: 'Stier',
		familie: 'tierkreis',
		punkte: [
			[6, 10],
			[28, 36],
			[42, 58],
			[52, 72],
			[62, 56],
			[74, 34],
			[94, 12],
			[56, 92]
		],
		linien: [...pfad(7), [3, 7]]
	},
	{
		id: 'zwillinge',
		name: 'Zwillinge',
		familie: 'tierkreis',
		punkte: [
			[30, 6],
			[28, 34],
			[24, 62],
			[20, 94],
			[62, 8],
			[64, 36],
			[68, 64],
			[74, 94]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[4, 5],
			[5, 6],
			[6, 7],
			[0, 4],
			[2, 6]
		]
	},
	{
		id: 'krebs',
		name: 'Krebs',
		familie: 'tierkreis',
		punkte: [
			[48, 6],
			[50, 28],
			[50, 50],
			[30, 68],
			[14, 92],
			[70, 66],
			[88, 90],
			[66, 34]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 4],
			[2, 5],
			[5, 6],
			[1, 7]
		]
	},
	{
		id: 'loewe',
		name: 'Löwe',
		familie: 'tierkreis',
		punkte: [
			[20, 22],
			[32, 8],
			[46, 14],
			[46, 32],
			[34, 46],
			[60, 50],
			[90, 60],
			[66, 76]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 4],
			[4, 5],
			[5, 6],
			[6, 7],
			[7, 4]
		]
	},
	{
		id: 'jungfrau',
		name: 'Jungfrau',
		familie: 'tierkreis',
		punkte: [
			[8, 28],
			[28, 38],
			[46, 52],
			[60, 38],
			[78, 18],
			[62, 70],
			[80, 92],
			[42, 84]
		],
		linien: [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 4],
			[2, 5],
			[5, 6],
			[5, 7]
		]
	},
	{
		id: 'waage',
		name: 'Waage',
		familie: 'tierkreis',
		punkte: [
			[50, 8],
			[24, 38],
			[76, 38],
			[12, 74],
			[36, 74],
			[64, 74],
			[88, 74],
			[50, 92]
		],
		linien: [
			[0, 1],
			[0, 2],
			[1, 3],
			[1, 4],
			[3, 4],
			[2, 5],
			[2, 6],
			[5, 6],
			[0, 7]
		]
	},
	{
		id: 'skorpion',
		name: 'Skorpion',
		familie: 'tierkreis',
		punkte: [
			[10, 10],
			[22, 24],
			[32, 38],
			[38, 56],
			[44, 74],
			[56, 90],
			[72, 92],
			[84, 78]
		],
		linien: pfad(8)
	},
	{
		id: 'schuetze',
		name: 'Schütze',
		familie: 'tierkreis',
		punkte: [
			[12, 62],
			[28, 40],
			[48, 32],
			[64, 46],
			[88, 30],
			[82, 64],
			[58, 76],
			[30, 78]
		],
		linien: [...ring(8), [3, 6]]
	},
	{
		id: 'steinbock',
		name: 'Steinbock',
		familie: 'tierkreis',
		punkte: [
			[8, 22],
			[30, 40],
			[56, 60],
			[80, 78],
			[94, 64],
			[88, 40],
			[62, 30],
			[36, 24]
		],
		linien: ring(8)
	},
	{
		id: 'wassermann',
		name: 'Wassermann',
		familie: 'tierkreis',
		punkte: [
			[8, 20],
			[24, 34],
			[38, 24],
			[52, 40],
			[66, 30],
			[80, 48],
			[70, 70],
			[88, 90]
		],
		linien: pfad(8)
	},
	{
		id: 'fische',
		name: 'Fische',
		familie: 'tierkreis',
		punkte: [
			[8, 10],
			[22, 34],
			[40, 60],
			[54, 88],
			[70, 64],
			[86, 48],
			[94, 28],
			[78, 22]
		],
		linien: [...pfad(8), [7, 5]]
	}
];

/** FNV-1a, damit jedes Kind immer denselben Himmel sieht. */
export function hash(text: string): number {
	let h = 2166136261;
	for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
	return h >>> 0;
}

/** Alle Sternbilder: Grundstock und Sammlung (rund 170). */
export const STERNBILDER: readonly Sternbild[] = [...GRUNDSTOCK, ...WEITERE_STERNBILDER];

/** Kleiner, fester Zufall (mulberry32), damit jedes Kind immer denselben Himmel sieht. */
function zufall(saat: number) {
	let t = saat >>> 0;
	return () => {
		t = (t + 0x6d2b79f5) >>> 0;
		let r = Math.imul(t ^ (t >>> 15), 1 | t);
		r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
		return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
	};
}
function gemischt(liste: readonly Sternbild[], z: () => number): Sternbild[] {
	const a = [...liste];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(z() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

/** Wie viele zuletzt genutzte Sternbilder am Anfang einer neuen Runde ausgelassen werden. */
export const PAUSE = 5;

/**
 * Sternbild je Blatt (User 12.12.): In jedem Jungscharjahr kommt jedes
 * Sternbild einmal dran, in zufälliger, aber je Kind und Jahr fester
 * Reihenfolge. Sind alle durch, beginnt eine neue gemischte Runde, ohne die
 * zuletzt genutzten fünf gleich wieder zu nehmen (auch nicht über die
 * Jahresgrenze). Innerhalb der Runde wird vorgezogen, was zum ersten
 * Abzeichen passt (Martinsfest → Laterne) oder zur Jahreszeit; der Rest kommt
 * später in derselben Runde.
 */
export function sternbilderFuer(blaetter: readonly PassBlatt[], saat: string): Sternbild[] {
	const ergebnis: Sternbild[] = [];
	let jahr: number | null = null;
	let beutel: Sternbild[] = [];
	let z = zufall(0);
	for (const blatt of blaetter) {
		if (blatt.jahr !== jahr) {
			jahr = blatt.jahr;
			z = zufall(hash(`${saat}-${jahr}`));
			beutel = gemischt(STERNBILDER, z);
		}
		const zuletzt = new Set(ergebnis.slice(-PAUSE).map((s) => s.id));
		if (!beutel.length) beutel = gemischt(STERNBILDER, z);
		// Gerade genutzte nach hinten, damit sie nicht gleich wiederkommen.
		const frisch = beutel.filter((s) => !zuletzt.has(s.id));
		const kandidaten = frisch.length ? frisch : beutel;
		const erstes = blatt.abzeichen[0];
		const zeit = erstes ? zeitVon(erstes.datum) : undefined;
		const wort = erstes ? `${erstes.motiv ?? ''} ${erstes.id} ${erstes.titel}`.toLowerCase() : '';
		const passtZeit = (s: Sternbild) => !s.zeit || !zeit || s.zeit.includes(zeit);
		// Der genaueste Treffer gewinnt („martin“ schlägt „fest“ bei Martinsfest).
		const treffer = (s: Sternbild) =>
			passtZeit(s)
				? Math.max(0, ...(s.anlass ?? []).filter((a) => wort.includes(a)).map((a) => a.length))
				: 0;
		let wahl = kandidaten.find(passtZeit) ?? kandidaten[0];
		let beste = 0;
		for (const k of kandidaten) {
			const t = treffer(k);
			if (t > beste) {
				beste = t;
				wahl = k;
			}
		}
		beutel.splice(beutel.indexOf(wahl), 1);
		ergebnis.push(wahl);
	}
	return ergebnis;
}

/*
 * Anordnung am Himmel: jedes Jungscharjahr eine eigene Gegend, das aktuelle
 * zuerst (links oben), dann absteigend. Innerhalb des Jahres stehen die Sternbilder
 * in zeitlicher Folge in Zeilen. Jedes Sternbild ist gleich groß, egal wie
 * viele es gibt: wenige ergeben einen kleinen Himmel, viele einen großen.
 */
export const ZELLE = { breite: 560, hoehe: 460 } as const;
const JAHR_ABSTAND = 300;
const JAHR_KOPF = 130;

export type HimmelZelle = { index: number; x: number; y: number };
export type HimmelJahr = { jahr: number; x: number; y: number; breite: number; hoehe: number };
export type Himmel = {
	zellen: HimmelZelle[];
	jahre: HimmelJahr[];
	breite: number;
	hoehe: number;
};

export function himmelAnordnen(blaetter: readonly PassBlatt[]): Himmel {
	const nachJahr = new Map<number, number[]>();
	blaetter.forEach((b, i) => {
		const liste = nachJahr.get(b.jahr);
		if (liste) liste.push(i);
		else nachJahr.set(b.jahr, [i]);
	});
	const jahreAbsteigend = [...nachJahr.keys()].sort((a, b) => b - a);
	// Größe jeder Jahresgegend (ungefähr quadratisch, etwas breiter als hoch).
	const bloecke = jahreAbsteigend.map((jahr) => {
		const liste = nachJahr.get(jahr)!;
		const spalten = Math.min(liste.length, Math.max(2, Math.ceil(Math.sqrt(liste.length * 1.4))));
		const zeilen = Math.ceil(liste.length / spalten);
		return {
			jahr,
			liste,
			spalten,
			breite: spalten * ZELLE.breite,
			hoehe: JAHR_KOPF + zeilen * ZELLE.hoehe
		};
	});
	/*
	 * Jahre wie Absätze: links oben das aktuelle, dann absteigend Zeile für
	 * Zeile, umbrochen bei einer Breite, die zusammen etwa ein Querformat ergibt.
	 */
	const flaeche = bloecke.reduce(
		(summe, b) => summe + (b.breite + JAHR_ABSTAND) * (b.hoehe + JAHR_ABSTAND),
		0
	);
	const zielBreite = Math.max(...bloecke.map((b) => b.breite), Math.sqrt(flaeche * 1.7), 0);
	const zellen: HimmelZelle[] = new Array(blaetter.length);
	const jahre: HimmelJahr[] = [];
	let x = 0;
	let y = 0;
	let zeilenHoehe = 0;
	let breite = 0;
	for (const b of bloecke) {
		if (x > 0 && x + b.breite > zielBreite) {
			x = 0;
			y += zeilenHoehe + JAHR_ABSTAND;
			zeilenHoehe = 0;
		}
		b.liste.forEach((index, k) => {
			zellen[index] = {
				index,
				x: x + (k % b.spalten) * ZELLE.breite,
				y: y + JAHR_KOPF + Math.floor(k / b.spalten) * ZELLE.hoehe
			};
		});
		jahre.push({ jahr: b.jahr, x, y, breite: b.breite, hoehe: b.hoehe });
		breite = Math.max(breite, x + b.breite);
		zeilenHoehe = Math.max(zeilenHoehe, b.hoehe);
		x += b.breite + JAHR_ABSTAND;
	}
	return { zellen, jahre, breite, hoehe: y + zeilenHoehe };
}

/** Lage eines Punkts eines Sternbilds in Weltkoordinaten (mit Rand in der Zelle). */
export function sternLage(zelle: HimmelZelle, p: Punkt): { x: number; y: number } {
	const rand = 70;
	return {
		x: zelle.x + rand + (p[0] / 100) * (ZELLE.breite - 2 * rand),
		y: zelle.y + rand * 0.7 + (p[1] / 100) * (ZELLE.hoehe - 2 * rand)
	};
}
