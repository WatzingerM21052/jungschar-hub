# Rework 2.0, P1: Tokens und Icons

**Stand:** 6. November 2026 · **Grundlage:** Rework-Audit §5 und §8, Brief §3.3/§3.4. Das Brainstorming vom 6.11. hatte 5 Fragen, alle wurden mit der Empfehlung beantwortet.

## 1. Entscheidungen

1. **Icon-Quelle:** Wir nehmen [Lucide](https://lucide.dev) (ISC-Lizenz).
   - Nur die gebrauchten Icons werden als SVG-Pfade nach `lib/components/Icon.svelte` übernommen. Es kommt kein npm-Paket dazu.
   - Eigene Sonderfälle bleiben im gleichen Stil (Strich 2, `viewBox` 24, runde Enden): das Zelt mit Wimpel (`aktionen`) und das Minis-Kreuz (`minis`).
   - Lucide kommt mit Lizenzhinweis in die CREDITS bzw. ins README.
2. **Emoji als UI-Icons fallen weg.**
   - Die Stammblatt-Abschnitte, ⚠ vor „Allergie“ und 🗓 in der Einteilungsmarke werden Line-Icons.
   - Gruppensymbole (🦊 usw.) sind Nutzerdaten und bleiben.
3. **Unicode-Zeichen werden Icons:**
   - `→` und `›` werden `chevron-right`, `←` im Rücklink wird `arrow-left` bzw. `chevron-left`.
   - `✓` wird `check`, `⋯` wird `ellipsis`, `×` und `✕` werden `x`.
   - Alle diese Icons sind dekorativ (`aria-hidden`), was Screenreader vorlesen, bleibt gleich.
   - Es gibt einheitliche Größen: im Fließtext etwa 1em, in Knöpfen 18 px, in der Navigation wie heute.
4. **Formen:**
   - Knöpfe und die aktive Navigationsmarkierung bekommen weiche Ecken. Dafür gibt es einen neuen Token `--radius-knopf: 14px`.
   - Chips, Filter, Status-Marken und Etiketten bleiben Pillen.
5. **Schatten:** Es gibt zwei dezente, petrol-getönte Stufen.
   - `--schatten-schwebend` für Dropdowns und Menüs, z. B. `MehrMenue`
   - `--schatten-ueberlagerung` für Dialog und später das Bottom Sheet
   - Karten bleiben ohne Schatten, mit Rahmenlinie.

## 2. Weitere Punkte aus dem Audit

- `FilterChips` und `Umschalter` werden mindestens 44 px hoch (STAND §0).
- Die Kontrastwerte von `--warnung` (#b42318) und `--erfolg` (#2e6b32) gegen Weiß und gegen ihre Flächen werden gemessen und im Token-Kommentar festgehalten. Die Werte selbst bleiben.

## 3. Grenzen

- **Keine Verhaltensänderung:** Aria-Labels, Texte und Reihenfolge bleiben gleich, Tests ändern sich nur, wo sie ein Zeichen im Text erwarten.
- **Nicht anfassen:**
  - Gruppensymbole (Nutzerdaten)
  - Inhalte der Spielesammlung
  - Texte in `wortschatz.ts`, die ein Zeichen als Sprache verwenden

## 4. Tests

- Unit-Tests und `svelte-check` bleiben grün.
- Ein Suchtest (z. B. `icons.spec.ts`) stellt sicher, dass in `routes/**` und `lib/components/**` keine Emoji und keine der Zeichen `→ › ← ✓ ⋯ × ✕` mehr als sichtbare UI-Zeichen vorkommen. Ausgenommen sind die Gruppensymbole, Kommentare und Platzhaltertexte wie „Ein Emoji, zum Beispiel 🦊“.
- E2E-Tests, die nach Text mit diesen Zeichen suchen, werden angepasst.
- Vorher/nachher-Screenshots bei 390 und 1280 px der wichtigsten Seiten: Start, Leitungsraum, Stammblatt, Verwaltung, Minis.
