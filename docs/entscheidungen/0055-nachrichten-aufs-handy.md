# 0055: Nachrichten aufs Handy

Datum: 2.1.2027

## Entscheidung

- **Freiwillig und je Gerät:** In den Einstellungen unter „Benachrichtigungen“. Erst der Tipp dort fragt den Browser um Erlaubnis.
- **Von Haus aus nur Wichtiges:** Absagen, andere Zeit oder anderer Ort und am Vorabend das Ministrieren.
- **Jedes Thema einzeln:** Dazu schalten kann man die Erinnerung an alle anderen Termine, neue Infos und Elternbriefe und, als Leitung, neue Anfragen. Die Wahl gilt fürs Konto, also auf allen seinen Geräten. Neue Infos melden sich erst nach fünf Minuten, damit man sie vorher noch still zurückziehen kann.
- **Wer:** dieselben Regeln wie im Kalender. Bei Gottesdiensten und Extra-Diensten nur Familien, deren Mini eingeteilt ist.
- **Der Push-Dienst erfährt keinen Inhalt.** Google, Apple, Mozilla oder Microsoft bekommen nur ein leeres Signal, den Text holt die App danach bei uns. In der Nachricht stehen Titel, Zeit und Ort des Termins, nie Namen von Kindern.
- **Vergleichen statt Auslösen:** Alle fünf Minuten vergleicht der Server den Kalender mit dem zuletzt gemeldeten Stand. So zählt jeder Weg, auf dem sich ein Termin ändert, und wer sich gleich wieder umentscheidet, weckt niemanden.
- **Nachtruhe:** zwischen 21 und 7 Uhr wartet die Nachricht bis zum Morgen, außer der Termin beginnt vor 10 Uhr.
- **Ende:** Ausloggen, „Alle anderen ausloggen“ und das Löschen des Kontos beenden es. Läuft der Login nur ab, kommt weiter ein Hinweis, aber ohne Einzelheiten.

## Folgen

- Der Server ruft nur Adressen bekannter Push-Dienste auf und folgt keiner Weiterleitung.
- Je Lauf höchstens 30 Geräte, der Rest folgt fünf Minuten später (Gratis-Tarif). Bei einer Störung versucht er es wieder.
- Am iPhone geht es nur mit der installierten App. Ob eine Nachricht ankommt, entscheidet am Ende das Gerät: Wichtiges steht immer auch im Kalender.
- Ohne die Geheimnisse `PUSH_SCHLUESSEL` und `PUSH_GEHEIMNIS` ist die Funktion ausgeblendet (`npm run push-schluessel` in `apps/api`).
