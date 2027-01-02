# 0050: Fahrgemeinschaften bei Aktionen

Datum: 2.1.2027

## Entscheidung

- Auf der Seite einer Aktion bieten Familien freie Plätze an oder suchen welche. Den Rest machen sie sich am Telefon aus, die App vermittelt und bucht nichts.
- Sehen und eintragen können nur Familien, die bei derselben Aktion angemeldet sind: Eltern, ab 18 das Mitglied selbst. Jugendliche und die Leitung sehen nichts davon.
- Name, Abfahrt und Telefon sind freiwillig eingetragen und stehen verschlüsselt in `aktion_fahrten` (Migration 0037). Welches Kind dazugehört, erfahren andere nicht.
- Weg ist ein Eintrag beim Löschen, mit der Abmeldung und in der Nacht nach der Aktion.
- Je Kind und Aktion gibt es einen Eintrag, Speichern ersetzt ihn.

## Nicht dabei

- Plätze fix buchen, Nachrichten zwischen Familien und getrennte Hin- und Rückfahrt (steht bei Bedarf unter „Abfahrt“).
