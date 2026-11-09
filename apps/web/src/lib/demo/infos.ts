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

export const startInfos: GruppenInfo[] = [
	{
		id: 'i-1',
		gruppe: 'fuechse',
		betreff: 'Laternen für das Martinsfest',
		text: 'In der Herbstwerkstatt am 23. Oktober basteln wir Laternen. Bitte gebt euren Kindern ein leeres Marmeladeglas mit. Danke!',
		von: 'Michael',
		vonId: 'p-michael',
		zeit: '2026-10-12T18:20:00'
	}
];
