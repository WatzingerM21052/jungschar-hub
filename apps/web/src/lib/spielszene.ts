/**
 * Welche Kindergruppe auf dem Bild eines Spiels zu sehen ist (24.12.).
 * Bilder: `static/bilder/spiele/<szene>.svg` aus `tools/bildwelt/spielszenen.mjs`.
 *
 * Reihenfolge: feste Zuordnung, dann das gewählte `motiv`, dann Stichwörter in
 * Titel und Kurztext. Passt nichts eindeutig, kommt die neutrale Gruppe: Ein
 * falsches Bild wäre schlechter als ein allgemeines.
 */
import type { Spiel } from '#lib/demo/spiele.ts';

export const SPIELSZENEN = [
	'fangen',
	'staffel',
	'kreis',
	'sessel',
	'ball',
	'zielen',
	'zeichnen',
	'karten',
	'suchen',
	'blind',
	'wasser',
	'theater',
	'bauen',
	'seil',
	'ruhig',
	'reden',
	'raten',
	'tanz',
	'ballon',
	'natur',
	'nacht',
	'feuer',
	'gruppe'
] as const;
export type Spielszene = (typeof SPIELSZENEN)[number];

/** Spiele, bei denen Motiv oder Stichwort in die Irre führen. */
const FEST_NACH_SZENE: Partial<Record<Spielszene, string>> = {
	fangen:
		'fischer kaiser-wie-weit evolution chinesische-mauer tuchklau capture-the-gift fuchs-im-huehnerstall schmuggler wegelagerer glucke-und-habicht baeumchen-wechsel-dich atomspiel fette-beute dinosaurier-eier hase-und-jaeger gelaende-stratego feuer-wasser-blitz ampelspiel flip-flop',
	kreis:
		'gordischer-knoten thai-schrei i-say-yeah hannes-knopffabrik haende-hoch alle-die gruppenjonglage reifen-weitergeben zauberstab-senken bis-zwanzig-zaehlen ninja wasserbecher-kreis zwiebelkreis kugellager-gespraech eichhoernchen-vorrat namensschlange kreisjagd',
	reden:
		'verbotene-woerter ja-und experten-interview fuenf-dinge-insel sprachenwirrwarr lieber-dies-oder-das zwei-wahrheiten-eine-luege gemeinsamkeiten-finden kettenreim teekesselchen der-ahnungslose woerter-einfangen dorf-und-woelfe blitzdebatte werte-versteigerung planspiel-fest',
	raten:
		'tatort-pfarrsaal raetselkrimi heiligen-steckbriefe erntedank-kim fuehlsaeckchen nikolaus-sackerl bild-aufdecken code-spiel schatztruhe-knacken summ-raten spiegel doppelagent bieterrunde',
	suchen:
		'chaosspiel alles-banane stationenlauf kreidepfeile zahlenfeld lebende-landkarte spuren-im-schnee schatzkarte-zeichnen wiesen-abc',
	staffel:
		'fluss-ueberqueren inselspringen kutschenfahrt schrittwechsel regenwetter-olympiade pustefussball',
	karten:
		'buchstabensuppe staebchen-wettbewerb strohhalm-transport tisch-curling schnippfussball marktplatz-boerse erntedank-marktstand jenga-fragen eierpecken',
	natur:
		'waldmarkt siedler-im-wald natur-farbpalette riesen-mikado blaetter-memory murmelbahn-im-sand laubhaufen-schatz baumwechsel wolkenkino wegzaehler',
	bauen: 'funkstille hoehle-bauen eier-challenge kugelbahn-aus-rinnen',
	zeichnen: 'bild-diktat segensbaender engerl-bengerl montagsmaler',
	ball: 'drei-baelle-taktik wasserbomben-ueber-die-decke zeitungshockey',
	zielen: 'papierflieger zapfenziel spritzpistolen-zielschiessen',
	tanz: 'stopptanz dackel-waldemar',
	seil: 'spinnennetz',
	gruppe:
		'pinguinspiel schneesturm-sonne-dornenbusch lebendes-leiterspiel verschiebespiel im-tierstall pferderennen schneefiguren aufstand geburtstagsreihe pizza-ruecken fotostory-handy mond-und-satellit'
};
export const FEST = new Map<string, Spielszene>(
	Object.entries(FEST_NACH_SZENE).flatMap(([szene, ids]) =>
		ids.split(' ').map((id): [string, Spielszene] => [id, szene as Spielszene])
	)
);

/** Von eindeutig zu allgemein: Der erste Treffer gilt. */
const STICHWORT: [RegExp, Spielszene][] = [
	[/lagerfeuer|feuerkreis/, 'feuer'],
	[/ballon/, 'ballon'],
	[/verbundenen augen|blind|topfschlagen/, 'blind'],
	[/tauziehen|karotten ziehen|springseil|gummitwist|seil\b/, 'seil'],
	[/wasser(?!, blitz|flaschen)|schwamm|spritz|floß|schiffchen|staudamm|goldwäscher/, 'wasser'],
	[/pantomime|theater|vorspiel|standbild|märchen|krippenspiel|werbespot|statue|denkmal/, 'theater'],
	[/musik|tanz|rhythm|summ|lieder|polonaise|percussion/, 'tanz'],
	[/kerze|stille\b|still sitzen|ruhiges? (kreis|abschluss)|fantasiereise|ton lauschen/, 'ruhig'],
	[/staffel|parcours|sackhüpfen|wettlauf|rennen|beinlauf|hüpf/, 'staffel'],
	[
		/zielwurf|zielstein|kegel|dosen|ringe über|weitwurf|wikinger|boccia|frisbee|curling|umwerfen/,
		'zielen'
	],
	[/ball(?!en)|bälle/, 'ball'],
	[/zeichn|malen|malt/, 'zeichnen'],
	[/memory|karten|würfel|puzzle|brettspiel|tisch\b/, 'karten'],
	[/fang|jag(d|t)|flieh|räuber|anschleich|erobern|fahne/, 'fangen'],
	[/versteck|such|schatz|rallye|spur|fährte|posten|hinweis|detektiv|finden/, 'suchen'],
	[/blätter|zapfen|moos|natur|steine\b/, 'natur'],
	[/bauen|turm|bau\b/, 'bauen'],
	[/errat|rätsel|raten|frage|quiz|herausfinden/, 'raten'],
	[/gespräch|erzähl|geschichte|reden|streiten/, 'reden'],
	[/kreis/, 'kreis']
];

export function spielszene(
	spiel: Pick<Spiel, 'id' | 'motiv' | 'abends'> & { titel?: string; kurz?: string }
): Spielszene {
	const fest = FEST.get(spiel.id);
	if (fest) return fest;
	if (spiel.motiv) return spiel.motiv;
	const text = `${spiel.titel ?? ''} ${spiel.kurz ?? ''}`.toLowerCase();
	const treffer = STICHWORT.find(([muster]) => muster.test(text))?.[1];
	if (spiel.abends) return treffer === 'feuer' ? 'feuer' : 'nacht';
	return treffer ?? 'gruppe';
}
