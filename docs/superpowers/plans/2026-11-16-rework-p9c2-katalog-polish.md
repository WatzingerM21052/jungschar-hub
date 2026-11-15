# Plan P9c2: Polish-Runde Minis-Katalog

> **Für Umsetzer:** superpowers:subagent-driven-development, Sparmodus (ein Opus-Umsetzer, Commit je Task, ein Review am Ende).

**Spezifikation:** [2026-11-16-rework-p9c2-katalog-polish-design.md](../specs/2026-11-16-rework-p9c2-katalog-polish-design.md) · **Branch:** `feat/rework-p9c2-katalog-polish` · **Worktree:** `M:\FunProjects\JungscharHub-p6`

**Ziel:** Katalog ruhiger und verständlicher (Zeitname fest, geteilter Strich, Bedienung in einer Zeile mit ⋯, vollständige Legende, erkennbare Aufklapper) und inhaltlich richtig (Mariä Empfängnis, Christmette, Textdurchsicht).

## Globale Regeln

- Ein Commit je Task, nur explizite Pfade stagen. Vor jedem Commit `npx prettier --check` und `npx eslint` auf die geänderten Dateien.
- Tests gezielt: `npx vitest run <dateien> --maxWorkers=2` aus `apps/web`. Kein Gesamtlauf lokal. E2E nur betroffene Dateien, eigene Vorschau auf 4177 (4176 läuft ein Dev-Server, nicht beenden).
- Beim Entfernen von Code nie noch gebrauchte Importe mitlöschen (P9c scheiterte in der CI an einem gelöschten `import type { Page }`); geänderte `*.e2e.ts` zusätzlich mit `npx tsc --noEmit` bzw. svelte-check gefiltert auf diese Dateien prüfen.
- E2E laufen mit dem echten Datum, Stichtage 13.10.–12.12.2026 müssen alle gelten.
- Fantasienamen, „Jänner“, Klickziele ≥ 44 px, kein transform auf Hover/Active von Klickzielen, Farbe nie alleinige Information, nie „wird protokolliert“.
- Bestehende Komponenten wiederverwenden: `MehrMenue` (aus P9b) für das ⋯, `Umschalter` nur noch wo nötig.

## Task 1: Kirchenjahr-Tage und Inhalte

**Dateien:** `apps/web/src/lib/minis/kirchenjahr.ts` (+ spec), `apps/web/src/lib/demo/termine.ts`, betroffene Tests/E2E, die Termin-Zahlen oder „Maria Empfängnis“ erwarten.

**Liefert:**

```ts
export function zeitenDerWoche(beginn: string): { zeit: Zeit; tage: number }[]; // in zeitlicher Reihenfolge, Summe 7
```

- Tests (zuerst rot): 2026-12-20 → [advent 4, weihnachten 3]; 2027-02-07 → [jahreskreis 3, fastenzeit 4]; 2027-01-10 → [weihnachten 1, jahreskreis 6]; 2026-11-15 → [jahreskreis 7].
- `termine.ts`: „Maria Empfängnis“ → „Mariä Empfängnis“ (auch Kommentar Z. 8); neu `messe('m-1224n', '2026-12-24T22:00', 'Christmette', { feiertag: true })` (Signatur wie die Nachbarn).
- Textdurchsicht: alle Texte unter `lib/components/minis/**`, `routes/minis/**`, `routes/leitung/minis/**`, `lib/minis/**`, Minis-Termine in `lib/demo/termine.ts` auf Rechtschreibung, österreichische Begriffe und liturgische Richtigkeit; Funde korrigieren und im Bericht als Tabelle (alt → neu, Datei:Zeile) auflisten. Nichts umformulieren, was nur Geschmack ist.
- Commit „P9c2 Task 1: Kirchenjahr-Tage je Woche, Mariä Empfängnis, Christmette, Textdurchsicht“.

## Task 2: Katalog-Oberfläche

**Dateien:** `apps/web/src/lib/components/minis/katalog/*` (WochenZeile, AusgabeHeft, AusgabeBand, KatalogWerkzeug, MinisKatalog, Legende ggf. neu), `apps/web/src/routes/minis/+page.svelte` (Legende, „Meine Wochen“-Aufklapper, Druckknopf entfernen), `apps/web/src/routes/leitung/minis/+page.svelte` (Druckknopf entfernen, „Titel und Gruß ändern …“ ins ⋯), Specs und E2E `minis-katalog.e2e.ts`, `minisplan.e2e.ts`.

Umsetzen nach Spezifikation E-P9c2-1 bis E-P9c2-6:

- **Strich:** Bei mehreren Zeiten anteilig nach `tage` (z. B. linear-gradient mit harten Stufen); Zeitname „Advent → Weihnachtszeit“ (aus `zeitName`, verbunden mit „ → “), sonst wie bisher.
- **Zeitname** immer unter dem Datum (eigene Zeile im Datumsblock), PC und Handy gleich; Kompakt-Ansicht unverändert (versteckt).
- **Bedienzeile:** „Gehe zu“ + Datumsfeld + „Heute“ + ⋯ in einer Zeile (Handy: Feld nimmt den Rest der Breite). ⋯ enthält Abschnitt „Ansicht“ mit `menuitemradio` Ausführlich/Kompakt (Speicherung wie bisher `jungschar-hub:minis-katalog-ansicht`), Trenner, „Drucken oder als PDF“ (druckt die gewählte Ausgabe wie bisher), für die Leitung „Titel und Gruß ändern …“ (öffnet den bestehenden Dialog für die gewählte Ausgabe; Regeln und Rechte unverändert wie in P9c). Das ⋯ im Titelblatt entfällt.
- **Legende** nach E-P9c2-4, „eure Dienstwoche“ nur, wenn `eigeneMinis` gesetzt und nicht leer.
- **„Meine Wochen“:** `summary` von „Weitere Wochen (n)“ und „Vergangen (n)“ als Fläche mit Chevron (dreht sich bei `[open]`), ≥ 44 px.
- **Gehe zu:** Jahr in der Meldung, wenn ≠ Jahr von `heute`; erneutes Wählen desselben Datums und Enter im Feld lösen erneut aus.
- Tests nach Spezifikation „Tests“ (zuerst rot), E2E anpassen und gezielt laufen lassen (handy + pc), 390-px-Screenshots nach `C:\Users\STEFA_~1\AppData\Local\Temp\claude\b52b7bd8901efa6a\b2e04b23-3201-45df-bbe9-e83cf73bb26c\scratchpad\bilder\p9c2\` (Familie Plan ausführlich mit Christwoche, Menü offen, Kompakt, Meine Wochen, Leitung Plan mit Menü).
- Commit „P9c2 Task 2: Zeitname fest, geteilter Strich, Bedienung mit ⋯, Legende, Aufklapper, Gehe zu“.
