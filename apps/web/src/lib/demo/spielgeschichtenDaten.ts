/*
 * Mitgelieferte Spielgeschichten und Geländespiele (Block B, 13.12.2026).
 * Eigene Texte; Quellen stehen im Feld `quelle`. Jede Verknüpfung besteht
 * `sgSpielePruefen`, jeder Aufbau `aufbauPruefen` (Datentest).
 */
import type { Spielgeschichte } from './spielgeschichten';
import { mehrSpielgeschichten } from './spielgeschichtenMehr';
import { neueSpielgeschichten } from './spielgeschichtenNeu';
import { vollbuntSpielgeschichten } from './spielgeschichtenVollbunt';

const ersteSpielgeschichten: Spielgeschichte[] = [
	{
		id: 'sg-zirkus',
		art: 'reise',
		titel: 'Zirkus Fantastico',
		kurz: 'Die Kinder werden Artistinnen und Artisten und proben für die große Vorstellung',
		anlass: 'fasching',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 10,
		dauer: 100,
		leitung: 3,
		kinderAb: 6,
		geschichte:
			'Der Zirkus Fantastico ist in der Stadt, aber die Artisten sind krank geworden. Heute Abend ist Vorstellung! Die Direktorin sucht neue Talente, und der Clown Pepe hilft beim Üben. Wer alle Proben schafft, bekommt den Stempel im Zirkuspass und tritt am Ende in der Manege auf.',
		rollen: [
			{
				name: 'Zirkusdirektorin',
				wer: 'leitung',
				aufgabe: 'Führt durch die Geschichte, eröffnet jede Probe und erklärt die Spiele.',
				verkleidung: 'Zylinder, rote Jacke, Stab'
			},
			{
				name: 'Clown Pepe',
				wer: 'leitung',
				aufgabe: 'Macht alles ein bisschen falsch und lässt sich von den Kindern helfen.',
				verkleidung: 'rote Nase, bunte Hose, große Schuhe'
			},
			{
				name: 'Kassier',
				wer: 'leitung',
				aufgabe: 'Gibt die Zirkuspässe aus, stempelt nach jeder Probe und spielt überall mit.',
				verkleidung: 'Weste, Kassenbuch'
			},
			{
				name: 'Artistinnen und Artisten',
				wer: 'kinder',
				aufgabe: 'Proben in jeder Station ein Kunststück für die große Vorstellung.'
			}
		],
		vorbereitung: [
			'Den Raum als Manege gestalten: Sesselkreis, Tücher, Lichterkette.',
			'Zirkuspässe drucken (einer je Kind).',
			'Trommel oder Topf mit Kochlöffel für den Trommelwirbel bereitlegen.'
		],
		material: ['Zirkuspässe', 'Stempel und Stempelkissen', 'Trommel oder Topf', 'Musikbox'],
		ritual:
			'Nach jeder Probe: Trommelwirbel, alle rufen „Manege frei!“, der Kassier stempelt den Zirkuspass.',
		einstieg: {
			titel: 'Willkommen im Zirkus',
			minuten: 10,
			text: 'Die Kinder holen sich beim Kassier ihren Zirkuspass. Die Direktorin erzählt, warum heute neue Artisten gebraucht werden.',
			ueberleitung: [
				{
					rolle: 'Zirkusdirektorin',
					stichworte: 'krank geworden, Vorstellung heute Abend, ihr seid unsere Rettung'
				},
				{
					rolle: 'Clown Pepe',
					stichworte: 'stolpert herein, hat seine Nase verloren, Kinder helfen suchen'
				}
			]
		},
		kapitel: [
			{
				titel: 'Im Tiergehege',
				minuten: 15,
				text: 'Die Zirkustiere müssen bewegt werden. Wie hüpft ein Känguru, wie kriecht eine Robbe?',
				spiele: ['tierstaffel'],
				ueberleitung: [{ rolle: 'Zirkusdirektorin', stichworte: 'Tiere unruhig, brauchen Auslauf' }]
			},
			{
				titel: 'Clownsschule',
				minuten: 15,
				text: 'Pepe zeigt Grimassen, die Kinder machen alles genau nach.',
				spiele: ['spiegel'],
				ueberleitung: [
					{ rolle: 'Clown Pepe', stichworte: 'wer kann mich nachmachen, ohne zu lachen?' }
				]
			},
			{
				titel: 'Akrobatik',
				minuten: 15,
				text: 'In Gruppen werden Figuren und Standbilder gebaut, so stabil wie eine Menschenpyramide.',
				spiele: ['statue-bauen'],
				ueberleitung: [
					{ rolle: 'Zirkusdirektorin', stichworte: 'Akrobaten halten zusammen, keiner fällt' }
				]
			},
			{
				titel: 'Zauberei',
				minuten: 15,
				text: 'Pepe zaubert ein Kind weg. Wer merkt, wer fehlt?',
				spiele: ['wer-fehlt'],
				ueberleitung: [{ rolle: 'Clown Pepe', stichworte: 'Zauberspruch, Augen zu, Simsalabim' }]
			},
			{
				titel: 'Generalprobe',
				minuten: 15,
				text: 'In Kleingruppen ein eigenes Kunststück einüben: Tierdressur, Clownsnummer, Zaubertrick oder Akrobatik.'
			}
		],
		abschluss: {
			titel: 'Die große Vorstellung',
			minuten: 15,
			text: 'Licht aus, Musik an: Jede Gruppe zeigt ihr Kunststück in der Manege, alle klatschen. Die Direktorin dankt den neuen Stars, der Zirkus ist gerettet.',
			ueberleitung: [{ rolle: 'Zirkusdirektorin', stichworte: 'Manege frei für die neuen Stars!' }]
		},
		pass: { titel: 'Zirkuspass', feld: 'Probe bestanden' },
		varianten: [
			'Eltern zur Vorstellung am Schluss einladen.',
			'Am Faschingsdienstag mit Verkleidung der Kinder.'
		],
		quelle:
			'Aufbau nach den Kriterien für Spielgeschichten der Jungschar-Grundschulung (Rahmengeschichte, Ritual, Stempelpass)'
	},
	{
		id: 'sg-unterschriften',
		art: 'posten',
		titel: 'Unterschriften für den Spielplatz',
		kurz: 'Nachtgeländespiel: Gruppen sammeln bei sieben Leuten aus der Stadt Unterschriften',
		anlass: 'lager',
		ort: 'draussen',
		abends: true,
		alterVon: 8,
		alterBis: 13,
		dauer: 90,
		leitung: 9,
		kinderAb: 10,
		geschichte:
			'Die Stadt soll einen neuen Spielplatz bekommen. Dafür braucht es einen Antrag mit den Unterschriften wichtiger Leute. Erst wenn alle unterschrieben haben, setzt der Bürgermeister seine Unterschrift darunter. Aber Achtung: Ein zerknitterter oder eingerissener Antrag wird nicht angenommen!',
		rollen: [
			{
				name: 'Spielleitung',
				wer: 'leitung',
				aufgabe:
					'Sitzt in der Zentrale, gibt Anträge, Stifte und Wasser aus und hat den Überblick.',
				verkleidung: 'Warnweste, Klemmbrett'
			},
			{
				name: 'Bürgermeister',
				wer: 'leitung',
				aufgabe:
					'Unterschreibt zuletzt, nur wenn alle sechs Unterschriften da sind und der Antrag heil ist.',
				verkleidung: 'Sakko, Amtskette, Stempel'
			},
			{
				name: 'Sportler',
				wer: 'leitung',
				aufgabe:
					'Ist Influencer und dreht ein Video; braucht dafür seinen Sportschuh und Leute, die mitturnen.',
				verkleidung: 'Trainingsanzug, Stirnband, Handy-Attrappe'
			},
			{
				name: 'Paparazzo',
				wer: 'leitung',
				aufgabe:
					'Sammelt Promi-Autogramme und gibt seine Unterschrift erst nach einem kniffligen Rätsel.',
				verkleidung: 'Sonnenbrille, Kamera'
			},
			{
				name: 'Veteran',
				wer: 'leitung',
				aufgabe:
					'Ist traurig, weil er an schwere Zeiten denkt; wird wieder fröhlich, wenn ihn jemand zum Lachen bringt.',
				verkleidung: 'alte Uniformjacke, Mütze'
			},
			{
				name: 'Architektin',
				wer: 'leitung',
				aufgabe: 'Plant den Spielplatz und muss vorher alles vermessen.',
				verkleidung: 'Helm, Maßband, Plan'
			},
			{
				name: 'Ökologin',
				wer: 'leitung',
				aufgabe:
					'Sorgt sich um das Wasser im Boden und sucht mit der Wünschelrute nach Wasseradern.',
				verkleidung: 'Gummistiefel, Lupe'
			},
			{
				name: 'Bauarbeiter',
				wer: 'leitung',
				aufgabe: 'Soll den Spielplatz bauen, hat aber zu wenig Material.',
				verkleidung: 'Helm, Warnweste'
			},
			{
				name: 'Bürgerinnen und Bürger',
				wer: 'kinder',
				aufgabe:
					'Gehen in Gruppen von Posten zu Posten und sammeln Unterschriften auf ihrem Antrag.'
			}
		],
		vorbereitung: [
			'Gelände bei Tageslicht abgehen und abgrenzen; Posten mit Lichtern markieren.',
			'Anträge drucken (einer je Gruppe, dazu Reserve).',
			'Sportschuhe und Bausteine im Gelände verstecken (je Gruppe einen).',
			'Rollen vorher kurz vorstellen, damit die Kinder wissen, wer ihnen begegnet.'
		],
		material: [
			'Anträge (je Gruppe einer, dazu Reserve)',
			'Taschenlampen (mindestens eine je Gruppe)',
			'Klemmbretter oder Kartonunterlagen für die Anträge',
			'LED-Lichter für Posten und Lichtstation'
		],
		gruppen: {
			groesse: '4–6 Kinder',
			wie: 'gemischt nach Alter, jede Gruppe mit einem älteren Kind'
		},
		spielzeit: 60,
		zentrale: {
			titel: 'Rathausplatz',
			aufgabe:
				'Gibt Anträge, Stifte und Wasserflaschen aus, tauscht eingerissene Anträge und ist die Lichtstation.',
			gibt: ['Antrag', 'Stifte', 'Wasserflasche']
		},
		versteckt: ['Sportschuh', 'Baustein'],
		einstieg: {
			titel: 'Versammlung am Rathausplatz',
			minuten: 15,
			text: 'Die Spielleitung erzählt vom Spielplatz, stellt alle Rollen vor, teilt die Gruppen ein und erklärt die Regeln: zusammenbleiben, Taschenlampe an, der Antrag bleibt heil.',
			ueberleitung: [
				{
					rolle: 'Spielleitung',
					stichworte: 'Spielplatz für alle, Antrag, sechs Unterschriften, dann Bürgermeister'
				}
			]
		},
		posten: [
			{
				id: 'sportler',
				titel: 'Fitnessstudio',
				rolle: 'Sportler',
				minuten: 8,
				bringen: { was: 'Sportschuh', von: 'gelaende' },
				aufgabe:
					'Für sein Video turnt die Gruppe zehn Hampelmänner, eine Kniebeugen-Welle und einen Jubelsprung.',
				belohnung: 'Unterschrift',
				gibt: ['Autogrammkarte'],
				saetze: [
					'Hey Leute, mein Schuh ist weg, ohne den dreh ich nix!',
					'Daumen hoch für die Kamera!'
				],
				hinweise: [
					'Ich hab ihn bei meiner Laufrunde verloren …',
					'Irgendwo zwischen den Bäumen hab ich zuletzt geschnauft.'
				],
				material: ['Handy-Attrappe oder Karton-Kamera', 'Autogrammkarten']
			},
			{
				id: 'paparazzo',
				titel: 'Fotostudio',
				rolle: 'Paparazzo',
				minuten: 10,
				bringen: { was: 'Autogrammkarte', von: 'sportler' },
				aufgabe: 'Die Gruppe löst gemeinsam einen Puzzlewürfel (Holzwürfel aus Einzelteilen).',
				belohnung: 'Unterschrift',
				saetze: [
					'Psst, habt ihr was vom Star dabei?',
					'Ohne Exklusiv-Material keine Unterschrift!'
				],
				hinweise: ['Der Sportler gibt gern Autogramme.', 'Fangt mit den großen Teilen an.'],
				material: ['Puzzlewürfel (2–3 Stück)']
			},
			{
				id: 'veteran',
				titel: 'Parkbank',
				rolle: 'Veteran',
				minuten: 6,
				aufgabe: 'Die Gruppe muntert ihn mit einem Witz auf, bis er lacht.',
				belohnung: 'Unterschrift',
				saetze: ['Ach, früher war alles so schwer …', 'Lachen? Das hab ich lang nicht mehr.'],
				hinweise: [
					'Mir hilft nur ein guter Witz.',
					'Mein Lieblingswitz geht so: Rollt eine Kugel um die Ecke und fällt um.'
				]
			},
			{
				id: 'architektin',
				titel: 'Baubüro',
				rolle: 'Architektin',
				minuten: 10,
				bringen: { was: 'Stifte', von: 'zentrale' },
				aufgabe:
					'Mit Maßband und Schritten den Platz für die Schaukel vermessen und die Zahlen in den Plan schreiben.',
				belohnung: 'Unterschrift',
				saetze: [
					'Meine Stifte sind alle leer!',
					'Wie breit ist das Feld? Ich brauche genaue Zahlen.'
				],
				material: ['Maßband', 'Plan auf Karton']
			},
			{
				id: 'oekologin',
				titel: 'Wasserwerk',
				rolle: 'Ökologin',
				minuten: 10,
				bringen: { was: 'Wasserflasche', von: 'zentrale' },
				aufgabe:
					'Gemeinsam einen Regentanz aufführen, dann mit der Wünschelrute (Astgabel) eine Wasserader suchen: ein blaues Licht im Gras.',
				belohnung: 'Unterschrift',
				saetze: ['Es ist viel zu trocken hier!', 'Spürt ihr, wie die Rute zuckt?'],
				hinweise: ['Wasser sucht man dort, wo es leuchtet wie ein Bach.'],
				material: ['Astgabeln als Wünschelruten', 'Blaue LED-Lichter als Wasseradern']
			},
			{
				id: 'bauarbeiter',
				titel: 'Baustelle',
				rolle: 'Bauarbeiter',
				minuten: 10,
				bringen: { was: 'Baustein', von: 'gelaende' },
				aufgabe: 'Aus den Bausteinen gemeinsam ein kleines Haus bauen, das stehen bleibt.',
				belohnung: 'Unterschrift',
				saetze: ['Ohne Material kein Bau!', 'Zu wenig Steine, zu viele Pläne.'],
				material: ['Bausteine (Holz oder Lego)']
			},
			{
				id: 'buergermeister',
				titel: 'Rathaus',
				rolle: 'Bürgermeister',
				minuten: 5,
				aufgabe:
					'Prüft den Antrag: Sind alle sechs Unterschriften da und ist er heil? Dann feierliche Unterschrift mit Stempel.',
				belohnung: 'Unterschrift und Stempel',
				saetze: ['Zeigt her … ist der auch nicht eingerissen?', 'Ordnung muss sein!'],
				hinweise: ['Ein eingerissener Antrag geht zurück zum Rathausplatz.'],
				material: ['Amtsstempel'],
				erstNach: 'alle'
			}
		],
		ziel: 'Jede Gruppe hat einen heilen Antrag mit sieben Unterschriften.',
		abschluss: {
			titel: 'Der Spielplatz kommt!',
			minuten: 15,
			text: 'Alle treffen sich am Rathausplatz. Der Bürgermeister verkündet feierlich, dass der Spielplatz gebaut wird, alle Rollen feiern mit. Danach Tee und ein ruhiges Lied, bevor es ins Bett geht.',
			ueberleitung: [
				{ rolle: 'Bürgermeister', stichworte: 'dank euch allen, Spielplatz für alle Kinder' }
			]
		},
		pass: { titel: 'Antrag für den Spielplatz', feld: 'Unterschrift' },
		alternative: [
			'Laternen basteln und damit den Rathausplatz schmücken.',
			'Kakao kochen für die Gruppen, wenn sie zurückkommen.'
		],
		lichtstation: 'Der Rathausplatz (Zentrale) bleibt die ganze Zeit hell beleuchtet.',
		happyEnd: 'Alle Gruppen schaffen es, der Spielplatz wird gebaut, alle Rollen feiern gemeinsam.',
		achtung: [
			'Eingerissene Anträge nicht als Strafe behandeln: neuen holen, schon gesammelte Unterschriften überträgt die Spielleitung.'
		],
		varianten: [
			'Für Jüngere bei Tag spielen und Posten näher zusammenlegen.',
			'Mehr Gruppen als Posten: weitere Rollen dazu (z. B. Bäckerin, Postbote).'
		],
		quelle: 'Idee aus der eigenen Jungschar-Praxis (User 13.12.)'
	}
];

/** Block D: Rituale für Ein- und Ausstieg einiger Geschichten. */
const RITUALE_START: Record<string, { einstieg?: string; abschluss?: string }> = {
	'sg-betlehem': { einstieg: 'ri-kerze-an', abschluss: 'ri-segenskreis' },
	'sg-ostergarten': { abschluss: 'im-ostern' },
	'sg-ritterburg': { abschluss: 'ri-gruppenruf' },
	'sg-dschungel': { abschluss: 'ri-blitzlicht' }
};

export const startSpielgeschichten: Spielgeschichte[] = [
	...ersteSpielgeschichten,
	...mehrSpielgeschichten,
	...vollbuntSpielgeschichten,
	...neueSpielgeschichten
].map((g) => {
	const r = RITUALE_START[g.id];
	if (!r) return g;
	return {
		...g,
		einstieg: r.einstieg ? { ...g.einstieg, ritual: r.einstieg } : g.einstieg,
		abschluss: r.abschluss ? { ...g.abschluss, ritual: r.abschluss } : g.abschluss
	};
});
