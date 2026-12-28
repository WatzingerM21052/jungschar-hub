/**
 * Welches Overlay der Kopfleiste gerade offen ist (Rework P5, Spez. §2):
 * Glocke, Profilmenü und Suche schließen sich gegenseitig. Wer öffnet, setzt seinen
 * Namen; wer einen anderen Namen sieht, schließt sich. Wer schließt, setzt
 * `null` nur, wenn der eigene Name noch drinsteht.
 */
export const ueberlagerung = $state<{ offen: 'glocke' | 'profil' | 'suche' | null }>({
	offen: null
});
