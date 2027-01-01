import type { Spiel } from './spiele';

/*
 * Ausbau vom 1.1.2027, dort wo die Sammlung dünn war: Spiele ab 11 und 12
 * Jahren (Taktik, Reden, Abend) und kurze Spiele für draußen ohne viel
 * Vorbereitung. Alle Beschreibungen in eigenen Worten.
 */
export const spieleAeltere: Spiel[] = [
	// Ab 11 und 12 Jahren
	{
		id: 'funkstille',
		titel: 'Funkstille',
		kurz: 'Ein Team baut nach, was nur eine Person gesehen hat',
		alterVon: 11,
		alterBis: 99,
		ort: 'drinnen',
		dauer: 25,
		gruppe: '8–24 Personen in Teams zu vier',
		material: ['Gleiche Bausteine für jedes Team', 'Ein fertiges Bauwerk unter einem Tuch'],
		ablauf:
			'Im Nebenraum steht ein kleines Bauwerk. Je Team geht eine Person schauen, kommt zurück und erklärt es einer zweiten. Die zweite gibt es an die Bauleute weiter, darf aber selbst keinen Stein angreifen. Nachfragen ist nur zweimal erlaubt. Nach zehn Minuten wird verglichen.',
		varianten: [
			'Schwerer: Die Bauleute sitzen mit dem Rücken zur Erklärung.',
			'Zum Nachreden: Wo ging etwas verloren, und was hat geholfen?'
		],
		tempo: 'mittel'
	},
	{
		id: 'planspiel-fest',
		titel: 'Das Fest mit zu wenig Geld',
		kurz: 'Jede Rolle will etwas anderes, am Ende zählt ein gemeinsamer Plan',
		alterVon: 12,
		alterBis: 99,
		ort: 'drinnen',
		dauer: 50,
		gruppe: '8–25 Personen',
		material: ['Rollenkärtchen', 'Preisliste auf einem Plakat', 'Spielgeld', 'Stifte'],
		ablauf:
			'Die Gruppe plant ein Fest und hat 200 Taler. Jede Kleingruppe bekommt eine Rolle, zum Beispiel Musik, Essen, Umwelt oder Familien mit kleinen Kindern. Zuerst überlegt jede für sich, was ihr wichtig ist. Dann wird verhandelt, Bündnisse sind erlaubt. Nach 25 Minuten muss ein Plan stehen, dem alle zustimmen und der sich ausgeht.',
		varianten: ['Mittendrin kommt eine Nachricht: Der Saal kostet plötzlich 40 Taler mehr.'],
		achtung: ['Am Schluss alle bewusst aus der Rolle aussteigen lassen.'],
		tempo: 'ruhig'
	},
	{
		id: 'doppelagent',
		titel: 'Doppelagent',
		kurz: 'Zwei Teams lösen Aufträge, in jedem sitzt jemand vom anderen',
		alterVon: 12,
		alterBis: 99,
		ort: 'beides',
		dauer: 45,
		gruppe: '12–30 Personen in zwei Teams',
		material: ['Rollenzettel', 'Sechs kleine Aufträge je Team', 'Stimmzettel'],
		ablauf:
			'Alle ziehen geheim einen Zettel. In jedem Team steht auf einem Zettel „Doppelagent“. Die Teams lösen reihum Aufträge, etwas bauen, etwas finden, etwas auswendig lernen. Der Doppelagent bremst unauffällig. Nach jedem zweiten Auftrag darf das Team beraten und eine Person verdächtigen. Am Ende zählen gelöste Aufträge und ein richtiger Verdacht.',
		achtung: ['Vorher ausmachen: Verdächtigt wird die Rolle, nie die Person.'],
		tempo: 'mittel'
	},
	{
		id: 'blitzdebatte',
		titel: 'Blitzdebatte',
		kurz: 'Eine Minute dafür, eine Minute dagegen, egal was du wirklich denkst',
		alterVon: 12,
		alterBis: 99,
		ort: 'beides',
		dauer: 20,
		gruppe: '6–20 Personen',
		material: ['Zettel mit Streitfragen', 'Stoppuhr'],
		ablauf:
			'Zwei Personen ziehen eine Frage, etwa „Gehört Ananas auf die Pizza?“. Eine Münze entscheidet, wer dafür und wer dagegen ist. Beide reden eine Minute ohne Unterbrechung. Danach haben beide noch einen Satz. Die anderen zeigen mit dem Daumen, wer überzeugender war.',
		varianten: ['Mitten in der Rede ruft die Leitung „Wechsel“, und beide tauschen die Meinung.'],
		achtung: ['Lustige Fragen nehmen, nichts, was jemanden persönlich trifft.'],
		tempo: 'ruhig'
	},
	{
		id: 'stiller-raub',
		titel: 'Der stille Raub',
		kurz: 'Im Dunkeln den Schatz holen, ohne dass der Wächter etwas hört',
		alterVon: 11,
		alterBis: 99,
		ort: 'beides',
		abends: true,
		dauer: 25,
		gruppe: '8–25 Personen',
		material: ['Schlüsselbund oder Glöckchen', 'Taschenlampe', 'Augenbinde'],
		ablauf:
			'Der Wächter sitzt mit verbundenen Augen in der Mitte, vor ihm liegt der Schlüsselbund. Die anderen stehen weit außen im Kreis. Die Leitung zeigt auf eine Person, die sich anschleicht. Hört der Wächter etwas, leuchtet er genau dorthin. Wer getroffen wird, geht zurück. Wer den Schlüsselbund zum Platz bringt, wird der nächste Wächter.',
		varianten: ['Zwei schleichen gleichzeitig von verschiedenen Seiten.'],
		achtung: ['Boden vorher nach Stolperstellen absuchen.'],
		tempo: 'ruhig'
	},
	{
		id: 'stadtplan-im-kopf',
		titel: 'Stadtplan im Kopf',
		kurz: 'Blind durch den Raum, nur mit Ansagen des eigenen Teams',
		alterVon: 11,
		alterBis: 99,
		ort: 'beides',
		dauer: 20,
		gruppe: '8–24 Personen in Teams',
		material: ['Kreppband oder Seile', 'Augenbinden', 'Hindernisse'],
		ablauf:
			'Am Boden ist ein Straßennetz mit Hindernissen gelegt. Jedes Team plant zwei Minuten und macht eigene Befehle aus, aber keine Wörter wie links, rechts, vor oder zurück. Dann geht eine Person mit verbundenen Augen vom Start zum Ziel. Jede Berührung kostet fünf Sekunden.',
		varianten: ['Beide Teams gleichzeitig: Jetzt muss man die eigenen Stimmen heraushören.'],
		achtung: ['Eine Person geht immer als Sicherung daneben.'],
		tempo: 'mittel'
	},
	{
		id: 'bieterrunde',
		titel: 'Bieterrunde',
		kurz: 'Teams bieten, wie viel sie schaffen, und müssen es dann beweisen',
		alterVon: 11,
		alterBis: 99,
		ort: 'beides',
		dauer: 30,
		gruppe: '8–30 Personen in zwei bis vier Teams',
		material: ['Liste mit Aufgaben', 'Stoppuhr', 'Alltagsdinge'],
		ablauf:
			'Die Leitung nennt eine Aufgabe, zum Beispiel „Liegestütze in 30 Sekunden“ oder „Flüsse in Österreich“. Die Teams überbieten einander, bis niemand mehr höher geht. Das höchste Gebot muss sofort bewiesen werden. Klappt es, gibt es den Punkt, sonst bekommen ihn alle anderen.',
		varianten: ['Jedes Team darf einmal einen Joker setzen, dann zählt die Runde doppelt.'],
		achtung: ['Wissen, Geschick und Bewegung mischen, damit alle einmal glänzen.'],
		tempo: 'mittel'
	},
	{
		id: 'werte-versteigerung',
		titel: 'Was ist dir wichtig?',
		kurz: 'Mit begrenztem Geld ersteigern, was im Leben zählt',
		alterVon: 12,
		alterBis: 99,
		ort: 'drinnen',
		dauer: 40,
		gruppe: '6–25 Personen',
		material: ['Kärtchen mit Werten', 'Spielgeld', 'Ein Hammer oder Kochlöffel'],
		ablauf:
			'Alle bekommen 100 Taler und eine Liste, etwa gute Freunde, viel Freizeit, Gesundheit, Mut, Ruhm, Glaube. Zuerst überlegt jede Person für sich, wofür sie wie viel ausgeben würde. Dann wird versteigert, jedes Kärtchen nur einmal. Am Schluss erzählen alle, die mögen, was sie bekommen haben und was sie gern gehabt hätten.',
		achtung: ['Keine Antwort bewerten, und niemand muss etwas erzählen.'],
		tempo: 'ruhig'
	},
	{
		id: 'nachtkurier',
		titel: 'Nachtkurier',
		kurz: 'Leuchtende Nachrichten durch ein bewachtes Gelände bringen',
		alterVon: 12,
		alterBis: 99,
		ort: 'draussen',
		abends: true,
		dauer: 50,
		gruppe: '15–50 Personen',
		material: [
			'Knicklichter',
			'Zettel mit Teilen einer Botschaft',
			'Taschenlampen für die Wachen',
			'Absperrband'
		],
		ablauf:
			'Zwei Teams bringen Zettel vom eigenen Lager zum Funkturm in der Mitte. Dazwischen gehen Wachen der Leitung auf festen Wegen. Wer angeleuchtet und beim Namen genannt wird, gibt den Zettel ab und startet neu. Mit genug Zetteln lässt sich die Botschaft lesen. Wer sie zuerst richtig vorliest, gewinnt.',
		varianten: ['Ohne Namen: Die Wachen rufen die Farbe des Knicklichts.'],
		achtung: [
			'Gelände bei Tag ablaufen und Gefahrenstellen absperren.',
			'Immer zu zweit unterwegs, mit klarem Zeichen für das Ende.'
		],
		tempo: 'bewegt'
	},
	{
		id: 'drei-baelle-taktik',
		titel: 'Drei Körbe',
		kurz: 'Laufen, werfen und den richtigen Moment erwischen',
		alterVon: 11,
		alterBis: 99,
		ort: 'beides',
		dauer: 20,
		gruppe: '10–30 Personen in zwei Teams',
		material: ['Drei Kübel je Team', 'Viele weiche Bälle', 'Zwei Farben Bänder'],
		ablauf:
			'Auf beiden Seiten stehen drei Kübel, sie zählen einen, zwei und fünf Punkte. Der Fünfer steht am weitesten hinten. Alle werfen gleichzeitig in die Kübel der anderen, aber niemand darf mit einem Ball in der Hand laufen. Jedes Team stellt zwei Leute zur Abwehr ab. Nach vier Minuten wird gezählt, dann gibt es eine Taktikpause und die zweite Runde.',
		tempo: 'bewegt'
	},
	// Kurz und draußen, fast ohne Material
	{
		id: 'baumwechsel',
		titel: 'Baumwechsel',
		kurz: 'Alle haben einen Baum, nur eine Person nicht',
		alterVon: 6,
		alterBis: 14,
		ort: 'draussen',
		dauer: 10,
		gruppe: '6–25 Kinder',
		material: [],
		ablauf:
			'Jedes Kind steht an einem Baum, eines steht in der Mitte. Auf „Wechsel!“ suchen sich alle einen neuen Baum. Wer keinen findet, ruft als Nächstes. Den gleichen Baum darf man nicht zweimal hintereinander nehmen.',
		varianten: ['Die Mitte ruft eine Gangart dazu, etwa „Wechsel, aber rückwärts!“.'],
		achtung: ['Auf Wurzeln und tiefe Äste hinweisen.'],
		tempo: 'bewegt'
	},
	{
		id: 'wiesen-abc',
		titel: 'Wiesen-ABC',
		kurz: 'Zu jedem Buchstaben etwas finden, das man sehen kann',
		alterVon: 7,
		alterBis: 14,
		ort: 'draussen',
		dauer: 10,
		gruppe: '4–30 Kinder in Kleingruppen',
		material: [],
		ablauf:
			'Die Leitung nennt einen Buchstaben. Jede Kleingruppe läuft los und stellt sich zu etwas, das damit beginnt: A wie Ast, B wie Brennnessel. Jedes Ding zählt nur einmal. Nach zehn Buchstaben ist Schluss.',
		tempo: 'bewegt'
	},
	{
		id: 'zapfenziel',
		titel: 'Zapfenziel',
		kurz: 'Wer trifft den Stock mit drei Zapfen?',
		alterVon: 6,
		alterBis: 99,
		ort: 'draussen',
		dauer: 10,
		gruppe: '2–20 Personen',
		material: [],
		ablauf:
			'Alle suchen sich drei Zapfen und markieren mit einem Stock das Ziel. Von einer Linie aus wirft jede Person der Reihe nach. Wer am nächsten liegt, steckt das Ziel für die nächste Runde, aber nicht weiter als zehn Schritte.',
		achtung: ['Erst holen gehen, wenn alle geworfen haben.'],
		tempo: 'ruhig'
	},
	{
		id: 'wolkenkino',
		titel: 'Wolkenkino',
		kurz: 'Im Gras liegen und aus Wolken eine Geschichte machen',
		alterVon: 5,
		alterBis: 14,
		ort: 'draussen',
		dauer: 10,
		gruppe: '2–25 Kinder',
		material: ['Decken'],
		ablauf:
			'Alle liegen sternförmig im Gras, die Köpfe zur Mitte. Ein Kind zeigt eine Wolke und sagt, was es darin sieht. Das nächste sucht eine andere Wolke und erzählt damit weiter. So entsteht eine gemeinsame Geschichte.',
		achtung: ['Nie in die Sonne schauen, Köpfe in den Schatten legen.'],
		tempo: 'ruhig'
	},
	{
		id: 'wegzaehler',
		titel: 'Wegzähler',
		kurz: 'Ein Spiel fürs Gehen: schätzen, wie viele Schritte es noch sind',
		alterVon: 6,
		alterBis: 14,
		ort: 'draussen',
		dauer: 10,
		gruppe: '2–30 Kinder',
		material: [],
		ablauf:
			'Beim Wandern zeigt ein Kind auf etwas weiter vorne, zum Beispiel eine Bank. Alle schätzen laut, wie viele Schritte es bis dorthin sind. Dann wird gemeinsam gezählt. Wer am besten geschätzt hat, sucht das nächste Ziel aus.',
		tempo: 'ruhig'
	},
	{
		id: 'kreisjagd',
		titel: 'Kreisjagd',
		kurz: 'Zwei Bälle laufen im Kreis, der eine will den anderen einholen',
		alterVon: 7,
		alterBis: 14,
		ort: 'draussen',
		dauer: 10,
		gruppe: '10–30 Kinder',
		material: ['Zwei verschiedene Bälle'],
		ablauf:
			'Alle stehen im Kreis und zählen auf eins und zwei ab. Die Einser geben den einen Ball weiter, die Zweier den anderen, immer zum nächsten Kind im eigenen Team. Die Bälle starten gegenüber und laufen gleich herum. Ein Team gewinnt, wenn sein Ball den anderen überholt.',
		varianten: ['Auf einen Pfiff wechselt die Richtung.'],
		tempo: 'bewegt'
	}
];
