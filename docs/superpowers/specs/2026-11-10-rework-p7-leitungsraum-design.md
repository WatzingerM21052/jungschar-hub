# Rework 2.0, P7: Leitungsraum

**Stand:** 10. November 2026 · **Grundlage:** Brief §6.2, §6.3, §7; Audit §9 (Phase 3, erste Seitengruppe); P5 (`aufgabenJetzt`). Brainstorming am 10.11. mit Mockups im Browser (`.superpowers/brainstorm/357-1794336590/`). Gewählt wurden Layout A „Arbeit links, Woche rechts“ und für die Aufgaben-Karte eine Mischung aus „Zahl + Pillen“ und „Als Nächstes daneben“. Der Projektinitiator hat ausdrücklich keine breite, platzraubende Liste gewünscht.

## 1. Ziel

Der Leitungsraum wird ein dichtes, ruhiges Arbeits-Dashboard ohne große Deko (Brief §6.3). Inhalte und Rechte bleiben unverändert, es ändern sich nur Anordnung und Darstellung.

## 2. Aufbau

### 2.1 PC (ab 960 px)

- **Kopf** wie heute: Titel „Leitungsraum“ mit ⓘ, darunter Gruppe und Alter.
- **Raster mit zwei Spalten**, links etwa 60 %, rechts etwa 40 %, mit Mindestbreiten und ohne starre Spaltenzahl. Unter etwa 1100 px Inhaltsbreite darf die Woche unter die linke Spalte rutschen (Brief §7: keine Brüche bei Zwischengrößen).
- **Links oben stehen zwei Karten nebeneinander:**
  - **Bitte erledigen** (breiter):
    - Links groß die Zahl der offenen Aufgaben, darunter „offen · {n} dringend“. Der Dringend-Teil erscheint nur, wenn n > 0 ist.
    - Rechts die Aufgaben als **Pillen**: dringende zuerst und gelb (Hinweisfarbe mit Punkt), die anderen neutral. Jede Pille ist ein Link zum Ziel, mindestens 44 px hoch, mit Text `kurz ?? text`.
    - Höchstens 6 Pillen sind sichtbar. Ab 7 steht dort „+ {n} weitere“ als Knopf (`aria-expanded`). Er klappt die restlichen Pillen in der Karte auf, ohne Overlay.
    - Ohne Aufgaben steht dort „Alles erledigt“ mit einem ruhigen Häkchen-Icon, ohne Zahl.
  - **Als Nächstes** (schmaler): der nächste Termin aus `termineDerWoche` bzw. der nächste kommende Termin der eigenen Gruppen. Darin Tag, Uhrzeit, Titel und Ort, das Ganze ist ein Link in den Kalender. Leerzustand „Diese Woche nichts geplant“.
- **Darunter die Bereiche** als Kacheln im Raster mit zwei Spalten: Icon, Titel und eine Zeile Stand wie heute, die Schnell-Links bleiben als kleine Links unter der Kachel.
  - Bei einer GL zugleich Elternteil (`kontoSicht().elternKonto`) gibt es zusätzlich die Kachel **„Meine Kinder“**. Ihre Zeile zeigt die Vornamen und die Zahl der offenen Aufgaben aus `elternAufgabenDerLeitung`, z. B. „Ben · 1 offen“ oder „Ben · alles erledigt“. Sie verlinkt auf `/mehr/kinder`.
  - Der bisherige Abschnitt „Meine Kinder“ mit der Liste und dem Link „Alle Infos zu deinen Kindern“ entfällt.
- **Rechts stehen die nächsten 7 Tage** als schlanke Agenda, nach Tagen gruppiert, je Termin Uhrzeit, Titel und die Gruppenfarbe als Rand. Die Spalte klebt (`position: sticky`) unter der Kopfleiste, mit eigener Höchsthöhe und Scrollen. Leerzustand wie heute.

### 2.2 Handy (unter 960 px)

Einspaltig in dieser Reihenfolge: Bitte erledigen (Zahl oben, Pillen darunter), Als Nächstes, Bereiche (eine Spalte), die nächsten 7 Tage. Kein seitliches Scrollen bei 390 px.

## 3. Daten

- Die Aufgaben kommen unverändert aus `leitungsraumAufgaben(heute)`, die Kinder-Aufgaben aus `elternAufgabenDerLeitung(heute)` (`lib/demo/aufgabenJetzt.svelte.ts`, nur lesen).
- `lib/leitung.ts`: Der Typ `Aufgabe` bekommt ein optionales `kurz: string`, das `aufgaben()` je ID setzt. Beispiele: „Anmeldung bestätigen“, „Wechsel-Anfrage“, „Anwesenheit · 3 Stunden“, „Fundstück übergeben“, „Mini-Dienst frei“, „Tausch bestätigen“, „Löschanfrage“. Die Anzahl gehört dazu, wo sie wichtig ist. `text` bleibt unverändert, Glocke und Tests nutzen ihn weiter. Die erste Zahl in `text` bleibt die Anzahl (P5).
- Keine neuen Daten, keine neuen Rechte.

## 4. Abgrenzung

- Startseite (`routes/+page.svelte`), `BottomSheet`, `Landschaft` und `neuigkeiten` gehören zu P6 (Fable) und werden nicht angefasst. `aufgabenJetzt.svelte.ts` wird nicht geändert.
- Andere Leitungsseiten (`/leitung/*`) bleiben unverändert.

## 5. Tests

- **Komponente** `AufgabenKarte.svelte` (neu, in `lib/components/leitung/` oder neben der Route): Zahl, Dringend-Text in Einzahl und Mehrzahl, Reihenfolge der Pillen, `kurz` vor `text`, „+ n weitere“ ab 7 samt Aufklappen und `aria-expanded`, „Alles erledigt“.
- **Unit:** `leitung.spec.ts` prüft `kurz` je Aufgaben-ID, die bestehenden `toEqual`-Erwartungen werden ergänzt.
- **E2E** (`leitung.e2e.ts`, `doppelrolle`-Tests): PC mit zwei Spalten und klebender Woche, 390 px ohne seitliches Scrollen, Katrin mit der Kachel „Meine Kinder“, Sarah ohne sie. Bestehende Erwartungen an die alte Liste werden angepasst, Pillen und Links funktionieren gleich.

## 6. Regeln

Wie in allen Paketen: Deutsch, 44-px-Ziele, kein `transform` bei Hover/Active, Status nie nur über Farbe (Punkt und Wort „dringend“), Icons aus `lib/icons.ts`, „wird protokolliert“ nirgends, Testdaten relativ zum Stichtag.
