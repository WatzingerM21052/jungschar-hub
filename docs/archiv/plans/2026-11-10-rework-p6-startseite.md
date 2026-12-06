# Rework P6 – Startseite: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> Dieser Plan wird laut `docs/archiv/design-rework-2.0/fable-auftrag.md` in einer Sitzung von Fable selbst umgesetzt (Planung, Gestaltung, Umsetzung, Sichtung). Er legt Schnittstellen, Texte und Gestaltung genau fest; der Code entsteht direkt in den Tasks.

**Goal:** Die Startseite der Familien-, Jugend- und Mitgliedskonten folgt Brief §6.1 (Begrüßung, nächstes Erlebnis, Aufgaben kompakt, Neuigkeiten, Weitere Erlebnisse) und liegt in einer zusammenhängenden Landschaft, deren Ebenen Phase 4 nur noch austauscht.

**Architecture:**

- Reine Logik in `lib/neuigkeiten.ts` (drei Quellen, 30 Tage, neueste zuerst) und `lib/startseite.ts` (Aufgaben-Zusammenfassung, Entdecken-Karten je Rolle). Zustandslesende Zusammenstellung in `lib/demo/neuigkeitenJetzt.svelte.ts`, damit Startseite und `/neuigkeiten` dieselbe Liste zeigen.
- `BottomSheet.svelte` ist die gemeinsame Sheet-Hülle für Profilmenü, Glocke und Aufgaben-Liste.
- `AufgabenZeile.svelte` (Zeile plus Dialog bzw. Sheet), `ErlebnisKarten.svelte` (Entdecken-Kacheln) und `Landschaft.svelte` (Ebenen aus `lib/landschaft.ts`, Bilder in `static/landschaft/`).
- `routes/+page.svelte` setzt die Teile zusammen; `routes/neuigkeiten/+page.svelte` ist die Liste aller Neuigkeiten.

**Tech Stack:** SvelteKit 3, Svelte 5 (Runen), TypeScript 6, vitest (`*.spec.ts` Node, `*.svelte.spec.ts` Browser), Playwright (`*.e2e.ts`), Lucide über `lib/icons.ts`.

**Spezifikation (verbindlich):** `docs/archiv/specs/2026-11-10-rework-p6-startseite-design.md` · **Bildsprache:** `docs/design-rework-2.0/art-direction.md`

## Global Constraints

- **Texte:** Deutsch. „wird protokolliert“ steht nirgends. Feste Texte dieses Pakets: „Aufgaben“, „{n} offen“, „{n} dringend“, „Alles erledigt“, „Neuigkeiten“, „Alle Neuigkeiten“, „Weitere Erlebnisse“, „Gerade nichts geplant“, „Gerade kein Dienst geplant“, „Gerade gibt es nichts Neues.“
- **Daten:** Neuigkeiten enthalten keine Gesundheitsdaten und keine Nachnamen, nur Titel und Link. Infos der Leitung sehen nur Eltern-Konten. Alben nur nach Sichtbarkeit (siehe Entscheidung E-P6-1).
- **Klickziele** mindestens 44 px. **Kein `transform`/`translate`/`scale` bei `:hover` oder `:active`.** Bewegung nur auf Landschaftsebenen und auf der Sheet-Hülle, nie auf Klickzielen, und nicht bei `prefers-reduced-motion: reduce`.
- **Kontrast:** Jeder Text steht auf `--flaeche`, `--akzent` oder dem Himmel (`#e6f4f5` bis `#f3f7f6`); kein Text direkt auf Hügeln, Wiese oder Boden. WCAG AA.
- **Icons** nur aus `lib/icons.ts`, keine Emoji; `icons.spec.ts` bleibt grün.
- **Aufgaben-Liste** öffnet nie von selbst.
- **Landschaft** nur auf `/` für Eltern, Jugendliche und Mitglieder, nicht für die Leitung.
- **Datum:** Testdaten relativ zum Stichtag, jeder Stichtag vom 13.10. bis 12.12. muss passen. Reine Logik bekommt `heute` als Parameter.
- **Nicht anfassen:** `routes/leitung/+page.svelte` und Komponenten unter `lib/components/leitung/` (P7 läuft parallel). `lib/demo/aufgabenJetzt.svelte.ts` nur ergänzen.
- **Tests lokal:** `npx vitest --run --maxWorkers=2`, Playwright nur einzelne Dateien; Port 4173 belegt → eigene Config auf 4174.
- **Commits:** nur explizite Pfade, vor dem Push `git show --stat`, Nachricht endet mit der Co-Authored-By-Zeile der Sitzung.

## Entscheidungen dieses Plans

| Nr. | Entscheidung | Grund |
|---|---|---|
| E-P6-1 | Als Neuigkeit erscheinen für Familien-, Jugend- und Mitgliedskonten nur Alben der Stufen „Alle Familien der Jungschar“ und „Öffentlich“. Alben „Nur wer dabei war“ erscheinen dort nicht, für die Leitung alle. | Wer dabei war, kennt der Demo-Zustand nicht (`/galerie` zeigt bis Backend #38 alle Alben). Im Zweifel die sicherere Variante. |
| E-P6-2 | `ausgeschrieben` (Aktionen) und `veroeffentlicht` (Alben) werden wie `startInfos` beim Laden relativ zum Stichtag gesetzt (`aktionenAm(heute)`, `albenAm(heute)`). | R6: An jedem Stichtag gibt es frische und ältere Inhalte. |
| E-P6-3 | Die Tauschbörse der Jugendlichen steht nicht mehr als eigener Block auf der Startseite. Die Karte „Minis“ unter „Weitere Erlebnisse“ zeigt „{n} suchen eine Vertretung“. | Spez. §2 nennt den Block nicht mehr; die Information bleibt erreichbar. |
| E-P6-4 | Der Link „Alle Termine im Kalender“ wandert als „Im Kalender ansehen“ bzw. „Zum Dienstplan“ in die Karte „Nächstes Erlebnis“. | Ein Ziel pro Karte, kein loser Link über der Landschaft. |
| E-P6-5 | Abschnittstitel stehen als kleine Etiketten auf `--flaeche` (Pille), nicht frei auf der Landschaft. | Kontrast an jeder Stelle der Landschaft. |
| E-P6-6 | Parallax über CSS Scroll-Timelines (`animation-timeline: scroll()`), ohne JavaScript. Browser ohne Unterstützung zeigen die Landschaft statisch. | Spez. §4: keine Scroll-Handler. |
| E-P6-7 | Für die Leitung bleibt `/` wie bisher (Link „Zum Leitungsraum“), ohne Landschaft. | Brief §6.3, P7 gestaltet den Leitungsraum. |

## Dateiübersicht

| Datei | Aufgabe |
|---|---|
| `src/lib/components/BottomSheet.svelte` (neu) | Sheet-Hülle: modaler `<dialog>`, Griff, Wischen ab 80 px, Hintergrund, Esc |
| `src/lib/components/ProfilMenue.svelte`, `Glocke.svelte` | nutzen `BottomSheet` |
| `src/lib/components/bottom-sheet.svelte.spec.ts` (neu) | Komponententest der Hülle |
| `src/lib/demo/aktionen.ts`, `galerie.ts` | Felder `ausgeschrieben`, `veroeffentlicht`; `aktionenAm`, `albenAm` |
| `src/lib/neuigkeiten.ts` + `.spec.ts` (neu) | `neuigkeitenFuer`, `artIconNeuigkeit` |
| `src/lib/demo/neuigkeitenJetzt.svelte.ts` (neu) | `meineNeuigkeiten(heute)` aus dem Demo-Zustand |
| `src/lib/startseite.ts` + `.spec.ts` (neu) | `aufgabenKurz`, `erlebnisKarten` |
| `src/lib/icons.ts` | neu: `sparkles`, `circle-check`, `image` (Lucide) |
| `src/lib/components/AufgabenZeile.svelte` (neu) | Zeile, Dialog (PC), Sheet (Handy) |
| `src/lib/components/ErlebnisKarten.svelte` (neu) | Kacheln „Weitere Erlebnisse“ |
| `src/lib/landschaft.ts`, `src/lib/components/Landschaft.svelte` (neu) | Ebenenliste und Darstellung |
| `static/landschaft/ebene-*.svg` (neu) | fünf Ebenen, eigene Grafik |
| `src/lib/components/AppRahmen.svelte` | Inhalt ohne Innenabstand und Höchstbreite, wenn die Landschaft da ist |
| `src/routes/+page.svelte` | neuer Aufbau |
| `src/routes/neuigkeiten/+page.svelte` (neu) | alle Neuigkeiten |
| `src/lib/navigation.ts` | „Start“ ist auch auf `/neuigkeiten` aktiv |
| `src/routes/startseite*.svelte.spec.ts`, `startseite.e2e.ts`, `leitung.e2e.ts` | angepasst und ergänzt |
| `docs/quellen/README.md`, `docs/datenschutz-pruefliste.md`, `docs/STAND.md` | Bildrechte, Prüfpunkt, Stand |

## Schnittstellen

```ts
// lib/demo/aktionen.ts
type AktionDetail = { /* wie bisher */ ausgeschrieben: string /* ISO */ };
function aktionenAm(heute: string): AktionDetail[]; // herbstausflug −24 T, sternsingen −11 T, lager-2027 −5 T, jeweils 9:00
const aktionen: AktionDetail[]; // = aktionenAm(Stichtag von heute), bleibt veränderbar

// lib/demo/galerie.ts
type Album = { /* wie bisher */ veroeffentlicht: string /* ISO */ };
function albenAm(heute: string): Album[]; // erntedank −8 T, start −16 T, lager-2026 −90 T, jeweils 17:30
const alben: Album[]; // = albenAm(Stichtag von heute)

// lib/neuigkeiten.ts
type NeuigkeitArt = 'info' | 'aktion' | 'album';
type Neuigkeit = { id: string; art: NeuigkeitArt; titel: string; unter: string; pfad: string; zeit: string };
const NEUIGKEIT_TAGE = 30;
function neuigkeitenFuer(e: {
  rolle: Rolle;            // wirkende Rolle
  gruppen: string[];       // Gruppen der eigenen Kinder (nur für Infos)
  infos: GruppenInfo[];
  aktionen: AktionDetail[];
  alben: Album[];
  heute: string;           // ISO-Tag
}): Neuigkeit[];           // neueste zuerst, höchstens 30 Tage alt, nichts aus der Zukunft
const neuigkeitIcon: Record<NeuigkeitArt, IconName>; // info: megaphone, aktion: aktionen, album: galerie

// lib/startseite.ts
function aufgabenKurz(aufgaben: { dringend?: boolean }[]): string; // '' | '1 offen' | '3 offen · 1 dringend'
type ErlebnisKarte = { id: 'aktivitaeten' | 'minis' | 'galerie' | 'pass' | 'spiele'; label: string; pfad: string; icon: IconName };
function erlebnisKarten(rolle: Rolle, hatMinis: boolean): ErlebnisKarte[];
// eltern: aktivitaeten, galerie, pass, spiele · jugend: [minis], aktivitaeten, galerie, spiele · leitung: []

// lib/demo/neuigkeitenJetzt.svelte.ts
function meineNeuigkeiten(heute: string): Neuigkeit[];

// lib/landschaft.ts
type Ebene = { id: string; bild: string; anker: 'oben' | 'unten'; versatz: number; hoehe: number; tiefe: number; handy?: { versatz?: number; hoehe?: number } };
const ebenen: Ebene[]; // Reihenfolge = Stapelung von hinten nach vorn
```

**Texte der Neuigkeiten:**

| Art | `titel` | `unter` | `pfad` | `zeit` |
|---|---|---|---|---|
| info | Betreff | „Info der {Gruppenname}“ | `/mehr/infos#{id}` | Sendezeit |
| aktion | Titel der Aktion | „{Zeitraum} · {statusText}“ | `/aktionen/{id}` | `ausgeschrieben` |
| album | „Neues Album: {Titel}“ | „{n} Fotos“ | `/galerie` | `veroeffentlicht` |

## Gestaltung

**Idee:** Die Seite ist ein Weg vom Himmel zum Lagerplatz. Oben steht die Begrüßung frei im Morgenhimmel über fernen Hügeln. Die Inhalte liegen als ruhige Flächen über der Wiese. Am Ende der Seite wartet der Lagerplatz mit Zelt, Wegweiser und Feuer, darunter der Schnitt durch die Erde.

- **Ebenen** (hinten nach vorn): Himmel als CSS-Verlauf; `ebene-wolken` (oben, mit Sonne); `ebene-huegel` (oben, ferne Hügel); `ebene-wald` (oben, Waldrand, geht in die Wiese über); Wiese als CSS-Verlauf bis zum Boden; `ebene-lager` (unten, Zelt, Wegweiser, Feuer, Bäume am Rand); `ebene-boden` (unten, Erdschichten).
- **Parallax:** Wolken sinken beim Scrollen um 70 px, Hügel um 36 px, Wald um 14 px; der Lagerplatz kommt von 28 px weiter unten herauf. Die Wolken treiben zusätzlich sehr langsam (90 s, hin und zurück). Bei `prefers-reduced-motion: reduce` und ohne Scroll-Timeline steht alles still.
- **Begrüßung:** Datum in `--text-klein`, „Hallo, {Name}“ in DM Serif Display `clamp(32px, 6vw, 44px)`. Darunter am Handy 40 px, am PC 56 px Luft für die Hügel.
- **Nächstes Erlebnis:** Petrolfarbene Karte mit Blatt-Ecken (`--radius-blatt-a`), links ein Kalenderblatt (Tag groß in Serif, Monat klein, auf `rgba(255,255,255,.14)`), rechts Überzeile, Titel in Serif 26 px, Ort, Kinder-Marke, unten rechts der Link (44 px, weiß, unterstrichen bei Hover).
- **Aufgaben:** eine weiße Zeile mit `--radius-mittel`, links Icon im Kreis (`list-checks`, bei dringend gelber Punkt mit Ring wie bisher), „Aufgaben“ als Überzeile, darunter „3 offen · 1 dringend“ in 700, rechts Chevron. Ohne Aufgaben: gleiche Zeile ohne Knopf, Icon `circle-check` in `--erfolg`, „Alles erledigt“.
- **Neuigkeiten:** eine Fläche mit `--radius-gross`; Etikett „Neuigkeiten“ mit Icon `sparkles`; der erste Beitrag groß (Icon-Kachel 52 px in der Farbe der Art, Titel Serif 22 px, Zeile, relative Zeit), der zweite als schmale Zeile mit Trennlinie; unten rechts „Alle Neuigkeiten“.
- **Weitere Erlebnisse:** Etikett, darunter Kacheln: am Handy zwei Spalten, ab 720 px vier. Jede Kachel weiß, `--radius-mittel`, Icon-Kreis 44 px, Titel 700, Vorschau in `--text-klein`. Hover: Rahmen in `--akzent`, Fläche `--akzent-hell`, keine Bewegung.
- **Am PC** (ab 960 px): Inhalt höchstens 1080 px breit; „Nächstes Erlebnis“ und rechts daneben Aufgaben plus Hinweise (7 : 5), darunter Neuigkeiten über die volle Breite, dann die vier Kacheln. Die Lesereihenfolge im DOM bleibt 1 bis 5.
- **Einblenden:** Beim ersten Anzeigen blenden die Abschnitte nacheinander ein (nur `opacity`, 60 ms versetzt, 260 ms), nicht bei reduced motion.
- **Seitenende:** 220 px (Handy) bzw. 260 px (PC) freier Lagerplatz unter den Kacheln.

---

### Task 1: `BottomSheet.svelte` auslagern (reine Umstellung)

**Files:** Create `src/lib/components/BottomSheet.svelte`, `src/lib/components/bottom-sheet.svelte.spec.ts`. Modify `ProfilMenue.svelte`, `Glocke.svelte`.

**Interfaces:** Produces

```svelte
<BottomSheet {offen} onschliessen={() => …} id? klasse? ariaLabel? ariaLabelledby? ariaDescribedby? {kopf}>…</BottomSheet>
```

`offen` steuert `showModal()`/`close()`. `onschliessen` meldet Esc, Zurück-Geste, Tipp auf den Hintergrund und Wischen ab 80 px; der Aufrufer setzt daraufhin seinen Zustand. `kopf` (Snippet) steht im Ziehbereich unter dem Griff. `klasse` landet am `<dialog>` (Glocke: `glocke-sheet`, Test). Inhalt nur, solange `offen`.

- [ ] Komponententest: öffnet mit `offen`, Inhalt nur offen im Dokument, Esc ruft `onschliessen`, Tipp auf den Hintergrund ruft `onschliessen`, Wischen über 80 px ruft `onschliessen`, unter 80 px nicht.
- [ ] Hülle bauen (Markup und CSS aus `Glocke.svelte` Zeilen 280–313 und 555–603).
- [ ] `ProfilMenue.svelte` und `Glocke.svelte` umstellen; eigenes Sheet-CSS und Zieh-Logik dort löschen.
- [ ] `npx vitest --run --maxWorkers=2 src/lib/components` grün, dazu `profilmenue.e2e.ts` und `glocke.e2e.ts` im Projekt `handy`.
- [ ] Commit „Rework P6: BottomSheet auslagern“.

### Task 2: Neuigkeiten-Logik und Daten

**Files:** Modify `src/lib/demo/aktionen.ts`, `src/lib/demo/galerie.ts`. Create `src/lib/neuigkeiten.ts`, `src/lib/neuigkeiten.spec.ts`, `src/lib/demo/neuigkeitenJetzt.svelte.ts`. Bestehende Specs, die Aktionen oder Alben von Hand bauen, um die neuen Felder ergänzen.

- [ ] Tests zuerst (`neuigkeiten.spec.ts`): Eltern sehen Infos ihrer Gruppen, Jugend und Leitung keine; geschlossene Aktionen fehlen; Album „teilnehmende“ fehlt für Eltern und Jugend, erscheint für die Leitung; 30-Tage-Grenze (30 Tage alt ja, 31 nein); nichts aus der Zukunft; Sortierung neueste zuerst; kein Nachname in `titel`/`unter`; für jeden Stichtag vom 13.10. bis 12.12. liefern `aktionenAm`, `albenAm` und `startInfos` den Eltern mindestens zwei Neuigkeiten und keine davon liegt in der Zukunft.
- [ ] Felder und `…Am`-Funktionen, dann `neuigkeitenFuer`, dann `meineNeuigkeiten` (Rolle `demo.rolle`, Gruppen aus `eigeneKinder()`, `demo.infos`, `aktionen`, `demo.alben`).
- [ ] `npm run check`, Unit-Tests grün, Commit „Rework P6: Neuigkeiten“.

### Task 3: Aufgaben-Zeile und Erlebnis-Karten

**Files:** Create `src/lib/startseite.ts`, `src/lib/startseite.spec.ts`, `src/lib/components/AufgabenZeile.svelte`, `src/lib/components/ErlebnisKarten.svelte`, `src/lib/components/aufgaben-zeile.svelte.spec.ts`. Modify `src/lib/icons.ts`.

- `AufgabenZeile` bekommt `aufgaben: Aufgabe[]` und `kinder: FamilienKind[]`. Ab 960 px modaler `<dialog>` in der Optik von `Erklaerung.svelte` (Titel „Aufgaben“, Schließen-Knopf mit Icon `x` und `aria-label="Schließen"`), darunter `BottomSheet`. Jede Zeile ist ein Link (`resolve(a.pfad)`), Klick schließt. Dringende zuerst (kommt sortiert aus `startAufgaben`), mit gelbem Punkt und verstecktem Text „dringend: “. Fokus nach dem Schließen zurück auf die Zeile. Routenwechsel schließt.
- Knopf: `aria-haspopup="dialog"`, zugänglicher Name „Aufgaben: 3 offen · 1 dringend“.

- [ ] Tests: `aufgabenKurz` (0, 1, 3 mit 1 dringend, 2 mit 2 dringend); `erlebnisKarten` je Rolle; Komponente: Text Einzahl/Mehrzahl, „Alles erledigt“ ohne Knopf, nach dem Rendern kein offener Dialog, Klick öffnet, Esc schließt und Fokus liegt auf dem Knopf, Klick auf einen Eintrag schließt, erste Zeile ist die dringende.
- [ ] Umsetzen, Tests grün, Commit „Rework P6: Aufgaben-Zeile und Erlebnis-Karten“.

### Task 4: Landschaft

**Files:** Create `src/lib/landschaft.ts`, `src/lib/components/Landschaft.svelte`, `static/landschaft/ebene-wolken.svg`, `ebene-huegel.svg`, `ebene-wald.svg`, `ebene-lager.svg`, `ebene-boden.svg`. Modify `src/lib/components/AppRahmen.svelte`, `docs/quellen/README.md`.

- Jede Ebene ist ein `<div>` mit `background-image`, `background-size: auto 100%`, `background-position: center bottom`, `background-repeat: no-repeat` (Wolken, Lager) bzw. `repeat-x` (Hügel, Wald, Boden; diese SVGs sind nahtlos kachelbar). `aria-hidden="true"`, `pointer-events: none`.
- `Landschaft.svelte` liegt `position: absolute; inset: 0; overflow: hidden; z-index: 0` im Seiten-Wrapper `.welt` (`position: relative; isolation: isolate`), der Inhalt darüber mit `z-index: 1`.
- `AppRahmen`: `.inhalt:has(:global(.welt))` bekommt `padding: 0; max-width: none`; die Startseite setzt ihre Abstände selbst.
- Die SVGs entstehen mit einem kleinen Node-Skript (nicht im Repo) nach der Art Direction, werden von Hand nachbearbeitet und als statische Dateien eingecheckt.

- [ ] Ebenen zeichnen, im Browser bei 390 px und 1440 px sichten, bis die Staffelung stimmt.
- [ ] Parallax und Wolkentreiben in `@media (prefers-reduced-motion: no-preference)` und `@supports (animation-timeline: scroll())`.
- [ ] Eintrag in `docs/quellen/README.md` (eigene Grafik, ersetzbar in Phase 4).
- [ ] Commit „Rework P6: Landschaft“.

### Task 5: Startseite und `/neuigkeiten`

**Files:** Modify `src/routes/+page.svelte`, `src/lib/navigation.ts`, `src/routes/startseite-notfallkarte.svelte.spec.ts`, `src/routes/startseite.e2e.ts`, `src/routes/leitung.e2e.ts`. Create `src/routes/neuigkeiten/+page.svelte`, `src/routes/startseite-aufbau.svelte.spec.ts`.

- Regionen und ihre Namen: „Als Nächstes …“ bzw. „Dein nächster Dienst …“ (`aria-labelledby="naechstes-titel"`, wie bisher), „Aufgaben“, „Neuigkeiten“, „Weitere Erlebnisse“.
- Vorschauzeilen der Kacheln: Aktivitäten „{n} Aktion(en) mit offener Anmeldung“ bzw. „Aktionen und Minis“; Minis „{n} sucht/suchen eine Vertretung“ bzw. „Dienstplan und Tausch“; Galerie „Neues Album: {Titel}“ (jüngste Album-Neuigkeit) bzw. „{n} Alben“; Abenteuer-Pass „{n} Abzeichen gesammelt“; Spielesammlung „{n} Spiele“.
- `/neuigkeiten`: Rücklink „Start“, `SeitenKopf` „Neuigkeiten“, Liste (Icon der Art, Titel, Zeile, Datum über `relativeZeit`), Leerzustand `Leer` „Gerade gibt es nichts Neues.“

- [ ] Tests anpassen: Notfallkarte-Test öffnet die Aufgaben-Liste; Freiwillig-Tests entfallen, dafür „offene Aktion steht unter Neuigkeiten, beendete nicht“; neue Datei prüft Reihenfolge der Regionen für Eltern, Sophie und Elias und dass für die Leitung keine Landschaft da ist.
- [ ] E2E: Reihenfolge der Abschnitte, Aufgaben-Dialog (PC) und -Sheet (Handy) samt Esc, Info über die Aufgaben-Liste öffnen gilt als gelesen, „Alle Neuigkeiten“, `/neuigkeiten` scrollt nicht seitwärts, reduced motion: `animation-name` der Ebenen ist `none`.
- [ ] Seite bauen, `npm run check`, `npm run lint`, vitest, betroffene E2E-Dateien einzeln.
- [ ] Commit „Rework P6: Startseite und Neuigkeiten“.

### Task 6: Sichtung, Doku, PR

- [ ] `npm run build`, Vorschau auf Port 4175, Sichtung in Brave (PC) für Elternteil, Sophie, Elias, Katrin; 390 px mit Playwright (Screenshots oben, Mitte, unten).
- [ ] Kontrast der Texte nachrechnen (Himmel gegen `--text` und `--text-leise`).
- [ ] `docs/datenschutz-pruefliste.md` (Neuigkeiten), `docs/STAND.md` §0, `docs/archiv/verlauf/` falls dort P-Pakete geführt werden.
- [ ] `main` nachziehen, `git show --stat`, Push, PR, CI, Squash-Merge.

## Zustandsketten (für das Review)

| Nr. | Ausgang | Aktion | Erwartung |
|---|---|---|---|
| 1 | Eltern, Aufgaben vorhanden | Seite lädt | Zeile „{n} offen …“, kein Dialog offen |
| 2 | 1 | Klick auf die Zeile (PC) | modaler Dialog „Aufgaben“, dringende zuerst, Fokus im Dialog |
| 3 | 2 | Esc | Dialog zu, Fokus auf der Zeile |
| 4 | 1 | Tipp auf die Zeile (Handy) | Bottom Sheet, Wischen ab 80 px schließt |
| 5 | 2 | Klick „Neue Info der Füchse lesen“ | `/mehr/infos`, Info gilt als gelesen; zurück auf Start zählt die Zeile eins weniger |
| 6 | alle Aufgaben erledigt | Seite lädt | „Alles erledigt“, kein Knopf |
| 7 | Eltern, Kinder-Filter „Jonas“ | Seite | Aufgaben, nächstes Erlebnis nur für Jonas; Neuigkeiten unverändert (Infos aller eigenen Gruppen) |
| 8 | Leitung stellt Album auf „Nur wer dabei war“ | Eltern-Start | Album-Neuigkeit verschwindet, Galerie-Kachel zeigt die Anzahl |
| 9 | Leitung schickt Info an die Füchse | Eltern-Start | Info ist erster Beitrag und zugleich Aufgabe |
| 10 | Sophie (Jugend, Mini) | Start | „Dein nächster Dienst“, Kachel Minis zuerst, keine Infos unter Neuigkeiten |
| 11 | Katrin (Leitung) auf `/` | Seite | Link „Zum Leitungsraum“, keine Landschaft |
| 12 | reduced motion | Start | Ebenen ohne Animation, Abschnitte ohne Einblenden |
| 13 | Glocke bzw. Profilmenü am Handy | öffnen, Esc, Hintergrund, Wischen | Verhalten wie vor der Umstellung (P4/P5-Tests grün) |
