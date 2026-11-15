# Rework P9c: Minis-Katalog und Kirchenjahr

**Stand:** 15. November 2026 · Vorgänger: P9a (#125), P9b (#126) · Mockups: `.superpowers/brainstorm/1906-1794768420/content/` (lokal, nicht im Repo)

## 1. Ziel

Der Minis-Plan wird „lebendiger, wie unser Papier-Miniplan“: Jeder veröffentlichte Plan wird eine **Ausgabe** mit Titelblatt in der Farbe ihrer Zeit im Kirchenjahr, und alle Ausgaben stehen in einem **Katalog**, durch den man blättert. Im Fokus steht immer der aktuelle Plan.

P9c liefert die **Grundfunktion** dafür. Bildwelt (Logo, Minis-Figuren, Motive, Plakat) macht später Fable in P9d. P9c baut deshalb feste Plätze mit einfachen Platzhalter-Motiven, die P9d nur austauscht.

## 2. Entscheidungen (15.11.2026)

| ID      | Frage                  | Entscheidung                                                                                                                                                                                 |
| ------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-P9c-1 | Wo gilt der neue Look? | Überall: Reiter „Plan“ auf /minis und auf /leitung/minis, später auch das Plakat (P9d).                                                                                                      |
| E-P9c-2 | Logo                   | Eigenes SVG-Signet „Minis Hofkirchen“; in P9c ein schlichter Platzhalter, die Gestaltung macht P9d.                                                                                          |
| E-P9c-3 | Kirchenjahr            | Farbe und Titelbild **pro Ausgabe** kräftig; in den Wochen nur fein (schmaler Farbstrich), damit sie nicht zugepackt wirken.                                                                 |
| E-P9c-4 | Katalog                | Variante B „Regal mit Titelbildern“, dazu Umschalter „Kompakt“ (Farbbänder, Variante C), „Gehe zu“ mit Datum und „Heute“.                                                                    |
| E-P9c-5 | Archiv                 | Im Regal nur aktuelle und künftige Ausgaben; ältere im **Archiv**. Familien und Leitung sehen es, **12 Monate**, ältere Ausgaben werden nicht mehr gezeigt (echtes Löschen mit dem Backend). |
| E-P9c-6 | Titel                  | Automatisch aus dem Kirchenjahr, von der Leitung änderbar (beim Veröffentlichen und danach), dazu ein optionaler **Gruß**.                                                                   |
| E-P9c-7 | Voreinstellung         | Ausführlich; die Wahl Ausführlich/Kompakt wird je Gerät gemerkt.                                                                                                                             |
| E-P9c-8 | Reihenfolge            | Erst Grundfunktion (P9c, P9e Familien, P9f Leitung), dann Bildwelt (P9d), dann Extras. Kein Sommer-Modus: Auch in den Ferien gelten feste Teams.                                             |

## 3. Kirchenjahr (`lib/minis/kirchenjahr.ts`, neu, reine Logik)

```ts
export type Zeit =
  | "advent"
  | "weihnachten"
  | "jahreskreis"
  | "fastenzeit"
  | "ostern"
  | "pfingsten";
export function ostersonntag(jahr: number): string; // ISO-Tag, Gauß/Meeus
export function zeitAm(tag: string): Zeit; // Zeit an diesem Tag
export function zeitDerWoche(beginn: string): Zeit; // = zeitAm(Sonntag der Woche)
export const zeitName: Record<Zeit, string>; // „Advent“, „Weihnachtszeit“, „Zeit im Jahreskreis“, „Fastenzeit“, „Osterzeit“, „Pfingsten“
export const zeitFarbe: Record<Zeit, "violett" | "weiss" | "gruen" | "rot">;
export function ausgabeTitel(beginnTage: string[]): string; // automatischer Titel aus den Wochen
export function leitendeZeit(beginnTage: string[]): Zeit; // erste Zeit des Titels (Farbe, Motiv)
```

Grenzen (römischer Kalender, Österreich):

- **Advent:** ab dem 1. Adventsonntag (vierter Sonntag vor dem 25.12.) bis 23.12.
- **Weihnachtszeit:** 24.12. bis einschließlich Fest der Taufe des Herrn = Sonntag nach dem 6.1. (in Österreich bleibt Erscheinung des Herrn am 6.1.; ist der 6.1. selbst ein Sonntag, ist es der 13.1.). Die Woche, die mit diesem Sonntag beginnt, zählt also noch zur Weihnachtszeit.
- **Fastenzeit:** Aschermittwoch (Ostern − 46) bis Karsamstag. Der Sonntag der Woche entscheidet, also beginnt die Fastenzeit-Farbe mit dem 1. Fastensonntag; eine Woche mit Aschermittwoch bekommt ✦ „Aschermittwoch“ über die Gottesdienste, nicht über die Farbe.
- **Osterzeit:** Ostersonntag bis Samstag vor Pfingsten.
- **Pfingsten:** nur die Woche ab dem Pfingstsonntag (Ostern + 49).
- **Jahreskreis:** alles andere.

Farben: violett (Advent, Fastenzeit), weiß/gold (Weihnachten, Ostern), grün (Jahreskreis), rot (Pfingsten). Rosa (Gaudete/Laetare) und rot (Palmsonntag, Karfreitag) bleiben weg: Die Woche zeigt die Zeit, nicht den Einzeltag.

**Titel:** Wochen je Zeit zählen. **Nur Zeiten mit mindestens 2 Wochen zählen.** Zählt außer Jahreskreis keine Zeit, heißt die Ausgabe „Zeit im Jahreskreis“. Sonst entfällt der Jahreskreis; von den zählenden Festzeiten die zwei mit den meisten Wochen (Gleichstand: frühere), in zeitlicher Reihenfolge. Zwei Zeiten: `zeitKurz` mit „ & “ („Fastenzeit & Ostern“); eine Zeit: `zeitName` („Osterzeit“). `leitendeZeit` = erste Zeit des Titels (bzw. `jahreskreis`). Beispiele: Plan ab 5.4.2026 → „Osterzeit“; ab 5.7.2026 → „Zeit im Jahreskreis“; ab 11.10.2026 → „Advent & Weihnachten“; ab 10.1.2027 → „Fastenzeit & Ostern“.

## 4. Ausgaben (Modell)

```ts
// lib/minis/dienstwochen.ts
export type Ausgabe = {
  id: string;
  beginn: string; // erster Sonntag
  ende: string; // letzter Samstag
  titel?: string; // gesetzt nur, wenn die Leitung ihn geändert hat
  gruss?: string; // max. 140 Zeichen
};
```

- `demo.ausgaben: Ausgabe[]` (neu in `zustand.svelte.ts`). Eine Woche gehört zu der Ausgabe, in deren Zeitraum ihr `beginn` liegt (keine zweite Verweis-ID nötig; Ausgaben überlappen nie, `planVeroeffentlichen` stellt das schon sicher).
- `planVeroeffentlichen(titel?, gruss?)` legt zusätzlich die Ausgabe an. Ein Titel gleich dem automatischen wird nicht gespeichert (`titel` bleibt leer, dann folgt er dem Kirchenjahr).
- Neue Aktion `ausgabeBeschriften(id, { titel, gruss })` mit Rollenprüfung `darfPlanFuehren()` und Umkehr (wie alle P9b-Aktionen). Leerer Titel = automatischer Titel.
- Abgeleitete Funktionen (rein, getestet), in `lib/minis/katalog.ts` (neu):
  - `ausgabeTitelVon(a, wochen)` – eigener oder automatischer Titel
  - `katalog({ ausgaben, heute })` → `{ archiv, aktuell, kuenftig }`: aktuell = die Ausgabe, die heute enthält, sonst die nächste künftige; archiv = beendet und `ende >= heute − 12 Monate`, neueste zuerst; ältere fallen weg.
  - `ausgabeAm(ausgaben, tag)` für „Gehe zu“: Ausgabe mit dem Tag, sonst `null`; liegt der Tag vor der 12-Monats-Grenze, ebenfalls `null` mit Grund `'zu-alt'`, sonst `'kein-plan'`.
- **Testdaten:** Der bestehende Plan ab 11.10.2026 wird die aktuelle Ausgabe (automatischer Titel „Advent & Weihnachten“, Gruß z. B. „Probe für die Christmette: Sa., 19. Dez., 10 Uhr“). Dazu kommen zwei vergangene Ausgaben (Juli–September und April–Juni 2026) mit Fantasie-Teams. Damit ist das Archiv nicht leer. **Keine** künftige Start-Ausgabe: Der Reiter „Neu“ schlägt weiter ab dem 10. Jänner vor (P9b-Tests bleiben gültig).
- **Achtung Gerechtigkeit:** `teamsBilden` zählt bisherige Dienstwochen. Die neuen vergangenen Wochen verändern die vorgeschlagenen Teams. Tests, die konkrete Team-Inhalte erwarten, werden angepasst, nicht die Logik.

## 5. Katalog (Oberfläche)

Neue Komponenten unter `lib/components/minis/katalog/`:

- `MinisKatalog.svelte` – die ganze Fläche. Props: `ausgaben`, `wochen`, `gottesdienste`, `eigeneMinis?: string[]` (gelb hervorheben, nur /minis), `entwurf?` (nur Leitung), `darfBeschriften: boolean`, `heute`.
- `KatalogWerkzeug.svelte` – „Gehe zu“ (`<input type="date">` mit Label), „Heute“, Umschalter Ausführlich/Kompakt (bestehender `Umschalter`).
- `KatalogRegal.svelte` – Buchrücken/Titelbilder der aktuellen und künftigen Ausgaben, am Ende „Archiv“ (öffnet die Archiv-Reihe an derselben Stelle; „Zurück zu aktuell“ führt zurück). Die gewählte Ausgabe ist groß und markiert, Pfeiltasten wechseln (Rolle `tablist` mit `tab`s).
- `AusgabeHeft.svelte` – Titelblatt (Farbe der leitenden Zeit, Signet, Titel, Zeitraum „29. November – 24. Jänner · 9 Wochen“, Gruß, Motiv) und darunter die Wochen.
- `AusgabeBand.svelte` – Kompakt-Darstellung: Farbband mit Titel und Zeitraum; die gewählte Ausgabe aufgeklappt mit einzeiligen Wochen.
- `motive.ts` – `Record<Zeit, Component>` mit schlichten Platzhalter-SVGs plus `Signet.svelte`. P9d tauscht nur diese Dateien.

Wochenzeile (beide Modi): feiner Farbstrich der Zeit (Zeitname als `title`/visuell versteckter Text, Farbe nie alleinige Information), Zeitraum, Namen mit Obermini-Schild wie bisher, „+“ für Minis in Vorbereitung, Feiertage aus den Gottesdiensten mit ✦ in Wappen-Rot, Woche „für alle“ als „Wir bitten ALLE Minis“, laufende Woche „· jetzt“, Wochen mit eigenen Kindern gelb hinterlegt (`--hinweis-flaeche`).

Verhalten:

- Beim Öffnen ist die aktuelle Ausgabe gewählt; „Heute“ kehrt dorthin zurück und scrollt zur laufenden Woche.
- „Gehe zu“ wählt die Ausgabe (auch im Archiv) und scrollt zur Woche; ohne Treffer eine Meldung in `role="status"`: „Für den 3. März gibt es noch keinen Plan.“ bzw. „Pläne älter als 12 Monate sind nicht mehr gespeichert.“
- Ausführlich/Kompakt wird in `localStorage` (`jungschar-hub:minis-katalog-ansicht`) gemerkt, mit `try/catch`; ohne Speicher gilt Ausführlich.
- **Lücke zwischen Plänen:** ohne aktuelle Ausgabe ist die jüngste Archiv-Ausgabe offen, darüber „Der nächste Plan ist noch nicht veröffentlicht.“; ganz ohne Ausgaben „Noch kein Minis-Plan veröffentlicht.“
- **Liturgisch Weiß** wird als Gold/Creme mit sichtbarem Rand gezeigt, nie Weiß auf Weiß.
- Blättern ist ruhig: kein Hüpfen, kein `transform` auf Klickzielen; ein kurzer Übergang nur, wenn `prefers-reduced-motion` nicht gesetzt ist.

Einbau:

- **/minis, Reiter „Plan“:** `MinisKatalog` ersetzt `PlanTabelle`; `eigeneMinis` = Minis der Familie.
- **/leitung/minis, Reiter „Plan“:** `MinisKatalog` mit `darfBeschriften`; im Titelblatt „⋯“ → „Titel und Gruß ändern …“ (Dialog, Rückgängig über die Umkehr). Der Hinweis „Der veröffentlichte Plan ändert sich hier nicht …“ bleibt. Der Knopf „Drucken oder als PDF“ bleibt und druckt die gewählte Ausgabe (`PlanDruck` bekommt die Ausgabe statt aller Wochen; Gestaltung erst P9d).
- **/leitung/minis, Reiter „Neu“:** Über den Wochen das Titelblatt des Entwurfs als Vorschau („So sehen es die Familien“) mit Feldern Titel (Platzhalter = automatischer Titel) und Gruß; „Plan veröffentlichen …“ übernimmt beides. Im Regal des Reiters „Plan“ erscheint der Entwurf schraffiert mit „Entwurf“, nur für die Leitung.
- `PlanTabelle` bleibt nur, wo sie sonst noch verwendet wird; sonst entfällt sie.

## 6. Datenschutz

- Archiv 12 Monate: Eintrag in `docs/datenschutz-pruefliste.md` (Zweck: Nachvollziehen der Dienste; Sichtbarkeit Familien + Leitung; Löschung nach 12 Monaten, mit Backend umzusetzen; Zählung je Mini ohne Plan bleibt für die Gerechtigkeit, kommt in P9f).
- Gruß ist freier Text der Leitung: Hinweis im Dialog „Keine Gesundheits- oder Familiendaten“; max. 140 Zeichen.
- `localStorage` speichert nur die Ansicht, keine Daten.

## 7. Tests

- `kirchenjahr.spec.ts`: Ostern 2025–2030 (bekannte Daten), 1. Advent 2026 = 29.11., Taufe des Herrn 2027 = 10.1., Aschermittwoch/1. Fastensonntag 2027, Pfingstwoche, Titel für typische Ausgaben, Titelregel mit Gleichstand und mit Jahreskreis-Wegfall, `leitendeZeit` = erste Zeit des Titels.
- `katalog.spec.ts`: Einteilung archiv/aktuell/künftig an Stichtagen (in einer Ausgabe, zwischen zwei Ausgaben, nach der letzten), 12-Monats-Grenze, `ausgabeAm` mit allen drei Ergebnissen, eigener Titel vs. automatisch.
- Aktionen: `planVeroeffentlichen` legt Ausgabe an (Titel nur bei Abweichung), `ausgabeBeschriften` mit Rollenprüfung (Negativtest Familie/Leitung ohne Minis-Rolle) und Umkehr nur bei unverändertem Stand.
- Komponenten: Katalog zeigt aktuelle Ausgabe, Regal-Tastatur, Umschalter merkt Wahl (mit und ohne Speicher), „Gehe zu“-Meldungen, eigene Wochen hervorgehoben, Zeitname vorhanden.
- E2E (Handy + PC, echtes Datum, Stichtage 13.10.–12.12. müssen alle gelten): Familie Berger blättert ins Archiv und zurück, springt per Datum, schaltet Kompakt; Markus ändert Titel/Gruß, sieht die Vorschau im Reiter „Neu“, veröffentlicht, die neue Ausgabe steht im Regal.
- Sichtung in Brave (PC) und 390 px mit Playwright: kein waagrechtes Scrollen der Seite, Regal scrollt in sich.

## 8. Nicht in P9c

Plakat-Gestaltung, QR-Code, Kühlschrank-Zettel, Logo- und Figuren-Gestaltung (P9d); „Du bist dran“, Erinnerung, .ics, offline (P9e); Wer war da, Gerechtigkeits-Balken, Vertretungsvorschläge, Dienst-Börse, Ferien, Abschied, Proben, Gewand, Suche (P9f); Teams mit Patron, Kirchenjahr-Rad, „Dieser Sonntag“, Vorlage und alle weiteren Extras (später).
