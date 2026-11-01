# Design-Runde D2: Fotos. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Ein Umsetzer (Opus) für Task 1 und Task 2 nacheinander, mit Commit nach jedem Task. Danach EIN Review. Task 3 (Doku) macht der Controller. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Die Spezifikation `docs/superpowers/specs/2026-11-01-design-runde-d2-fotos-design.md` umsetzen. Sie ist verbindlich, die Texte daraus werden wörtlich übernommen.

**Architecture:**
- **Reine Regeln** in `lib/verwaltung/fotos.ts` (neu): Punkte, Voraussetzungen, „was gilt“, Zusammenfassung, `darfInAlbum`, Übernahme alter Daten.
- **Datenmodell** in `lib/verwaltung/modell.ts`: `Einwilligung` bekommt die Foto-Seiten. `fotos`/`fotosSelbst` werden ersetzt oder abgeleitet; das entscheidet der Umsetzer und begründet es im Report. Wichtig ist, dass `letzterWiderruf`, Papier und `fotosErlaubt`-Aufrufer konsistent bleiben.
- **Aktionen:** Die bestehenden `einwilligen`/`widerrufen` in `zustand.svelte.ts` werden für Fotos durch eine Aktion `fotosSetzen(kindId, seite, punkte, stichtag)` ersetzt bzw. ergänzt. Papier läuft über `papierAktionen`.
- **Oberfläche:** ein neuer Dialog `FotosDialog.svelte` und eine Zusammenfassung `FotosZusammenfassung.svelte` (oder in bestehende Komponenten integriert), wiederverwendet in Familie und Leitung.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright.

## Global Constraints

- **Aus dem Plan Paket 5b:** Es gelten alle Global Constraints aus `docs/superpowers/plans/2026-10-23-gruppen-kinder-paket-5b-verwaltung.md`, Abschnitt „## Global Constraints“. Er regelt:
  - Importe
  - Protokoll vor dem Entfernen, nie Inhalt
  - jede Aktion prüft ihre Rolle selbst, mit einem Test für die falsche Rolle „ohne Änderung, ohne Protokoll“ und `stand()`-Vergleich
  - Design-Regeln
  - E2E unabhängig vom echten Datum (13.10.–12.12.)
  - nur explizite Pfade stagen, nicht pushen, kein Amend
  - RAM knapp, nur betroffene Playwright-Dateien
- **Branch** `feat/design-d2-fotos` (angelegt, Basis `main`).
- **Commit-Trailer:**
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_014ESq56QmpCYbJeKz2awGX3
  ```
- **Gestaltung:**
  - Keine hüpfenden Knöpfe.
  - Touch-Ziele mindestens 44 px.
  - Farben nur über Tokens.
  - Schalter als echte Checkboxen bzw. die bestehende `Schalter.svelte` mit Label.
  - „wird protokolliert“ erscheint nirgends in der Oberfläche (Entscheidung 17.10.).
- **Rechte:** Die Leitung ändert Foto-Zustimmungen nie direkt, nur über Papier (wie heute). Bei 14–17 ändert jede Seite nur ihre eigene.
- **Playwright lokal:** Port 4173 kann belegt sein. Dann `--config C:/Users/STEFA_~1/AppData/Local/Temp/claude/M--FunProjects/88412e58-2080-4afa-b746-db5c076da76b/scratchpad/pw4174.config.ts`. Eigene Vorschau per `node …/vite.js preview` starten, keine fremden Prozesse beenden.

---

### Task 1: Regeln, Datenmodell, Aktionen, Papier

**Files (voraussichtlich):**
- Create:
  - `apps/web/src/lib/verwaltung/fotos.ts`
  - `apps/web/src/lib/verwaltung/fotos.spec.ts`
- Modify:
  - `apps/web/src/lib/verwaltung/modell.ts`
  - `apps/web/src/lib/verwaltung/einwilligung.ts` (`fotosErlaubt` auf die neue Regel umstellen oder ersetzen)
  - `apps/web/src/lib/verwaltung/papier.ts`
  - `apps/web/src/lib/verwaltung/stammblatt.ts` (Erlaubnis `fotos` raus)
  - `apps/web/src/lib/demo/zustand.svelte.ts`
  - `apps/web/src/lib/demo/papierAktionen.svelte.ts`
  - `apps/web/src/lib/demo/verwaltung.ts` (Startdaten übernehmen)
  - `apps/web/src/lib/demo/galerie.ts` (Stufen)
  - jeweils mit Specs

**Interfaces (Vorschlag, Namen dürfen dem Umfeld angepasst werden, dann im Report nennen):**
```ts
export type FotoPunkt = 'F1' | 'F2' | 'F7' | 'F3' | 'F4' | 'F5' | 'F6';
export type FotoSeite = 'eltern' | 'selbst';
/** Wirksame Punkte für dieses Kind am Stichtag (Altersregel, Voraussetzungen, Widerrufe). */
export function fotosWirksam(kind: Kind, stichtag: string): Set<FotoPunkt>;
/** Punkte einer Seite um fehlende Voraussetzungen bereinigt. */
export function fotosBereinigt(punkte: Iterable<FotoPunkt>): Set<FotoPunkt>;
/** Zusammenfassung für die Oberfläche (Texte aus der Spezifikation §3). */
export function fotosZusammenfassung(wirksam: ReadonlySet<FotoPunkt>): string;
export type AlbumStufe = 'teilnehmende' | 'jungschar' | 'oeffentlich';
export function darfInAlbum(kind: Kind, stufe: AlbumStufe, stichtag: string): boolean;
```

- [x] Step 1: `fotos.ts` testgetrieben mit allen Fällen aus Spez. „Tests“ (Regel, Voraussetzungen, Widerruf, Übernahme, `darfInAlbum`).
- [x] Step 2: Datenmodell, Übernahme der Startdaten, `fotosErlaubt` und alle Aufrufer, Erlaubnis `fotos` entfernen. Bestehende Specs anpassen, jede Anpassung begründen.
- [x] Step 3: Aktion `fotosSetzen` (Rollen, Seite, Rückgängig-Umkehr, Protokoll) mit Tests inkl. falscher Rolle.
- [x] Step 4: Papier: Punkte beim Hochladen und Ersetzen, Zielseite wie `papierZielfeld`, Schutzregel nach Widerruf. Tests.
- [x] Step 5: Galerie-Stufen umstellen (Typ, Startdaten, Texte). Tests.
- [x] Step 6: check, lint, server grün. **Commit** „Design-Runde D2, Task 1: Foto-Regeln, Datenmodell, Papier, Galerie-Stufen“.

### Task 2: Oberfläche und E2E

**Files (voraussichtlich):**
- `apps/web/src/lib/components/meinkind/EinwilligungenRechte.svelte`, `EinwilligungKarte.svelte`, `ErlaubnisseBearbeiten.svelte`
- neue Komponenten für Dialog und Zusammenfassung
- `apps/web/src/lib/components/stammblatt/PapierHochladen.svelte`, `PapierNachweise.svelte`, Erlaubnis-Raster in der Leitung
- `apps/web/src/routes/leitung/gruppe/[kind]/+page.svelte`
- `apps/web/src/routes/einstellungen/+page.svelte`
- `apps/web/src/routes/galerie/+page.svelte`
- Tests: Client-Specs, neue E2E `apps/web/src/routes/fotos.e2e.ts`, betroffene bestehende E2E (`meinkind`, `papier`, `leitung`, `bereiche`, `startseite` per `grep` auf „Fotos“ bzw. „Kleingruppe“-Zähler finden)

- [x] Step 1: Komponententests rot, dann Dialog, Zusammenfassung, Einstellungen, Erlaubnisse ohne „Fotos“, Leitung, Papier-Formular, Galerie (grün).
- [x] Step 2: E2E nach Spez. „Tests“, einzeln laufen lassen. Betroffene bestehende E2E einzeln laufen lassen und anpassen (begründen).
- [x] Step 3: Sichtprüfung:
  - Handy 390 px und PC per Node-Playwright-Skript (`require('M:/FunProjects/JungscharHub/node_modules/playwright')`).
  - Ansichten: Dialog offen (Eltern, Sophie 15), Stammblatt-Zeile, Leitung, Einstellungen, Galerie, Papier-Formular.
  - Screenshots nach `.superpowers/sdd/2026-11-01-design-d2-fotos/`.
- [x] Step 4: check, lint, server, betroffene Client-Specs grün. **Commit** „Design-Runde D2, Task 2: Foto-Dialog, Stammblatt, Einstellungen, Galerie“.

### Task 3: Doku (Controller)

- Konzept 6.4 (F7, Zuordnung, Papier), 8.8 (drei Stufen).
- Prüfliste F2 (Stufen) und V4 (14–17 je Punkt) aktualisieren.
- Issue #44 als entschieden vermerken.
- STAND und Verlauf `docs/verlauf/design-runde.md`.

## Zustandsketten (Review)

| # | Kette | Erwartung |
|---|---|---|
| 1 | Eltern Berger wählen für Lena F1, F2, F3, F6 | gilt F1, F2, F3, F6; Zusammenfassung „Galerie, Pfarrblatt · mit Vorname“; Leitung sieht dasselbe |
| 2 | Eltern wählen F7 ohne F2 bzw. F6 ohne F3–F5 | wird bereinigt, nicht gespeichert |
| 3 | Eltern schalten F1 ab | alles abhängige widerrufen mit Datum; „Keine Fotos“; Rückgängig stellt den alten Stand her |
| 4 | Sophie (15) wählt F1, F2; Eltern Mayr F1, F2, F4 | gilt F1, F2; Dialog zeigt bei F4 „gilt: nein“ |
| 5 | Elias (19, eigenes Konto) | nur seine eigene Seite zählt |
| 6 | Kind ohne Eltern-Konto, Papier mit F1, F2 | gilt F1, F2 (Eltern-Seite, Herkunft Papier) |
| 7 | Widerruf in der App, danach Papier mit älterem Datum | Papier zählt nicht (Schutzregel) |
| 8 | Leitung versucht `fotosSetzen` direkt | false, ohne Änderung, ohne Protokoll |
| 9 | Album „Alle Familien der Jungschar“ | `darfInAlbum` nur mit wirksamem F7 |
| 10 | Einstellungen | keine Foto-Schalter mehr, Link zum Stammblatt |
| 11 | Erlaubnisse (Familie und Leitung) | kein „Fotos“ mehr, Zähler stimmen |
