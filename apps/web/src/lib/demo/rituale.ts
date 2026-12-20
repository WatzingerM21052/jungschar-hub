/*
 * Rituale und Impulse (Block D, 15.12.2026): eine kleine Bibliothek für
 * Einstieg und Abschluss. Rituale geben der Gruppenstunde einen festen
 * Rahmen (immer gleich, darum wirken sie), Impulse sind kurze Gedanken
 * oder Gebete zum Kirchenjahr. In Phasen und Kapiteln wählbar
 * (`Phase.ritual`), ihr Material kommt in die Materialliste.
 *
 * Alle Texte in eigenen Worten nach dem, was in der Minileiterschulung
 * (August 2026) zu Ein- und Ausstieg gesagt wurde: kurz, wiederkehrend,
 * jedes Kind darf, keines muss etwas sagen.
 */
import type { Anlass } from './gruppenstunden';

export type RitualWann = 'einstieg' | 'abschluss' | 'beides';
export type RitualArt = 'ritual' | 'impuls';

export type Ritual = {
	id: string;
	titel: string;
	art: RitualArt;
	wann: RitualWann;
	/** Ein Satz, worum es geht. */
	kurz: string;
	/** So geht es, Schritt für Schritt. */
	ablauf: string[];
	/** Bei Impulsen: der Gedanke oder das Gebet zum Vorlesen. */
	text?: string;
	minuten: number;
	alterVon: number;
	alterBis: number;
	material: string[];
	/** Nur bei Impulsen zum Kirchenjahr. */
	anlass?: Anlass;
	quelle?: string;
};

export const RITUAL_WANN_TEXT: Record<RitualWann, string> = {
	einstieg: 'Einstieg',
	abschluss: 'Abschluss',
	beides: 'Einstieg oder Abschluss'
};
export const RITUAL_ART_TEXT: Record<RitualArt, string> = {
	ritual: 'Ritual',
	impuls: 'Impuls'
};

const SCHULUNG = 'Minileiterschulung August 2026 (Ein- und Ausstieg), in eigenen Worten';

export const startRituale: Ritual[] = [
	/* ---------- Einstieg ---------- */
	{
		id: 'ri-kerze-an',
		titel: 'Kerze in der Mitte',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Eine Kerze wird angezündet: Jetzt beginnt unsere Zeit.',
		ablauf: [
			'Alle sitzen im Kreis, in der Mitte liegt ein Tuch mit der Kerze.',
			'Ein Kind zündet die Kerze an (jede Woche ein anderes, die Leitung hilft).',
			'Kurz still sein, dann sagt die Leitung: „Schön, dass ihr da seid.“'
		],
		minuten: 3,
		alterVon: 6,
		alterBis: 14,
		material: ['Eine Kerze (oder LED-Kerze)', 'Ein Tuch für die Mitte'],
		quelle: SCHULUNG
	},
	{
		id: 'ri-wetterbericht',
		titel: 'Wetterbericht',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Wie geht es mir heute? Sonne, Wolke, Regen oder Gewitter.',
		ablauf: [
			'Die Leitung zeigt vier Wetter mit den Händen: Sonne (Arme rund), Wolke (wedeln), Regen (Finger zappeln), Gewitter (klatschen).',
			'Reihum zeigt jedes Kind sein Wetter, wer mag, sagt einen Satz dazu.',
			'Niemand muss erklären; die Leitung merkt sich, wer heute Regen hat.'
		],
		minuten: 5,
		alterVon: 6,
		alterBis: 12,
		material: [],
		quelle: SCHULUNG
	},
	{
		id: 'ri-namenswelle',
		titel: 'Namenswelle',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Jeder Name mit einer Bewegung, alle machen sie nach.',
		ablauf: [
			'Ein Kind sagt seinen Namen und macht eine Bewegung dazu.',
			'Alle wiederholen Namen und Bewegung, dann ist das nächste Kind dran.',
			'Am Schluss einmal die ganze Runde schnell hintereinander.'
		],
		minuten: 5,
		alterVon: 6,
		alterBis: 12,
		material: []
	},
	{
		id: 'ri-klatschkreis',
		titel: 'Klatschkreis',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Ein Klatscher wandert im Kreis und wird immer schneller.',
		ablauf: [
			'Alle stehen im Kreis. Ein Kind klatscht und schaut dabei zum Nachbarkind.',
			'Das klatscht weiter, so wandert der Klatscher reihum.',
			'Wer will, dreht die Richtung mit einem Doppelklatscher.'
		],
		minuten: 3,
		alterVon: 6,
		alterBis: 14,
		material: []
	},
	{
		id: 'ri-erzaehlstein',
		titel: 'Erzählstein',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Wer den Stein hält, erzählt, was diese Woche schön war.',
		ablauf: [
			'Ein Stein (immer derselbe) geht im Kreis herum.',
			'Wer ihn hält, erzählt einen Satz aus der Woche oder gibt ihn still weiter.',
			'Die anderen hören zu und unterbrechen nicht.'
		],
		minuten: 8,
		alterVon: 7,
		alterBis: 14,
		material: ['Ein Erzählstein'],
		quelle: SCHULUNG
	},
	{
		id: 'ri-begruessungslied',
		titel: 'Unser Anfangslied',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Jede Stunde beginnt mit demselben kurzen Lied der Gruppe.',
		ablauf: [
			'Die Gruppe sucht sich am Jahresanfang ein Lied aus, das alle gern singen.',
			'Es steht im Liederbuch der Gruppe und wird jede Woche zu Beginn gesungen.',
			'Mit Bewegungen oder Klatschen geht es auch ohne Gitarre.'
		],
		minuten: 4,
		alterVon: 6,
		alterBis: 14,
		material: ['Liederbücher']
	},
	{
		id: 'ri-ankommen-tuch',
		titel: 'Mitte gestalten',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Jedes Kind legt etwas zur Mitte und sagt, warum.',
		ablauf: [
			'Ein Tuch liegt in der Mitte, daneben ein Korb mit Dingen (Steine, Zapfen, Blätter, Bänder).',
			'Jedes Kind wählt ein Ding, das zu seiner Woche passt, und legt es aufs Tuch.',
			'Wer mag, sagt einen Satz dazu. Am Ende ist die Mitte bunt wie die Gruppe.'
		],
		minuten: 8,
		alterVon: 6,
		alterBis: 14,
		material: ['Ein Tuch für die Mitte', 'Ein Korb mit Naturdingen']
	},

	/* ---------- Abschluss ---------- */
	{
		id: 'ri-blitzlicht',
		titel: 'Daumen-Blitzlicht',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Daumen hoch, quer oder runter: Wie war die Stunde?',
		ablauf: [
			'Auf drei zeigen alle gleichzeitig ihren Daumen.',
			'Wer mag, sagt, was am besten war oder was nächstes Mal anders sein soll.',
			'Die Leitung bedankt sich, ohne zu bewerten.'
		],
		minuten: 3,
		alterVon: 6,
		alterBis: 14,
		material: [],
		quelle: SCHULUNG
	},
	{
		id: 'ri-haendedruck',
		titel: 'Händedruck-Welle',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Ein Händedruck wandert still durch den Kreis.',
		ablauf: [
			'Alle fassen sich an den Händen und schließen die Augen.',
			'Die Leitung drückt eine Hand, das Kind gibt den Druck weiter.',
			'Kommt er bei der Leitung an, sagt sie: „Bis nächste Woche!“'
		],
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: []
	},
	{
		id: 'ri-kerze-aus',
		titel: 'Kerze ausblasen',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Ein guter Wunsch, dann geht die Kerze aus.',
		ablauf: [
			'Die Kerze vom Anfang brennt noch in der Mitte.',
			'Ein Kind sagt einen Wunsch für die Woche (für sich, die Gruppe oder jemand anderen).',
			'Es bläst die Kerze aus, alle sagen gemeinsam „Amen“ oder „Tschüss“.'
		],
		minuten: 3,
		alterVon: 6,
		alterBis: 14,
		material: ['Eine Kerze (oder LED-Kerze)'],
		quelle: SCHULUNG
	},
	{
		id: 'ri-wollnetz',
		titel: 'Wollnetz',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Ein Wollknäuel verbindet alle: Was nehme ich mit?',
		ablauf: [
			'Wer das Knäuel hat, sagt, was er oder sie heute mitnimmt, und hält den Faden fest.',
			'Das Knäuel geht weiter zu einem Kind über den Kreis, so entsteht ein Netz.',
			'Zum Schluss heben alle das Netz gemeinsam hoch und legen es ab.'
		],
		minuten: 8,
		alterVon: 6,
		alterBis: 14,
		material: ['Ein Wollknäuel']
	},
	{
		id: 'ri-segenskreis',
		titel: 'Segenskreis',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Hände auf die Schultern, ein kurzer Segen für alle.',
		ablauf: [
			'Alle stehen im Kreis und legen die Hände auf die Schultern der Nachbarkinder.',
			'Die Leitung spricht einen kurzen Segen, etwa: „Gott, sei bei uns in dieser Woche, beim Spielen, in der Schule und zuhause.“',
			'Alle antworten „Amen“.'
		],
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: [],
		quelle: SCHULUNG
	},
	{
		id: 'ri-gute-wuensche-ball',
		titel: 'Gute-Wünsche-Ball',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Den Ball werfen und dem Kind etwas Gutes wünschen.',
		ablauf: [
			'Ein weicher Ball geht durch den Kreis.',
			'Wer wirft, sagt den Namen des Kindes und einen Wunsch („Ich wünsch dir ein gutes Fußballspiel“).',
			'Jedes Kind bekommt den Ball genau einmal.'
		],
		minuten: 5,
		alterVon: 6,
		alterBis: 12,
		material: ['Ein weicher Ball']
	},
	{
		id: 'ri-schlusslied',
		titel: 'Unser Schlusslied',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Jede Stunde endet mit demselben Lied.',
		ablauf: [
			'Ein ruhiges Lied, das die Gruppe gut kann, etwa ein Segenslied aus dem Liederbuch.',
			'Im Kreis, die Hände gefasst oder im Takt schwingend.',
			'Danach ist die Stunde wirklich vorbei, auch wenn noch Eltern warten.'
		],
		minuten: 4,
		alterVon: 6,
		alterBis: 14,
		material: ['Liederbücher']
	},
	{
		id: 'ri-stempel',
		titel: 'Stempel ins Heft',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Jedes Kind holt sich seinen Stempel für die Stunde.',
		ablauf: [
			'Jedes Kind hat ein kleines Jungscharheft oder eine Karte.',
			'Zum Schluss gibt es einen Stempel; wer fehlt, holt ihn beim nächsten Mal nach.',
			'Nach zehn Stempeln gibt es eine kleine Überraschung.'
		],
		minuten: 4,
		alterVon: 6,
		alterBis: 10,
		material: ['Stempel und Stempelkissen']
	},

	/* ---------- Block G (20.12.2026): Einstieg ---------- */
	{
		id: 'ri-atemzuege',
		titel: 'Drei Atemzüge',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Mit drei langsamen Atemzügen ankommen, auch nach einem vollen Tag.',
		ablauf: [
			'Alle stehen im Kreis, die Füße fest am Boden.',
			'Einatmen und die Arme heben, ausatmen und die Arme sinken lassen, dreimal.',
			'Die Leitung sagt: „Jetzt sind wir alle da.“'
		],
		minuten: 2,
		alterVon: 8,
		alterBis: 16,
		material: [],
		quelle: 'Block G, in eigenen Worten'
	},
	{
		id: 'ri-hoch-und-tief',
		titel: 'Hoch und Tief',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Für Ältere: Was war diese Woche gut, was war schwer?',
		ablauf: [
			'Reihum erzählt jede Person ein Hoch und ein Tief der Woche, in einem Satz.',
			'Die anderen hören nur zu, ohne Kommentar.',
			'Wer nichts sagen mag, sagt „weiter“.'
		],
		minuten: 6,
		alterVon: 11,
		alterBis: 16,
		material: [],
		quelle: 'Block G, in eigenen Worten'
	},
	{
		id: 'ri-stockkreis',
		titel: 'Stöcke in die Mitte',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Draußen ohne Kerze: Jedes Kind legt einen Stock in die Mitte.',
		ablauf: [
			'Auf dem Weg zum Platz sucht jedes Kind einen kleinen Stock.',
			'Reihum legt jedes Kind seinen Stock in die Mitte und sagt seinen Namen.',
			'Zusammen ergeben die Stöcke einen Stern: Wir sind eine Gruppe.'
		],
		minuten: 4,
		alterVon: 6,
		alterBis: 14,
		material: [],
		quelle: 'Block G, in eigenen Worten'
	},
	{
		id: 'ri-frage-des-tages',
		titel: 'Frage des Tages',
		art: 'ritual',
		wann: 'einstieg',
		kurz: 'Ein Kind zieht eine Frage, alle antworten kurz.',
		ablauf: [
			'Ein Kind zieht ein Kärtchen aus dem Glas, etwa „Welches Tier wärst du gern?“.',
			'Reihum antworten alle mit einem Satz.',
			'Das Kärtchen kommt an die Pinnwand, bis das Glas leer ist.'
		],
		minuten: 4,
		alterVon: 8,
		alterBis: 16,
		material: ['Ein Glas mit Fragekärtchen'],
		quelle: 'Block G, in eigenen Worten'
	},

	/* ---------- Block G (20.12.2026): Abschluss ---------- */
	{
		id: 'ri-satz-zum-mitnehmen',
		titel: 'Ein Satz zum Mitnehmen',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Für Ältere: Was nehme ich von heute mit nach Hause?',
		ablauf: [
			'Alle stehen im Kreis.',
			'Reihum sagt jede Person einen Satz, der mit „Ich nehme mit …“ beginnt.',
			'Die Leitung sagt zum Schluss ihren eigenen Satz.'
		],
		minuten: 4,
		alterVon: 11,
		alterBis: 16,
		material: [],
		quelle: 'Block G, in eigenen Worten'
	},
	{
		id: 'ri-abschiedsklatsch',
		titel: 'Abschiedsklatsch',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Ganz kurz: ein gemeinsamer Klatschrhythmus zum Schluss.',
		ablauf: [
			'Die Leitung klatscht einen kurzen Rhythmus vor.',
			'Alle klatschen ihn nach, dreimal, immer schneller.',
			'Beim letzten Mal rufen alle „Tschüss!“.'
		],
		minuten: 1,
		alterVon: 6,
		alterBis: 12,
		material: [],
		quelle: 'Block G, in eigenen Worten'
	},
	{
		id: 'ri-danke-steine',
		titel: 'Danke-Steine',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Für jedes Danke einen Stein in die Schale legen.',
		ablauf: [
			'In der Mitte steht eine leere Schale, daneben liegen kleine Steine.',
			'Wer mag, nimmt einen Stein, sagt, wofür er heute danke sagt, und legt ihn in die Schale.',
			'Zum Schluss schauen alle, wie voll die Schale geworden ist.'
		],
		minuten: 4,
		alterVon: 6,
		alterBis: 14,
		material: ['Eine Schale mit kleinen Steinen'],
		quelle: 'Block G, in eigenen Worten'
	},
	{
		id: 'ri-funken-zum-himmel',
		titel: 'Funken zum Himmel',
		art: 'ritual',
		wann: 'abschluss',
		kurz: 'Draußen oder am Feuer: Gute Wünsche steigen wie Funken auf.',
		ablauf: [
			'Alle stehen im Kreis und halten die Hände nach unten.',
			'Die Leitung sagt einen Wunsch für die Gruppe, alle heben langsam die Hände.',
			'Oben öffnen alle die Hände, als würden Funken zum Himmel fliegen.'
		],
		minuten: 2,
		alterVon: 6,
		alterBis: 16,
		material: [],
		quelle: 'Block G, in eigenen Worten'
	},

	/* ---------- Beides ---------- */
	{
		id: 'ri-gruppenruf',
		titel: 'Gruppenruf',
		art: 'ritual',
		wann: 'beides',
		kurz: 'Der eigene Ruf der Gruppe, laut und gemeinsam.',
		ablauf: [
			'Die Gruppe erfindet einen Ruf mit Bewegung (z. B. „Füchse – schlau und schnell!“).',
			'Alle legen eine Hand in die Mitte, die Leitung zählt bis drei.',
			'Gemeinsamer Ruf, Hände hoch.'
		],
		minuten: 1,
		alterVon: 6,
		alterBis: 14,
		material: []
	},
	{
		id: 'ri-stille-minute',
		titel: 'Eine Minute Stille',
		art: 'ritual',
		wann: 'beides',
		kurz: 'Gemeinsam still sein und hören, was zu hören ist.',
		ablauf: [
			'Alle setzen sich bequem hin und schließen die Augen.',
			'Die Leitung schlägt eine Klangschale oder ein Glas an, eine Minute ist es still.',
			'Danach erzählt, wer mag, was er oder sie gehört hat.'
		],
		minuten: 3,
		alterVon: 7,
		alterBis: 14,
		material: ['Stoppuhr']
	},

	/* ---------- Impulse zum Kirchenjahr ---------- */
	{
		id: 'im-start',
		titel: 'Platz für alle',
		art: 'impuls',
		wann: 'beides',
		kurz: 'Zum Jungscharstart: Jede und jeder gehört dazu.',
		ablauf: ['Die Leitung liest den Gedanken vor.', 'Kurz still sein, dann gemeinsames „Amen“.'],
		text: 'In unserer Gruppe ist Platz für alle: für die Lauten und die Leisen, für die Schnellen und die, die Zeit brauchen. Gott kennt jede und jeden von uns beim Namen. Schön, dass du da bist.',
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: [],
		anlass: 'jungscharstart'
	},
	{
		id: 'im-erntedank',
		titel: 'Danke sagen',
		art: 'impuls',
		wann: 'abschluss',
		kurz: 'Zu Erntedank: Wofür bin ich dankbar?',
		ablauf: [
			'Die Leitung liest den Gedanken vor.',
			'Wer mag, sagt ein Ding, für das er oder sie danke sagen will.'
		],
		text: 'Das Brot auf dem Tisch, die Äpfel im Garten, Freundinnen und Freunde, mit denen wir lachen: Vieles ist ein Geschenk. Gott, danke für alles, was wir heute haben, und hilf uns zu teilen.',
		minuten: 3,
		alterVon: 6,
		alterBis: 14,
		material: [],
		anlass: 'erntedank'
	},
	{
		id: 'im-martin',
		titel: 'Teilen wie Martin',
		art: 'impuls',
		wann: 'abschluss',
		kurz: 'Zu Martin: Wer braucht heute etwas von mir?',
		ablauf: ['Eine Laterne leuchtet in der Mitte.', 'Die Leitung liest den Gedanken vor.'],
		text: 'Martin hat seinen Mantel geteilt, obwohl ihm selbst kalt war. Teilen geht auch klein: ein Lächeln, ein Platz neben mir, ein Stück von der Jause. Gott, zeig uns, wo wir teilen können.',
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: ['Laternen mit LED-Licht'],
		anlass: 'martin'
	},
	{
		id: 'im-advent',
		titel: 'Warten auf das Licht',
		art: 'impuls',
		wann: 'beides',
		kurz: 'Im Advent: Jede Woche wird es ein bisschen heller.',
		ablauf: [
			'Die Kerzen am Adventkranz werden angezündet, so viele wie Adventsonntage waren.',
			'Die Leitung liest den Gedanken vor.'
		],
		text: 'Draußen wird es früh dunkel. Aber jede Woche brennt am Adventkranz eine Kerze mehr. So kommt Weihnachten näher, Schritt für Schritt. Gott, mach es hell in uns und bei allen, die sich allein fühlen.',
		minuten: 3,
		alterVon: 6,
		alterBis: 14,
		material: ['Adventkranz'],
		anlass: 'advent'
	},
	{
		id: 'im-nikolaus',
		titel: 'Heimlich Gutes tun',
		art: 'impuls',
		wann: 'abschluss',
		kurz: 'Zu Nikolaus: Gutes tun, ohne dass es jemand merkt.',
		ablauf: [
			'Die Leitung liest den Gedanken vor.',
			'Jedes Kind überlegt still eine gute Tat für die Woche.'
		],
		text: 'Nikolaus hat geholfen, ohne dass die Leute wussten, wer es war. Diese Woche darf jede und jeder von uns heimlich etwas Gutes tun. Mal sehen, ob es jemand merkt.',
		minuten: 2,
		alterVon: 6,
		alterBis: 12,
		material: [],
		anlass: 'nikolaus'
	},
	{
		id: 'im-fasching',
		titel: 'Hinter der Maske',
		art: 'impuls',
		wann: 'abschluss',
		kurz: 'Zu Fasching: Gott sieht mich, auch verkleidet.',
		ablauf: [
			'Alle halten kurz ihre Verkleidung oder Maske in der Hand.',
			'Die Leitung liest den Gedanken vor.'
		],
		text: 'Heute waren wir Piratinnen, Ritter und Drachen. Das macht Spaß! Und unter jeder Verkleidung steckt ein Mensch, den Gott genau so mag, wie er ist.',
		minuten: 2,
		alterVon: 6,
		alterBis: 12,
		material: ['Verkleidungskiste'],
		anlass: 'fasching'
	},
	{
		id: 'im-fastenzeit',
		titel: 'Weniger ist mehr',
		art: 'impuls',
		wann: 'beides',
		kurz: 'In der Fastenzeit: Worauf kann ich verzichten?',
		ablauf: [
			'Die Leitung liest den Gedanken vor.',
			'Wer mag, sagt, worauf er oder sie bis Ostern verzichten will.'
		],
		text: 'Vierzig Tage bis Ostern. Manche lassen Süßes weg, andere das Handy am Abend. Wenn wir etwas weglassen, wird Platz frei: für Zeit miteinander und für das, was wirklich wichtig ist.',
		minuten: 3,
		alterVon: 8,
		alterBis: 14,
		material: [],
		anlass: 'fastenzeit'
	},
	{
		id: 'im-ostern',
		titel: 'Das Leben gewinnt',
		art: 'impuls',
		wann: 'beides',
		kurz: 'Zu Ostern: Aus Traurigem kann Neues wachsen.',
		ablauf: ['In der Mitte liegt ein Samen oder ein Ei.', 'Die Leitung liest den Gedanken vor.'],
		text: 'Ein Samen sieht aus, als wäre nichts darin. Und doch wächst aus ihm eine Pflanze. Zu Ostern feiern wir: Jesus lebt. Auch wenn etwas traurig ist, kann wieder Neues anfangen.',
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: ['Samen oder kleine Pflanzen'],
		anlass: 'ostern'
	},
	{
		id: 'im-schulschluss',
		titel: 'Gut behütet in den Sommer',
		art: 'impuls',
		wann: 'abschluss',
		kurz: 'Zum Jahresabschluss: ein Segen für die Ferien.',
		ablauf: ['Alle stehen im Kreis.', 'Die Leitung liest den Segen vor, alle antworten „Amen“.'],
		text: 'Danke für ein Jahr voller Spiele, Lachen und Abenteuer. Gott, begleite uns in den Ferien: auf Reisen und zuhause, beim Baden und beim Faulenzen. Bis wir uns im Herbst wiedersehen.',
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: [],
		anlass: 'ferienbeginn'
	},

	/* ---------- Impulse, Block G (20.12.2026) ---------- */
	{
		id: 'im-start-zwei',
		titel: 'Neu und schon dabei',
		art: 'impuls',
		wann: 'einstieg',
		kurz: 'Zum Jungscharstart: für alle, die zum ersten Mal da sind.',
		ablauf: ['Die Leitung liest den Gedanken vor.', 'Kurz still sein, dann gemeinsames „Amen“.'],
		text: 'Manche kennen sich schon lange, manche sind heute zum ersten Mal da. Neu sein ist spannend und manchmal auch ein bisschen komisch. Gott, hilf uns, dass sich alle schnell zuhause fühlen.',
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: [],
		anlass: 'jungscharstart'
	},
	{
		id: 'im-allerheiligen',
		titel: 'Menschen, die uns fehlen',
		art: 'impuls',
		wann: 'abschluss',
		kurz: 'Zu Allerheiligen: an die denken, die nicht mehr bei uns sind.',
		ablauf: [
			'In der Mitte brennt eine Kerze.',
			'Die Leitung liest den Gedanken vor, wer mag, nennt leise einen Namen.'
		],
		text: 'Heute denken wir an Menschen, die gestorben sind: an eine Oma, einen Opa oder an jemand anderen, der uns fehlt. Wir dürfen traurig sein. Gott, wir vertrauen dir die an, die wir lieb haben.',
		minuten: 4,
		alterVon: 8,
		alterBis: 14,
		material: ['Eine Kerze'],
		anlass: 'allerheiligen'
	},
	{
		id: 'im-kinderrechte',
		titel: 'Jedes Kind zählt',
		art: 'impuls',
		wann: 'beides',
		kurz: 'Zum Tag der Kinderrechte: Alle Kinder haben Rechte.',
		ablauf: ['Die Leitung liest den Gedanken vor.', 'Kurz still sein, dann gemeinsames „Amen“.'],
		text: 'Jedes Kind hat das Recht zu spielen, zu lernen, gesund zu sein und gehört zu werden. Das gilt hier bei uns und auf der ganzen Welt. Gott, mach uns mutig, wenn jemand ungerecht behandelt wird.',
		minuten: 2,
		alterVon: 8,
		alterBis: 14,
		material: [],
		anlass: 'kinderrechte'
	},
	{
		id: 'im-weihnachten',
		titel: 'Ein Kind im Stall',
		art: 'impuls',
		wann: 'abschluss',
		kurz: 'Zu Weihnachten: Gott kommt ganz klein zu uns.',
		ablauf: ['Alle sitzen um die Krippe oder eine Kerze.', 'Die Leitung liest den Gedanken vor.'],
		text: 'Gott kommt nicht mit Krone und Palast, sondern als kleines Kind in einem Stall. Bei Jesus sind auch die Hirten willkommen, die sonst niemand einlädt. Frohe Weihnachten euch allen.',
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: [],
		anlass: 'weihnachten'
	},
	{
		id: 'im-sternsingen',
		titel: 'Segen für jedes Haus',
		art: 'impuls',
		wann: 'beides',
		kurz: 'Zum Sternsingen: den Segen weitertragen.',
		ablauf: ['Die Leitung liest den Gedanken vor.', 'Kurz still sein, dann gemeinsames „Amen“.'],
		text: 'Die Sternsinger gehen von Haus zu Haus und schreiben den Segen an die Tür. Sie sammeln für Kinder, denen es nicht so gut geht wie uns. Gott, segne alle, die heuer an unsere Tür klopfen und an deren Tür wir klopfen.',
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: [],
		anlass: 'sternsingen'
	},
	{
		id: 'im-karwoche',
		titel: 'Nicht allein',
		art: 'impuls',
		wann: 'abschluss',
		kurz: 'In der Karwoche: Auch in schweren Zeiten ist jemand da.',
		ablauf: ['Die Leitung liest den Gedanken vor.', 'Kurz still sein, dann gemeinsames „Amen“.'],
		text: 'Jesus hatte in dieser Woche Angst, und viele seiner Freunde liefen weg. Manchmal fühlen auch wir uns allein. Gott, sei bei allen, denen es gerade schwer geht, und schick ihnen jemanden, der bleibt.',
		minuten: 2,
		alterVon: 8,
		alterBis: 14,
		material: [],
		anlass: 'karwoche'
	},
	{
		id: 'im-pfingsten',
		titel: 'Feuer und Flamme',
		art: 'impuls',
		wann: 'beides',
		kurz: 'Zu Pfingsten: Gottes Geist macht Mut.',
		ablauf: ['Die Leitung liest den Gedanken vor.', 'Kurz still sein, dann gemeinsames „Amen“.'],
		text: 'Zu Pfingsten waren die Freundinnen und Freunde von Jesus plötzlich voller Mut. Sie gingen hinaus und erzählten allen davon, und alle verstanden sie. Gott, schenk uns diesen Mut und diese Begeisterung.',
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: [],
		anlass: 'pfingsten'
	},
	{
		id: 'im-muttertag',
		titel: 'Danke für dich',
		art: 'impuls',
		wann: 'abschluss',
		kurz: 'Zum Muttertag: danke an die, die für uns sorgen.',
		ablauf: ['Die Leitung liest den Gedanken vor.', 'Kurz still sein, dann gemeinsames „Amen“.'],
		text: 'Es gibt Menschen, die für uns kochen, trösten, zuhören und abholen: Mamas, Papas, Omas und viele andere. Heute sagen wir danke dafür. Gott, segne alle, die für uns sorgen.',
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: [],
		anlass: 'muttertag'
	},
	{
		id: 'im-sommer',
		titel: 'Zeit zum Staunen',
		art: 'impuls',
		wann: 'beides',
		kurz: 'Im Sommer: die Schöpfung bestaunen.',
		ablauf: [
			'Alle schauen eine Minute lang still in den Himmel oder ins Gras.',
			'Die Leitung liest den Gedanken vor.'
		],
		text: 'Der Himmel, die Wiese, der Käfer am Halm: Im Sommer gibt es so viel zu entdecken. Wer genau hinschaut, kommt aus dem Staunen nicht heraus. Gott, danke für diese wunderbare Welt.',
		minuten: 3,
		alterVon: 6,
		alterBis: 14,
		material: [],
		anlass: 'sommer'
	},
	{
		id: 'im-lager',
		titel: 'Unterwegs miteinander',
		art: 'impuls',
		wann: 'beides',
		kurz: 'Im Lager: gemeinsam unterwegs.',
		ablauf: ['Die Leitung liest den Gedanken vor.', 'Kurz still sein, dann gemeinsames „Amen“.'],
		text: 'Im Lager schlafen wir nah beieinander, kochen zusammen und lösen Probleme gemeinsam. Nicht immer ist alles leicht, aber zusammen schaffen wir viel. Gott, begleite uns durch diese Tage und behüte uns in der Nacht.',
		minuten: 2,
		alterVon: 6,
		alterBis: 14,
		material: [],
		anlass: 'lager'
	}
];

/** Passt das Ritual an diese Stelle (Einstieg = erste Phase, Abschluss = letzte)? */
export function passtAn(
	r: Pick<Ritual, 'wann'>,
	stelle: 'einstieg' | 'abschluss' | 'mitte'
): boolean {
	if (stelle === 'mitte') return true;
	return r.wann === 'beides' || r.wann === stelle;
}

export type RitualFilter = {
	suche?: string;
	wann?: RitualWann | 'alle';
	art?: RitualArt | 'alle';
	alter?: number | null;
};

const norm = (t: string) =>
	t.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();

export function filterRituale(liste: readonly Ritual[], f: RitualFilter): Ritual[] {
	const q = norm(f.suche ?? '');
	return liste.filter(
		(r) =>
			(!q || norm(`${r.titel} ${r.kurz} ${r.text ?? ''}`).includes(q)) &&
			(!f.wann || f.wann === 'alle' || r.wann === f.wann || r.wann === 'beides') &&
			(!f.art || f.art === 'alle' || r.art === f.art) &&
			(f.alter == null || (r.alterVon <= f.alter && f.alter <= r.alterBis))
	);
}

/** Prüft die Bibliothek: eindeutige IDs, sinnvolle Werte, Impulse mit Text. */
export function ritualePruefen(liste: readonly Ritual[]): string[] {
	const fehler: string[] = [];
	const ids = new Set<string>();
	for (const r of liste) {
		if (ids.has(r.id)) fehler.push(`${r.id}: doppelt`);
		ids.add(r.id);
		if (!r.titel.trim() || !r.kurz.trim()) fehler.push(`${r.id}: Titel oder Kurzsatz fehlt`);
		if (r.ablauf.length === 0) fehler.push(`${r.id}: kein Ablauf`);
		if (r.minuten < 1 || r.minuten > 15) fehler.push(`${r.id}: ${r.minuten} Min`);
		if (r.alterVon > r.alterBis) fehler.push(`${r.id}: Alter verkehrt`);
		if (r.art === 'impuls' && !r.text?.trim()) fehler.push(`${r.id}: Impuls ohne Text`);
	}
	return fehler;
}
