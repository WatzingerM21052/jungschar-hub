# Rework P9f2b – Minis: Gewand, Ferien, Abschied, Verlauf

Stand 20.11.2026. Baut auf P9f2a (#143) auf, Branch `feat/rework-p9f2b-minis`.
Grundlage: Ideen E (Ferien), K (Abschied), I (Gewand), G („Vor dem Dienst“) aus der zweiten
Ideensammlung, User-Antworten vom 20.11. (P9f2b-1 bis -9, Archiv-Wunsch) und die Design-Abschnitte
1–5 aus dem Brainstorming vom 20.11.

## 0. Grundsätze

- Reine Regeln in `apps/web/src/lib/minis/*.ts` (ohne Zustand, `jetzt` von außen), Aktionen der
  Testversion in `apps/web/src/lib/demo/*.svelte.ts` mit `Umkehr` (Rückgängig), wie in P9f1/P9f2a.
- **Rückmeldung bei jedem Knopf** (User 20.11.): folgenreiche Schritte über einen Rückfrage-Dialog
  (`Bestaetigung`), alles Leichte über den `ErfolgKnopf` (grüner Haken), dazu die Meldung mit
  „Rückgängig“.
- **Nichts Wichtiges geht verloren** (User 20.11., Prüfliste L15): Minis-Daten werden nicht gelöscht;
  Ausnahme bleiben Notiz und Anhang (Parte) von Extra-Diensten (3-Tage-Regel aus P9f2a).
- Glocken-Texte ohne Namen (E-P9e-6). Familien du-Form, Leitung ihr-Form. Nur Fantasienamen.
- Seitenweites Archiv (Aktionen, Ausflüge, Anmeldungen, Infos) ist **nicht** Teil von P9f2b, sondern
  ein eigenes Paket danach, das auf dem Muster des Minis-Verlaufs aufbaut.

## 1. Block 1 – Gewand und „Vor dem Dienst“

### 1.1 Gewandgröße
- `MiniMerkmale` bekommt `gewand?: number` (Länge in cm). Erlaubt: 100–180 in 5er-Schritten;
  fehlt der Wert: „nicht bekannt“.
- Leitung pflegt die Größe in der Mini-Liste auf `/leitung/minis` (Auswahl, Erfolgs-Knopf beim Speichern).
- Familie sieht die Größe beim eigenen Kind auf `/minis` und kann „Gewand wird zu klein“ melden
  (Erfolgs-Knopf, Hinweis „Gemessen wird vom Hals bis knapp über den Knöchel.“). Eine offene Meldung je
  Kind; zurückziehen, solange offen.
- Leitung, „Bitte erledigen“: neue Art `gewand` – „Elias: Gewand wird zu klein (jetzt 140)“. Aktionen:
  neue Größe wählen + „Erledigt“, oder „Passt noch“. Beide schließen die Meldung; die Familie bekommt
  eine Glocken-Meldung ohne Namen („Gewandgröße aktualisiert: 145“ bzw. „Das Gewand passt laut
  Minis-Verantwortlichen noch.“).
- Größenänderungen werden mit Datum festgehalten (für den Verlauf, §4): `gewandVerlauf: { miniId, am, groesse }[]`.
- Sakristei-Bestand: später, nicht in P9f2b.

### 1.2 Karte „Vor dem Dienst“
- Auf `/minis`, Reiter „Meine Wochen“, oben: sichtbar ab dem Sonntag vor Beginn einer eigenen
  Dienstwoche bis zum Ende dieser Woche (nicht auf der Startseite).
- Inhalt: Text der Leitung (max. 300 Zeichen, Standard: „Bitte 15 Minuten vor Beginn in der Sakristei
  sein. Gewand anziehen, Hände waschen, kurz besprechen, wer was macht.“), je eigenem Kind „Gewand: 140“
  (bzw. „Gewandgröße noch nicht eingetragen“), „Obermini: Hannah“ (Obermini des Teams der Woche; mehrere
  mit „und“, keiner → Zeile fehlt).
- Leitung bearbeitet den Text auf `/leitung/minis` unter „Einstellungen“ mit Vorschau der Karte.
  Zurücksetzen auf den Standardtext möglich.

## 2. Block 2 – Ferien

### 2.1 Ferientabelle
- `lib/minis/ferien.ts`: OÖ-Schulferien je Schuljahr (Weihnachten, Semester, Ostern, Pfingsten,
  Sommer, Herbst), mindestens 2026/27 und 2027/28, aus der offiziellen Quelle (Bildungsministerium /
  Bildungsdirektion OÖ); Quelle und Abrufdatum als Kommentar. `Ferien = { id, name, von, bis }`.
- Leitung sieht die Ferien beim Plan (`/leitung/minis`) und kann Zeiträume ändern, ergänzen (z. B.
  schulautonome Tage) oder entfernen. Gilt für die Pfarre (Demo-Zustand `minisFerien`), Zurücksetzen
  auf die hinterlegten Werte möglich.
- **Ferienwoche:** eine Dienstwoche (So–Sa), von deren 7 Tagen mindestens 4 in Ferien liegen.
  Anzeige im Plan/Entwurf als kleine Marke „Ferien“ an der Woche.

### 2.2 Abfrage an die Familien
- Liegen im Zeitraum des nächsten Plans (Entwurf bzw. `fruehesterStart` + Plan-Länge) Ferienwochen,
  zeigt `/leitung/minis` den Knopf „Familien nach Ferien fragen“. Dialog: betroffene Ferienwochen,
  Frist (Datum, Vorschlag heute + 7 Tage, mind. morgen, vor dem ersten Plan-Sonntag), „Fragen“ / „Abbrechen“.
- Zustand `minisFerienAbfrage = { id, wochen: string[] (Wochenbeginne), frist, gestartet, antworten: { familie, miniId, wochen: string[], am }[], nirgends: string[] (Familien) }`.
  Eine offene Abfrage zur Zeit; neue erst nach Frist oder „Abfrage beenden“.
- Familien: Glocken-Bitte ohne Namen („Bitte bis 27.11. sagen, in welchen Ferienwochen ihr weg seid.“)
  mit Pfad zur Karte; auf `/minis` Karte „Seid ihr in den Ferien weg?“ mit je Kind Häkchen je
  Ferienwoche („Weihnachtsferien · 2. Woche (28.12.–3.1.)“), „Speichern“ (Erfolgs-Knopf) und „Wir sind
  nirgends weg“. Bis zur Frist änderbar; danach Karte weg, Zeiträume wie gewohnt bearbeitbar.
- Antworten werden zu normalen Zeiträumen „kann nicht“ (`zeitraumEintragen`, ganze Woche So–Sa) und
  beim Ändern wieder entfernt bzw. ersetzt (nur die aus dieser Abfrage entstandenen, Markierung
  `ausAbfrage: id` am Zeitraum).
- Leitung: Stand „8 von 12 Familien haben geantwortet“ (Familie = wie in `minisAus`), Liste der
  offenen Familien (Namen der Kinder), Knopf „Erinnern“ (erneute Glocken-Meldung, höchstens einmal
  pro Tag).

### 2.3 Gerechte Reihenfolge
- `teamsBilden` bleibt unverändert. Neu: `vorschlag` bekommt `ferienWochen?: ReadonlySet<string>` und
  `ferienBisher?: ReadonlyMap<string, number>` (Ferienwochen je Mini in früheren Plänen, aus den
  Dienstwochen der letzten 12 Monate).
- Die **Reihenfolge der Teams** (welches Team in Woche 1, 2, … dran ist; weiter im Wechsel) wird unter
  allen Drehungen/Permutationen (bei ≤ 4 Teams alle Permutationen, sonst Drehungen) so gewählt, dass
  (1) die Spanne der Ferienwochen je Team im neuen Plan minimal ist und (2) bei Gleichstand Teams mit
  mehr `ferienBisher` (Durchschnitt der Mitglieder) weniger Ferienwochen bekommen; (3) sonst die bisherige
  Reihenfolge. Wochen „für alle“ zählen nicht.
- Weiches Kriterium: Ist ein Team in diesem Plan mit mehr als `ceil(ferienwochen / teams)` Ferienwochen
  belastet, bekommt es den Hinweis „Team 2 hat 3 von 4 Ferienwochen“ (neuer `WochenHinweis` bzw.
  Team-Hinweis im Entwurf). Verschieben von Hand bleibt wie bisher.

## 3. Block 3 – Abschied

### 3.1 Melden durch die Familie
- `/minis`: beim eigenen Kind im ⋯-Menü „Hört auf“. Dialog: „Ab wann?“ (Datum, Standard heute, nicht in
  der Vergangenheit), Grund (freiwillig, max. 200 Zeichen, „Nur die Minis-Verantwortlichen sehen das.“),
  „Melden“ / „Abbrechen“. Danach beim Kind „Abschied gemeldet · wartet auf Bestätigung“ +
  „Zurückziehen“ (Erfolgs-Knopf).

### 3.2 Leitung
- „Bitte erledigen“, neue Art `abschied`: „Elias hört auf (ab 1. März)“ + Grund, Knöpfe „Bestätigen“
  und „Nachfragen“.
- „Bestätigen“ → Dialog mit den Folgen („Elias ist noch in 2 Dienstwochen eingeteilt und wird dort
  herausgenommen. Seine offenen Meldungen für Extra-Dienste fallen weg.“), „Abschied bestätigen“ /
  „Abbrechen“.
- „Nachfragen“ → Sache wird zu „Nachfragen · Elias hört auf“ (bleibt in der Liste, gedämpft), Knöpfe
  „Bestätigen“ und „Doch nicht“ (Dialog; Familie bekommt Glocken-Meldung ohne Namen).
- Leitung kann auch selbst verabschieden: in der Mini-Liste ⋯ → „Verabschieden“ (gleicher Dialog).

### 3.3 Folgen
- `MiniMerkmale.ausgeschieden?: { am: string; gemeldetVon: 'familie' | 'leitung' }`. Kind bleibt in der
  Gruppe `minis`, Daten bleiben.
- `minisAus` liefert Ausgeschiedene (ab `am`) nicht mehr als aktive Minis: nicht in `teamsBilden`,
  `vorschlag`, Vertretungs-Vorschlägen, `extraVorschlaege`, Proben-Stand.
- In veröffentlichten Dienstwochen mit Beginn ≥ `am` wird das Kind entfernt (Hinweise wie gewohnt);
  offene (unbestätigte) Extra-Meldungen, offene Vertretungs-Übernahmen ab `am` fallen weg; alles mit
  Umkehr.
- Leitung: eingeklappter Bereich „Ehemalige“ in der Mini-Liste mit „Kommt zurück“ (Dialog; Merkmal
  weg, Plan-Einteilungen kommen nicht automatisch zurück).
- Familie: Kind bleibt auf `/minis` sichtbar mit „Ehemalige*r Mini · danke!“, Verlauf und Dankesblatt.

### 3.4 Dankesblatt
- Nach der Bestätigung: „Dankesblatt drucken“ bei Leitung (Ehemalige) und Familie. Eigene Druckroute
  (z. B. `/minis/danke/[kindId]`, nur eigenes Kind bzw. Leitung), A4, `@media print`.
- Inhalt: Logo, „Danke, Elias!“, Zeitraum („September 2022 – Februar 2026“ = erster Dienst bis
  Abschied; ohne Dienste: Monat der Aufnahme/des ersten Plans), „47 Dienste“ (aus `einsaetze`, wer da
  war), kurzer Dankestext, Zeile für Unterschrift und Datum. Schlicht; gestaltete Urkunde später.

## 4. Block 4 – Verlauf je Mini

### 4.1 Inhalt
- `lib/minis/verlauf.ts`: reine Funktion `verlauf(miniId, daten): VerlaufEintrag[]`, neueste zuerst,
  aus vorhandenen Daten (nichts doppelt speichern):
  - `dienstwoche` – eingeteilt (Woche), je Gottesdienst da / nicht da / offen (`minisAnwesenheit`)
  - `vertretung` – abgemeldet, übernommen, bestätigt
  - `extra` – dabei, nicht nötig (abgelehnt), doch nicht (abgesprungen); Titel, Datum, Ort (ohne Notiz/Anhang)
  - `probe` – kommt, kommt nicht
  - `meilenstein` – Aufnahme (aus „in Vorbereitung“ heraus, soweit Datum bekannt), Obermini ab,
    Gewandgröße geändert, Abschied gemeldet/bestätigt, kommt zurück
- Fehlen Datumsangaben für Merkmal-Änderungen, ab jetzt mit Datum festhalten
  (`minisMerkmalVerlauf: { miniId, am, art, wert }[]`).
- Zusammenfassung oben: „Mini seit September 2022 · 47 Dienste · 12 Extra-Dienste“.

### 4.2 Bedienung
- Filter: Art (Chips), Schuljahr (Auswahl), Suche (Titel/Ort). Kompakte Zeilen mit Icon + Farbe
  (`MinisStatus`-Töne), Datumsmarke.
- Leitung: `/leitung/minis` → Klick auf einen Mini (auch Ehemalige) öffnet den Verlauf (eigene
  Unterseite oder Seitenblatt; Muster der App folgen). „Drucken / als PDF speichern“ über Druckansicht.
- Familie: `/minis` → beim eigenen Kind „Verlauf“. Nie fremde Kinder.

### 4.3 Nichts geht verloren
- Prüfen, wo Minis-Daten heute gelöscht/aussortiert werden (z. B. alte Anwesenheiten, Proben-Antworten,
  alte Dienstwochen, Meldungen), und auf „behalten“ umstellen. Zählfenster (12 Monate Gerechtigkeit)
  bleiben reine Zählung. Ausnahme: Notiz/Anhang der Extra-Dienste.
- Prüfliste: L15 ergänzen (Verlauf unbefristet, Druck/PDF, Familien sehen eigenes Kind, Abschiedsgrund
  nur Leitung, Ehemalige bleiben gespeichert) – Fristen legt der Datenschutzreferent fest.

## 5. Reihenfolge, Tests

- Blöcke: 1 Gewand + Karte → 2 Ferien → 3 Abschied → 4 Verlauf; je Block ein Opus-Umsetzer (TDD),
  Block-Review, Fix-Runde; am Ende Gesamt-Review, Nachkontrolle, Brave-Rundgang mit dem User.
- Unit: Ferienwochen-Erkennung (Grenzen 3/4 Tage, Jahreswechsel), Reihenfolge (Sommerferien, nur eine
  Ferienwoche, ein Team, Wochen für alle, Gleichstand), Abschied-Folgen, Verlauf-Aufbau und Filter.
- Komponenten: Karten, Dialoge (Abbrechen ändert nichts), Erfolgs-Knopf-Einsatz, Filter.
- E2E (pc + handy): Ferien-Abfrage (Leitung startet → Familie antwortet → Vorschlag berücksichtigt);
  Abschied (Familie meldet → Leitung bestätigt → fehlt im Plan → Dankesblatt); Verlauf (Filter/Suche);
  Gewand („wird zu klein“ → Leitung erledigt).

## 6. Offen / später

- Seitenweites Archiv (eigenes Paket). Sakristei-Bestand für Gewänder. Gestaltete Urkunde.
- Startseite/Glocke/Leitungsraum für Extra-Dienste (F1), Vortags-Erinnerung (F3), Verschieben mit
  Information (F4) – eigene kleine Runde nach P9f2a, nicht in P9f2b.
