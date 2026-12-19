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
export const FOTO_ZUSTIMMUNG = {
	titel: 'Fotos in der Jungschar',
	einleitung:
		'Bei Gruppenstunden, Aktionen und im Lager entstehen Fotos. Mit eurer Zustimmung dürfen wir sie so verwenden:',
	/** Wo Fotos verwendet werden. */
	umfang: [
		'in der Galerie im Jungschar-Hub, die nur Familien der Jungschar sehen',
		'im Pfarrblatt, auf der Website und in den Social-Media-Kanälen von Pfarre und Jungschar',
		'auf Einladungen, Plakaten und Flyern',
		'für alle anderen Arten der Öffentlichkeitsarbeit und Werbung der Jungschar und der Pfarre',
		'in der Fotosammlung (Archiv) der Jungschar'
	],
	/** Wozu wir uns verpflichten. */
	versprechen: [
		'Zu einem Foto kann der Name stehen, etwa in einem Bericht oder bei einer Gratulation. Genaue Adresse, Telefonnummer und sensible Angaben wie Gesundheit veröffentlichen wir nie.',
		'Wir zeigen keine Fotos, die ein Kind bloßstellen.',
		'Für die Fotos gibt es kein Entgelt.',
		'Ihr könnt jederzeit im Hub oder bei der Leitung widerrufen. Der Widerruf gilt für neue Fotos und künftige Veröffentlichungen; was bis dahin gedruckt oder veröffentlicht wurde, bleibt.'
	],
	/** Der Satz zum Ankreuzen bzw. am Schalter. */
	zustimmung:
		'Ja, unser Kind darf fotografiert werden, und die Fotos dürfen wie beschrieben verwendet werden.',
	anmerkung: 'Anmerkung (freiwillig), zum Beispiel was ihr nicht möchtet',
	/** Ab 14 entscheidet das Kind mit (dieselbe Altersregel wie `fotoRegel`). */
	abVierzehn: 'Ab 14 Jahren unterschreibt auch das Kind selbst.'
} as const;
