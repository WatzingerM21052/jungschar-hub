/**
 * Infos der Leitung an alle Eltern einer Gruppe (Testversion, erfunden).
 * Es gibt bewusst keine Nachrichten an einzelne Kinder (Konzept Kap. 7.1).
 */
export type GruppenInfo = {
	id: string;
	gruppe: string;
	betreff: string;
	text: string;
	von: string;
	/** Wer sie geschickt hat (Personen-ID), damit die Glocke sie dort nicht meldet (Rework P5). */
	vonId?: string;
	zeit: string; // ISO
};

/**
 * Start-Infos relativ zum Stichtag `heute` (R6, Review P5): Die Laternen-Info
 * kam 3 Tage vorher um 18:20, damit sie an jedem Stichtag frisch ist.
 */
export function startInfos(heute: string): GruppenInfo[] {
	const [j, m, t] = heute.split('-').map(Number);
	return [
		{
			id: 'i-1',
			gruppe: 'fuechse',
			betreff: 'Laternen für das Martinsfest',
			text: 'In der Herbstwerkstatt am 23. Oktober basteln wir Laternen. Bitte gebt euren Kindern ein leeres Marmeladeglas mit. Danke!',
			von: 'Michael',
			vonId: 'p-michael',
			zeit: new Date(j, m - 1, t - 3, 18, 20).toISOString()
		}
	];
}
