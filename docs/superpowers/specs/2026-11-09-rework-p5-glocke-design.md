# Rework 2.0, P5: Glocke (Benachrichtigungen)

**Stand:** 9. November 2026 · **Grundlage:** Brief §5.3, Auftrag „Benachrichtigungen zentral über die Glocke“, Rework-Audit §6 (R3, R5, R6) und §7.1 (Filter der Glocke), P4-Spezifikation (Profilmenü, Bottom Sheet). Im Brainstorming vom 9.11. gab es 5 Fragen. Abweichungen von der Empfehlung stehen bei den Entscheidungen.

## 1. Entscheidungen

1. **Inhalt: Neues und Aufgaben.** In der Glocke stehen Meldungen über Neues (neue Info, Termin abgesagt, Tauschanfrage, Anmeldung bestätigt, Anfrage beantwortet oder neu) und neu hinzugekommene Aufgaben aus „Bitte erledigen“. Jede Aufgabe kommt einmal als Meldung, die man als gelesen abhaken kann. Die Aufgabe selbst bleibt auf der Startseite, bis sie erledigt ist.
2. **Filter: Chips „Alle“ und „Ungelesen“, dazu ein Auswahlfeld „Art“** (abweichend von der Empfehlung, die nur „Aufgaben“ als dritten Chip vorsah). Das Auswahlfeld zeigt nur die Arten, die für das Konto vorkommen.
3. **Nur ein Punkt an der Glocke, keine Zahl** (abweichend von der Empfehlung). Der Punkt ist dezent und erscheint, sobald es Ungelesenes gibt.
4. **Live-Meldungen** bei den wichtigsten Aktionen, dazu vorbereitete Beispielmeldungen, damit die Liste nicht leer startet. Mit „Ansicht wechseln“ sieht man das Ergebnis sofort. Vorbereitet sind nur zwei Meldungen, die zum Startzustand passen (Umsetzung 10.11.): „Anmeldung zum Jungscharlager 2027 ist offen“ (Familie Berger) und „Der Dienstplan der Minis ist online“ (Familie Berger, Sophie, Elias).
5. **Aufbewahrung 30 Tage.** Ältere Meldungen verschwinden, ob gelesen oder nicht. Aufgaben-Meldungen verschwinden zusätzlich, sobald die Aufgabe erledigt ist.
6. **Datenmodell als Mischform:** gespeicherte Meldungen für Neues, abgeleitete Meldungen für Aufgaben, Gelesen je Konto (§4).

## 2. Glocke in der Kopfleiste

- Ein Icon-Knopf mit 44 × 44 px links neben dem Profilbild, am Handy und am PC (`Kopfleiste.svelte`). Das Icon ist Lucide `bell` in `lib/icons.ts`.
- Bei Ungelesenem sitzt rechts oben ein Punkt mit 8–10 px in der Akzentfarbe, mit Ring in der Kopfleistenfarbe. Er hat kein Pulsieren und keine Animation.
- `aria-label` ist „Benachrichtigungen“, bei Ungelesenem „Benachrichtigungen, ungelesene vorhanden“. Dazu kommen `aria-haspopup="dialog"`, `aria-expanded` und `aria-controls`, wenn offen.
- Kein Zähler an Navigationspunkten, nirgends (R5). Zähler als Inhalt (z. B. „Anmeldeliste (n)“) bleiben erlaubt.
- Glocke und Profilmenü schließen sich gegenseitig: Öffnet man das eine, geht das andere zu.

## 3. Panel

### 3.1 Form

- **PC (ab 960 px):** Panel unter der Glocke, rechtsbündig, etwa 380 px breit, höchstens `100dvh − 80px` hoch, die Liste scrollt intern. Semantik: nicht-modaler Bereich mit `role="dialog"` und `aria-label="Benachrichtigungen"`, weil er Filter und Links enthält (kein `role="menu"`). Schließen per Esc (Fokus zurück auf die Glocke), Klick daneben, zweitem Klick auf die Glocke, Tab aus dem Panel und Routenwechsel. Die Lehren aus dem P4-Review gelten (zweiter Klick schließt, Link zur aktuellen Seite schließt, nur die Instanz der passenden Breite rendert).
- **Handy:** Bottom Sheet wie das Profilmenü (`<dialog>`, höchstens 85 dvh, Griff, Wischen, Hintergrund, Esc). Wo es geht, wird das Sheet aus P4 wiederverwendet bzw. gemeinsam ausgelagert, statt es zu kopieren.
- Fokus beim Öffnen: auf die Überschrift des Panels (`tabindex="-1"`), damit Screenreader den Titel hören.

### 3.2 Inhalt

1. **Kopf:** Überschrift „Benachrichtigungen“, rechts der Textknopf „Alle als gelesen markieren“. Er ist deaktiviert, wenn nichts ungelesen ist.
2. **Filter:** Chips „Alle“ und „Ungelesen“ (Umschalter, 44 px), daneben das Auswahlfeld „Art“ mit „Alle Arten“ und den vorkommenden Arten aus `artenFuer()`. Kommt nur eine Art vor, entfällt das Auswahlfeld. Die Filterwahl gilt nur, solange das Panel offen ist.
3. **Liste,** neueste zuerst. Jede Zeile ist ein Link (mindestens 44 px):
   - Art-Icon, Text (eine bis zwei Zeilen) und relative Zeit („gerade eben“, „vor 2 Std.“, „gestern“, sonst „Mo., 3. Nov.“).
   - Ungelesen: Punkt links und kräftigere Schrift. Für Screenreader steht „ungelesen“ als versteckter Text vorne.
   - Ein Klick markiert als gelesen, führt zum Ziel-Pfad und schließt das Panel.
4. **Leerzustände:** „Gerade nichts Neues.“ (keine Meldungen) bzw. „Alles gelesen.“ (Filter „Ungelesen“ ohne Treffer).

### 3.3 Arten

| Art | Icon | Beispiele | Für wen |
|---|---|---|---|
| Aufgaben | `clipboard-check` o. ä. | Notfallkarte prüfen, Mini-Dienst zusagen, Anwesenheit eintragen | alle, aus „Bitte erledigen“ bzw. Leitungsraum |
| Infos | `megaphone` o. ä. | Neue Info der Füchse | nur Eltern-Konten (auch GL zugleich Elternteil); Jugendliche und Mitglieder haben keine Infos-Seite |
| Termine & Aktionen | `calendar-days` | Gruppenstunde am Fr. abgesagt, Anmeldung zum Lager bestätigt | Familien, Jugendliche, Mitglieder |
| Minis | Minis-Icon aus P3 | Tauschanfrage von Lena für So., 16. Nov. | Minis und Minis-Verantwortliche |
| Anfragen | `inbox` o. ä. | Neue Beitrittsanfrage, Löschanfrage bestätigt | Leitung, Verantwortliche, Admin |

Die endgültigen Icons wählt der Plan aus Lucide, jedes nur einmal (Dubletten-Test wie in P3/P4).

## 4. Daten

### 4.1 Modell (`lib/meldungen.ts`, reine Funktionen)

```ts
type MeldungsArt = 'aufgabe' | 'info' | 'termin' | 'minis' | 'anfrage';
type Meldung = {
	id: string;          // stabil, z. B. `info:<infoId>` oder `aufgabe:<aufgabenId>`
	art: MeldungsArt;
	text: string;
	pfad: string;        // Ziel in der App
	zeit: string;        // ISO-Zeitpunkt
	an: string[];        // Konto-IDs der Empfänger (nur gespeicherte Meldungen)
};
```

- **Gespeichert:** `demo.meldungen: Meldung[]` mit vorbereiteten Beispielen relativ zum echten Datum (R6) und den Live-Meldungen.
- **Abgeleitet:** Aufgaben-Meldungen entstehen aus denselben Funktionen wie „Bitte erledigen“ (`lib/aufgaben.ts`) bzw. die Leitungsraum-Aufgaben. Die ID ist `aufgabe:<Aufgaben-ID>`. Als Zeit gilt der Zeitpunkt, ab dem die Aufgabe besteht, wo er bekannt ist, sonst der Tagesbeginn von heute. Eine erledigte Aufgabe erzeugt keine Meldung mehr.
- **Gelesen je Konto:** `demo.gelesenJe: Record<KontoId, string[]>` mit Meldungs-IDs. Das löst R3: Die bisherige globale `demo.gelesen` (Infos) zieht hierher um. Eine geöffnete Info gilt im Konto auch auf der Infos-Seite als gelesen und umgekehrt (eine Quelle).
- **Funktionen:**
  - `meldungenFuer(kontoId, zustand, heute)` führt gespeicherte und abgeleitete Meldungen zusammen, entfernt alles älter als 30 Tage und sortiert neueste zuerst.
  - `ungelesen(meldungen, gelesen)`, `artenFuer(meldungen)`, `relativeZeit(zeit, jetzt)`.
  - Zustand ändern: `meldungGelesen(id)` und `alleGelesen()` für das angemeldete Konto.

### 4.2 Live-Auslöser

An die bestehenden Aktionen angehängt, Empfänger nach denselben Regeln wie die Sichtbarkeit:

| Aktion | Meldung | An |
|---|---|---|
| `infoSenden` / `infoZurueckziehen` | kein eigener Auslöser: Info-Meldungen werden aus `demo.infos` abgeleitet (wie heute „Neue Info … lesen“), Art `info`, Zeit = Sendezeit | Familien der Gruppe (wie bisher) |
| `terminAbsagen` | „{Termin} am {Tag} abgesagt“ → Kalender | Konten, die den Termin sehen |
| `terminLoeschen` | entfernt Meldungen zu diesem Termin | – |
| `anmeldungBestaetigen` / `anmeldungAblehnen` (Anmeldung zu einer Gruppe) | „Anmeldung von {Vorname} für die {Gruppe} bestätigt“ bzw. „… wurde nicht angenommen“ → Meine Kinder | anmeldendes Konto |
| `loeschanfrageBestaetigen` / `loeschanfrageAblehnen` | „Deine Löschanfrage für {Vorname} wurde bestätigt/abgelehnt“ → Meine Kinder | antragstellendes Konto |

Nicht umgesetzt (Umsetzung 10.11.): keine Tausch-Meldung, weil eine Tauschanfrage keinen angefragten Mini hat (offenes Gesuch in der Tauschbörse); keine gespeicherte Auflösungs-Meldung, weil der Admin die Auflösung schon als abgeleitete Aufgabe in der Glocke hat. Infos tragen die Absender-ID (`vonId`), eigene Infos erzeugen keine Meldung.

Der Plan prüft jeden Auslöser gegen den Code und ergänzt die genaue Empfänger-Ermittlung. Wer die Aktion auslöst, bekommt keine Meldung darüber, auch wenn er sonst Empfänger wäre (z. B. die Leitung schickt eine Info und ist zugleich Elternteil der Gruppe).

### 4.3 Datensparsamkeit

- Keine Gesundheitsdaten, keine Allergien, keine Notfalldaten in Meldungstexten. Kinder nur mit Vornamen und nur gegenüber der eigenen Familie bzw. der zuständigen Leitung.
- Meldungen verlinken auf den Inhalt und wiederholen ihn nicht (Brief: Benachrichtigungen verlinken statt einzubetten).
- „wird protokolliert“ steht nirgends.
- Neuer Eintrag in `docs/datenschutz-pruefliste.md` (Kommunikation): Glocke, Inhalte, 30 Tage, Gelesen je Konto, keine Push- oder Mail-Benachrichtigung in der Testversion.

## 5. Nicht in P5

- Push- und Mail-Benachrichtigungen (die Schalter in `/einstellungen` bleiben ohne Wirkung, wie bisher).
- Einstellungen, welche Arten man bekommt.
- Meldungen einzeln löschen.
- Echte Zustellung je Konto über das Backend (#38).

## 6. Tests

- **Unit (`meldungen.spec.ts`):** je Rolle die richtigen Meldungen, die 30-Tage-Grenze, Gelesen je Konto (Kontowechsel ändert den Stand), erledigte Aufgabe erzeugt keine Meldung, Live-Auslöser mit Empfängern, keine Meldung an sich selbst, `relativeZeit`.
- **Komponenten:** Glocke mit und ohne Punkt samt `aria-label`; Panel mit Filtern, Art-Auswahl nur bei mehreren Arten, „Alle als gelesen“, Klick markiert gelesen; Esc, zweiter Klick, Klick daneben, Fokus; Glocke und Profilmenü schließen sich gegenseitig.
- **E2E:** Die Leitung schickt eine Info, nach „Ansicht wechseln“ zum Elternteil hat die Glocke einen Punkt. Die Meldung führt zur Info, danach ist der Punkt weg (sofern sonst nichts ungelesen ist). Handy-Sheet mit 390 px ohne seitliches Scrollen. Kein Navigationspunkt trägt einen Zähler. Alle Daten richten sich nach dem echten Datum (R6).
