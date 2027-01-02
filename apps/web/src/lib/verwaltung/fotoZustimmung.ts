/**
 * Die Foto-Zustimmung als ein Text (Wunsch 20.12.2026): eine Zustimmung mit
 * einer Unterschrift statt einzelner Punkte, dazu eine freiwillige Anmerkung,
 * falls eine Familie etwas nicht möchte. Derselbe Text steht im Elternbrief,
 * auf dem Papierbogen und (nach dem Umbau) in der App.
 *
 * Angelehnt an ein Muster für Bildrechte Minderjähriger, aber für die
 * Jungschar formuliert. Bewusst nicht übernommen: ein Verzicht auf den
 * Widerruf. Eine Einwilligung lässt sich jederzeit widerrufen (DSGVO Art. 7
 * Abs. 3); der Widerruf wirkt nur für die Zukunft (Wunsch 20.12.: kein
 * Mehraufwand für die Leitung). Schon Gedrucktes oder Veröffentlichtes wird
 * nicht zurückgeholt; nur die Galerie im Hub blendet das Kind von selbst aus.
 */
/** Welchem Text die Familie zustimmt. Ändert sich `umfang`, braucht es einen neuen Wert. */
export const FOTO_FASSUNG = 'fotos-2027-01';

export const FOTO_ZUSTIMMUNG = {
	titel: 'Fotos in der Jungschar',
	einleitung:
		'Bei Gruppenstunden, Aktionen und im Lager entstehen Fotos und kurze Videos mit Ton. Mit eurer Zustimmung dürfen wir sie so verwenden:',
	/** Wo Fotos verwendet werden. */
	umfang: [
		'in der Galerie des Jungschar-Hubs',
		'im Pfarrblatt, auf der Website und in den Social-Media-Kanälen von Pfarre und Jungschar',
		'auf Einladungen, Plakaten und Flyern',
		'für alle anderen Arten der Öffentlichkeitsarbeit und Werbung der Jungschar und der Pfarre',
		'in der Fotosammlung (Archiv) der Jungschar'
	],
	/** Wozu wir uns verpflichten. */
	versprechen: [
		'Zu einem Foto kann der Name stehen, etwa in einem Bericht oder bei einer Gratulation. Sensible persönliche Daten veröffentlichen wir nicht.',
		'Wir zeigen keine Aufnahmen, die ein Kind bloßstellen.',
		'Für die Fotos gibt es kein Entgelt.',
		'Ihr könnt jederzeit im Hub oder bei der Leitung widerrufen. Der Widerruf gilt für neue Fotos und künftige Veröffentlichungen; was bis dahin gedruckt oder veröffentlicht wurde, bleibt.'
	],
	/** Der Satz zum Ankreuzen auf Papier (Eltern). */
	zustimmung:
		'Ja, unser Kind darf fotografiert und gefilmt werden, und die Aufnahmen dürfen wie beschrieben verwendet werden.',
	anmerkung: 'Anmerkung (freiwillig), zum Beispiel was ihr nicht möchtet',
	/** Ab 14 entscheidet das Kind mit (dieselbe Altersregel wie `fotoRegel`). */
	abVierzehn: 'Ab 14 Jahren unterschreibt auch das Kind selbst.'
} as const;

/**
 * Der Satz am Schalter in der App: für die Eltern mit dem Vornamen des
 * Kindes, für Jugendliche und Mitglieder ab 18 in der Ich-Form.
 */
export function fotoZustimmungSatz(wer: 'eltern' | 'selbst', vorname: string): string {
	return wer === 'selbst'
		? 'Ja, ich darf fotografiert und gefilmt werden, und die Aufnahmen dürfen wie beschrieben verwendet werden.'
		: `Ja, ${vorname} darf fotografiert und gefilmt werden, und die Aufnahmen dürfen wie beschrieben verwendet werden.`;
}
