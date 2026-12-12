import type { Sternbild } from '#lib/pass/sternbilder.ts';

/*
 * Weitere Sternbilder (User 12.12.: „100 bis 300, damit es nicht so viele
 * gleiche gibt“). Kurzschrift: acht Punkte als „x y x y …“ (0–100, y nach
 * unten), Linien als Ketten „0-1-2 2-5“. Echte Sternbilder sind auf acht
 * Sterne vereinfacht; einige tragen Namen, die man aus Harry Potter kennt
 * (Draco, Sirius im Großen Hund, Andromeda, Bellatrix im Orion). Die
 * Fantasy-Figuren sind eigene Zeichnungen im Stil von Abenteuerspielen,
 * keine Nachbauten aus bestimmten Spielen.
 */
type Zusatz = Pick<Sternbild, 'zeit' | 'anlass'>;

function s(
	id: string,
	name: string,
	familie: Sternbild['familie'],
	punkte: string,
	ketten: string,
	zusatz: Zusatz = {}
): Sternbild {
	const z = punkte.trim().split(/\s+/).map(Number);
	const p = Array.from({ length: z.length / 2 }, (_, i) => [z[2 * i], z[2 * i + 1]] as const);
	const linien: Array<readonly [number, number]> = [];
	for (const kette of ketten.trim().split(/\s+/)) {
		const k = kette.split('-').map(Number);
		for (let i = 1; i < k.length; i++) linien.push([k[i - 1], k[i]]);
	}
	return { id, name, familie, punkte: p, linien, ...zusatz };
}

const WINTER = { zeit: ['winter'] } as const;
const FRUEHLING = { zeit: ['fruehling'] } as const;
const SOMMER = { zeit: ['sommer'] } as const;
const HERBST = { zeit: ['herbst'] } as const;

export const WEITERE_STERNBILDER: readonly Sternbild[] = [
	// --- Echte Sternbilder des Nacht- und Südhimmels ---
	s(
		'orion',
		'Orion',
		'himmel',
		'50 6 30 20 70 18 44 50 50 48 56 46 32 86 72 84',
		'1-0-2 1-3-4-5-2 3-6 5-7'
	),
	s(
		'grosser-wagen',
		'Großer Wagen',
		'himmel',
		'8 30 24 34 38 40 52 48 54 72 82 78 90 52 27 26',
		'0-1-2-3-4-5-6-3 1-7'
	),
	s(
		'kleiner-baer',
		'Kleiner Bär',
		'himmel',
		'8 18 24 28 38 40 52 52 72 50 84 68 66 74 90 88',
		'0-1-2-3-4-5-6-3 5-7'
	),
	s(
		'kassiopeia',
		'Kassiopeia',
		'himmel',
		'4 34 16 62 30 40 44 66 58 42 72 68 86 40 96 58',
		'0-1-2-3-4-5-6-7'
	),
	s(
		'schwan',
		'Schwan',
		'himmel',
		'50 4 50 30 50 56 50 94 26 26 6 42 76 28 94 46',
		'0-1-2-3 5-4-1-6-7'
	),
	s(
		'leier',
		'Leier',
		'himmel',
		'50 8 40 24 60 24 36 50 64 50 32 82 68 82 80 10',
		'0-1-2-0 1-3-5-6-4-2 3-4 0-7'
	),
	s(
		'adler',
		'Adler',
		'himmel',
		'50 42 42 32 58 52 18 20 82 66 30 72 70 14 50 92',
		'3-1-0-2-4 6-0-5 0-7'
	),
	s(
		'pegasus',
		'Pegasus',
		'himmel',
		'20 32 60 28 64 66 24 70 80 78 96 90 76 20 92 8',
		'0-1-2-3-0 2-4-5 1-6-7'
	),
	s(
		'andromeda',
		'Andromeda',
		'himmel',
		'6 72 26 60 46 48 66 38 88 26 40 30 60 16 28 84',
		'0-1-2-3-4 2-5-6 1-7'
	),
	s(
		'perseus',
		'Perseus',
		'himmel',
		'50 6 46 26 36 44 26 66 30 92 58 46 72 62 78 88',
		'0-1-2-3-4 1-5-6-7'
	),
	s(
		'fuhrmann',
		'Fuhrmann',
		'himmel',
		'50 6 84 28 76 72 26 72 16 28 64 14 90 84 30 92',
		'0-1-2-3-4-0 0-5 2-6 3-7'
	),
	s(
		'baerenhueter',
		'Bärenhüter',
		'himmel',
		'50 90 36 66 30 40 42 14 58 10 70 38 64 66 80 96',
		'0-1-2-3-4-5-6-0 0-7'
	),
	s(
		'herkules',
		'Herkules',
		'himmel',
		'36 34 64 30 68 58 34 60 14 10 86 8 16 92 88 90',
		'0-1-2-3-0 0-4 1-5 3-6 2-7'
	),
	s(
		'draco',
		'Drache (Draco)',
		'himmel',
		'80 10 94 22 78 32 60 44 40 40 28 58 44 76 72 88',
		'0-1-2-0 2-3-4-5-6-7'
	),
	s(
		'kepheus',
		'Kepheus',
		'himmel',
		'50 6 80 36 74 78 26 78 20 36 8 60 40 94 62 94',
		'0-1-2-3-4-0 1-4 4-5 3-6-7-2'
	),
	s(
		'kreuz-sueden',
		'Kreuz des Südens',
		'himmel',
		'50 4 50 92 18 44 82 40 62 62 94 60 98 82 34 96',
		'0-4-1 2-4-3 3-5-6 1-7'
	),
	s(
		'grosser-hund',
		'Großer Hund (Sirius)',
		'himmel',
		'30 22 18 8 44 10 36 46 56 62 82 92 46 88 24 70',
		'1-0-2 0-3-4-5 4-6 3-7'
	),
	s(
		'hase',
		'Hase',
		'himmel',
		'18 30 36 40 60 40 82 28 70 60 86 88 44 66 22 86',
		'0-1-2-3 2-4-5 1-6-7 6-4'
	),
	s(
		'delfin',
		'Delfin',
		'himmel',
		'40 30 56 22 66 40 48 48 36 66 26 88 82 12 18 58',
		'0-1-2-3-0 3-4-5 1-6 4-7'
	),
	s(
		'pfeil',
		'Pfeil',
		'himmel',
		'6 52 30 50 54 48 76 42 94 36 72 26 78 58 14 36',
		'0-1-2-3-4 3-5 3-6 0-7'
	),
	s(
		'noerdliche-krone',
		'Nördliche Krone',
		'himmel',
		'6 40 18 62 34 76 52 80 68 74 82 60 92 40 96 20',
		'0-1-2-3-4-5-6-7'
	),
	s(
		'walfisch',
		'Walfisch',
		'himmel',
		'80 20 94 34 86 50 70 40 50 56 26 50 10 70 34 88',
		'0-1-2-3-0 3-4-5-6-7-4'
	),
	s(
		'rabe',
		'Rabe',
		'himmel',
		'24 30 70 22 80 70 30 76 8 10 94 10 62 94 12 92',
		'0-1-2-3-0 0-4 1-5 2-6 3-7'
	),
	s(
		'schlangentraeger',
		'Schlangenträger',
		'himmel',
		'50 6 76 28 80 66 62 92 34 90 18 62 24 30 50 48',
		'0-1-2-3-4-5-6-0 0-7'
	),
	s(
		'wasserschlange',
		'Wasserschlange',
		'himmel',
		'6 20 14 8 24 22 36 42 52 34 66 52 80 48 96 72',
		'0-1-2-0 2-3-4-5-6-7'
	),
	s(
		'einhorn',
		'Einhorn',
		'himmel',
		'18 18 36 30 52 26 66 42 86 30 60 64 44 88 78 90',
		'0-1-2-3-4 3-5-6 5-7'
	),
	s('luchs', 'Luchs', 'himmel', '8 8 22 20 26 36 42 44 50 60 66 64 74 80 92 90', '0-1-2-3-4-5-6-7'),
	s(
		'giraffe',
		'Giraffe',
		'himmel',
		'30 6 34 30 40 54 60 60 84 56 86 92 62 92 16 12',
		'7-0-1-2-3-4-5 3-6'
	),
	s(
		'fuechschen',
		'Füchschen',
		'himmel',
		'8 42 28 34 50 42 70 30 92 36 62 62 38 66 18 60',
		'0-1-2-3-4 2-5 2-6-7'
	),
	s(
		'eidechse',
		'Eidechse',
		'himmel',
		'40 4 58 16 44 30 62 44 46 58 62 72 48 86 60 98',
		'0-1-2-3-4-5-6-7'
	),
	s(
		'dreieck',
		'Dreieck',
		'himmel',
		'10 80 50 10 90 72 30 45 70 41 50 76 50 52 96 94',
		'0-3-1-4-2-5-0 3-6-4 6-5 2-7'
	),
	s(
		'phoenix',
		'Phönix',
		'himmel',
		'50 10 30 34 70 34 8 42 92 42 50 56 36 92 64 92',
		'3-1-0-2-4 1-5-2 5-6 5-7'
	),
	s(
		'kranich',
		'Kranich',
		'himmel',
		'20 6 34 28 50 50 66 70 84 94 70 38 86 28 28 62',
		'0-1-2-3-4 2-5-6 2-7'
	),
	s(
		'pfau',
		'Pfau',
		'himmel',
		'50 92 50 58 26 32 40 14 60 14 74 32 86 54 14 54',
		'0-1-3 1-4 1-2-7 1-5-6'
	),
	s(
		'tukan',
		'Tukan',
		'himmel',
		'18 20 46 26 70 18 92 34 74 56 50 62 30 50 40 90',
		'0-1-2-3-4-5-6-1 5-7'
	),
	s(
		'paradiesvogel',
		'Paradiesvogel',
		'himmel',
		'8 52 30 42 50 46 64 30 82 12 70 56 88 72 54 76',
		'0-1-2-3-4 2-5-6 5-7'
	),
	s(
		'chamaeleon',
		'Chamäleon',
		'himmel',
		'10 42 30 30 56 32 80 42 70 64 44 66 24 58 94 68',
		'0-1-2-3-4-5-6-0 3-7'
	),
	s(
		'schwertfisch',
		'Schwertfisch',
		'himmel',
		'6 20 28 32 48 42 66 52 84 64 94 82 70 36 56 74',
		'0-1-2-3-4-5 2-6 3-7'
	),
	s(
		'fliegender-fisch',
		'Fliegender Fisch',
		'himmel',
		'8 52 30 46 50 52 72 44 94 28 82 64 40 24 44 74',
		'0-1-2-3-4 3-5 1-6 2-7'
	),
	s(
		'kiel',
		'Kiel des Schiffs',
		'himmel',
		'8 70 34 82 62 82 92 66 76 46 50 40 24 46 50 12',
		'0-1-2-3-4-5-6-0 5-7'
	),
	s(
		'segel',
		'Segel',
		'himmel',
		'18 82 50 88 86 74 70 40 56 8 40 44 8 58 56 54',
		'0-1-2-3-4-5-6-0 3-7-5'
	),
	s(
		'zentaur',
		'Zentaur',
		'himmel',
		'18 8 30 30 44 44 66 40 88 28 82 66 56 72 40 92',
		'0-1-2-3-4 3-5 2-6-7 6-5'
	),
	s(
		'wolf',
		'Wolf',
		'himmel',
		'30 8 40 30 30 50 50 60 70 44 86 62 60 88 18 82',
		'0-1-2-3-4-5 3-6 2-7'
	),
	s(
		'altar',
		'Altar',
		'himmel',
		'30 10 70 10 76 40 24 40 30 70 70 70 18 94 82 94',
		'0-1-2-3-0 3-4-5-2 4-6 5-7'
	),
	s(
		'becher',
		'Becher',
		'himmel',
		'18 20 82 20 70 50 30 50 50 62 50 82 32 94 68 94',
		'0-3-4-2-1 4-5 6-5-7'
	),
	s(
		'haar-berenike',
		'Haar der Berenike',
		'himmel',
		'20 10 60 14 82 40 40 40 30 72 70 66 50 92 92 92',
		'0-1-2-3-0 3-4-6-5-2 5-7'
	),
	s(
		'suedlicher-fisch',
		'Südlicher Fisch',
		'himmel',
		'50 20 76 26 92 44 80 64 54 72 30 64 12 46 26 28',
		'0-1-2-3-4-5-6-7-0'
	),
	s(
		'fernrohr',
		'Fernrohr',
		'himmel',
		'8 82 30 70 50 58 70 46 90 34 84 20 98 46 40 92',
		'0-1-2-3-4 5-4-6 1-7'
	),
	s(
		'mikroskop',
		'Mikroskop',
		'himmel',
		'40 6 40 40 30 60 20 82 60 82 70 60 56 40 82 96',
		'0-1-2-3-4-5-6-1 4-7'
	),
	s(
		'pendeluhr',
		'Pendeluhr',
		'himmel',
		'30 6 70 6 70 40 30 40 50 40 50 70 38 88 62 88',
		'0-1-2-4-3-0 4-5-6-7-5'
	),
	s(
		'zirkel',
		'Zirkel',
		'himmel',
		'50 6 50 20 36 50 22 80 14 96 64 50 78 80 86 96',
		'0-1-2-3-4 1-5-6-7 2-5'
	),
	s(
		'winkelmass',
		'Winkelmaß',
		'himmel',
		'10 8 10 38 10 68 10 94 36 94 62 94 90 94 32 72',
		'0-1-2-3-4-5-6 2-7-4'
	),
	s(
		'staffelei',
		'Staffelei',
		'himmel',
		'50 6 40 40 30 70 22 96 60 40 70 70 78 96 50 70',
		'0-1-2-3 0-4-5-6 1-4 2-7-5'
	),
	s(
		'kleiner-loewe',
		'Kleiner Löwe',
		'himmel',
		'14 60 34 40 56 34 76 46 88 66 64 72 40 76 24 86',
		'0-1-2-3-4-5-6-0 6-7'
	),
	s(
		'jagdhunde',
		'Jagdhunde',
		'himmel',
		'10 20 30 28 48 40 60 56 72 70 88 82 40 70 20 60',
		'0-1-2-3-4-5 3-6-7'
	),
	s(
		'schild-himmel',
		'Schild (Sobieski)',
		'himmel',
		'30 10 70 10 82 40 70 80 30 80 18 40 50 30 50 60',
		'0-1-2-3-4-5-0 6-7'
	),
	s(
		'fuellen',
		'Füllen',
		'himmel',
		'20 30 44 24 66 34 80 54 60 66 36 60 50 46 88 80',
		'0-1-2-3-4-5-0 6-2 3-7'
	),
	s(
		'bildhauer',
		'Bildhauer',
		'himmel',
		'20 80 34 56 50 40 66 30 82 40 76 64 60 76 40 92',
		'0-1-2-3-4-5-6-0 6-7'
	),
	s(
		'netz',
		'Netz',
		'himmel',
		'50 6 82 30 76 70 50 94 24 70 18 30 50 40 50 64',
		'0-1-2-3-4-5-0 6-7 0-6 7-3'
	),
	s(
		'hydrus',
		'Kleine Wasserschlange',
		'himmel',
		'14 14 40 22 66 18 84 36 70 58 46 66 30 84 56 92',
		'0-1-2-3-4-5-6-7'
	),
	s(
		'oktant',
		'Oktant',
		'himmel',
		'20 20 80 20 50 84 35 52 65 52 50 36 20 60 80 60',
		'0-1-2-0 3-4 5-3 5-4 6-3 7-4'
	),
	s(
		'pyxis',
		'Schiffskompass',
		'himmel',
		'50 6 50 30 50 54 50 80 30 66 70 66 24 92 76 92',
		'0-1-2-3 4-2-5 6-3-7'
	),
	s(
		'luftpumpe',
		'Luftpumpe',
		'himmel',
		'14 70 36 60 58 50 80 40 92 22 70 22 52 76 30 84',
		'0-1-2-3-4-5-3 2-6-7'
	),
	s(
		'mensa',
		'Tafelberg',
		'himmel',
		'6 78 24 46 44 36 64 36 84 46 94 78 50 60 30 88',
		'0-1-2-3-4-5 2-6-3 0-7'
	),
	s(
		'indianer',
		'Inder',
		'himmel',
		'50 6 40 30 60 30 50 54 34 74 66 74 26 96 74 96',
		'0-1-3-2-0 3-4-6 3-5-7'
	),
	s(
		'vulkan-ofen',
		'Chemischer Ofen',
		'himmel',
		'30 88 70 88 76 58 50 40 24 58 50 20 40 6 60 6',
		'0-1-2-3-4-0 3-5-6 5-7'
	),
	// --- Abenteuer: eigene Figuren im Stil von Fantasy-Spielen ---
	s(
		'krieger',
		'Krieger',
		'spiel',
		'50 6 40 24 60 24 50 46 24 40 80 40 36 92 64 92',
		'0-1-3-2-0 4-3-5 3-6 3-7'
	),
	s(
		'magier',
		'Magier',
		'spiel',
		'50 4 34 30 66 30 50 56 30 92 70 92 86 14 86 96',
		'0-1-2-0 1-3-2 3-4 3-5 6-7'
	),
	s(
		'spaeher',
		'Späher',
		'spiel',
		'30 10 46 22 62 16 50 44 30 60 70 58 40 92 80 84',
		'0-1-2 1-3 4-3-5 3-6 5-7'
	),
	s(
		'turm',
		'Turm',
		'spiel',
		'30 6 50 14 70 6 70 40 70 94 30 94 30 40 50 60',
		'0-1-2-3-4-5-6-0 6-3 7-5'
	),
	s(
		'ross',
		'Ross',
		'spiel',
		'84 12 70 30 52 40 24 40 12 60 20 92 46 92 64 62',
		'0-1-2-3-4-5 3-6 2-7-1'
	),
	s(
		'schlange',
		'Schlange',
		'spiel',
		'90 10 74 14 70 32 46 40 30 30 14 46 30 70 70 86',
		'0-1-2-3-4-5-6-7'
	),
	s(
		'zauberstab',
		'Zauberstab',
		'spiel',
		'10 92 30 74 50 56 70 38 86 22 76 10 98 14 92 32',
		'0-1-2-3-4 5-4-6 4-7'
	),
	s(
		'besen',
		'Besen',
		'spiel',
		'8 8 26 26 44 44 62 62 92 70 76 82 70 96 56 90',
		'0-1-2-3-4 3-5-6 3-7'
	),
	s(
		'zauberhut',
		'Zauberhut',
		'spiel',
		'56 6 46 30 38 56 10 80 90 80 70 56 60 30 50 70',
		'0-1-2-3-4-5-6-0 2-7-5'
	),
	s(
		'greif',
		'Greif',
		'spiel',
		'14 30 30 20 46 34 40 6 70 10 86 40 74 76 40 72',
		'0-1-2-3 2-4 2-5-6-7-2'
	),
	s(
		'amulett',
		'Amulett',
		'spiel',
		'30 6 50 18 70 6 50 40 30 62 50 92 70 62 50 64',
		'0-1-2 1-3 3-4-5-6-3 3-7'
	),
	s(
		'schatztruhe',
		'Schatztruhe',
		'spiel',
		'14 40 30 20 70 20 86 40 86 90 14 90 50 40 50 58',
		'0-1-2-3-4-5-0 0-6-3 6-7'
	),
	s(
		'schatzkarte',
		'Schatzkarte',
		'spiel',
		'10 10 90 10 90 90 10 90 30 30 70 70 70 30 30 70',
		'0-1-2-3-0 4-5 6-7'
	),
	s(
		'bogen',
		'Pfeil und Bogen',
		'spiel',
		'40 6 20 30 14 56 22 82 40 96 40 50 8 50 92 50',
		'0-1-2-3-4 0-5-4 6-5-7'
	),
	s(
		'axt',
		'Axt',
		'spiel',
		'50 6 50 30 50 60 50 94 30 16 76 14 82 40 30 40',
		'0-1-2-3 4-0-5-6-1-7-4'
	),
	s(
		'helm',
		'Helm',
		'spiel',
		'50 6 24 24 16 60 30 86 70 86 84 60 76 24 50 60',
		'0-1-2-3-4-5-6-0 0-7'
	),
	s(
		'burg',
		'Burg',
		'spiel',
		'10 92 10 40 30 40 30 60 70 60 70 40 90 40 90 92',
		'0-1-2-3-4-5-6-7-0'
	),
	s(
		'portal',
		'Portal',
		'spiel',
		'30 94 22 56 30 22 50 8 70 22 78 56 70 94 50 52',
		'0-1-2-3-4-5-6 3-7'
	),
	s(
		'mondsichel',
		'Mondsichel',
		'spiel',
		'60 6 34 16 18 40 20 68 40 88 66 94 40 64 40 34',
		'0-1-2-3-4-5-6-7-0'
	),
	s(
		'runenstein',
		'Runenstein',
		'spiel',
		'30 90 24 50 34 10 66 10 76 50 70 90 50 30 50 70',
		'0-1-2-3-4-5-0 6-7'
	),
	// --- Jungschar und Kinder ---
	s(
		'pik',
		'Pik-Karte',
		'jungschar',
		'50 6 22 40 18 62 44 62 50 94 56 62 82 62 78 40',
		'0-1-2-3-5-6-7-0 3-4-5',
		{ anlass: ['spiel', 'karte'] }
	),
	s(
		'karo',
		'Karo-Karte',
		'jungschar',
		'50 6 70 28 90 50 70 72 50 94 30 72 10 50 30 28',
		'0-1-2-3-4-5-6-7-0',
		{ anlass: ['spiel', 'karte'] }
	),
	s(
		'kreuz-karte',
		'Kreuz-Karte',
		'jungschar',
		'50 8 50 40 22 48 30 64 70 64 78 48 50 66 50 94',
		'0-1-2-3 1-5-4 1-6-7',
		{ anlass: ['spiel', 'karte'] }
	),
	s(
		'igel',
		'Igel',
		'jungschar',
		'10 70 20 40 40 22 62 24 82 40 92 66 70 80 30 80',
		'0-1-2-3-4-5-6-7-0',
		HERBST
	),
	s(
		'eichhoernchen',
		'Eichhörnchen',
		'jungschar',
		'20 30 30 18 40 40 40 70 60 84 80 60 84 28 64 16',
		'0-1-2-3-4-5-6-7',
		HERBST
	),
	s(
		'fuchs',
		'Fuchs',
		'jungschar',
		'20 10 36 30 52 10 44 48 70 60 92 54 84 78 40 80',
		'0-1-2 1-3-4-5-6-4 3-7'
	),
	s(
		'eule',
		'Eule',
		'jungschar',
		'30 10 70 10 80 40 70 80 30 80 20 40 40 36 60 36',
		'0-1-2-3-4-5-0 6-7'
	),
	s(
		'schnecke',
		'Schnecke',
		'jungschar',
		'50 50 60 40 66 56 50 70 32 56 40 28 70 22 92 80',
		'0-1-2-3-4-5-6 3-7',
		{ zeit: ['fruehling', 'sommer'] }
	),
	s(
		'biene',
		'Biene',
		'jungschar',
		'30 50 50 40 70 50 50 60 40 20 60 20 90 50 10 50',
		'0-1-2-3-0 1-4 1-5 2-6 0-7',
		{ zeit: ['fruehling', 'sommer'] }
	),
	s(
		'marienkaefer',
		'Marienkäfer',
		'jungschar',
		'50 10 30 30 20 60 40 90 60 90 80 60 70 30 50 50',
		'0-1-2-3-4-5-6-0 0-7',
		FRUEHLING
	),
	s(
		'pilz',
		'Pilz',
		'jungschar',
		'10 50 30 20 70 20 90 50 60 50 60 90 40 90 40 50',
		'0-1-2-3-4-5-6-7-0',
		HERBST
	),
	s(
		'apfel',
		'Apfel',
		'jungschar',
		'50 30 70 22 88 44 76 84 50 92 24 84 12 44 56 6',
		'0-1-2-3-4-5-6-0 0-7',
		HERBST
	),
	s(
		'kirsche',
		'Kirschen',
		'jungschar',
		'50 6 30 40 22 80 34 92 70 40 62 80 74 92 66 10',
		'0-1-2-3 0-4-5-6 0-7',
		SOMMER
	),
	s(
		'laubbaum',
		'Baum',
		'jungschar',
		'50 6 22 22 12 50 30 66 70 66 88 50 78 22 50 94',
		'0-1-2-3-4-5-6-0 3-7-4'
	),
	s(
		'haus',
		'Haus',
		'jungschar',
		'50 6 14 40 14 92 86 92 86 40 40 92 40 64 60 64',
		'0-1-2-5-3-4-0 1-4 5-6-7'
	),
	s(
		'kirche',
		'Kirche',
		'jungschar',
		'30 4 30 22 30 40 10 50 10 94 90 94 90 50 50 50',
		'0-1-2-3-4-5-6-7-2',
		{ anlass: ['messe', 'gottesdienst', 'kirche', 'mini'] }
	),
	s(
		'glocke',
		'Glocke',
		'jungschar',
		'50 6 34 20 28 50 10 78 90 78 72 50 66 20 50 92',
		'0-1-2-3-4-5-6-0 3-7-4',
		{ anlass: ['mini', 'messe', 'ostern'] }
	),
	s(
		'schluessel',
		'Schlüssel',
		'jungschar',
		'20 20 40 10 50 30 30 40 50 30 90 70 76 84 68 70',
		'0-1-2-3-0 2-4-5 6-7-5'
	),
	s(
		'brille',
		'Brille',
		'jungschar',
		'10 50 22 36 38 50 22 64 62 50 78 36 90 50 78 64',
		'0-1-2-3-0 2-4 4-5-6-7-4'
	),
	s(
		'fahrrad',
		'Fahrrad',
		'jungschar',
		'20 70 36 70 50 70 66 70 80 70 44 40 64 40 30 34',
		'0-1-2-3-4 1-5-2-6-3 5-7',
		{ anlass: ['rad', 'fahrrad'] }
	),
	s(
		'fussball',
		'Fußball',
		'jungschar',
		'50 10 84 34 74 80 26 80 16 34 50 36 64 56 36 56',
		'0-1-2-3-4-0 5-6-7-5',
		{ anlass: ['sport', 'fussball', 'ball', 'olympi'] }
	),
	s(
		'regenschirm',
		'Regenschirm',
		'jungschar',
		'50 6 18 30 8 50 92 50 82 30 50 50 50 86 40 94',
		'0-1-2-3-4-0 0-5-6-7'
	),
	s(
		'sonne',
		'Sonne',
		'jungschar',
		'50 50 50 10 78 22 90 50 78 78 50 90 22 78 10 50',
		'0-1 0-2 0-3 0-4 0-5 0-6 0-7',
		SOMMER
	),
	s(
		'wolke',
		'Wolke',
		'jungschar',
		'10 70 14 50 30 40 46 24 66 28 80 44 92 62 50 76',
		'0-1-2-3-4-5-6-7-0'
	),
	s(
		'blitz',
		'Blitz',
		'jungschar',
		'60 4 34 44 52 46 30 94 70 40 50 40 72 8 46 24',
		'0-7-1-2-3 2-4-5-6'
	),
	s(
		'anker',
		'Anker',
		'jungschar',
		'50 6 50 30 34 30 66 30 50 90 20 70 80 70 50 70',
		'0-1 2-1-3 1-7-4 5-4-6'
	),
	s(
		'leuchtturm',
		'Leuchtturm',
		'jungschar',
		'50 6 40 20 60 20 40 30 60 30 34 90 66 90 50 60',
		'0-1-2-0 1-3-4-2 3-5-6-4 5-7-6'
	),
	s(
		'segelboot',
		'Segelboot',
		'jungschar',
		'50 6 50 70 20 64 10 72 30 90 70 90 90 72 82 64',
		'0-1 0-2-1 3-4-5-6-3 1-7',
		SOMMER
	),
	s(
		'zug',
		'Zug',
		'jungschar',
		'10 40 30 40 30 70 10 70 54 50 54 70 78 50 78 70',
		'0-1-2-3-0 1-4-5-2 4-6-7-5'
	),
	s(
		'flugzeug',
		'Flugzeug',
		'jungschar',
		'50 4 50 40 10 50 90 50 50 74 34 92 66 92 50 92',
		'0-1-4-7 2-1-3 5-7-6'
	),
	s(
		'ballon',
		'Heißluftballon',
		'jungschar',
		'50 6 20 26 16 52 36 70 64 70 84 52 80 26 50 92',
		'0-1-2-3-4-5-6-0 3-7-4'
	),
	s(
		'eistuete',
		'Eistüte',
		'jungschar',
		'50 8 30 22 26 40 74 40 70 22 50 94 38 66 62 66',
		'0-1-2-3-4-0 2-6-5-7-3',
		SOMMER
	),
	s(
		'kuchen',
		'Kuchen',
		'jungschar',
		'10 50 90 50 90 90 10 90 30 50 30 30 70 50 70 30',
		'0-1-2-3-0 4-5 6-7',
		{ anlass: ['geburtstag', 'feier', 'fest'] }
	),
	s(
		'brezel',
		'Brezel',
		'jungschar',
		'50 40 30 20 10 46 30 80 70 80 90 46 70 20 50 64',
		'0-1-2-3-7-4-5-6-0 3-0-4'
	),
	s(
		'kreuz',
		'Kreuz',
		'jungschar',
		'50 6 50 30 50 60 50 94 20 30 80 30 36 94 64 94',
		'0-1-2-3 4-1-5 6-3-7',
		{ anlass: ['messe', 'gottesdienst', 'ostern', 'kreuzweg'] }
	),
	s(
		'kelch',
		'Kelch',
		'jungschar',
		'20 10 80 10 70 40 50 50 30 40 50 80 30 94 70 94',
		'0-1-2-3-4-0 3-5 6-5-7',
		{ anlass: ['mini', 'kommunion', 'messe'] }
	),
	s(
		'engel',
		'Engel',
		'jungschar',
		'50 10 50 30 20 20 10 50 80 20 90 50 30 90 70 90',
		'0-1 2-1-4 2-3-1-5-4 1-6-7-1',
		WINTER
	),
	s(
		'palmzweig',
		'Palmbuschen',
		'jungschar',
		'50 94 50 64 50 34 50 6 26 46 74 46 30 20 70 20',
		'0-1-2-3 1-4 1-5 2-6 2-7',
		{ zeit: ['fruehling'], anlass: ['palm', 'ostern'] }
	),
	s(
		'osterei',
		'Osterei',
		'jungschar',
		'50 6 76 26 86 60 70 90 30 90 14 60 24 26 50 52',
		'0-1-2-3-4-5-6-0 5-7-2',
		{ zeit: ['fruehling'], anlass: ['ostern'] }
	),
	s(
		'osterhase',
		'Osterhase',
		'jungschar',
		'30 6 40 30 56 6 50 30 46 50 26 76 70 76 50 94',
		'0-1-4 2-3-4 4-5-7-6-4',
		{ zeit: ['fruehling'], anlass: ['ostern'] }
	),
	s(
		'lamm',
		'Lamm',
		'jungschar',
		'14 30 30 40 50 36 72 40 86 56 74 70 30 70 20 92',
		'0-1-2-3-4-5-6-1 6-7',
		{ zeit: ['fruehling'], anlass: ['ostern'] }
	),
	s(
		'bischofsstab',
		'Bischofsstab',
		'jungschar',
		'50 94 50 60 50 30 60 10 80 14 84 32 70 40 40 70',
		'0-1-2-3-4-5-6 1-7',
		{ zeit: ['winter'], anlass: ['nikolaus'] }
	),
	s(
		'stiefel',
		'Nikolausstiefel',
		'jungschar',
		'30 10 60 10 60 60 90 74 86 92 30 92 30 50 60 34',
		'0-1-7-2-3-4-5-6-0',
		{ zeit: ['winter'], anlass: ['nikolaus'] }
	),
	s(
		'geschenk',
		'Geschenk',
		'jungschar',
		'14 40 86 40 86 92 14 92 50 40 50 92 30 18 70 18',
		'0-1-2-3-0 4-5 6-4-7',
		{ zeit: ['winter'], anlass: ['geburtstag', 'weihnacht'] }
	),
	s(
		'ratsche',
		'Ratsche',
		'jungschar',
		'20 30 80 30 80 60 20 60 50 60 50 94 10 20 90 20',
		'0-1-2-4-3-0 4-5 0-6 1-7',
		{ zeit: ['fruehling'], anlass: ['ratsch', 'ostern'] }
	),
	s(
		'fackel',
		'Fackel',
		'jungschar',
		'50 94 50 60 36 44 64 44 50 30 40 14 56 6 62 24',
		'0-1-2-4-3-1 4-5-6-7-4',
		{ anlass: ['nachtwanderung', 'fackel'] }
	),
	s(
		'kanu',
		'Kanu',
		'jungschar',
		'6 50 30 66 70 66 94 50 50 62 50 20 30 90 70 10',
		'0-1-2-3 1-4-2 4-5 6-4-7',
		SOMMER
	),
	s(
		'angel',
		'Angel',
		'jungschar',
		'10 94 30 70 50 46 70 20 90 6 90 50 84 66 92 70',
		'0-1-2-3-4-5-6-7'
	),
	s(
		'schlitten',
		'Schlitten',
		'jungschar',
		'6 70 20 84 80 84 94 70 20 60 70 60 30 84 60 84',
		'0-1-6-7-2-3 4-5 4-6 5-7',
		WINTER
	),
	s(
		'muetze',
		'Pudelmütze',
		'jungschar',
		'50 6 50 20 26 40 18 70 82 70 74 40 18 86 82 86',
		'0-1-2-3-4-5-1 3-6-7-4',
		WINTER
	),
	s(
		'pinguin',
		'Pinguin',
		'jungschar',
		'50 6 36 24 64 24 30 60 70 60 36 92 64 92 50 50',
		'0-1-3-5-6-4-2-0 1-7-2',
		WINTER
	),
	s(
		'dino',
		'Dino',
		'jungschar',
		'86 10 70 20 60 40 40 46 10 60 30 70 50 92 66 70',
		'0-1-2-3-4-5-3 5-6 2-7'
	),
	s(
		'katze',
		'Katze',
		'jungschar',
		'30 6 38 22 54 22 62 6 70 40 60 88 30 88 20 60',
		'0-1-2-3-4-5-6-7-1'
	),
	s(
		'hund',
		'Hund',
		'jungschar',
		'20 20 36 30 60 30 80 34 92 60 78 92 34 92 10 40',
		'0-1-2-3-4-5 2-6 0-7-1'
	),
	s(
		'pferd',
		'Pferd',
		'jungschar',
		'82 10 70 30 50 40 20 40 12 70 30 92 60 92 64 60',
		'0-1-2-3-4-5 3-7-6 2-7'
	),
	s(
		'schildkroete',
		'Schildkröte',
		'jungschar',
		'10 60 30 40 60 34 82 46 90 64 70 70 40 72 94 40',
		'0-1-2-3-4-5-6-0 3-7',
		SOMMER
	),
	s(
		'wal',
		'Wal',
		'jungschar',
		'6 50 20 30 56 26 80 40 92 22 96 52 70 70 30 70',
		'0-1-2-3-4-5-3-6-7-0',
		SOMMER
	),
	s(
		'krake',
		'Krake',
		'jungschar',
		'50 8 30 26 70 26 50 50 20 80 40 92 60 92 80 80',
		'0-1-3-2-0 3-4 3-5 3-6 3-7'
	),
	s(
		'ritterburg',
		'Ritterburg',
		'jungschar',
		'20 94 20 30 36 20 50 34 64 20 80 30 80 94 50 70',
		'0-1-2-3-4-5-6-7-0',
		{ anlass: ['burg', 'ritter'] }
	),
	s(
		'hut',
		'Wanderhut',
		'jungschar',
		'6 70 30 62 34 30 50 24 66 30 70 62 94 70 80 40',
		'0-1-2-3-4-5-6 4-7',
		{ anlass: ['wander'] }
	),
	s(
		'baumhaus',
		'Baumhaus',
		'jungschar',
		'50 94 50 60 30 60 30 36 50 20 70 36 70 60 90 70',
		'0-1-2-3-4-5-6-1 6-7'
	),
	s(
		'zeltlager',
		'Zeltlager',
		'jungschar',
		'6 90 24 60 42 90 58 90 76 56 94 90 24 40 76 36',
		'0-1-2 3-4-5 1-6 4-7',
		{ zeit: ['sommer'], anlass: ['lager'] }
	),
	s(
		'wegweiser',
		'Wegweiser',
		'jungschar',
		'50 94 50 60 50 30 50 10 80 20 90 30 20 44 10 54',
		'0-1-2-3 3-4-5-2 1-6-7',
		{ anlass: ['wander', 'rallye'] }
	),
	s(
		'lupe',
		'Lupe',
		'jungschar',
		'40 10 64 22 70 44 58 64 34 66 18 44 24 22 92 94',
		'0-1-2-3-4-5-6-0 3-7',
		{ anlass: ['rallye', 'detektiv', 'forsch'] }
	),
	s(
		'trommel',
		'Trommel',
		'jungschar',
		'14 30 50 20 86 30 86 70 50 80 14 70 30 6 70 6',
		'0-1-2-3-4-5-0 6-1-7',
		{ anlass: ['musik', 'sing'] }
	),
	s(
		'notenschluessel',
		'Note',
		'jungschar',
		'60 6 60 30 60 56 60 76 44 90 28 80 40 66 84 18',
		'0-1-2-3-4-5-6-3 0-7',
		{ anlass: ['musik', 'sing', 'chor'] }
	)
];
