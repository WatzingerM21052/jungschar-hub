/**
 * Welches Overlay der Kopfleiste gerade offen ist (Rework P5, Spez. §2):
 * Glocke und Profilmenü schließen sich gegenseitig. Wer öffnet, setzt seinen
 * Namen; wer einen anderen Namen sieht, schließt sich. Wer schließt, setzt
 * `null` nur, wenn der eigene Name noch drinsteht.
 */
export const ueberlagerung = $state<{ offen: 'glocke' | 'profil' | null }>({ offen: null });
