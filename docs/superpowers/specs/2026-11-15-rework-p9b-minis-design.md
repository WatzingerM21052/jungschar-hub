# Rework 2.0, P9b: Minis – neuer Plan, Minis pflegen, Vertretung von Hand, Druckansicht

**Stand:** 15. November 2026 · **Grundlage:** [P9-Entscheidungen](2026-11-14-rework-p9-minis-entscheidungen.md), [P9a](2026-11-14-rework-p9a-minis-design.md), Logik `apps/web/src/lib/minis/dienstwochen.ts` (`teamsBilden`, `vorschlag`, `wochenHinweise`, `zielGroesse`, `ersatzMeldungen`, `uebernahmeMoeglich`).

## 1. Entscheidungen (15.11.2026)

| Nr. | Frage | Entscheidung |
|---|---|---|
| E-P9b-1 | Wo erstellen und pflegen die Verantwortlichen? | **Reiter in `/leitung/minis`:** Vertretungen · Plan · Neuer Plan · Minis. Der Umschalter scrollt am Handy in sich. |
| E-P9b-2 | Wie wird der Vorschlag umgestellt? | **Teams und Wochen-Ausnahmen:** Oben die Team-Karten. Ein Mini wird per Antippen in ein anderes Team verschoben, dann ändern sich alle Wochen dieses Teams. Darunter die Wochenliste mit Hinweisen und je Woche „Anpassen“ (Dialog mit Häkchen) für Einzelfälle oder „Woche für alle“. |

**Bei der Umsetzung entschieden (Fix-Runde 15.11.):**

- Reiter kurz: Vertretung (n) · Plan · Neu · Minis, damit alle vier bei 390 px passen. Der Umschalter misst jetzt am Bildschirm (vorher blieb der erste Reiter nach dem Zurückwechseln angeschnitten).
- Obermini überall mit dem Schild-Symbol (`shield-check`, wie P9a) statt ★.
- Rückgängig greift nur, solange seither nichts weiter geändert wurde (Entwurf, Merkmale, Hand-Geschwister).
- Veröffentlichen erzeugt für angepasste Wochen „braucht Ersatz“, wenn ein Mini dort laut Zeitraum nicht kann; die Wochenzeile und der Anpassen-Dialog zeigen „kann nicht“.
- Hinweis-Ziel je Team (`teamZielGroesse`); „weil Geschwister zusammenbleiben“ nur, wenn wirklich Geschwister dabei sind, sonst „Mehr Minis als geplant“.
- Teams bleiben im Entwurf eingefroren. Ändert sich bei den Minis etwas, sagt ein Hinweis das, mit „Neu vorschlagen“. Ein fixer Mini ohne Team oder ein Kind, das kein Mini mehr ist, sperrt das Veröffentlichen; getrennte Geschwister und geänderte Merkmale stehen nur in der Zusammenfassung.
- Leere Auswahl ohne „für alle“ und das Löschen eines Zeitraums im Dialog fragen direkt nach (ein Rückgängig hinter dem Dialog wäre nicht erreichbar). Nur ein Team: Namen sind nicht antippbar.
- „Zur Verwaltung“ nur für Konten, die die Verwaltung öffnen dürfen. Merkmal-Konflikt (Obermini und in Vorbereitung) erklärt eine Meldung.

Alle Aktionen dieses Pakets dürfen nur, wer `darfMinisFuehren` hat und in der Leitungsansicht ist. Jede Aktion prüft das selbst, mit Negativtests (Familie, Jugendliche, Katrin als GL ohne Minis-Recht).

## 2. Reiter „Neuer Plan“

- **Kopf:** „ab {erster Sonntag} · {n} Wochen“ mit „Ändern“ (Dialog: Startwoche, frühestens die Woche nach der letzten veröffentlichten; Anzahl 4–13, Standard 13). Darunter „Vorschlag erstellen“.
- **Entwurf** (`demo.minisEntwurf`, nicht veröffentlicht, überlebt Reiterwechsel): Teams aus `teamsBilden` (gerecht nach den bisherigen Dienstwochen) und Wochen aus `vorschlag`. Wochen mit `feiertag`-Gottesdiensten am 24./25.12. sind als „für alle“ vorbelegt.
- **Team-Karten:** Je Team die Namen, Obermini mit Schild-Symbol (mit Vorlese-Text), Minis in Vorbereitung mit „+“. Ein Antippen öffnet den Dialog „{Name} in Team … verschieben“. Geschwister wandern gemeinsam, der Dialog sagt das. Danach werden die Wochen des Entwurfs aus den Teams neu berechnet. Von Hand angepasste Wochen bleiben, wie sie sind, und tragen die Marke „angepasst“.
- **Wochenliste:** Zeitraum, Team bzw. „für alle“, Namen und Hinweis-Pillen aus `wochenHinweise` mit `zielGroesse`. Feiertage stehen rot dabei. „Anpassen“ öffnet einen Dialog mit Häkchen für alle Minis (verhinderte Minis sind markiert) und dem Schalter „Woche für alle“. Die Hinweise aktualisieren sich live im Dialog.
- **Knöpfe unten:**
  - „Neu vorschlagen“ (Bestätigung: Änderungen gehen verloren)
  - „Entwurf verwerfen“ (Bestätigung)
  - „Plan veröffentlichen …“: Bestätigung mit Zusammenfassung (n Wochen, Zeitraum, Zahl der Wochen mit Hinweisen, „Familien sehen den Plan sofort“). Danach werden die Wochen mit `veroeffentlicht: true` hinten an `demo.dienstwochen` angehängt und eine Glocken-Meldung „Neuer Minis-Plan ab …“ für die Minis-Familien angelegt. Der Entwurf ist danach leer.
- **Regel:** Veröffentlichte Wochen ändert dieser Reiter nie. Gibt es keinen Entwurf, zeigt er eine kurze Erklärung und „Vorschlag erstellen“.
- **Ohne Minis:** Hat die Gruppe weniger als 5 fixe Minis, gibt es einen Hinweis, der Vorschlag geht trotzdem.

## 3. Reiter „Minis“

- **Liste aller Minis** (Kinder mit Gruppe `minis`), alphabetisch, mit `anzeigeNamen`. Oben die Zähler: n Minis, davon k Oberminis, j in Vorbereitung.
- **Je Zeile:**
  - Name, Familie (Geschwister-Namen, falls vorhanden) und Marken Schild Obermini bzw. „in Vorbereitung“
  - Ein ⋯-Menü bzw. Knöpfe: „Obermini“ an/aus, „In Vorbereitung“ an/aus. Beides gilt sofort, mit Rückgängig in der Meldung. Beide zugleich geht nicht: Wer in Vorbereitung ist, kann kein Obermini sein.
  - „Geschwister verbinden …“ für Minis ohne gemeinsames Konto: Dialog mit Auswahl eines anderen Minis, legt eine Hand-Familie an (`demo.minisFamilien`). Bestehende Hand-Verbindungen lassen sich lösen. Über das Eltern-Konto verbundene Geschwister lassen sich hier nicht trennen, das sagt ein Hinweis.
  - „Wann kann {Name} nicht?“: Dialog mit den Zeiträumen des Minis, eintragen und löschen über die bestehenden Aktionen (`zeitraumEintragen`/`zeitraumLoeschen`, E-P9-5). Trifft ein Zeitraum veröffentlichte Dienste, sagt der Dialog vorher, für welche Gottesdienste Ersatz gesucht wird.
- **Hinweis unten:** Neue Minis kommen über die Kinder-Verwaltung (Gruppe „Minis“) dazu, mit Link.

## 4. Vertretung von Hand (E-P9-7)

Im Reiter „Vertretungen“ hat jede Karte „Noch ohne Vertretung“ den Knopf „Jemanden eintragen“. Er öffnet einen Dialog mit Auswahl, nur Minis, für die `uebernahmeMoeglich` gilt, mit Begründung bei ausgegrauten Einträgen. Danach ist die Vertretung **sofort bestätigt**, weil sie mündlich geklärt wurde. Bestätigungsdialog, Meldung mit Rückgängig. Neue Aktion `vertretungEintragen(vertretungId, kindId)` mit Rollenprüfung und Negativtests.

## 5. Druckansicht

- Im Reiter „Plan“ (auf `/minis` und `/leitung/minis`) gibt es den Knopf „Drucken oder als PDF“ (`window.print()`).
- Druck-CSS (`@media print`):
  - Nur Überschrift „Mini-Plan {erster}–{letzter}“, die Tabelle, Feiertage rot und die Woche für alle mit „Wir bitten ALLE Minis zu ministrieren.“
  - Darunter „Minis in Vorbereitung: …“ und die Legende.
  - Ohne Navigation, Kopf, Fuß und Knöpfe, A4 hochformatig, Zeilen nicht umbrechen.
- Gedruckt werden die veröffentlichten Wochen ab der laufenden Woche.

## 6. Prüfung

- Vitest: Entwurf (Teams verschieben inkl. Geschwister, angepasste Wochen bleiben, veröffentlichen hängt nur an), Merkmale (Ausschluss Obermini/Vorbereitung), Hand-Familien, `vertretungEintragen`, alle Rollen-Negativtests.
- Komponenten-Tests für die vier Reiter.
- Betroffene E2E gezielt, Gesamtlauf in der CI.
- Screenshots bei 390 und 1920 px (Markus: Neuer Plan mit Entwurf, Anpassen-Dialog, Minis; Druckvorschau als PDF über Playwright `page.pdf`).
