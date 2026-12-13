import type { Spiel } from './spiele';

/*
 * Ausbau der Spielesammlung (13.12.2026): bewährte Gruppenspiele, die in der
 * Sammlung noch fehlten. Abgeglichen mit der Spielesammlung der Jungschar
 * Wien (nur Titel) und den Unterlagen der Grundschulung; alle Beschreibungen sind
 * in eigenen Worten geschrieben, im festen Aufbau: Kurzsatz, Ablauf in
 * Schritten, Material, Varianten.
 */
export const spieleMehr: Spiel[] = [
	// Kennenlernen und Ankommen
	{
		id: 'namensball',
		titel: 'Namensball',
		kurz: 'Ball zuwerfen und dabei Namen lernen',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–25 Kinder',
		material: ['Ein weicher Ball, später zwei oder drei'],
		ablauf:
			'Alle stehen im Kreis. Wer den Ball wirft, ruft zuerst den Namen der Person, die ihn fangen soll. Nach ein paar Runden kommt ein zweiter Ball dazu. Wer schon alle Namen kann, darf den Ball blind ansagen.',
		varianten: [
			'Mit Lieblingsessen: Wer fängt, sagt Namen und Lieblingsessen.',
			'Gleiche Reihenfolge merken und dann rückwärts spielen.'
		]
	},
	{
		id: 'wollknaeuel-netz',
		titel: 'Wollknäuel-Netz',
		kurz: 'Ein Netz aus Wolle verbindet die Gruppe',
		alterVon: 6,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: ['Ein Wollknäuel'],
		ablauf:
			'Alle sitzen im Kreis. Wer das Knäuel hat, sagt den eigenen Namen und etwas über sich, hält den Faden fest und wirft das Knäuel weiter. So entsteht ein Netz. Zum Schluss wird es rückwärts aufgewickelt: Wer das Knäuel bekommt, sagt, was die vorige Person erzählt hat.',
		varianten: [
			'Zum Abschluss einer Woche: Jede Person sagt, was ihr gefallen hat.',
			'Gemeinsam etwas Leichtes (Luftballon) auf dem Netz tragen.'
		],
		motiv: 'sessel'
	},
	{
		id: 'zwiebelkreis',
		titel: 'Zwiebelkreis',
		kurz: 'Kurze Gespräche im Innen- und Außenkreis',
		alterVon: 9,
		alterBis: 16,
		ort: 'beides',
		dauer: 15,
		gruppe: '10–30 Kinder, gerade Zahl',
		material: ['Fragenkärtchen oder eine Liste mit Fragen'],
		ablauf:
			'Die Gruppe bildet einen Innen- und einen Außenkreis, je zwei schauen sich an. Die Leitung stellt eine Frage, die Paare reden eine Minute darüber. Dann rückt der Außenkreis einen Platz weiter und es gibt eine neue Frage.',
		varianten: [
			'Für Jüngere: statt reden etwas zeigen (Lieblingstier vormachen).',
			'Zum Schluss stellt jede Person ihr letztes Gegenüber vor.'
		]
	},
	{
		id: 'gemeinsamkeiten-finden',
		titel: 'Gemeinsamkeiten finden',
		kurz: 'Kleine Gruppen suchen, was alle verbindet',
		alterVon: 8,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '8–30 Kinder',
		material: ['Zettel und Stifte'],
		ablauf:
			'Die Gruppe teilt sich in Vierergruppen. Jede Gruppe hat fünf Minuten Zeit, um möglichst viele Dinge zu finden, die für alle vier gelten, z. B. gleiche Lieblingsfarbe oder ein Haustier. Danach stellt jede Gruppe ihre überraschendste Gemeinsamkeit vor.',
		varianten: ['Nur Dinge zählen, die man nicht sieht (keine Kleidung, keine Haarfarbe).']
	},
	{
		id: 'namensschlange',
		titel: 'Namensschlange',
		kurz: 'Eine Schlange wächst mit jedem Namen',
		alterVon: 6,
		alterBis: 10,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–25 Kinder',
		material: [],
		ablauf:
			'Ein Kind ist der Schlangenkopf und schlängelt durch den Raum. Es bleibt vor einem anderen Kind stehen, beide sagen ihre Namen. Das andere Kind hängt sich hinten an. Jedes Mal ruft die ganze Schlange alle Namen von vorne nach hinten.',
		varianten: ['Mit Geräusch: Jedes neue Schlangenglied bringt ein Zischen oder Rasseln mit.']
	},

	// Bewegung und Fangen
	{
		id: 'hase-und-jaeger',
		titel: 'Hase und Jäger',
		kurz: 'Abwerfspiel mit weichem Ball im Feld',
		alterVon: 7,
		alterBis: 13,
		ort: 'beides',
		dauer: 20,
		gruppe: '10–30 Kinder',
		material: ['Ein weicher Ball', 'Feldbegrenzung'],
		ablauf:
			'Ein Kind ist Jäger und bekommt den Ball, alle anderen sind Hasen. Mit dem Ball darf der Jäger nicht laufen, nur zielen und werfen. Wer getroffen wird, wird auch Jäger. Die Jäger passen sich den Ball zu, bis nur noch ein Hase übrig ist.',
		varianten: ['Nur unter die Hüfte zielen.', 'Mit zwei Bällen, wenn die Gruppe groß ist.']
	},
	{
		id: 'katz-und-maus',
		titel: 'Katz und Maus',
		kurz: 'Die Maus flieht durch das Tor im Kreis',
		alterVon: 6,
		alterBis: 10,
		ort: 'draussen',
		dauer: 15,
		gruppe: '12–30 Kinder',
		material: [],
		ablauf:
			'Alle fassen sich im Kreis an den Händen, eine Maus steht innen, eine Katze außen. Der Kreis hilft der Maus: Er hebt die Arme für sie und senkt sie, wenn die Katze durch will. Wird die Maus gefangen, suchen beide eine neue Katze und Maus aus.',
		varianten: ['Mit zwei Mäusen gleichzeitig.', 'Die Katze bewegt sich nur hüpfend.']
	},
	{
		id: 'baeumchen-wechsel-dich',
		titel: 'Bäumchen, wechsel dich',
		kurz: 'Plätze tauschen, bevor jemand den Baum schnappt',
		alterVon: 6,
		alterBis: 10,
		ort: 'draussen',
		dauer: 15,
		gruppe: '8–20 Kinder',
		material: ['Bäume, Reifen oder Markierungen, eine weniger als Kinder'],
		ablauf:
			'Jedes Kind steht an einem Baum, eines steht in der Mitte. Ruft es „Bäumchen, wechsel dich!“, laufen alle zu einem neuen Baum. Das Kind in der Mitte versucht, einen freien Baum zu erwischen. Wer übrig bleibt, ruft als Nächstes.',
		varianten: ['Drinnen mit Teppichfliesen oder Reifen.']
	},
	{
		id: 'drachenschwanz',
		titel: 'Drachenschwanz',
		kurz: 'Der Drachenkopf jagt den eigenen Schwanz',
		alterVon: 7,
		alterBis: 13,
		ort: 'draussen',
		dauer: 15,
		gruppe: '8–24 Kinder',
		material: ['Ein Tuch pro Drachen'],
		ablauf:
			'Fünf bis acht Kinder halten sich an den Schultern und bilden einen Drachen. Das letzte Kind steckt ein Tuch als Schwanz in den Hosenbund. Der Kopf versucht, das Tuch zu schnappen, ohne dass der Drache reißt. Gelingt es, wird der Kopf zum Schwanz.',
		varianten: ['Zwei Drachen jagen sich gegenseitig die Schwänze.']
	},
	{
		id: 'schattenfangen',
		titel: 'Schattenfangen',
		kurz: 'Gefangen ist, auf wessen Schatten jemand tritt',
		alterVon: 6,
		alterBis: 12,
		ort: 'draussen',
		dauer: 10,
		gruppe: '6–25 Kinder',
		material: ['Sonnenschein'],
		ablauf:
			'Ein Kind fängt, aber nicht mit den Händen: Es muss auf den Schatten eines anderen Kindes treten. Wer im Schatten eines Baumes oder Hauses steht, ist sicher, aber nur bis drei gezählt. Wer erwischt wird, fängt als Nächstes.',
		varianten: ['Abends mit Taschenlampen an einer Wand.']
	},
	{
		id: 'krake',
		titel: 'Krake',
		kurz: 'Die Krake wächst mit jedem gefangenen Fisch',
		alterVon: 7,
		alterBis: 14,
		ort: 'beides',
		dauer: 15,
		gruppe: '12–40 Kinder',
		material: ['Spielfeld mit zwei Seitenlinien'],
		ablauf:
			'Alle Fische stehen an einer Seite, die Krake in der Mitte. Ruft sie „Fische, schwimmt!“, laufen alle auf die andere Seite. Wen die Krake berührt, bleibt als Tentakel stehen, wo er erwischt wurde, und darf nur mit den Armen fangen. Gewonnen hat der letzte Fisch.',
		varianten: ['Tentakel dürfen einen Schritt machen.']
	},
	{
		id: 'ampelspiel',
		titel: 'Ampelspiel',
		kurz: 'Rot, Gelb, Grün: Bewegung auf Zuruf',
		alterVon: 5,
		alterBis: 9,
		ort: 'beides',
		dauer: 10,
		gruppe: '6–30 Kinder',
		material: ['Drei Tücher oder Karten in Rot, Gelb und Grün'],
		ablauf:
			'Die Leitung hält eine Farbe hoch. Bei Grün laufen alle, bei Gelb gehen alle langsam, bei Rot frieren alle ein. Wer sich bei Rot noch bewegt, macht eine Runde die Ampel.',
		varianten: [
			'Weitere Farben dazunehmen: Blau heißt hüpfen, Weiß heißt rückwärts.',
			'Als Autofahrt mit Lenkrad aus Pappteller.'
		]
	},
	{
		id: 'zeitungsklatschen',
		achtung: ['Nur aufs Knie tippen, nie auf Kopf oder Arme.'],
		titel: 'Zeitungsklatschen',
		kurz: 'Name rufen, bevor die Zeitungsrolle trifft',
		alterVon: 8,
		alterBis: 15,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '8–20 Kinder',
		material: ['Eine Zeitung, fest gerollt', 'Ein Hocker in der Mitte', 'Sesselkreis'],
		ablauf:
			'Ein Kind steht mit der Zeitungsrolle in der Mitte. Eine Person im Kreis ruft einen Namen. Das Kind in der Mitte versucht, dieser Person sanft aufs Knie zu tippen, bevor sie selbst einen anderen Namen ruft. Wer getroffen wird, geht in die Mitte.',
		varianten: ['Mit zwei Zeitungsrollen und zwei Kindern in der Mitte.'],
		motiv: 'sessel'
	},
	{
		id: 'ballon-volleyball',
		titel: 'Ballon-Volleyball',
		kurz: 'Volleyball mit Luftballon über eine Schnur',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '6–20 Kinder',
		material: ['Luftballons', 'Eine Schnur quer durch den Raum'],
		ablauf:
			'Zwei Teams sitzen oder knien auf beiden Seiten der Schnur. Der Ballon wird hinübergespielt und darf den Boden nicht berühren. Jedes Team darf ihn höchstens dreimal berühren. Fällt er auf den Boden, bekommt das andere Team einen Punkt.',
		varianten: [
			'Im Sitzen spielen, dann können alle gleich gut mit.',
			'Mit zwei Ballons gleichzeitig.'
		],
		motiv: 'ball'
	},
	{
		id: 'burgball',
		titel: 'Burgball',
		kurz: 'Die Burg in der Mitte verteidigen',
		alterVon: 9,
		alterBis: 15,
		ort: 'beides',
		dauer: 20,
		gruppe: '10–24 Kinder',
		material: [
			'Ein weicher Ball',
			'Kegel oder Flaschen als Burg',
			'Ein Kreis aus Seil oder Kreide'
		],
		ablauf:
			'In der Mitte steht eine Burg aus Kegeln, ein Kind bewacht sie. Die anderen stehen außerhalb des Kreises und passen sich den Ball zu, um die Burg umzuwerfen. Die Wache wehrt mit Händen und Beinen ab. Wer die Burg trifft, wird die neue Wache.',
		varianten: ['Zwei Wachen, wenn die Gruppe groß ist.'],
		motiv: 'ball'
	},
	{
		id: 'zehnerln',
		titel: 'Zehnerln',
		kurz: 'Ballspiel an der Wand mit zehn Stufen',
		alterVon: 7,
		alterBis: 14,
		ort: 'draussen',
		dauer: 20,
		gruppe: '2–6 Kinder je Wand',
		material: ['Ein Ball pro Wand', 'Eine Wand ohne Fenster'],
		ablauf:
			'Wer dran ist, wirft den Ball zehnmal an die Wand und fängt ihn, dann neunmal mit Klatschen, achtmal unter dem Bein, und so weiter bis eins. Die Leitung legt vorher die Kunststücke fest. Fällt der Ball, ist das nächste Kind dran und man macht später an der gleichen Stufe weiter.',
		varianten: ['Für Jüngere: nur fünf Stufen.', 'Die Gruppe erfindet die Kunststücke selbst.']
	},
	{
		id: 'himmel-und-hoelle',
		titel: 'Himmel und Hölle',
		kurz: 'Hüpfspiel mit Kreide und Steinchen',
		alterVon: 5,
		alterBis: 11,
		ort: 'draussen',
		dauer: 20,
		gruppe: '2–8 Kinder je Feld',
		material: ['Straßenkreide', 'Ein flacher Stein pro Kind'],
		ablauf:
			'Mit Kreide wird ein Hüpffeld mit Zahlen gemalt. Das Kind wirft seinen Stein in Feld 1 und hüpft auf einem Bein durch alle Felder, das Feld mit dem Stein wird übersprungen. Auf dem Rückweg hebt es den Stein auf. Danach geht es mit Feld 2 weiter.',
		varianten: ['Eigene Felder malen: Schnecke, Rakete oder Jungschar-Logo.']
	},
	{
		id: 'gummitwist',
		titel: 'Gummitwist',
		kurz: 'Springfolgen über ein gespanntes Gummiband',
		alterVon: 6,
		alterBis: 12,
		ort: 'beides',
		dauer: 20,
		gruppe: '3–6 Kinder je Band',
		material: ['Ein langes Gummiband (3–4 m), zusammengeknotet'],
		ablauf:
			'Zwei Kinder spannen das Band um ihre Knöchel. Das dritte springt eine feste Folge: rein, raus, drauf, über Kreuz. Klappt die Folge, wandert das Band höher, zu den Knien und dann zu den Hüften. Bei einem Fehler wird gewechselt.',
		varianten: ['Mit Sprechvers, damit man im Takt bleibt.']
	},
	{
		id: 'waescheklammer-jagd',
		titel: 'Wäscheklammer-Jagd',
		kurz: 'Klammern am Rücken der anderen sammeln',
		alterVon: 7,
		alterBis: 13,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: ['Drei Wäscheklammern pro Kind'],
		ablauf:
			'Alle stecken sich drei Wäscheklammern hinten an die Kleidung. Auf Los versuchen alle, anderen Klammern abzunehmen und sie sich selbst anzustecken. Festhalten ist nicht erlaubt. Nach drei Minuten wird gezählt.',
		varianten: [
			'In Teams mit zwei Farben.',
			'Gefangene Klammern sofort am eigenen Ärmel anstecken.'
		]
	},
	{
		id: 'zombieball',
		achtung: ['Nur weiche Bälle, nur unter die Hüfte werfen.'],
		titel: 'Zombieball',
		kurz: 'Abgeworfene kommen zurück, wenn der Werfer fällt',
		alterVon: 9,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '10–30 Kinder',
		material: ['Zwei bis vier weiche Bälle'],
		ablauf:
			'Alle spielen gegen alle. Wer einen Ball hat, darf nicht laufen und wirft auf die anderen, nur unter die Hüfte. Wer getroffen wird, setzt sich hin und merkt sich, wer geworfen hat. Wird diese Person getroffen, stehen alle wieder auf, die sie abgeworfen hat.',
		varianten: ['Sitzende dürfen Bälle in Reichweite aufheben und weitergeben.'],
		motiv: 'ball'
	},

	// Miteinander und Kooperation
	{
		id: 'becherturm-mit-schnueren',
		titel: 'Becherturm mit Schnüren',
		kurz: 'Becher stapeln, ohne sie zu berühren',
		alterVon: 8,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '4–8 Kinder je Turm',
		material: [
			'Ein Gummiring mit vier bis acht Schnüren je Gruppe',
			'Sechs bis zehn Plastikbecher je Gruppe'
		],
		ablauf:
			'Jede Person hält das Ende einer Schnur. Gemeinsam ziehen alle den Gummiring auseinander, stülpen ihn über einen Becher und lassen locker. So wird Becher für Becher zu einem Turm gestapelt. Mit den Händen darf niemand die Becher berühren.',
		varianten: ['Ohne zu reden.', 'Ein Kind sieht nichts und wird von den anderen angeleitet.']
	},
	{
		id: 'gemeinsam-aufstehen',
		titel: 'Gemeinsam aufstehen',
		kurz: 'Rücken an Rücken vom Boden hoch',
		alterVon: 8,
		alterBis: 16,
		ort: 'beides',
		dauer: 10,
		gruppe: 'Paare, dann größere Gruppen',
		material: [],
		ablauf:
			'Zwei Kinder setzen sich Rücken an Rücken auf den Boden und haken die Arme ein. Gemeinsam versuchen sie aufzustehen, ohne die Hände aufzustützen. Klappt es, kommt ein drittes Kind dazu, dann ein viertes.',
		varianten: ['Im Kreis an den Händen gefasst, alle stehen gleichzeitig auf.']
	},
	{
		id: 'eierfall',
		achtung: [
			'Bei Ei-Allergien hartgekochte Eier oder Wasserballons nehmen.',
			'Die Abwurfstelle sichert die Leitung, Kinder steigen nicht auf Leitern.'
		],
		titel: 'Eierfall',
		kurz: 'Eine Hülle bauen, die ein Ei beim Sturz schützt',
		alterVon: 9,
		alterBis: 16,
		ort: 'beides',
		dauer: 45,
		gruppe: 'Teams zu 3–5',
		material: [
			'Ein rohes Ei je Team',
			'Strohhalme, Klebeband, Zeitungen, Luftballons, Schnur',
			'Eine erhöhte Stelle zum Fallenlassen'
		],
		ablauf:
			'Jedes Team bekommt das gleiche Material und 25 Minuten Zeit. Es baut eine Hülle oder einen Fallschirm für sein Ei. Dann wird jedes Ei aus gleicher Höhe fallen gelassen. Alle Teams, deren Ei heil bleibt, bekommen einen Applaus.',
		varianten: [
			'Mit hartgekochten Eiern, wenn nichts schmieren soll.',
			'Mit Material-Einkauf: Jedes Teil kostet Punkte.'
		]
	},
	{
		id: 'kugelbahn-aus-rinnen',
		titel: 'Kugelbahn aus Rinnen',
		kurz: 'Eine Murmel gemeinsam ins Ziel bringen',
		alterVon: 8,
		alterBis: 15,
		ort: 'beides',
		dauer: 20,
		gruppe: '6–20 Kinder',
		material: [
			'Ein Stück Rinne pro Kind (halbierte Röhren oder gefaltete Karton-Streifen)',
			'Murmeln',
			'Ein Becher als Ziel'
		],
		ablauf:
			'Jedes Kind hat ein kurzes Stück Rinne. Die Murmel muss vom Start bis zum Becher rollen. Wer die Murmel in der Rinne hat, darf nicht gehen. Die anderen legen ihre Rinne vorne an und laufen danach wieder ans Ende.',
		varianten: [
			'Mit Hindernissen: unter einem Tisch durch, um eine Ecke.',
			'Mit Wasser statt Murmel, draußen im Sommer.'
		]
	},
	{
		id: 'reifen-weitergeben',
		titel: 'Reifen weitergeben',
		kurz: 'Ein Reifen wandert durch die Menschenkette',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: ['Ein bis zwei Gymnastikreifen'],
		ablauf:
			'Alle fassen sich im Kreis an den Händen, zwischen zwei Kindern hängt ein Reifen. Er soll einmal ganz herum wandern, ohne dass jemand loslässt. Alle müssen sich durch den Reifen schlängeln. Die Gruppe kann die Zeit stoppen und es noch einmal versuchen.',
		varianten: ['Zwei Reifen in entgegengesetzte Richtungen.']
	},
	{
		id: 'ballon-zu-zweit',
		titel: 'Ballon zu zweit',
		kurz: 'Paare tragen einen Ballon ohne Hände',
		alterVon: 6,
		alterBis: 13,
		ort: 'drinnen',
		dauer: 10,
		gruppe: 'Paare',
		material: ['Ein Luftballon je Paar', 'Eine Strecke mit Wendepunkt'],
		ablauf:
			'Zwei Kinder klemmen einen Ballon zwischen Stirn, Rücken oder Bauch. Ohne Hände gehen sie eine Strecke und zurück. Fällt der Ballon, starten sie dort neu, wo er gefallen ist.',
		varianten: ['Die Leitung ruft vor dem Start, wo der Ballon klemmt.']
	},
	{
		id: 'schatztruhe-knacken',
		titel: 'Schatztruhe knacken',
		kurz: 'Rätsel lösen, um das Zahlenschloss zu öffnen',
		alterVon: 9,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 40,
		gruppe: '4–15 Kinder',
		material: [
			'Eine Kiste mit Zahlenschloss',
			'Drei bis fünf Rätsel, jedes ergibt eine Ziffer',
			'Eine kleine Belohnung in der Kiste'
		],
		ablauf:
			'Im Raum sind Rätsel versteckt, jedes Rätsel ergibt eine Ziffer. Die Gruppe sucht sie, löst sie gemeinsam und findet heraus, in welcher Reihenfolge die Ziffern zum Schloss gehören. Die Leitung hat Tipps bereit, wenn es hängt.',
		varianten: [
			'Als Krimi: Wer hat die Kekse aus dem Pfarrheim gestohlen?',
			'Für Jüngere: Bilderrätsel statt Worträtsel.'
		]
	},

	// Ruhige Spiele, Raten und Denken
	{
		id: 'stadt-land-fluss',
		titel: 'Stadt, Land, Fluss',
		kurz: 'Zu einem Buchstaben schnell Wörter finden',
		alterVon: 9,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '3–20 Kinder',
		material: ['Zettel mit Spalten', 'Stifte'],
		ablauf:
			'Alle zeichnen Spalten, z. B. Stadt, Land, Fluss, Tier, Name. Eine Person sagt leise das Alphabet auf, eine andere ruft „Stopp“. Zum Buchstaben füllen alle die Spalten aus. Wer fertig ist, ruft „Stopp“, dann wird verglichen: eigene Antwort 10 Punkte, doppelte 5.',
		varianten: [
			'Jungschar-Spalten: Spiel, Bibelname, etwas aus der Kirche.',
			'Für Jüngere ohne Punkte, nur gemeinsam sammeln.'
		],
		motiv: 'zeichnen'
	},
	{
		id: 'stirnzettel',
		titel: 'Stirnzettel',
		kurz: 'Mit Ja-Nein-Fragen herausfinden, wer man ist',
		alterVon: 9,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '4–15 Kinder',
		material: ['Klebezettel', 'Stifte'],
		ablauf:
			'Jede Person schreibt eine bekannte Figur auf einen Zettel und klebt ihn der Nachbarin auf die Stirn, ohne dass sie ihn sieht. Reihum stellt jede Person eine Frage, die man mit Ja oder Nein beantwortet. Bei Ja darf sie weiterfragen. Wer sich erraten hat, darf den Zettel abnehmen.',
		varianten: ['Nur Märchenfiguren, Tiere oder Figuren aus der Bibel.'],
		motiv: 'karten'
	},
	{
		id: 'ja-nein-raetsel',
		titel: 'Ja-Nein-Rätsel',
		kurz: 'Eine seltsame Geschichte durch Fragen aufklären',
		alterVon: 10,
		alterBis: 16,
		ort: 'beides',
		dauer: 15,
		gruppe: '3–20 Kinder',
		material: ['Ein paar kurze Rätselgeschichten (selbst ausgedacht)'],
		ablauf:
			'Die Leitung erzählt den Schluss einer kurzen, rätselhaften Geschichte, z. B. „Ein Mann bedankt sich bei einem Fremden für ein Glas Wasser und geht wieder.“ Die Gruppe fragt so lange mit Ja-Nein-Fragen, bis sie weiß, was passiert ist. In diesem Fall hatte der Mann Schluckauf.',
		varianten: [
			'Die Kinder denken sich selbst Rätsel aus.',
			'Am Lagerfeuer mit einer Lampe als Erzählstab.'
		]
	},
	{
		id: 'fingerhut-verstecken',
		titel: 'Fingerhut verstecken',
		kurz: 'Etwas Kleines liegt offen im Raum, wer sieht es?',
		alterVon: 5,
		alterBis: 10,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '4–20 Kinder',
		material: ['Ein kleiner Gegenstand (Fingerhut, Radiergummi)'],
		ablauf:
			'Alle gehen vor die Tür, eine Person legt den Gegenstand so in den Raum, dass er sichtbar ist, aber nicht auffällt. Alle kommen wieder herein und suchen, ohne etwas anzufassen. Wer ihn sieht, setzt sich leise hin, ohne hinzuschauen. Wenn alle sitzen, darf das erste Kind ihn als Nächstes verstecken.',
		varianten: ['Mit „heiß und kalt“-Hilfe für Jüngere.']
	},
	{
		id: 'schluesseldieb',
		titel: 'Schlüsseldieb',
		kurz: 'Leise anschleichen und den Schlüssel stibitzen',
		alterVon: 6,
		alterBis: 13,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '8–25 Kinder',
		material: ['Ein Schlüsselbund', 'Eine Augenbinde', 'Ein Sessel'],
		ablauf:
			'Ein Kind sitzt mit verbundenen Augen in der Mitte, der Schlüsselbund liegt unter dem Sessel. Die Leitung zeigt still auf ein anderes Kind, das sich anschleicht. Hört die Wache etwas, zeigt sie in die Richtung. Trifft sie, muss der Dieb zurück. Wer den Schlüssel schafft, wird die neue Wache.',
		varianten: ['Zwei Diebe gleichzeitig.', 'Draußen mit Zapfen statt Schlüssel.'],
		motiv: 'sessel'
	},
	{
		id: 'schmeck-kim',
		achtung: [
			'Allergien und Unverträglichkeiten vorher bei den Eltern erfragen.',
			'Niemand muss kosten; jedes Kind bekommt einen eigenen Löffel.'
		],
		titel: 'Schmeck-Kim',
		kurz: 'Mit geschlossenen Augen Geschmäcker erraten',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '4–15 Kinder',
		material: [
			'Kleine Kostproben (Apfel, Gurke, Zitrone, Schokolade, Brot)',
			'Löffel',
			'Augenbinden'
		],
		ablauf:
			'Die Kinder schließen die Augen oder tragen eine Augenbinde. Sie bekommen nacheinander kleine Kostproben auf einem Löffel und raten, was es ist. Alle schreiben ihre Tipps auf, am Ende wird aufgelöst.',
		varianten: ['Riech-Kim mit Gewürzen in Filmdosen.', 'Hör-Kim mit Geräuschen vom Handy.']
	},
	{
		id: 'tast-memory',
		titel: 'Tast-Memory',
		kurz: 'Paare in Säckchen nur durch Fühlen finden',
		alterVon: 5,
		alterBis: 10,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '3–12 Kinder',
		material: [
			'Zehn bis zwanzig Stoffsäckchen',
			'Je zwei gleiche Sachen (Korken, Murmel, Watte, Nuss)'
		],
		ablauf:
			'In den Säckchen steckt jeweils eine Sache, jede gibt es zweimal. Reihum betastet ein Kind zwei Säckchen von außen. Fühlen sie sich gleich an, darf es nachschauen. Stimmt es, behält es das Paar.',
		varianten: ['Ohne Säckchen: Gegenstände unter einem Tuch.']
	},
	{
		id: 'bild-aufdecken',
		titel: 'Bild aufdecken',
		kurz: 'Ein Bild wird Stück für Stück sichtbar',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '4–30 Kinder',
		material: ['Bilder', 'Ein Blatt mit ausgeschnittenen Klappen oder Klebezettel zum Abdecken'],
		ablauf:
			'Ein Bild ist mit vielen Zetteln abgedeckt. Die Leitung nimmt einen Zettel nach dem anderen weg. Wer glaubt zu wissen, was es zeigt, hebt die Hand und rät. Je früher jemand richtig liegt, desto mehr Punkte gibt es für das Team.',
		varianten: ['Mit Fotos aus der eigenen Pfarre oder vom letzten Lager.']
	},
	{
		id: 'schiffe-versenken',
		titel: 'Schiffe versenken',
		kurz: 'Zu zweit verborgene Schiffe im Raster finden',
		alterVon: 8,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 25,
		gruppe: 'Paare',
		material: ['Kariertes Papier', 'Stifte'],
		ablauf:
			'Beide zeichnen zwei Felder mit 10 mal 10 Kästchen, Buchstaben oben und Zahlen links. Im eigenen Feld werden Schiffe eingezeichnet, ohne dass das Gegenüber sie sieht. Abwechselnd nennt man ein Feld, z. B. „B4“. Die andere Person sagt „Wasser“, „Treffer“ oder „versenkt“.',
		varianten: ['Als Teamspiel an zwei Flipcharts.'],
		motiv: 'zeichnen'
	},
	{
		id: 'kettenreim',
		titel: 'Kettenreim',
		kurz: 'Jede Zeile muss sich auf die vorige reimen',
		alterVon: 8,
		alterBis: 16,
		ort: 'beides',
		dauer: 10,
		gruppe: '4–20 Kinder',
		material: [],
		ablauf:
			'Eine Person sagt einen Satz, z. B. „Am Montag kam ein Hund herein.“ Die nächste muss einen Satz dazusagen, der sich darauf reimt. Dann beginnt sie einen neuen Reim. So entsteht ein langes, lustiges Gedicht.',
		varianten: ['Mit Klatschrhythmus, damit niemand zu lange nachdenkt.']
	},
	{
		id: 'flaschendrehen-mit-fragen',
		titel: 'Flaschendrehen mit Fragen',
		kurz: 'Die Flasche wählt, wer eine Frage beantwortet',
		alterVon: 9,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '5–15 Kinder',
		material: ['Eine leere Flasche', 'Fragenkärtchen'],
		ablauf:
			'Alle sitzen im Kreis, in der Mitte liegt die Flasche. Wer dreht, zieht eine Fragekarte. Die Person, auf die die Flasche zeigt, beantwortet sie. Jede Person darf eine Frage auslassen.',
		varianten: [
			'Mit Aufgaben statt Fragen (singen, Tier vormachen).',
			'Zum Abschluss mit Rückblick-Fragen zum Lager.'
		]
	},

	// Draußen, Gelände und Natur
	{
		id: 'fahnenraub',
		achtung: [
			'Gelände abgrenzen und ein Signal zum Sammeln ausmachen.',
			'Festhalten und Reißen an der Kleidung sind nicht erlaubt.'
		],
		titel: 'Fahnenraub',
		kurz: 'Die Fahne der anderen holen, die eigene schützen',
		alterVon: 9,
		alterBis: 16,
		ort: 'draussen',
		dauer: 45,
		gruppe: '14–40 Kinder',
		material: [
			'Zwei Fahnen oder Tücher',
			'Bänder in zwei Farben',
			'Ein großes, übersichtliches Gelände'
		],
		ablauf:
			'Zwei Teams haben je eine Hälfte des Geländes und verstecken dort ihre Fahne gut sichtbar. Wer in der fremden Hälfte abgeschlagen wird, muss ins Gefängnis des anderen Teams. Mitspielende befreien Gefangene durch Abschlagen. Gewonnen hat das Team, das die fremde Fahne in die eigene Hälfte bringt.',
		varianten: [
			'Mit Bändern statt Abschlagen: Wer sein Band verliert, ist gefangen.',
			'Bei Dämmerung mit Leuchtstäben an der Fahne.'
		]
	},
	{
		id: 'anschleichen',
		achtung: ['Kein Gelände mit Steilhängen oder Wasser.'],
		titel: 'Anschleichen',
		kurz: 'Ungesehen bis zur Wache im Wald kommen',
		alterVon: 8,
		alterBis: 15,
		ort: 'draussen',
		dauer: 25,
		gruppe: '8–30 Kinder',
		material: [
			'Ein Gegenstand zum Berühren (Glocke, Baum mit Band)',
			'Wald oder Wiese mit Deckung'
		],
		ablauf:
			'Die Wache steht in der Mitte bei der Glocke und darf sich nur drehen, nicht gehen. Alle anderen starten in 30 Meter Abstand und schleichen sich an. Sieht die Wache jemanden und ruft die Person mit Namen oder Kleidung, muss diese zurück zum Start. Wer die Glocke läutet, gewinnt.',
		varianten: ['Abends mit Taschenlampe als Wache.']
	},
	{
		id: 'natur-bingo',
		titel: 'Natur-Bingo',
		kurz: 'Dinge aus der Natur finden und abhaken',
		alterVon: 5,
		alterBis: 12,
		ort: 'draussen',
		dauer: 30,
		gruppe: 'Kleingruppen zu 2–4',
		material: ['Bingokarten mit Bildern (Feder, Zapfen, rundes Blatt, etwas Rotes)', 'Stifte'],
		ablauf:
			'Jede Kleingruppe bekommt eine Karte mit 16 Feldern. Sie sucht in der Umgebung, was abgebildet ist, und hakt es ab. Gepflückt wird nichts, was wächst. Wer eine Reihe voll hat, ruft „Bingo“, gespielt wird aber weiter, bis alle zurück sind.',
		varianten: [
			'Im Herbst: Farben-Bingo mit Blättern.',
			'Mit Fotos vom Handy der Leitung als Beweis.'
		]
	},
	{
		id: 'kastanien-zielwurf',
		titel: 'Kastanien-Zielwurf',
		kurz: 'Kastanien in Becher und Reifen werfen',
		alterVon: 5,
		alterBis: 12,
		ort: 'beides',
		dauer: 15,
		gruppe: '4–20 Kinder',
		material: ['Kastanien', 'Becher, Reifen und Kübel mit Punktzahlen'],
		ablauf:
			'In verschiedenen Abständen stehen Ziele mit Punktzahlen, weiter weg gibt es mehr Punkte. Jedes Kind hat fünf Kastanien und wirft von einer Linie aus. Die Punkte werden fürs Team zusammengezählt.',
		varianten: ['Im Winter mit Schneebällen, im Sommer mit nassen Schwämmen.']
	},
	{
		id: 'boccia-mit-steinen',
		titel: 'Boccia mit Steinen',
		kurz: 'Steine möglichst nah an den Zielstein werfen',
		alterVon: 7,
		alterBis: 16,
		ort: 'draussen',
		dauer: 20,
		gruppe: '2–8 Kinder je Spiel',
		material: ['Ein kleiner Zielstein', 'Drei Steine je Kind, markiert mit Kreide'],
		ablauf:
			'Ein Kind wirft den Zielstein. Dann werfen alle reihum ihre Steine und versuchen, so nah wie möglich daran zu landen. Andere Steine darf man wegschießen. Wer am Ende am nächsten liegt, bekommt einen Punkt und wirft den Zielstein neu.',
		varianten: ['Im Pfarrgarten mit Tannenzapfen.']
	},
	{
		id: 'foto-rallye',
		titel: 'Foto-Rallye',
		kurz: 'Orte von Fotos im Ort oder Gelände finden',
		alterVon: 9,
		alterBis: 16,
		ort: 'draussen',
		dauer: 60,
		gruppe: 'Kleingruppen zu 3–5 mit je einer Leitung',
		material: ['Ausgedruckte Detailfotos aus der Umgebung', 'Antwortbogen', 'Stifte'],
		ablauf:
			'Die Leitung fotografiert vorher kleine Ausschnitte im Ort: ein Türgriff, eine Hausnummer, ein Brunnen. Jede Gruppe bekommt die Fotos und muss herausfinden, wo sie gemacht wurden. Am Ort beantwortet sie eine kleine Frage, z. B. welche Farbe die Tür hat.',
		varianten: ['Rund um die Kirche: Fenster, Figuren, Glocken.', 'Mit Rätselfragen statt Fotos.']
	},
	{
		id: 'orientierungslauf',
		titel: 'Orientierungslauf',
		kurz: 'Mit einer einfachen Karte Posten finden',
		alterVon: 10,
		alterBis: 16,
		ort: 'draussen',
		dauer: 60,
		gruppe: 'Kleingruppen zu 3–4',
		material: [
			'Selbst gezeichnete Karte vom Gelände',
			'Posten mit Buchstaben oder Stempeln',
			'Laufzettel'
		],
		ablauf:
			'Die Leitung zeichnet eine einfache Karte und versteckt im Gelände Posten. Jede Gruppe sucht die Posten in beliebiger Reihenfolge und notiert den Buchstaben. Die Buchstaben ergeben zum Schluss ein Lösungswort.',
		varianten: ['Mit Kompass und Himmelsrichtungen für Ältere.']
	},
	{
		id: 'wasserstaffel-schwamm',
		achtung: ['Rutschfeste Schuhe oder barfuß auf Wiese, nicht auf Fliesen.'],
		titel: 'Wasserstaffel mit Schwamm',
		kurz: 'Wasser im Schwamm von Kübel zu Kübel tragen',
		alterVon: 6,
		alterBis: 14,
		ort: 'draussen',
		dauer: 15,
		gruppe: 'Zwei oder mehr Teams',
		material: ['Je Team zwei Kübel und ein großer Schwamm', 'Warmes Wetter'],
		ablauf:
			'Jedes Team hat einen vollen und einen leeren Kübel in 15 Meter Abstand. Nacheinander saugen die Kinder den Schwamm voll, laufen zum leeren Kübel und drücken ihn aus. Nach fünf Minuten wird verglichen, wer mehr Wasser hinübergebracht hat.',
		varianten: ['Den Schwamm über dem Kopf weitergeben statt laufen.']
	},
	{
		id: 'riesen-seifenblasen',
		achtung: ['Lauge nicht in die Augen bringen; der Boden um die Wanne wird rutschig.'],
		titel: 'Riesen-Seifenblasen',
		kurz: 'Mit Schnüren und Stäben große Blasen machen',
		alterVon: 4,
		alterBis: 12,
		ort: 'draussen',
		dauer: 30,
		gruppe: '4–20 Kinder',
		material: [
			'Zwei Stäbe mit Schnurschlaufe',
			'Seifenlauge (Wasser, Spülmittel, etwas Zucker)',
			'Eine flache Wanne'
		],
		ablauf:
			'Die Lauge wird am Vortag angerührt. Die Kinder tauchen die Schnur in die Wanne, heben sie heraus und ziehen die Stäbe langsam auseinander. Mit etwas Wind entstehen riesige Blasen. Wer schafft die längste Blase?',
		varianten: ['Ein Kind steht in einem Reifen in der Wanne und wird von einer Blase umhüllt.']
	},

	// Theater, Kreativität und Ausdruck
	{
		id: 'standbild',
		titel: 'Standbild',
		kurz: 'Eine Szene ohne Bewegung darstellen',
		alterVon: 8,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: 'Kleingruppen zu 3–6',
		material: ['Zettel mit Begriffen oder Szenen'],
		ablauf:
			'Jede Kleingruppe zieht einen Begriff, z. B. „Familienfoto“ oder „Streit auf dem Spielplatz“. In zwei Minuten baut sie daraus ein Standbild. Die anderen raten. Danach darf die Leitung eine Figur antippen, die dann einen Satz sagt.',
		varianten: ['Mit Bibelgeschichten.', 'Ein Bild wird zum Film: drei Standbilder hintereinander.']
	},
	{
		id: 'zeitlupen-rennen',
		titel: 'Zeitlupen-Rennen',
		kurz: 'Wer als Letztes ankommt, gewinnt',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: '4–30 Kinder',
		material: ['Start- und Ziellinie'],
		ablauf:
			'Alle starten gleichzeitig, müssen sich aber ununterbrochen bewegen. Stehenbleiben ist nicht erlaubt. Wer zuletzt über die Ziellinie kommt, gewinnt. Die Leitung beobachtet, ob sich alle wirklich die ganze Zeit bewegen.',
		varianten: ['Mit Kommentar wie bei einem Sportreporter.']
	},
	{
		id: 'ja-und',
		titel: 'Ja, und …',
		kurz: 'Gemeinsam einen Plan schmieden, der wächst',
		alterVon: 9,
		alterBis: 16,
		ort: 'beides',
		dauer: 10,
		gruppe: 'Paare oder Kreis',
		material: [],
		ablauf:
			'Die erste Person macht einen Vorschlag, z. B. „Wir planen einen Ausflug auf den Mond.“ Die nächste antwortet mit „Ja, und …“ und baut den Plan weiter. Niemand darf Nein sagen oder etwas abändern. Zum Schluss ist der Plan meist herrlich verrückt.',
		varianten: ['Zum Vergleich zuerst eine Runde „Ja, aber …“ spielen und darüber reden.']
	},
	{
		id: 'experten-interview',
		titel: 'Experten-Interview',
		kurz: 'Jemand ist Fachperson für ein erfundenes Thema',
		alterVon: 10,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: ['Zettel mit verrückten Fachgebieten'],
		ablauf:
			'Ein Kind zieht ein Fachgebiet, z. B. „Erforschung von Socken, die verschwinden“. Eine zweite Person spielt die Reporterin und stellt Fragen. Das Kind antwortet ernsthaft und erfindet alles. Das Publikum darf danach auch fragen.',
		varianten: ['Zu zweit als Expertenteam, das abwechselnd Wörter sagt.']
	},
	{
		id: 'maerchen-verdreht',
		titel: 'Märchen verdreht',
		kurz: 'Ein bekanntes Märchen mit neuer Wendung spielen',
		alterVon: 8,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 30,
		gruppe: 'Kleingruppen zu 4–6',
		material: [
			'Kärtchen mit Märchen',
			'Kärtchen mit Wendungen (spielt im Weltall, alle sind Tiere)',
			'Verkleidungskiste'
		],
		ablauf:
			'Jede Gruppe zieht ein Märchen und eine Wendung. Sie hat 15 Minuten, um eine kurze Szene vorzubereiten. Danach spielen alle Gruppen vor, und das Publikum rät, welche Wendung gezogen wurde.',
		varianten: ['Mit Bibelgeschichten in heutiger Zeit.']
	},
	{
		id: 'schattentheater',
		titel: 'Schattentheater',
		kurz: 'Hinter einem Leintuch Figuren spielen',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 45,
		gruppe: '6–20 Kinder',
		material: ['Ein weißes Leintuch', 'Eine starke Lampe', 'Karton, Scheren, Stäbe'],
		ablauf:
			'Das Leintuch wird gespannt, die Lampe steht dahinter, der Raum ist dunkel. Die Kinder schneiden Figuren aus Karton und kleben sie an Stäbe oder spielen mit dem eigenen Körper. In Gruppen denken sie sich eine kurze Geschichte aus und spielen sie den anderen vor.',
		varianten: [
			'Nur mit Händen: Tiere als Handschatten.',
			'Als Teil einer Spielgeschichte am Abend.'
		]
	},
	{
		id: 'geraeuschgeschichte',
		titel: 'Geräuschgeschichte',
		kurz: 'Alle machen die Geräusche zur erzählten Geschichte',
		alterVon: 5,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–30 Kinder',
		material: ['Eine kurze Geschichte mit vielen Geräuschen', 'Gegenstände zum Krachmachen'],
		ablauf:
			'Vorher bekommt jede Kleingruppe ein Wort und ein Geräusch dazu, z. B. Wind, Pferd oder Tür. Die Leitung erzählt langsam eine Geschichte. Immer wenn ihr Wort vorkommt, macht die Gruppe ihr Geräusch.',
		varianten: [
			'Die Kinder schreiben die Geschichte selbst.',
			'Mit dem Handy aufnehmen und anhören.'
		]
	},

	// Abends und im Lager
	{
		id: 'taschenlampen-morsen',
		achtung: ['Zwei Leitungen, eine bei jeder Gruppe; nicht in die Augen leuchten.'],
		titel: 'Taschenlampen-Morsen',
		kurz: 'Botschaften im Dunkeln mit Lichtzeichen schicken',
		alterVon: 9,
		alterBis: 16,
		ort: 'draussen',
		dauer: 30,
		gruppe: 'Zwei Gruppen',
		material: ['Taschenlampen', 'Morsetabellen'],
		ablauf:
			'Zwei Gruppen stehen weit auseinander, z. B. auf zwei Seiten einer Wiese. Jede Gruppe überlegt sich ein kurzes Wort und schickt es mit kurzen und langen Lichtzeichen. Die andere Gruppe schreibt mit und entschlüsselt es mit der Tabelle.',
		varianten: ['Mit eigenen Geheimzeichen statt Morsealphabet.'],
		abends: true
	},
	{
		id: 'leuchtstab-suche',
		achtung: ['Leuchtstäbe nicht aufbeißen; danach alle wieder einsammeln.'],
		titel: 'Leuchtstab-Suche',
		kurz: 'Im dunklen Gelände leuchtende Stäbe finden',
		alterVon: 6,
		alterBis: 13,
		ort: 'draussen',
		dauer: 20,
		gruppe: '6–30 Kinder',
		material: ['Leuchtstäbe in mehreren Farben', 'Ein abgegrenztes, sicheres Gelände'],
		ablauf:
			'Die Leitung versteckt bei Dämmerung Leuchtstäbe im Gelände. Jedes Team sucht nur seine Farbe. Wer einen fremden Stab findet, lässt ihn liegen. Gewonnen hat das Team, das zuerst alle seine Stäbe gefunden hat.',
		varianten: ['Mit Buchstaben an den Stäben, die ein Lösungswort ergeben.'],
		abends: true
	},
	{
		id: 'sternbilder-raten',
		achtung: ['Warme Kleidung und Decken, auf trockener Wiese liegen.'],
		titel: 'Sternbilder raten',
		kurz: 'Liegend in den Himmel schauen und Bilder finden',
		alterVon: 8,
		alterBis: 16,
		ort: 'draussen',
		dauer: 30,
		gruppe: '4–25 Kinder',
		material: ['Decken', 'Eine Sternkarte oder App der Leitung', 'Eine klare Nacht'],
		ablauf:
			'Alle liegen auf Decken und schauen in den Himmel. Die Leitung zeigt zuerst ein bekanntes Sternbild, z. B. den Großen Wagen. Dann erfinden die Kinder eigene Sternbilder und erklären den anderen, wo sie liegen. Zum Schluss erzählt die Leitung eine kurze Geschichte zu einem echten Sternbild.',
		varianten: ['Mit Taschenlampe mit Rotlicht, damit die Augen dunkel bleiben.'],
		abends: true
	},
	{
		id: 'lagerfeuer-geschichte',
		achtung: ['Abstand zum Feuer, Löschwasser bereitstellen.'],
		titel: 'Lagerfeuer-Geschichte',
		kurz: 'Reihum erzählen, ein Gegenstand gibt das Wort',
		alterVon: 7,
		alterBis: 16,
		ort: 'draussen',
		dauer: 20,
		gruppe: '5–25 Kinder',
		material: ['Ein Erzählstab oder Stein', 'Lagerfeuer oder Laterne'],
		ablauf:
			'Die Leitung beginnt eine Geschichte und gibt den Erzählstab weiter. Wer ihn hält, erzählt zwei oder drei Sätze und reicht ihn weiter. Niemand muss erzählen, ein Weitergeben mit „weiter“ ist erlaubt. Die Leitung bringt die Geschichte zu einem guten Schluss.',
		varianten: ['Mit drei Gegenständen aus einem Beutel, die vorkommen müssen.'],
		abends: true
	},
	{
		id: 'nachtwanderung-sinne',
		achtung: [
			'Weg bei Tag ablaufen, Erste-Hilfe-Tasche und Handy mitnehmen.',
			'Kein Kind geht allein; am Ende wird gezählt.'
		],
		titel: 'Nachtwanderung mit allen Sinnen',
		kurz: 'Ein ruhiger Weg im Dunkeln mit kleinen Aufgaben',
		alterVon: 8,
		alterBis: 16,
		ort: 'draussen',
		dauer: 60,
		gruppe: 'Gruppen bis 15 Kinder mit zwei Leitungen',
		material: [
			'Taschenlampen für die Leitung',
			'Ein bekannter, sicherer Weg',
			'Ein Seil zum Festhalten'
		],
		ablauf:
			'Die Leitung geht den Weg vorher bei Tag ab. Unterwegs bleibt die Gruppe an Stellen stehen: eine Minute still lauschen, eine Baumrinde ertasten, einen Duft riechen. Ein Stück gehen alle am Seil ohne Licht. Am Ende gibt es eine Laterne und etwas Warmes zu trinken.',
		varianten: ['Mit einer kurzen Geschichte an jeder Station.'],
		abends: true
	},

	// Kirchenjahr, Bibel und Pfarre
	{
		id: 'arche-noah-paare',
		titel: 'Arche-Noah-Paare',
		kurz: 'Blind das passende Tier finden, nur am Geräusch',
		alterVon: 5,
		alterBis: 10,
		ort: 'beides',
		dauer: 15,
		gruppe: '10–30 Kinder, gerade Zahl',
		material: ['Kärtchen mit Tieren, jedes Tier zweimal', 'Augenbinden (freiwillig)'],
		ablauf:
			'Jedes Kind zieht ein Kärtchen und schaut es sich still an. Auf Los schließen alle die Augen und machen das Geräusch ihres Tieres. Wer sein Gegenstück gefunden hat, geht gemeinsam zur Arche, einer Decke in der Ecke. Zum Schluss erzählt die Leitung kurz, wie Noah die Tiere gerettet hat.',
		varianten: ['Ohne Geräusche, nur mit Bewegungen (Augen offen).']
	},
	{
		id: 'bibel-pantomime',
		titel: 'Bibel-Pantomime',
		kurz: 'Biblische Geschichten ohne Worte vorspielen',
		alterVon: 8,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: 'Zwei oder mehr Teams',
		material: [
			'Kärtchen mit bekannten Geschichten (Jona und der Fisch, David und Goliat, Sturm auf dem See)'
		],
		ablauf:
			'Ein Kind zieht ein Kärtchen und spielt die Geschichte ohne Worte vor. Das eigene Team rät, eine Minute lang. Danach erzählt das Team in zwei Sätzen, worum es in der Geschichte geht.',
		varianten: ['Zu zweit oder zu dritt vorspielen.', 'Mit Gleichnissen für Ältere.']
	},
	{
		id: 'kirchen-detektive',
		achtung: ['Vorher mit der Pfarre absprechen; in der Kirche leise sein und nichts verrücken.'],
		titel: 'Kirchen-Detektive',
		kurz: 'In der Kirche Dinge suchen und Fragen beantworten',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 30,
		gruppe: 'Kleingruppen zu 3–4',
		material: [
			'Suchbogen mit Fotos oder Fragen',
			'Stifte',
			'Absprache mit der Mesnerin oder dem Mesner'
		],
		ablauf:
			'Jede Gruppe bekommt einen Bogen: Wie viele Kerzen stehen am Altar? Welches Tier ist auf einem Fenster? Wo steht das Taufbecken? Leise suchen alle die Antworten. Danach erklärt die Leitung zwei oder drei Dinge genauer.',
		varianten: ['Im Advent mit Fragen zur Krippe.', 'Mit dem Pfarrer als Rätselgast.']
	},
	{
		id: 'adventkalender-raetsel',
		titel: 'Adventkalender-Rätsel',
		kurz: 'Jedes gelöste Rätsel öffnet ein Türchen',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 30,
		gruppe: '4–20 Kinder',
		material: [
			'Ein großer Kalender aus Kuverts oder Säckchen',
			'Kleine Rätsel und Aufgaben',
			'Eine Kleinigkeit pro Türchen'
		],
		ablauf:
			'In jedem Türchen steckt ein kurzes Rätsel oder eine Aufgabe, z. B. ein Adventlied summen oder ein Wort erraten. Wer es löst, öffnet das nächste Türchen. Hinter dem letzten wartet etwas für alle, z. B. Kekse oder eine Kerze für den Gruppenraum.',
		varianten: ['Über vier Gruppenstunden verteilt, je Woche eine Reihe.']
	},
	{
		id: 'nikolaus-sackerl',
		titel: 'Nikolaus-Sackerl',
		kurz: 'Fühlen, was im Sackerl des Nikolaus steckt',
		alterVon: 4,
		alterBis: 9,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '4–20 Kinder',
		material: ['Ein Jutesack', 'Nüsse, Mandarine, Apfel, Lebkuchen, Bischofsstab aus Pappe'],
		ablauf:
			'Die Kinder greifen der Reihe nach in den Sack, ohne hineinzuschauen. Sie beschreiben, was sie fühlen, und die anderen raten mit. Zu jedem Ding erzählt die Leitung kurz, was es mit dem heiligen Nikolaus zu tun hat.',
		varianten: ['Mit Geschichte: Der Nikolaus hilft den drei armen Mädchen.']
	},
	{
		id: 'krippenspiel-im-schnellgang',
		titel: 'Krippenspiel im Schnellgang',
		kurz: 'Die Weihnachtsgeschichte in fünf Minuten spielen',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 30,
		gruppe: '8–25 Kinder',
		material: ['Rollenkärtchen', 'Tücher und einfache Verkleidung'],
		ablauf:
			'Alle ziehen eine Rolle: Maria, Josef, Wirt, Hirten, Engel, Schafe, Esel und Ochs. Die Leitung erzählt die Geschichte, und alle spielen spontan mit. Danach wird sie ein zweites Mal gespielt, diesmal doppelt so schnell.',
		varianten: ['Als Hörspiel nur mit Geräuschen.', 'Aus der Sicht des Esels erzählt.']
	},
	{
		id: 'segensbaender',
		titel: 'Segensbänder',
		kurz: 'Gute Wünsche auf Bänder schreiben und verschenken',
		alterVon: 7,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '4–25 Kinder',
		material: [
			'Stoffbänder oder Papierstreifen',
			'Stifte',
			'Ein Ast oder eine Schnur zum Aufhängen'
		],
		ablauf:
			'Jedes Kind zieht den Namen eines anderen Kindes. Es schreibt einen guten Wunsch für diese Person auf ein Band. Alle Bänder werden an einen Ast gebunden. Zum Abschluss sucht sich jedes Kind sein Band und darf es mitnehmen.',
		varianten: ['Zum Schulschluss oder am Ende vom Lager.']
	},
	{
		id: 'osterspaziergang-staffel',
		titel: 'Osterspaziergang-Staffel',
		kurz: 'Staffel mit Stationen vom Palmsonntag bis Ostern',
		alterVon: 7,
		alterBis: 13,
		ort: 'draussen',
		dauer: 30,
		gruppe: 'Zwei bis vier Teams',
		material: ['Palmzweig, Brot, Kreuz aus Ästen, Tuch, bunte Eier für die Stationen'],
		ablauf:
			'Fünf Stationen stehen für die Tage der Karwoche. An jeder Station erzählt ein Kärtchen kurz, was an diesem Tag geschah, und das Team löst eine kleine Aufgabe. Wer alle Stationen geschafft hat, findet am Ziel ein Osterei für jede Person.',
		varianten: ['Ohne Wettlauf: Alle Teams gehen gemeinsam von Station zu Station.']
	},
	{
		id: 'pfingst-wind',
		titel: 'Pfingst-Wind',
		kurz: 'Federn nur mit Pusten ins Ziel bringen',
		alterVon: 5,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 15,
		gruppe: 'Teams zu 3–6',
		material: ['Federn oder Wattebäusche', 'Strohhalme', 'Ziellinie auf einem Tisch'],
		ablauf:
			'Jedes Team pustet seine Feder mit Strohhalmen über den Tisch ins Ziel. Mit den Händen darf niemand nachhelfen. Danach erzählt die Leitung, warum zu Pfingsten vom Heiligen Geist als Wind und Feuer gesprochen wird.',
		varianten: ['Am Boden um Hindernisse herum.']
	},
	{
		id: 'erntedank-marktstand',
		titel: 'Erntedank-Marktstand',
		kurz: 'Ein Marktspiel mit Obst und Gemüse aus Papier',
		alterVon: 5,
		alterBis: 10,
		ort: 'drinnen',
		dauer: 30,
		gruppe: '6–20 Kinder',
		material: [
			'Obst und Gemüse aus Papier oder echt',
			'Spielgeld aus Knöpfen',
			'Tische als Stände'
		],
		ablauf:
			'Ein paar Kinder betreiben Marktstände, die anderen kaufen ein. Jedes Kind hat einen Einkaufszettel. Nach einer Runde wird gewechselt. Zum Schluss legen alle gemeinsam die Ernte zu einem Erntedank-Bild in die Mitte und sagen, wofür sie dankbar sind.',
		varianten: ['Mit echtem Obst, das danach gemeinsam gegessen wird.']
	},
	{
		id: 'namenspatron-memory',
		titel: 'Namenspatron-Memory',
		kurz: 'Paare aus Heiligen und ihren Erkennungszeichen',
		alterVon: 7,
		alterBis: 13,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '2–8 Kinder',
		material: [
			'Selbstgemachte Karten: Heilige und ihre Zeichen (Martin und Mantel, Nikolaus und Stab, Franziskus und Tiere)'
		],
		ablauf:
			'Die Karten liegen verdeckt auf dem Tisch. Reihum deckt jedes Kind zwei auf. Passen Heiliger und Zeichen zusammen, darf es das Paar behalten und kurz sagen, was es über diese Person weiß.',
		varianten: ['Mit den Namenspatronen der Kinder in der Gruppe.']
	},
	{
		id: 'licht-im-kreis',
		achtung: ['Echte Kerzen nur auf feuerfester Unterlage, sonst LED-Kerze.'],
		titel: 'Licht im Kreis',
		kurz: 'Ein ruhiger Abschluss mit Kerze und einem Wort',
		alterVon: 6,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '4–25 Kinder',
		material: ['Eine Kerze (oder LED-Kerze)', 'Gedämpftes Licht'],
		ablauf:
			'Alle sitzen im Kreis, in der Mitte brennt eine Kerze. Wer möchte, sagt ein Wort zu der Gruppenstunde: was schön war, was schwer war oder wofür man danke sagt. Wer nichts sagen will, nickt einfach dem nächsten Kind zu. Zum Schluss sprechen alle einen kurzen Segen.',
		varianten: ['Mit einem Stein, den man in die Mitte legt, statt zu reden.']
	}
];
