# Quellen

Das vollständige, kommentierte Quellenverzeichnis steht im Konzept: [konzept-v2.md, Kap. 16](../konzept/konzept-v2.md#16-quellen).

## Regeln

- **Nur verlinken, nicht ablegen.** Behelfe, Richtlinien und Vorlagen der KJSÖ, der KJS Linz und der Diözese Linz sind urheberrechtlich geschützt. Lokale Kopien zum Lesen gehören nach `docs/quellen/downloads/`, das per `.gitignore` ausgeschlossen ist.
- **Abrufdatum** notieren, wenn eine Aussage im Konzept auf einer Webseite beruht. Seiten ändern sich.
- **Primärquelle vor Sekundärquelle**: Gesetzestexte im RIS bzw. auf EUR-Lex, kirchliche Regelungen bei der Bischofskonferenz bzw. Diözese.
- Bei **rechtlich relevanten** Aussagen die Stelle (Paragraf, Seite) angeben.

## Wichtigste Einstiegspunkte

| Bereich | Link |
|---|---|
| Kath. Jungschar Österreichs | https://www.jungschar.at |
| Kath. Jungschar der Diözese Linz (Team Kinder) | https://www.dioezese-linz.at/kjs |
| Ministrieren (KJS Linz) | https://www.dioezese-linz.at/institution/8059/ministrieren/grundlagen |
| Mini-App der KJSÖ | https://einteilung.minis.at |
| Wahl- und Geschäftsordnung KJS Linz (Feb. 2024) | https://www.dioezese-linz.at/jungschar/dilk |
| Datenschutz Diözese Linz | https://www.dioezese-linz.at/datenschutz |
| Kirchliche Datenschutzverordnung | https://www.bischofskonferenz.at/datenschutz/rechtsgrundlagen |
| Rechtsinformationssystem (DSG, UrhG, ABGB …) | https://www.ris.bka.gv.at |

## Verwendete Marken und Grafiken

| Datei | Herkunft | Status |
|---|---|---|
| `apps/web/src/lib/assets/jungschar-zeichen.png`, `apps/web/static/icons/*` | Bildzeichen aus dem Logo der Katholischen Jungschar Österreichs (jungschar.at), ausgeschnitten und skaliert | ⚠️ Nutzung mit der KJS OÖ / KJSÖ abstimmen (offene Entscheidung E8, Issue #10). Bis dahin nur in der Testversion. Lässt sich durch Austausch der Dateien ersetzen. |
| Schriften DM Sans, DM Serif Display | `@fontsource` (SIL Open Font License) | frei nutzbar, selbst gehostet |
| Line-Icons in `apps/web/src/lib/icons.ts` | [Lucide](https://lucide.dev), Paket `lucide-static` 1.70.0, nur die gebrauchten Pfade übernommen (ohne npm-Paket). ISC License, Copyright (c) 2026 Lucide Icons and Contributors. Neu in Rework P4: `user`, `book-open`, `arrow-left-right`, `log-out` (aus dem Lucide-Satz, lokal nicht gegen das Paket geprüft). Neu in Rework P5 (Glocke): `bell`, `list-checks`, `megaphone`, `inbox` (ebenso aus dem Lucide-Satz, lokal nicht gegen das Paket geprüft). Neu in Rework P6 (Startseite): `sparkles`, `circle-check` (ebenso). Neu in Rework P9f2b (Minis): `church`, `gem`, `droplet`, `flame`, `hand-heart`, `plus`, `minus`, `printer`, `paperclip`, `shirt`, `history`, `calendar-x` (ebenso aus dem Lucide-Satz, aus dem Gedächtnis nachgezeichnet, weil der Abruf blockiert war; lokal nicht gegen das Paket geprüft). **Offen:** alle als „nicht geprüft“ markierten Pfade gegen `lucide-static` abgleichen. Die Icons aus Feather (u. a. `calendar`, `check`, `chevron-left`, `chevron-right`, `arrow-left`, `clock`, `lock`, `x`, `shopping-bag`) zusätzlich: MIT License, Copyright (c) 2013-present Cole Bemis. Wortlaut: [Lizenztext Lucide](#lizenztext-lucide) | frei nutzbar mit Lizenzhinweis; Zelt (`aktionen`) und Minis-Kreuz (`minis`) sind eigene Formen |
| Startseiten- und Einloggen-Landschaft (`apps/web/static/landschaft/ebene-*.svg`, `Landschaft.svelte`) | Eigene Grafik (Rework P6, 10.11.2026), erzeugt mit `tools/bildwelt/landschaft.mjs`; seit 6.12.2026 mit Himmel und Ton je Tageszeit (`lib/tageszeit.ts`). Keine fremden Vorlagen, keine Personen, keine Schrift. | frei nutzbar (eigenes Werk) |
| `apps/web/static/bilder/**/*.svg` (24 Dateien: `aktionen/` 4 Titelbilder, `alben/` 4 Cover, `leer/` 3 Leerzustände, `abzeichen/` 7 Aufnäher, `fundstuecke/` 6 Gegenstände) | Eigene Grafik der Bildwelt (Phase 4, 11.11.2026), erzeugt mit `tools/bildwelt/bilder.mjs` nach der Art Direction; Titelbilder, Cover, Aufnäher und der Schuh am 23.12.2026 neu gezeichnet mit `tools/bildwelt/titelbilder.mjs`. Keine fremden Vorlagen, keine Personen, keine Schrift, nichts Eingebettetes (Test `lib/bilder.spec.ts`). Zuordnung zu den Inhalten in `apps/web/src/lib/bilder.ts`. | frei nutzbar (eigenes Werk). Entscheidung 11.11.2026: zuerst als SVG; die großen Bilder können später mit Higgsfield neu entstehen, sobald es ein Abo gibt |

### Lizenztext Lucide

Wortlaut aus `lucide-static` 1.70.0 (Datei `LICENSE`), für die übernommenen Icon-Pfade:

```text
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

Für die aus Feather stammenden Icons gilt zusätzlich:

```text
The MIT License (MIT)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
