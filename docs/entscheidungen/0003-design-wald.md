# 0003 – Design: „Wald“ als Standard, weitere Themes später

- **Status:** angenommen
- **Datum:** 2026-10-13
- **Entschieden von:** Projektinitiator
- **Bezug:** Design-Leinwand Runde 2 (R1–R5), Konzept Kap. 8, Entscheidung 0002

## Kontext

Aus 15 Design-Richtungen (Runde 1) und 5 verfeinerten Favoriten (Runde 2) wurde ausgewählt. Vorgaben des Projektinitiators: Die Farben folgen den Logos, und die Navigation ist fest und übersichtlich, ohne eigenen Menüpunkt pro Termin oder Aktion.

## Entscheidung

- **Standard-Theme „Wald“** (Runde 2, R1): weiche, organische Formen, DM Serif Display für Überschriften, DM Sans für Text.
- Dazu der **Abenteuer-Pass aus R5** (Sticker-Abzeichen).
- **Farbreihenfolge:**
  1. Jungschar-Petrol #007883 / #019AAA (Logos KJSÖ / KJS Linz)
  2. Pfarr-Ocker #A17D49 (Pfarrlogo Hofkirchen a. d. Trattnach) und Diözesan-Gelb #FDC638
  3. Gemeindewappen Rot #B8312F und Grün #3B7A3F, nur für kleine Details
- **Navigation:**
  - Handy: Start · Kalender · Aktionen · Minis · Mehr.
  - PC: Seitenleiste mit Gruppe „Werkzeuge“, unten Hilfe & Kinderschutz und Einstellungen.
  - Getestet in `navigation.spec.ts`.
- **Alternative Themes für später:** R2 „Klar“, R3 „Wald-Bento“, R4 „Kirchenjahr“, R5 „Wald-Abenteuer“.

## Umsetzung

- Alle Farben, Schriften und Radien sind Tokens in `apps/web/src/lib/design/tokens.css`. Komponenten verwenden nur die Rollen-Tokens (`--akzent`, `--flaeche`, `--zweit-flaeche` …), nie Farbwerte direkt.
- Ein weiteres Theme ist ein Block `[data-theme='klar'] { … }`, der diese Tokens überschreibt. Komponenten bleiben unverändert.
- Schriften sind **selbst gehostet** (`@fontsource`), es gibt keinen Aufruf an Google Fonts (Konzept Kap. 6.9).
- Kontrast: Weiße Schrift nur auf Petrol 700 oder dunkler. Auf Gelb und Ocker-hell steht immer dunkle Schrift.

## Folgen

- Eine Theme-Auswahl in den Einstellungen kommt, sobald ein zweites Theme fertig ist.
- Ein dunkles Theme ist noch offen und folgt als eigenes Theme.
