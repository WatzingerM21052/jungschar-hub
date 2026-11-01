# Design-Runde, Paket D2: Fotos

**Stand:** 1. November 2026, gemeinsam festgelegt am 31.10./1.11.

**Grundlage:**
- Bestandsaufnahme der Design-Runde (F-31, F-54, L-17, L-19)
- Konzept Kap. 6.4 (F1–F6) und 8.8 (Galerie)
- Issue #44 („Datenschutz-Einstellungen der Eltern ↔ Galerie-Stufen, nur gemeinsam mit dem Projektinitiator“). Mit dieser Spezifikation ist #44 entschieden.

**Ziel:** Fotos sind an **einer** Stelle geregelt, fein abgestuft wie im Konzept, und zeigen überall dasselbe.

## Entscheidungen

1. **F1–F6 wie im Konzept**, dazu **F7** für die neue Galerie-Stufe (31.10.).
2. **Galerie hat drei Stufen, jede klar einer Zustimmung zugeordnet** (31.10.):
   - „Nur wer dabei war“ braucht F2.
   - „Alle Familien der Jungschar“ braucht F7.
   - „Öffentlich“ braucht F4.
   - Die bisherigen Stufen „Familien der Pfarre“ und „Alle mit Konto“ werden zu „Alle Familien der Jungschar“.
3. **14–17:** Die Jugendlichen haben eigene Schalter. Je Punkt gilt nur, was **beide** Seiten (Elternteil und jugendliche Person) angekreuzt haben (31.10.).
4. **Papier-Erklärung „Fotos“** erfasst dieselben sieben Punkte. Beim Hochladen wird angehakt, was auf dem Papier steht (1.11.).
5. **Nur eine Stelle, auch beim ersten Ausfüllen** (1.11., nach dem Review): Der frühere Foto-Schalter beim ersten Ausfüllen des Stammblatts entfällt. Dort steht ebenfalls die Zeile „Fotos: … · Ändern“ mit demselben Dialog.
6. **„Noch nicht gewählt“** steht bei 14–17 einmal oben im Dialog, nicht bei jedem Punkt (1.11.).

## 1. Die sieben Punkte

| Punkt | Text (verbindlich, Oberfläche) | gilt nur mit |
|---|---|---|
| F1 | Darf bei Aktionen und Gruppenstunden fotografiert werden | – |
| F2 | Fotos in der Galerie für Familien, die dabei waren | F1 |
| F7 | … auch für alle Familien der Jungschar | F1 + F2 |
| F3 | Fotos im Pfarrblatt (ohne Namen) | F1 |
| F4 | Fotos auf der Website der Pfarre (ohne Namen) | F1 |
| F5 | Fotos auf Social Media der Pfarre bzw. Jungschar (ohne Namen) | F1 |
| F6 | Vorname darf bei Veröffentlichungen genannt werden | F1 und mindestens einer von F3, F4, F5 |

- **Hinweis zu F2 im Dialog:** „Wer die Galerie sieht, verpflichtet sich, Fotos nicht weiterzugeben.“

## 2. Datenmodell und Regel „was gilt“

- **Speicherung:** Je Kind gibt es eine Foto-Zustimmung je **Seite**:
  - `eltern`: aus der App von einem Eltern-Konto, oder von Papier
  - `selbst`: das eigene Konto ab 14
- **Inhalt einer Seite:** die gewählten Punkte, Datum, Herkunft (`app` | `papier`) und je Punkt ggf. ein Widerrufsdatum.
- **Konsistenzregeln:** Ein Punkt ohne seine Voraussetzung (Tabelle) gilt nicht. Die Aktion speichert ihn gar nicht erst.
- **Wirksam:**
  - Unter 14 oder ohne eigenes Konto: die Eltern-Seite.
  - 14–17 mit eigenem Konto: je Punkt nur, wenn **beide** Seiten zustimmen.
  - Ab 18 mit eigenem Konto: nur die eigene Seite.
  - Das ist dieselbe Altersregel wie heute in `fotosErlaubt`.
- **Übernahme:** Eine bisherige Einwilligung `fotos` (Eltern) bzw. `fotosSelbst` (selbst) wird zu F1 + F2 auf der jeweiligen Seite, mit demselben Datum. So bleibt der Startstand inhaltlich gleich, denn „Fotos ja“ hieß bisher intern.
- **Erlaubnis entfällt:** Die Erlaubnis `erlaubnisse.fotos` entfällt.
- **Widerruf:**
  - Abwählen eines Punkts ist ein Widerruf dieses Punkts, mit Datum.
  - Abwählen von F1 widerruft alles, was von F1 abhängt.
  - Die bestehende Schutzregel bleibt: Nach einem Widerruf in der App zählt eine Papier-Erklärung nur, wenn sie später unterschrieben wurde (`letzterWiderruf`, `papierVorWiderruf`).
- **Protokoll:** Erteilen und Widerrufen werden protokolliert wie bisher, nie mit Inhalt. Der Eintrag lautet z. B. „hat die Foto-Zustimmung geändert“, ohne die einzelnen Punkte. Wer was angekreuzt hat, steht nicht im Protokoll, sondern im Datensatz.
- **Rechte:** Wer die Seite ändern darf, folgt den bestehenden Regeln (`elternDuerfen`, `selbstDarf`, `mitgliedEntscheidetSelbst`). Die Leitung ändert nie selbst, außer über Papier, wie heute.
- **Galerie-Regel (rein):** `darfInAlbum(kind, stufe, stichtag)` heißt:
  - `teilnehmende` braucht F2,
  - `jungschar` braucht F7,
  - `oeffentlich` braucht F4.
  - Jeweils muss die Zustimmung wirksam sein.

## 3. Oberfläche

- **Stammblatt (Familie, Jugend, Mitglied), Abschnitt der Einwilligungen:**
  - Eine Zeile „Fotos“ mit Zusammenfassung des Wirksamen:
    - „Keine Fotos“,
    - „Nur fotografieren, nicht zeigen“ (nur F1),
    - sonst die Orte, z. B. „Galerie, Pfarrblatt · ohne Vorname“ bzw. „… · mit Vorname“.
  - Knopf „Ändern“ öffnet einen **Dialog** (natives `<dialog>` über `Bestaetigung` oder eigenes Muster wie bestehende Dialoge):
    - oben der Hauptschalter F1,
    - darunter die Überschrift „Wo dürfen Fotos gezeigt werden?“ mit F2, F7 (eingerückt unter F2), F3, F4, F5,
    - dann F6.
  - Unterpunkte sind gesperrt, solange ihre Voraussetzung fehlt.
  - Speichern mit „Übernehmen“. Danach Meldung mit **Rückgängig**, denn es betrifft nur das eigene Kind.
  - Bei 14–17 steht im Dialog je Punkt unter dem Schalter klein „Eltern: ja · du: nein → gilt: nein“ (aus Sicht der Jugendlichen) bzw. „{Vorname}: …“ (aus Sicht der Eltern). Fehlt eine Seite ganz, steht „{Vorname} hat noch nicht gewählt“ bzw. „Eltern haben noch nicht gewählt“.
- **Erlaubnisse:** Die Kachel bzw. das Feld „Fotos“ entfällt überall (Familie und Leitung, inkl. `ErlaubnisseBearbeiten`, Raster, Zähler wie „7 ja · 0 nein“).
- **Einstellungen:**
  - Die Karte „Fotos von …“ mit den sechs Schaltern entfällt.
  - Stattdessen gibt es pro Kind einen Link „Fotos von {Vorname} im Stammblatt“, der zum Stammblatt springt.
  - Die übrigen Karten bleiben.
- **Leitung, Stammblatt:** Dieselbe Zusammenfassung, lesend: „Fotos: Galerie, Pfarrblatt“ bzw. „Fotos: keine“. Die Marke bzw. der Chip „Fotos: nein“ zeigt künftig diese Zusammenfassung.
- **Papier-Erklärung „Fotos“** (Hochladen bzw. Ersetzen durch GL und Verwaltung): Dieselben sieben Punkte zum Anhaken, mindestens F1. Die Erklärung setzt die **Eltern-Seite**, bei Erwachsenen die **eigene Seite**, wie heute `papierZielfeld`.
- **Galerie:**
  - Album-Sichtbarkeit mit den drei Stufen. Die Titel bleiben wie bisher „Nur wer dabei war“ und „Öffentlich“, neu „Alle Familien der Jungschar“.
  - Text je Stufe: „Kinder sind nur zu sehen, wenn ihre Familie zugestimmt hat (Galerie für wer dabei war)“ bzw. „(… für alle Familien der Jungschar)“ bzw. „(Website)“.
  - Die bisherigen Alben mit `pfarre` oder `angemeldet` werden zu `jungschar`.

## Nicht in diesem Paket

- Echte Fotos, das Ausblenden von Kindern in Bildern und die Upload-Liste „ohne Foto-Einwilligung“. Das kommt in Phase 2 mit Backend.
- Bausteine (ⓘ-Erklärungen usw.). Der Dialog bekommt aber bereits kurze, selbsterklärende Texte.

## Tests

- **Regel „was gilt“:**
  - unter 14, 14–17 (beide, nur eine Seite, unterschiedliche Punkte), ab 18
  - Voraussetzungen F1/F2/F6
  - Widerruf einzelner Punkte, Abwählen von F1
  - Papier vor bzw. nach Widerruf
  - Übernahme alter Daten
- **Galerie:** `darfInAlbum` für alle drei Stufen.
- **Aktionen:** falsche Rolle → ohne Änderung, ohne Protokoll. Leitung ändert nicht direkt.
- **Komponenten:**
  - Dialog mit gesperrten Unterpunkten
  - Zusammenfassung
  - 14–17-Anzeige „gilt“
  - Rückgängig
  - Einstellungen ohne Foto-Schalter
  - Erlaubnisse ohne „Fotos“
- **E2E:**
  - Eltern ändern Fotos bei Lena → Zusammenfassung im Stammblatt.
  - Katrin sieht dieselbe Zusammenfassung bei Lena.
  - Sophie (15) und die Eltern Mayr: unterschiedliche Wahl → es gilt das Gemeinsame.
- Alles unabhängig vom echten Datum.
