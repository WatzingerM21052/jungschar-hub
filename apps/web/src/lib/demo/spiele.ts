import type { EigenesBild } from '../eigenesBild';
import { spieleDazu } from './spieleDazu';
import { spieleMehr } from './spieleMehr';
import { spieleNeu } from './spieleNeu';
import { spieleAeltere } from './spieleAeltere';
import { startTempo, type Tempo } from './spielTempo';

/** Eigene Spielesammlung (selbst geschriebene Beschreibungen, Testversion). */
export type Spiel = {
	id: string;
	titel: string;
	kurz: string;
	alterVon: number;
	alterBis: number;
	ort: 'drinnen' | 'draussen' | 'beides';
	dauer: number; // Minuten
	gruppe: string;
	material: string[];
	ablauf: string;
	/** Zusätzliche Regeln für Spiele mit vielen Sonderfällen (z. B. Kartenspiele). */
	regeln?: { titel: string; text: string }[];
	/** Abwandlungen, je eine kurze Zeile (docs/STAND.md, Spielesammlung: fester Aufbau je Spiel). */
	varianten?: string[];
	/**
	 * Darauf achten (Ausbau 13.12.): Sicherheit, Allergien, Absprachen mit
	 * Eltern oder Pfarre. Je ein kurzer Satz, steht auf der Detailseite oben.
	 */
	achtung?: string[];
	/**
	 * Klassiker je Ort (12.12.): von welchen Jungschar-Orten (`orte.ts`) das
	 * Spiel als Klassiker gekennzeichnet ist, mit wer und wann (Herkunft am
	 * Spiel statt im Datenschutz-Protokoll, das nur Personen betrifft).
	 */
	klassiker?: KlassikerEintrag[];
	/** Wird abends gespielt (Dämmerung): Stimmungsbild mit Mond und Laternen. */
	abends?: boolean;
	/** Gegenstand im Stimmungsbild (drinnen); ohne Angabe wählt die ID einen. */
	motiv?: 'ball' | 'zeichnen' | 'karten' | 'sessel';
	/** Eigenes Bild statt der erzeugten Szene (Entscheidung 0028). */
	bild?: EigenesBild;
	/** Woher die Idee stammt (User 30.11.); Beschreibungen immer in eigenen Worten. */
	quelle?: string;
	/**
	 * Wie bewegt (Block C, 14.12.): steuert den Last-Minute-Vorschlag
	 * (Aufwärmen, Hauptteil, ruhiger Abschluss) und den Hinweis auf zwei
	 * bewegte Spiele hintereinander. Startspiele siehe `spielTempo.ts`.
	 */
	tempo?: Tempo;
};

/**
 * Kinderzahl aus dem freien Feld „Wie viele?“ (Block C): „8–30 Kinder“,
 * „Ab 8 Kinder“, „ca. 10–20“, „2–30 Kinder in Paaren“. Ohne erkennbare Zahl
 * `null`, dann schließt der Last-Minute-Vorschlag das Spiel nicht aus.
 */
export function kinderSpanne(gruppe: string): { von: number; bis: number } | null {
	const t = gruppe.replace(/\s+/g, ' ');
	const bereich = /(\d+)\s*[–-]\s*(\d+)/.exec(t);
	if (bereich) {
		const a = Number(bereich[1]);
		const b = Number(bereich[2]);
		return { von: Math.min(a, b), bis: Math.max(a, b) };
	}
	const ab = /\bab\s+(\d+)/i.exec(t);
	if (ab) return { von: Number(ab[1]), bis: Infinity };
	const bis = /\bbis\s+(\d+)/i.exec(t);
	if (bis) return { von: 1, bis: Number(bis[1]) };
	return null;
}

/** Tempo eines Spiels; ohne Angabe „mittel“. */
export const tempoVon = (s: Pick<Spiel, 'tempo'>): Tempo => s.tempo ?? 'mittel';

export type KlassikerEintrag = {
	/** Schlüssel (`ortSchluessel` in orte.ts), z. B. „hofkirchen“ oder „st-georgener“. */
	ort: string;
	/** Wort vor „Klassiker“; fehlt bei bekannten Orten der Startdaten. */
	wort?: string;
	/** Person (Leitung), die es gekennzeichnet hat; fehlt bei den Startdaten. */
	von?: string;
	/** Tag (JJJJ-MM-TT). */
	am?: string;
};

const rohSpiele: Spiel[] = [
	{
		id: 'laternen-staffel',
		titel: 'Laternen-Staffel',
		varianten: [
			'Für Kleine: Laterne nur tragen, nicht laufen; jedes Kind trägt sie ein Stück weit.',
			'Mit Hindernissen: über eine Bank steigen, unter einem Seil durch.'
		],
		kurz: 'Staffellauf mit Laternen in der Dämmerung',
		alterVon: 8,
		alterBis: 12,
		ort: 'draussen',
		dauer: 20,
		gruppe: '8–20 Kinder',
		material: ['Laternen mit LED-Licht', 'Markierungen für die Strecke'],
		abends: true,
		ablauf:
			'Zwei Teams laufen abwechselnd mit der Laterne zur Wendemarke und zurück. Die Laterne darf nicht ausgehen oder herunterfallen, sonst geht es noch einmal von vorne los.',
		klassiker: [{ ort: 'hofkirchen' }]
	},
	{
		id: 'obstsalat',
		titel: 'Obstsalat',
		varianten: [
			'Mit Tieren, Farben oder Sachen aus der Geschichte der Gruppenstunde statt Obst.',
			'Ohne Ausscheiden: Wer keinen Platz hat, ruft einfach als Nächstes.'
		],
		kurz: 'Platzwechselspiel im Sesselkreis',
		alterVon: 6,
		alterBis: 10,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '10–25 Kinder',
		material: ['Ein Sessel weniger als Mitspielende'],
		ablauf:
			'Alle bekommen eine Obstsorte. Die Person in der Mitte ruft eine Sorte, diese Kinder tauschen die Plätze. Bei „Obstsalat“ tauschen alle. Wer keinen Platz findet, ruft als Nächstes.',
		motiv: 'sessel'
	},
	{
		id: 'wer-fehlt',
		titel: 'Wer fehlt?',
		varianten: [
			'Statt einer Sache wird etwas vertauscht oder dazugelegt.',
			'Mit Kindern statt Gegenständen: Eines versteckt sich, die anderen raten, wer fehlt.'
		],
		kurz: 'Ruhiges Merkspiel zum Ankommen',
		alterVon: 6,
		alterBis: 9,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–15 Kinder',
		material: ['Eine Decke'],
		ablauf:
			'Ein Kind geht kurz hinaus. Ein anderes versteckt sich unter der Decke, die übrigen tauschen die Plätze. Das Kind kommt zurück und rät, wer fehlt.',
		motiv: 'sessel'
	},
	{
		id: 'schatzsuche-pfarrgarten',
		achtung: ['Mit der Pfarre absprechen, wann der Garten frei ist.'],
		titel: 'Schatzsuche im Pfarrgarten',
		kurz: 'Rätselstationen bis zum versteckten Schatz',
		alterVon: 7,
		alterBis: 12,
		ort: 'draussen',
		dauer: 45,
		gruppe: '6–24 Kinder in Teams',
		material: ['Rätselkarten', 'Kleiner Schatz (z. B. Obst, Sticker)'],
		ablauf:
			'Jedes Team bekommt die erste Rätselkarte. Die Lösung führt zur nächsten Station. An der letzten Station wartet der Schatz für alle.',
		klassiker: [{ ort: 'hofkirchen' }]
	},
	{
		id: 'zeichen-post',
		titel: 'Zeichen-Post',
		varianten: [
			'Nur mit Begriffen aus dem Kirchenjahr oder dem Lager.',
			'Zwei Gruppen gleichzeitig, wer am Ende näher am Anfang ist, gewinnt.'
		],
		kurz: 'Stille Post, aber abwechselnd gezeichnet und geschrieben',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–12 Kinder',
		material: ['Papierstreifen', 'Stifte'],
		ablauf:
			'Alle schreiben einen Satz auf. Die nächste Person zeichnet ihn, die übernächste beschreibt die Zeichnung in Worten, und so weiter. Am Ende werden die Ketten vorgelesen.',
		motiv: 'zeichnen'
	},
	{
		id: 'fischer',
		titel: 'Fischer, wie tief ist das Wasser?',
		varianten: [
			'Die Fischerin nennt eine Fortbewegung (hüpfen, krabbeln, rückwärts), alle müssen so laufen.',
			'Wer gefangen ist, fängt mit, bis nur noch ein Fisch übrig ist.'
		],
		kurz: 'Laufspiel mit wechselnden Regeln',
		alterVon: 6,
		alterBis: 12,
		ort: 'draussen',
		dauer: 15,
		gruppe: '8–30 Kinder',
		material: ['Zwei Linien als Ufer'],
		ablauf:
			'Die Kinder fragen den Fischer, wie tief das Wasser ist. Er nennt eine Tiefe und eine Fortbewegung, etwa „hüpfend“. Alle wechseln so das Ufer, der Fischer versucht zu fangen. Wer gefangen ist, hilft mit.'
	},
	{
		id: 'montagsmaler',
		titel: 'Montagsmaler',
		varianten: ['Pantomime statt Zeichnen.', 'Mit Knetmasse formen statt zeichnen.'],
		kurz: 'Begriffe zeichnen und erraten',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 20,
		gruppe: '2 Teams',
		material: ['Plakat oder Tafel', 'Begriffskarten'],
		ablauf:
			'Ein Kind zeichnet einen Begriff, das eigene Team rät. Für jeden erratenen Begriff gibt es einen Punkt. Sprechen und Buchstaben sind beim Zeichnen nicht erlaubt.'
	},
	{
		id: 'uno-rummikarten',
		titel: 'UNO mit Rummikarten',
		kurz: 'Ablegespiel mit normalen Spielkarten und vielen Sonderregeln',
		alterVon: 8,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 30,
		gruppe: '3–8 Kinder',
		material: ['Rummikarten (Herz, Karo, Pik, Kreuz)'],
		ablauf:
			'Alle bekommen sieben Karten, der Rest ist der Nachziehstapel, eine Karte wird aufgedeckt. Reihum legt man eine Karte mit gleichem Wert oder gleichem Symbol ab. Wer nicht kann, zieht eine Karte und darf sie gleich spielen, wenn sie passt. Wer zuerst keine Karten mehr hat, gewinnt.',
		regeln: [
			{ titel: '8: Aussetzen', text: 'Die nächste Person wird übersprungen.' },
			{ titel: 'Bube: Richtungswechsel', text: 'Die Spielrichtung dreht sich um.' },
			{
				titel: 'Ass: Symbol wählen',
				text: 'Du bestimmst das nächste Symbol, auch wenn du es selbst nicht hast.'
			},
			{
				titel: 'Schwarze 2 und schwarze 4: ziehen',
				text: 'Die nächste Person zieht 2 bzw. 4 Karten oder kontert mit derselben Karte. Nur 2 auf 2 und 4 auf 4, nie gemischt. Wer nicht kontern kann, zieht alles Angesammelte.'
			},
			{
				titel: '3: Nase, 7: Stapel',
				text: 'Bei einer 3 greifen alle an die Nase, bei einer 7 schlagen alle auf den Stapel. Wer zuletzt reagiert, zieht 1 Karte.'
			},
			{
				titel: 'Karo: „Karo!“ rufen',
				text: 'Wer beim Ablegen einer Karo-Karte nicht „Karo!“ ruft, zieht 1 Karte.'
			},
			{
				titel: 'Reinwerfen und Doppelkarten',
				text: 'Die exakt gleiche Karte darf man jederzeit hineinwerfen, dann geht es nach dir weiter. Zwei gleiche Karten darf man zusammen ablegen.'
			},
			{
				titel: 'UNO und Strafkarten',
				text: 'Bei der letzten Karte laut „UNO!“ rufen. Wer das vergisst, einen Fehler macht oder eine Frage stellt, zieht sofort 1 Karte.'
			}
		],
		motiv: 'karten'
	},
	// Aus der Gruppenstundensammlung der Grundschulung 2026 (User 30.11.), in eigenen Worten.
	{
		id: 'blinde-selbstportraits',
		titel: 'Blinde Selbstportraits',
		kurz: 'Sich selbst zeichnen, ohne hinzusehen',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '5–30 Kinder',
		material: ['Ein Blatt Papier je Kind', 'Filzstifte', 'Malerkrepp'],
		ablauf:
			'Alle halten ihr Blatt vor das eigene Gesicht oder kleben es an die Sessellehne. Die Spielleitung sagt an, was gezeichnet wird: rechtes Auge, Nase, Zähne, linkes Ohr, Umriss des Kopfes. Gezeichnet wird von hinten, ohne hinzuschauen. Zum Schluss signieren alle ihr Kunstwerk und hängen es in die „Galerie“ an der Wand.',
		motiv: 'zeichnen',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Spielgeschichte „Jungschar-Air“)'
	},
	{
		id: 'kotzendes-kaenguru',
		titel: 'Kotzendes Känguru',
		kurz: 'Tierfiguren zu dritt, schnell und laut',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 15,
		gruppe: '10–30 Kinder',
		material: [],
		ablauf:
			'Alle stehen im Kreis, eine Person in der Mitte. Sie zeigt auf jemanden und ruft ein Tier. Das Kind und seine beiden Nachbarn stellen das Tier sofort gemeinsam dar. Wer zu spät reagiert oder die falsche Rolle macht, tauscht mit der Person in der Mitte.',
		regeln: [
			{
				titel: 'Känguru',
				text: 'Mitte formt mit den Armen einen Beutel, links und rechts „kotzen“ hinein.'
			},
			{ titel: 'Elefant', text: 'Mitte macht den Rüssel, links und rechts die großen Ohren.' },
			{ titel: 'Gnu', text: 'Links die Hörner, Mitte ruft „Muh“, rechts der Schweif.' },
			{ titel: 'Löwe', text: 'Mitte brüllt, links und rechts formen die Mähne.' },
			{
				titel: 'Hakuna Matata',
				text: 'Ruft die Mitte „Hakuna“, muss das Kind schneller „Matata“ sagen. Bei „Matata“ allein bleibt es still.'
			}
		],
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Spielgeschichte „Jungschar-Air“)'
	},
	{
		id: 'datenhighway',
		titel: 'Datenhighway',
		kurz: 'Ohne Musik der Reihe nach aufstellen',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: ['Musikbox'],
		ablauf:
			'Zur Musik bewegen sich alle frei durch den Raum. Stoppt die Musik, nennt die Spielleitung ein Merkmal, z. B. Geburtstag, Anfangsbuchstabe des Vornamens oder Schuhgröße. Alle stellen sich so schnell wie möglich in die richtige Reihenfolge. Danach wird gemeinsam kontrolliert und die Musik läuft weiter.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Spielgeschichte „Jungschar-Air“)'
	},
	{
		id: 'pinguinspiel',
		titel: 'Pinguinspiel',
		kurz: 'Watscheln, hüpfen, quaken, bis alle Pinguine sind',
		alterVon: 6,
		alterBis: 12,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: [],
		ablauf:
			'Alle stehen im Kreis, ein Kind beginnt als Pinguin. Es watschelt zu jemandem, hüpft einmal und quakt zur Begrüßung. Das Kind antwortet mit Hüpfer und Quaken und wird ebenfalls zum Pinguin. Die beiden watscheln gemeinsam weiter und holen die Nächsten ab, bis die ganze Gruppe watschelt. Bei großen Gruppen starten zwei Pinguine.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Spielgeschichte „Jungschar-Air“)'
	},
	{
		id: 'ich-packe-meinen-koffer',
		titel: 'Ich packe meinen Koffer',
		varianten: [
			'Nur Sachen, die man fürs Lager braucht.',
			'Mit einer Bewegung zu jeder Sache, die alle mitmachen.'
		],
		kurz: 'Merkspiel im Sitzkreis, passend zum Thema',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–25 Kinder',
		material: [],
		ablauf:
			'Das erste Kind sagt „Ich packe meinen Koffer und nehme … mit“. Das nächste wiederholt alles und hängt etwas an. So wächst die Liste immer weiter. Wer hängen bleibt, bekommt von der Gruppe Tipps. Passend zum Thema packt man z. B. einen Herbstkoffer oder Urlaubserinnerungen ein.',
		motiv: 'sessel',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'eichhoernchen-vorrat',
		titel: 'Eichhörnchen-Vorrat',
		kurz: 'Eine Kastanie heimlich durch die Reihen schmuggeln',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 15,
		gruppe: '10–30 Kinder',
		material: ['Eine Kastanie'],
		ablauf:
			'Die Gruppe sitzt in einer langen Reihe oder im Kreis, ein Kind ist der Fuchs in der Mitte. Die Eichhörnchen geben eine Kastanie hinter dem Rücken weiter und tun alle so, als hätten sie sie. Der Fuchs ruft „Stopp“ und rät, wer den Vorrat gerade hat. Liegt er richtig, wird das Kind mit der Kastanie zum nächsten Fuchs.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'herbstschatzsuche',
		titel: 'Herbstschatzsuche',
		kurz: 'Kastanien, Blätter und Zapfen finden und weiterspielen',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 30,
		gruppe: '8–30 Kinder',
		material: [
			'Kastanien, Blätter und Tannenzapfen (so viele wie Kinder)',
			'Zahnstocher und Bastelmaterial'
		],
		ablauf:
			'Die Naturschätze werden im Raum versteckt, jedes Kind findet genau einen. Alle legen ihren Fund in die Mitte, schließen die Augen und die Leitung nimmt einen weg: Was fehlt? Danach finden sich alle mit gleichem Fund zu Gruppen zusammen. Die Kastaniengruppe baut Kastanienmännchen, die Zapfengruppe macht einen Massagekreis, die Blättergruppe legt ein Mandala.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'heisser-topf',
		titel: 'Heißer Topf',
		varianten: [
			'Mit zwei Bällen gleichzeitig in entgegengesetzter Richtung.',
			'Wer den Ball beim Ende hat, sagt etwas über sich, statt auszuscheiden.'
		],
		kurz: 'Ballweitergabe, während von 30 heruntergezählt wird',
		alterVon: 7,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: ['Ein Ball oder Gegenstand'],
		ablauf:
			'Alle stehen im Kreis, ein Kind in der Mitte zählt mit geschlossenen Augen langsam von 30 auf 0. Inzwischen wandert der Ball als heißer Topf schnell im Kreis. Bei 0 ruft die Mitte „Bumm“. Wer den Topf gerade hält, hat sich verbrannt und wird zum nächsten Zählkind, alle anderen spielen weiter.',
		motiv: 'ball',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'reise-nach-jerusalem-gemeinsam',
		titel: 'Reise nach Jerusalem, gemeinsam',
		varianten: [
			'Mit Zeitungsblättern auf dem Boden statt Sesseln.',
			'Mit leisem Lied statt Musik von der Box: Die Leitung hört mitten im Vers auf.'
		],
		kurz: 'Immer weniger Sessel, aber alle bleiben dabei',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: ['Sessel (einer je Kind)', 'Musikbox'],
		ablauf:
			'Die Sessel stehen in einer Reihe, alle gehen zur Musik herum. Stoppt die Musik, müssen alle irgendwo Platz finden, niemand darf den Boden berühren. Nach jeder Runde wird ein Sessel weggenommen. Die Gruppe hilft zusammen, damit trotzdem alle sitzen, und schaut, mit wie wenigen Sesseln es noch klappt.',
		motiv: 'sessel',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'fliegender-teppich',
		titel: 'Fliegender Teppich',
		kurz: 'Den Teppich umdrehen, ohne herunterzusteigen',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 15,
		gruppe: '6–15 Kinder je Teppich',
		material: ['Ein Teppich, eine Plane oder Decke'],
		ablauf:
			'Die ganze Gruppe stellt sich auf den Teppich. Gemeinsam soll er umgedreht werden, ohne dass jemand den Boden daneben berührt. Die Kinder müssen sich absprechen, festhalten und Schritt für Schritt Platz schaffen. Ist es geschafft, landet der Teppich sicher am Ziel.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'lotsenspiel',
		titel: 'Lotsenspiel',
		kurz: 'Mit verbundenen Augen nach Zurufen durch den Raum',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 15,
		gruppe: '6–30 Kinder in Paaren',
		material: ['Augenbinden', 'Kärtchen oder kleine Gegenstände', 'Hindernisse (Sessel, Seile)'],
		ablauf:
			'Paare bilden: Ein Kind bekommt die Augen verbunden, das andere ist der Lotse. Im Raum liegen Kärtchen oder Gegenstände verteilt. Der Lotse führt nur mit Worten zu einem Kärtchen und an Hindernissen vorbei. Danach werden die Rollen getauscht. Zum Schluss erzählen alle kurz, wie sich das angefühlt hat.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'raumschiff-bauen',
		titel: 'Raumschiff bauen',
		kurz: 'Gemeinsam ein Raumschiff aus Kartons bauen',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 35,
		gruppe: '8–30 Kinder',
		material: ['Kartons und Schachteln', 'Klebeband', 'Ein paar Bälle als Kometen'],
		ablauf:
			'Die Gruppe baut aus Kartons und Schachteln ein Raumschiff. Am Ende muss es zwei Kinder als Crew aufnehmen können. Zum Test werfen die Leiter drei Bälle als Kometen dagegen, das Raumschiff soll stehen bleiben. Davor planen alle gemeinsam, wer welchen Teil baut.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'menschenkette-tunnel',
		titel: 'Menschenkette-Tunnel',
		kurz: 'Unter den Armen hindurch die Kette nach vorne tragen',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–30 Kinder',
		material: ['Eine leere Plastikflasche als Ziel'],
		ablauf:
			'Alle stehen in einer Reihe und halten sich an den Händen. Das letzte Kind schlüpft unter den erhobenen Armen der anderen nach vorne und fasst dort wieder an. So arbeitet sich die Kette Stück für Stück vorwärts bis zur Flasche. Danach geht es auf dieselbe Weise zurück.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'hoehle-bauen',
		titel: 'Höhle bauen',
		kurz: 'Schnell ein Dach gegen den Regen bauen',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–20 Kinder in Gruppen',
		material: ['Sessel', 'Decken'],
		ablauf:
			'Die Geschichte erzählt: Es beginnt zu regnen und die Gruppe braucht schnell ein Dach. In kleinen Gruppen bauen die Kinder aus Sesseln und Decken eine Höhle, in der alle trocken sitzen. Dann setzen sich alle hinein und hören, was draußen passiert. Ein verkleideter Leiter kann als Tier vorbeischauen.',
		motiv: 'sessel',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'karotten-ziehen',
		titel: 'Karotten ziehen',
		kurz: 'Fest eingehakt im Beet liegen bleiben',
		alterVon: 7,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–25 Kinder',
		material: ['Weiche Unterlage oder Wiese'],
		ablauf:
			'Die Karotten liegen auf dem Bauch im Kreis, Köpfe zur Mitte, und haken sich mit den Armen ein. Zwei oder drei Kinder sind Gärtner und versuchen vorsichtig, Karotten an den Füßen aus dem Beet zu ziehen. Wer herausgezogen wird, hilft beim Ernten mit. Es wird nur an den Füßen gezogen, „Stopp“ gilt sofort.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'inselspringen',
		titel: 'Inselspringen',
		varianten: [
			'Inseln aus Reifen statt Papier.',
			'Zu jeder Insel eine Aufgabe, die erledigt sein muss, bevor man weiterspringt.'
		],
		kurz: 'Über Zeitungsinseln sicher ans Ziel',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–25 Kinder',
		material: ['Zeitungen oder Polster'],
		ablauf:
			'Der Boden ist überflutet, nur Zeitungsblätter und Polster sind sichere Inseln. Die Gruppe muss einen vorgegebenen Weg zurücklegen, ohne den Boden zu berühren. Sie darf Inseln hinter sich aufheben und vorne wieder hinlegen. Alle kommen nur gemeinsam an.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'apfeltauchen',
		achtung: [
			'Für jedes Kind frisches Wasser oder eigene Schüssel, wegen Hygiene.',
			'Haare zusammenbinden, Handtücher bereitlegen.'
		],
		titel: 'Apfeltauchen',
		kurz: 'Äpfel nur mit dem Mund aus dem Wasser fischen',
		alterVon: 6,
		alterBis: 12,
		ort: 'draussen',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: ['Große Schüssel mit Wasser', 'Äpfel', 'Handtücher'],
		ablauf:
			'In einer Schüssel mit Wasser schwimmen Äpfel. Die Hände bleiben hinter dem Rücken. Nacheinander versuchen die Kinder, einen Apfel nur mit den Zähnen herauszufischen. Wer es geschafft hat, darf den Apfel essen. Handtücher bereitlegen und das Wasser zwischendurch wechseln.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Märchenland: Schneewittchen)'
	},
	{
		id: 'knusper-knusper-knaeuschen',
		titel: 'Knusper, knusper, Knäuschen',
		kurz: 'Erraten, wer mit verstellter Stimme spricht',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '8–25 Kinder',
		material: [],
		ablauf:
			'Ein Kind sitzt mit geschlossenen Augen in der Mitte des Kreises. Die Leitung zeigt still auf ein anderes Kind. Es fragt mit verstellter Stimme: „Knusper, knusper, Knäuschen, wer knuspert an meinem Häuschen?“ Errät die Mitte, wer es war, kommt dieses Kind in die Mitte.',
		motiv: 'sessel',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Märchenland: Hänsel und Gretel)'
	},
	{
		id: 'frau-holles-schneeballschlacht',
		titel: 'Frau Holles Schneeballschlacht',
		kurz: 'Bälle so schnell wie möglich hinüberwerfen',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '10–30 Kinder in zwei Gruppen',
		material: ['Viele weiche Bälle oder Papierknäuel', 'Eine Linie in der Mitte'],
		ablauf:
			'Zwei Gruppen stehen auf beiden Seiten einer Mittellinie, auf jeder Seite liegen gleich viele Bälle. Auf das Startsignal werfen alle die Schneebälle auf die andere Seite. Nach drei bis fünf Minuten ruft die Leitung „Schnee!“, alle erstarren. Gezählt wird gemeinsam, dann geht die nächste Runde los.',
		motiv: 'ball',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Märchenland: Frau Holle)'
	},
	{
		id: 'sakristei-rallye',
		titel: 'Sakristei-Rallye',
		kurz: 'Gegenstände des Gottesdienstes suchen und kennenlernen',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 50,
		gruppe: 'Alle Minis, ca. 10–20',
		material: [
			'Bilder der Gegenstände (Weihrauchfass, Kelch, Hostienschale, Kännchen, Leuchter, Messbuch …)',
			'Die Gegenstände selbst in Kirche und Sakristei'
		],
		ablauf:
			'Die Geschichte: Für den nächsten Gottesdienst sind die Gegenstände verloren gegangen. Jedes Kind bekommt ein Bild und sucht den passenden Gegenstand in der Kirche. Gefunden wird er in die Sakristei gebracht, wer fertig ist, hilft anderen. Dann folgt eine Fragerunde: Wofür braucht man das und wie geht man damit um? Zum Abschluss packen alle mit „Ich packe meinen Koffer“ die Sachen gedanklich ein.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Minis retten den Gottesdienst)'
	},
	{
		id: 'freundschafts-bingo',
		titel: 'Freundschafts-Bingo',
		kurz: 'Leute finden, auf die etwas zutrifft',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '8–30 Kinder',
		material: ['Bingo-Zettel mit Feldern (z. B. „hat ein Haustier“)', 'Stifte'],
		ablauf:
			'Jedes Kind bekommt einen Zettel mit Feldern wie „hat ein Haustier“ oder „spielt ein Instrument“. Alle gehen herum, fragen sich gegenseitig und lassen sich passende Felder unterschreiben. Jede Person darf auf einem Zettel nur einmal unterschreiben. Wer eine Reihe voll hat, ruft „Bingo“, danach wird gemeinsam erzählt, was man Neues erfahren hat.',
		motiv: 'zeichnen',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'vertrauens-parcours',
		achtung: [
			'Die führende Person bleibt immer in Griffweite.',
			'Niemand muss die Augen verbinden, Zukneifen reicht.'
		],
		titel: 'Vertrauens-Parcours',
		kurz: 'Blind und gut geführt über einen Parcours',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '6–20 Kinder in Paaren',
		material: ['Sessel', 'Reifen', 'Augenbinden'],
		ablauf:
			'Gemeinsam wird aus Sesseln und Reifen ein Parcours aufgebaut. Ein Kind hat die Augen verbunden, sein Partner führt es an der Hand oder mit Worten durch. Danach werden die Rollen getauscht. Zum Schluss fragt die Leitung: Habt ihr euch sicher gefühlt? Was hat geholfen?',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'tierstaffel',
		titel: 'Tierstaffel',
		kurz: 'Staffellauf als Frosch, Krabbe und Krabbler',
		alterVon: 6,
		alterBis: 12,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–30 Kinder in 4er-Teams',
		material: ['Markierungen für Start und Wende'],
		ablauf:
			'Die Teams stellen sich am Start auf. In jeder Runde gilt eine andere Fortbewegung: erst laufen, dann krabbeln, dann Froschhüpfen, zuletzt Krabbenlauf auf Händen und Füßen. Jedes Kind läuft bis zur Wendemarke und zurück und klatscht das nächste ab. Gefeiert wird jedes Team, das ins Ziel kommt.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'anzieh-parcours',
		titel: 'Anzieh-Parcours',
		kurz: 'Mit Jacke, Haube und Ball am Löffel durch den Parcours',
		alterVon: 7,
		alterBis: 13,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–20 Kinder',
		material: [
			'Eine Jacke',
			'Eine Haube',
			'Löffel und kleiner Ball',
			'Hindernisse für den Parcours'
		],
		ablauf:
			'Wer dran ist, zieht Jacke und Haube an und balanciert einen kleinen Ball auf dem Löffel durch den Parcours. Fällt der Ball, geht es von dieser Stelle weiter. Am Ende wird das Gewand an das nächste Kind übergeben, das es zuerst anziehen muss. Die Gruppe feuert an.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Die vier Jahreszeiten)'
	},
	{
		id: 'wasserbomben-ueber-die-decke',
		achtung: [
			'Nur an warmen Tagen, Wechselkleidung bei den Eltern ankündigen.',
			'Alle Ballonreste danach einsammeln.'
		],
		titel: 'Wasserbomben über die Decke',
		kurz: 'Blind über eine Decke werfen, bis alle nass sind',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 10,
		gruppe: '8 Kinder je Durchgang',
		material: ['Eine Decke als Wand (z. B. über eine Leine gehängt)', '8 Reifen', 'Wasserbomben'],
		ablauf:
			'Eine Decke hängt senkrecht wie eine Wand. Auf beiden Seiten liegen vier Reifen im Viereck, in jedem sitzt ein Kind. Die Kinder werfen Wasserbomben über die Decke, ohne die andere Seite zu sehen. Gespielt wird, bis niemand mehr trocken ist. Nur bei warmem Wetter und mit Wechselgewand.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Die vier Jahreszeiten)'
	},
	{
		id: 'schneesturm-sonne-dornenbusch',
		titel: 'Schneesturm, Sonne, Dornenbusch',
		varianten: [
			'Eigene Kommandos dazu erfinden lassen.',
			'Wer zuletzt reagiert, darf das nächste Kommando rufen.'
		],
		kurz: 'Auf Zuruf blitzschnell reagieren',
		alterVon: 6,
		alterBis: 12,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: ['Etwas zum Hinaufklettern (Bank, Sessel)'],
		ablauf:
			'Alle laufen frei herum. Die Leitung ruft ein Wetter, und alle reagieren gemeinsam: Bei „Blitz“ legen sich alle auf den Boden, bei „Wasser“ klettern sie irgendwo hinauf, bei „Sturm“ halten sie sich an etwas oder aneinander fest, bei „Donner“ hocken sie sich hin und halten die Ohren zu. Die Rufe werden immer schneller.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'loewenjagd',
		titel: 'Löwenjagd',
		varianten: [
			'Als Weihnachtsreise: Schneesturm, zugefrorener See, Lebkuchenhaus.',
			'Die Kinder erfinden selbst ein Stück der Reise.'
		],
		kurz: 'Mitmachgeschichte mit Geräuschen und Bewegungen',
		alterVon: 6,
		alterBis: 10,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '5–30 Kinder',
		material: [],
		ablauf:
			'Alle sitzen im Kreis und machen nach, was die Erzählerin vormacht. Mit den Händen auf den Oberschenkeln geht es los auf Safari: durchs hohe Gras (Hände reiben), über die Brücke (auf die Brust klopfen), durch den Sumpf (schmatzen). Schließlich steht der Löwe da, und der ganze Weg geht in doppeltem Tempo zurück.',
		motiv: 'sessel',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Wir gehen auf Safari)'
	},
	{
		id: 'tiere-wer-bin-ich',
		titel: 'Wer bin ich? (Tiere)',
		kurz: 'Mit Ja-Nein-Fragen das eigene Tier erraten',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '4–10 Kinder',
		material: ['Zettel', 'Stifte', 'Malerkrepp'],
		ablauf:
			'Jedes Kind schreibt ein Tier auf einen Zettel und klebt ihn einem anderen auf die Stirn, ohne dass es ihn sieht. Reihum stellt jedes Kind eine Ja-Nein-Frage zu seinem Tier. Bei „Ja“ darf es weiterfragen. Wer sein Tier errät, hilft den anderen mit Tipps.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Wir gehen auf Safari)'
	},
	{
		id: 'eier-challenge',
		titel: 'Eier-Challenge',
		kurz: 'Ein rohes Ei so verpacken, dass es den Fall übersteht',
		alterVon: 10,
		alterBis: 14,
		ort: 'beides',
		dauer: 20,
		gruppe: '6–20 Kinder in Kleingruppen',
		material: [
			'Ein rohes Ei je Gruppe',
			'10 Strohhalme',
			'4 Blätter Papier',
			'Luftballons',
			'Klebeband (1 m)',
			'Gummiringe, Faden'
		],
		ablauf:
			'Jede Kleingruppe bekommt ein rohes Ei und dasselbe Bastelmaterial. Sie bauen eine Hülle, die das Ei bei einem Sturz aus ungefähr zwei Metern schützt. Dann wird nacheinander fallen gelassen und gemeinsam nachgeschaut. Zum Schluss erzählen die Gruppen, was gut funktioniert hat.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Die Jungscharwanderung)'
	},
	{
		id: 'wassertransport',
		titel: 'Wassertransport',
		kurz: 'Mit Bechern den leeren Kübel füllen',
		alterVon: 6,
		alterBis: 14,
		ort: 'draussen',
		dauer: 15,
		gruppe: '12–30 Kinder in 3–4 Gruppen',
		material: ['Zwei Kübel je Gruppe', 'Ein Becher je Kind', 'Wasser'],
		ablauf:
			'Auf einer Seite steht für jede Gruppe ein voller Kübel, auf der anderen ein leerer. Die Kinder laufen mit ihrem Becher hin und her und füllen gemeinsam den leeren Kübel. Ist er voll, hat die Gruppe genug Wasser von der Quelle geholt. Die Gruppen dürfen einander am Ende helfen.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Jungschar vs. Wild)'
	},
	{
		id: 'komplimentedusche',
		titel: 'Komplimentedusche',
		kurz: 'Allen etwas Nettes auf den Rücken schreiben',
		alterVon: 9,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: ['Ein Blatt je Kind', 'Klebeband', 'Stifte'],
		ablauf:
			'Jedes Kind bekommt ein Blatt auf den Rücken geklebt. Alle gehen herum und schreiben auf möglichst viele Rücken etwas Positives über diese Person. Es gilt nur, was ehrlich und freundlich ist. Am Ende nimmt jedes Kind sein Blatt ab und liest still, was andere an ihm schätzen.',
		motiv: 'zeichnen',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'blindes-fangen',
		achtung: ['Freie, ebene Fläche ohne Kanten; die Leitung stoppt mit lautem „Stopp“.'],
		titel: 'Blindes Fangen in Paaren',
		kurz: 'Fangen, bei dem eine Person nichts sieht',
		alterVon: 9,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '10–20 Kinder in Paaren',
		material: ['Augenbinden'],
		ablauf:
			'Alle bilden Paare: Ein Kind ist blind, das andere sehend und gibt Anweisungen. Ein Paar ist das Fängerpaar. Gefangen wird wie beim normalen Fangen, aber nur das blinde Kind darf abschlagen. Wer gefangen wird, ist das nächste Fängerpaar, nach ein paar Runden tauschen alle die Rollen. Langsam gehen statt laufen.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026'
	},
	{
		id: 'dinosaurier-eier',
		titel: 'Rettet die Dinosaurier-Eier',
		kurz: 'Eier ins eigene Nest bringen, vorbei an den Dinos',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 15,
		gruppe: '10–30 Kinder in 2–3 Teams',
		material: ['Viele Bälle oder bemalte Steine als Eier', 'Markierungen für die Nester'],
		ablauf:
			'In der Mitte des Feldes liegen viele Eier. Jedes Team hat ein eigenes Nest und rettet die Eier dorthin, jedes Kind trägt immer nur eines. Die Leiter sind Dinosaurier und fangen. Wer erwischt wird, legt das Ei zurück und läuft ins eigene Nest. Nach einer vereinbarten Zeit zählen alle gemeinsam die geretteten Eier.',
		motiv: 'ball',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Zurück durch die Zeit)'
	},
	{
		id: 'schwungtuch-popcorn',
		titel: 'Schwungtuch: Popcorn und Rakete',
		kurz: 'Bälle auf dem Schwungtuch hüpfen lassen',
		alterVon: 6,
		alterBis: 12,
		ort: 'beides',
		dauer: 15,
		gruppe: '10–30 Kinder',
		material: ['Schwungtuch', 'Viele kleine Bälle', 'Ein großer Softball'],
		ablauf:
			'Alle halten das Schwungtuch am Rand. Beim Popcorn liegen viele kleine Bälle darauf, und alle schütteln, damit sie wild hüpfen, aber möglichst lange oben bleiben. Bei der Rakete liegt ein großer Softball in der Mitte. Alle zählen „3, 2, 1, Start“ und schleudern ihn gemeinsam so hoch wie möglich. Zum Platzwechsel ruft die Leitung zwei Namen, die unter dem hochgehaltenen Tuch die Plätze tauschen.',
		motiv: 'ball',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Fasching)'
	},
	{
		id: 'faschingsexpress',
		titel: 'Faschingsexpress',
		kurz: 'Polonaise durch Stationen mit eigenen Bewegungen',
		alterVon: 6,
		alterBis: 13,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '10–30 Kinder',
		material: ['Musikbox', 'Schilder für die Stationen'],
		ablauf:
			'Alle bilden als Zug eine Polonaise und fahren durchs Haus. Die Zugführerin ruft die Stationen aus: in der Vulkanstadt über den glühenden Boden hüpfen, im Eisland watscheln wie Pinguine, in der Sturmstadt wild drehen, im Känguruland hüpfen, in der Discostadt kurz tanzen. Dann geht die Fahrt weiter zur nächsten Station.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Fasching)'
	},
	{
		id: 'wortkette',
		titel: 'Wortkette',
		kurz: 'Zusammengesetzte Wörter aneinanderhängen',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '4–20 Kinder',
		material: [],
		ablauf:
			'Reihum hängt jedes Kind ein zusammengesetztes Hauptwort an, das mit dem letzten Teil des vorigen beginnt: Fingerhut, Hutladen, Ladentisch, Tischbein. Wem nichts einfällt, sagt „weiter“ oder holt sich Hilfe aus der Gruppe. Ziel ist eine möglichst lange gemeinsame Kette.',
		motiv: 'karten',
		quelle: 'Gruppenstunde „Professor Wortwirr und das große Wörterchaos“ (Grundschulung 2026)'
	},
	{
		id: 'woerter-einfangen',
		titel: 'Wörter einfangen',
		kurz: 'Bei „Stopp“ reihum Wörter zu einer Kategorie',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '4–20 Kinder',
		material: [],
		ablauf:
			'Alle bewegen sich durch den Raum. Bei „Stopp“ bleiben alle stehen und die Leitung nennt eine Kategorie, z. B. Tiere im Wald oder Dinge in der Küche. Reihum nennt jedes Kind ein passendes Wort, ohne Wiederholung. Dann geht es weiter bis zum nächsten „Stopp“.',
		quelle: 'Gruppenstunde „Professor Wortwirr und das große Wörterchaos“ (Grundschulung 2026)'
	},
	{
		id: 'satzmaschine',
		titel: 'Satzmaschine',
		kurz: 'Aus drei gezogenen Begriffen einen Satz bauen',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '4–20 Kinder',
		material: ['Drei Behälter (Wer?, Wo?, Was?)', 'Wortzettel'],
		ablauf:
			'In drei Behältern liegen Zettel: Personen, Orte und Dinge. Jedes Kind zieht aus jedem Behälter einen Begriff. Daraus baut es einen Satz, je verrückter, desto besser. Die Gruppe darf bei Bedarf helfen.',
		motiv: 'karten',
		quelle: 'Gruppenstunde „Professor Wortwirr und das große Wörterchaos“ (Grundschulung 2026)'
	},
	{
		id: 'zauberstab-senken',
		titel: 'Zauberstab senken',
		kurz: 'Einen Stab gemeinsam auf den Boden bringen',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 15,
		gruppe: '6–12 Kinder je Stab',
		material: ['Ein leichter Stab oder Besenstiel'],
		ablauf:
			'Die Gruppe steht in zwei Reihen gegenüber und streckt die Zeigefinger aus. Der Stab liegt auf allen Fingern. Gemeinsam soll er auf den Boden gesenkt werden, und jeder Finger muss die ganze Zeit Kontakt haben. Meist steigt der Stab zuerst nach oben, dann hilft nur Absprache.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Freundschaft)'
	},
	{
		id: 'spinnennetz',
		titel: 'Spinnennetz',
		kurz: 'Durch ein Netz aus Schnur, ohne es zu berühren',
		alterVon: 8,
		alterBis: 15,
		ort: 'beides',
		dauer: 20,
		gruppe: '8–20 Kinder',
		material: ['Schnur', 'Klebeband', 'Ein Türrahmen oder zwei Bäume'],
		ablauf:
			'Zwischen Türrahmen oder Bäumen wird aus Schnur ein Netz mit unterschiedlich großen Löchern gespannt. Die ganze Gruppe muss auf die andere Seite, jedes Loch darf nur einmal benutzt werden und die Schnur nicht berührt werden. Die Kinder heben und stützen einander, sprechen sich ab und haben dafür 20 Minuten.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Rette den Frühling mit Tinkabell)'
	},
	{
		id: 'kaese-sitter',
		titel: 'Käse-Sitter',
		varianten: ['Ohne Ausscheiden: Wer erwischt wird, tauscht mit der Person in der Mitte.'],
		kurz: 'Zublinzeln, um den Käse zu bewachen',
		alterVon: 8,
		alterBis: 15,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '11–25 Kinder (ungerade Zahl)',
		material: ['Sessel im Kreis (halb so viele wie Kinder)'],
		ablauf:
			'Auf den Sesseln sitzen die Mäuse, hinter jedem Sessel steht ein Käse-Sitter, hinter einem Sessel ist niemand. Wer den leeren Sessel hat, blinzelt einer Maus zu. Diese versucht, zu ihr zu flitzen. Ihr Sitter hält sie an den Schultern fest, bevor sie weg ist. Gelingt die Flucht, blinzelt der Sitter des leeren Sessels.',
		motiv: 'sessel',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Rette den Frühling mit Tinkabell)'
	},
	{
		id: 'piraten-memory',
		titel: 'Piraten-Memory',
		kurz: 'Was hat der Kapitän vom Tisch genommen?',
		alterVon: 7,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: ['10–15 Gegenstände (Münze, Kompass, Seil, Flagge, Löffel …)', 'Ein Tuch'],
		ablauf:
			'Auf dem Tisch liegen viele Gegenstände. Die Kinder dürfen sie 30 Sekunden lang ansehen. Dann wird das Tuch darübergelegt und die Leitung nimmt heimlich einen Gegenstand weg. Was fehlt? Wird es schwieriger, werden zwei Dinge weggenommen oder neue dazugelegt.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Die Schatzinsel)'
	},
	{
		id: 'fluss-ueberqueren',
		titel: 'Den reißenden Fluss überqueren',
		kurz: 'Mit wenigen Steinen gemeinsam ans andere Ufer',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: ['Papierblätter als Steine (weniger als Kinder)', 'Zwei Seile als Ufer'],
		ablauf:
			'Zwischen zwei Seilen fließt ein reißender Fluss. Die Gruppe bekommt ein paar Papiersteine und muss damit gemeinsam hinüber. Ein Stein, auf dem niemand steht, wird von der Strömung mitgenommen. Nur als Team mit guter Planung kommen alle trocken ans andere Ufer.',
		quelle: 'Gruppenstundensammlung der Grundschulung 2026 (Die Schatzinsel)'
	},
	// Ideen aus der Spieledatenbank der Jungschar Wien (spiele.wien.jungschar.at), in eigenen Worten.
	{
		id: 'gordischer-knoten',
		titel: 'Gordischer Knoten',
		varianten: [
			'Ohne zu reden lösen.',
			'Mit geschlossenen Augen, eine Person leitet an (nur ab 12).'
		],
		kurz: 'Den Knoten aus Händen lösen, ohne loszulassen',
		alterVon: 6,
		alterBis: 15,
		ort: 'beides',
		dauer: 10,
		gruppe: '6–15 Kinder je Knoten',
		material: [],
		ablauf:
			'Alle stehen eng im Kreis, schließen die Augen und strecken die Hände in die Mitte. Jede Hand greift eine andere Hand, aber nicht die des Nachbarn. Dann öffnen alle die Augen und entwirren den Knoten, ohne loszulassen. Am Ende steht die Gruppe wieder in einem oder mehreren Kreisen.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'eisscholle',
		titel: 'Eisscholle',
		varianten: [
			'Statt Ausscheiden muss die Gruppe auf immer weniger Fläche zusammenhalten.',
			'Mit einer Geschichte: Die Scholle schmilzt in der Sonne.'
		],
		kurz: 'Alle Pinguine auf einer schmelzenden Scholle',
		alterVon: 6,
		alterBis: 15,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–30 Kinder',
		material: ['Packpapier oder Zeitungen'],
		ablauf:
			'Die Pinguine stehen gemeinsam auf einer großen Eisscholle aus Papier. Nach jeder Runde schmilzt die Scholle: Die Leitung reißt ein Stück ab oder faltet sie kleiner. Die Gruppe rückt zusammen, hält sich und überlegt Tricks, damit alle Platz haben. Geht es gar nicht mehr, ruft jemand „Land in Sicht!“ und alle retten sich ans Ufer.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'stille-post',
		titel: 'Stille Post',
		varianten: [
			'Mit einer kleinen Bewegung, die auf den Rücken getippt wird.',
			'Zwei Reihen gegeneinander mit demselben Satz.'
		],
		kurz: 'Ein Wort von Ohr zu Ohr weiterflüstern',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–25 Kinder',
		material: [],
		ablauf:
			'Alle sitzen im Kreis. Das erste Kind flüstert seinem Nachbarn ein Wort oder einen kurzen Satz ins Ohr, nur einmal und leise. So wandert die Botschaft reihum. Das letzte Kind sagt laut, was angekommen ist, und alle vergleichen mit dem Anfang.',
		motiv: 'sessel',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'alle-die',
		titel: 'Alle, die …',
		varianten: [
			'Nur Fragen, die mit „Alle, die schon einmal …“ beginnen.',
			'Mit Bewegung statt Platzwechsel: aufstehen, hüpfen, winken.'
		],
		kurz: 'Platz wechseln, wenn es auf dich zutrifft',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '10–30 Kinder',
		material: [],
		ablauf:
			'Alle stehen im Kreis, eine Person in der Mitte. Sie sagt einen Satz wie „Alle, die gern Spaghetti essen“. Wer sich angesprochen fühlt, sucht sich einen neuen Platz. Die Mitte sucht sich auch einen, wer übrig bleibt, macht die nächste Ansage. Dabei lernt man einander nebenbei kennen.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'aufstand',
		titel: 'Aufstand',
		kurz: 'Rücken an Rücken gemeinsam aufstehen',
		alterVon: 9,
		alterBis: 15,
		ort: 'beides',
		dauer: 10,
		gruppe: '2–30 Kinder',
		material: [],
		ablauf:
			'Zwei Kinder sitzen Rücken an Rücken auf dem Boden und haken sich mit den Armen ein. Auf ein vereinbartes Zeichen stehen sie gemeinsam auf, ohne die Hände auf den Boden zu stellen. Klappt es, versuchen es drei, dann vier Kinder, bis vielleicht die ganze Gruppe gemeinsam aufsteht.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'bushaltestelle',
		titel: 'Bushaltestelle',
		kurz: 'Im Kreis aufeinander sitzen, bis der Bus kommt',
		alterVon: 8,
		alterBis: 15,
		ort: 'beides',
		dauer: 10,
		gruppe: '10–40 Kinder',
		material: [],
		ablauf:
			'Die Geschichte: Es ist kalt, alle warten an der Bushaltestelle und rücken zusammen. Alle stehen eng hintereinander im Kreis und drehen sich zur Seite. Auf ein Zeichen setzen sich alle gleichzeitig vorsichtig auf die Knie der Person hinter sich. Hält der Kreis, versucht die Gruppe ein paar Schritte zu gehen.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'der-leere-platz',
		titel: 'Der leere Platz',
		varianten: [
			'Mit einem Wunschwort, das man sagt, wenn man jemanden holt.',
			'Zwei leere Plätze gleichzeitig.'
		],
		kurz: 'Wer angesprochen ist, rutscht auf den freien Sessel',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–30 Kinder',
		material: ['Sessel im Kreis, einer mehr als Kinder'],
		ablauf:
			'Im Sesselkreis bleibt ein Platz frei. Wer links davon sitzt, nennt eine Eigenschaft, z. B. „Wer heute Blau trägt“. Alle, auf die das zutrifft, versuchen den freien Platz zu bekommen. Sind es zu viele, setzen sich die anderen davor auf den Boden. Wer links vom neuen leeren Platz sitzt, macht weiter.',
		motiv: 'sessel',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'jurtenkreis',
		titel: 'Jurtenkreis',
		kurz: 'Abwechselnd nach innen und außen lehnen',
		alterVon: 8,
		alterBis: 15,
		ort: 'beides',
		dauer: 10,
		gruppe: '10–30 Kinder (gerade Zahl)',
		material: [],
		ablauf:
			'Alle stehen im Kreis, fassen sich an den Händen und zählen „eins, zwei“ durch. Auf ein Zeichen lehnen sich alle Einser langsam nach innen und alle Zweier nach außen. Die Füße bleiben fest stehen. Wenn der Kreis hält, wird getauscht.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'planetenbahnen',
		titel: 'Planetenbahnen',
		kurz: 'Mehrere Bälle auf festen Bahnen durch den Kreis',
		alterVon: 6,
		alterBis: 15,
		ort: 'beides',
		dauer: 15,
		gruppe: '6–25 Kinder',
		material: ['3–5 verschiedene Bälle'],
		ablauf:
			'Im Kreis wird ein Ball so geworfen, dass jedes Kind ihn genau einmal bekommt. Vorher wird der Name gerufen. Die Reihenfolge wird geübt, bis sie sitzt. Dann kommt ein zweiter und dritter Ball auf derselben Bahn dazu, zuletzt einer in die Gegenrichtung.',
		motiv: 'ball',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'schattengehen',
		titel: 'Schattengehen',
		kurz: 'Ein Kind geht, sein Schatten macht alles nach',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '2–30 Kinder in Paaren',
		material: [],
		ablauf:
			'In Paaren geht ein Kind durch den Raum, das andere folgt dicht dahinter als Schatten. Der Schatten macht jede Bewegung nach: schleichen, hüpfen, winken, stehen bleiben. Die Bewegungen sollen so sein, dass der Schatten mitkommt. Nach einer Weile tauschen die Rollen.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'statue-bauen',
		titel: 'Statue bauen',
		kurz: 'Nacheinander zu einem gemeinsamen Denkmal werden',
		alterVon: 6,
		alterBis: 15,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '4–30 Kinder',
		material: [],
		ablauf:
			'Die Gruppe sucht sich ein Thema, z. B. Bauernhof oder Zirkus. Ein Kind stellt sich in Pose in die Mitte. Nacheinander bauen sich die anderen passend dazu ein, bis eine große Statue entsteht. Die Leitung macht ein Foto im Kopf, dann geht es mit einem neuen Thema weiter.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'spiegel',
		titel: 'Spiegel',
		kurz: 'Bewegungen des Gegenübers genau spiegeln',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '2–30 Kinder in Paaren',
		material: [],
		ablauf:
			'Zwei Kinder stehen sich gegenüber. Eines bewegt sich langsam, das andere ist der Spiegel und macht alles genau gleichzeitig nach. Nach einer Weile wird getauscht. Als Zerrspiegel werden die Bewegungen größer oder kleiner nachgemacht.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'regen-machen',
		titel: 'Regen machen',
		kurz: 'Gemeinsam ein Gewitter mit den Händen',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 5,
		gruppe: '8–30 Kinder',
		material: [],
		ablauf:
			'Alle sitzen im Kreis und schließen die Augen. Die Leitung beginnt ein Geräusch und gibt es im Kreis weiter: Hände reiben, schnippen, klatschen, auf die Oberschenkel patschen, stampfen. Jedes Kind macht nach, sobald es das Geräusch vom Nachbarn hört. Dann wird der Regen in umgekehrter Reihenfolge wieder leiser, bis es still ist.',
		motiv: 'sessel',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'wasserreichen',
		titel: 'Wasserreichen',
		kurz: 'Wasser von Becher zu Becher, nur mit den Zähnen',
		alterVon: 7,
		alterBis: 15,
		ort: 'draussen',
		dauer: 10,
		gruppe: '6–25 Kinder',
		material: ['Ein Pappbecher je Kind', 'Wasser (drinnen: Reis)'],
		ablauf:
			'Alle stehen im Kreis und halten einen Becher mit den Zähnen. Der erste Becher ist mit Wasser gefüllt. Ohne Hände wird das Wasser in den Becher des Nachbarn geschüttet und so weiter. Am Ende schaut die Gruppe, wie viel noch übrig ist.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'geschichten-kueche',
		titel: 'Geschichten-Küche',
		kurz: 'Drei Zettel aus dem Topf, eine neue Geschichte',
		alterVon: 8,
		alterBis: 15,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '3–20 Kinder',
		material: ['Ein Topf', 'Viele kleine Zettel', 'Stifte'],
		ablauf:
			'Alle schreiben Begriffe auf Zettel und werfen sie in den Topf. Nacheinander zieht ein Kind drei Zettel und erzählt eine kurze Geschichte, in der alle drei vorkommen. Als Variante errät die Gruppe danach, welche drei Begriffe es waren.',
		motiv: 'karten',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'rundumgeschichte',
		titel: 'Rundumgeschichte',
		kurz: 'Eine Geschichte, die im Kreis weitererzählt wird',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '4–20 Kinder',
		material: ['Ein Erzählgegenstand (z. B. ein Stein)'],
		ablauf:
			'Wer den Erzählgegenstand hält, erzählt die Geschichte ein paar Sätze weiter und gibt ihn dann weiter. Das nächste Kind knüpft genau dort an. Die Gruppe kann vorher einen Titel festlegen. Die letzte Person findet ein Ende.',
		motiv: 'sessel',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'rundumcomic',
		titel: 'Rundumcomic',
		kurz: 'Leere Sprechblasen reihum füllen',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '3–20 Kinder',
		material: ['Comicstreifen mit leeren Sprechblasen', 'Stifte'],
		ablauf:
			'Jedes Kind bekommt einen Comicstreifen, in dem die Sprechblasen leer sind. Es füllt die Blasen im ersten Bild und gibt den Streifen weiter. Das nächste Kind schreibt das zweite Bild, und so weiter. Am Ende werden die Comics vorgelesen oder nachgespielt.',
		motiv: 'zeichnen',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'musikmalerei',
		titel: 'Musikmalerei',
		kurz: 'Malen, was die Musik erzählt',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '1–30 Kinder',
		material: ['Packpapier', 'Wachsmalkreiden oder Farben', 'Musikbox'],
		ablauf:
			'Die Leitung spielt kurze, sehr unterschiedliche Musikstücke. Die Kinder malen dazu, was sie hören und fühlen, ohne zu überlegen. Beim nächsten Stück wechselt die Stimmung. In Kleingruppen kann auch gemeinsam auf einem großen Bogen gemalt werden. Zum Schluss werden die Bilder wie in einer Ausstellung angeschaut.',
		motiv: 'zeichnen',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'kutschenfahrt',
		titel: 'Kutschenfahrt',
		kurz: 'Pferde ziehen die Kutsche auf einer Decke',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–30 Kinder in Dreier- oder Vierergruppen',
		material: ['Eine Decke je Gruppe', 'Glatter Boden'],
		ablauf:
			'In jeder Gruppe sitzt ein Kind als Kutscher auf der Decke, die anderen sind Pferde und ziehen an den Zipfeln. Der Kutscher lenkt mit Zurufen oder Zeichen. Langsam fahren, damit niemand umfällt. Nach jeder Fahrt wechselt der Kutscher.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'schrittwechsel',
		titel: 'Schrittwechsel',
		kurz: 'Jedes Feld hat seine eigene Gangart',
		alterVon: 6,
		alterBis: 12,
		ort: 'beides',
		dauer: 10,
		gruppe: '4–30 Kinder',
		material: ['Kreide oder Malerkrepp', 'Vier Schilder', 'Musikbox (freiwillig)'],
		ablauf:
			'Der Platz wird in vier Felder geteilt, jedes hat ein Schild mit einer Gangart, z. B. auf Zehenspitzen, rückwärts, hüpfend, wie ein Roboter. Alle bewegen sich kreuz und quer und wechseln die Gangart bei jedem Feld. Bei „Schritte halt!“ frieren alle ein. Dann werden die Schilder getauscht.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	{
		id: 'ruftwister',
		titel: 'Ruftwister',
		kurz: 'Nur so viele Körperteile am Boden wie angesagt',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '3–20 Kinder',
		material: ['Zettel mit Ansagen'],
		ablauf:
			'Die Leitung ruft eine Ansage, z. B. „Sieben Füße und drei Hände“. Die Gruppe muss sich so halten, dass genau so viele Körperteile den Boden berühren. Dafür stützen und halten sich alle gegenseitig. Die Ansagen werden immer kniffliger.',
		quelle: 'Idee: spiele.wien.jungschar.at'
	},
	// Eigene Spielideen des Users (Ordner „Spielideen“, User 30.11.).
	{
		id: 'stress',
		titel: 'Stress!',
		varianten: [
			'Langsame Runde zum Lernen, dann immer schneller.',
			'In Paaren spielen statt einzeln.'
		],
		kurz: 'Rasantes Kartenspiel zu zweit, beide spielen gleichzeitig',
		alterVon: 8,
		alterBis: 99,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '2 Personen',
		material: ['Rummykarten: zwei gleiche Sätze mit verschiedenen Rückseiten'],
		ablauf:
			'Jede Person bekommt einen ganzen Kartensatz, mischt ihn und legt ihn verdeckt vor sich. Davon deckt jede drei Karten offen auf. Dann decken beide gleichzeitig eine Karte als eigenen Ablagestapel in der Mitte auf. Ab jetzt spielen beide gleichzeitig: Offene Karten dürfen auf einen der beiden Stapel, wenn sie genau einen Wert höher oder niedriger sind. Für jede abgelegte Karte wird sofort eine neue aufgedeckt. Wer zuerst keine Karten mehr hat, gewinnt.',
		regeln: [
			{
				titel: 'Reihenfolge',
				text: 'Nur der Wert zählt, die Farbe nicht. Nach dem König kommt das Ass, nach dem Ass die 2.'
			},
			{
				titel: 'Niemand kann legen',
				text: 'Beide decken gleichzeitig die oberste verdeckte Karte auf und legen sie auf ihren Stapel in der Mitte.'
			},
			{
				titel: 'Stress!',
				text: 'Liegen oben auf beiden Stapeln gleiche Werte, schlagen beide auf die Stapel und rufen „Stress!“. Wer langsamer war, nimmt beide Stapel unter den eigenen verdeckten Stapel.'
			},
			{
				titel: 'Ende',
				text: 'Gewonnen hat, wessen verdeckter Stapel leer ist und wer alle offenen Karten abgelegt hat.'
			}
		],
		motiv: 'karten',
		quelle: 'Eigene Spielidee (Ordner „Spielideen“)'
	},
	{
		id: 'chef-patron',
		titel: 'Chef-Patron',
		kurz: 'Rhythmus- und Reaktionsspiel mit Positionen',
		alterVon: 9,
		alterBis: 99,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '5–20 Personen',
		material: ['Sessel im Kreis oder in einer Reihe'],
		ablauf:
			'Die Plätze haben feste Namen: Chef, Patron, dann 1, 2, 3 und so weiter. Alle spielen gemeinsam einen Rhythmus aus vier Schlägen: Schenkel, Klatschen, linker Daumen, rechter Daumen. Beim linken Daumen sagt die Person, die dran ist, ihre eigene Position, beim rechten Daumen die Position, an die sie weitergibt. Der Chef beginnt, weitergeben darf man an jede Position. Wer den Rhythmus verpasst oder sich verspricht, setzt sich ganz ans Ende und alle dahinter rücken einen Platz auf.',
		regeln: [
			{
				titel: 'Der Rhythmus',
				text: '1 Schenkel, 2 Klatschen, 3 linker Daumen über die Schulter plus eigene Position, 4 rechter Daumen plus Zielposition.'
			},
			{ titel: 'Beispiel', text: '„Chef … vier!“ – dann ist Position 4 dran: „Vier … Patron!“' },
			{
				titel: 'Fehler',
				text: 'Rhythmus verpasst, falsche Position, Bewegung vergessen: ganz nach hinten. Macht der Chef einen Fehler, wird der Patron neuer Chef.'
			},
			{
				titel: 'Tempo',
				text: 'Vorher ein Anfangstempo ausmachen. Je schneller, desto schwieriger.'
			}
		],
		motiv: 'sessel',
		quelle: 'Eigene Spielidee (Ordner „Spielideen“)'
	},
	// Aus dem Handout „Spiele & Methoden – Ideen für deine Gruppenstunde“ (Diözese Linz), in eigenen Worten.
	{
		id: 'schneeballschlacht-kennenlernen',
		titel: 'Kennenlern-Schneeballschlacht',
		kurz: 'Papierschneebälle mit Steckbriefen werfen und raten',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–30 Kinder',
		material: ['Ein weißes Blatt je Kind', 'Stifte', 'Musikbox'],
		ablauf:
			'Jedes Kind schreibt drei Dinge über sich auf ein Blatt, z. B. „Ich spiele gern Fußball“, und knüllt es zu einem Schneeball. Solange die Musik läuft, wird kreuz und quer geworfen. Stoppt sie, schnappt sich jedes Kind einen Schneeball. Im Sesselkreis wird einer nach dem anderen vorgelesen und gemeinsam geraten, wem er gehört. Jüngere Kinder zeichnen statt zu schreiben.',
		motiv: 'zeichnen',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'fragestunde-leitung',
		titel: 'Wer ist es? Die Leitung raten',
		kurz: 'Zu welcher Leiterin passt dieser Satz?',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: 'Ab 8 Kinder, mehrere Leiter',
		material: ['Vorbereitete Sätze über die Leiter'],
		ablauf:
			'Jede Leiterin und jeder Leiter schreibt vorher drei Dinge über sich auf, z. B. „Ich habe zwei Hunde“. Die Leiter stellen sich in verschiedenen Ecken auf. Ein Satz wird vorgelesen, und die Kinder laufen zu der Person, zu der er ihrer Meinung nach passt. Dann wird aufgelöst und kurz nachgefragt.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'memory-kennenlernen',
		titel: 'Memory-Kennenlernspiel',
		kurz: 'Karten tauschen, Partner finden, eine Frage beantworten',
		alterVon: 10,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '10–30 Kinder',
		material: ['Memorykarten (je Paar zwei gleiche)', 'Liste mit Fragen'],
		ablauf:
			'Alle bekommen verdeckt eine Karte und tauschen sie zwei, drei Minuten lang so oft wie möglich. Dann suchen alle die Person mit der gleichen Karte. Die Leitung stellt eine Frage, z. B. „Welches Tier wärst du einen Tag lang?“, und die Paare erzählen einander eine Minute lang. Dann wird wieder getauscht.',
		motiv: 'karten',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'spots-in-movement',
		titel: 'Spots in Movement',
		kurz: 'Zur Musik bewegen, beim Stopp eine Aufgabe',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '12–40 Kinder',
		material: ['Musikbox'],
		ablauf:
			'Alle bewegen sich zur Musik durch den Raum. Stoppt die Musik, ruft die Leitung eine Aufgabe, die alle schnell erledigen: möglichst vielen die Hand geben, alle vier Wände berühren, jemanden mit der gleichen Augenfarbe finden, High Fives sammeln. Geht die Musik weiter, laufen alle wieder.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'namenspantomime',
		titel: 'Namenspantomime',
		kurz: 'Den eigenen Namen Buchstabe für Buchstabe vorspielen',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: [],
		ablauf:
			'Jedes Kind überlegt sich für jeden Buchstaben seines Namens etwas zum Vorspielen, z. B. D wie Detektiv, E wie Engel. Reihum wird gespielt und die Gruppe rät den Namen. Kennen sich alle schon, bekommt jedes Kind einen anderen Namen aus der Gruppe ins Ohr geflüstert.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'zwei-wahrheiten-eine-luege',
		titel: 'Zwei Wahrheiten, eine Lüge',
		varianten: [
			'Zu einem Thema, z. B. „Mein schönster Ferientag“.',
			'In Kleingruppen, die zusammen eine Lüge erfinden.'
		],
		kurz: 'Herausfinden, welcher Satz geflunkert ist',
		alterVon: 9,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–30 Kinder',
		material: ['Papier', 'Stifte'],
		ablauf:
			'Alle schreiben heimlich zwei wahre Sätze und einen erfundenen über sich auf. In Zweier- oder Dreierteams wird nachgefragt, um die Lüge zu entlarven. Danach stellen sich alle in der großen Runde vor und die Gruppe rät mit. Für Jüngere gibt es einen vorgedruckten Zettel zum Ausfüllen.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'ist-weniger-mehr',
		titel: 'Ist weniger mehr?',
		kurz: 'So viele Dinge erzählen, wie man genommen hat',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: ['Eine Packung Gummibärchen oder eine Klopapierrolle'],
		ablauf:
			'Die Packung wandert durch den Kreis: „Nimm dir so viele, wie du in der nächsten Zeit brauchst.“ Manche nehmen fünf, manche zwei. Erst dann wird verraten: Jede und jeder erzählt so viele Dinge über sich, wie Stück in der Hand liegen. Danach darf gegessen werden.',
		motiv: 'sessel',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'schaetz-mal',
		titel: 'Schätz mal!',
		kurz: 'Schätzfragen über die eigene Gruppe',
		alterVon: 9,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '8–30 Kinder in Teams',
		material: ['Papier', 'Stifte', 'Plakat'],
		ablauf:
			'Die Teams bekommen Schätzfragen über die Gruppe, z. B. „Wie viele Haustiere haben wir alle zusammen?“ oder „Wie alt sind wir gemeinsam?“. Jedes Team schreibt seine Schätzung auf, die Leitung sammelt sie am Plakat. Dann wird in der Runde nachgezählt und geschaut, wer am nächsten dran war.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'thai-schrei',
		titel: 'Thai-Schrei',
		kurz: 'Gemeinsam laut werden, mit einem Schritt in die Mitte',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 5,
		gruppe: '6–50 Kinder',
		material: [],
		ablauf:
			'Alle stehen im Kreis und zählen gemeinsam „3, 2, 1“. Dann rufen alle so laut sie können „Thai!“, machen mit dem rechten Bein einen Schritt in die Mitte und führen die Hand wie ein Schwert von oben nach unten. Das wird ein paar Mal wiederholt, jedes Mal lauter.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'i-say-yeah',
		titel: 'I say yeah!',
		kurz: 'Vorsprech- und Bewegungsspiel zum Wachwerden',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 5,
		gruppe: '6–50 Kinder',
		material: [],
		ablauf:
			'Die Leitung spricht und zeigt vor, alle machen nach: „I say yeah“ mit Daumen hoch, „I say no“ mit Daumen runter, „I say yeah no yeah“ mit hoch, runter, hoch, dann „Karumba“ mit Wellenhänden nach oben, „Kasamba“ nach unten und „En pirouette“ mit einer Drehung. Zum Schluss rufen alle „Oh yeah!“. Einmal laut, einmal leise, einmal ganz schnell.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'dackel-waldemar',
		titel: 'Mein Dackel Waldemar',
		kurz: 'Bewegungsreim für die Kleinen',
		alterVon: 6,
		alterBis: 9,
		ort: 'beides',
		dauer: 5,
		gruppe: '6–30 Kinder',
		material: [],
		ablauf:
			'Die Leitung spricht einen kurzen Reim über einen Dackel und zeigt zu jedem Wort eine Bewegung: auf sich zeigen, den kleinen Dackel andeuten, ein Dach über dem Kopf, einen Regenbogen in die Luft, auf der Stelle gehen und zum Schluss mit den Beinen wackeln. Alle machen nach. Dann geht es schneller, leiser oder lauter.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'hannes-knopffabrik',
		titel: 'Hannes in der Knopffabrik',
		kurz: 'Mit jeder Runde dreht ein Körperteil mehr',
		alterVon: 6,
		alterBis: 12,
		ort: 'beides',
		dauer: 5,
		gruppe: '6–50 Kinder',
		material: [],
		ablauf:
			'Die Leitung erzählt: Hannes arbeitet in einer Knopffabrik, der Chef fragt „Hast du Zeit?“, alle rufen „Jou!“, und Hannes soll einen Knopf mit der rechten Hand drehen. Alle drehen weiter. In jeder Runde kommt ein Körperteil dazu: linke Hand, rechter Fuß, linker Fuß, Kopf. Wenn nichts mehr geht, rufen alle zum Schluss laut „Nein!“.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'capture-the-gift',
		titel: 'Capture the Gift',
		kurz: 'Die Gegenstände der anderen ins eigene Feld holen',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 30,
		gruppe: '10–40 Kinder in zwei Teams',
		material: ['Seil oder Absperrband', 'Sechs Gegenstände je Team (Holzklötze, Steine)'],
		ablauf:
			'Das Gelände wird in zwei Hälften geteilt, in jeder liegt ein Kreis mit sechs Gegenständen. Ziel ist es, die Gegenstände der anderen in den eigenen Kreis zu holen. Wer in der fremden Hälfte abgeschlagen wird, versteinert mit ausgestreckten Armen. Ein Kind aus dem eigenen Team befreit durch Berühren, dann gehen beide sicher zurück. Statt Gegenständen gehen auch Begriffe zum Thema der Stunde.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'chaosspiel',
		titel: 'Chaosspiel',
		varianten: [
			'Zu einem Thema, z. B. Advent oder Lager.',
			'Mit Würfel, der die Zahl der Felder bestimmt.'
		],
		kurz: 'Würfeln, die Zahl im Gelände suchen, Aufgabe lösen',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 60,
		gruppe: '8–40 Kinder in 2er- oder 3er-Teams',
		material: [
			'Spielplan mit Feldern 1–100',
			'Würfel',
			'Spielfiguren',
			'100 Kärtchen mit Zahl und Codewort',
			'Aufgabenliste'
		],
		ablauf:
			'Im Gelände hängen 100 Kärtchen mit Zahlen, hinter jeder steht ein Codewort. Die Teams würfeln bei der Leitung und suchen das Kärtchen mit der Zahl ihres neuen Feldes. Sie merken sich das Codewort, ohne das Kärtchen mitzunehmen, und sagen es der Leitung. Dann gibt es eine kleine Aufgabe und es wird weitergewürfelt. Ziel ist das Feld 100.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'klopfspiel',
		titel: 'Klopfspiel',
		kurz: 'Versteckte Klopfer nach Gehör finden',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 30,
		gruppe: '12–30 Kinder',
		material: ['Spielkarten (drei je Klopfer)', 'Etwas zum Klopfen'],
		ablauf:
			'Ein paar Kinder verstecken sich als Klopfer im Gelände und bekommen je drei Karten. Alle ein bis zwei Minuten klopfen sie dreimal. Die anderen versuchen, die Klopfer nach dem Geräusch zu finden. Wer einen Klopfer findet, bekommt eine Karte. Hat ein Klopfer keine Karte mehr, wechselt er zu den Suchenden.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'alles-banane',
		titel: 'Alles Banane',
		kurz: 'Die Welt in Bananenlängen vermessen',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 30,
		gruppe: '8–30 Kinder in Kleingruppen',
		material: ['Eine gleich lange Banane je Gruppe', 'Liste mit Messaufträgen', 'Stifte'],
		ablauf:
			'Jede Kleingruppe bekommt eine Banane und eine Liste: Wie viele Bananen lang ist die Kirche? Wie hoch ist die Pfarrhoftür? Welchen Umfang hat das Auto der Leitung? Die Gruppen messen und schreiben auf. Am Ende werden die Ergebnisse verglichen und die Bananen gemeinsam gegessen.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'elektrischer-draht',
		titel: 'Elektrischer Draht',
		kurz: 'Alle über ein Seil, ohne es zu berühren',
		alterVon: 10,
		alterBis: 14,
		ort: 'draussen',
		dauer: 20,
		gruppe: '6–15 Kinder',
		material: ['Ein langes Seil zwischen zwei Bäumen (ca. 1 m hoch)', 'Weiche Wiese'],
		ablauf:
			'Zwischen zwei Bäumen hängt ein Seil, der elektrische Draht. Die ganze Gruppe muss hinüber, ohne ihn zu berühren, und niemand darf allein darüberspringen. Unter dem Seil hindurch darf geholfen werden. Die Leitung achtet auf sichere Hilfestellung. Danach wird besprochen, wie es geklappt hat und wo wir im Alltag einander brauchen.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'pferderennen',
		titel: 'Pferderennen',
		kurz: 'Ein Rennen mit Händen, Kurven und Hindernissen',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–40 Kinder',
		material: [],
		ablauf:
			'Alle stehen eng im Kreis und klopfen auf die Oberschenkel, die Pferde traben los. Die Leitung erzählt das Rennen und alle reagieren: In der Rechtskurve lehnen sich alle nach rechts, beim Hindernis springen alle mit den Armen hoch, am Wassergraben klopfen alle auf den Mund, auf der Holzbrücke auf die Brust, bei der Tribüne kreischen und klatschen alle. Erst laufen die alten Pferde, dann die jungen, zum Schluss die Profis, jede Runde schneller.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'ausschuetteln',
		titel: 'Ausschütteln',
		kurz: 'Zur Musik laufen und Körperteile ausschütteln',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 5,
		gruppe: '6–40 Kinder',
		material: ['Musikbox'],
		ablauf:
			'Zu schneller Musik laufen alle durch den Raum. Stoppt die Musik, ruft ein Kind einen Körperteil, z. B. linker Fuß. Geht die Musik weiter, schütteln alle beim Laufen diesen Körperteil aus. Bei „Hoppla!“ wird der ganze Körper durchgeschüttelt. Als Variante wird in Zeitlupe geschüttelt.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'im-tierstall',
		titel: 'Im Tierstall',
		kurz: 'Am Geräusch erraten, wie viele Tiere im Stall sind',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: [],
		ablauf:
			'Ein Kind ist der Bauer und schließt die Augen. Die Leitung flüstert allen anderen ein Tier zu, z. B. dreimal Schwein, fünfmal Katze. Auf „Los“ öffnet der Bauer die Augen, darf sich aber nicht bewegen, und alle machen gleichzeitig ihr Tiergeräusch. Der Bauer schätzt, wie viele Tiere welcher Art im Stall stehen.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'evolution',
		titel: 'Evolution',
		kurz: 'Vom Ei zum Menschen mit Schere, Stein, Papier',
		alterVon: 7,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '10–40 Kinder',
		material: [],
		ablauf:
			'Alle beginnen als Ei und watscheln in der Hocke herum. Treffen sich zwei der gleichen Stufe, spielen sie Schere, Stein, Papier. Wer gewinnt, steigt auf, wer verliert, steigt ab. Die Stufen: Ei, Vogel mit Flügeln, Dinosaurier mit Klauen, Gorilla, der auf die Brust trommelt, und schließlich Mensch. Wer Mensch ist, feuert die anderen an.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'schreimauer',
		titel: 'Schreimauer',
		kurz: 'Ein Wort durch eine laute Mauer schicken',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '14–40 Kinder in drei Gruppen',
		material: [],
		ablauf:
			'Drei Gruppen: Sender und Empfänger stehen sich mit Abstand gegenüber, dazwischen steht die Schreimauer. Die Sender einigen sich leise auf ein Wort zu einem Thema und rufen es hinüber. Die Mauer versucht, es laut zu übertönen. Errät die Empfängergruppe das Wort, wechseln die Rollen.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'zip-zap-boing',
		titel: 'Zip, Zap, Boing',
		varianten: [
			'Mit einem neuen Wort, das die Richtung ändert.',
			'Ohne Ausscheiden, nur mit Lachen.'
		],
		kurz: 'Einen Impuls blitzschnell durch den Kreis schicken',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: [],
		ablauf:
			'Alle stehen im Kreis. Mit Klatschen und „Zip“ geht der Impuls nach links, mit Klatschen und „Zap“ nach rechts. Mit „Boing“ und einer Pritschbewegung wird er an irgendwen im Kreis geschickt, dabei gut anschauen. Wer den Impuls bekommt, entscheidet, wie es weitergeht. Mit der Zeit wird es schneller.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'mond-und-satellit',
		titel: 'Mond und Satellit',
		kurz: 'Heimlich den eigenen Mond dreimal umkreisen',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 5,
		gruppe: '8–40 Kinder',
		material: [],
		ablauf:
			'Alle stehen im Kreis und suchen sich im Kopf ein anderes Kind als ihren Mond aus. Gleichzeitig ist jedes Kind selbst Satellit. Auf ein Zeichen umkreisen alle ihren Mond dreimal, ohne dass der Mond merkt, wer sein Satellit ist. Danach wird erzählt, wer wen ausgesucht hatte.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'haende-hoch',
		titel: 'Hände hoch!',
		kurz: 'Die Nachbarn heben die Hand, die Mitte nicht',
		alterVon: 7,
		alterBis: 14,
		ort: 'beides',
		dauer: 5,
		gruppe: '8–30 Kinder',
		material: [],
		ablauf:
			'Alle stehen im Kreis. Die Leitung zeigt auf ein Kind und ruft „Hände hoch!“. Das Kind selbst lässt die Hände unten, das Kind rechts davon hebt den linken Arm, das Kind links davon den rechten Arm. Die Leitung wird immer schneller. Wer sich vertut, ruft beim nächsten Mal.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'change-it',
		titel: 'Change it!',
		kurz: 'Was hat sich im Kreis verändert?',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–25 Kinder',
		material: [],
		ablauf:
			'Ein Kind geht vor die Tür. Im Kreis wird etwas verändert: Zwei tauschen Jacken oder Plätze, eine Uhr wandert weiter, jemand bindet sich die Haare zusammen. Das Kind kommt zurück und errät, was anders ist.',
		motiv: 'sessel',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'flip-flop',
		titel: 'Flip-Flop',
		varianten: [
			'Mit Zahlen statt Wörtern.',
			'Langsam beginnen, bei jedem Fehler wird es wieder langsamer.'
		],
		kurz: 'Laufrichtung oder Blickrichtung wechseln',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 5,
		gruppe: '12–40 Kinder',
		material: [],
		ablauf:
			'Alle laufen im Kreis in eine Richtung. Bei „Flip“ ändert sich die Laufrichtung, der Blick bleibt gleich, also geht es rückwärts weiter. Bei „Flop“ dreht sich der Blick, aber die Laufrichtung bleibt. Die Kommandos kommen immer schneller.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'sesselbalance',
		titel: 'Sesselbalance',
		kurz: 'Gekippte Sessel balancieren und weiterwandern',
		alterVon: 9,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '8–25 Kinder',
		material: ['Ein Sessel je Kind im Kreis'],
		ablauf:
			'Alle stehen hinter einem Sessel und kippen ihn auf die Hinterbeine, sodass sie ihn mit einer Hand balancieren. Auf ein Signal lassen alle los und gehen einen Sessel weiter, bevor ihrer umfällt. Klappt es, geht es zwei Sessel weiter, schneller oder in die andere Richtung.',
		motiv: 'sessel',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'wo-is-mei-hansi',
		titel: 'Wo is mei Hansi?',
		kurz: 'Das Quietschhuhn unbemerkt über die Linie schmuggeln',
		alterVon: 7,
		alterBis: 14,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–25 Kinder',
		material: ['Ein Quietschhuhn oder Stofftier'],
		ablauf:
			'Wie bei „Ochs am Berg“: Vorne steht ein Kind mit dem Rücken zur Gruppe, hinter ihm liegt das Huhn Hansi. Während es „Wo is mei Hansi?“ ruft, schleichen die anderen näher. Dreht es sich um, müssen alle erstarren, wer sich bewegt, geht zurück zur Linie. Die Gruppe schnappt sich das Huhn und reicht es heimlich weiter. Ist es unbemerkt über der Startlinie, hat die Gruppe gewonnen. Errät das Kind vorne, wer Hansi hat, geht es von vorne los.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'reifen-im-kreis',
		titel: 'Reifen im Kreis',
		kurz: 'Einen Reifen ohne Hände durch den Kreis bringen',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: ['1–2 Hula-Hoop-Reifen'],
		ablauf:
			'Alle stehen im Kreis und geben sich die Hände, an einer Stelle hängt ein Reifen zwischen zwei Händen. Der Reifen soll einmal ganz herumwandern, ohne dass jemand loslässt. Alle steigen und schlüpfen durch. Für Fortgeschrittene laufen zwei Reifen in entgegengesetzte Richtungen.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'dirigent',
		titel: 'Dirigent',
		kurz: 'Wer gibt im Kreis die Bewegungen vor?',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '8–25 Kinder',
		material: [],
		ablauf:
			'Ein Kind geht kurz hinaus. Die Gruppe bestimmt heimlich einen Dirigenten, der Bewegungen vormacht, und alle machen sofort mit. Die Bewegungen wechseln immer wieder. Das Kind kommt zurück, stellt sich in die Mitte und errät, wer dirigiert.',
		motiv: 'sessel',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'eisbaer-und-robbe',
		titel: 'Eisbär und Robbe',
		varianten: [
			'Draußen auf großer Fläche mit zwei Eisbären.',
			'Gefangene Robben werden zu Eisschollen, auf denen andere kurz sicher sind.'
		],
		kurz: 'Fangen, bei dem man sich bei Paaren einhängt',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '10–30 Kinder',
		material: [],
		ablauf:
			'Alle stehen eingehakt in Paaren im Raum verteilt. Ein Paar löst sich: Eines ist der brüllende Eisbär, das andere die Robbe, die flüchtet. Hängt sich die Robbe bei einem Paar ein, ist sie sicher, und das Kind auf der anderen Seite wird zum neuen Eisbär. Der bisherige Eisbär wird zur Robbe. Wird die Robbe gefangen, tauschen die beiden die Rollen.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'fette-beute',
		titel: 'Fette Beute',
		kurz: 'Schätze ins Lager bringen, den Lebensfaden schützen',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 30,
		gruppe: '8–40 Kinder in zwei Teams',
		material: ['Tennisbälle oder andere Schätze', 'Ein Band je Kind als Lebensfaden'],
		ablauf:
			'Alle stecken sich hinten ein Band in den Hosenbund. In der Mitte des Feldes liegen viele Schätze, beide Teams bringen so viele wie möglich in ihr Lager. Wer einen Lebensfaden verliert, bringt seinen Schatz zurück in die Mitte und holt sich im Lager einen neuen Faden. Nach der Spielzeit werden die Schätze gezählt.',
		motiv: 'ball',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'ruebi-duebi',
		titel: 'Rübi Dübi',
		kurz: 'Zungenbrecher-Zahlenspiel im Kreis',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '8–25 Kinder',
		material: ['Ein Stempel oder Sticker'],
		ablauf:
			'Alle zählen durch. Nummer 1 beginnt: „Ich bin der Rübi Dübi Nummer 1, habe noch keinen Dübi, wie viele Dübi hat der Rübi Dübi Nummer …?“ und nennt eine Zahl. Diese Nummer macht weiter. Wer sich verspricht, bekommt einen Dübi, also einen Stempel auf den Arm, und muss ihn ab jetzt im Spruch nennen.',
		motiv: 'sessel',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'der-gute-hirte',
		titel: 'Der gute Hirte',
		kurz: 'Blinde Schafe nur mit Zeichen in den Stall führen',
		alterVon: 10,
		alterBis: 14,
		ort: 'beides',
		dauer: 40,
		gruppe: '6–15 Kinder',
		material: ['Ein langes Seil für den Stall', 'Augenbinden'],
		ablauf:
			'Mit dem Seil wird ein Stall mit Tür gelegt. Die Gruppe hat 15 Minuten, um Geräusch-Zeichen auszumachen, denn jede und jeder kann Hirte werden. Dann verbinden alle die Augen, die Leitung verteilt die Schafe und wählt den Hirten aus. Der Hirte darf weder reden noch berühren, nur die Zeichen geben und seinen Platz nicht verlassen. Ziel: Alle Schafe stehen im Stall. Danach wird darüber gesprochen.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'verschiebespiel',
		titel: 'Verschiebespiel',
		kurz: 'Auf Namensblättern Platz tauschen wie im Schiebepuzzle',
		alterVon: 9,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '8–20 Kinder',
		material: ['Ein A4-Blatt je Kind plus ein leeres', 'Dicke Stifte'],
		ablauf:
			'Alle schreiben ihren Namen groß auf ein Blatt. Die Leitung legt die Blätter verdeckt im Rechteck aus, eines bleibt leer. Jedes Kind stellt sich auf ein Blatt und dreht es um. Jetzt soll am Ende jede und jeder auf dem eigenen Namen stehen. Auf jedem Blatt darf nur eine Person stehen, und man bewegt sich nur gerade, nicht schräg.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'code-spiel',
		titel: 'Code-Spiel',
		kurz: 'Zahlen merken und stumm in der richtigen Reihenfolge aufdecken',
		alterVon: 10,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '8–20 Kinder',
		material: ['Ein Seil für einen großen Kreis', 'Zettel mit den Zahlen 1–30 (oder 1–50)'],
		ablauf:
			'Im Seilkreis liegen Zahlenzettel durcheinander. Die Gruppe hat fünf Minuten, sich eine Strategie zu überlegen und die Plätze zu merken. Dann geht sie hinaus und die Leitung dreht alle Zettel um. Zurück im Raum darf niemand mehr sprechen, und die Leitung gibt einen Code vor, z. B. erst alle geraden Zahlen der Reihe nach, dann die ungeraden. Vorher wird ausgemacht, wie viele Fehler erlaubt sind.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'finde-deine-herde',
		titel: 'Finde deine Herde',
		kurz: 'Blind mit Tiergeräuschen Gruppen finden',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–40 Kinder',
		material: ['Augenbinden', 'Kärtchen mit Tiernamen (gleich viele je Tier)'],
		ablauf:
			'Jedes Kind bekommt ein Kärtchen mit einem Tier und merkt es sich, ohne es zu zeigen. Dann setzen alle eine Augenbinde auf und machen ihr Tiergeräusch. Wer jemanden mit demselben Tier findet, hakt sich ein und sucht gemeinsam weiter. Ist die Herde komplett, dürfen die Augenbinden ab. So entstehen nebenbei Gruppen.',
		quelle: 'Handout „Spiele & Methoden“ (Diözese Linz)'
	},
	{
		id: 'ochs-am-berg',
		titel: 'Eins, zwei, drei – Ochs am Berg',
		kurz: 'Anschleichen, solange niemand schaut',
		alterVon: 5,
		alterBis: 10,
		ort: 'beides',
		dauer: 15,
		gruppe: '6–25 Kinder',
		material: [],
		varianten: [
			'Statt still stehen eine Figur einnehmen, die der Ochse ansagt.',
			'Für Große: Der Ochse darf jederzeit umdrehen, auch mitten im Ruf.'
		],
		ablauf:
			'Eine Person steht als Ochse mit dem Rücken zur Gruppe an einer Wand. Die anderen starten an einer Linie weit weg. Der Ochse ruft „Eins, zwei, drei – Ochs am Berg“ und dreht sich danach schnell um. Während des Rufens schleichen alle näher, beim Umdrehen müssen alle still stehen. Wer sich noch bewegt, geht zurück zur Startlinie. Wer zuerst den Ochsen abklatscht, ist als Nächstes dran.',
		klassiker: [{ ort: 'hofkirchen' }]
	},
	{
		id: 'sardinen',
		achtung: [
			'Grenzen des Spielbereichs vorher klar zeigen; keine Räume, die sich absperren lassen.'
		],
		titel: 'Sardinen',
		kurz: 'Verstecken umgekehrt: alle suchen eine Person',
		alterVon: 7,
		alterBis: 14,
		ort: 'beides',
		dauer: 20,
		gruppe: '6–20 Kinder',
		material: [],
		varianten: [
			'Abends im Pfarrheim mit gedämpftem Licht und Taschenlampen.',
			'Zwei Sardinen verstecken sich getrennt.'
		],
		ablauf:
			'Eine Person versteckt sich, alle anderen zählen gemeinsam bis 50. Dann suchen alle einzeln. Wer die versteckte Person findet, versteckt sich leise mit ihr am selben Ort. So wird das Versteck immer voller. Wer als Letztes dazukommt, versteckt sich in der nächsten Runde. Vorher klar sagen, welche Räume tabu sind.'
	},
	{
		id: 'voelkerball',
		titel: 'Völkerball, freundlich',
		kurz: 'Ballspiel zweier Teams mit Rückkehr ins Feld',
		alterVon: 8,
		alterBis: 15,
		ort: 'beides',
		dauer: 25,
		gruppe: '10–30 Kinder',
		material: ['weicher Schaumstoffball', 'Markierung für zwei Felder'],
		varianten: [
			'Mit zwei Bällen gleichzeitig.',
			'Wer abgeworfen ist, darf nur zurück, wenn ein Teamkind den Ball fängt.'
		],
		ablauf:
			'Zwei Teams stehen in zwei Feldern, hinter dem gegnerischen Feld gibt es einen Streifen für Abgeworfene. Geworfen wird nur unter Schulterhöhe. Wer getroffen wird, geht hinter das gegnerische Feld und wirft von dort weiter. Wer von hinten jemanden trifft, darf zurück ins eigene Feld. So scheidet niemand lange aus. Nach einer festen Zeit zählt, wer mehr Kinder im Feld hat.',
		regeln: [
			{ titel: 'Kopf', text: 'Treffer am Kopf zählen nicht, wer so wirft, gibt den Ball ab.' },
			{ titel: 'Fangen', text: 'Wer einen Ball fängt, ist nicht getroffen.' }
		]
	},
	{
		id: 'atomspiel',
		titel: 'Atomspiel',
		kurz: 'Durcheinanderlaufen und Gruppen bilden',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '10–40 Kinder',
		material: ['Musik (optional)'],
		varianten: [
			'Statt Zahlen: „Alle mit derselben Schuhfarbe“, „alle aus dem gleichen Monat“.',
			'Gut zum Einteilen von Teams: die letzte Zahl ist die Teamgröße.'
		],
		ablauf:
			'Alle laufen kreuz und quer durch den Raum. Die Leitung ruft eine Zahl, und alle bilden so schnell wie möglich Gruppen genau dieser Größe. Wer übrig bleibt, hilft beim nächsten Rufen. Danach laufen alle wieder los. Ohne Ausscheiden spielen, damit sich niemand ausgeschlossen fühlt.'
	},
	{
		id: 'stopptanz',
		titel: 'Stopptanz',
		kurz: 'Tanzen und bei Stille zur Figur erstarren',
		alterVon: 4,
		alterBis: 10,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '5–30 Kinder',
		material: ['Musik'],
		varianten: [
			'Beim Stopp eine bestimmte Figur: Baum, Stern, Schneemann.',
			'Zu zweit tanzen und gemeinsam erstarren.'
		],
		ablauf:
			'Die Musik läuft und alle tanzen. Stoppt die Musik, erstarren alle sofort wie eine Statue. Die Leitung schaut, ob sich noch jemand bewegt, und versucht die Statuen zum Lachen zu bringen, ohne sie zu berühren. Dann geht die Musik weiter.',
		motiv: 'sessel'
	},
	{
		id: 'plumpsack',
		titel: 'Der Plumpsack geht um',
		kurz: 'Kreisspiel mit Tuch und Laufen',
		alterVon: 5,
		alterBis: 10,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–25 Kinder',
		material: ['ein Tuch'],
		varianten: [
			'Statt Laufen hüpfen oder rückwärts gehen.',
			'Mit zwei Tüchern gleichzeitig für große Kreise.'
		],
		ablauf:
			'Alle sitzen im Kreis und schauen zur Mitte. Ein Kind geht mit einem Tuch außen herum, alle singen oder sprechen dazu. Unbemerkt legt es das Tuch hinter jemanden. Merkt das Kind es, läuft es dem Plumpsack hinterher. Schafft der Plumpsack es, sich auf den freien Platz zu setzen, geht das andere Kind weiter. Merkt das Kind es erst, wenn der Plumpsack wieder vorbeikommt, ist es selbst dran.',
		klassiker: [{ ort: 'hofkirchen' }]
	},
	{
		id: 'feuer-wasser-blitz',
		titel: 'Feuer, Wasser, Blitz',
		kurz: 'Kommandos, auf die alle schnell reagieren',
		alterVon: 5,
		alterBis: 11,
		ort: 'beides',
		dauer: 10,
		gruppe: '6–30 Kinder',
		material: [],
		varianten: [
			'Neue Kommandos dazu: „Wind“ (an der Wand festhalten), „Erdbeben“ (auf den Boden legen).',
			'Die Kinder erfinden selbst ein Kommando.'
		],
		ablauf:
			'Alle laufen durch den Raum. Bei „Feuer“ laufen alle in eine vorher bestimmte Ecke. Bei „Wasser“ suchen sich alle eine erhöhte Stelle, etwa eine Bank, oder halten die Füße hoch. Bei „Blitz“ werfen sich alle flach auf den Boden. Wer zuletzt reagiert, darf das nächste Kommando rufen.'
	},
	{
		id: 'chinesische-mauer',
		titel: 'Chinesische Mauer',
		kurz: 'Durch die Mauer laufen, die immer länger wird',
		alterVon: 7,
		alterBis: 14,
		ort: 'draussen',
		dauer: 15,
		gruppe: '10–30 Kinder',
		material: ['zwei Linien und ein breiter Streifen in der Mitte'],
		varianten: [
			'Die Mauer darf sich nur seitlich bewegen, mit Händen an der Hüfte.',
			'Wer gefangen wird, hält sich bei der Mauer an der Hand fest.'
		],
		ablauf:
			'Eine Person steht als Mauer im Streifen in der Mitte. Alle anderen versuchen auf ihr Zeichen, von einer Seite auf die andere zu laufen. Die Mauer darf den Streifen nicht verlassen und fängt durch Abklatschen. Wer gefangen ist, wird Teil der Mauer. Die Mauer wird so immer länger, bis niemand mehr durchkommt.'
	},
	{
		id: 'zublinzeln',
		titel: 'Zublinzeln',
		kurz: 'Paare im Kreis, ein Zwinkern holt zu sich',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '11–25 Kinder (ungerade)',
		material: ['Sessel für die Hälfte der Gruppe plus einen'],
		varianten: ['Stehend statt sitzend, die hinteren legen die Hände leicht auf die Schultern.'],
		ablauf:
			'Die Hälfte sitzt im Kreis, hinter jedem Sessel steht ein Kind mit den Händen auf dem Rücken. Ein Sessel ist leer, das Kind dahinter zwinkert jemandem Sitzenden zu. Dieses Kind versucht schnell zum leeren Sessel zu kommen. Merkt das Kind dahinter es rechtzeitig, hält es sanft an den Schultern fest. Nach einer Weile tauschen Sitzende und Stehende.',
		motiv: 'sessel'
	},
	{
		id: 'schuhsalat',
		titel: 'Schuhsalat',
		kurz: 'Alle Schuhe auf einen Haufen und schnell wiederfinden',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: ['die eigenen Schuhe'],
		varianten: [
			'Als Staffel: Jedes Team holt nacheinander je einen Schuh für ein Teamkind.',
			'Mit verbundenen Augen nur ertasten (nur ab 10).'
		],
		ablauf:
			'Alle ziehen ihre Schuhe aus und legen sie auf einen Haufen in der Mitte, dann wird gut gemischt. Auf ein Zeichen laufen alle los, suchen ihre Schuhe und ziehen sie an. Wer fertig ist, setzt sich hin. Vorher sagen: nicht werfen, nicht an fremden Schuhen ziehen.'
	},
	{
		id: 'teekesselchen',
		titel: 'Teekesselchen',
		kurz: 'Ein Wort mit zwei Bedeutungen erraten',
		alterVon: 8,
		alterBis: 14,
		ort: 'beides',
		dauer: 15,
		gruppe: '4–20 Kinder',
		material: ['Liste mit Wörtern (Bank, Schloss, Birne, Maus, Leiter …)'],
		varianten: [
			'Für Kleine: eine Person erklärt beide Bedeutungen allein.',
			'Mit Pantomime statt Worten.'
		],
		ablauf:
			'Zwei Kinder einigen sich leise auf ein Wort mit zwei Bedeutungen, etwa „Bank“. Abwechselnd beschreiben sie „ihr“ Teekesselchen, ohne das Wort zu sagen: „Mein Teekesselchen hat eine Lehne.“ – „Mein Teekesselchen hat viel Geld.“ Wer das Wort zuerst errät, sucht sich ein neues Paar.'
	},
	{
		id: 'kaiser-wie-weit',
		titel: 'Kaiser, wie weit darf ich reisen?',
		kurz: 'Fragen, Schritte zählen und als Erstes ankommen',
		alterVon: 5,
		alterBis: 10,
		ort: 'beides',
		dauer: 15,
		gruppe: '5–20 Kinder',
		material: [],
		varianten: [
			'Mit Tierschritten: zwei Froschhüpfer, drei Elefantenschritte, ein Ameisenschritt.',
			'Der Kaiser darf auch Schritte zurück schicken.'
		],
		ablauf:
			'Ein Kind ist Kaiserin oder Kaiser und steht weit weg mit dem Rücken zur Gruppe. Reihum fragen die Kinder an der Startlinie: „Kaiser, wie weit darf ich reisen?“ Der Kaiser antwortet etwa „drei Riesenschritte“ oder „fünf Mäuseschritte“. Wer zuerst beim Kaiser ankommt, übernimmt seine Rolle.'
	},
	// Ausbau 11.12.2026: Lücken bei draußen, Älteren, Kirchenjahr und ruhigen Spielen.
	// Überlieferte Spiele in eigenen Worten, ohne Markennamen.
	{
		id: 'brennball',
		titel: 'Brennball',
		kurz: 'Werfen, laufen, Male erreichen, bevor der Ball „brennt“',
		alterVon: 8,
		alterBis: 15,
		ort: 'draussen',
		dauer: 30,
		gruppe: '12–30 Kinder',
		material: ['weicher Ball', 'vier Markierungen als Male', 'ein Reifen als Brennmal'],
		klassiker: [{ ort: 'hofkirchen' }],
		varianten: [
			'Für Jüngere: Wer ein Mal erreicht, darf dort stehen bleiben und beim nächsten Wurf weiterlaufen.',
			'Mehrere Kinder dürfen gleichzeitig auf einem Mal stehen.'
		],
		ablauf:
			'Zwei Teams: Das eine wirft ab, das andere verteilt sich im Feld. Wer abwirft, schleudert den Ball weit ins Feld und läuft los, von Mal zu Mal. Das Feldteam holt den Ball, bringt ihn so schnell wie möglich in den Reifen und ruft „Brennt!“. Wer in diesem Moment zwischen zwei Malen unterwegs ist, scheidet für diese Runde aus. Wer einmal ganz herumkommt, bringt einen Punkt. Nach fünf Abwürfen oder wenn alle draußen sind, wechseln die Teams.'
	},
	{
		id: 'raeuber-gendarm',
		achtung: [
			'Spielgrenzen und ein Signal zum Sammeln vorher ausmachen.',
			'Nicht an Straßen spielen.'
		],
		titel: 'Räuber und Gendarm',
		kurz: 'Fangspiel mit Gefängnis und Befreien',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 30,
		gruppe: '10–30 Kinder',
		material: ['Bänder in zwei Farben', 'Markierung für das Gefängnis'],
		klassiker: [{ ort: 'hofkirchen' }],
		varianten: [
			'Mit Schatz: Die Räuber müssen zusätzlich Steine aus einem Versteck holen.',
			'Im Wald: Grenzen vorher gemeinsam ablaufen.'
		],
		ablauf:
			'Ein Drittel der Kinder sind Gendarmen, die anderen Räuber. Die Räuber bekommen eine Minute Vorsprung. Wer von einem Gendarmen abgeschlagen wird, geht ins Gefängnis. Ein Räuber, der noch frei ist, kann Gefangene durch Abklatschen befreien. Das Spiel endet, wenn alle Räuber im Gefängnis sind oder die Zeit um ist. Danach werden die Rollen getauscht.'
	},
	{
		id: 'tuchklau',
		titel: 'Tuchklau',
		kurz: 'Zwei Teams, eine Nummer, ein Tuch in der Mitte',
		alterVon: 6,
		alterBis: 12,
		ort: 'beides',
		dauer: 15,
		gruppe: '10–24 Kinder',
		material: ['ein Tuch oder Halstuch'],
		varianten: [
			'Zwei Nummern auf einmal aufrufen.',
			'Rechenaufgabe statt Nummer: „Drei plus zwei!“'
		],
		ablauf:
			'Zwei gleich große Teams stellen sich in zwei Reihen gegenüber auf, das Tuch liegt in der Mitte. In jedem Team bekommt jedes Kind eine Nummer, beide Teams haben dieselben Nummern. Die Leitung ruft eine Nummer. Die beiden Kinder mit dieser Nummer laufen zur Mitte und versuchen, das Tuch in ihre Reihe zu bringen, ohne von der anderen Person abgeschlagen zu werden. Gelingt es, bekommt das Team einen Punkt. Wird das Kind mit dem Tuch abgeschlagen, bekommt das andere Team den Punkt.'
	},
	{
		id: 'kettenfangen',
		titel: 'Kettenfangen',
		kurz: 'Wer gefangen ist, hängt sich an die Kette an',
		alterVon: 6,
		alterBis: 12,
		ort: 'draussen',
		dauer: 15,
		gruppe: '10–30 Kinder',
		material: ['Markierung für das Spielfeld'],
		klassiker: [{ ort: 'hofkirchen' }],
		varianten: ['Ab vier Kindern teilt sich die Kette in zwei Ketten.'],
		ablauf:
			'Ein Kind beginnt als Fänger. Wen es abschlägt, nimmt es an der Hand, und die beiden fangen gemeinsam weiter. So wächst die Kette mit jedem gefangenen Kind. Nur die beiden Kinder an den Enden dürfen abschlagen, und die Kette darf nicht reißen. Wer als Letztes übrig bleibt, beginnt die nächste Runde.'
	},
	{
		id: 'versteinern',
		titel: 'Versteinern',
		kurz: 'Fangspiel, bei dem Gefangene erlöst werden',
		alterVon: 6,
		alterBis: 10,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–25 Kinder',
		material: [],
		varianten: [
			'Erlösen durch Durchkriechen zwischen den Beinen.',
			'Zwei Fänger mit Bändern, damit alle sie erkennen.'
		],
		ablauf:
			'Ein oder zwei Kinder fangen. Wer abgeschlagen wird, bleibt wie versteinert stehen, die Beine leicht gegrätscht. Die anderen können ein versteinertes Kind erlösen, indem sie es abklatschen. Gelingt es den Fängern, alle zu versteinern, ist die Runde vorbei. Nach ein paar Minuten wechseln die Fänger, damit niemand zu lange fangen muss.'
	},
	{
		id: 'wikingerschach',
		titel: 'Wikingerschach',
		kurz: 'Holzklötze umwerfen, zum Schluss den König',
		alterVon: 8,
		alterBis: 99,
		ort: 'draussen',
		dauer: 40,
		gruppe: '4–12 Personen',
		material: ['Wikingerschach-Set (König, zehn Klötze, sechs Wurfhölzer, vier Eckstäbe)'],
		klassiker: [{ ort: 'hofkirchen' }],
		varianten: ['Kleineres Feld für Jüngere.', 'Turnier mit mehreren Sets beim Pfarrfest.'],
		regeln: [
			{
				titel: 'Werfen',
				text: 'Die Wurfhölzer werden von unten und senkrecht geworfen, nie quer oder über die Schulter.'
			},
			{
				titel: 'Umgeworfene Klötze',
				text: 'Wer Klötze umwirft, wirft sie danach in die Hälfte der Gegner. Dort werden sie aufgestellt und müssen zuerst fallen.'
			}
		],
		ablauf:
			'Zwei Teams stehen sich an den Grundlinien gegenüber, auf jeder Linie stehen fünf Klötze, der König steht in der Mitte des Feldes. Abwechselnd werfen die Teams mit den Wurfhölzern auf die Klötze der anderen Seite. Erst wenn alle Klötze der Gegner gefallen sind, darf das Team auf den König werfen. Wer den König umwirft, gewinnt. Fällt der König zu früh, hat das werfende Team verloren. Beim Werfen stehen alle anderen hinter der Grundlinie.'
	},
	{
		id: 'kreidepfeile',
		titel: 'Schnitzeljagd mit Kreidepfeilen',
		kurz: 'Einer Spur aus Pfeilen und Aufgaben folgen',
		alterVon: 7,
		alterBis: 12,
		ort: 'draussen',
		dauer: 60,
		gruppe: '6–30 Kinder',
		material: ['Straßenkreide', 'kleine Aufgabenzettel', 'Belohnung am Ziel'],
		varianten: [
			'Im Wald mit Pfeilen aus Ästen statt Kreide.',
			'Falsche Fährten: Ein Kreuz heißt „hier nicht weiter“.'
		],
		ablauf:
			'Zwei Leitungspersonen gehen eine Viertelstunde vor und legen die Spur: Pfeile mit Kreide auf den Weg und an Kreuzungen. An einigen Stellen liegt ein Zettel mit einer kleinen Aufgabe, z. B. ein Lied singen oder drei verschiedene Blätter sammeln. Die Gruppe folgt den Pfeilen und erledigt jede Aufgabe, bevor es weitergeht. Am Ziel wartet die Belohnung. Eine Leitungsperson geht immer mit der Gruppe mit, Straßen werden nur gemeinsam überquert.'
	},
	{
		id: 'natur-farbpalette',
		titel: 'Natur-Farbpalette',
		kurz: 'Zu jeder Farbkarte etwas Passendes in der Natur finden',
		alterVon: 5,
		alterBis: 12,
		ort: 'draussen',
		dauer: 20,
		gruppe: '4–20 Kinder',
		material: ['Karton mit Farbfeldern (z. B. aus Farbmusterkarten)', 'doppelseitiges Klebeband'],
		varianten: [
			'Im Herbst nur mit Blättern: Wer findet die meisten Farbtöne?',
			'In Paaren: Eine Person sucht, die andere klebt.'
		],
		ablauf:
			'Jedes Kind oder jedes Paar bekommt eine Karte mit mehreren Farbfeldern und Klebeband darauf. Alle suchen draußen Dinge, die genau zu den Farben passen: Blätter, Moos, Blüten, Rinde, kleine Steine. Gepflückt wird nur, was schon am Boden liegt oder reichlich wächst. Gefundenes wird auf das passende Feld geklebt. Zum Schluss legen alle ihre Karten in die Mitte und schauen sie gemeinsam an.'
	},
	{
		id: 'meinen-baum-finden',
		titel: 'Meinen Baum finden',
		kurz: 'Blind einen Baum ertasten und danach wiedererkennen',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 20,
		gruppe: '6–20 Kinder, in Paaren',
		material: ['Augenbinden'],
		varianten: ['Statt Bäumen große Steine oder Sträucher.'],
		ablauf:
			'Immer zwei Kinder spielen zusammen, eines bekommt die Augen verbunden. Das sehende Kind führt es auf Umwegen langsam zu einem Baum. Dort ertastet das blinde Kind den Baum: Rinde, Äste, Wurzeln, wie dick der Stamm ist. Dann wird es wieder auf Umwegen zum Start geführt und nimmt die Augenbinde ab. Jetzt sucht es seinen Baum. Danach wird getauscht. Das führende Kind passt gut auf Wurzeln und Äste auf.'
	},
	{
		id: 'eierlauf',
		titel: 'Eierlauf-Staffel',
		kurz: 'Ein Ei auf dem Löffel ins Ziel balancieren',
		alterVon: 5,
		alterBis: 10,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–24 Kinder',
		material: ['Esslöffel', 'hartgekochte Eier oder Tischtennisbälle', 'Wendemarken'],
		klassiker: [{ ort: 'hofkirchen' }],
		varianten: ['Mit Hindernissen: Slalom um Kegel oder über eine Bank.'],
		ablauf:
			'Die Kinder bilden zwei oder drei Teams und stellen sich in Reihen auf. Das erste Kind jeder Reihe trägt ein Ei auf dem Löffel zur Wendemarke und zurück und übergibt den Löffel. Die freie Hand bleibt hinter dem Rücken. Fällt das Ei herunter, wird es aufgehoben und das Kind läuft von dieser Stelle weiter. Gewonnen hat das Team, das zuerst wieder vollständig in der Reihe steht.'
	},
	{
		id: 'sackhuepfen',
		titel: 'Sackhüpfen',
		kurz: 'Im Sack um die Wette hüpfen',
		alterVon: 5,
		alterBis: 10,
		ort: 'draussen',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: ['feste Säcke (z. B. Jutesäcke)', 'weiche Wiese'],
		klassiker: [{ ort: 'hofkirchen' }],
		varianten: ['Als Staffel: Der Sack wird an der Linie übergeben.'],
		ablauf:
			'Gespielt wird auf einer weichen Wiese ohne Steine und Löcher. Die Kinder steigen in ihre Säcke und halten den Rand mit beiden Händen fest. Auf ein Zeichen hüpfen alle bis zur Ziellinie. Wer hinfällt, steht auf und hüpft weiter. Damit niemand stürzt, starten immer nur vier oder fünf Kinder mit genug Abstand.'
	},
	{
		id: 'tauziehen',
		achtung: ['Seil nie um Hand oder Körper wickeln.', 'Auf weichem Boden, ohne Ruck loslassen.'],
		titel: 'Tauziehen, sicher',
		kurz: 'Zwei Teams ziehen an einem Seil',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 10,
		gruppe: '10–30 Kinder',
		material: ['dickes, langes Seil ohne Schlaufen', 'Band als Mittelmarkierung', 'weiche Wiese'],
		klassiker: [{ ort: 'hofkirchen' }],
		varianten: ['Gemischte Teams nach Größe, damit es knapp wird.'],
		ablauf:
			'Das Band hängt in der Mitte des Seils, am Boden ist eine Linie. Zwei etwa gleich starke Teams fassen das Seil, niemand wickelt es um Hand oder Körper. Auf das Startzeichen ziehen beide Teams. Wer das Band auf die eigene Seite der Linie zieht, gewinnt. Auf „Stopp!“ legen alle das Seil langsam ab, niemand lässt plötzlich los.'
	},
	{
		id: 'lichtkegel-fangen',
		achtung: ['Gelände vorher bei Tag ablaufen; nicht in die Augen leuchten.'],
		titel: 'Lichtkegel-Fangen',
		kurz: 'Im Dunkeln anschleichen, ohne angeleuchtet zu werden',
		alterVon: 9,
		alterBis: 14,
		ort: 'draussen',
		dauer: 20,
		gruppe: '8–25 Kinder',
		material: ['Taschenlampen', 'abgegrenztes, bekanntes Gelände'],
		abends: true,
		varianten: [
			'Mit Schatz: Die Kinder müssen leise einen Gegenstand aus der Mitte holen.',
			'Eine zweite Taschenlampe für größere Gruppen.'
		],
		ablauf:
			'Eine Person steht mit der Taschenlampe in der Mitte eines Platzes, den alle bei Tag schon kennen. Die anderen verteilen sich am Rand und schleichen sich langsam an. Wer vom Lichtkegel getroffen und mit Namen erkannt wird, geht zurück an den Rand. Wer die Person in der Mitte erreicht und berührt, darf als Nächstes leuchten. Gelaufen wird nicht, nur geschlichen.'
	},
	{
		id: 'gluehwuermchen',
		achtung: ['Gelände bei Tag ablaufen, Gruppen nie allein ins Dunkle schicken.'],
		titel: 'Glühwürmchen suchen',
		kurz: 'Blinkende Lichter im dunklen Gelände finden',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 30,
		gruppe: '8–30 Kinder, in Kleingruppen',
		material: ['kleine Taschenlampen oder Leuchtstäbe', 'Pfeife', 'Buchstabenkärtchen'],
		abends: true,
		varianten: ['Jedes Glühwürmchen nennt ein Wort, alle zusammen ergeben einen Satz.'],
		ablauf:
			'Einige Leitungspersonen verstecken sich im Gelände und lassen alle halbe Minute kurz ihr Licht aufblinken. Die Kinder ziehen in Gruppen von drei bis vier los und versuchen, die Glühwürmchen zu finden. Wer eines findet, bekommt einen Buchstaben. Aus allen Buchstaben ergibt sich am Ende ein Lösungswort. Auf einen Pfiff kommen alle zum Treffpunkt zurück. Die Kleingruppen bleiben immer zusammen.'
	},
	{
		id: 'verbotene-woerter',
		titel: 'Verbotene Wörter',
		kurz: 'Begriffe erklären, ohne die naheliegenden Wörter zu sagen',
		alterVon: 10,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '6–20 Kinder, zwei Teams',
		material: ['Karten mit Begriff und drei verbotenen Wörtern', 'Sanduhr oder Stoppuhr'],
		varianten: [
			'Die Gruppe schreibt die Karten vorher selbst.',
			'Mit Begriffen aus der Pfarre: Sakristei, Ministrant, Weihrauch.'
		],
		ablauf:
			'Ein Kind zieht eine Karte und erklärt seinem Team den Begriff, ohne ihn selbst und ohne die drei verbotenen Wörter auf der Karte zu sagen. Ein Kind aus dem anderen Team schaut mit und passt auf. Errät das Team den Begriff, gibt es einen Punkt und die nächste Karte kommt. Wer ein verbotenes Wort sagt, legt die Karte weg. Nach einer Minute ist das andere Team dran.'
	},
	{
		id: 'dorf-und-woelfe',
		titel: 'Dorf und Wölfe',
		kurz: 'Rätseln und überzeugen: Wer sind die Wölfe im Dorf?',
		alterVon: 11,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 30,
		gruppe: '8–18 Jugendliche',
		material: ['Kärtchen mit Rollen (Wolf, Dorf, Seherin)'],
		varianten: [
			'Für Jüngere ohne Ausscheiden: Wer geholt wird, wird zum Geist und rät leise mit.',
			'Weitere Rollen wie Heiler oder Jägerin für erfahrene Gruppen.'
		],
		regeln: [
			{
				titel: 'Nacht',
				text: 'Alle schließen die Augen. Die Wölfe öffnen sie und zeigen leise auf eine Person. Dann darf die Seherin von einer Person die Rolle erfahren.'
			},
			{
				titel: 'Tag',
				text: 'Alle öffnen die Augen, die Spielleitung erzählt, wen die Wölfe geholt haben. Das Dorf berät und stimmt ab, wer ein Wolf sein könnte.'
			}
		],
		ablauf:
			'Eine Leitungsperson ist die Spielleitung und verteilt verdeckt die Rollen: etwa ein Wolf auf fünf Personen, eine Seherin, alle anderen gehören zum Dorf. Danach wechseln Nacht und Tag, wie bei den Regeln beschrieben. Wer geholt oder abgewählt wird, scheidet aus und zeigt seine Karte. Das Dorf gewinnt, wenn alle Wölfe gefunden sind, die Wölfe, wenn sie gleich viele sind wie das Dorf. Die Spielleitung achtet darauf, dass niemand bloßgestellt wird.'
	},
	{
		id: 'spaghetti-turm',
		titel: 'Spaghetti-Turm',
		kurz: 'Aus Spaghetti und Klebeband den höchsten Turm bauen',
		alterVon: 10,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 25,
		gruppe: '6–30 Kinder, in Teams zu viert',
		material: ['je Team 20 rohe Spaghetti', '1 m Klebeband', '1 m Schnur', '1 Marshmallow'],
		varianten: ['Ohne Sprechen bauen.', 'Mit Zeitungspapier statt Spaghetti für Jüngere.'],
		ablauf:
			'Jedes Team bekommt dasselbe Material und 15 Minuten Zeit. Gebaut wird ein freistehender Turm, ganz oben muss das Marshmallow sitzen. Der Turm darf nicht an Decke oder Sesseln befestigt werden. Nach Ablauf der Zeit lassen alle los, und die Leitung misst. Danach erzählen die Teams kurz, was gut geklappt hat und was sie beim nächsten Mal anders machen würden.'
	},
	{
		id: 'blindes-quadrat',
		titel: 'Blindes Quadrat',
		kurz: 'Mit verbundenen Augen aus einem Seil ein Quadrat legen',
		alterVon: 10,
		alterBis: 16,
		ort: 'beides',
		dauer: 20,
		gruppe: '6–15 Kinder',
		material: ['langes Seil, an den Enden verknotet', 'Augenbinden'],
		varianten: ['Ein Dreieck oder einen Stern legen.', 'Nur eine Person darf sprechen.'],
		ablauf:
			'Alle stehen im Kreis, setzen die Augenbinde auf und halten das Seil mit beiden Händen. Die Aufgabe: gemeinsam ein möglichst genaues Quadrat formen, ohne das Seil loszulassen. Die Gruppe muss sich absprechen, wo die Ecken sind und wer wohin geht. Wenn alle meinen, dass es passt, legen sie das Seil ab und nehmen die Augenbinden ab. Danach reden alle darüber, wie sie sich organisiert haben.'
	},
	{
		id: 'moorpfad',
		titel: 'Moorpfad',
		kurz: 'Den einzigen sicheren Weg durchs Feld gemeinsam merken',
		alterVon: 10,
		alterBis: 15,
		ort: 'beides',
		dauer: 25,
		gruppe: '6–15 Kinder',
		material: ['Feld aus 5 × 6 Feldern (Kreide, Klebeband oder Zeitungsblätter)', 'geheimer Plan'],
		varianten: ['Ohne Sprechen: Die Gruppe darf nur zeigen.'],
		ablauf:
			'Die Leitung hat einen Plan mit dem einzigen sicheren Weg durch das Feld, von vorne nach hinten. Ein Kind nach dem anderen betritt das Feld und tastet sich von Feld zu Feld weiter. Ist ein Feld sicher, schweigt die Leitung. Ist es Moor, gibt es ein Signal, das Kind geht auf demselben Weg zurück, und das nächste Kind ist dran. Die anderen helfen, sich den Weg zu merken. Geschafft ist es, wenn alle einmal durchgekommen sind.'
	},
	{
		id: 'zahlenfeld',
		titel: 'Zahlenfeld',
		kurz: 'Im Team Zahlen in der richtigen Reihenfolge antippen',
		alterVon: 9,
		alterBis: 14,
		ort: 'draussen',
		dauer: 20,
		gruppe: '8–20 Kinder',
		material: ['30 Zettel mit den Zahlen 1 bis 30', 'Seil für einen Kreis', 'Stoppuhr'],
		varianten: ['Rückwärts zählen.', 'Zahlen und Buchstaben abwechselnd: 1, A, 2, B …'],
		ablauf:
			'In einem Seilkreis liegen die Zahlen ungeordnet verteilt, einige Meter davor ist die Startlinie. Die Gruppe muss alle Zahlen der Reihe nach mit dem Fuß antippen, so schnell wie möglich. Es darf immer nur eine Person im Kreis sein. Nach jedem Durchgang hat die Gruppe zwei Minuten, um ihren Plan zu verbessern. Gemessen wird die Zeit vom Start bis zur letzten Zahl.'
	},
	{
		id: 'gruppenjonglage',
		titel: 'Gruppenjonglage',
		kurz: 'Mehrere Bälle in fester Reihenfolge durch den Kreis werfen',
		alterVon: 9,
		alterBis: 16,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–20 Kinder',
		material: ['drei bis sechs weiche Bälle'],
		varianten: ['Beim Werfen den Namen der Person rufen.', 'Einen Ball rückwärts schicken.'],
		ablauf:
			'Alle stehen im Kreis. Ein Ball wird kreuz und quer geworfen, bis jedes Kind ihn einmal hatte, zuletzt geht er zurück an den Anfang. Jedes Kind merkt sich, von wem es den Ball bekommt und an wen es ihn wirft. Diese Reihenfolge bleibt. Nach und nach kommen ein zweiter und ein dritter Ball dazu. Schafft die Gruppe eine ganze Runde mit allen Bällen, kommt noch einer dazu.'
	},
	{
		id: 'schere-stein-papier-fans',
		titel: 'Schere-Stein-Papier-Fanclub',
		kurz: 'Wer verliert, wird zum Fan der anderen Person',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '10–40 Kinder',
		material: [],
		varianten: ['Mit Tieren statt Handzeichen: Bär, Jäger, Mücke.'],
		ablauf:
			'Alle suchen sich eine Person und spielen Schere-Stein-Papier. Wer verliert, wird Fan der Person, die gewonnen hat, läuft hinter ihr her und feuert sie laut an. Wer gewonnen hat, sucht sich die nächste Person, die noch spielt. Wer dann verliert, wird mit dem ganzen Fanclub zum Fan der neuen Person. Am Ende spielen nur noch zwei gegeneinander, angefeuert von der ganzen Gruppe.'
	},
	{
		id: 'engerl-bengerl',
		titel: 'Engerl und Bengerl',
		kurz: 'Im Advent heimlich jemandem Gutes tun',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–25 Kinder',
		material: ['Zettel mit allen Namen', 'eine Dose zum Ziehen'],
		varianten: ['Jede Gruppenstunde eine kleine Aufgabe für alle Engerl, z. B. „heute ein Lob“.'],
		ablauf:
			'Am Anfang des Advents zieht jedes Kind einen Namen und behält ihn geheim. Bis Weihnachten ist es das Engerl dieser Person: Es tut ihr in jeder Gruppenstunde heimlich etwas Gutes, z. B. ein Bild hinlegen, den Sessel herrichten oder ein nettes Briefchen schreiben. Ein kleines Bengerl darf auch dabei sein, ein harmloser Scherz. In der letzten Stunde vor Weihnachten raten alle, wer ihr Engerl war, und dann wird es verraten.'
	},
	{
		id: 'sternsinger-staffel',
		titel: 'Sternsinger-Staffel',
		kurz: 'Stern tragen, Segen schreiben, weitergeben',
		alterVon: 7,
		alterBis: 12,
		ort: 'beides',
		dauer: 20,
		gruppe: '9–24 Kinder, in Dreierteams',
		material: ['je Team ein Stern aus Karton', 'Krone', 'Kreide', 'Tafeln oder Kartons als Türen'],
		varianten: ['Mit einem Lied oder Spruch an jeder Tür.'],
		ablauf:
			'Jedes Team ist eine Sternsingergruppe mit drei Kindern. Am anderen Ende des Raums steht für jedes Team eine Tür aus Karton. Das erste Kind trägt den Stern zur Tür, das zweite setzt die Krone auf und läuft hin, das dritte schreibt mit Kreide den Segen mit C+M+B und der Jahreszahl an die Tür. Erst dann laufen alle drei gemeinsam zurück. Danach erzählt die Leitung kurz, wofür die Sternsinger sammeln.'
	},
	{
		id: 'eierpecken',
		achtung: ['Vorher nach Ei-Allergien fragen.'],
		titel: 'Eierpecken',
		kurz: 'Zu Ostern: Wessen Ei hält am längsten?',
		alterVon: 5,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '4–30 Kinder',
		material: ['hartgekochte, gefärbte Eier', 'Servietten'],
		klassiker: [{ ort: 'hofkirchen' }],
		varianten: ['Als Turnier mit Plan an der Tafel.'],
		ablauf:
			'Jedes Kind hält sein Ei so in der Faust, dass nur die Spitze herausschaut. Zwei Kinder stoßen ihre Eier Spitze auf Spitze leicht gegeneinander. Wessen Ei dabei einen Sprung bekommt, dreht es auf die stumpfe Seite und versucht es noch einmal. Ist auch die zweite Seite angeschlagen, ist das Ei ausgeschieden und darf gegessen werden. Wer am Ende noch ein ganzes Ei hat, ist Eierpeck-Königin oder Eierpeck-König.'
	},
	{
		id: 'osterei-raetsel',
		titel: 'Ostereier-Rätselsuche',
		kurz: 'Versteckte Eier mit Buchstaben zu einem Wort ordnen',
		alterVon: 6,
		alterBis: 10,
		ort: 'beides',
		dauer: 25,
		gruppe: '6–20 Kinder',
		material: ['Plastikeier oder Eier aus Karton', 'je Ei ein Buchstabe', 'Körbchen'],
		varianten: ['Für Ältere: Eier mit Rätselfragen, die Antworten führen zu einem Schatz.'],
		ablauf:
			'Die Leitung versteckt Eier im Garten oder im Pfarrheim. In jedem Ei steckt ein Buchstabe. Die Kinder suchen gemeinsam und sammeln alle Eier im Korb. Dann legen sie die Buchstaben so lange um, bis sie ein Lösungswort ergeben, etwa „HALLELUJA“ oder „FRÜHLING“. Fehlen noch Eier, hilft die Leitung mit „warm“ und „kalt“.'
	},
	{
		id: 'licht-weitergeben',
		titel: 'Licht weitergeben',
		kurz: 'Ruhiges Kreisspiel mit einem Licht im Advent',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–25 Kinder',
		material: ['LED-Teelicht oder Laterne', 'leise Musik'],
		varianten: ['Mit einem guten Wunsch für die Person, an die man weitergibt.'],
		ablauf:
			'Alle sitzen im Kreis, das Licht im Raum ist gedämpft. Ein Kind hält das Licht und sagt einen Satz, wofür es dankbar ist oder worauf es sich freut. Dann reicht es das Licht langsam an das nächste Kind weiter. Wer nichts sagen möchte, gibt das Licht einfach still weiter. Zum Schluss steht das Licht in der Mitte, und alle sind einen Moment ganz leise.'
	},
	{
		id: 'schneefiguren',
		titel: 'Schneefiguren-Wettbewerb',
		kurz: 'In Teams eine Figur aus Schnee bauen',
		alterVon: 6,
		alterBis: 14,
		ort: 'draussen',
		dauer: 30,
		gruppe: '6–30 Kinder, in Teams',
		material: ['Schnee', 'Handschuhe', 'Deko aus der Natur (Zweige, Zapfen, Steine)'],
		varianten: [
			'Thema vorgeben: Tiere, Heilige, Fahrzeuge.',
			'Ohne Wettbewerb: eine gemeinsame große Figur.'
		],
		ablauf:
			'Die Teams bekommen ein Stück Wiese und eine halbe Stunde Zeit. Sie bauen eine Figur aus Schnee und schmücken sie mit Dingen, die sie draußen finden. Danach gehen alle gemeinsam von Figur zu Figur, und jedes Team stellt seine kurz vor. Statt einer Wertung gibt es für jede Figur einen Preis, z. B. für die lustigste oder die größte. Nasse Handschuhe werden danach im Pfarrheim getrocknet.'
	},
	{
		id: 'spuren-im-schnee',
		titel: 'Spuren im Schnee',
		kurz: 'Fährten lesen und herausfinden, wer da gegangen ist',
		alterVon: 7,
		alterBis: 12,
		ort: 'draussen',
		dauer: 30,
		gruppe: '6–20 Kinder',
		material: ['frischer Schnee', 'Bilder von Tierspuren'],
		varianten: ['Ohne Schnee: im feuchten Sand oder auf einem schlammigen Weg.'],
		ablauf:
			'Vorher legt die Leitung mit Händen, Stöcken oder Schuhen verschiedene Spuren in den Schnee: hüpfend wie ein Hase, schleichend wie ein Fuchs, im Zickzack. Am Ende jeder Spur liegt ein kleiner Hinweis. Die Kinder folgen den Spuren, vergleichen sie mit den Bildern und raten, welches Tier das sein soll. Danach dürfen sie selbst Spuren legen, die die anderen erraten.'
	},
	{
		id: 'blaetter-memory',
		titel: 'Blätter-Memory',
		kurz: 'Paare von Blättern unter Bechern finden',
		alterVon: 5,
		alterBis: 9,
		ort: 'beides',
		dauer: 15,
		gruppe: '4–15 Kinder',
		material: ['je zwei gleiche Blätter von acht Baumarten', '16 Becher'],
		varianten: ['Mit Früchten: Kastanie, Eichel, Bucheckern.', 'Danach die Bäume draußen suchen.'],
		ablauf:
			'Die Kinder sammeln vorher draußen von verschiedenen Bäumen je zwei gleiche Blätter. Die Leitung legt die Blätter durcheinander unter die umgedrehten Becher. Wer dran ist, hebt zwei Becher hoch. Sind die Blätter vom selben Baum, darf das Kind sie behalten und sagt, wenn es kann, den Namen des Baums. Sonst kommen die Becher zurück und das nächste Kind ist dran.'
	},
	{
		id: 'erntedank-kim',
		titel: 'Erntedank-Kim',
		kurz: 'Früchte und Gemüse mit verbundenen Augen erraten',
		alterVon: 6,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '4–20 Kinder',
		material: ['Obst, Gemüse, Kräuter, Getreide', 'Augenbinden', 'Tuch zum Abdecken'],
		varianten: [
			'Riechen statt Tasten: Kräuter in Bechern.',
			'Merk-Kim: Nach einer Minute Schauen fehlt eine Sache.'
		],
		ablauf:
			'Unter einem Tuch liegen Erntegaben bereit. Ein Kind bekommt die Augen verbunden und eine Sache in die Hand. Es tastet, riecht und rät, was es ist. Die anderen bleiben dabei ganz still. Danach erzählt die Gruppe, woher die Sachen kommen und wofür man zu Erntedank dankt. Vorher nach Allergien fragen, gekostet wird nur nach Absprache.'
	},
	{
		id: 'fuehlsaeckchen',
		titel: 'Fühlsäckchen',
		kurz: 'Gegenstände im Stoffsack nur durch Tasten erkennen',
		alterVon: 5,
		alterBis: 10,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '4–15 Kinder',
		material: ['Stoffsäckchen', 'Alltagsgegenstände (Löffel, Kastanie, Radiergummi, Schlüssel)'],
		varianten: ['Paare finden: In zwei Säckchen liegen dieselben Dinge.'],
		ablauf:
			'In jedem Säckchen liegt ein Gegenstand. Die Säckchen gehen reihum, jedes Kind fühlt hinein, ohne hineinzuschauen. Wer meint, es zu wissen, sagt es nicht laut, sondern merkt es sich. Wenn alle gefühlt haben, sagen alle ihre Vermutung, und dann wird aufgelöst. Nichts Spitzes oder Zerbrechliches in die Säckchen geben.'
	},
	{
		id: 'geraeusche-raten',
		titel: 'Geräusche-Rätsel',
		kurz: 'Mit geschlossenen Augen Alltagsgeräusche erraten',
		alterVon: 5,
		alterBis: 10,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '4–25 Kinder',
		material: ['Dinge, die Geräusche machen (Schlüssel, Papier, Wasser, Glocke)'],
		varianten: ['Die Kinder machen die Geräusche selbst für die anderen.'],
		ablauf:
			'Alle schließen die Augen oder drehen sich um. Die Leitung macht ein Geräusch: Papier zerknüllen, Wasser eingießen, mit dem Schlüsselbund klimpern, ein Glöckchen läuten. Die Kinder flüstern ihre Lösung dem Nachbarkind ins Ohr. Nach drei Geräuschen wird aufgelöst. Wer richtig lag, darf das nächste Geräusch machen.'
	},
	{
		id: 'papierflieger',
		titel: 'Papierflieger-Wettbewerb',
		kurz: 'Flieger falten und auf Weite, Zeit und Ziel werfen',
		alterVon: 7,
		alterBis: 14,
		ort: 'beides',
		dauer: 25,
		gruppe: '4–30 Kinder',
		material: ['Papier A4', 'Klebeband für Abwurflinie und Ziel', 'Maßband'],
		varianten: [
			'Zielfliegen durch einen Reifen.',
			'Jedes Kind darf nur einen Bogen Papier nehmen.'
		],
		ablauf:
			'Jedes Kind faltet einen oder zwei Flieger, die Leitung zeigt bei Bedarf eine einfache Faltung. Dann gibt es drei Durchgänge: Wer fliegt am weitesten, wer bleibt am längsten in der Luft, wer landet am nächsten am Ziel. Geworfen wird nacheinander von derselben Linie, nie auf Menschen. Zum Schluss werden die besten Flieger gemeinsam angeschaut: Was ist an ihnen anders?'
	},
	{
		id: 'menschen-tic-tac-toe',
		titel: 'Menschen-Tic-Tac-Toe',
		kurz: 'Drei in einer Reihe, mit Kindern statt Kreuzen',
		alterVon: 7,
		alterBis: 12,
		ort: 'beides',
		dauer: 15,
		gruppe: '6–20 Kinder, zwei Teams',
		material: ['neun Reifen oder ein Feld aus Klebeband', 'Bänder in zwei Farben'],
		varianten: ['Mit Sitzkissen statt Kindern, die geworfen werden.'],
		ablauf:
			'Neun Reifen liegen als Spielfeld drei mal drei, einige Meter entfernt ist die Startlinie. Jedes Kind trägt ein Band in der Teamfarbe. Abwechselnd läuft ein Kind aus jedem Team los und stellt sich in einen freien Reifen. Wer zuerst drei Kinder in einer Reihe hat, gewinnt die Runde. Stehen von einem Team schon drei Kinder im Feld, darf das nächste Kind eines davon in einen anderen freien Reifen schicken.'
	},
	{
		id: 'pantomime-kette',
		titel: 'Pantomime-Kette',
		kurz: 'Eine Szene wird ohne Worte weitergegeben',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–15 Kinder',
		material: ['Zettel mit kurzen Szenen'],
		varianten: ['Zwei Ketten gleichzeitig, danach vergleichen.'],
		ablauf:
			'Bis auf eines verlassen alle Kinder den Raum. Das Kind drinnen bekommt eine Szene, z. B. „einen Hund baden“, und spielt sie dem ersten Kind vor, das hereinkommt. Dieses spielt sie dem nächsten vor, so wie es sie verstanden hat, und so weiter. Das letzte Kind sagt, was es glaubt gesehen zu haben. Dann erzählen alle der Reihe nach, was sie gemeint haben. Oft ist daraus etwas ganz anderes geworden.'
	},
	// Ausbau 13.12.2026: weitere bewährte Spiele, siehe spieleMehr.ts.
	...spieleMehr,
	// Ausbau 20.12.2026: Feste, Wurfspiele, Gelände, Bach, ruhige Abschlüsse, siehe spieleDazu.ts.
	...spieleDazu,
	// Block G 20.12.2026: Gelände und Abend, ab 12, Kirchenjahr, kleine Gruppen, siehe spieleNeu.ts.
	...spieleNeu,
	// 1.1.2027: ab 11 und 12 Jahren, dazu kurze Spiele für draußen.
	...spieleAeltere
];

/** Alle Startspiele, jedes mit Tempo (`spielTempo.ts`). */
export const spiele: Spiel[] = rohSpiele.map((s) => ({ ...s, tempo: s.tempo ?? startTempo(s.id) }));

export type SpieleFilter = {
	suche?: string;
	alter?: number | null;
	ort?: 'drinnen' | 'draussen' | null;
	maxDauer?: number | null;
};

/** Filtert die Spielesammlung. Leere Filter lassen alles durch. */
export function filterSpiele(liste: Spiel[], f: SpieleFilter): Spiel[] {
	const suche = f.suche?.trim().toLowerCase() ?? '';
	return liste.filter((s) => {
		if (suche && !`${s.titel} ${s.kurz}`.toLowerCase().includes(suche)) return false;
		if (f.alter != null && (f.alter < s.alterVon || f.alter > s.alterBis)) return false;
		if (f.ort && s.ort !== 'beides' && s.ort !== f.ort) return false;
		if (f.maxDauer != null && s.dauer > f.maxDauer) return false;
		return true;
	});
}

/** Sortierung der Sammlung (User 30.11.): Name, Dauer oder Alter, auf- oder absteigend. */
export type SpielSortierung = 'sammlung' | 'name' | 'dauer' | 'alter';

export function sortiereSpiele(liste: Spiel[], nach: SpielSortierung, absteigend = false): Spiel[] {
	const name = (a: Spiel, b: Spiel) => a.titel.localeCompare(b.titel, 'de');
	const vergleich: Record<SpielSortierung, (a: Spiel, b: Spiel) => number> = {
		sammlung: () => 0,
		name,
		dauer: (a, b) => a.dauer - b.dauer || name(a, b),
		alter: (a, b) => a.alterVon - b.alterVon || a.alterBis - b.alterBis || name(a, b)
	};
	const sortiert = [...liste].sort(vergleich[nach]);
	return absteigend ? sortiert.reverse() : sortiert;
}

/** Ort als Wort (Karten und Detailseite). */
export const ORT_TEXT: Record<Spiel['ort'], string> = {
	drinnen: 'drinnen',
	draussen: 'draußen',
	beides: 'drinnen & draußen'
};

/** Abkürzungen, nach denen der Satz weitergeht: einzelne Buchstaben („z. B.“) und bzw., ca. usw. */
const ABKUERZUNGEN = /(?:(?:^|\s)\p{L}|\b(?:bzw|ca|usw|evtl))\.$/u;

/**
 * Paket 4 (Designplan 29.11.): Der Ablauf als Schritte für die Detailseite,
 * ein Satz je Schritt. Nach Abkürzungen wie „z. B.“ wird nicht getrennt.
 */
export function schritte(s: Pick<Spiel, 'ablauf'>): string[] {
	const teile = s.ablauf.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ„])/);
	const ergebnis: string[] = [];
	for (const teil of teile) {
		const vorher = ergebnis.at(-1);
		if (vorher && ABKUERZUNGEN.test(vorher)) ergebnis[ergebnis.length - 1] = `${vorher} ${teil}`;
		else ergebnis.push(teil);
	}
	return ergebnis.map((t) => t.trim()).filter(Boolean);
}

/**
 * „Passt auch“ auf der Detailseite (Ausbau 13.12.): Spiele, die sich in der
 * gleichen Gruppenstunde anbieten. Punkte für passenden Ort, gemeinsames
 * Alter, ähnliche Dauer und die Tageszeit. Bei Gleichstand eine feste,
 * je Spiel andere Reihenfolge, damit nicht überall dieselben drei stehen.
 */
export function aehnlicheSpiele(spiel: Spiel, liste: readonly Spiel[], anzahl = 3): Spiel[] {
	const punkte = (s: Spiel) =>
		(s.ort === spiel.ort ? 2 : s.ort === 'beides' || spiel.ort === 'beides' ? 1 : 0) +
		(s.alterVon <= spiel.alterBis && s.alterBis >= spiel.alterVon ? 3 : 0) +
		(Math.abs(s.dauer - spiel.dauer) <= 10 ? 1 : 0) +
		(!!s.abends === !!spiel.abends ? 1 : 0);
	return liste
		.filter((s) => s.id !== spiel.id)
		.map((s) => ({ s, p: punkte(s) }))
		.sort((a, b) => b.p - a.p || streu(spiel.id + a.s.id) - streu(spiel.id + b.s.id))
		.slice(0, anzahl)
		.map((x) => x.s);
}

/** Kleiner, fester Streuwert für eine Zeichenkette (keine Zufallszahl, also stabil). */
function streu(text: string): number {
	let h = 2166136261;
	for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
	return h >>> 0;
}
