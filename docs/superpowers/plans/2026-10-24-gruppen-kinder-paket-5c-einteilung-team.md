# Gruppen und Kinder verwalten · Paket 5c: Eingeteilte GL arbeiten mit, Vorlauf, Testdaten

> **For agentic workers:** Ein Umsetzer, danach ein Review. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Folgepaket zu 5b, nach den Entscheidungen des Projektinitiators vom 24.10.2026.
- **Eingeteilte GL arbeiten im Team mit.** Wer für eine Aktion eingeteilt ist, darf bei deren Kindern während der Einteilung:
  - Vorschläge machen (Allergien, Erlaubnisse)
  - Abzeichen vergeben
  - den Hinweis für die Leitung schreiben
  - die Anwesenheit bei der Aktion abhaken

  Begründung des Initiators: Die GL arbeiten als Team zusammen, und am Lager muss z. B. eine neu bekannte Allergie sofort eingetragen werden können.
- **Bleibt bei der eigenen GL bzw. der Verwaltung** (Gruppenverwaltung, keine Teamarbeit bei der Aktion): Abzeichen entfernen, Herausnehmen, Wechsel, Einladungen, „nicht mehr dabei“, Stammblatt pflegen ohne Eltern-Konto, Papier-Erklärungen.
- **Vorlauf:** Eine Einteilung gilt schon einige Tage vor der Aktion, zur Vorbereitung und Planung. Beim Einteilen sind 0 bis 30 Tage wählbar, vorausgewählt sind 7.
- **Testdaten:** Mehr Kinder bekommen ein Eltern-Konto, damit der Admin nicht bei fast jedem Kind „Ohne Eltern-Konto einschalten…“ sieht.

## Global Constraints
- Es gelten alle Global Constraints aus `docs/superpowers/plans/2026-10-23-gruppen-kinder-paket-5b-verwaltung.md`. Im Repo nachlesen:
  - Importe
  - Protokoll vor dem Entfernen, nie Inhalt
  - jede Aktion prüft ihre Rolle selbst, mit einem Test für die falsche Rolle
  - Design-Regeln
  - E2E unabhängig vom echten Datum, Stichtage 13.10.–12.12.
  - nur explizite Pfade stagen, nicht pushen
  - Commit-Trailer mit `Claude-Session: https://claude.ai/code/session_011CkieMzZvhQsUkXPa5zmZx`
- Eingeschränkte Rechte (`glRechtFehlt`) gelten auch für eingeteilte GL. Eine GL ohne Recht `abzeichen` vergibt auch bei der Aktion keine Abzeichen.
- „Während der Einteilung“ heißt `von ≤ Stichtag ≤ bis`. `von` enthält den Vorlauf bereits.
- Die Sicht bleibt wie bisher: `darfKindSehen` mit der Einteilung, gesperrte Kinder nie.

## Task 1: Logik

**Files:**
- `src/lib/verwaltung/rechte.ts` (+ spec)
- `src/lib/demo/zustand.svelte.ts` (+ spec)
- `src/lib/demo/einteilungAktionen.svelte.ts` (+ spec)
- `src/lib/verwaltung/modell.ts` (falls nötig)
- `src/lib/demo/verwaltung.ts` (+ spec)

**Neue reine Regel** in `rechte.ts`:
- `teamDarfKind(person, kind, gruppen, einteilungen, stichtag): boolean`
- Gilt bei `leitetGruppeVon(person, kind, gruppen)`, oder wenn die Person am Stichtag für das Kind eingeteilt ist (`e.personId === person.id && e.kinder.includes(kind.id) && e.von <= stichtag && stichtag <= e.bis`).
- Gesperrte Kinder sind ausgeschlossen, außer für die Verwaltung.
- Verwaltung: immer `true`.

**Diese Aktionen nutzen `teamDarfKind` statt `leitetGruppeVon`:**
- `vorschlagMachen`
- `hinweisSetzen`
- `abzeichenVergeben`, je Kind
- die Anwesenheits-Aktionen für den Termin der Aktion (siehe unten)

Ein Stichtag kommt per Parameter. Fehlt er bei einer Funktion, wird er ergänzt und die Aufrufer werden angepasst. In Seiten kommt er aus `demoStichtag(tagSchluessel(new Date()))`.

**Unverändert, weiter nur eigene Gruppe oder Verwaltung:** `abzeichenEntfernen`, `einladungErneuern`, `ausGruppeNehmen`, `wechselVorschlagen`, `nichtMehrDabei`, `kindBearbeiten` (Leitungs-Weg), Papier-Aktionen.

**Anwesenheit bei der Aktion:**
- `anwesenheitUmschalten` und `alleAnwesend` haben heute keinen Gruppen-Bezug. Sie bekommen eine Prüfung:
  - Ist der Termin eine Aktion (`gruppe === 'aktion'` mit `fuer`), darf die Person nur Kinder abhaken, für die `teamDarfKind` gilt. Bei `alleAnwesend` werden die anderen übersprungen.
  - Bei Gruppenterminen darf sie wie bisher die Kinder ihrer Gruppe abhaken, also Verwaltung oder GL der Gruppe des Termins.
- Vorher prüfen, wie `Anwesenheit.svelte` und die Gruppenseite Termine und Kinder übergeben, damit nichts Bestehendes bricht.

**Vorlauf:**
- `einteilungAnlegen(personId, terminId, vorlaufTage = 7)` mit `vorlaufTage` als ganze Zahl von 0 bis 30. Sonst `null`.
- `von` = Starttag der Aktion minus `vorlaufTage` (`tagPlus` mit negativem Wert, oder eine Hilfsfunktion `tagMinus`).
- `einteilbareAktionen` bleibt.
- Tests:
  - Vorlauf 7: am Tag `von` sichtbar, am Tag davor nicht.
  - Vorlauf 0 wie bisher.
  - 31 bzw. −1 ergeben `null`.

**Testdaten:**
- Mindestens die Hälfte der aktiven Kinder in Füchse, Wichtel und Adler bekommt ein Eltern-Konto. Dafür neue Konten nach dem Muster `{ id: 'k-familie-<name>', name: 'Familie <Name>', art: 'eltern' }`, Geschwister teilen sich ein Konto.
- Ausnahmen:
  - Noah bleibt ohne Eltern-Konto (`ohneElternKonto`).
  - Kinder, deren fehlendes Konto Tests oder E2E bewusst nutzen, bleiben, wie sie sind. Mit `grep` prüfen.
- Die neuen Konten bekommen **keine** Knöpfe in der Test-Anmeldung.
- Zähler in Tests (Konten, Kinder ohne Eltern) mit `grep` prüfen, anpassen und im Commit begründen.
- Bekommen Kinder jetzt eine Einwilligung mit, dann eine plausible mit Datum vor dem 13.10.

**Tests:**
- Je erlaubter Aktion: Sarah (Wichtel), eingeteilt mit Vorlauf für eine Test-Aktion mit einem Füchse-Kind, klappt im Zeitraum, außerhalb nicht (Fehlwert, keine Änderung, kein Protokoll).
- Je weiter gesperrter Aktion (`abzeichenEntfernen`, `ausGruppeNehmen`): Die eingeteilte Sarah bekommt den Fehlwert.
- Mit eingeschränktem Recht `abzeichen` vergibt die eingeteilte Sarah nichts.

## Task 2: Oberfläche

**Files:**
- `src/lib/components/verwaltung/EinteilungAnlegen.svelte`
- `src/routes/leitung/gruppe/[kind]/+page.svelte`
- `src/routes/leitung/gruppe/+page.svelte` (Abschnitt „Für Aktionen eingeteilt“)
- Komponenten- und E2E-Tests

**Einteilen-Dialog:**
- Feld „Vorlauf in Tagen“ (Zahl 0–30, vorausgewählt 7), Prüfung über `pruefen`.
- Der Erklärsatz lautet: „{Name} sieht die Stammblätter dieser Kinder ab {Datum} bis zum Ende der Aktion.“ Das Datum ergibt sich aus Aktion und Vorlauf und aktualisiert sich bei Eingabe.

**Marken in „Leitung“:** „🗓 {Aktion} ({Datum der Aktion})“ bleibt. Der Vorlauf steht im Menü bzw. Erklärsatz, nicht in der Marke.

**Stammblatt eines Kindes aus der Einteilung:**
- Vorschlag machen, Hinweis bearbeiten und Abzeichen vergeben (falls es auf dem Stammblatt angeboten wird) sind sichtbar, wenn `teamDarfKind` gilt und das jeweilige Recht nicht fehlt.
- Abzeichen entfernen und das ⋯-Menü der Gruppenverwaltung bleiben unsichtbar.
- Oben ein kurzer Satz: „Du bist für {Aktion} eingeteilt und kannst bis {bis} mithelfen.“ Damit verstehen eingeteilte GL, was sie dürfen.

**Abschnitt „Für Aktionen eingeteilt“ (Gruppenseite):** Je Einteilung zusätzlich die Anwesenheit für den Aktionstermin (vorhandene `Anwesenheit`-Komponente wiederverwenden, mit den Kindern der Einteilung). Nur ab dem Starttag der Aktion, denn vorher gibt es nichts abzuhaken.

**Tests:**
- Komponententests mit festem Stichtag (`vi.useFakeTimers({ toFake: ['Date'] })`, wie `eingeteilt.svelte.spec.ts`):
  - Stammblatt als eingeteilte Sarah: Vorschlag und Hinweis sichtbar, Abzeichen entfernen nicht.
  - Dialog mit Vorlauf.
- E2E nur, wenn ohne Datumsabhängigkeit möglich (Admin teilt mit Vorlauf ein → Marke vorhanden). Sonst Komponententests.

## Task 3: Doku (Controller)
- **Prüfliste V22:** Vorlauf 0–30 Tage (Standard 7); Mitarbeit eingeteilter GL (Vorschläge, Hinweis, Abzeichen vergeben, Anwesenheit); was gesperrt bleibt.
- **STAND §0:**
  - Paket 5c ergänzen.
  - Für später: mehrere Jungscharen aus verschiedenen Orten (heute gibt es nur Gruppen einer Jungschar; Sicht und Teamarbeit dann je Jungschar trennen).

- [ ] Task 1 → Task 2 → Review → Fixes → PR, CI, Squash-Merge
