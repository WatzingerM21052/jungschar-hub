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
	klassiker?: boolean;
	/** Wird abends gespielt (Dämmerung): Stimmungsbild mit Mond und Laternen. */
	abends?: boolean;
	/** Gegenstand im Stimmungsbild (drinnen); ohne Angabe wählt die ID einen. */
	motiv?: 'ball' | 'zeichnen' | 'karten' | 'sessel';
};

export const spiele: Spiel[] = [
	{
		id: 'laternen-staffel',
		titel: 'Laternen-Staffel',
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
		klassiker: true
	},
	{
		id: 'obstsalat',
		titel: 'Obstsalat',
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
		klassiker: true
	},
	{
		id: 'zeichen-post',
		titel: 'Zeichen-Post',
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
	}
];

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
