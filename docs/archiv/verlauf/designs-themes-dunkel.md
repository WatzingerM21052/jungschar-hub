# Verlauf: Designs, Themes, Welten und Hell/Dunkel (6.–8.12.2026)

Aus `STAND.md` §0 ausgelagert am 8.12.2026. Der aktuelle Stand steht immer in [STAND.md](../../STAND.md). Davor: [Designplan bis Paket 9](designplan-bis-paket-9.md).

## PRs

| PR   | Commit  | Inhalt                                                                                                                                                                                                                                                      |
| ---- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #172 | 9d6c413 | Startseite wieder mit der gezeichneten Landschaft samt Tageszeit                                                                                                                                                                                            |
| #173 | 15af7ae | Jungschar-Ausweis auf „Meine Kinder“, Minis-Plan für alle Rollen gleich, „Gesucht“ mit einheitlichen Karten, Nacht-Durchsicht (Blättern überall, „Als Nächstes“, „Dabei seit“)                                                                              |
| #175 | b565418 | „Jungschar seit“ und „Minis seit“ getrennt, Anmeldeliste „Sortieren: Anmeldung · Gruppe · Name“, Abenteuer-Pass im Stammblatt im Papier-Stil des Ausweises (`stammblatt/AusweisKarte.svelte`), beendete Aktionen zeigen „14 von 30 dabei“ |
| #177 | 8449d96 | E2E wieder grün; „Bitte erledigen“ zeigt zwei Sachen plus „+ n weitere“ (Helfer `alleSachenZeigen` in `lib/e2e-hilfen.ts`)                                                                                                                                  |
| #178 | ab58054 | Neuigkeiten veredelt: Zeitleiste, „Erst das Neue“, „Anschlagbrett“; Infos der Leitung als Brief mit „Gelesen“ (`infoBestaetigt`, `infoLesestand`), Leitung sieht „x von y Familien haben gelesen“                                                          |
| #179 | e9696b1 | Aktionen-Karten und Minis-Plan als Designs wählbar                                                                                                                                                                                                          |
| #180 | 332b6f8 | Designs-Werkstatt: alle Varianten in einem Dialog                                                                                                                                                                                                           |
| #181 | 260c7f2 | Startseite „Als Nächstes“ als Karte, Wochenband, Kalenderblatt oder Fahrplan                                                                                                                                                                               |
| #182 | 7c0ca69 | Themes-Editor: neun Farbkleider                                                                                                                                                                                                                             |
| #183 | fbff166 | Themes-Feinschliff: Erkennungszeichen auf allen Kartenflächen                                                                                                                                                                                               |
| #184 | 755fa6a | Eigene Welt je Theme auf Startseite und Einloggen, wechselnde Szenen je Tageszeit (`lib/landschaft/szenenwahl.ts`, Vergleich `/muster/landschaften`); Actions sparen (CI nur an PRs, E2E nur lokal)                                                         |
| #185 | 48f7fd1 | Fußzeile: im Wald die Wiesenkulisse, sonst ein Ausschnitt der Theme-Welt mit derselben Szene (`WeltKulisse.svelte`, `aktuelleSzene`)                                                                                                                       |
| #186 | 3888d4e | Hell/Dunkel als eigener Schalter (#41)                                                                                                                                                                                                                      |
| #187 | 2fe47f3 | Dunkel: Nachtfassung statt Schwarz, Kontrast-Scan aller Seiten (89 Stellen behoben), Standard „Wie das Gerät“                                                                                                                                              |

Dependabot #160, #161, #174 gemergt 6.12.

## Paket 9: Familienseiten veredelt (abgeschlossen 6.12.)

- **Meine Kinder:** je Kind ein Jungschar-Ausweis (`components/meinkind/KindAusweis.svelte`, Logik `lib/meinkind/ausweis.ts`) mit Gruppenszene, Alter, „Jungschar seit“ und „Minis seit“, fünf Pass-Plätzen (ab dem sechsten Abzeichen „+n“), den nächsten zwei Terminen (am Handy einer) und drei Stempeln (Stammblatt, Notfallkarte, Einwilligungen). Ab 820 px drei Spalten per Container-Abfrage.
- **Neuigkeiten** siehe #178. Hinweis auf die Lesebestätigung nur auf der Datenschutzseite („Wer was sieht“), K4 in der Prüfliste angepasst.
- **Startseite „Als Nächstes“** (Entwurf 2xxRH2GSpqfP1djG5VQmv1): Standard bleibt die Karte (`components/start/AlsNaechstes.svelte`).

## Designs-Werkstatt (6.12.)

Einstellungen → „Designs gestalten“ öffnet `components/designs/DesignWerkstatt.svelte`: Bereiche links mit Mini-Skizze, große lebende Vorschau `DesignSkizze.svelte`, Varianten als Karten; am Handy zwei Schritte. Speicher `lib/darstellung/designs.svelte.ts` (`DESIGNS`, `fuer` alle/familie/leitung, localStorage `jh.design.<bereich>`, der Pass behält `jh.pass.ansicht`). Welche Bereiche jemand sieht, regelt `designSicht()` in `demo/bereich.svelte.ts`; Leitung, die zugleich Elternteil ist, sieht auch Meine Kinder und den Pass.

| Bereich                            | Varianten                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| Neuigkeiten                        | Zeitleiste · Erst das Neue · Anschlagbrett                                      |
| Minis-Plan                         | Zeitleiste · Wochenband · Messbuch                                              |
| Plan-Kopf                          | Kopfband · Titelblatt · Kalenderblatt · Bücherregal                             |
| Aktionen                           | Eintrittskarte · Bühne · Programmheft                                           |
| Anmeldungen & Küche (Leitung)      | Leitstand · Aktionsbühne · Tagesblatt mit Drucken                               |
| Meine Kinder (Familie)             | Ausweis · Ausweis klassisch · Familienmappe · Erst das Wichtige                 |
| Startseite (Familie)               | Karte · Wochenband · Kalenderblatt · Fahrplan                                   |
| Abenteuer-Pass                     | Wanderkarte · Heft                                                              |
| Galerie                            | Fotoalbum · Pinnwand                                                            |
| Spielesammlung                     | Bildkarten · Karteikarten                                                       |
| Archiv                             | Reiter · Aktenschrank · Kacheln (Zugang bleibt das Uhr-Symbol je Seite)         |
| Anwesenheit (Leitung)              | Sitzkreis · Garderobe · Lagerfeuer                                              |
| Kinder der Gruppe (Leitung)        | Zeilen mit Steckbrief · Steckbriefe · Nach Jahrgang                             |
| Abzeichen (Leitung)                | Werkbank · Sammeltafel (`AbzeichenTafel.svelte`, Tippen vergibt mit Rückgängig) |

## Themes und Welten (6.12.)

- **Themes-Editor** (Entwurf AWyU5kXR1MgNRizYSW1aUz): Einstellungen → Darstellung → „Theme wählen“ öffnet `components/designs/ThemeWerkstatt.svelte` mit Live-Vorschau `ThemeVorschau.svelte` (eigenes `data-theme`). Neun Themes: Wald (Standard), Klar, Wald-Bento, Kirchenjahr (Akzent folgt der liturgischen Zeit über `data-kirchenzeit`), Wald-Abenteuer, Zeltlager, Alm, Hofkirchen, Sonnenwiese.
- Werte in `lib/design/themes.css` (Wald bleibt in `tokens.css`), Speicher `lib/darstellung/themes.svelte.ts` (`jh.theme`), vor dem ersten Bild gesetzt von `static/theme-start.js` (eigene Datei wegen späterer CSP). Die Leiste hat eigene Werte `--leiste*`, `--navigation` bleibt überall die dunkle Farbe. Erkennungszeichen über `--muster-*`, `--karte-*`, `--streifen`, `--ueberschrift-form`. Schriften selbst ausgeliefert (`lib/darstellung/schriften.ts`, nur latin). Kontraste aller Themes in `themes.spec.ts`.
- **Welten:** Jedes Theme hat eine eigene Welt auf Startseite und Einloggen, mit Szenen je Tageszeit; Szenen-Übersicht als [Artifact](https://claude.ai/artifact/VnB49Hk5DErYLjcaJVbMDT) (221 Szenen). Einzelheiten in der [Art Direction §9](../../design-rework-2.0/art-direction.md).

## Hell/Dunkel (7.–8.12., #41)

- **Schalter** unter Darstellung: Wie das Gerät (Standard seit 8.12.), Hell, Dunkel. Speicher `lib/darstellung/modus.svelte.ts` (`jh.modus`). Dunkel setzt `data-modus="dunkel"` am <html>, schon in `static/theme-start.js`; Hell setzt kein Attribut und sieht genau aus wie vorher.
- **Paletten** je Theme und Kirchenzeit in `lib/design/dunkel.css`, erzeugt von `tools/darstellung/dunkel.mjs` (OKLCH, Nachtfarben statt Schwarz, bricht bei zu wenig Kontrast ab). Nicht von Hand ändern, steht in `.prettierignore`.
- **Im Dunkeln ist immer Nacht** (`szenenZeit` in `lib/tageszeitDokument.ts`): Welten, Szenen, Fußzeilen und Minis-Himmel zeigen ihre Nachtfassung. Das Leitungs-Dorf bekommt Nachthimmel im Seitenton und wird abgedunkelt.
- **Tokens**, die hell genau den alten Wert haben: `--text-stark` (Schrift statt `--navigation`), `--flaeche-zart` (statt `--farbe-petrol-50`), `--auf-navigation`; nur dunkel: `--akzent-tief` für große Akzentflächen. `--farbe-petrol-50` im Dunkeln nie überschreiben, daraus entsteht `--navigation-text`.
- **Papier** (`.hell-bleiben`): Info-Brief, Datumsstempel, Anschlagbrett, Ausweise, Fundbüro-Anhänger, Pass-Wanderkarte; im Dunkeln leicht gedämpft.
- **Geprüft:** 64 helle Vergleichsbilder pixelgleich; Kontrast-Scan (`tools/darstellung/kontrast-scan.mjs`) über alle Seiten, 9 Themes, Familie und Leitung, PC und Handy: erst 89 Stellen, danach keine.
- **Typische Fallen** beim Scan: feste Farben als Schrift (Ocker dunkel, Wappenrot, Liturgie-Rot, jetzt im Dunkeln hell), `color: #fff` auf Tokens, die im Dunkeln hell werden (dann `var(--akzent-text)`), Kreise mit `--farbe: var(--akzent)` (am Element `--akzent: var(--akzent-tief)` setzen).
