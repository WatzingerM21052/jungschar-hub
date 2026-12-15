/*
 * Materialkiste (Block D, 15.12.2026): Was eine Gruppe im Schrank hat.
 *
 * Materiallisten sind freier Text („Drei Wäscheklammern pro Kind“,
 * „Eine Kerze (oder LED-Kerze)“). Ein von Hand gepflegter Katalog ordnet
 * Zeilen Begriffen zu, ganze Wörter statt Wortteilen, damit „Ball“ nicht
 * „Luftballon“ trifft. Zeilen ohne Begriff („Trinkwasser“, „Vorbereitete
 * Sätze“) bekommen bewusst kein Kennzeichen: Rot nur, wo wirklich etwas
 * fehlt, das man in eine Kiste legen kann.
 */

export type MaterialBegriff = {
	id: string;
	/** So steht er in der Kiste. */
	name: string;
	/** Ganze Wörter oder Wortfolgen, klein geschrieben, alle Formen ausgeschrieben. */
	woerter: readonly string[];
};

export const MATERIAL_KATALOG: readonly MaterialBegriff[] = [
	{
		id: 'ball',
		name: 'Bälle',
		woerter: ['ball', 'bälle', 'softball', 'schaumstoffball', 'tennisbälle', 'tischtennisbälle']
	},
	{ id: 'luftballon', name: 'Luftballons', woerter: ['luftballon', 'luftballons'] },
	{ id: 'seil', name: 'Seile', woerter: ['seil', 'seile'] },
	{ id: 'schnur', name: 'Schnur', woerter: ['schnur', 'schnüre', 'faden', 'knüpfgarn'] },
	{ id: 'absperrband', name: 'Absperrband', woerter: ['absperrband'] },
	{ id: 'draht', name: 'Draht', woerter: ['draht', 'bindedraht'] },
	{ id: 'klebeband', name: 'Klebeband', woerter: ['klebeband', 'klebestreifen'] },
	{ id: 'malerkrepp', name: 'Malerkrepp', woerter: ['malerkrepp'] },
	{ id: 'reifen', name: 'Reifen', woerter: ['reifen', 'gymnastikreifen'] },
	{ id: 'decke', name: 'Decken', woerter: ['decke', 'decken'] },
	{ id: 'tuch', name: 'Tücher', woerter: ['tuch', 'tücher', 'halstuch'] },
	{ id: 'schwungtuch', name: 'Schwungtuch', woerter: ['schwungtuch'] },
	{ id: 'augenbinde', name: 'Augenbinden', woerter: ['augenbinde', 'augenbinden'] },
	{ id: 'musikbox', name: 'Musikbox', woerter: ['musikbox', 'lautsprecher'] },
	{ id: 'stoppuhr', name: 'Stoppuhr', woerter: ['stoppuhr', 'sanduhr'] },
	{ id: 'taschenlampe', name: 'Taschenlampen', woerter: ['taschenlampe', 'taschenlampen'] },
	{ id: 'led', name: 'LED-Lichter', woerter: ['led', 'lichterkette'] },
	{
		id: 'knicklicht',
		name: 'Knicklichter',
		woerter: ['knicklicht', 'knicklichter', 'leuchtstab', 'leuchtstäbe']
	},
	{ id: 'kerze', name: 'Kerzen', woerter: ['kerze', 'kerzen', 'teelicht', 'teelichter'] },
	{ id: 'laterne', name: 'Laternen', woerter: ['laterne', 'laternen'] },
	{ id: 'stifte', name: 'Stifte', woerter: ['stift', 'stifte', 'filzstifte', 'buntstifte'] },
	{ id: 'papier', name: 'Papier', woerter: ['papier', 'blatt', 'a4'] },
	{
		id: 'bastelpapier',
		name: 'Bastelpapier',
		woerter: [
			'tonpapier',
			'seidenpapier',
			'transparentpapier',
			'faltpapier',
			'goldkarton',
			'buntes papier'
		]
	},
	{ id: 'packpapier', name: 'Packpapier', woerter: ['packpapier'] },
	{ id: 'plakat', name: 'Plakate', woerter: ['plakat', 'plakate'] },
	{ id: 'schere', name: 'Scheren', woerter: ['schere', 'scheren'] },
	{ id: 'kleber', name: 'Kleber', woerter: ['kleber', 'klebstoff', 'kleister'] },
	{ id: 'pinsel', name: 'Pinsel', woerter: ['pinsel'] },
	{
		id: 'farben',
		name: 'Farben',
		woerter: [
			'farben',
			'acrylfarben',
			'wasserfarben',
			'wachsmalkreiden',
			'acrylstifte',
			'stoffmalfarben',
			'eierfarben'
		]
	},
	{ id: 'kreide', name: 'Kreide', woerter: ['kreide', 'straßenkreide'] },
	{ id: 'wolle', name: 'Wolle', woerter: ['wolle', 'wollknäuel'] },
	{ id: 'becher', name: 'Becher', woerter: ['becher', 'pappbecher', 'plastikbecher'] },
	{ id: 'kuebel', name: 'Kübel', woerter: ['kübel'] },
	{ id: 'wuerfel', name: 'Würfel', woerter: ['würfel'] },
	{ id: 'stempel', name: 'Stempel', woerter: ['stempel', 'stempelkissen'] },
	{ id: 'sticker', name: 'Sticker', woerter: ['sticker', 'sternsticker', 'klebepunkte'] },
	{ id: 'klebezettel', name: 'Klebezettel', woerter: ['klebezettel'] },
	{
		id: 'verkleidung',
		name: 'Verkleidungskiste',
		woerter: ['verkleidungskiste', 'verkleidung', 'verkleidungen', 'verkleidungsstücke']
	},
	{ id: 'pfeife', name: 'Pfeife', woerter: ['pfeife'] },
	{ id: 'trommel', name: 'Trommel', woerter: ['trommel'] },
	{ id: 'liederbuch', name: 'Liederbücher', woerter: ['liederbuch', 'liederbücher'] },
	{ id: 'erste-hilfe', name: 'Erste-Hilfe-Tasche', woerter: ['erste hilfe tasche'] },
	{ id: 'kompass', name: 'Kompasse', woerter: ['kompass', 'kompasse'] },
	{ id: 'lupe', name: 'Lupen', woerter: ['lupe', 'lupen'] },
	{ id: 'massband', name: 'Maßband', woerter: ['maßband'] },
	{ id: 'waescheklammer', name: 'Wäscheklammern', woerter: ['wäscheklammer', 'wäscheklammern'] },
	{ id: 'murmeln', name: 'Murmeln', woerter: ['murmel', 'murmeln'] },
	{
		id: 'spielkarten',
		name: 'Spielkarten',
		woerter: ['spielkarten', 'rummikarten', 'rummykarten']
	},
	{ id: 'memory', name: 'Memorykarten', woerter: ['memorykarten'] },
	{ id: 'tacker', name: 'Tacker', woerter: ['tacker'] },
	{ id: 'sack', name: 'Jutesäcke', woerter: ['jutesack', 'jutesäcke', 'säcke'] },
	{
		id: 'saeckchen',
		name: 'Stoffsäckchen',
		woerter: ['stoffsäckchen', 'stoffsackerl', 'säckchen']
	},
	{ id: 'korb', name: 'Körbe', woerter: ['korb', 'körbe', 'körbchen'] },
	{ id: 'schatzkiste', name: 'Schatzkiste', woerter: ['schatzkiste'] },
	{ id: 'kegel', name: 'Kegel', woerter: ['kegel'] },
	{ id: 'wikingerschach', name: 'Wikingerschach', woerter: ['wikingerschach'] },
	{
		id: 'markierung',
		name: 'Markierungshütchen',
		woerter: ['markierung', 'markierungen', 'markierungshütchen', 'hütchen', 'wendemarken']
	},
	{ id: 'thermoskanne', name: 'Thermoskannen', woerter: ['thermoskanne', 'thermoskannen'] },
	{
		id: 'sitzunterlage',
		name: 'Sitzunterlagen',
		woerter: ['sitzunterlage', 'sitzunterlagen', 'sitzkissen']
	},
	{ id: 'klemmbrett', name: 'Klemmbretter', woerter: ['klemmbrett', 'klemmbretter'] },
	{ id: 'namensschild', name: 'Namensschilder', woerter: ['namensschild', 'namensschilder'] }
];

/** Was eine Gruppe zu Beginn der Demo im Schrank hat. */
/** Schlüssel der gemeinsamen Kiste der ganzen Pfarre (User 15.12.). */
export const PFARR_KISTE = 'pfarre';

export const START_KISTE: readonly string[] = [
	'ball',
	'seil',
	'schnur',
	'tuch',
	'augenbinde',
	'decke',
	'schwungtuch',
	'stifte',
	'papier',
	'schere',
	'kleber',
	'kreide',
	'klebeband',
	'reifen',
	'musikbox',
	'stoppuhr',
	'taschenlampe',
	'kerze',
	'wolle',
	'becher',
	'wuerfel',
	'markierung',
	'erste-hilfe',
	'plakat',
	'farben',
	'pinsel'
];

/** Klein, ohne Satzzeichen, Bindestriche als Leerraum: „LED-Kerzen“ → „led kerzen“. */
function woerterVon(text: string): string[] {
	return text
		.toLocaleLowerCase('de')
		.split(/[^\p{L}\p{N}]+/u)
		.filter(Boolean);
}

function enthaelt(zeile: readonly string[], folge: readonly string[]): boolean {
	for (let i = 0; i + folge.length <= zeile.length; i++)
		if (folge.every((w, j) => zeile[i + j] === w)) return true;
	return false;
}

/** Eigene Dinge in der Kiste (nicht im Katalog) beginnen mit `eigen:`. */
export const EIGEN = 'eigen:';
export const eigenesDing = (name: string) => `${EIGEN}${name.trim()}`;

/** Anzeigename eines Kisten-Eintrags. */
export function dingName(id: string): string {
	if (id.startsWith(EIGEN)) return id.slice(EIGEN.length);
	return MATERIAL_KATALOG.find((b) => b.id === id)?.name ?? id;
}

/** Welche Katalog-Begriffe (und eigenen Dinge der Kiste) in einer Zeile vorkommen. */
export function begriffeIn(zeile: string, kiste: readonly string[] = []): string[] {
	const w = woerterVon(zeile);
	const treffer = MATERIAL_KATALOG.filter((b) =>
		b.woerter.some((x) => enthaelt(w, woerterVon(x)))
	).map((b) => b.id);
	for (const id of kiste)
		if (id.startsWith(EIGEN)) {
			const folge = woerterVon(id.slice(EIGEN.length));
			if (folge.length && enthaelt(w, folge) && !treffer.includes(id)) treffer.push(id);
		}
	return treffer;
}

export type MaterialStatus =
	{ art: 'haben'; begriffe: string[] } | { art: 'fehlt'; fehlt: string[] } | { art: 'unbekannt' };

/**
 * Hat die Gruppe, was die Zeile braucht? Steht „oder“ darin, reicht eins
 * („Eine Kerze (oder LED-Kerze)“), sonst braucht es alle („Papier und Stifte“).
 */
export function materialStatus(zeile: string, kiste: readonly string[]): MaterialStatus {
	const begriffe = begriffeIn(zeile, kiste);
	if (begriffe.length === 0) return { art: 'unbekannt' };
	const fehlt = begriffe.filter((b) => !kiste.includes(b));
	const oder = woerterVon(zeile).includes('oder');
	if (fehlt.length === 0 || (oder && fehlt.length < begriffe.length))
		return { art: 'haben', begriffe };
	return { art: 'fehlt', fehlt };
}
