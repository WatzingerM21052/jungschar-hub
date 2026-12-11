# Rework P9f2b – Minis: Gewand, Ferien, Abschied, Verlauf

Stand 20.11.2026. Baut auf P9f2a (#143) auf, Branch `feat/rework-p9f2b-minis`.
Grundlage: Ideen E (Ferien), K (Abschied), I (Gewand), G („Vor dem Dienst“) aus der zweiten
Ideensammlung, Antworten der Projektleitung vom 20.11. (P9f2b-1 bis -9, Archiv-Wunsch) und die Design-Abschnitte
1–5 aus dem Brainstorming vom 20.11.

## 0. Grundsätze

- Reine Regeln in `apps/web/src/lib/minis/*.ts` (ohne Zustand, `jetzt` von außen), Aktionen der
  Testversion in `apps/web/src/lib/demo/*.svelte.ts` mit `Umkehr` (Rückgängig), wie in P9f1/P9f2a.
- **Rückmeldung bei jedem Knopf** (Projektleitung 20.11.): folgenreiche Schritte über einen Rückfrage-Dialog
  (`Bestaetigung`), alles Leichte über den `ErfolgKnopf` (grüner Haken), dazu die Meldung mit
  „Rückgängig“.
- **Nichts Wichtiges geht verloren** (Projektleitung 20.11., Prüfliste L15): Minis-Daten werden nicht gelöscht;
  Ausnahme bleiben Notiz und Anhang (Parte) von Extra-Diensten (3-Tage-Regel aus P9f2a).
- Glocken-Texte ohne Namen (E-P9e-6). Familien du-Form, Leitung ihr-Form. Nur Fantasienamen.
- **Reihenfolge der Namen** (P9f2c, Issue #145): in allen Minis-Plänen und -Listen (Wochenkarten,
  Plan, Druck, „Mit dabei“, „Diese Woche“, Demnächst, „Wer war da?“, Minis-Liste „Nach Name“) erst
  Oberminis, dann Minis, dann Neulinge (in Vorbereitung), je alphabetisch (`lib/minis/sortierung.ts`,
  nur Anzeige; Pläne behalten ihre gespeicherte Reihenfolge).
- Seitenweites Archiv (Aktionen, Ausflüge, Anmeldungen, Infos) ist **nicht** Teil von P9f2b, sondern
  ein eigenes Paket danach, das auf dem Muster des Minis-Verlaufs aufbaut.

## 0b. Block 0 – Minis-Seiten neu aufteilen und Dialoge (Projektleitung 20.11., vor Block 1)

Projektleitung: Die Minis-Seiten sind „sehr verwirrend, wenn alles so untereinander ist“; kompakter, besser
aufgeteilt, mehr Dialoge; Dialog-Inhalt muss in die Breite passen (Beispiel „Extra-Dienst eintragen“).
Freigegebene Entwürfe (Brainstorm 20.11.): `docs/archiv/specs/2026-11-20-p9f2b-entwuerfe/`
`leitung-heute-v2.html`, `familie-v1.html`, `dialog-v1.html` (Emojis dort sind Platzhalter für die
eigenen Icons). Die Blöcke 1–4 bauen ihre neuen Teile in diese Struktur ein (siehe jeweils „Ort“).

### 0b.1 Gemeinsamer Kopf (beide Seiten, alle Reiter)
- Statt des großen Bildes ein schmales Band (ca. 90–110 px hoch, gleiche Bildwelt, Hell/Dunkel) mit
  Titel (Serif), Untertitel (ein Satz, z. B. „4 Dinge warten auf euch · Plan bis 9. Jänner“) und rechts
  kleinen Fakten-Chips (Leitung: „15 Minis +2 neu“, „3 Teams“, „8 Wochen geplant“, Icon-Knopf „Plan
  drucken“). Darunter der `Umschalter` wie bisher.

### 0b.2 Leitung `/leitung/minis`, Reiter „Heute“
- Ab ca. 1024 px Inhaltsbreite zwei Spalten (≈ 1,35 : 1), darunter eine Spalte.
- **Links „Bitte erledigen · n“**: wie bisher alle Sachen, aber je Sache eine kompakte Zeile
  (Datumsmarke 40 px, Titel + Status-Chip in einer Zeile, Meta eine Zeile, Knöpfe rechts). Am Handy
  stehen die Knöpfe unter dem Text; nach 3 Sachen „+ n weitere“ zum Aufklappen.
- **Rechts oben „Diese Woche“**: Zeitraum, Team, Namensmarken, Obermini mit ★ (Bildschirmleser: „Obermini“).
- **Rechts darunter „Demnächst“** (ersetzt „Die nächsten Wochen“ und „Extra-Dienste & Proben“): eine
  Zeitleiste der nächsten ca. 3 Wochen, gruppiert nach Dienstwoche („Woche 22.–28. Nov · Team 1“). Je
  Zeile: Tag, Icon der Art (Gottesdienst, Hochzeit, Taufe, Begräbnis, Andacht, Sonstiges, Probe,
  Mini-Stunde), Titel · Uhrzeit, Stand-Chip (Gottesdienst: „6 Minis“/Hinweis; Extra: „0 von 2“;
  Probe: „2 kommen“; abgesagt: Chip „abgesagt“). Klick auf eine Zeile öffnet einen Dialog (mittel) mit
  den Details und Aktionen: Dienstwoche → Wochenansicht wie bisher aufgeklappt; Extra-Dienst → Stand,
  bestätigte/gemeldete Minis, „Bearbeiten“, „Absagen“/„Absage zurücknehmen“; Probe → „Wer kommt?“,
  „Bearbeiten“, „Absagen“. Oben rechts „+ Neu“ (Menü: „Extra-Dienst eintragen“, „Probe oder
  Mini-Stunde ansetzen“). Unten „Ganzen Plan ansehen →“ (Reiter „Plan“).
- Die Karte „Auf einen Blick“ entfällt (Zahlen sind Chips im Kopf).
- Reiter „Plan“, „Neuer Plan“, „Minis“: nur der neue Kopf; Inhalte bleiben (Block 2–4 ergänzen dort).

### 0b.3 Familie `/minis`, Reiter „Meine Wochen“
- Ab ca. 1024 px zwei Spalten, sonst eine (Reihenfolge am Handy: Bitte antworten, Nächste Dienstwoche,
  Meine Minis, Danach, Gesucht-Hinweis).
- **Links „Bitte antworten · n“**: alles, was eine Antwort der Familie braucht, nach Datum:
  Proben/Mini-Stunden ohne Antwort („Kommt“/„Kommt nicht“ direkt in der Zeile), Einteilungen durch die
  Leitung mit „Passt“/„Geht nicht“ (P9f2a F7), später die Ferien-Abfrage (Block 2). Beantwortete Proben
  verschwinden hier und stehen bei „Danach“ bzw. im Verlauf. Leer → Abschnitt fehlt.
- **Links „Nächste Dienstwoche“** (bisherige Heldenkarte, kompakter): Zeitraum, „in 2 Tagen“, Team,
  Gottesdienste mit „… kann nicht“, Platz für die Karte „Vor dem Dienst“ (Block 1), Knopf „In meinen
  Kalender“. Mehrere Kinder: das Kind, das zuerst dran ist; weitere Kinder darunter eingeklappt.
- **Rechts „Meine Minis“**: je Kind eine Zeile (Avatar, Name, „Team 1 · seit Sept. 2023 · 24 Dienste“,
  ⋯-Menü „Weitere Aktionen: Elias“) mit kleinen Chips, die Dialoge öffnen: „Wann Elias nicht kann“ (seit P9f2c „Abwesenheiten von Elias“, Chip „1 Abwesenheit“ bzw. „Abwesenheit eintragen“; bisher „Mehr“ – Zeiträume,
  Dialog mittel), „Verlauf“ (Block 4, umgesetzt als Unterseite `/minis/verlauf/[kind]` statt Dialog;
  bis dahin „Vergangene Wochen“ als Dialog), später „Gewand 140“
  (Block 1). ⋯-Menü: „Kann nicht eintragen“, später „Hört auf“ (Block 3), „Dankesblatt“.
  Beim eigenen Konto eines Jugendlichen heißt der Bereich „Mein Dienst“ (Chip „Mein Gewand“,
  Menüpunkt „Ich höre auf“).
- **Rechts „Danach“**: kompakte Liste der weiteren eigenen Wochen und bestätigten Extra-Dienste/Proben
  mit „Kommt“ (eine Zeile je Termin, Chip „in 3 Wo.“/„alle“), Link „Ganzer Plan →“.
- **Rechts „Gesucht“-Hinweis**: „3× werden Minis gesucht“ + Kurzliste + „Ansehen“ → Reiter „Gesucht“
  (ersetzt den Abschnitt „Vertretung gesucht“ auf „Meine Wochen“). Nichts gesucht → fehlt.
- Abschnitt „Mehr“ entfällt (Inhalte über „Meine Minis“).

### 0b.4 Dialoge
- Die Dialog-Komponente(n) bekommen eine feste Größe: `klein` (bis 440 px: Rückfragen), `mittel` (bis
  640 px: kurze Formulare, Listen), `gross` (bis 880 px: lange Formulare, ab ca. 760 px Breite zwei
  Spalten). Am Handy volle Breite, Knopfleiste unten fest, Inhalt scrollt dazwischen.
- Kopf: Icon in Kachel, Titel (Serif), ein Satz Erklärung, Schließen-Knopf; Fuß: „Abbrechen“ leise,
  Hauptknopf mit Verb.
- „Extra-Dienst eintragen/bearbeiten“ (`gross`): links „Was und wann“ (Arten als 5 Kacheln mit Icon in
  einer Reihe, am Handy 3+2; Datum + Uhrzeit nebeneinander; Ort + „Wie viele Minis?“ als Stepper −/+;
  Notiz mit Zähler), rechts „Gleich bestätigen“ (Liste ohne inneres Scrollen bei bis zu 5 Vorschlägen,
  Chip „seltener“/„im Schnitt“) und „Parte oder Anhang“ als Ablagefeld (Ziehen oder Auswählen, Name +
  Entfernen nach Auswahl) statt des Browser-Standardknopfs. „Probe ansetzen“ (`mittel`) im gleichen Stil.
- Alle vorhandenen Dialoge der Minis-Seiten einer Größe zuordnen.
- Test: E2E öffnet jeden Dialog der Minis-Seiten auf `handy` (390 px) und `pc` (1440 px) und prüft, dass
  kein Element seitlich übersteht (`scrollWidth <= clientWidth` für Dialog und Inhalt, kein Element
  rechts außerhalb des Dialogs).

## 1. Block 1 – Gewand und „Vor dem Dienst“

### 1.1 Gewandgröße
- `MiniMerkmale` bekommt `gewand?: number` (Länge in cm). Erlaubt: 100–180 in 5er-Schritten;
  fehlt der Wert: „nicht bekannt“.
  *Geändert P9f2c (Issue #145):* `gewand?: string`, Freitext (getrimmt, 1–10 Zeichen), weil Pfarren
  in cm („170“), Konfektion („M“) oder Nummern („2“) messen. Eingabe über das Auswahlfeld mit
  Vorschlägen in drei Gruppen (100–180 in 5er, XS–XXL, 1–6); passt ein Vorschlag ohne Groß/Klein,
  gilt seine Schreibweise („m“ → „M“). „Dieselbe Größe“ (unverändert speichern, „Erledigt“ =
  „Passt noch“) vergleicht ohne Groß/Klein und Leerzeichen. Vorschlag beim Erledigen: nächste Größe
  derselben Reihe (140 → 145, M → L, 2 → 3), sonst unverändert. Alte Zahlenwerte bleiben gültig.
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
- Auf `/minis`, Reiter „Meine Wochen“, in der Dienst-Karte: sichtbar ab dem Sonntag vor Beginn einer
  eigenen Dienstwoche bis zum Beginn ihres letzten Gottesdienstes (nicht auf der Startseite).
  Präzisiert 21.11. (Review Block 1, K1): Danach zeigt die Dienst-Karte „Geschafft“, die Karte
  „Vor dem Dienst“ ist weg. Es ist immer dieselbe Woche wie in der Dienst-Karte; eine Vertretung in
  einer fremden Woche zählt dafür nicht als eigene Woche. Wer alle Gottesdienste der Woche per
  bestätigter Vertretung abgegeben hat, bekommt die Karte nicht und steht nicht als Obermini darauf.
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
  *Umgesetzt (21.11.2026):* 2025/26 und 2026/27 vom BMB. 2027/28 war noch nicht veröffentlicht und fehlt
  bewusst; die Karte „Ferien“ warnt ab dem ersten Tag ohne Ferien („Ab … sind noch keine Ferien
  hinterlegt“), die Leitung ergänzt sie über „Ferien ergänzen“.
- Leitung sieht die Ferien beim Plan (`/leitung/minis`) und kann Zeiträume ändern, ergänzen (z. B.
  schulautonome Tage) oder entfernen. Gilt für die Pfarre (Demo-Zustand `minisFerien`), Zurücksetzen
  auf die hinterlegten Werte möglich.
- **Ferienwoche:** eine Dienstwoche (So–Sa), von deren 7 Tagen mindestens 4 in Ferien liegen.
  Anzeige im Plan/Entwurf als kleine Marke „Ferien“ an der Woche.

### 2.2 Abfrage an die Familien
- Liegen im Zeitraum des nächsten Plans (Entwurf bzw. `fruehesterStart` + Plan-Länge) Ferienwochen,
  zeigt `/leitung/minis` den Knopf „Familien nach Ferien fragen“. Dialog: betroffene Ferienwochen,
  Frist (Datum, Vorschlag heute + 7 Tage, mind. morgen, vor dem ersten Plan-Sonntag), „Fragen“ / „Abbrechen“.
  *Umgesetzt zusätzlich:* Gefragt wird auch nach jeder Woche, deren Sonntag oder einer ihrer
  Gottesdienste in den Ferien liegt (Ostern, Pfingsten, Christmette); die Antwort trägt dann nur die
  Ferientage dieser Woche ein. Sonntage vor bzw. nach Ferien von Mo bis Sa werden nicht gefragt.
  *Geändert P9f2c (Issue #145):* Auch eine volle Ferienwoche trägt nur ihre Ferientage ein (bei
  Mo–Sa-Ferien wie Semester also Mo–Sa, nicht mehr den Sonntag). Dafür stehen je Ferien zwei
  Häkchen „auch Sonntag davor (…)“ / „auch Sonntag danach (…)“ – der letzte Sonntag vor Ferienbeginn
  bzw. der erste nach Ferienende, nur wenn er nicht selbst in Ferien liegt, ab heute und mit
  Gottesdienst (`ferienSonntage`). Angehakt wird er eine eigene eintägige Abwesenheit mit
  `ausAbfrage`; die Antwort merkt `sonntage`. Ändern, „nirgends weg“ und Rückgängig wie bei den Wochen;
  Häkchen werden über genau gleiche Von/Bis-Tage erkannt.
- Zustand `minisFerienAbfrage = { id, wochen: string[] (Wochenbeginne), frist, gestartet, antworten: { familie, miniId, wochen: string[], am }[], nirgends: string[] (Familien) }`.
  Eine offene Abfrage zur Zeit; neue erst nach Frist oder „Abfrage beenden“.
- Familien: Glocken-Bitte ohne Namen („Bitte bis 27.11. sagen, in welchen Ferienwochen ihr weg seid.“)
  mit Pfad zur Karte; auf `/minis` Karte „Seid ihr in den Ferien weg?“ mit je Kind Häkchen je
  Ferienwoche („Weihnachtsferien · 2. Woche (28.12.–3.1.)“), „Speichern“ (Erfolgs-Knopf) und „Wir sind
  nirgends weg“ (gilt je Kind). Bis zur Frist änderbar; danach Karte weg, Zeiträume wie gewohnt bearbeitbar.
  *Umgesetzt:* Die Karte steht als Zeile in „Bitte antworten“ und öffnet einen Dialog; eine schon
  gegebene Antwort bleibt als Zeile mit „Ändern“ stehen.
- Antworten werden zu normalen Zeiträumen „kann nicht“ (seit P9f2c: Abwesenheiten; `zeitraumEintragen`, ganze Woche So–Sa) und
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
  allen Drehungen so gewählt (*Entscheidung 20.11.: nur Drehungen, also welches Team anfängt; der
  strenge Wechsel bleibt, keine Permutationen*), dass
  (1) die Spanne der Ferienwochen je Team im neuen Plan minimal ist und (2) bei Gleichstand Teams mit
  mehr `ferienBisher` (Durchschnitt der Mitglieder) weniger Ferienwochen bekommen; (3) sonst die bisherige
  Reihenfolge. Wochen „für alle“ zählen nicht.
- Weiches Kriterium: Ist ein Team in diesem Plan mit mehr als `ceil(ferienwochen / teams)` Ferienwochen
  belastet, bekommt es den Hinweis „Team 2 hat 3 von 4 Ferienwochen“ (neuer `WochenHinweis` bzw.
  Team-Hinweis im Entwurf). Verschieben von Hand bleibt wie bisher.

## 3. Block 3 – Abschied

### 3.1 Melden durch die Familie
- `/minis`: beim eigenen Kind im ⋯-Menü „Hört auf“ (eigenes Konto: „Ich höre auf“). Dialog: „Ab wann?“ (Datum, Standard heute, nicht in
  der Vergangenheit), Grund (freiwillig, max. 200 Zeichen, „Nur die Minis-Verantwortlichen sehen das.“),
  „Melden“ / „Abbrechen“. Danach beim Kind „Abschied gemeldet · wartet auf Bestätigung“ +
  „Zurückziehen“ (Erfolgs-Knopf).
- Meldet das Kind mit eigenem Konto selbst, bekommen die Eltern sofort eine Glocke ohne Namen
  (Entscheidung Block-3-Review, Frage an die Projektleitung im Rundgang).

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
  Umkehr. *Umgesetzt (Block-3-Review):* Vertretungen fallen nicht still weg, sondern kommen mit Vermerk
  „zurückgenommen“ ins Archiv (`minisVertretungenZurueck`, L15). Hatte der Ehemalige eine Übernahme
  zugesagt, ist der Dienst als neue Vertretung wieder gesucht, und die Familie bekommt eine Glocke.
  Der Grund wird bei der Entscheidung gelöscht (L16). Bestätigen nimmt das Kind auch aus den Teams
  eines offenen Entwurfs.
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

- Blöcke: 0 Seiten + Dialoge → 1 Gewand + Karte → 2 Ferien → 3 Abschied → 4 Verlauf; je Block ein Umsetzungsschritt (TDD),
  Block-Review, Fix-Runde; am Ende Gesamt-Review, Nachkontrolle, Brave-Rundgang mit der Projektleitung.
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
