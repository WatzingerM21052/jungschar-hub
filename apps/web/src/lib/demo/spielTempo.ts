/*
 * Tempo der Startspiele (Block C, 14.12.2026): Wie bewegt ein Spiel ist,
 * entscheidet, wo es in einer Stunde gut sitzt. Bewegte Spiele wecken auf
 * (Aufwärmen) oder tragen den Hauptteil, ruhige holen die Gruppe zum
 * Abschluss wieder herunter. Alles, was hier nicht steht, ist „mittel“.
 * Von Hand eingeteilt nach Ablauf und Kurzsatz jedes Spiels; neue Spiele
 * bekommen ihr Tempo im Formular.
 */
export type Tempo = 'bewegt' | 'mittel' | 'ruhig';

export const TEMPO_TEXT: Record<Tempo, string> = {
	bewegt: 'Bewegt',
	mittel: 'Mittel',
	ruhig: 'Ruhig'
};

export const TEMPO_ERKLAERUNG: Record<Tempo, string> = {
	bewegt: 'Laufen, fangen, toben',
	mittel: 'Etwas Bewegung, viel Mitdenken',
	ruhig: 'Sitzen, raten, erzählen'
};

const BEWEGT = [
	'laternen-staffel',
	'obstsalat',
	'fischer',
	'kotzendes-kaenguru',
	'pinguinspiel',
	'reise-nach-jerusalem-gemeinsam',
	'karotten-ziehen',
	'frau-holles-schneeballschlacht',
	'tierstaffel',
	'anzieh-parcours',
	'wasserbomben-ueber-die-decke',
	'wassertransport',
	'schneesturm-sonne-dornenbusch',
	'blindes-fangen',
	'dinosaurier-eier',
	'schwungtuch-popcorn',
	'faschingsexpress',
	'alle-die',
	'kutschenfahrt',
	'schrittwechsel',
	'schneeballschlacht-kennenlernen',
	'spots-in-movement',
	'thai-schrei',
	'i-say-yeah',
	'dackel-waldemar',
	'hannes-knopffabrik',
	'capture-the-gift',
	'chaosspiel',
	'ausschuetteln',
	'evolution',
	'schreimauer',
	'flip-flop',
	'eisbaer-und-robbe',
	'fette-beute',
	'voelkerball',
	'atomspiel',
	'stopptanz',
	'plumpsack',
	'feuer-wasser-blitz',
	'chinesische-mauer',
	'schuhsalat',
	'brennball',
	'raeuber-gendarm',
	'tuchklau',
	'kettenfangen',
	'versteinern',
	'sackhuepfen',
	'tauziehen',
	'sternsinger-staffel',
	'schere-stein-papier-fans',
	'menschen-tic-tac-toe',
	'hase-und-jaeger',
	'katz-und-maus',
	'baeumchen-wechsel-dich',
	'drachenschwanz',
	'schattenfangen',
	'krake',
	'ampelspiel',
	'ballon-volleyball',
	'burgball',
	'gummitwist',
	'waescheklammer-jagd',
	'zombieball',
	'fahnenraub',
	'wasserstaffel-schwamm',
	'osterspaziergang-staffel'
];

const RUHIG = [
	'wer-fehlt',
	'zeichen-post',
	'uno-rummikarten',
	'blinde-selbstportraits',
	'ich-packe-meinen-koffer',
	'knusper-knusper-knaeuschen',
	'tiere-wer-bin-ich',
	'komplimentedusche',
	'wortkette',
	'satzmaschine',
	'piraten-memory',
	'stille-post',
	'spiegel',
	'regen-machen',
	'geschichten-kueche',
	'rundumgeschichte',
	'rundumcomic',
	'musikmalerei',
	'fragestunde-leitung',
	'zwei-wahrheiten-eine-luege',
	'ist-weniger-mehr',
	'schaetz-mal',
	'im-tierstall',
	'change-it',
	'dirigent',
	'code-spiel',
	'teekesselchen',
	'dorf-und-woelfe',
	'engerl-bengerl',
	'licht-weitergeben',
	'blaetter-memory',
	'erntedank-kim',
	'fuehlsaeckchen',
	'geraeusche-raten',
	'wollknaeuel-netz',
	'gemeinsamkeiten-finden',
	'stadt-land-fluss',
	'stirnzettel',
	'ja-nein-raetsel',
	'schluesseldieb',
	'schmeck-kim',
	'tast-memory',
	'bild-aufdecken',
	'schiffe-versenken',
	'kettenreim',
	'flaschendrehen-mit-fragen',
	'geraeuschgeschichte',
	'sternbilder-raten',
	'lagerfeuer-geschichte',
	'nachtwanderung-sinne',
	'nikolaus-sackerl',
	'segensbaender',
	'namenspatron-memory',
	'licht-im-kreis'
];

const START_TEMPO = new Map<string, Tempo>([
	...BEWEGT.map((id) => [id, 'bewegt'] as const),
	...RUHIG.map((id) => [id, 'ruhig'] as const)
]);

/** Tempo eines Startspiels; unbekannte IDs sind „mittel“. */
export const startTempo = (id: string): Tempo => START_TEMPO.get(id) ?? 'mittel';

/** Nur für den Datentest: alle von Hand eingeteilten IDs. */
export const eingeteilteIds = (): string[] => [...BEWEGT, ...RUHIG];
