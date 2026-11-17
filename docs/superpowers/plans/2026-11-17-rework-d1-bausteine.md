# D1 Bausteine – Plan

**Spezifikation:** [2026-11-17-rework-d1-bausteine-design.md](../specs/2026-11-17-rework-d1-bausteine-design.md) · **Branch:** `feat/rework-d1-bausteine` · **Arbeitsordner:** `M:\FunProjects\JungscharHub-p6`

Ein Umsetzer erledigt alle Tasks, ein Commit je Task. Jeder Task beginnt mit einem Test, der fehlschlägt (TDD), soweit das sinnvoll ist. Commits enden mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Gestaged werden nur explizite Pfade, nie Ordner.

## Vor dem Start lesen

- `docs/STAND.md` §3 (Technik) und §4 (Arbeitsweise und Stolperfallen)
- `apps/web/src/lib/design/tokens.css`, `lib/icons.ts`, `lib/icons.spec.ts`, `lib/bilder.ts`
- `lib/components/Leer.svelte`, `Bestaetigung.svelte`, `InfoBox.svelte`, `KindMarke.svelte`, `Meldungen.svelte`, `BottomSheet.svelte` und ihre `*.spec.ts`
- `lib/minis/kirchenjahr.ts` (Zuordnung Zeit → Farbe)
- Entwurfsfläche (nur als Bildvorlage, Werte aus `tokens.css` haben Vorrang): die Dateien `Main`, `Muster` und `MinisFamilieHandy` liegen als HTML unter `C:\Users\STEFA_~1\AppData\Local\Temp\claude\b52b7bd8901efa6a\c267904d-cb47-4a69-a797-50cbfe6e5a4e\scratchpad\artifact-files\9555de04-6446-4f76-b085-fa52737cd94b\project\`

## Tasks

### Task 1 – Tokens und Abstandsklassen (Spez. §1, §2.2 Farben)

1. `--abstand-karten: 24px` in `tokens.css`.
2. `--liturgie-violett-hell`, `--liturgie-gruen-hell` und `--liturgie-rot-hell` jeweils mit Textfarbe. Gemessene Kontraste stehen als Kommentar, Ziel ≥ 4,5:1.
3. Klassen `.stapel-zeile`, `.stapel-karte`, `.stapel-karten` und `.stapel-abschnitte` in der globalen CSS, also dort, wo heute globale Hilfsklassen wie `.sr-only` stehen.
4. Test: Kontrast aller Datumsmarken-Paarungen ≥ 4,5:1. Werte aus `tokens.css` lesen oder im Test spiegeln, wie vorhandene Kontrasttests es machen.

### Task 2 – Datumsmarke und Namensmarke (Spez. §2.2, §2.3)

1. `Datumsmarke.svelte` mit Test (`datumsmarke.svelte.spec.ts`).
2. Den Kreis aus `KindMarke` verallgemeinern, `Namensmarke.svelte` mit Test. Bestehende `KindMarke`-Aufrufer bleiben unverändert.

### Task 3 – Zeile und Bühne (Spez. §2.1, §2.4)

1. `Zeile.svelte` mit Test (`a`, `button`, `div`; kein Pfeil bei `hinten`; Pfeil über `Icon`).
2. `Buehne.svelte` mit Test (Überschriftenstufe, kein `role="status"`, `alt=""`, `aria-labelledby`).

### Task 4 – Leer, Bestätigung, InfoBox angleichen (Spez. §3)

1. `Leer.svelte`: Karte statt gestricheltem Kasten, Snippet `aktion`, Titel in Serif. Die Bildgröße bleibt.
2. `Bestaetigung.svelte`: 480 px am PC, Blatt am Handy unter 600 px, `column-reverse`, mittlerer Teil scrollt. Die Abwägung zur Tab-Reihenfolge steht als Kommentar im Code.
3. `InfoBox.svelte`: drei Töne mit Icon, bestehende Aufrufer unverändert.
4. `Meldungen.svelte` nur prüfen und bei Abweichung angleichen.
5. Alle bestehenden Spezifikationstests dieser vier Komponenten laufen lassen. Bewusste Anpassungen kommen in den Bericht.

### Task 5 – Musterseite `/muster` (Spez. §4)

1. Route `apps/web/src/routes/muster/+page.svelte` mit `noindex` (`<svelte:head>`). Inhalt wie in Spez. §4, nur Fantasiedaten.
2. Prüfen, ob `/muster` ohne Anmeldung erreichbar sein muss bzw. darf. Maßgeblich ist, wie andere öffentliche Seiten (z. B. `/impressum`) im Layout behandelt werden. Sie soll ohne Rollenwechsel aufrufbar sein.
3. E2E `muster.e2e.ts`: lädt bei 390 und 1440 px, keine Konsolenfehler, `scrollWidth <= clientWidth`.
4. Screenshots bei 390 und 1440 px (Node-Playwright, ca. 800 ms warten) nach `.superpowers/sdd/2026-11-17-rework-d1-bausteine/` für die Sichtung.

## Vor dem Push

- `npx prettier --check` und `npx eslint` auf alle geänderten Dateien
- `npx vitest run src/lib/icons.spec.ts`
- nur die betroffenen Tests, vitest mit `--maxWorkers=2`

## Bericht

Kurz, abschnittsweise. Der Bericht enthält:
- die Commits je Task
- die gemessenen Kontraste
- jede bewusst geänderte Testerwartung
- Abweichungen von der Spezifikation mit Begründung
- die Pfade der Screenshots
