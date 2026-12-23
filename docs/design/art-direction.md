# Art Direction der Bildwelt (Phase 4)

**Stand:** 11. November 2026 · **Grundlage:** Designbrief §4 und §4.1, Tokens in `apps/web/src/lib/design/tokens.css` · **Status:** gilt. Entscheidung der Projektleitung vom 11.11.2026: Die Bildwelt entsteht zuerst als eigene SVG-Serie (umgesetzt, siehe §9). Higgsfield ist vorgemerkt, sobald es ein Abo gibt; im Free-Plan ließ sich kein Bild erzeugen.

Dieses Dokument legt fest, wie jede Illustration im Jungschar-Hub aussieht. Es gilt für erzeugte Bilder (Higgsfield) genauso wie für die handgebauten SVG-Ebenen der Startseite aus P6. Wer ein Bild erzeugt oder zeichnet, hält sich an §1 bis §6 und beginnt jeden Prompt mit dem Baustein aus §7.

## 1. Leitsatz

**Ein früher Sommermorgen am Lagerplatz, als Papierschnitt gesehen.** Die Welt besteht aus wenigen, klar geschnittenen Flächen, die wie Lagen aus mattem Papier hintereinander liegen. Die Tiefe entsteht durch Staffelung und Luftperspektive, nicht durch Details. Die Bilder wirken ruhig, warm und echt, wie eine Gegend, die es im Hausruckviertel geben könnte.

## 2. Stil

| Merkmal | Festlegung |
|---|---|
| Technik | Flächige Illustration in gestaffelten Lagen (Papierschnitt-Anmutung), weiche Verläufe innerhalb einer Fläche, feines Papierkorn |
| Konturen | Keine schwarzen Umrisslinien. Formen trennen sich über Helligkeit und Farbe |
| Formen | Organisch und leicht unregelmäßig, große ruhige Bögen, wenige Spitzen (Fichten, Zeltfirst) |
| Detailgrad | Fern: nur Silhouetten. Mitte: Baumgruppen, Weg. Nah: einzelne Gräser, Steine, Zeltnähte. Höchstens ein Blickfang pro Bild |
| Realismus | Glaubwürdige Proportionen und Perspektive, aber vereinfacht. Nicht fotorealistisch, nicht cartoonhaft, keine Fantasy, keine Gesichter |
| Lebewesen | Vögel und kleine Tiere nur als kleine Silhouetten. **Keine Menschen, keine Kinder, keine Figuren** |

## 3. Farbe

Die Bilder verwenden nur Abstufungen der App-Farben. Je weiter weg, desto heller und kühler (mehr Petrol), je näher, desto satter und wärmer (mehr Grün und Ocker).

| Bildteil | Farben | Token-Bezug |
|---|---|---|
| Himmel | `#e6f4f5` oben, `#f3f7f6` Mitte, `#fbf3e0` am Horizont | `--farbe-petrol-50`, `--farbe-grund`, aufgehelltes `--farbe-ocker-hell` |
| Ferne Hügel | `#c9e2e3`, `#a9cfd1` | Töne zwischen `--farbe-petrol-100` und `--farbe-petrol-500` |
| Mittlere Hügel, Waldrand | `#7fb5ad`, `#4f928c`, `#2f6f6a` | `--farbe-petrol-700` mit Grünanteil |
| Naher Wald, Silhouetten | `#1f5a58`, `#0b4a50` | `--farbe-petrol-900` |
| Wiese | `#d9e4b0` (Licht), `#b9d6a8`, `#9cc48c`, `#7fae72` (Schatten) | zwischen `--farbe-wappen-gruen` und `--farbe-ocker-hell` |
| Weg, Sand, Zeltstoff | `#f1e7d2`, `#e3d2ae`, `#cdb07a` | `--farbe-ocker-hell`, `--farbe-ocker` |
| Erde, Holz | `#a17d49`, `#7f5f33`, `#6e5226`, `#4d3a1c` | `--farbe-ocker`, `--farbe-ocker-dunkel` |
| Akzent (sparsam) | `#fdc638` für Wimpel, Sonne, Feuerschein; `#b8312f` nur als kleiner Punkt | `--farbe-gelb`, `--farbe-wappen-rot` |

- Gelb höchstens auf 3 % der Bildfläche, Rot höchstens als einzelnes kleines Detail.
- Kein reines Schwarz, kein reines Weiß, keine Neonfarben, keine violetten oder rosa Töne.
- Schatten sind dunklere, kühlere Töne derselben Fläche, nie Grau.

## 4. Licht und Perspektive

- **Licht:** weiches Morgenlicht von links oben, tief stehende Sonne außerhalb oder am Rand des Bildes. Lange, weiche Schatten nach rechts unten. Leichter Dunst zwischen den Lagen.
- **Blick:** leicht erhöhte Augenhöhe (etwa 2 m), gerade nach vorn. Horizont im oberen Drittel. Keine Vogelperspektive, keine Froschperspektive, keine Weitwinkelverzerrung.
- **Staffelung:** immer mindestens drei Lagen (fern, Mitte, nah). Die nächste Lage ist die dunkelste oder die wärmste.
- **Ruhezonen:** Jedes Bild hat mindestens ein Drittel ruhige Fläche (Himmel oder Wiese), über der Text oder eine Karte stehen kann.

## 5. Wiederkehrende Motive

Diese drei Motive tauchen in der ganzen App auf und sehen überall gleich aus. Sie stehen nie alle drei groß im selben Bild.

1. **Zelt mit Wimpel:** einfaches Firstzelt aus hellem Stoff (`#f1e7d2`), offener dreieckiger Eingang in dunklem Petrol, kurzer Mast am First mit einem gelben dreieckigen Wimpel, der nach rechts weht. Entspricht dem Icon `aktionen` in `lib/icons.ts`.
2. **Wegweiser:** ein Holzpfosten mit zwei unbeschrifteten Brettern in Pfeilform, eines nach links, eines nach rechts, leicht versetzt. **Nie mit Schrift.**
3. **Kleines Lagerfeuer:** drei bis vier gekreuzte Scheite in einem Ring aus hellen Steinen, eine kleine, ruhige Flamme in Gelb mit ockerfarbenem Kern, ein dünner Rauchfaden.

Dazu als leise Details: Fichten und runde Laubbäume gemischt, ein geschwungener Weg, Grasbüschel, einzelne Steine, zwei bis drei Vögel am Himmel.

## 6. Do und Don't

| Do | Don't |
|---|---|
| Wenige große Flächen, klare Staffelung | Kleinteilige Wimmelbilder |
| Farben aus §3 | Fremde Farbwelten, kräftige Sonnenuntergänge, Nachtbilder |
| Leere Ruhezonen für Inhalte | Blickfang in der Bildmitte, wo später Text steht |
| Motive aus §5, immer gleich gebaut | Wohnwagen, Autos, Gebäude mit erkennbarer Architektur, Kirchen als Hauptmotiv |
| Natur der Gegend: Mischwald, sanfte Hügel, Wiese, Bach | Hochgebirge, Palmen, Meer, Wüste |
| Keine Menschen | Kinder, Gesichter, Hände, Gruppenbilder, auch nicht als Silhouette |
| Keine Schrift im Bild | Logos, Wappen, Marken, Schilder mit Text, Wasserzeichen |
| Ebenen mit transparentem Hintergrund, wo die App schichtet | Fertige Collagen mit eingebranntem Rahmen oder Schatten am Bildrand |

**Datenschutz und Kinderschutz:** Kein Bild zeigt Menschen oder täuscht eine echte Gemeinschaft vor (Brief §4). Keine Stockfotos. Als Vorlage für erzeugte Bilder dienen nur eigene Entwürfe, nie fremde Fotos.

## 7. Prompt-Grundlage

Jeder Prompt besteht aus dem festen Stilbaustein, dem Motiv und dem Format. Der Stilbaustein bleibt wörtlich gleich:

```text
Layered paper-cut landscape illustration, flat matte shapes stacked in depth, soft
gradients inside each shape, subtle paper grain, no outlines. Early summer morning,
soft warm light from the upper left, light haze between layers, atmospheric
perspective: distant layers pale teal, near layers richer green and warm ochre.
Strict palette: pale sky #e6f4f5 to cream #fbf3e0, teal hills #c9e2e3 #a9cfd1 #4f928c,
deep teal forest #1f5a58 #0b4a50, meadow greens #d9e4b0 #b9d6a8 #7fae72, ochre path and
earth #e3d2ae #a17d49 #6e5226, tiny accents of warm yellow #fdc638. Gentle rolling
hills of Upper Austria, mixed forest of spruces and round deciduous trees. Calm,
friendly, believable, simplified. Eye-level view, horizon in the upper third.
No people, no children, no faces, no animals in the foreground, no text, no letters,
no logos, no signs with writing, no buildings, no frame, no watermark.
```

**Motivbausteine** (einer pro Bild, danach das Format):

| Zweck | Motiv |
|---|---|
| Startseite, Musterbild | `Wide meadow clearing at a forest edge, a winding sandy path leading from the foreground into the hills, a small ridge tent of pale canvas with a yellow triangular pennant on the right third, large calm sky on the upper half, empty calm meadow in the center.` |
| Startseite, Ebenen | je Ebene einzeln mit `isolated on transparent background`: Wolken, ferne Hügel, Waldrand, Wiese mit Lagerplatz, Bodenschnitt mit Erdschichten |
| Aktion Lager | `Campsite at the forest edge with three pale ridge tents, one with a yellow pennant, a small campfire in a ring of stones in the foreground.` |
| Aktion Ausflug | `A wooden signpost with two blank arrow boards at a fork of a sandy path, hills behind.` |
| Aktion Sternsingen (Winter) | gleicher Stil, Zusatz `light snow on hills and spruces, a single large pale-yellow star low in the sky`, Palette kühler |
| Empty State | `A single small campfire in a ring of pale stones on an empty meadow, lots of empty space around it.` |
| Galerie-Platzhalter | `An empty clearing with soft light beams between spruces, a path leading in.` |
| Abzeichen | `Round embroidered patch, flat paper-cut style, single motif centered: <Motiv>, teal border ring, on transparent background.` |

**Formate:** Startseite und Titelbilder 16:9 (Handy-Ausschnitt mittig, Motiv im rechten Drittel bleibt am PC sichtbar), Aktionskarten 3:2, Abzeichen 1:1 transparent, Empty States 4:3. Auflösung mindestens 2k für Titelbilder, 1k für Abzeichen. Ablage als WebP unter `apps/web/static/bilder/` bzw. `static/landschaft/`, Herkunft und Prompt in `docs/quellen/README.md`.

## 8. Prüfliste vor der Übernahme eines Bilds

- [ ] Keine Menschen, keine Schrift, keine Logos, keine Gebäude.
- [ ] Farben stammen sichtbar aus §3, Gelb nur als kleiner Akzent.
- [ ] Licht von links oben, Horizont im oberen Drittel, mindestens drei Lagen.
- [ ] Motive aus §5 sehen aus wie in den bisherigen Bildern.
- [ ] Ruhezone für Inhalte vorhanden; Text auf einer Karte davor bleibt gut lesbar.
- [ ] Ausschnitt bei 390 px und bei 1440 px geprüft.
- [ ] Eintrag mit Prompt, Modell und Datum in `docs/quellen/README.md`.

## 9. Umsetzung als SVG-Serie (11. November 2026)

Die Serie wird nicht von Hand gezeichnet, sondern mit zwei kleinen Skripten erzeugt. So bleiben Zelt, Wegweiser, Lagerfeuer, Bäume und Farben überall gleich, und jedes Bild lässt sich nachbauen.

| Was | Dateien | Erzeugt mit | Eingebaut in |
|---|---|---|---|
| Startseiten-Landschaft (seit 6.12. wieder die Ebenen von P6, mit Tageszeit) | `apps/web/static/landschaft/ebene-*.svg`, erzeugt mit `tools/bildwelt/landschaft.mjs` | Ebenen fest, Himmel, Ton, Mond, Sterne und Feuerschein je Tageszeit (`lib/tageszeit.ts`) | `Landschaft.svelte`, `lib/landschaft/ebenen.ts` |
| Welten je Theme (6.12.): Alm, Zeltlager, Hofkirchen, Klar, Wald-Bento, Kirchenjahr, Wald-Abenteuer, Sonnenwiese; Wald bleibt Standard | `static/landschaft/<welt>/ebene-{huegel,wald,lager,boden,licht}.svg` | `tools/bildwelt/landschaft-themes.mjs` (Bausteine in `landschaft-kit.mjs`) | `Landschaft.svelte` über `ebenenFuer(theme)`, Vergleich `/muster/landschaften` |
| Szenen je Tageszeit (6.12.): 4–6 je Welt und Tageszeit, auch im Wald | `static/landschaft/<welt>/szene-<zeit>-<id>.svg`, Leuchtendes in `…-licht.svg` | `tools/bildwelt/landschaft-szenen.mjs` (Figuren in `landschaft-figuren.mjs`), schreibt auch `lib/landschaft/szenen-liste.ts` | `Landschaft.svelte`, Auswahl `lib/landschaft/szenenwahl.ts` |
| Fußzeilen-Kulisse je Theme (6.12.): Wald behält die Wiesenkulisse, sonst Ausschnitt der Welt mit derselben Szene | dieselben Dateien wie Welten und Szenen | – | `WeltKulisse.svelte` in `Fusszeile.svelte`, Szene über `aktuelleSzene` |
| Hell/Dunkel (7.12., #41): dunkle Palette je Theme in Nachtfarben, im Dunkeln immer die Nachtfassung der Welten und Szenen, Papier gedämpft hell (`.hell-bleiben`), Leitungs-Dorf abgedunkelt | – | – | `dunkel.css` aus `tools/darstellung/dunkel.mjs`, Schalter in den Einstellungen |
| Aktions-Titelbilder (3:2): Herbstausflug, Sternsingen, Jungscharlager, Ersatzbild (neu gezeichnet 23.12.) | `static/bilder/aktionen/` | `node tools/bildwelt/titelbilder.mjs` | Aktionskarten und Aktionsdetail |
| Album-Cover (16:10): Erntedank, Jungschar-Start, Lager, Ersatzbild | `static/bilder/alben/` | ebenso | Galerie |
| Vignetten (D2, 160 × 160): Zelt, Wegweiser, Lagerfeuer, Leuchter, Weihrauchfass, Altarglocke, Vortragekreuz, Gewand, Kalenderblatt, Kirche, Lichtung | `static/bilder/vignetten/` | `node tools/bildwelt/bilder.mjs` | `Leer.svelte` (Eigenschaft `bild`), `Buehne.svelte`, Musterseite |
| Szene „Kirchweg“ (D2), breit und schmal | `static/bilder/szenen/` | ebenso | noch nicht eingesetzt (D3/D4) |
| Abzeichen: sechs Aufnäher des Katalogs und der freie Platz | `static/bilder/abzeichen/` | `titelbilder.mjs`, der freie Platz `bilder.mjs` | `AbenteuerPass.svelte` |
| Fundstücke: Flasche, Kappe, Schuh, Jacke, Federpennal, Fundkiste | `static/bilder/fundstuecke/` | `tools/bildwelt/fundstuecke.mjs` (23.12., natürliche Formen, Falten, Nähte) | Fundbüro (Feld `bild` am Fundstück) |
| Weggabelung der Fehlerseite (23.12.); Himmel und Wegweiser kommen aus der App | `static/bilder/szenen/weggabelung.svg` | `tools/bildwelt/weggabelung.mjs` | `routes/+error.svelte` |
| Feinzeichnung (23.12.): Verläufe, Material und Details über Briefen, Rezepten, Vignetten, Kirchweg; Gras auf der Wiese, Bäume beim Einloggen, Bäume und Zweig hinter Briefen und Rezepten | `static/bilder/`, `static/landschaft/{wiese,rand-links,rand-rechts}.svg` | `tools/bildwelt/bilder-fein.mjs`, `bilder-fein2.mjs`, `fuellen.mjs` | überall dort, `Landschaft.svelte` |

- **Zuordnung:** `apps/web/src/lib/bilder.ts`. Unbekannte Inhalte bekommen das Ersatzbild ihrer Familie. Kommt später ein echtes, freigegebenes Foto, füllt es dieselbe Fläche.
- **Titelbilder (23.12.):** werden auf der Detailseite bis 3:1 beschnitten, Wichtiges gehört bei 1200 × 800 zwischen y 230 und 575.
- **Verkleinern:** `npm run build` lässt am Ende SVGO über alle SVGs im Build laufen (`tools/bildwelt/verkleinern.mjs`). Die Dateien im Repo bleiben, wie die Skripte sie schreiben.
- **Neues Bild:** im Skript einen Block ergänzen (Bausteine `landschaft()`, `zelt()`, `wegweiser()`, `feuer()`, `fichte()`, `laubbaum()`), Skript laufen lassen, in `lib/bilder.ts` eintragen. Der Test `lib/bilder.spec.ts` prüft, dass jede Datei da ist und keine Schrift, kein eingebettetes Bild und keine fremde Adresse enthält.
- **Welten und Szenen (6.12.):**
  - Das Lagerbild jeder Welt hat keine Menschen. Figuren kommen aus der Szene, die als eigene Ebene mit denselben Maßen über dem Lagerplatz liegt. Das Feuer steht in allen Welten an derselben Stelle (M − 22, y 246), darum passen die Feuer-Szenen überall.
  - Figuren stehen vorn (Füße bei y 250–263) und damit vor allem im Lagerbild. Das Wichtige liegt in der Mitte, am Handy ist nur M ± 235 zu sehen.
  - Tagsüber leuchtet nichts. Laternen, Fackeln und Taschenlampen leuchten nur in den Licht-Dateien, die abends und nachts über dem Ton liegen.
  - Die Startseite zieht die Szene wie aus einem Kartenstapel je Welt und Tageszeit: jede kommt dran, zufällige Reihenfolge, keine Wiederholung an der Stapelgrenze (localStorage `jh.szene.<welt>.<zeit>`).
  - Kachelnde Ebenen (Hügel, Wald, Boden) müssen bei x = 0 und 2400 zusammenpassen: Wellen nur mit ganzen Perioden über 2400, nichts über den Rand ragen lassen.
- **Abweichung von §7:** Die Serie ist SVG statt WebP (klein, scharf auf jedem Bildschirm, zusammen unter 250 kB). Die Prompt-Grundlage in §7 bleibt für eine spätere Higgsfield-Runde stehen.
- **Später mit Higgsfield:** zuerst die großen Flächen (Startseiten-Ebenen, Aktions-Titelbilder), ein Musterbild zur Freigabe, dann die Serie. Abzeichen, Leerzustände und Fundstücke können SVG bleiben.
