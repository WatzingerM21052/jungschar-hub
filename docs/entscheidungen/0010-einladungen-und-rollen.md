# 0010 – Einladungen und Rollen

- **Status:** angenommen
- **Datum:** 2026-12-24
- **Entschieden von:** Projektleitung (Reihenfolge und Einladung per Link, QR-Code oder Gruppen-Code), Umsetzung im Projekt
- **Bezug:** Entscheidungen [0004](0004-anmeldung-und-externe-dienste.md), [0005](0005-testraum-am-server.md), [0007](0007-einloggen.md), [0008](0008-zweiter-faktor.md) und [0009](0009-passkeys.md)

## Kontext

Bisher gibt es nur das Testkonto. Für den Betrieb braucht jede Person ein eigenes Konto, und der Server muss selbst wissen, was sie darf.

## Entscheidung

- **Ein Konto gibt es nur mit Einladung.** Ein neues Konto darf nichts, bis es eine Rolle hat.
- **Persönlicher Link (auch als QR-Code):** gilt einmal, 14 Tage, und gibt genau eine Rolle sofort.
- **Gruppen-Code:** kurz, für alle Familien einer Gruppe, 14 Tage. Er gibt keine Rolle, nur eine **Anfrage**, die die Leitung bestätigt. Ein neuer Code ersetzt den alten. Leitungsrollen gibt es damit nie.
- **Rollen stehen in eigenen Tabellen** und nie im Testraum: Admin, Jungschar-Verantwortliche, Gruppenleitung, Minis-Verantwortliche, Elternteil, Mitglied ab 14. Die letzten beiden und die Gruppenleitung gelten je Gruppe.
- **Wer lädt ein?** Leitung nur der Admin. Familien die Verantwortlichen, Gruppenleitungen nur in ihrer Gruppe. Admin wird niemand per Link.
- **Leitungsrechte gelten nur in einer starken Sitzung**, also mit Code oder Passkey. Mit dem Passwort allein kann man nur einen zweiten Faktor oder Passkey einrichten. Hat das Konto schon einen Passkey, geht auch das nur damit. Fällt beides weg, gelten die Rechte sofort nicht mehr.
- **Codes stehen nur als HMAC in der Datenbank.** Im Link steht der Code hinter `#`, den Teil schickt der Browser an keinen Server, und die App nimmt ihn gleich aus der Adresszeile.
- **Die E-Mail ist nicht geprüft**, solange es keinen Mailversand gibt. Deshalb ordnet der Server nie Rechte oder Personen über die E-Mail zu.
- **Konten löschen** kann der Admin, mit Passwort und, wenn eingeschaltet, Code. Eine abgelehnte Anfrage löscht das Konto, wenn es sonst keine Rolle hat.
- **Unbeantwortete Anfragen löscht der Server nach 30 Tagen** (Nachtrag 25.12.), jede Nacht und samt dem Konto, wenn es sonst weder Rolle noch Kind noch eine jüngere Anfrage hat. Gibt es zum selben Namen mehrere Anfragen, sieht die Leitung einen Hinweis. Eine Bremse je Internetanschluss gibt es dafür nicht: Am Elternabend teilen sich viele einen, und mehr als 100 offene Anfragen je Gruppe gehen ohnehin nicht.
- **Der Testraum bleibt dem Testkonto.** Eingeladene Konten sehen die Testdaten wie ohne Konto und speichern nichts, bis die Bereiche mit echten Tabellen und Rechten kommen.

## Folgen

- Vergisst eine eingeladene Person ihr Passwort, muss der Admin das Konto bis zum Mailversand löschen und neu einladen.
- Jede Registrierung speichert Name und E-Mail. Bis zur Freigabe durch Pfarre und Datenschutzreferat werden keine Familien eingeladen.
- Der Test-Code, mit dem man Admin werden konnte, ist seit [0013](0013-kein-test-code.md) weg. **Echte Personen werden trotzdem erst eingeladen, wenn der echte Betrieb einen eigenen Raum hat.**
- Wer einen gültigen Code hat, erfährt beim Registrieren, ob es zu einer E-Mail schon ein Konto gibt. Ohne Mailversand lässt sich das nicht anders lösen.
- Eine zweite Person als Admin braucht später eine eigene Übergabe.
- Als Nächstes: Rechte je Bereich mit echten Tabellen, zuerst Gruppen und Kinder.
