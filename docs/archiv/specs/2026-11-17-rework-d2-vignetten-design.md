# D2 Vignetten – Spezifikation

**Stand:** 17. November 2026 · **Grundlage:** [Designbild](../../design-rework-2.0/designbild.md) §4 und §9.2 (freigegeben 17.11.), [Art Direction](../../design-rework-2.0/art-direction.md) · **Vorlage:** Fläche „Grafikserie“ der Entwurfsfläche <https://claude.ai/artifact/KSZ6JzshkSYPAZTRBd3vzW>. Die gezeichneten Motive liegen als HTML mit Inline-SVG im Scratchpad, Pfad steht im Plan.

D2 bringt die Grafikserie ins Bildskript. **Keine Seite wird umgebaut.** Sichtbar ändern sich nur der Leerzustand (quadratische Vignette, aus D1 aufgeschoben) und die Musterseite `/muster`.

## 1. Vignetten

Alle Vignetten folgen den Bauregeln aus Designbild §4.2:

- Format: 160 × 160, freigestellt, ohne eigenen Hintergrund.
- Motiv: rund 100 breit, Standlinie y = 132.
- Bodeninsel: Wiese draußen, Sand drinnen, mit Schattenfleck rechts.
- Licht von links oben, drei bis fünf Töne, Gelb genau einmal.
- Keine Umrisse, keine Menschen, keine Schrift.

Die Datei-Ausgabe kommt nach `apps/web/static/bilder/vignetten/<name>.svg`.

| Name | Motiv | Vorlage |
|---|---|---|
| `zelt` | V1 Zelt | Grafikserie (Zelt) |
| `wegweiser` | V2 Wegweiser | Grafikserie |
| `lagerfeuer` | V3 Lagerfeuer | Grafikserie |
| `leuchter` | V4 Leuchter | Grafikserie |
| `weihrauchfass` | V5 Weihrauchfass | Grafikserie |
| `altarglocke` | V6 Altarglocke | Grafikserie |
| `vortragekreuz` | V7 Vortragekreuz | Grafikserie |
| `gewand` | V8 Gewand | Grafikserie |
| `kalenderblatt` | V18 Abreißkalender an einem Nagel, leeres Blatt, gelbe Ecke | neu, nach Designbild §4.3 |
| `kirche` | **neu (Entscheidung §9.2, neutrales Motiv):** kleine Dorfkirche mit Turm, Satteldach und einem gelben Fenster, auf Wiese | neu |
| `lichtung` | zwei Bäume auf der Wiesen-Insel (Ersatz für das heutige Leerbild „Lichtung“) | neu |

- Die Motive aus der Vorlage werden **als Bausteine** in `tools/bildwelt/bilder.mjs` nachgebaut, nicht als Rohtext eingeklebt. Dazu gehören:
  - die Funktionen `leuchter()`, `weihrauchfass()`, `altarglocke()`, `vortragekreuz()`, `gewand()`, `kalenderblatt()` und `kirche()`,
  - eine gemeinsame `bodeninsel(art)` für Wiese oder Sand,
  - eine Hülle `vignette(name, inhalt)`.
- Die vorhandenen Bausteine (`zelt()`, `wegweiser()`, `feuer()`, Palette `F`) werden wiederverwendet. Die Vorlage ist nur Bildreferenz; Farben kommen aus `F`, sie sind ohnehin dieselben.
- Die Linien (Seile, Ketten, Rauch) haben runde Enden und eine Stärke von 1,2 bis 3.
- Jede Datei bekommt `role="img"` nicht, denn die Vignetten sind Dekoration und werden mit `alt=""` eingebunden. Ein `<title>` in der SVG entfällt.

## 2. Szene „Kirchweg“

- Breit `szenen/kirchweg.svg` in 1312 × 300 nach der Vorlage, schmal `szenen/kirchweg-schmal.svg` in 390 × 96 für das Handy, beide mit `preserveAspectRatio="xMidYMid slice"`.
- Die schmale Fassung ist keine verkleinerte breite, sondern zeigt nur Hügel, die Kirche und Bäume. Wegweiser und Zelt würden bei 96 px Höhe winzig.
- Mindestens drei Lagen. Links oben bleibt eine Ruhezone frei.
- Die Szene wird in D2 noch auf keiner Seite eingesetzt, das kommt mit D3 und D4.

## 3. `lib/bilder.ts`

- `export const vignetten = [...] as const`, `type Vignette` und `vignetteBild(name)` → `bilder/vignetten/${name}.svg`
- `szeneBild('kirchweg' | 'kirchweg-schmal')` → `bilder/szenen/<name>.svg`
- `leerBild()` und `LeerBild` bleiben als Schnittstelle bestehen, liefern aber die Vignette gleichen Namens (`lagerfeuer`, `lichtung`, `wegweiser`). Die alten Dateien unter `bilder/leer/` werden entfernt, wenn nichts anderes sie nutzt. Der Umsetzer prüft das per Suche.

## 4. Leerzustand

- `Leer.svelte` zeigt die Vignette quadratisch in 112 × 112 auf einer Kachel: Petrol 50 (`--farbe-petrol-50` bzw. das passende Token), Radius 16, nach Designbild §4.2 „Hintergrund“ und Entwurfsfläche „Dialoge und Zustände“.
- Nie gestreckt: feste Breite und Höhe, `object-fit: contain`.

## 5. Musterseite

- `/muster` bekommt zwei neue Abschnitte:
  - „Vignetten“: alle elf Vignetten im Raster, jeweils auf der Kachel und mit Namen darunter
  - „Szene“: Kirchweg breit, darunter die schmale Fassung in 390 px Breite
- Die Bühnen-Beispiele nutzen jetzt Vignetten: Leuchter bei „Du bist dran“, Zelt bei „Lager 2027“.

## 6. Tests

- `lib/bilder.spec.ts` prüft jede neue Datei wie bisher:
  - Sie existiert und hat die richtige `viewBox`.
  - Sie enthält keine fremden Farben außerhalb der Palette, keinen Text, kein Skript und keine externen Verweise, so wie die bestehenden Prüfungen es schon für die anderen Bilder tun.
  - Ergänzt wird: Bei Vignetten ist die `viewBox` genau `0 0 160 160`, und Gelb `#fdc638` kommt höchstens in einem Element vor (Regel „Gelb genau einmal“). Die Flamme mit Lichthof zählt als ein Motivteil; reicht die Elementzählung dafür nicht, prüft der Test stattdessen auf höchstens zwei Vorkommen und nennt die Abweichung.
- Das Skript bleibt deterministisch. `node tools/bildwelt/bilder.mjs` zweimal laufen lassen erzeugt dieselben Dateien.
- E2E `muster.e2e.ts` läuft weiter grün, ohne seitliches Scrollen.

## 7. Nicht in D2

- Kein Einsatz auf Seiten (D3 bis D6).
- V9 bis V17 kommen nach Bedarf in D6.
- Keine Fotos und keine KI-Bilder.
