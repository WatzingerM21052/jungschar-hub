# 0040: Stammblatt am Server

Stand: 1.1.2027. Ergänzt [0011](0011-rechte-gruppen-und-kinder.md) und [0018](0018-anwesenheit-und-abzeichen.md).

## Entscheidung

- **Eine Seite je Kind** unter `/leitung/gruppe/[kind]`, aufgebaut wie im Testbereich: Stammdaten, Notfallkarte, Erlaubnisse, Abholung, Hinweis, Abzeichen. Verwaltet wird mit denselben Dialogen wie in der Kinderliste.
- **Erlaubnisse und Abholung trägt die Familie ein,** unter „Daten und Notfallkarte“. Erlaubnisse geben die Eltern, ab 18 das Mitglied selbst. Zwischen 14 und 17 kann das Mitglied nur die Abholung ändern.
- **Ohne verbundene Eltern** trägt die Leitung ein, was auf dem unterschriebenen Zettel steht, mit dem Recht „Stammblatt“.
- **Den Hinweis** schreibt die Leitung, höchstens 200 Zeichen. Die Familie liest ihn mit.
- **Verschlüsselt** wie die Notfallkarte (`stammblaetter`, Migration 0031). Wird das Kind endgültig gelöscht, verschwindet alles mit.
- **Wer abholen darf, sieht die Leitung erst beim Aufklappen,** auch am PC, und das steht im Protokoll. Vorher steht dort nur die Anzahl.

## Nicht dabei

- Vorschläge der Leitung zu Erlaubnissen und Allergien gibt es am Server noch nicht.
- Eine Einteilung auf Zeit für eine Aktion ebenfalls nicht.
