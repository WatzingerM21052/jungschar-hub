# 0055: Nachrichten aufs Handy

Datum: 2.1.2027

## Entscheidung

- **Freiwillig und je Gerät:** In den Einstellungen unter „Benachrichtigungen“. Erst der Tipp dort fragt den Browser um Erlaubnis.
- **Nur Wichtiges:** ein Termin wird abgesagt, verschoben, an einen anderen Ort verlegt oder findet doch statt. Dazu am Vorabend eine Erinnerung ans Ministrieren, die man einzeln ausschalten kann. Neue Termine, Infos und Briefe melden sich nicht.
- **Wer:** dieselben Regeln wie im Kalender. Bei Gottesdiensten und Extra-Diensten nur Familien, deren Mini eingeteilt ist.
- **Der Push-Dienst erfährt keinen Inhalt.** Google, Apple, Mozilla oder Microsoft bekommen nur ein leeres Signal, den Text holt die App danach bei uns. In der Nachricht stehen Titel, Zeit und Ort des Termins, nie Namen.
- **Vergleichen statt Auslösen:** Alle fünf Minuten vergleicht der Server den Kalender mit dem zuletzt gemeldeten Stand. So zählt jeder Weg, auf dem sich ein Termin ändert, und wer sich gleich wieder umentscheidet, weckt niemanden.
- **Nachtruhe:** zwischen 21 und 7 Uhr wartet die Nachricht bis zum Morgen, außer der Termin beginnt vor 10 Uhr.
- **Ende:** Ausloggen, „Alle anderen ausloggen“ und das Löschen des Kontos beenden es. Läuft der Login nur ab, kommt weiter ein Hinweis, aber ohne Einzelheiten.

## Folgen

- Der Server ruft nur Adressen bekannter Push-Dienste auf und folgt keiner Weiterleitung.
- Je Lauf höchstens 30 Geräte, der Rest folgt fünf Minuten später (Gratis-Tarif). Bei einer Störung versucht er es wieder.
- Am iPhone geht es nur mit der installierten App. Ob eine Nachricht ankommt, entscheidet am Ende das Gerät: Wichtiges steht immer auch im Kalender.
- Ohne die Geheimnisse `PUSH_SCHLUESSEL` und `PUSH_GEHEIMNIS` ist die Funktion ausgeblendet (`npm run push-schluessel` in `apps/api`).
