# Mitarbeiten

Danke, dass du mithilfst! Damit das Projekt sicher und nachvollziehbar bleibt, gelten diese Regeln.

## Datenschutz zuerst

- **Keine echten personenbezogenen Daten** im Repository, in Issues, Pull Requests, Screenshots oder Testdaten. Beispielnamen sind erfunden (z. B. „Kind A“, „Leiterin B“).
- **Keine Fotos von Kindern**, auch nicht in Screenshots. Für UI-Screenshots Fantasiedaten verwenden.
- **Keine Gesundheitsdaten**, auch keine realistisch wirkenden Kombinationen aus Name und Allergie.
- Jede neue Funktion, die personenbezogene Daten verarbeitet, braucht einen Eintrag im Entscheidungslog (`docs/entscheidungen/`) und muss zum Konzept passen (Kap. 6, Verarbeitungstätigkeiten). Neue Verarbeitungszwecke müssen vor dem Echtbetrieb vom diözesanen Datenschutzreferat freigegeben werden.

## Ablauf

1. **Issue** anlegen oder ein bestehendes übernehmen.
2. **Branch** von `main` erstellen: `feat/<kurzbeschreibung>`, `fix/<kurzbeschreibung>` oder `docs/<kurzbeschreibung>`.
3. **Commits** klein und sprechend halten, im Imperativ:
   - `docs: Löschfristen für Galerie ergänzen`
   - `feat: Kalender-Abo mit widerrufbarem Token`
   - `fix: Lager-Paket löscht sich nach Ablauf`
4. **Pull Request** mit ausgefülltem Template (inklusive Datenschutz-Checkliste).
5. Review, danach **Squash-Merge**. Der Branch wird automatisch gelöscht.

## Dokumentation

- Das Konzept (`docs/konzept/konzept-v2.md`) ist die gemeinsame Grundlage. Ändert sich eine Entscheidung, wird das Konzept im selben PR angepasst.
- Getroffene Entscheidungen kommen als eigene Datei in `docs/entscheidungen/` (Vorlage dort).
- Den Projektstand hält `docs/STAND.md` aktuell, Fragen an den Datenschutzreferenten sammelt `docs/datenschutz-pruefliste.md`. Einen Überblick gibt `docs/README.md`.
- Quellen werden **verlinkt**, nicht als Datei abgelegt (siehe `docs/quellen/README.md`).

## Sprache

Dokumentation, Issues und Commit-Nachrichten auf **Deutsch**. Code-Bezeichner auf Englisch.
