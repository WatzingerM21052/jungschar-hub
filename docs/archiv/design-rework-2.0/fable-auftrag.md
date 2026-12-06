# Auftrag für Fable: Gestaltung, Bildwelt und Gesamt-Review

**Stand:** 10. November 2026 · **Frist:** Der Fable-Probezeitraum endet am **14. November 2026**. Bitte so planen, dass bis dahin A und C fertig sind und B mindestens mit freigegebenem Musterbild und Art Direction steht.

Du übernimmst im Jungschar-Hub die Teile, bei denen die Nutzer*innen die Oberfläche **erleben** sollen: Bildwelt, Startseiten-Landschaft und das visuelle Erlebnis. Am Schluss schaust du noch einmal über alles. Plane genau, definiere alles präzise und setze es direkt um.

## 0. Zuerst lesen

1. `docs/STAND.md` §0 und §4 (Arbeitsweise, Stolperfallen)
2. `docs/design-rework-2.0/designbrief.md` (verbindlich), besonders §3 Designsystem, §4 Illustrationswelt, §4.1 Landschaft, §6 Startseite, §7 Interaktionsregeln
3. `docs/archiv/design-rework-2.0/claude-auftrag.md` (5 Phasen, unverhandelbare Regeln) und `audit.md` §9 (Paketfolge, Entscheidungen E1–E10)
4. `docs/archiv/specs/2026-11-10-rework-p6-startseite-design.md` (fachlicher Rahmen für A)
5. Bisherige Pakete als Vorbild für Aufbau und Tests: Spezifikationen und Pläne unter `docs/superpowers/` zu P3–P5

## A. P6 Startseite komplett (Planung, Umsetzung, Gestaltung)

- Umsetzung nach der P6-Spezifikation, inklusive `lib/neuigkeiten.ts`, `/neuigkeiten`, Aufgaben-Zeile mit Dialog bzw. Sheet, Entdecken-Karten, `BottomSheet.svelte` und `Landschaft.svelte`.
- Gestalterisch hast du freie Hand innerhalb von Brief und Spezifikation §7: Anordnung im Detail, Typografie, Flächen, Bewegung, Mikrointeraktionen. Ziel ist eine Startseite, die ruhig, hochwertig und lebendig wirkt, für Eltern mit wenig Technikerfahrung genauso wie für Jugendliche.
- Die Landschaft wird so gebaut, dass Phase 4 nur die Grafiken tauscht.
- Eigener Plan unter `docs/archiv/plans/`, eigener Branch, PR, CI, Squash-Merge (siehe Regeln unten).

## B. Phase 4 Bildwelt (Brief §4)

1. **Art Direction:** ein kurzes, präzises Dokument (`docs/design-rework-2.0/art-direction.md`) mit Stil, Farbbezug zu den Tokens (`apps/web/src/lib/design/tokens.css`), Licht, Perspektive, Detailgrad, wiederkehrenden Motiven (Zelt mit Wimpel, Wegweiser, kleines Lagerfeuer), Do/Don't und Prompt-Grundlage.
2. **Ein Musterbild** (Ausschnitt der Startseiten-Landschaft) über den Higgsfield-MCP. **Vor der Serie dem Projektinitiator zur Freigabe zeigen.**
   - Achtung: Der Higgsfield-Zugang war zuletzt im Free-Plan mit 0,52 Credits. Vor dem Generieren `balance` prüfen. Reicht es nicht, den Projektinitiator fragen, bevor irgendetwas gekauft wird.
3. **Serie** nach Freigabe: Ebenen der Startseiten-Landschaft, Aktions-/Lager-Illustrationen, Empty States, Abzeichen-Grafiken, Platzhalter für spätere Fotos (Brief §4, Bildfamilien 1–5). Einbau, wo die Seiten schon so weit sind; sonst ablegen und in `docs/quellen/README.md` dokumentieren.
- Keine Stockfotos, die eine eigene Gemeinschaft vortäuschen. Keine echten Personen, Logos oder Marken.

## C. Gesamt-Review zum Schluss

- Gehe alle Seiten durch, je Rolle (Testkonten im Login: Elternteil, Jugendliche*r, Mitglied ab 18, Leiter*in Katrin, Sarah, Minis Markus, Verantwortliche, Admin), am PC und bei 390 px.
- Ergebnis als `docs/archiv/design-rework-2.0/fable-review.md`: Befunde nach Schwere mit Datei/Route, und ein **genauer, priorisierter Maßnahmenplan für den Rest von Phase 3 bis 5**, so konkret, dass ein anderes Modell ihn Paket für Paket abarbeiten kann (je Paket: Ziel, betroffene Dateien, Entscheidungen, offene Fragen an den Projektinitiator).
- Kleine, eindeutige Verbesserungen darfst du gleich umsetzen (eigener PR). Größere gehören in den Plan.

## Abstimmung mit der parallelen Arbeit

- Parallel arbeitet eine andere Sitzung an **P7 Leitungsraum** auf einem eigenen Branch (`routes/leitung/+page.svelte` und zugehörige Komponenten). Diese Dateien in A bitte nicht anfassen. `lib/demo/aufgabenJetzt.svelte.ts` gemeinsam nutzen, aber nur ergänzen, nicht umbauen.
- Vor jedem PR `main` nachziehen und Konflikte sauber lösen.

## Regeln (aus den bisherigen Paketen, unverhandelbar)

- **Sprache:** Alles auf Deutsch, auch Commits, Doku und Rückfragen. Fragen an den Projektinitiator immer einzeln über das Auswahl-Werkzeug (AskUserQuestion), mit der Empfehlung als erste Option.
- **Daten und Datenschutz:**
  - Nur Fantasiedaten. Datenschutz und Kinderschutz „genaustens“, im Zweifel die sicherere Variante.
  - „wird protokolliert“ steht nirgends in der UI.
  - Neue Datenschutz-Fragen kommen in `docs/datenschutz-pruefliste.md`. Den Datenschutzreferenten erst am Ende einbinden.
- **Gestaltung:**
  - Kein `transform` bei Hover oder Active auf Klickzielen, keine hüpfenden Knöpfe.
  - Klickziele mindestens 44 px, Kontrast WCAG AA.
  - Bei reduced motion eine statische Alternative.
  - Kompakt und bildhaft: Symbol und Farbe statt Textketten, ⓘ statt Erklärtext.
  - Icons nur Lucide über `lib/icons.ts`, keine Emoji. `icons.spec.ts` und die Dubletten-Tests bleiben grün.
- **Sichtung:** UI-Prüfung im Browser in Brave über die Claude-in-Chrome-Tools, 390 px mit Playwright.
  - Hängen Screenshots, Inhalte per `javascript_tool` prüfen.
  - Die Vorschau startest du mit `node ../../node_modules/vite/bin/vite.js preview --port 4175` aus `apps/web` nach `npm run build`. Nach jedem Neubau die Vorschau neu starten.
- **Tests und RAM:**
  - Testdaten relativ zum echten Datum. Jeder Stichtag vom 13.10. bis 12.12. muss passen.
  - Lokal `npx vitest --run --maxWorkers=2` und nur die betroffenen Playwright-Dateien einzeln laufen lassen, den vollen Lauf macht die CI. Ist Port 4173 belegt, eine eigene Config auf 4174 nehmen.
- **Git:**
  - Eigener Branch, PR, CI abwarten, dann selbst `gh pr merge --squash --delete-branch`.
  - Nur explizite Pfade stagen (nie Ordner), vor dem Push `git show --stat`. Den Ordner `Spielideen/` nicht anfassen.
  - Pushen mit `git -c http.sslBackend=schannel push`. Der SSL-Fehler beim Nachziehen nach dem Merge ist harmlos.
- **Windows:**
  - Heredocs mit Backticks quoten.
  - Python schreibt CRLF, daher `newline='\n'` setzen.
  - Node-Importpfade als `file:///M:/…`.
  - In PowerShell keine Umlaute über `Get-Content`/`Set-Content` umschreiben.
- **Doku:** Am Ende jedes Pakets `docs/STAND.md` §0 nachziehen.
