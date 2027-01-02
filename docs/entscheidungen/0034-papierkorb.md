# 0034: Papierkorb für echte Konten

Stand: 1.1.2027.

## Fristen

| Wer löscht?                                       | Standard                   | Höchstens                 |
| ------------------------------------------------- | -------------------------- | ------------------------- |
| Die Leitung (Admin und Verantwortliche)           | 30 Tage, samt Notfallkarte | 90 Tage ab dem Löschen    |
| Die Familie verlangt es, die Verwaltung bestätigt | sofort endgültig (0 Tage)  | 28 Tage **ab dem Antrag** |

- Beide Standardwerte ändert der Admin unter Verwaltung → Papierkorb. Für ein einzelnes Kind stellt er die Frist beim Löschen und danach im Papierkorb ein, auch auf weniger Tage oder sofort.
- Neue Standardwerte gelten ab dem nächsten Löschen. Was schon im Papierkorb liegt, behält seine Frist.
- 28 Tage, weil ein Löschantrag innerhalb eines Monats erledigt sein muss (Art. 12 Abs. 3 DSGVO) und der kürzeste Monat so lang ist.
- Die Regeln stehen einmal in `lib/verwaltung/fristen.ts`, Server und App rechnen damit. Der Dialog schickt Grund und Frist mit. Hat sich inzwischen etwas geändert, löscht der Server nichts und sagt es.

## Wer darf was

- Löschen, Anträge ablehnen und den Papierkorb ansehen: Admin und Verantwortliche. Verantwortliche löschen immer mit der eingestellten Frist.
- Zurückholen, Fristen ändern, sofort endgültig löschen: nur Admin.
- Familien beantragen die Löschung bei „Meine Kinder“ und können den Antrag zurückziehen, solange er offen ist. Ablehnen geht nur mit Begründung, die Familie sieht sie samt Hinweis auf die Datenschutzbehörde.

## Technik

- Das Kind bleibt in seiner Zeile und bekommt `weg_am`, `weg_bis` und den Grund. Alle Rechte-Bausteine in `kindrechte.ts` verlangen `weg_am IS NULL`, damit ist es überall unsichtbar, auch für die eigene Familie.
- Endgültig heißt `DELETE`, alles Abhängige geht über die Datenbank mit. Bei 0 Tagen geschieht das sofort, sonst jede Nacht für Abgelaufenes.
- Zurückgeholt wird mit allen Daten. Hatte die Familie die Löschung verlangt, ist ihr Antrag danach wieder offen.
- Jeder Schritt steht im Protokoll, nur mit Kennungen.
- **Was bleibt:** Fotos, auf denen das Kind markiert war, bleiben gespeichert, aber für Familien und Besucher verborgen, weil keine Zustimmung mehr gilt. Die Leitung kann sie löschen. Darum bleibt auch die zufällige Kennung am Foto stehen, ohne sie wäre das Foto wieder sichtbar. Im Entwurf des Minis-Plans fällt die Kennung beim nächsten Öffnen weg.
- **Sicherung:** Cloudflare hält für D1 sieben Tage lang alte Stände der Datenbank, unsere eigene Sicherung ([0054](0054-sicherung.md)) bleibt höchstens 30 Tage. Aus der App ist etwas sofort weg, aus den Sicherungen erst danach. Das steht so in der Datenschutzinformation.

## Gruppen

- Leere Gruppen löschen Admin und Verantwortliche. Eine Gruppe mit Kindern löst nur der Admin auf und wählt: in eine andere Gruppe geben, ohne Gruppe lassen oder „nicht mehr dabei“. Eine offene Anfrage muss vorher beantwortet sein.
- Es gilt die Frist „Die Leitung löscht“. Zurückholen und sofort endgültig löschen kann nur der Admin.
- Anders als beim Kind verschwindet die Zeile in `gruppen` wirklich. In `gruppen_papierkorb` (Migration 0026) liegt, was es zum Zurückholen braucht: Name, Alter und die Kennungen von Kindern, Leitung und Nachrichten.
- Beim Zurückholen kommt alles wieder, was es noch gibt. Hat jemand die Rollen einer Leitung inzwischen geändert, bekommt sie die Gruppe nicht von selbst zurück. Die Gruppe wird nur dann wieder die Minis-Gruppe, wenn es keine andere gibt.
- Einladungen in die Gruppe gelten nicht mehr, auch nicht nach dem Zurückholen. Alte Termine heißen „Gelöschte Gruppe“.

## Testbereich

Dort gelten die Standardwerte fest: 30 Tage bzw. sofort endgültig bei einem Antrag der Familie. Einstellen lassen sie sich nur im echten Konto.
