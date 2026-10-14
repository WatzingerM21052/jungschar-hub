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
	klassiker?: boolean;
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
			'Alle bekommen eine Obstsorte. Die Person in der Mitte ruft eine Sorte, diese Kinder tauschen die Plätze. Bei „Obstsalat“ tauschen alle. Wer keinen Platz findet, ruft als Nächstes.'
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
			'Ein Kind geht kurz hinaus. Ein anderes versteckt sich unter der Decke, die übrigen tauschen die Plätze. Das Kind kommt zurück und rät, wer fehlt.'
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
			'Alle schreiben einen Satz auf. Die nächste Person zeichnet ihn, die übernächste beschreibt die Zeichnung in Worten, und so weiter. Am Ende werden die Ketten vorgelesen.'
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
