# Design-Runde, Baustein B1: Grundlagen

**Stand:** 2. November 2026, vom Projektinitiator freigegeben („passt mal so“). Ein detaillierteres **Design Rework 2.0** liefert der Projektinitiator später. B1 ist die Vorarbeit dafür: ein kleines, festes Regelwerk statt vieler Einzelwerte.

**Grundlage:** Design-Bericht (Ist-Stand 1.11.), privates Artifact „Design-Bericht Jungschar-Hub“ (https://claude.ai/artifact/MbZc4FPigF5UUSztvjEWvJ), Rohtexte lokal unter `.superpowers/brainstorm/design-bericht/teil-a-system.md` (Kap. 1–3 mit allen Ist-Werten).

**Ziel:** Die App sieht danach gleich aus, nur ruhiger und einheitlicher. Inhalte und Abläufe ändern sich nicht.

**Reihenfolge der Bausteine (entschieden 1.11.):**
1. B1 Grundlagen
2. B2 Erklären: ⓘ-Erklärung im Dialog überall, ein Wortschatz („anmelden“ nur für Aktionen usw.)
3. B3 Kompakt: kompakte Listenzeile, Dialoge statt offener Formulare, Reiter am Handy

Danach folgen die Bereiche, zuerst die Familie.

## 1. Farben (`lib/design/tokens.css`)

**Status-Tokens:** je ein Satz, alle bisherigen Einzelwerte darauf umstellen.

| Zweck | Tokens | ersetzt |
|---|---|---|
| gut | `--erfolg` (Schrift/Icon), `--erfolg-flaeche`, `--erfolg-rand` (bestehen seit D2b) | `#1f4a22` (InfoBox), `#1f5a24` (StatusChip), `#e3f1e4`, `#e7f3e7` |
| Achtung | `--warnung` (= bisher `--farbe-warnung` `#b42318`), `--warnung-flaeche`, `--warnung-rand` | `#7a1c14` (InfoBox), `#8a1f17` (StatusChip) |
| Hinweis, Vorschlag | unverändert (`--hinweis`, `--vorschlag-*`) | – |

**Gruppenfarben als Tokens.** Sie gelten überall gleich, also in Terminliste (5-px-Rand), Kalender-Punkt, Marken und Legende:

| Gruppe | Token | Richtwert |
|---|---|---|
| Füchse | `--gruppe-fuechse` | Fuchs-Orange, z. B. `#c8611c` |
| Wichtel | `--gruppe-wichtel` | `--farbe-petrol-500` `#019aaa` |
| Adler | `--gruppe-adler` | Blau, z. B. `#3566b8` |
| Minis | `--gruppe-minis` | `--farbe-ocker` `#a17d49` |
| Pfarre | `--gruppe-pfarre` | `--farbe-wappen-gruen` `#3b7a3f` |
| Aktion | `--gruppe-aktion` | dunkleres Gelb, z. B. `#c79400` |
| unbekannte Gruppe | `--gruppe-sonst` | neutrales Grau, z. B. `#7b8a8c` (nicht mehr Akzent-Petrol) |

- **Kontrast:** Jede Gruppenfarbe als Rand bzw. Punkt hat mindestens 3:1 gegen `--flaeche`. Wird sie als Fläche mit Schrift genutzt, braucht sie 4,5:1. Die Richtwerte dürfen dafür angepasst werden.
- **Neue Gruppen:** Gruppen, die man in der Verwaltung neu anlegt, bekommen der Reihe nach eine Farbe aus einer kleinen Zusatzpalette, oder `--gruppe-sonst`. Was einfacher in den Bestand passt, entscheidet der Umsetzer und begründet es.

**Kinder- und Avatarfarben:**
- Die Kinderfarben bekommen eine eigene Palette, die mit keiner Gruppenfarbe kollidiert, z. B. Violett, Pink, Dunkeltürkis. `--farbe-kind-1` ist dann nicht mehr Rostrot.
- Die Avatarfarben der Konten nutzen diese Palette bzw. die Rollenfarben. Keine Person hat zwei Avatarfarben, und Rot ist keine Avatarfarbe (Admin Johanna bisher Wappen-Rot).
- **Helles Petrol-Grau** `#8fc3c7` wird zum Token `--navigation-leise`.
- **Hart codiertes Weiß** für Schrift auf Akzent bzw. Navigation wird `--akzent-text` bzw. passende Rollen-Tokens. Das gilt nur, wo es eindeutig ist.

## 2. Ecken

Es gibt nur noch vier Radien plus Kreis:

| Token | Wert | für |
|---|---|---|
| `--radius-gross` (= bisher `--radius-karte`) | 26 px | Karten, Dialog, Leerzustand, Pass |
| `--radius-mittel` | 16 px | Terminzeilen, InfoBox, Meldungen (Toast), Menüs (`MehrMenue`), Kacheln unter „Mehr“, Felder, Konto-Kacheln, Notrufnummer |
| `--radius-klein` | 8 px | Menüeinträge, Theme-Vorschau, kleine Bilder |
| `--radius-pille` | 999 px | Knöpfe, Chips, Navigation, Etiketten |
| Kreis | 50 % | Avatare, Punkte, Sticker |

- **Blatt-Ecken:** `--radius-blatt-a` und `--radius-blatt-b` bleiben als Wald-Besonderheit.
- **Alte Werte:** Alle bisherigen 4, 6, 10, 12, 13, 14, 18, 20 und 22 px fallen auf den nächstpassenden der drei Radien. Zusammengesetzte Sonderformen bleiben (Aktiv-Strich der unteren Leiste, `AusweisKarte` oben gerundet).

## 3. Schrift

| Stufe | Schrift | Größe | für |
|---|---|---|---|
| Seitentitel h1 | Serif | wie heute (`clamp(30px, 4.5vw, 42px)`) | `SeitenKopf` |
| Abschnitt / Karte (h2) | Serif 400 | **22 px** | alle bisherigen 21/22/24 px |
| Unterabschnitt (h3) | Sans 700 | **17 px** | alle bisherigen 15–19 px |
| Fließtext | Sans 400 | 16 px | unverändert |
| Klein (Hilfe, Meta) | Sans | **13 px** | |
| Etikett (Chips, Status) | Sans 700 | **12 px** | |
| Überzeile | Sans 700, Großbuchstaben, 0.08em | **12 px** | alle bisherigen 11/12/13 px und 0.06/0.1em |

- **Tokens:** Die Größen werden als Tokens geführt (`--text-h2`, `--text-h3`, `--text-klein`, `--text-etikett`, `--text-ueberzeile`).
- **Ausnahmen:** Sonderfälle mit eigenem Zweck bleiben, nämlich Notrufnummer, Gruppen-Code, Sticker, Seitenleisten-Marke und untere Navigation (11 px).
- **Aufräumen:** `--schrift-hand` wird nirgends genutzt und entfällt.

## 4. Abstände

- **Skala:** Die vorhandene Skala `--abstand-1` bis `-6` (4/8/12/16/22/32 px) wird tatsächlich genutzt: für `gap`, Innen- und Außenabstände in den Bausteinen und auf den Seiten.
- **Zwischenwerte:** 2, 6, 10, 14, 18 und 28 px fallen auf den nächsten Skalenwert. Ausnahme sind Haarlinien wie 2 px zwischen Navigationspunkten.
- **Karten:** Innenabstand einheitlich `--abstand-4` (16 px), Dialog `--abstand-5` (22 px).
- **Seitenrand:** unverändert (Handy 16 px, PC 32/40 px).

## 5. Knöpfe

- **Höhe:** Alle Knöpfe sind einheitlich 44 px hoch (`min-height`), auch der Dialog (heute 46 px) und die selbstgebauten Hauptknöpfe in `InfosSchicken`, `TerminePlanen`, `AbzeichenVergeben`, `leitung/minis` und in den Einstellungen.
- **`Knopf.svelte`:** Wo möglich, nutzen alle Knöpfe die Komponente statt eigener Kopien.
- **Hover und Aktiv:** Sie bekommen eine sichtbare Farbänderung je Variante (haupt/neben/leise/gefahr), etwa etwas dunklere Fläche bzw. `--akzent-hell`-Fläche. Kein `transform`, kein Hüpfen.
- **Felder:** Eingabefelder sind ebenfalls 44 px hoch (heute 46 px).

## 6. Seitenkopf

- **Rücklink:** Auf allen Unterseiten des Leitungsraums und im Protokoll steht nur noch der Rücklink („← Leitungsraum“ bzw. „← Verwaltung“). Die Großbuchstaben-Überzeile mit demselben Wort („LEITUNGSRAUM“, „VERWALTUNG“) entfällt.
- **Stammblatt:** Der Rücklink heißt „← Gruppe {Name}“ und führt zur Gruppe. Die Überzeile „GRUPPE FÜCHSE“ entfällt.

## Nicht in B1

- ⓘ-Erklärungen und Wortschatz (B2)
- Listenzeilen, Dialoge statt offener Formulare, Reiter (B3)
- inhaltliche Änderungen an Seiten
- ein dunkles Theme

## Tests

- **Bestehende Tests** bleiben grün, Zähler werden nur angepasst, wenn ein Element wirklich wegfällt (Überzeile im Seitenkopf).
- **Token-Test:** Ein kleiner Test bzw. ein `grep`-Check im Report belegt, dass in `src/**/*.svelte` keine hart codierten Status-Grün/Rot-Hexwerte und keine Radien außer den Tokens (Ausnahmen begründet) mehr vorkommen.
- **Gruppenfarben:** Komponententest, dass Terminzeile und Kalender-Punkt dieselbe Farbe pro Gruppe nutzen (Füchse ≠ Kind-1).
- **Sichtprüfung:**
  - Handy 390 px und PC: Start, Kalender (Liste und Monat), Leitungsraum, Stammblatt, Verwaltung, Mehr, Dialog, Meldung.
  - Vorher/nachher-Screenshots in den SDD-Ordner.
