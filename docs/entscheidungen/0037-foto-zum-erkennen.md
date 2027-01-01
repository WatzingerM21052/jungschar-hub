# 0037: Foto zum Erkennen

Stand: 1.1.2027. Setzt Punkt F5 der [Datenschutz-Prüfliste](../datenschutz.md) am Server um.

## Entscheidung

- **Eigener Schalter für den Admin,** am Anfang aus. Eingeschaltet wird erst nach dem Okay des Datenschutzreferats. Widerrufen und löschen geht immer.
- **Eigene Einwilligung,** getrennt von den Fotos in Alben ([0029](0029-fotos-und-anhaenge.md)), mit derselben Altersregel.
- **Hochladen darf nur die Familie.** Der Browser schneidet zu und verkleinert auf 256 × 256. Der Server prüft das noch einmal und entfernt Zusatzdaten.
- **Ansehen dürfen nur die Familie und wer eine Gruppe des Kindes leitet.** Admin und Verantwortliche sehen es nicht, außer sie leiten die Gruppe selbst.
- **Verschlüsselt in der Datenbank,** wie die Notfallkarte. Kein Zwischenspeicher im Browser.
- **Sofort gelöscht** beim Widerruf, beim Austritt und wenn das Kind in den Papierkorb kommt. Das erledigen zwei Auslöser in der Datenbank (Migration 0028), damit kein Weg vergessen werden kann. Aus der Datenbank-Sicherung verschwindet es nach 7 Tagen.

## Offen

- Wird die Einwilligung durch den 14. oder 18. Geburtstag unwirksam, bleibt das Foto gespeichert und unsichtbar, bis die nun Zuständigen einschalten oder löschen.
