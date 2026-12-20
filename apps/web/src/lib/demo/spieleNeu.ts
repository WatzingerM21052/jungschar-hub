import type { Spiel } from './spiele';

/*
 * Ausbau der Spielesammlung, Block G (20.12.2026): Gelände und draußen
 * (auch am Abend), Spiele für Ältere ab 12, Kirchenjahr, kleine Gruppen im
 * kleinen Raum sowie ruhige Spiele zum Kennenlernen und Abschließen. Alle
 * Beschreibungen in eigenen Worten im festen Aufbau (Kurzsatz, Ablauf in
 * Schritten, Material, Varianten, Darauf achten).
 */
export const spieleNeu: Spiel[] = [
	// Gelände und draußen
	{
		id: 'baenderjagd',
		titel: 'Bänderjagd',
		kurz: 'Zwei Teams jagen sich die Bänder vom Gürtel',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 30,
		gruppe: '12–40 Kinder in zwei Teams',
		material: ['Stoffbänder in zwei Farben', 'Absperrband oder Hütchen'],
		ablauf:
			'Jedes Kind steckt ein Band seiner Teamfarbe hinten locker in den Hosenbund. Im abgesteckten Gelände versuchen alle, den anderen die Bänder abzuziehen. Wer sein Band verliert, läuft zur eigenen Basis und holt ein neues. Nach zehn Minuten zählen beide Teams die erbeuteten Bänder.',
		varianten: [
			'Mit Schatz: In jeder Basis liegt ein Ball, der nur mit Band geholt werden darf.',
			'Für Jüngere: kleineres Feld und drei Bänder je Kind, keine Basis.'
		],
		achtung: [
			'Bänder nur locker einstecken, nie knoten.',
			'Gelände vorher auf Löcher und Äste absuchen.'
		],
		tempo: 'bewegt'
	},
	{
		id: 'wegelagerer',
		titel: 'Wegelagerer',
		kurz: 'Boten bringen Nachrichten an den Wächtern vorbei ans Ziel',
		alterVon: 9,
		alterBis: 14,
		ort: 'draussen',
		dauer: 40,
		gruppe: '12–30 Kinder',
		material: ['Zettel mit Nachrichten', 'Stoffbänder für die Wächter', 'Ein Korb als Ziel'],
		ablauf:
			'Ein Drittel der Kinder sind Wegelagerer und tragen ein Band am Arm. Die anderen sind Boten und holen bei der Leitung je einen Zettel ab. Sie schleichen durch das Gelände zum Korb am anderen Ende. Wird ein Bote abgeschlagen, gibt er den Zettel ab und holt einen neuen. Nach jeder Runde wechseln die Rollen.',
		varianten: [
			'Zettel mit Buchstaben: Am Ende ergeben alle angekommenen Zettel einen Satz.',
			'Mit Passwort: Wer abgeschlagen wird, darf mit dem Passwort einmal weiter.'
		],
		achtung: ['Gelände klar begrenzen und die Grenzen vorher gemeinsam ablaufen.'],
		tempo: 'bewegt'
	},
	{
		id: 'waldmarkt',
		titel: 'Waldmarkt',
		kurz: 'Waren im Wald sammeln und am Markt klug tauschen',
		alterVon: 9,
		alterBis: 14,
		ort: 'draussen',
		dauer: 45,
		gruppe: '12–36 Kinder in Gruppen zu vier',
		material: [
			'Kärtchen in vier Farben (Holz, Stein, Wasser, Korn)',
			'Preisliste für die Händler',
			'Kleine Belohnungen'
		],
		ablauf:
			'Im Wald liegen bunte Kärtchen versteckt, jede Farbe ist eine Ware. Die Gruppen sammeln, so viel sie finden. Am Markt sitzt die Leitung als Händler und tauscht Waren nach einer Preisliste. Alle zehn Minuten ändern sich die Preise. Welche Gruppe hat am Ende die meisten Taler?',
		varianten: [
			'Gruppen dürfen auch untereinander handeln.',
			'Ein Gerücht ausrufen: „Holz wird bald teuer“, und sehen, was passiert.'
		],
		achtung: ['Sammelgebiet so wählen, dass alle Gruppen in Ruf- und Sichtweite bleiben.'],
		tempo: 'mittel'
	},
	{
		id: 'spurenleser',
		titel: 'Spurenleser',
		kurz: 'Einer Spur aus Zweigen und Steinen durch den Wald folgen',
		alterVon: 7,
		alterBis: 12,
		ort: 'draussen',
		dauer: 40,
		gruppe: '6–20 Kinder',
		material: ['Zweige, Steine und Zapfen vor Ort', 'Eine kleine Überraschung am Ziel'],
		ablauf:
			'Eine Leiterin geht voraus und legt mit Zweigen, Steinen und Zapfen Zeichen. Ein Pfeil zeigt den Weg, ein Kreuz heißt „falsch“, drei Steine heißen „hier abbiegen“. Die Kinder bekommen vorher die Zeichen erklärt und folgen der Spur. Am Ziel wartet eine Überraschung.',
		varianten: [
			'Ältere legen selbst eine Spur für eine zweite Gruppe.',
			'Unterwegs liegen Rätsel, deren Lösung die Richtung verrät.'
		],
		achtung: ['Spur nur auf Wegen legen, die alle Kinder sicher gehen können.'],
		tempo: 'mittel'
	},
	{
		id: 'kompass-sterne',
		titel: 'Kompass-Sterne',
		kurz: 'Mit Kompass und Schrittzahl versteckte Sterne finden',
		alterVon: 10,
		alterBis: 15,
		ort: 'draussen',
		dauer: 45,
		gruppe: '6–24 Kinder in Dreiergruppen',
		material: ['Ein Kompass je Gruppe', 'Karten mit Richtung und Schrittzahl', 'Papiersterne'],
		ablauf:
			'Jede Gruppe bekommt eine Startkarte, zum Beispiel „Norden, 30 Schritte“. Mit dem Kompass laufen die Kinder die Richtung ab und zählen ihre Schritte. Am Ende liegt ein Stern mit der nächsten Angabe. Nach fünf Sternen kommen alle Gruppen am selben Ziel an.',
		varianten: [
			'Vorher gemeinsam die eigene Schrittlänge ausmessen.',
			'Jede Gruppe startet an einem anderen Stern, damit sich niemand nachläuft.'
		],
		achtung: ['Strecken nur im bekannten Gelände legen, nicht über Straßen.'],
		tempo: 'mittel'
	},
	{
		id: 'unterschlupf-bauen',
		titel: 'Unterschlupf bauen',
		kurz: 'Aus Ästen und Laub ein Dach bauen, das den Regentest besteht',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 50,
		gruppe: '8–24 Kinder in Gruppen zu vier',
		material: ['Äste und Laub vor Ort', 'Schnur', 'Eine Gießkanne für den Test'],
		ablauf:
			'Jede Gruppe sucht sich einen Platz und baut aus Ästen, Laub und Schnur einen Unterschlupf. Ein Kuscheltier muss darunter Platz haben. Nach dreißig Minuten kommt die Gießkanne: Bleibt das Kuscheltier trocken? Danach erzählt jede Gruppe kurz, wie sie gebaut hat.',
		varianten: [
			'Mit Plane: Jede Gruppe bekommt eine kleine Plane und darf nur drei Knoten machen.'
		],
		achtung: [
			'Nur Totholz vom Boden nehmen, keine lebenden Äste abbrechen.',
			'Lange Äste nur zu zweit tragen.'
		],
		tempo: 'mittel'
	},
	{
		id: 'siedler-im-wald',
		titel: 'Siedler im Wald',
		kurz: 'Holz, Stein und Wasser sammeln und daraus ein Dorf bauen',
		alterVon: 9,
		alterBis: 14,
		ort: 'draussen',
		dauer: 60,
		gruppe: '16–40 Kinder in vier Gruppen',
		material: [
			'Rohstoffkärtchen in drei Farben',
			'Baupläne (Haus, Brunnen, Brücke)',
			'Bausteine oder Papphäuser als Dorfteile'
		],
		ablauf:
			'Vier Gruppen gründen je ein Dorf. Im Gelände holen sie Rohstoffe an Posten, bei denen jeweils eine kleine Aufgabe wartet. Mit den Rohstoffen kaufen sie in der Bauhütte Dorfteile nach Bauplan. Nach einer Stunde zeigt jede Gruppe ihr Dorf.',
		varianten: [
			'Ein Unwetter-Ereignis: Jedes Dorf verliert ein Teil und baut es gemeinsam wieder auf.',
			'Am Schluss werden alle Dörfer zu einer Stadt verbunden.'
		],
		achtung: ['An jedem Posten steht eine Leitungsperson, die das Gelände im Blick hat.'],
		tempo: 'mittel'
	},
	{
		id: 'schatzkarte-zeichnen',
		titel: 'Schatzkarte zeichnen',
		kurz: 'Einen Schatz verstecken und eine Karte für die anderen zeichnen',
		alterVon: 8,
		alterBis: 13,
		ort: 'draussen',
		dauer: 40,
		gruppe: '8–20 Kinder in zwei Gruppen',
		material: ['Papier und Stifte', 'Zwei kleine Schätze'],
		ablauf:
			'Beide Gruppen verstecken in ihrer Hälfte des Geländes einen Schatz. Dann zeichnen sie eine Karte mit Bäumen, Wegen und Steinen, aber ohne Worte. Die Gruppen tauschen die Karten und suchen den Schatz der anderen. Danach erzählen alle, welche Zeichen am meisten geholfen haben.',
		varianten: ['Die Karte wird in Teile zerschnitten und an verschiedenen Orten versteckt.'],
		achtung: ['Schätze nicht in Brennnesseln, Wasser oder unter Steinen verstecken.'],
		tempo: 'mittel'
	},
	{
		id: 'glucke-und-habicht',
		titel: 'Glucke und Habicht',
		kurz: 'Die Glucke schützt ihre Küken-Schlange vor dem Habicht',
		alterVon: 6,
		alterBis: 12,
		ort: 'draussen',
		dauer: 15,
		gruppe: '8–16 Kinder',
		material: [],
		ablauf:
			'Ein Kind ist die Glucke, dahinter halten sich die Küken an den Schultern fest. Der Habicht versucht, das letzte Küken abzuschlagen. Die Glucke breitet die Arme aus und stellt sich ihm in den Weg. Wird das Küken erwischt, wird es zum Habicht und der Habicht zur Glucke.',
		varianten: ['Mit zwei Schlangen und zwei Habichten bei großen Gruppen.'],
		achtung: ['Nur auf weichem Boden spielen, die Schlange reißt oft ab.'],
		tempo: 'bewegt'
	},
	{
		id: 'waldparcours',
		titel: 'Waldparcours',
		kurz: 'Über Stämme balancieren, unter Ästen kriechen, gegen die Uhr',
		alterVon: 7,
		alterBis: 14,
		ort: 'draussen',
		dauer: 30,
		gruppe: '6–24 Kinder',
		material: ['Was der Wald hergibt', 'Eine Stoppuhr', 'Absperrband für die Strecke'],
		ablauf:
			'Die Leitung steckt eine Strecke mit Baumstämmen, Wurzeln und tiefen Ästen ab. Die Kinder laufen sie nacheinander durch, eine Leiterin stoppt die Zeit. In der zweiten Runde versucht jedes Kind, die eigene Zeit zu schlagen. Zum Schluss bauen die Kinder selbst ein neues Hindernis ein.',
		varianten: [
			'Paarweise: Ein Kind führt das andere mit verbundenen Augen durch einen leichten Teil.'
		],
		achtung: [
			'Strecke vorher selbst ablaufen, morsche Stämme auslassen.',
			'Balancieren nur knapp über dem Boden.'
		],
		tempo: 'bewegt'
	},
	{
		id: 'klang-landkarte',
		titel: 'Klang-Landkarte',
		kurz: 'Still sitzen und jedes Geräusch auf einer Karte einzeichnen',
		alterVon: 7,
		alterBis: 14,
		ort: 'draussen',
		dauer: 15,
		gruppe: '4–20 Kinder',
		material: ['Ein Blatt mit einem Kreuz in der Mitte je Kind', 'Stifte', 'Unterlagen'],
		ablauf:
			'Jedes Kind sucht sich allein einen Platz. Das Kreuz in der Mitte des Blattes ist es selbst. Fünf Minuten lang zeichnet es jedes Geräusch dort ein, wo es herkommt, mit einem kleinen Zeichen. Danach vergleichen alle ihre Karten und erzählen, was sie gehört haben.',
		varianten: ['Am Abend wiederholen und die Karten vergleichen.'],
		achtung: ['Plätze in Sichtweite der Leitung wählen.'],
		tempo: 'ruhig'
	},
	{
		id: 'barfusspfad-bauen',
		titel: 'Barfußpfad bauen',
		kurz: 'Aus Zapfen, Moos und Sand einen Fühlweg legen und erspüren',
		alterVon: 6,
		alterBis: 12,
		ort: 'draussen',
		dauer: 40,
		gruppe: '6–20 Kinder',
		material: ['Naturmaterial vor Ort', 'Schnüre zur Begrenzung', 'Tücher zum Augenverbinden'],
		ablauf:
			'Die Gruppe sammelt Zapfen, Moos, Rinde, Sand und glatte Steine. Daraus legt sie Feld für Feld einen Pfad, begrenzt mit Schnüren. Danach gehen die Kinder barfuß und mit verbundenen Augen darüber, ein anderes Kind führt sie. Wer errät die Felder?',
		varianten: ['Mit Wasser: Ein Feld ist eine flache Schüssel mit kaltem Wasser.'],
		achtung: [
			'Den Boden vorher auf Glas, Disteln und Wespen absuchen.',
			'Barfuß nur mit Einverständnis, niemand muss mitmachen.'
		],
		tempo: 'ruhig'
	},
	{
		id: 'goldwaescher',
		titel: 'Goldwäscher',
		kurz: 'Im flachen Bach goldene Steine aus dem Sand sieben',
		alterVon: 6,
		alterBis: 12,
		ort: 'draussen',
		dauer: 30,
		gruppe: '6–16 Kinder',
		material: ['Goldbemalte Steine', 'Küchensiebe', 'Kübel'],
		ablauf:
			'Vorher verteilt die Leitung goldbemalte Steine im flachen Bachbett. Die Kinder sind Goldwäscher und sieben mit Küchensieben den Sand. Jeder Fund kommt in den Kübel der Gruppe. Zum Schluss tauschen alle ihr Gold im Lagerladen gegen eine kleine Belohnung.',
		varianten: ['Ohne Bach: in einer großen Sandkiste mit Wassereimern.'],
		achtung: [
			'Nur an flachen, ruhigen Stellen, eine Leitung steht immer im Wasser.',
			'Mit Schuhen ins Wasser, wegen spitzer Steine.'
		],
		tempo: 'ruhig'
	},
	{
		id: 'mini-floss-werft',
		titel: 'Mini-Floß-Werft',
		kurz: 'Ein kleines Floß bauen, das eine Kastanie trocken trägt',
		alterVon: 7,
		alterBis: 13,
		ort: 'draussen',
		dauer: 45,
		gruppe: '6–20 Kinder in Paaren',
		material: ['Stöckchen und Rinde vor Ort', 'Schnur', 'Je Paar eine Kastanie'],
		ablauf:
			'Jedes Paar baut aus Stöckchen, Rinde und Schnur ein Floß, so groß wie eine Hand. Darauf kommt eine Kastanie als Passagier. Am Bach oder in einem Wasserbecken wird getestet: Schwimmt das Floß, und bleibt die Kastanie drauf? Danach starten alle zu einer kleinen Regatta.',
		varianten: ['Mit Segel aus einem Blatt und einem Zahnstocher als Mast.'],
		achtung: ['Am Bach nur an flachen Stellen, Leitung immer dabei.'],
		tempo: 'ruhig'
	},
	{
		id: 'rettungsreifen-fangen',
		titel: 'Rettungsreifen-Fangen',
		kurz: 'Fangen mit Reifen als Inseln, auf denen man kurz sicher ist',
		alterVon: 6,
		alterBis: 12,
		ort: 'draussen',
		dauer: 15,
		gruppe: '10–30 Kinder',
		material: ['Fünf bis acht Reifen oder Seilkreise', 'Ein Band für die Fänger'],
		ablauf:
			'Im Feld liegen Reifen als Rettungsinseln. Wer in einem Reifen steht, kann nicht gefangen werden, aber höchstens bis fünf zählen. Pro Reifen darf nur ein Kind stehen. Wer gefangen wird, bekommt das Fängerband.',
		varianten: ['Mit jeder Runde einen Reifen wegnehmen.'],
		tempo: 'bewegt'
	},
	{
		id: 'drachen-steigen-lassen',
		titel: 'Drachen steigen lassen',
		kurz: 'Einfache Drachen basteln und auf der Wiese fliegen lassen',
		alterVon: 7,
		alterBis: 14,
		ort: 'draussen',
		dauer: 75,
		gruppe: '6–20 Kinder',
		material: ['Holzstäbe', 'Papier oder Folie', 'Schnur und Spulen', 'Klebeband'],
		ablauf:
			'Gemeinsam bauen alle aus zwei Stäben, Papier und Schnur einen einfachen Drachen. Jeder Drache bekommt einen Schwanz aus Papierschleifen. Auf einer offenen Wiese steigen die Drachen bei leichtem Wind. Wessen Drachen fliegt am längsten ohne Absturz?',
		varianten: ['Mit Botschaften: Ein Zettel mit Wunsch wird an der Schnur hinaufgeschickt.'],
		achtung: ['Nie in der Nähe von Stromleitungen, Straßen oder bei Gewitter.'],
		tempo: 'mittel'
	},
	{
		id: 'laubhaufen-schatz',
		titel: 'Laubhaufen-Schatz',
		kurz: 'Im großen Laubhaufen nach versteckten Dingen wühlen',
		alterVon: 4,
		alterBis: 9,
		ort: 'draussen',
		dauer: 20,
		gruppe: '6–15 Kinder',
		material: ['Ein großer Laubhaufen', 'Zehn bunte Gegenstände'],
		ablauf:
			'Alle rechen gemeinsam einen großen Laubhaufen zusammen. Die Leitung versteckt darin bunte Dinge, etwa Bälle, Löffel oder Bauklötze. Auf ein Zeichen wühlen alle los. Wer etwas findet, bringt es zur Leitung und nennt die Farbe.',
		varianten: ['Mit Liste: Jedes Kind sucht einen bestimmten Gegenstand.'],
		achtung: ['Laub vorher auf Äste, Glas und Hundekot prüfen.'],
		tempo: 'mittel'
	},
	{
		id: 'spritzpistolen-zielschiessen',
		titel: 'Spritzpistolen-Zielschießen',
		kurz: 'Becher mit dem Wasserstrahl von der Flasche schießen',
		alterVon: 6,
		alterBis: 14,
		ort: 'draussen',
		dauer: 20,
		gruppe: '6–24 Kinder',
		material: ['Wasserpistolen', 'Leere Flaschen', 'Plastikbecher', 'Ein Kübel Wasser'],
		ablauf:
			'Auf einer Bank stehen Flaschen mit Plastikbechern obendrauf. Die Kinder stehen hinter einer Linie und spritzen die Becher hinunter. Jedes Kind hat eine Füllung. Wie viele Becher schafft die Gruppe gemeinsam?',
		varianten: ['Staffel: Die Pistole wird am Kübel nachgefüllt und weitergereicht.'],
		achtung: ['Nie auf Gesichter zielen; an kühlen Tagen trockene Kleidung bereithalten.'],
		tempo: 'mittel'
	},
	{
		id: 'murmelbahn-im-sand',
		titel: 'Murmelbahn im Sand',
		kurz: 'Gemeinsam eine lange Murmelbahn in den Sand bauen',
		alterVon: 5,
		alterBis: 11,
		ort: 'draussen',
		dauer: 40,
		gruppe: '4–16 Kinder',
		material: ['Sandplatz oder Sandkiste', 'Murmeln', 'Schaufeln und Becher mit Wasser'],
		ablauf:
			'Auf einem Sandhügel baut die Gruppe eine Bahn mit Kurven, Tunneln und Sprungschanzen. Feuchter Sand hält besser. Immer wieder rollt eine Murmel als Test hinunter. Zum Schluss gibt es ein Rennen mit allen Murmeln.',
		varianten: ['Zwei Gruppen bauen je eine Bahn, dann werden beide verbunden.'],
		achtung: ['Murmeln danach zählen und wieder einsammeln, damit keine liegen bleibt.'],
		tempo: 'ruhig'
	},

	// Abends und im Dunkeln
	{
		id: 'schleichen-zum-leuchtturm',
		titel: 'Schleichen zum Leuchtturm',
		kurz: 'Am Leuchtturm mit der Lampe vorbei zum Schatz schleichen',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 25,
		gruppe: '8–25 Kinder',
		material: ['Eine Taschenlampe', 'Ein Gegenstand als Schatz'],
		ablauf:
			'Ein Kind ist der Leuchtturm und sitzt mit Taschenlampe neben dem Schatz. Die anderen schleichen aus etwa dreißig Metern heran. Hört der Leuchtturm ein Geräusch, leuchtet er in die Richtung. Wer angeleuchtet wird, geht zurück zum Start. Wer den Schatz holt, wird der neue Leuchtturm.',
		varianten: ['Mit zwei Leuchttürmen bei großen Gruppen.'],
		achtung: [
			'Gelände vorher bei Tag ablaufen.',
			'Nicht in die Augen leuchten, nur auf den Körper.'
		],
		abends: true,
		tempo: 'mittel'
	},
	{
		id: 'gluehende-fahnen',
		titel: 'Glühende Fahnen',
		kurz: 'Zwei Teams erobern im Dunkeln die leuchtende Fahne der anderen',
		alterVon: 10,
		alterBis: 15,
		ort: 'draussen',
		dauer: 40,
		gruppe: '14–40 Kinder in zwei Teams',
		material: ['Zwei Knicklichter als Fahnen', 'Leuchtbänder in zwei Farben', 'Taschenlampen'],
		ablauf:
			'Jedes Team legt in seiner Hälfte ein Knicklicht als Fahne gut sichtbar ab. Alle tragen ein Leuchtband in der Teamfarbe am Arm. Wer in der fremden Hälfte abgeschlagen wird, wartet am Gefängnisbaum, bis ein Teamkind ihn befreit. Gewonnen hat, wer die fremde Fahne in die eigene Hälfte bringt.',
		varianten: ['Mit drei kleinen Fahnen je Team, die einzeln zählen.'],
		achtung: [
			'Gelände bei Tag ablaufen und klar begrenzen.',
			'Gruppen nie allein ins Dunkle schicken.'
		],
		abends: true,
		tempo: 'bewegt'
	},
	{
		id: 'eulenruf-suche',
		titel: 'Eulenruf-Suche',
		kurz: 'Versteckten Eulen im Dunkeln nach ihrem Ruf folgen',
		alterVon: 7,
		alterBis: 12,
		ort: 'draussen',
		dauer: 25,
		gruppe: '6–20 Kinder in Gruppen zu drei',
		material: ['Kleine Kärtchen mit Eulenstempel', 'Taschenlampen'],
		ablauf:
			'Drei Leitende verstecken sich als Eulen im Gelände und rufen ab und zu „Uhu“. Jede Eule ruft anders: einmal, zweimal oder dreimal hintereinander. Die Gruppen folgen dem Ruf und holen sich bei jeder Eule einen Stempel. Wer alle drei Stempel hat, kommt zurück zum Feuer.',
		varianten: ['Ohne Taschenlampe, nur für Ältere und bei Mondlicht.'],
		achtung: [
			'Gelände bei Tag ablaufen, Gruppen bleiben zu dritt zusammen.',
			'Eulen nicht erschrecken lassen, keine Gruselgeräusche.'
		],
		abends: true,
		tempo: 'mittel'
	},
	{
		id: 'reflektor-pfad',
		titel: 'Reflektor-Pfad',
		kurz: 'Mit der Lampe einer Spur aus Reflektoren durch den Wald folgen',
		alterVon: 6,
		alterBis: 12,
		ort: 'draussen',
		dauer: 30,
		gruppe: '6–20 Kinder in Gruppen',
		material: ['Reflektoren oder Katzenaugen', 'Taschenlampen', 'Eine Überraschung am Ziel'],
		ablauf:
			'Bei Tag hängt die Leitung Reflektoren an Bäume entlang eines Weges. Abends gehen die Gruppen mit einer Taschenlampe los und leuchten nach dem nächsten Glitzern. Unterwegs hängen kleine Rätselkarten. Am Ziel wartet eine Überraschung.',
		varianten: ['Zwei Farben von Reflektoren für zwei unterschiedlich lange Wege.'],
		achtung: [
			'Weg nur auf festen Pfaden, bei Tag mit der Leitung abgehen.',
			'Reflektoren danach wieder abnehmen.'
		],
		abends: true,
		tempo: 'ruhig'
	},
	{
		id: 'leuchtkarten-memory',
		titel: 'Leuchtkarten-Memory',
		kurz: 'Memory mit Leuchtfarbe im Dunkeln, nur kurz aufleuchten',
		alterVon: 6,
		alterBis: 13,
		ort: 'draussen',
		dauer: 20,
		gruppe: '4–16 Kinder',
		material: ['Kartenpaare mit Leuchtfarbe bemalt', 'Eine Taschenlampe zum Aufladen'],
		ablauf:
			'Die Karten liegen verdeckt auf einer Decke. Wer dran ist, deckt zwei Karten auf und darf sie nur kurz anleuchten. Leuchtfarbe glüht ein paar Sekunden nach. Wer ein Paar findet, darf noch einmal.',
		varianten: ['Mit Sternbildern als Motiven, passend zum Sternenhimmel.'],
		achtung: ['Leuchtfarbe nur auf Wasserbasis verwenden.'],
		abends: true,
		tempo: 'ruhig'
	},
	{
		id: 'feuerkreis-quiz',
		titel: 'Feuerkreis-Quiz',
		kurz: 'Ruhiges Quiz am Lagerfeuer über den erlebten Tag',
		alterVon: 7,
		alterBis: 15,
		ort: 'draussen',
		dauer: 20,
		gruppe: '6–40 Kinder in Teams',
		material: ['Fragen zum Tag', 'Holzstäbchen als Punkte'],
		ablauf:
			'Am Lagerfeuer stellt die Leitung Fragen zum Tag: Was gab es zum Mittagessen? Wie hieß der Bach? Die Teams flüstern sich ab und sagen leise die Antwort. Für jede richtige Antwort gibt es ein Holzstäbchen. Zum Schluss wandern alle Stäbchen gemeinsam ins Feuer.',
		varianten: ['Die Kinder denken sich selbst Fragen über den Tag aus.'],
		achtung: ['Abstand zum Feuer halten, Kinder sitzen auf Bänken in einer festen Reihe.'],
		abends: true,
		tempo: 'ruhig'
	},

	// Für Ältere ab 12
	{
		id: 'pro-und-contra',
		titel: 'Pro und Contra',
		kurz: 'Für oder gegen eine lustige Behauptung streiten, mit Regeln',
		alterVon: 12,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 30,
		gruppe: '6–20 Jugendliche',
		material: ['Kärtchen mit Behauptungen', 'Eine Sanduhr oder Stoppuhr'],
		ablauf:
			'Zwei Teams ziehen eine Behauptung, etwa „Pizza ist ein Frühstück“. Ein Team ist dafür, das andere dagegen, egal was es denkt. Jedes Team hat abwechselnd eine Minute für ein Argument. Die Zuhörenden stimmen am Ende ab, wer besser überzeugt hat.',
		varianten: [
			'Seitenwechsel mitten im Streit: Wer eben dafür war, muss jetzt dagegen sein.',
			'Später ernste Themen aus der Gruppe, etwa Handyregeln im Lager.'
		],
		tempo: 'ruhig'
	},
	{
		id: 'tatort-pfarrsaal',
		titel: 'Tatort Pfarrsaal',
		kurz: 'Gemeinsam einen erfundenen Krimi mit Spuren und Zeugen lösen',
		alterVon: 11,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 60,
		gruppe: '6–20 Jugendliche in Teams',
		material: [
			'Ein erfundener Fall mit Personenkarten',
			'Spuren als Kärtchen im Raum',
			'Notizblöcke'
		],
		ablauf:
			'Der Kuchen für das Pfarrfest ist verschwunden. Im Raum liegen Spuren: ein Krümel, ein Schlüssel, ein Kassenzettel. Leitende spielen Zeugen und beantworten Fragen, sagen aber nicht alles. Die Teams sammeln Hinweise und nennen am Ende Täter, Zeit und Grund.',
		varianten: ['Ein Team schreibt den Fall für die nächste Gruppenstunde selbst.'],
		achtung: ['Keine echten Personen aus der Pfarre als Täter nehmen.'],
		tempo: 'ruhig'
	},
	{
		id: 'raetselbox-zahlenschloss',
		titel: 'Rätselbox mit Zahlenschloss',
		kurz: 'Vier Rätsel lösen, um das Zahlenschloss der Kiste zu knacken',
		alterVon: 10,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 40,
		gruppe: '4–16 Jugendliche in Teams zu vier',
		material: ['Eine Kiste mit Zahlenschloss', 'Vier Rätsel', 'Eine Überraschung in der Kiste'],
		ablauf:
			'Auf dem Tisch steht eine verschlossene Kiste. Jedes Rätsel liefert eine Ziffer: ein Bilderrätsel, eine Geheimschrift, eine Rechenaufgabe und ein Suchbild. Erst mit allen vier Ziffern geht das Schloss auf. Die Leitung gibt nach zehn Minuten Tipps, wenn ein Team feststeckt.',
		varianten: ['Mehrere Kisten hintereinander, die nächste Kiste liegt in der ersten.'],
		tempo: 'ruhig'
	},
	{
		id: 'werbung-fuer-unsinn',
		titel: 'Werbung für Unsinn',
		kurz: 'Einen Werbespot für eine völlig nutzlose Erfindung spielen',
		alterVon: 11,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 40,
		gruppe: '6–24 Jugendliche in Gruppen',
		material: ['Kärtchen mit unsinnigen Erfindungen', 'Verkleidungskiste'],
		ablauf:
			'Jede Gruppe zieht eine Erfindung, etwa einen Regenschirm mit Löchern. In zwanzig Minuten denkt sie sich einen Werbespot aus, mit Namen, Spruch und Szene. Dann spielt jede Gruppe ihren Spot vor. Die anderen dürfen mit Punkten „kaufen“.',
		varianten: ['Mit dem Handy filmen und am Elternabend zeigen, nur mit Einverständnis.'],
		achtung: ['Filmen nur, wenn alle Beteiligten zustimmen; keine Videos ins Internet.'],
		tempo: 'mittel'
	},
	{
		id: 'der-ahnungslose',
		titel: 'Der Ahnungslose',
		kurz: 'Alle kennen den geheimen Ort, nur einer nicht. Wer ist es?',
		alterVon: 11,
		alterBis: 16,
		ort: 'beides',
		dauer: 20,
		gruppe: '5–12 Jugendliche',
		material: ['Kärtchen mit Orten', 'Ein Kärtchen „Ahnungslos“'],
		ablauf:
			'Alle ziehen verdeckt ein Kärtchen. Auf allen steht derselbe Ort, etwa Schwimmbad, nur auf einem steht „Ahnungslos“. Reihum stellt jeder eine Frage zum Ort an jemand anderen. Der Ahnungslose versucht unauffällig mitzuraten. Nach drei Runden zeigen alle gleichzeitig auf den Verdächtigen.',
		varianten: ['Der Ahnungslose gewinnt, wenn er den Ort vor der Abstimmung errät.'],
		tempo: 'ruhig'
	},
	{
		id: 'drei-wege-raten',
		titel: 'Drei-Wege-Raten',
		kurz: 'Begriffe erklären, zeichnen oder vorspielen, gegen die Zeit',
		alterVon: 10,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 30,
		gruppe: '6–20 Jugendliche in zwei Teams',
		material: ['Begriffskärtchen', 'Ein Würfel', 'Papier und Stifte', 'Eine Sanduhr'],
		ablauf:
			'Wer dran ist, zieht einen Begriff und würfelt: 1 und 2 heißt erklären, 3 und 4 zeichnen, 5 und 6 vorspielen. Das eigene Team rät, bis die Sanduhr abläuft. Beim Erklären ist das gesuchte Wort verboten. Jeder richtige Begriff bringt einen Punkt.',
		varianten: ['Alle Begriffe aus einem Thema, etwa Bibel, Lager oder Filme.'],
		tempo: 'mittel'
	},
	{
		id: 'lieber-dies-oder-das',
		titel: 'Lieber dies oder das?',
		kurz: 'Sich im Raum für eine von zwei Möglichkeiten entscheiden',
		alterVon: 10,
		alterBis: 16,
		ort: 'beides',
		dauer: 15,
		gruppe: '6–30 Jugendliche',
		material: ['Eine Liste mit Fragen'],
		ablauf:
			'Eine Seite des Raums ist A, die andere B. Die Leitung fragt etwa: „Lieber nie mehr Schokolade oder nie mehr Pommes?“ Alle gehen auf eine Seite. Wer mag, erklärt kurz, warum. Niemand muss etwas sagen.',
		varianten: ['Die Jugendlichen schreiben eigene Fragen auf Zettel.'],
		achtung: ['Keine Fragen, die jemanden bloßstellen oder ausgrenzen.'],
		tempo: 'mittel'
	},
	{
		id: 'fuenf-dinge-insel',
		titel: 'Fünf Dinge für die Insel',
		kurz: 'Als Gruppe einigen: Welche fünf Dinge kommen mit auf die Insel?',
		alterVon: 11,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 30,
		gruppe: '6–24 Jugendliche in Gruppen zu vier',
		material: ['Liste mit zwanzig Gegenständen', 'Stifte'],
		ablauf:
			'Jede Person wählt zuerst allein fünf Gegenstände von der Liste. Dann muss sich die Gruppe auf genau fünf einigen. Abstimmen gilt nicht, alle müssen einverstanden sein. Zum Schluss erzählt jede Gruppe ihre Wahl und wie sie sich geeinigt hat.',
		varianten: ['Statt Insel: eine Woche Lager ohne Strom.'],
		tempo: 'ruhig'
	},
	{
		id: 'fotostory-handy',
		titel: 'Fotostory mit dem Handy',
		kurz: 'In fünf Bildern eine Geschichte erzählen, ohne ein Wort',
		alterVon: 11,
		alterBis: 16,
		ort: 'beides',
		dauer: 45,
		gruppe: '6–20 Jugendliche in Gruppen zu drei',
		material: ['Ein Handy oder eine Kamera je Gruppe', 'Ein Beamer zum Zeigen'],
		ablauf:
			'Jede Gruppe zieht ein Thema, etwa „Der verlorene Schlüssel“. Sie überlegt sich fünf Bilder, die die Geschichte ohne Text erzählen. Dann fotografiert sie die Szenen. Am Schluss zeigen alle ihre Stories, und die anderen erzählen, was sie sehen.',
		varianten: ['Mit Gegenständen statt Personen, damit niemand im Bild sein muss.'],
		achtung: [
			'Nur fotografieren, wer zustimmt; Bilder bleiben in der Gruppe.',
			'Nach dem Zeigen die Fotos gemeinsam löschen.'
		],
		tempo: 'mittel'
	},
	{
		id: 'kugellager-gespraech',
		titel: 'Kugellager-Gespräch',
		kurz: 'Im Doppelkreis kurz reden, dann rückt der Kreis weiter',
		alterVon: 10,
		alterBis: 16,
		ort: 'beides',
		dauer: 20,
		gruppe: '8–30 Jugendliche, gerade Zahl',
		material: ['Eine Liste mit Gesprächsfragen'],
		ablauf:
			'Die Gruppe bildet einen Innen- und einen Außenkreis, alle schauen einander an. Die Leitung stellt eine Frage, etwa „Was war dein bester Ferientag?“. Jedes Paar hat eine Minute. Dann rückt der Außenkreis einen Platz weiter, und es kommt die nächste Frage.',
		varianten: ['Zum Lagerbeginn mit Fragen zu Wünschen und Sorgen.'],
		tempo: 'ruhig'
	},
	{
		id: 'marktplatz-boerse',
		titel: 'Marktplatz-Börse',
		kurz: 'Waren kaufen und verkaufen, während die Preise schwanken',
		alterVon: 11,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 45,
		gruppe: '8–30 Jugendliche in Teams',
		material: ['Spielgeld', 'Warenkärtchen', 'Eine Tafel mit Preisen', 'Ereigniskarten'],
		ablauf:
			'Jedes Team startet mit gleich viel Spielgeld. An der Tafel stehen Preise für Äpfel, Holz, Wolle und Salz. Alle fünf Minuten zieht die Leitung eine Ereigniskarte, etwa „Frost, Äpfel werden knapp“, und ändert die Preise. Die Teams kaufen und verkaufen. Wer hat am Ende das meiste Geld?',
		varianten: ['Ein Team darf heimlich Gerüchte verbreiten.'],
		tempo: 'mittel'
	},
	{
		id: 'stadtrallye-kleingruppen',
		titel: 'Stadtrallye in Kleingruppen',
		kurz: 'Mit Fragebogen den Ort erkunden und Aufgaben lösen',
		alterVon: 12,
		alterBis: 16,
		ort: 'draussen',
		dauer: 90,
		gruppe: '9–30 Jugendliche in Gruppen zu drei',
		material: ['Fragebögen', 'Ortsplan', 'Notfallnummer der Leitung auf jedem Bogen'],
		ablauf:
			'Jede Gruppe bekommt einen Fragebogen und einen Ortsplan. Die Fragen führen zu Brunnen, Kirche, Gedenktafel und Bäckerei. Manche Aufgaben sind kreativ, etwa ein Lied für den Bürgermeister. Zur vereinbarten Zeit treffen sich alle am Treffpunkt und vergleichen die Antworten.',
		varianten: ['Mit Fotoaufgaben statt Fragen, nur Gebäude und Dinge.'],
		achtung: [
			'Nur in Gruppen zu dritt, mit festem Gebiet und fester Rückkehrzeit.',
			'Einverständnis der Eltern einholen; Leitung ist telefonisch erreichbar.'
		],
		tempo: 'mittel'
	},

	// Kirchenjahr
	{
		id: 'erntekorb-staffel',
		titel: 'Erntekorb-Staffel',
		kurz: 'Obst und Gemüse in der Staffel in den Erntekorb tragen',
		alterVon: 5,
		alterBis: 10,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–24 Kinder in zwei Teams',
		material: ['Äpfel, Kartoffeln und Kürbisse', 'Zwei Körbe', 'Zwei Löffel'],
		ablauf:
			'Am anderen Ende des Raumes liegt die Ernte. Jedes Kind läuft hin, holt ein Stück und legt es in den Korb des Teams. Kleine Stücke müssen auf dem Löffel getragen werden. Danach erzählt jedes Team, wofür es heuer danken möchte.',
		varianten: ['Die Ernte wird danach gemeinsam zu einem Obstsalat.'],
		achtung: ['Bei Obst und Gemüse an Allergien denken.'],
		tempo: 'bewegt'
	},
	{
		id: 'heiligen-steckbriefe',
		titel: 'Heiligen-Steckbriefe',
		kurz: 'Aus drei Hinweisen erraten, welche Heilige gemeint ist',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '6–24 Kinder in Teams',
		material: ['Steckbriefe von Heiligen mit je drei Hinweisen', 'Bilder der Heiligen'],
		ablauf:
			'Die Leitung liest den ersten Hinweis vor, etwa „Ich habe meinen Mantel geteilt“. Wer schon weiß, wer gemeint ist, ruft den Namen. Nach dem ersten Hinweis gibt es drei Punkte, nach dem zweiten zwei, nach dem dritten einen. Danach erzählt die Leitung kurz die Geschichte dazu.',
		varianten: ['Die Kinder schreiben einen Steckbrief über ihren Namenspatron.'],
		tempo: 'ruhig'
	},
	{
		id: 'martinsgans-suche',
		titel: 'Martinsgans-Suche',
		kurz: 'Versteckte Papiergänse finden, die das Versteck verraten',
		alterVon: 4,
		alterBis: 9,
		ort: 'beides',
		dauer: 20,
		gruppe: '6–20 Kinder',
		material: ['Gänse aus Papier', 'Ein Sackerl Kekse als Fund'],
		ablauf:
			'Die Leitung erzählt, wie die Gänse Martin im Stall verraten haben. Im Raum sind Papiergänse versteckt. Jede Gans trägt einen Buchstaben. Wenn alle Gänse gefunden sind, ergeben die Buchstaben ein Wort, das zum Versteck der Kekse führt.',
		varianten: ['Die Gänse schnattern: Ein Kind verrät mit „Ga-ga“, ob man nah dran ist.'],
		achtung: ['Bei Keksen an Allergien denken.'],
		tempo: 'mittel'
	},
	{
		id: 'packerl-staffel',
		titel: 'Packerl-Staffel mit Handschuhen',
		kurz: 'Mit dicken Handschuhen ein Geschenk einpacken, in der Staffel',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '8–24 Kinder in Teams',
		material: ['Dicke Winterhandschuhe', 'Schachteln', 'Geschenkpapier, Klebeband, Schleifen'],
		ablauf:
			'Jedes Team hat eine Schachtel, Papier und Klebeband. Wer dran ist, zieht die Handschuhe an und macht einen Schritt: Papier abschneiden, einwickeln, kleben oder Schleife binden. Dann gibt er die Handschuhe weiter. Welches Team hat zuerst ein schönes Packerl?',
		varianten: ['Die fertigen Packerl werden mit einem guten Wunsch weiterverschenkt.'],
		tempo: 'mittel'
	},
	{
		id: 'dem-stern-folgen',
		titel: 'Dem Stern folgen',
		kurz: 'Wie die Sterndeuter Stern um Stern bis zur Krippe finden',
		alterVon: 5,
		alterBis: 10,
		ort: 'beides',
		dauer: 25,
		gruppe: '6–20 Kinder',
		material: ['Goldene Papiersterne mit Hinweisen', 'Eine kleine Krippe als Ziel'],
		ablauf:
			'Die Kinder sind Sterndeuter auf dem Weg nach Betlehem. Am ersten Stern steht, wo der nächste hängt. Bei jedem Stern wartet eine kleine Aufgabe, etwa ein Lied oder ein Rätsel. Am letzten Stern finden sie die Krippe und legen ein selbstgebasteltes Geschenk dazu.',
		varianten: ['Draußen im Schnee mit Fußspuren statt Sternen.'],
		tempo: 'mittel'
	},
	{
		id: 'verkleidungs-staffel',
		titel: 'Verkleidungs-Staffel',
		kurz: 'Hut, Brille, Schal: alles an, laufen, alles weitergeben',
		alterVon: 5,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '8–24 Kinder in Teams',
		material: ['Je Team ein Sackerl mit Hut, Brille, Schal und großer Jacke'],
		ablauf:
			'Das erste Kind zieht alles aus dem Sackerl an und läuft eine Runde. Zurück am Start zieht es alles aus und gibt es dem nächsten Kind. Erst wenn alles richtig sitzt, darf losgelaufen werden. Welches Team ist zuerst fertig?',
		varianten: ['Zum Schluss ein Gruppenfoto aller Verkleidungen, nur mit Einverständnis.'],
		tempo: 'bewegt'
	},
	{
		id: 'eier-rollrennen',
		titel: 'Eier-Rollrennen',
		kurz: 'Ein hartgekochtes Ei nur mit der Nase ins Ziel rollen',
		alterVon: 5,
		alterBis: 12,
		ort: 'beides',
		dauer: 15,
		gruppe: '4–16 Kinder',
		material: ['Hartgekochte Eier', 'Kreide oder Schnur für die Bahnen'],
		ablauf:
			'Jedes Kind kniet an der Startlinie vor seinem Ei. Auf ein Zeichen rollen alle ihr Ei nur mit der Nase über die Bahn. Wessen Ei rollt aus der Bahn, beginnt beim letzten Punkt neu. Danach werden die Eier gemeinsam gegessen oder gepeckt.',
		varianten: ['Mit dem Kochlöffel statt der Nase für Jüngere.'],
		achtung: ['Auf sauberem Boden spielen; bei Ei-Allergie mit Tischtennisbällen.'],
		tempo: 'mittel'
	},
	{
		id: 'sprachenwirrwarr',
		titel: 'Sprachenwirrwarr',
		kurz: 'Eine Botschaft ohne gemeinsame Sprache weitergeben',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '8–24 Kinder in Teams',
		material: ['Kärtchen mit kurzen Botschaften'],
		ablauf:
			'Jedes Team bekommt eine Botschaft, etwa „Treffen wir uns morgen beim Bäcker“. Das erste Kind gibt sie nur mit Händen, Gesten und Lauten weiter, ohne echte Wörter. Am Ende sagt das letzte Kind, was angekommen ist. Danach erzählt die Leitung, wie zu Pfingsten alle einander verstanden.',
		varianten: ['Mit erfundenen Fantasiesprachen, die jede Gruppe selbst ausdenkt.'],
		tempo: 'ruhig'
	},

	// Kleine Gruppen und kleiner Raum
	{
		id: 'schnippfussball',
		titel: 'Schnippfußball',
		kurz: 'Eine Papierkugel mit dem Finger ins Tor am Tisch schnippen',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '2–8 Kinder',
		material: ['Ein Tisch', 'Eine Papierkugel', 'Zwei Tore aus Büroklammern oder Bechern'],
		ablauf:
			'Auf beiden Enden des Tisches steht ein kleines Tor. Abwechselnd schnippen die Spieler die Papierkugel mit dem Finger. Wer das Tor des anderen trifft, bekommt einen Punkt. Fällt die Kugel vom Tisch, ist der andere dran.',
		varianten: ['Mit drei Schnipsern pro Zug und einer Torfrau aus einer Hand.'],
		tempo: 'ruhig'
	},
	{
		id: 'kartenhaus-wettbau',
		titel: 'Kartenhaus-Wettbau',
		kurz: 'Wer baut das höchste Kartenhaus, bevor es einstürzt?',
		alterVon: 8,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '2–12 Kinder',
		material: ['Alte Spielkarten', 'Eine Stoppuhr'],
		ablauf:
			'Jedes Kind oder Paar bekommt einen Stapel Spielkarten. Fünf Minuten lang wird gebaut. Stürzt das Haus ein, darf man neu anfangen. Am Ende misst die Leitung, welches Haus am höchsten steht.',
		varianten: ['Mit Bierdeckeln für Jüngere, die halten besser.'],
		tempo: 'ruhig'
	},
	{
		id: 'wuerfel-monster',
		titel: 'Würfel-Monster',
		kurz: 'Würfeln und Teil für Teil ein lustiges Monster zeichnen',
		alterVon: 5,
		alterBis: 11,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '2–12 Kinder',
		material: ['Würfel', 'Papier und Stifte', 'Eine Liste: 1 Kopf, 2 Augen, 3 Arme …'],
		ablauf:
			'Jede Zahl steht für einen Körperteil, etwa 1 für einen Kopf, 2 für ein Auge, 3 für einen Arm. Reihum würfelt jedes Kind und zeichnet den Teil an sein Monster. Nach zehn Runden zeigen alle ihr Monster und geben ihm einen Namen.',
		varianten: ['Gemeinsam: Alle zeichnen an einem großen Monster auf Packpapier.'],
		tempo: 'ruhig'
	},
	{
		id: 'tisch-curling',
		titel: 'Tisch-Curling',
		kurz: 'Kronkorken über den Tisch so nah wie möglich ans Ziel schieben',
		alterVon: 6,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '2–8 Kinder',
		material: ['Ein langer Tisch', 'Kronkorken in zwei Farben', 'Ein Kreis aus Papier als Ziel'],
		ablauf:
			'Am Ende des Tisches liegt ein Papierkreis. Beide Teams schieben abwechselnd ihre Kronkorken vom anderen Ende. Man darf fremde Korken wegschießen. Nach allen Würfen zählen die Korken, die am nächsten am Kreis liegen.',
		varianten: ['Mit Münzen auf einem glatten Boden für mehr Weite.'],
		tempo: 'ruhig'
	},
	{
		id: 'buchstabensuppe',
		titel: 'Buchstabensuppe',
		kurz: 'Aus gezogenen Buchstaben so viele Wörter wie möglich legen',
		alterVon: 8,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '2–12 Kinder',
		material: ['Buchstabenkärtchen in einer Schüssel', 'Papier und Stifte'],
		ablauf:
			'Die Leitung zieht zehn Buchstaben aus der Schüssel und legt sie offen hin. Alle schreiben in drei Minuten Wörter auf, die man damit legen kann. Jeder Buchstabe darf pro Wort nur einmal vorkommen. Lange Wörter bringen mehr Punkte.',
		varianten: ['Zu zweit: Beide legen abwechselnd ein Wort an das andere an.'],
		tempo: 'ruhig'
	},
	{
		id: 'staebchen-wettbewerb',
		titel: 'Stäbchen-Wettbewerb',
		kurz: 'Wattebäusche mit Essstäbchen von Schüssel zu Schüssel tragen',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '2–12 Kinder',
		material: ['Essstäbchen', 'Wattebäusche', 'Zwei Schüsseln je Kind'],
		ablauf:
			'Vor jedem Kind stehen zwei Schüsseln, in einer liegen zehn Wattebäusche. Mit Essstäbchen trägt jedes Kind die Watte in die andere Schüssel. Fällt ein Bausch, muss er mit den Stäbchen aufgehoben werden. Wer ist zuerst fertig?',
		varianten: ['Schwerer: mit Erdnussflips oder Nudeln, bei Allergien Watte.'],
		tempo: 'ruhig'
	},
	{
		id: 'bild-diktat',
		titel: 'Bild-Diktat',
		kurz: 'Einer beschreibt ein Bild, die anderen zeichnen es blind nach',
		alterVon: 7,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '2–16 Kinder in Paaren',
		material: ['Einfache Bilder aus Formen', 'Papier und Stifte'],
		ablauf:
			'Die Paare sitzen Rücken an Rücken. Ein Kind hat ein Bild aus Kreisen, Dreiecken und Linien und beschreibt es. Das andere zeichnet nur nach den Worten, ohne Fragen. Danach vergleichen beide und tauschen die Rollen.',
		varianten: ['Mit Fragen: Der Zeichner darf drei Ja-Nein-Fragen stellen.'],
		tempo: 'ruhig'
	},
	{
		id: 'regenwetter-olympiade',
		titel: 'Regenwetter-Olympiade',
		kurz: 'Fünf Mini-Disziplinen im Gruppenraum, mit Siegerehrung',
		alterVon: 6,
		alterBis: 13,
		ort: 'drinnen',
		dauer: 45,
		gruppe: '4–16 Kinder',
		material: [
			'Watte, Strohhalme, Becher, Papier, Bohnen',
			'Ein Punkteblatt',
			'Medaillen aus Karton'
		],
		ablauf:
			'Fünf Stationen: Watte pusten, Becherturm bauen, Papierflieger werfen, Bohnen sortieren und Sitzweitsprung. An jeder Station hat jedes Kind zwei Versuche. Die Punkte kommen auf ein gemeinsames Blatt. Zum Schluss bekommen alle eine Medaille für ihre beste Disziplin.',
		varianten: ['Die Kinder erfinden selbst eine sechste Disziplin.'],
		tempo: 'mittel'
	},

	// Ruhig, zum Kennenlernen und Abschließen
	{
		id: 'steckbrief-raten',
		titel: 'Steckbrief-Raten',
		kurz: 'Anonyme Steckbriefe vorlesen und raten, wer das ist',
		alterVon: 8,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '6–24 Kinder',
		material: ['Steckbrief-Vorlagen', 'Stifte', 'Ein Sackerl'],
		ablauf:
			'Alle füllen einen Steckbrief aus: Lieblingsessen, Haustier, Traumberuf und etwas, das niemand weiß. Die Zettel kommen ohne Namen in ein Sackerl. Die Leitung liest einen vor, und alle raten. Wer erkannt wird, erzählt kurz etwas dazu.',
		varianten: ['Mit einem Babyfoto statt Steckbrief, nur wenn alle mitmachen wollen.'],
		tempo: 'ruhig'
	},
	{
		id: 'fragenwuerfel',
		titel: 'Fragenwürfel',
		kurz: 'Würfeln und die Frage zur gewürfelten Zahl beantworten',
		alterVon: 7,
		alterBis: 16,
		ort: 'beides',
		dauer: 15,
		gruppe: '4–16 Kinder',
		material: ['Ein großer Würfel', 'Ein Blatt mit sechs Fragen'],
		ablauf:
			'Auf einem Blatt stehen sechs Fragen, etwa 1: Lieblingsessen, 2: Wohin würdest du reisen?, 3: Was kannst du gut? Reihum würfelt jedes Kind und beantwortet die Frage zu seiner Zahl. Wer eine Frage nicht beantworten mag, darf noch einmal würfeln. Nach jeder Runde tauscht die Gruppe eine Frage aus.',
		varianten: ['Die Kinder schreiben die sechs Fragen selbst auf.'],
		tempo: 'ruhig'
	},
	{
		id: 'mein-lieblingsding',
		titel: 'Mein Lieblingsding',
		kurz: 'Jedes Kind zeigt einen Gegenstand und erzählt seine Geschichte',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '4–15 Kinder',
		material: ['Je Kind ein Gegenstand von zu Hause'],
		ablauf:
			'Eine Woche vorher bitten wir alle, etwas Wichtiges mitzubringen. Im Sitzkreis liegen die Dinge in der Mitte. Zuerst raten alle, wem was gehört. Dann erzählt jedes Kind, warum ihm das Ding wichtig ist.',
		varianten: ['Ohne Gegenstand: ein Foto auf dem Handy der Eltern zeigen.'],
		achtung: ['Wertvolles lieber zu Hause lassen, ein Foto tut es auch.'],
		tempo: 'ruhig'
	},
	{
		id: 'lebende-landkarte',
		titel: 'Lebende Landkarte',
		kurz: 'Der Raum wird zur Landkarte: Wo bist du geboren, wo warst du?',
		alterVon: 7,
		alterBis: 16,
		ort: 'beides',
		dauer: 15,
		gruppe: '6–30 Kinder',
		material: ['Kreppband oder Seile für Himmelsrichtungen'],
		ablauf:
			'Die Leitung zeigt, wo im Raum Norden, Süden und der eigene Ort liegen. Dann stellt sie Fragen: Wo bist du geboren? Wo warst du zuletzt auf Urlaub? Alle stellen sich an die passende Stelle. Wer mag, erzählt etwas zu seinem Platz.',
		varianten: ['Mit Fragen zum Ort: Wo wohnst du, wo gehst du zur Schule?'],
		tempo: 'mittel'
	},
	{
		id: 'ruecken-post',
		titel: 'Rücken-Post',
		kurz: 'Ein Bild auf den Rücken malen und so weitergeben',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–20 Kinder in Reihen',
		material: ['Papier und Stift für das letzte Kind'],
		ablauf:
			'Alle sitzen hintereinander in einer Reihe. Das letzte Kind bekommt ein einfaches Bild gezeigt, etwa ein Haus. Es malt das Bild mit dem Finger auf den Rücken vor ihm. So wandert das Bild nach vorne. Das erste Kind zeichnet auf Papier, was angekommen ist.',
		varianten: ['Mit Buchstaben oder kurzen Wörtern für Ältere.'],
		achtung: ['Vorher fragen, ob alle am Rücken berührt werden möchten.'],
		tempo: 'ruhig'
	},
	{
		id: 'wasserbecher-kreis',
		titel: 'Wasserbecher-Kreis',
		kurz: 'Einen vollen Becher im Kreis weitergeben, ohne zu verschütten',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '6–20 Kinder',
		material: ['Ein randvoller Becher Wasser', 'Ein Handtuch'],
		ablauf:
			'Alle sitzen im Kreis und werden ganz leise. Ein randvoller Becher wandert langsam von Hand zu Hand. Niemand spricht, alle schauen zu. Wenn der Becher wieder am Anfang ist, ohne einen Tropfen zu verlieren, freut sich die ganze Gruppe.',
		varianten: ['Mit geschlossenen Augen für Ältere, nur über den Händen.'],
		tempo: 'ruhig'
	},
	{
		id: 'bis-zwanzig-zaehlen',
		titel: 'Gemeinsam bis zwanzig zählen',
		kurz: 'Ohne Absprache reihum bis zwanzig zählen, nie zwei gleichzeitig',
		alterVon: 8,
		alterBis: 16,
		ort: 'beides',
		dauer: 10,
		gruppe: '6–20 Kinder',
		material: [],
		ablauf:
			'Alle stehen im Kreis und schauen auf den Boden. Jemand beginnt mit „eins“. Danach sagt irgendwer die nächste Zahl, ohne Reihenfolge und ohne Zeichen. Sprechen zwei gleichzeitig, beginnt die Gruppe wieder bei eins. Schafft ihr es bis zwanzig?',
		varianten: ['Mit geschlossenen Augen, für mehr Spannung.'],
		tempo: 'ruhig'
	}
];
