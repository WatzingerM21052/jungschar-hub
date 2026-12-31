# 0034: Papierkorb für echte Konten

Stand: 31.12.2026.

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
- **Sicherung:** Cloudflare hält für D1 sieben Tage lang alte Stände der Datenbank. Aus der App ist etwas sofort weg, aus dieser Sicherung erst danach. Das steht so in der Datenschutzinformation.

## Testbereich

Dort gelten die Standardwerte fest: 30 Tage bzw. sofort endgültig bei einem Antrag der Familie. Einstellen lassen sie sich nur im echten Konto.

## Noch offen

Leere Gruppen am Server löschen.
