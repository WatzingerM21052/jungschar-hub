# 0027: Protokoll für echte Konten

Stand: 27.12.2026. Ergänzt 0015 (dieselbe App) und 0021 (Verwaltung), ersetzt den Punkt „Protokoll“ in 0012.

## Entscheidung

- **Ansehen dürfen nur Admin und Verantwortliche** in einer starken Sitzung. Alle anderen bekommen ein Nein, keine leere Liste.
- **Wer, was, wann, bei wem, nie der Inhalt.** Der Server speichert nur Kennungen und zeigt die Namen von heute. Wer gelöscht ist, steht ohne Namen da.
- **Niemand kann Einträge ändern, löschen oder erfinden.** Sie entstehen nur am Server, im selben Schritt wie die Änderung.
- **Ansehen steht selbst darin,** einmal je Besuch (eine Stunde) und eigens je Kind.
- **Fristen:** vier Jahre, wie in der Datenschutzinformation. Einträge zu Rollen und Passwort-Links ein Jahr. Gelöscht wird in der Nacht. Mit einem Konto verschwinden auch die Einträge zu seinen Rollen und Passwort-Links, dass ein Konto gelöscht wurde, bleibt stehen.
- **Neu festgehalten:** Gruppen anlegen und ändern, Minis-Gruppe festlegen, Einladungen und Codes erstellen, zurückziehen und einlösen, Anfragen stellen und ablehnen, Konten löschen (ohne Namen), Fundstücke austragen, Alben löschen.
- **Weiterhin nicht:** einzelne Haken bei der Anwesenheit (0018), Termine und Ideenkiste, Lagerplanung, der Minis-Plan, Zusagen, Rückmeldungen und das eigene Konto (Passwort, Passkeys).

## Folgen

- Neue Spalte `gruppe` in `zugriffe` und Indizes für die Ansicht (Migration 0021). Ältere Einträge haben keine Gruppe, der Filter findet sie über die heutige Gruppe des Kindes.
- Server und App teilen sich die Liste der Aktionen (`verwaltung/protokollServer.ts`). Ein Test prüft, dass jede einen Satz hat.
- Die Übersicht reicht ein Jahr zurück, bei einem Kind so weit wie gespeichert.
- **Seit 1.1.2027:** Admin und Verantwortliche geben das Protokoll eines Kindes für einzelne verbundene Konten frei oder laden es als PDF. Die Familie findet es bei „Daten und Notfallkarte“. Freigeben und Herunterladen stehen selbst im Protokoll. Einträge, die älter als ein Jahr sind, lädt nur der Admin als Archiv-Datei (Migration 0027).
