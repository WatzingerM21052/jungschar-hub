/**
 * Welche Szene auf dem Bild eines Rituals, einer Gruppenstunde oder einer
 * Spielgeschichte zu sehen ist (24.12.). Bilder: `static/bilder/spiele/<szene>.svg`
 * aus `tools/bildwelt/spielszenen.mjs`, gemeinsam mit den Spielen.
 *
 * Reihenfolge: feste Zuordnung, Anlass, Stichwort in Titel und Kurztext,
 * zuletzt die Art. Selbst angelegte Ideen bekommen so auch ein passendes Bild.
 */
import type { Spielszene } from '#lib/spielszene.ts';

/** Szenen, die es zusätzlich zu den Spielszenen gibt. */
export const IDEENSZENEN = [
	'lied',
	'wolle',
	'steine',
	'basteln',
	'ernte',
	'martin',
	'advent',
	'nikolaus',
	'krippe',
	'sternsingen',
	'fasching',
	'brot',
	'palmbuschen',
	'ostern',
	'wind',
	'danke',
	'ferien',
	'schnee',
	'lichter',
	'rechte',
	'lager',
	'zirkus',
	'ritter',
	'piraten',
	'weltraum',
	'sternwarte',
	'tauchen',
	'detektiv',
	'zeitmaschine',
	'dschungel',
	'markt',
	'post',
	'arche',
	'forscher'
] as const;
export type Szene = Spielszene | (typeof IDEENSZENEN)[number];

const FEST_NACH_SZENE: Partial<Record<Szene, string>> = {
	// Rituale und Impulse
	ruhig: 'ri-kerze-an ri-kerze-aus ri-stille-minute ri-atemzuege ri-ankommen-tuch sp-ruhig',
	lied: 'ri-begruessungslied ri-schlusslied',
	wolle: 'ri-wollnetz gs-zusammenhalt',
	steine: 'ri-erzaehlstein ri-danke-steine ba-steine',
	kreis:
		'ri-namenswelle ri-klatschkreis ri-haendedruck ri-segenskreis ri-stockkreis ri-abschiedsklatsch sp-kooperation',
	ball: 'ri-gute-wuensche-ball',
	reden:
		'ri-wetterbericht ri-frage-des-tages ri-satz-zum-mitnehmen ri-hoch-und-tief gs-freundschaft gs-pfingsten-sprachen sp-kennenlernen-drinnen',
	gruppe:
		'ri-blitzlicht ri-gruppenruf im-start im-start-zwei gs-wir-sind-neu sp-kennenlernen-draussen',
	zeichnen: 'ri-stempel ba-masken',
	feuer: 'ri-funken-zum-himmel im-pfingsten gs-lagerfeuer sg-leuchtfeuer',
	// Gruppenstunden
	natur: 'gs-herbstwald gs-fruehling gs-schoepfung im-sommer',
	wasser: 'gs-sommer-wasser',
	fangen: 'sp-herbst-draussen sp-gelaende sp-kaelte',
	seil: 'sp-sturm-drinnen',
	karten: 'sp-regentag',
	nacht: 'sp-nachtspiele sg-gluehwuermchenfest sg-unterschriften',
	brot: 'gs-waerme-teilen gs-fastenzeit gs-fastenzeit-weniger im-fastenzeit',
	basteln:
		'ba-laterne ba-sterne ba-kronen ba-osterkerze ba-wimpel ba-schneeflocken ba-sonnenfaenger ba-blaetterlichter',
	advent: 'ba-adventkranz',
	arche: 'gs-noah',
	schnee: 'sp-schnee',
	ritter: 'gs-maerchenland sg-ritterburg',
	dschungel: 'gs-safari sg-dschungel',
	forscher: 'gs-forscher',
	detektiv: 'gs-krimi sg-detektiv sg-waldspuren',
	krippe: 'gs-advent-4 sg-betlehem',
	// Spielgeschichten
	zirkus: 'sg-zirkus sg-faschingszirkus',
	tauchen: 'sg-tauchfahrt',
	weltraum: 'sg-mondbasis',
	zeitmaschine: 'sg-zeitmaschine sg-rettung-zukunft',
	piraten: 'sg-piratenschatz sg-ferieninsel',
	ernte: 'sg-erntefest',
	sternsingen: 'sg-kamel-fridolin',
	wind: 'sg-windmuehle',
	sternwarte: 'sg-sternwarte',
	markt: 'sg-gildenmarkt',
	post: 'sg-pfarrhof-post'
};
export const FEST = new Map<string, Szene>(
	Object.entries(FEST_NACH_SZENE).flatMap(([szene, ids]) =>
		ids.split(' ').map((id): [string, Szene] => [id, szene as Szene])
	)
);

const NACH_ANLASS: Record<string, Szene> = {
	jungscharstart: 'gruppe',
	erntedank: 'ernte',
	allerheiligen: 'lichter',
	kinderrechte: 'rechte',
	martin: 'martin',
	advent: 'advent',
	'advent-1': 'advent',
	'advent-2': 'advent',
	'advent-3': 'advent',
	'advent-4': 'advent',
	nikolaus: 'nikolaus',
	weihnachten: 'krippe',
	sternsingen: 'sternsingen',
	fasching: 'fasching',
	fastenzeit: 'brot',
	karwoche: 'palmbuschen',
	ostern: 'ostern',
	pfingsten: 'wind',
	muttertag: 'danke',
	ferienbeginn: 'ferien',
	lager: 'lager'
};

const STICHWORT: [RegExp, Szene][] = [
	[/zirkus|clown|manege/, 'zirkus'],
	[/pirat|schatz|insel/, 'piraten'],
	[/ritter|burg|märchen|drache/, 'ritter'],
	[/weltall|weltraum|mond|rakete|planet/, 'weltraum'],
	[/detektiv|krimi|spur|dieb/, 'detektiv'],
	[/dschungel|safari|urwald/, 'dschungel'],
	[/tauch|unterwasser|meer/, 'tauchen'],
	[/arche|noah/, 'arche'],
	[/experiment|forsch|labor/, 'forscher'],
	[/schnee/, 'schnee'],
	[/lagerfeuer|feuer/, 'feuer'],
	[/bastel|falten|schneiden/, 'basteln'],
	[/lied|sing/, 'lied'],
	[/kerze|stille|ruhig/, 'ruhig'],
	[/stein/, 'steine'],
	[/markt/, 'markt'],
	[/brief|post\b/, 'post'],
	[/wasser/, 'wasser'],
	[/wald|natur|blätter/, 'natur'],
	[/dank/, 'danke'],
	[/kreis/, 'kreis']
];

const NACH_ART: Record<string, Szene> = {
	basteln: 'basteln',
	ritual: 'kreis',
	impuls: 'ruhig',
	posten: 'suchen',
	reise: 'theater'
};

export function ideenszene(idee: {
	id: string;
	art: string;
	anlass?: string;
	titel?: string;
	kurz?: string;
	abends?: boolean;
}): Szene {
	const fest = FEST.get(idee.id);
	if (fest) return fest;
	if (idee.art === 'basteln') return 'basteln';
	const anlass = idee.anlass && NACH_ANLASS[idee.anlass];
	if (anlass) return anlass;
	const text = `${idee.titel ?? ''} ${idee.kurz ?? ''}`.toLowerCase();
	const treffer = STICHWORT.find(([muster]) => muster.test(text))?.[1];
	if (treffer) return treffer;
	if (idee.abends) return 'nacht';
	return NACH_ART[idee.art] ?? 'gruppe';
}
