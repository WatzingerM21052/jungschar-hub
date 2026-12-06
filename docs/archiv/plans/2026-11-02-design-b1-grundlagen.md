# Design-Runde B1: Grundlagen. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. **Sparmodus:** EIN Umsetzer (Opus, Design-Arbeit) für Task 1 und Task 2 nacheinander, mit Commit nach jedem Task. Danach EIN Review (Opus). Task 3 (Doku) macht der Controller. Bei Sitzungslimit: Umsetzer per SendMessage fortsetzen, sein Stand liegt im Arbeitsbaum bzw. in Commits. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Die Spezifikation `docs/archiv/specs/2026-11-02-design-runde-b1-grundlagen-design.md` umsetzen. Sie ist verbindlich.

**Architecture:**
- **Tokens:** Alle neuen bzw. umbenannten Tokens kommen in `apps/web/src/lib/design/tokens.css`. Umbenennungen werden in einem Schritt durchgezogen; alte Namen nur dann kurz als Alias behalten, wenn es den Diff deutlich kleiner macht, und am Ende entfernen.
- **Komponenten und Seiten** verwenden danach nur Tokens.
- **Gruppenfarben:** Die Zuordnung Gruppe → Token kommt in eine kleine Funktion, z. B. `gruppenFarbe(id)` in `lib/demo/gruppenNamen.svelte.ts` oder einer eigenen Datei, getestet. Terminzeile, Kalender, Marken und Legende nutzen dieselbe Funktion.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright.

## Global Constraints

- **Aus dem Plan Paket 5b:** Es gelten die Global Constraints aus `docs/archiv/plans/2026-10-23-gruppen-kinder-paket-5b-verwaltung.md`, Abschnitt „## Global Constraints“. Er regelt:
  - Importe
  - Design-Regeln
  - E2E unabhängig vom echten Datum
  - nur explizite Pfade stagen, nicht pushen, kein Amend
  - RAM knapp, nur betroffene Playwright-Dateien
- **Branch** `feat/design-b1-grundlagen` (legt der Controller von `main` an).
- **Commit-Trailer:** wie in der jeweiligen Sitzung vorgegeben, mindestens:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  ```
- **Gestaltung:**
  - Keine hüpfenden Knöpfe (kein `transform` bei Hover oder Active).
  - Touch-Ziele mindestens 44 px.
  - „wird protokolliert“ erscheint nirgends in der Oberfläche (Entscheidung 17.10.).
  - Grundsatz vom 1.11.: kompakt und bildhaft (siehe `docs/archiv/verlauf/design-runde.md`, D2b).
- **Keine inhaltlichen Änderungen**, nur Optik und Tokens. Texte bleiben, außer der entfallenden Überzeile im Seitenkopf und dem neuen Rücklink „← Gruppe {Name}“ im Stammblatt.
- **Playwright lokal:** Port 4173 kann belegt sein. Dann eine eigene Config mit Port 4174 außerhalb des Repos nutzen (Vorlage: `webServer.command` `npm run build && npm run preview -- --host 127.0.0.1 --port 4174 --strictPort`, `cwd` `apps/web`, `testDir` `apps/web/src`, `baseURL` 4174). Eigene Vorschau direkt per `node node_modules/vite/bin/vite.js preview` (bzw. `../../node_modules/...`) starten und selbst stoppen. Keine fremden Prozesse beenden. Der Arbeitsspeicher ist knapp, also nicht mehrere Vorschauen gleichzeitig.

---

### Task 1: Tokens und Bausteine

**Files (voraussichtlich):**
- `apps/web/src/lib/design/tokens.css`
- alle Komponenten in `apps/web/src/lib/components/**` (Radien, Abstände, Schriftgrößen, Status-Farben, Knöpfe)
- `apps/web/src/lib/components/Knopf.svelte` (Hover/Aktiv)
- `apps/web/src/lib/components/Bestaetigung.svelte` (Knopfhöhe)
- `apps/web/src/lib/components/Feld.svelte` (44 px)
- `apps/web/src/lib/components/SeitenKopf.svelte` (Überzeile weg bzw. optional)
- Gruppenfarben-Funktion plus Spec
- `TerminZeile.svelte`

- [ ] Step 1: Tokens anlegen bzw. umbenennen (Spez. §1–§4). Gruppenfarben-Funktion testgetrieben (jede bekannte Gruppe, unbekannte → `--gruppe-sonst`, Füchse ≠ Kind-1).
- [ ] Step 2: Alle Bausteine in `lib/components/**` auf Tokens umstellen: Radien, Abstände, Schriftstufen, Status-Farben, `--navigation-leise`, Weiß → Rollen-Token.
- [ ] Step 3: Knöpfe vereinheitlichen (44 px, Hover/Aktiv je Variante), Felder 44 px.
- [ ] Step 4: `grep`-Check (Spez. „Tests“) im Report dokumentieren. check, lint, server, client grün. **Commit** „Design-Runde B1, Task 1: Tokens und Bausteine“.

### Task 2: Seiten, Seitenkopf, Kalender, Sichtprüfung

**Files (voraussichtlich):**
- alle `apps/web/src/routes/**/+page.svelte` und `+layout.svelte` mit eigenen Styles
- `routes/leitung/+layout.svelte` (Rücklink)
- Stammblatt-Route (Rücklink „← Gruppe {Name}“)
- `routes/kalender/+page.svelte` (Monatsraster-Farben über die Gruppenfarben-Funktion)
- Avatarfarben in `lib/demo/konten.ts`
- Kinderfarben (`--farbe-kind-*`)

- [ ] Step 1: Seiten auf Tokens umstellen (wie Task 1), Kalender und Liste mit derselben Gruppenfarbe, Avatar- und Kinderfarben nach Spez. §1.
- [ ] Step 2: Seitenkopf: Überzeile auf Unterseiten weg, Rücklink im Stammblatt „← Gruppe {Name}“. Betroffene Tests anpassen und begründen.
- [ ] Step 3: Betroffene E2E einzeln laufen lassen (per `grep` auf Überzeile bzw. Rücklink finden, z. B. `leitung`, `verwaltung`, `protokoll`, `startseite`, `bereiche`).
- [ ] Step 4: Sichtprüfung vorher/nachher:
  - Handy 390 px und PC per Node-Playwright.
  - Seiten: Start, Kalender (Liste, Monat), Leitungsraum, Stammblatt, Verwaltung, Mehr, ein offener Dialog, eine Meldung.
  - Screenshots in den SDD-Ordner `.superpowers/sdd/2026-11-02-design-b1-grundlagen/`.
- [ ] Step 5: check, lint, server, client grün. **Commit** „Design-Runde B1, Task 2: Seiten, Seitenkopf, Gruppenfarben“.

### Task 3: Doku (Controller)

- `docs/archiv/verlauf/design-runde.md`: B1-Abschnitt.
- STAND §0.
- `docs/STAND.md` §3 „Wichtige Dateien“ bzw. Design-Zeile: Token-System nennen.

## Zustandsketten (Review)

| # | Prüfung | Erwartung |
|---|---|---|
| 1 | Füchse in Terminliste, Kalender-Monat, Legende | überall dieselbe Fuchs-Farbe, ≠ Lenas Kinderfarbe |
| 2 | Adler-Termin | eigene Farbe, nicht Akzent-Petrol |
| 3 | InfoBox „gut“, StatusChip „gut“, Foto-Zeile „gilt“ | dasselbe Grün |
| 4 | Dialog-Knöpfe, Hauptknöpfe in Planen/Infos/Abzeichen | 44 px, gleiche Optik, Hover sichtbar ohne Bewegung |
| 5 | Unterseite im Leitungsraum | nur Rücklink, keine doppelte Überzeile |
| 6 | Stammblatt Lena (Leitung) | Rücklink „← Gruppe Füchse“ führt zur Gruppe |
| 7 | Admin Johanna | Avatar nicht rot |
| 8 | `grep` nach Hex-Grün/Rot und Radien | nur Tokens (Ausnahmen begründet) |
