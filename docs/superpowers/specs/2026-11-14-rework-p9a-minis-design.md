# Rework 2.0, P9a: Minis nach Dienstwochen – Modell und Ansicht

**Stand:** 14. November 2026 · **Grundlage:** [P9-Entscheidungen](2026-11-14-rework-p9-minis-entscheidungen.md) E-P9-1 bis E-P9-11, Logik `apps/web/src/lib/minis/dienstwochen.ts`. **Nicht in P9a (kommt mit P9b):** Generator-Oberfläche, Merkmale pflegen (Obermini, in Vorbereitung, Geschwister verbinden), Vertretung von Hand eintragen, Druckansicht für den Schaukasten.

## 1. Entscheidungen dieser Runde (14.11.2026)

| Nr. | Frage | Entscheidung |
|---|---|---|
| E-P9a-1 | Bleibt „Zusagen“? | **Nein.** Eingeteilt heißt: man kommt. Wer nicht kann, meldet „Ich kann nicht“ je Gottesdienst. `demo.zugesagt` und die Familien-Aufgabe „Dienst zusagen“ entfallen; auf Startseite und Aktivitäten steht stattdessen die nächste Dienstwoche. |
| E-P9a-2 | Aufbau der Seite „Minis“? | **Drei Reiter:** „Meine Wochen“ · „Plan“ · „Vertretung (n)“. „Wann ich nicht kann“ ist eine eigene Karte unten in „Meine Wochen“. |
| E-P9a-3 | Woher kommen die Minis? (Controller) | **Minis sind Kinder:** Mini-ID = Kind-ID, alle Kinder mit Gruppe `minis`. Geschwister = gemeinsames Eltern-Konto. Obermini und „in Vorbereitung“ liegen in einem kleinen Merkmal-Speicher je Kind-ID im Demo-Zustand (P9b pflegt ihn). Keine Vornamen mehr als Schlüssel. |
| E-P9a-4 | Woher kommen die Gottesdienste? (Controller) | **Aus dem Kalender:** Kalendertermine bekommen ein Merkmal `gottesdienst: true` (kein Titelvergleich), Feiertage zusätzlich `feiertag: true`. |
| E-P9a-5 | Welche Gottesdienste sehen Mini-Familien im Kalender? | **Alle**, weil alle kommen dürfen und es erwünscht ist. Gottesdienste der eigenen Dienstwoche sind deutlich markiert (Pille „Deine Dienstwoche“ bzw. „Dienstwoche von Jonas“ in Akzentfarbe). Kind-Marke und „Als Nächstes“ eines Kindes gibt es nur, wenn das Kind in dieser Woche laut `dientBei` dient oder die Woche „für alle“ ist; der Termin selbst bleibt sichtbar. |

## 2. Daten (Testversion, nur Fantasienamen)

- **Minis:** Die vier heutigen Minis (Jonas, Sophie, Elias, Hannah) plus erfundene Mini-Kinder, sodass es **15 fixe Minis** (drei Teams wie am Papierplan), **mindestens 3 Oberminis**, **ein Geschwisterpaar auf einem gemeinsamen Eltern-Konto** und **2 Minis in Vorbereitung** gibt. Neue Kinder lösen keine Verwaltungs-Hinweise aus (Einwilligungen vollständig, Eltern-Konto vorhanden, nicht volljährig ohne Konto). Zähler in bestehenden Tests werden bewusst und mit Kommentar angepasst.
- **Gottesdienste:** Die bestehenden Pfarrgottesdienste tragen `gottesdienst: true`. Dazu kommen ein paar Werktagsmessen, Allerseelen (2.11.) und Maria Empfängnis (8.12.) als Feiertage und die Weihnachtswoche (24., 25., 26.12.), die als Woche „für alle“ läuft (`Dienstwoche.alle`). Die Gottesdienste reichen bis in den Jänner.
- **Plan:** `demo.dienstwochen` ist ein veröffentlichter Plan ab der Woche vom 11.10.2026 über rund 13 Wochen, gebildet mit `vorschlag()` aus den Startdaten (deterministisch) und als veröffentlicht markiert.
- **Vertretungen:** `demo.vertretungen: Vertretung[]` ersetzt `demo.tausch`. Startdaten so, dass **an jedem Stichtag vom 13.10. bis 12.12.** gilt (als Test festgehalten):
  - Das Konto Familie Berger (Jonas) und Sophie haben eine kommende Dienstwoche.
  - Es gibt eine Vertretung „Noch ohne Vertretung“ eines fremden Minis, die Jonas übernehmen darf.
  - Es gibt eine Vertretung „Warten auf Bestätigung“.
- **Zeiträume:** `demo.zeitraeume: Zeitraum[]` mit einem Beispiel nach dem 12.12.
- **Entfällt:** `Dienstrolle`, `Gottesdienst.dienste`, `dienstplan`, `tauschboerse`, `minisDerGruppe`, `ich`, `demo.zugesagt`, `demo.tausch`, `dienstSchluessel`, die liturgischen Begriffe im Wortschatz (`miniBegriffe`, `miniBegriff`). Das Glossar im ⓘ erklärt stattdessen Dienstwoche, Team, Obermini, Minis in Vorbereitung und Vertretung.

## 3. Aktionen (`lib/demo/minisAktionen.svelte.ts`)

Jede Aktion prüft selbst, wer sie ausführt (wie P0/P0b), und liefert bei Erfolg eine `Umkehr`:

| Aktion | Wer darf | Wirkung |
|---|---|---|
| `kannNichtMelden(wocheId, gottesdienstId, kindId)` | eigene Minis (`meineMinis()` als Kind-IDs) | nur, wenn das Kind in der Woche eingeteilt ist, der Gottesdienst in der Woche liegt, `kannMelden` gilt und es noch keine Meldung gibt → neue Vertretung |
| `meldungZurueckziehen(vertretungId)` | eigene Minis (wer gemeldet hat) | nur unbestätigt; entfernt die Vertretung |
| `vertretungUebernehmen(vertretungId, kindId)` | eigene Minis | nur wenn `darfUebernehmen`; nie die eigene Meldung |
| `uebernahmeZurueckziehen(vertretungId)` | eigene Minis (wer übernimmt) | nur unbestätigt |
| `vertretungBestaetigen(vertretungId)` | `darfMinisFuehren` in Leitungsansicht | `bestaetigt = true`; `dientBei` zeigt ab dann die Vertretung |
| `uebernahmeAblehnen(vertretungId)` | `darfMinisFuehren` | `uebernimmt` weg, wieder offen |
| `zeitraumEintragen(kindId, von, bis)` | eigene Minis oder `darfMinisFuehren` | `von ≤ bis`; legt den Zeitraum an und erzeugt über `ersatzMeldungen` automatische Vertretungen; die Umkehr entfernt Zeitraum und die noch nicht übernommenen automatischen Meldungen |
| `zeitraumLoeschen(index bzw. id)` | wie oben | entfernt den Zeitraum; bereits entstandene Meldungen bleiben (die Leitung sieht sie) |

`jetzt` kommt aus einer Hilfe `demoJetzt()` (Demo-Stichtag plus aktuelle Uhrzeit), damit `kannMelden`/`kurzfristig` testbar sind. Jede Aktion bekommt **Negativtests** (fremdes Kind, falsche Rolle, vergangener Gottesdienst, schon bestätigt).

## 4. Seite „Minis“ (`routes/minis`)

- **Meine Wochen:** Karte „Nächste Dienstwoche“ (Zeitraum So–Sa, bei mehreren Minis mit Namen), darunter die Gottesdienste der Woche mit Tag, Uhrzeit, Titel, Feiertage hervorgehoben. Je Gottesdienst „Ich kann nicht“ → **Bestätigungsdialog** („… meldet sich für So 15.11. ab. Die anderen Minis werden gefragt, die Verantwortlichen bestätigen.“); bei weniger als 24 Stunden steht im Dialog der Hinweis, zusätzlich direkt die Minis-Verantwortlichen zu verständigen. Gemeldete Gottesdienste zeigen den Status („Vertretung gesucht“ / „X übernimmt, wartet auf Bestätigung“ / „X übernimmt“) mit „Zurückziehen“, solange unbestätigt. Weitere kommende Wochen eingeklappt, Vergangenes eingeklappt ohne Knöpfe. Darunter die Karte **„Wann ich nicht kann“**: Liste der Zeiträume mit Löschen (Bestätigungsdialog) und „Zeitraum eintragen“ (Dialog mit von/bis; trifft er einen veröffentlichten Dienst, sagt der Dialog vorher, für welche Gottesdienste Ersatz gesucht wird).
- **Plan:** Tabelle wie am Papier: Zeitraum links, Namen rechts (`anzeigeNamen` für gleiche Vornamen), eigene Minis hervorgehoben, Feiertage der Woche als rote Zeile, Woche „für alle“ mit Hinweistext. Am Handy als Liste statt Tabelle. Alle veröffentlichten Wochen bleiben sichtbar.
- **Vertretung (n):** Offene Vertretungen fremder Minis, gruppiert nach Gottesdienst, mit „Ich kann übernehmen“ (bei mehreren Minis Auswahl wie heute) und Bestätigungsdialog; eigene Übernahmen mit Status und „Zurückziehen“. InfoBox: Anfragen gehen an alle Minis, die Verantwortlichen bestätigen.
- Leitung ohne eigene Minis sieht „Plan“ und „Vertretung“ ohne Knöpfe (wie heute).

## 5. Leitung (`routes/leitung/minis`, Übergang bis P9b)

- Reiter **„Vertretungen (n)“**: „Warten auf Bestätigung“ mit Bestätigen/Ablehnen (Dialoge wie heute, Texte je Gottesdienst), „Noch ohne Vertretung“ als leise Karten (automatisch entstandene mit Vermerk „aus Zeitraum ‚kann nicht‘“).
- Reiter **„Plan“**: dieselbe Tabelle wie auf `/minis`, nur lesend; Hinweise je Woche aus `wochenHinweise` als Pillen. Das Umstellen kommt mit P9b.
- Kein Zugriff bleibt wie heute.

## 6. Aufrufer

Startseite (Karte „Nächstes Erlebnis“, Kachel Minis), `/aktivitaeten`, Leitungsraum (`wartend`, `frei` → offene Vertretungen), Glocke/`meldungen`, `lib/aufgaben.ts` (`dienstAufgaben` ohne Zusagen; `naechsterDienst` → nächster Gottesdienst der eigenen Dienstwoche), `lib/leitung.ts` (`freieDienste`, `wartendeTausche` → Vertretungen), `organisation`, `navigation`, `icons`, `wortschatz` und alle betroffenen Tests (Vitest, Komponenten, E2E). Alte Bezeichner sind am Ende nicht mehr im Code.

## 7. Prüfung

- Vitest für Daten-Invariante (§2), Aktionen samt Negativtests, Aufrufer.
- Komponenten-Tests für `/minis` und `/leitung/minis`.
- Betroffene E2E-Dateien gezielt lokal, Gesamtlauf in der CI.
- Screenshots bei 390 und 1920 px für den Projektinitiator vor dem Merge.
