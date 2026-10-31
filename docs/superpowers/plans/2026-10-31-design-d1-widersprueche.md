# Design-Runde D1: Widersprüche und Zelt-Icon. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Ein Umsetzer (Opus, UI-Arbeit), danach ein Review. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Die Spezifikation `docs/superpowers/specs/2026-10-31-design-runde-d1-widersprueche-design.md` umsetzen. Sie ist verbindlich, die Texte daraus werden wörtlich übernommen.

**Architecture:** Reine Regeln kommen als kleine, getestete Funktionen dorthin, wo verwandte Regeln schon liegen:
- vergangen: `lib/demo/minis.ts` bzw. neben `meineMinis`
- angemeldete Kinder: `lib/demo/aktionen.ts`
- Aufgabe: `lib/aufgaben.ts`

Die Seiten nutzen diese Funktionen nur.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright.

## Global Constraints

- **Aus dem Plan Paket 5b:** Es gelten alle Global Constraints aus `docs/superpowers/plans/2026-10-23-gruppen-kinder-paket-5b-verwaltung.md`, Abschnitt „## Global Constraints“. Er regelt:
  - Importe
  - Design-Regeln
  - E2E unabhängig vom echten Datum (Stichtage 13.10.–12.12.)
  - nur explizite Pfade stagen, nicht pushen, kein Amend
  - RAM knapp, nur betroffene Playwright-Dateien
- **Branch** `feat/design-d1-widersprueche` (angelegt, Basis `main`).
- **Commit-Trailer:**
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_014ESq56QmpCYbJeKz2awGX3
  ```
- **Gestaltung:**
  - Keine hüpfenden Knöpfe (keine `transform` bei Hover oder Active).
  - Touch-Ziele mindestens 44 px.
  - Farben nur über die Tokens in `lib/design/tokens.css`.
  - „wird protokolliert“ erscheint nirgends in der Oberfläche (Entscheidung 17.10.).
- **Playwright lokal:** Port 4173 kann belegt sein. Dann mit `--config C:/Users/STEFA_~1/AppData/Local/Temp/claude/M--FunProjects/88412e58-2080-4afa-b746-db5c076da76b/scratchpad/pw4174.config.ts` auf Port 4174 ausweichen. Eigene Vorschau direkt per `node …/vite.js preview` starten. Keine fremden Prozesse beenden.

---

### Task 1: D1 komplett

**Files (voraussichtlich):**
- `apps/web/src/lib/components/Icon.svelte` (Pfad `aktionen`)
- `apps/web/src/lib/components/stammblatt/KinderListe.svelte` und `apps/web/src/routes/leitung/gruppe/[kind]/+page.svelte` (Allergie-Kennzeichnung)
- `apps/web/src/lib/demo/aktionen.ts` mit Spec: `angemeldeteKinder`
- `apps/web/src/routes/aktionen/+page.svelte`, `apps/web/src/routes/aktionen/[id]/+page.svelte`
- `apps/web/src/lib/demo/minis.ts` bzw. `familie.svelte.ts` mit Spec: `gottesdienstVergangen`
- `apps/web/src/routes/minis/+page.svelte`
- `apps/web/src/lib/aufgaben.ts` mit `aufgaben.spec.ts`: Notfallkarte-Aufgabe
- Tests: Server-Specs, Client-Specs der Seiten, betroffene E2E (`aktionen`/`bereiche`/`startseite`/`konten`/`leitung` per `grep` finden)

**Interfaces (Vorschlag, Namen dürfen dem Umfeld angepasst werden, dann im Report nennen):**
```ts
/** Kinder (IDs) aus `kindIds`, die für diese Aktion angemeldet sind: Termin mit aktionId und `fuer`. */
export function angemeldeteKinder(aktionId: string, kindIds: readonly string[], termine: readonly KalenderTermin[]): string[];
/** Liegt der Gottesdienst vor dem Stichtag (nur Tag)? */
export function gottesdienstVergangen(g: Pick<Gottesdienst, 'start'>, stichtag: string): boolean;
```

- [x] Step 1: Regeln testgetrieben: `angemeldeteKinder` (keins, eins, mehrere, fremde Aktion), `gottesdienstVergangen` (Vortag, selber Tag, Folgetag), Notfallkarte-Aufgabe in `kindAufgaben` (Eltern/Jugend, gültige Einwilligung → keine, ohne `rechte.daten` → keine, steht vorne).
- [x] Step 2: Icon und Allergie-Kennzeichnung.
- [x] Step 3: Aktionen-Liste und Detailseite (Familie, Jugend, Leitung mit eigenem Kind) nach Spez. §2.
- [x] Step 4: Minis nach Spez. §3.
- [x] Step 5: Komponententests bzw. E2E nach Spez. „Tests“, mit eigenen Daten statt Startdaten-Datumsabhängigkeit. Betroffene bestehende Tests einzeln laufen lassen und anpassen, Anpassungen im Commit begründen.
- [x] Step 6: Sichtprüfung:
  - Handy 390 px und PC per Node-Playwright-Skript (`require('M:/FunProjects/JungscharHub/node_modules/playwright')`).
  - Seiten: Aktionen-Liste, Detail Herbstausflug, Minis als Eltern, Navigation mit neuem Icon.
  - Screenshots nach `.superpowers/sdd/2026-10-31-design-d1-widersprueche/`.
  - Das Icon zusätzlich vergrößert (z. B. 96 px) prüfen: Es darf nicht wie ein Warndreieck wirken.
- [x] Step 7: check, lint, server, betroffene Client-Specs grün. **Commit**.

## Zustandsketten (Review)

| # | Kette | Erwartung |
|---|---|---|
| 1 | Eltern, Aktion nach Anmeldeschluss, Lena angemeldet | Liste „✓ Lena angemeldet“; Detail „Lena ✓ angemeldet“, „Jonas – nicht angemeldet“, kein Formular, Satz „Anmeldung beendet. …“ |
| 2 | Eltern, offene Aktion, Lena schon angemeldet | Auswahl/Knopf nur für Jonas |
| 3 | Eltern, offene Aktion, beide angemeldet | kein Knopf |
| 4 | Jugend, beendete Aktion, nicht angemeldet | „Du bist nicht angemeldet“, kein Knopf |
| 5 | Minis als Eltern mit Dienst gestern und morgen | morgen mit Knöpfen, gestern unter „Vergangen (1)“ ohne Knöpfe; Reiter „Dienste von Jonas“ |
| 6 | Tauschgesuch zu vergangenem Gottesdienst | nicht sichtbar, Daten unverändert |
| 7 | Jonas ohne Gesundheits-Einwilligung | „Notfallkarte von Jonas ausfüllen“ ganz vorne in „Bitte erledigen“ |
| 8 | Stammblatt Lena (Leitung) | Chip „⚠ Allergie: …“, Tipp springt zur Notfallkarte, sie bleibt zu, kein Protokolleintrag |
