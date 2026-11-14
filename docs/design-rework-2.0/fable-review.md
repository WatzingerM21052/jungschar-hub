# Gesamt-Review nach P6 und Maßnahmenplan für Phase 3 bis 5

**Stand:** 11. November 2026 · **Geprüft:** `main` plus P6 (PR #103) · **Auftrag:** [fable-auftrag.md](fable-auftrag.md), Teil C

## 1. Wie geprüft wurde

- **Automatisch:** 462 Seitenaufrufe, jede Route je Testkonto (Elternteil, Jugendliche*r, Mitglied ab 18, Leiter*in Katrin, Sarah, Minis Markus, Verantwortliche Theresa, Admin Johanna) bei 390 × 844 px und 1440 × 900 px. Gemessen wurden Konsolenfehler, seitliches Scrollen, Klickziele unter 44 px, Textkontrast gegen die nächste deckende Fläche, Bewegung bei Hover/Active, „wird protokolliert“, Emoji, Überschriften.
- **Gesichtet:** Screenshots aller Seitengruppen am Handy (Familie, Jugend, Mitglied, Leitung, Minis-Verantwortlicher, Admin) und eine Auswahl am PC, dazu die Startseite in Brave (Dialog, Fokus, Parallax).
- **Nicht geprüft:** Screenreader mit echter Sprachausgabe, Zwischenbreiten 960 bis 1199 px, Zustände, die erst durch Aktionen entstehen (eingeschränkte GL, eingeteilte GL, Admin ohne Ursprung, laufende Admin-Übergabe), sehr lange Namen und Texte. Das gehört in Phase 5 (Paket Q1).

**Ergebnis der Messung:** kein Konsolenfehler, kein Absturz, nirgends seitliches Scrollen, kein „wird protokolliert“, keine Bewegung bei Hover oder Active, Emoji nur als Gruppensymbol (erlaubt). Übrig bleiben die Befunde in §2.

## 2. Befunde nach Schwere

Schwere: **A** = widerspricht Brief, Datenschutz oder einer Regel und sollte vor dem nächsten Seitenpaket geklärt sein · **B** = spürbarer Mangel in Bedienung oder Gestaltung · **C** = Kleinigkeit.

### A

| Nr. | Befund | Wo | Maßnahme |
|---|---|---|---|
| A1 | **Allergie-Marke in der Kinderliste neben dem Stammblatt.** Am PC steht links die Liste aller Kinder der Gruppe, bei jedem Kind mit Allergie das Warn-Icon und das Wort „Allergie“. Brief §11.2 will keine sensiblen Daten in Übersichten, die Design-Runde D1 hat die Marke bewusst sichtbar gemacht. | `lib/components/stammblatt/KinderListe.svelte` Z. 34–35, Route `/leitung/gruppe/[kind]` | **Entschieden 11.11. (F1): bleibt.** Die Marke nennt nie, welche Allergie es ist, und nur die Leitung der Gruppe sieht sie. Prüfliste K8. |
| A2 | **Minis zeigt noch liturgische Aufgaben** (Leuchter, Kreuz, Weihrauchfass, Schiffchen), auch auf der neuen Startseite der Jugendlichen. Nach E5 teilt der Plan nur Dienstwochen ein. | `routes/minis`, `routes/leitung/minis`, `lib/demo/minis.ts`, `lib/aufgaben.ts`, `routes/+page.svelte` | Paket P9 (Minis nach E5). |
| A3 | **Galerie zeigt jedem Konto jedes Album**, auch „Nur wer dabei war“. Die Startseite filtert seit P6 schon (E-P6-1), die Galerie selbst nicht. | `routes/galerie/+page.svelte`, `routes/entdecken/+page.svelte` (Zähler) | **Entschieden 11.11. (F2) und umgesetzt:** Galerie und Zähler unter „Entdecken“ zeigen Familien nur Alben für alle Familien und öffentliche (`albumAlsNeuigkeitErlaubt`). Endgültig mit Backend #38. |
| A4 | **Aktionskarten und Aktionsdetail ohne Titelbild**, Galerie, Fundbüro und Abenteuer-Pass mit Farbflächen statt Bildwelt (Brief §9.2, §11.4, §13). | `routes/aktionen`, `routes/aktionen/[id]`, `routes/galerie`, `routes/fundbuero`, `AbenteuerPass.svelte` | Phase 4 (B1 bis B4), hängt an der Freigabe des Musterbilds und am Higgsfield-Guthaben (Frage F3). |

### B

| Nr. | Befund | Wo | Maßnahme |
|---|---|---|---|
| B1 | **Umschalter am Handy abgeschnitten:** Der letzte Reiter ist bei 390 px nicht ganz zu sehen („Tausch (1)“ bei Minis, „Aufnehmen“ in der Gruppe, „Papierkorb“ in der Verwaltung). Brief §8 verlangt umbrechen oder waagrecht nutzbar. | `lib/components/Umschalter.svelte` | Sofort (PR „Review-Kleinigkeiten“): waagrecht scrollbar, der aktive Reiter rückt ins Bild. |
| B2 | **Filter der Spielesammlung laufen am Handy über den Rand** („12 Jahre“ ist angeschnitten). Die Reihe ist waagrecht wischbar (so gebaut), zeigt das aber nicht an. | `lib/components/FilterChips.svelte`, `routes/spiele` | Paket P11: umbrechen oder einen weichen Rand als Hinweis. |
| B3 | **Klickziele unter 44 px:** antippbare Dienst-Chips auf `/minis` (24 px hoch), Sprunglink „Zum Inhalt springen“ (39 px), Footer-Link „Hilfe“ (38 px breit). Nachgeprüft und in Ordnung: Das Badge „Testdaten ⓘ“ und der Chip „Allergie: …“ im Stammblatt sind sichtbar klein, haben aber eine unsichtbar vergrößerte Trefferfläche. | `routes/minis/+page.svelte`, `AppRahmen.svelte`, `Fusszeile.svelte` | Sofort: Sprunglink und Footer-Link. Die Dienst-Chips entfallen mit P9. |
| B4 | **Kontrast knapp unter AA:** „Anmeldeliste im Leitungsraum“ (Petrol auf hellem Ocker, 4,26:1) und „Ansehen“ (Petrol auf hellem Petrol, 4,24:1). | `routes/aktionen/[id]/+page.svelte`, `routes/leitung/gruppe/+page.svelte` | Sofort: `--navigation` statt `--akzent` auf getönten Flächen. |
| B5 | **Seiten „Kein Zugriff“ haben keine Hauptüberschrift** (Minis-Verantwortlicher auf Gruppe, Planen, Aktionen, Verwaltung; GL auf Minis-Dienstplan). | `lib/components/leitung/NichtFreigeschaltet.svelte` bzw. `routes/leitung/+layout.svelte` | P7 bzw. P12 (Leitungsdateien, nicht in diesem Review angefasst). |
| B6 | **Kalender am Handy sehr lang:** jede Terminzeile ist eine hohe Karte mit viel Luft, 12 Termine brauchen über 1500 px. Brief §8 will kompakte Zeilen. | `lib/components/TerminZeile.svelte`, `routes/kalender` | **Erledigt mit P8** (13.11.). |
| B7 | **Fundbüro am Handy:** je Fundstück eine bildschirmhohe Karte mit großer Farbfläche und Buchstabenkreis. | `routes/fundbuero/+page.svelte` | Paket P11 (kompakte Zeile mit kleinem Bild), Bild aus Phase 4. |
| B8 | **Anwesenheit** hat nur „Alle da“. Es fehlen „Alle abwählen“, die Suche bei großen Gruppen und der klare Bezug bei gefilterten Treffern (Brief §11.3). | `lib/components/leitung/Anwesenheit.svelte` | Paket P12. |
| B9 | **Planen:** unter jedem Termin steht ein loser Link „Absagen“, die Liste wird dadurch doppelt so lang. | `lib/components/leitung/TerminePlanen.svelte` | Paket P12 („⋯“-Menü an der Zeile). |
| B10 | **Minis-Verantwortlicher sieht im Leitungsraum Gruppenstunden der Füchse** unter „Die nächsten 7 Tage“, obwohl er nur den Minis-Plan führt. | `routes/leitung/+page.svelte` | **Entschieden 11.11. (F4):** nur Pfarr- und Minis-Termine. Umsetzung in P7 (`routes/leitung/+page.svelte`). |
| B11 | **Startseite auf sehr breiten Fenstern** (über 1500 px): rechts neben dem Inhalt bleibt leere Wiese. | `routes/+page.svelte`, `lib/landschaft.ts` | Phase 4 (B1): Motive rechts setzen. |
| B12 | **Abenteuer-Pass** ist eine Reihe farbiger Kreise, kein „Entdeckerbuch“ (Brief §11.4). | `AbenteuerPass.svelte`, `routes/mehr/pass` | Paket P11 mit Abzeichen-Grafiken aus Phase 4. |

### C

| Nr. | Befund | Wo |
|---|---|---|
| C1 | Footer bricht am Handy so um, dass „Nutzungsbedingungen“ allein in der zweiten Zeile steht und 60 px Höhe kostet. | `Fusszeile.svelte` |
| C2 | „Tausch anfragen“ bricht im Knopf auf zwei Zeilen um. Entfällt mit P9. | `routes/minis` |
| C3 | Aktivitäten-Übersicht und Menü haben am Handy viel leere Fläche unter zwei bzw. sechs Zeilen. Kandidat für ein kleines Bild aus Phase 4. | `routes/aktivitaeten`, `routes/mehr` |
| C4 | Auf `/profil` und `/konto` ist am Handy kein Punkt der unteren Leiste aktiv. Bewusst (Profilmenü), nur festgehalten. | `lib/navigation.ts` |
| C5 | Leerzustand `Leer.svelte` zeigt einen leeren Kreis statt eines Symbols. Kandidat für die Empty-State-Bilder. | `Leer.svelte` |
| C7 | Im Stammblatt steht „✎ Widerruf läuft bis …“ mit einem Unicode-Zeichen statt eines Icons. Der Suchtest kennt das Zeichen nicht. | `routes/leitung/gruppe/[kind]/+page.svelte` Z. 355, `lib/icons.spec.ts` |
| C6 | Vollseiten-Screenshots am PC zeigten auf zwei Seiten eine schmalere Seitenleiste. Nachgemessen sind es überall 272 px; es war ein Fehler der Aufnahme, kein Fehler der App. | – |

## 3. Was gut ist und so bleiben soll

- Die Shell (vier Punkte am Handy, Seitenleiste mit drei Zuständen, Glocke, Profilmenü, Footer) ist auf allen Seiten und für alle Rollen gleich und fehlerfrei.
- Rollen werden sauber getrennt: Wer etwas nicht darf, sieht „Kein Zugriff“ statt halber Inhalte.
- Farben, Radien, Schrift und Knöpfe sind seit P1 einheitlich. Das Protokoll und die Küchenübersicht sind bereits kompakt und gut lesbar.
- Keine Seite scrollt seitwärts, auch nicht mit langen Titeln der Testdaten.

## 4. Sofort umgesetzt

In einem eigenen PR „Review-Kleinigkeiten“ (nur eindeutige Verbesserungen, keine Leitungsraum-Dateien):

- **B1:** `Umschalter.svelte` scrollt waagrecht, wenn die Reiter nicht in die Breite passen, und rückt den gewählten Reiter ins Bild.
- **B3:** Sprunglink „Zum Inhalt springen“ 44 px hoch, Footer-Links mindestens 44 px breit.
- **B4:** dunkles Petrol (`--navigation`) für „Anmeldeliste im Leitungsraum“ und „Ansehen“ auf getönten Flächen.

Alles andere steht im Plan.

## 5. Maßnahmenplan

Reihenfolge nach Audit §8. Jedes Paket: eigene Spezifikation unter `docs/superpowers/specs/`, Plan unter `docs/superpowers/plans/`, eigener Branch **in einem eigenen Arbeitsbaum** (`git worktree`, siehe STAND §0), PR, CI, Squash-Merge, danach STAND §0. Für alle gilt: Regeln aus dem Fable-Auftrag, Testdaten relativ zum Stichtag, 390 px mit Playwright, PC in Brave.

### Phase 3: Seiten

#### P7 Leitungsraum (läuft)

- **Ziel:** Arbeitsdashboard nach Brief §6.3. Läuft in einer eigenen Sitzung.
- **Aus diesem Review mitnehmen:** B5 (Überschrift bei „Kein Zugriff“, dazu `bild="wegweiser"` am Leerzustand), B10 (Termine für Minis-Verantwortliche: nur Pfarre und Minis, Entscheidung F4), „Die nächsten 7 Tage“ mit der kompakten Terminzeile aus P8.
- **Abstimmung:** Der Branch `feat/rework-p7-leitungsraum` enthält die P6-Commits. Nach dem Merge von #103 `main` einziehen, die Inhalte sind gleich.

#### P8 Kalender ✔ umgesetzt (13.11.2026)

- **Ziel:** Brief §8. Liste bleibt Standard, wird aber kompakt; Monatsansicht gleichwertig.
- **Dateien:** `lib/components/TerminZeile.svelte`, `routes/kalender/+page.svelte`, `lib/kalender.ts`, `lib/components/KindAuswahl.svelte`, `lib/components/FilterChips.svelte`, Tests `kalender.spec.ts`, E2E der Kalenderseite.
- **Festlegungen:**
  - Terminzeile einzeilig bis zweizeilig: links Zeit (tabellarische Ziffern), Mitte Titel und darunter Ort, rechts Gruppenpunkt mit Kürzel. Höhe 56 bis 64 px statt heute rund 110 px. Hinweis und Kinder-Marke stehen in der zweiten Zeile, nicht als eigene Zeilen.
  - Tagesgruppen mit klebender Tagesüberschrift am Handy.
  - Abgesagte Termine: durchgestrichen, `--text-leise`, Marke „Abgesagt“ bleibt.
  - Aktions-Termine verlinken zur Aktion (ist da, bleibt).
  - Filterzeile: Umschalter Liste/Monat, „Farben ⓘ“ und „Ansicht für“ in einer Zeile, die umbricht, nichts wird abgeschnitten.
  - Monatsansicht: Raster, darunter (Handy) bzw. daneben (PC ab 1200 px) die Termine des gewählten Tags.
- **Entscheidungen:** keine neuen fachlichen. Die Gruppenfarben bleiben (B1).
- **Offene Fragen:** keine.

#### P9 Minis nach E5 (zuerst Spezifikation mit dem Projektinitiator)

- **Fragerunde geführt (13./14.11.2026):** Die Antworten stehen in [P9-Entscheidungen](../superpowers/specs/2026-11-14-rework-p9-minis-entscheidungen.md); sie gehen den älteren Annahmen in diesem Abschnitt vor (Vertretung je Gottesdienst statt je Woche, mindestens 5 je Woche).

- **Ziel:** Brief §12, Entscheidung E5. Der Plan teilt nur ein, wer in welcher Dienstwoche (Sonntag bis Samstag) dran ist. Keine liturgischen Aufgaben mehr.
- **Dateien:** `lib/demo/minis.ts` (Datenmodell), `lib/demo/minisAktionen.svelte.ts`, `lib/aufgaben.ts` (`dienstAufgaben`, `naechsterDienst`), `lib/meldungen.ts`-Aufrufer, `routes/minis/+page.svelte`, `routes/leitung/minis/+page.svelte`, `routes/aktivitaeten/+page.svelte`, `routes/+page.svelte` (Karte „Nächstes Erlebnis“ und Kachel Minis), `lib/wortschatz.ts`, alle Minis-Tests.
- **In zwei Schritten:**
  1. **P9a Modell und Ansicht:** `Dienstwoche { id, beginn (Sonntag, ISO), minis: string[], veroeffentlicht }`. Tausch = Person gegen Dienstwoche. Seite „Minis“: „Meine Dienstwochen“, „Alle Wochen“ (alle veröffentlichten bleiben sichtbar), „Tausch“ mit den zwei Listen „Warten auf Bestätigung“ und „Noch ohne Vertretung“. Die Rollenprüfungen aus P0/P0b bleiben und bekommen Negativtests für das neue Modell.
  2. **P9b Generator:** Vorschlag für rund 13 Wochen, Leitung prüft und veröffentlicht. Erst nach Klärung der Fragen unten.
- **Offene Fragen an den Projektinitiator (Brief §18, nicht raten):** Was passiert bei Verhinderung (wer trägt sie ein, bis wann)? Mindestzahl pro Woche? Was gilt bei zu wenigen Oberminis oder wenn Geschwister die Fünfergröße sprengen: Hinweis und trotzdem veröffentlichen, oder sperren? Woher weiß die App, wer Obermini ist und wer Geschwister sind (Geschwister aus dem Familienkonto, Obermini als neues Merkmal)? Werden die Gottesdienste der Woche noch angezeigt, nur ohne Aufgaben?

#### P10 Aktivitäten und Aktionen ✔ umgesetzt (13.11.2026)

- **Umgesetzt** nach [Spezifikation](../superpowers/specs/2026-11-13-rework-p10-aktionen-design.md). Beide offenen Fragen sind entschieden: Personendetails schlank ohne Allergien, Notfallkarte nur über den Link ins Stammblatt.
- **Ziel:** Brief §9. Aktionskarten mit Titelbild, Detailseite mit Titelbild und gut sichtbarer Anmeldung, Leitungsansicht mit kompakter Liste und Personendetails.
- **Dateien:** `routes/aktivitaeten/+page.svelte`, `routes/aktionen/+page.svelte`, `routes/aktionen/[id]/+page.svelte`, `routes/leitung/aktionen/+page.svelte`, `lib/demo/aktionen.ts` (neues Feld `bild`), neue Komponente `AktionsBild.svelte`, `lib/kueche.ts` unverändert.
- **Festlegungen:**
  - `AktionsBild`: Seitenverhältnis 3:2 auf Karten, 16:9 im Detail, `object-fit: cover`, Fallback ist die Farbfläche mit dem Zelt-Icon. Bilder unter `static/bilder/aktionen/<id>.webp`. So kann P10 vor Phase 4 fertig werden, die Bilder kommen nach.
  - Detail am PC zweispaltig: links Inhalt, rechts klebend der Anmeldeblock. Am Handy der Anmeldeblock unter dem Inhalt, dazu oben ein Sprungknopf „Zur Anmeldung“.
  - Leitungsansicht: Liste Name, Gruppe, Status, mit Suche ab 15 Einträgen. Klick öffnet Personendetails (PC: seitliches Panel, Handy: `BottomSheet`) nur mit dem, was für die Aktion nötig ist (voller Name, Gruppe, Status, Ernährung). **Nie das ganze Stammblatt.** Küchennamen bleiben hinter „Namen für die Küche zeigen“ samt Protokolleintrag.
- **Offene Fragen:** Welche Angaben gehören in die Personendetails einer Aktion (Vorschlag oben)? Soll die Notfallkarte von dort erreichbar sein (Vorschlag: nur als Link ins Stammblatt, mit dem bestehenden Protokolleintrag)?

#### P11 Familie, Mitglied, Entdecken ✔ umgesetzt (13.11.2026)

- **Umgesetzt**, Einzelheiten in STAND §0. Meine Kinder/Meine Daten blieben unverändert.

- **Ziel:** Brief §10 und §13.
- **Dateien:** `routes/mehr/kinder/**`, `routes/mehr/infos`, `routes/mehr/pass`, `AbenteuerPass.svelte`, `routes/galerie`, `routes/spiele`, `routes/fundbuero`, `routes/entdecken`, `routes/mein-bereich`, `Leer.svelte`, `Platzhalter.svelte`.
- **Festlegungen:**
  - **Galerie:** Albumkarten mit großem Cover (Platzhalterbild aus Phase 4), Titel, Datum, Fotozahl, Sichtbarkeit als Marke. Sichtbarkeit je Konto nach A3. Albumdetail und Bildbetrachter erst mit echten Fotos (Phase 2 des Projekts), hier nur der Aufbau ohne Fotos.
  - **Fundbüro:** kompakte Zeilen bzw. zweispaltige Kacheln am Handy, Bildfläche 72 px, Gegenstand als Illustration nach Art (Flasche, Kappe, Schuh, Jacke, sonst Fragezeichen-Paket), keine Buchstabenkreise.
  - **Spielesammlung:** bleibt Liste; Filter umbrechen (B2), Karte mit kleinem Bild je Ort (drinnen/draußen). Die Detailseite je Spiel ist ein eigenes späteres Vorhaben (STAND, „Für später gesammelt“).
  - **Abenteuer-Pass:** Seite als Weg über eine kleine Karte, Abzeichen als runde Patches (Grafiken aus Phase 4, bis dahin die Farbkreise). Antippen zeigt Name, Datum und den kurzen Erinnerungssatz. Keine Zähler im Vergleich, keine Rangliste.
  - **Meine Kinder/Meine Daten:** Aufbau bleibt (ist stimmig), nur Abstände und die Kopfzeile des Stammblatts an P8-Stil angleichen.
- **Offene Fragen:** F2 (Galerie-Sichtbarkeit bis zum Backend).

#### P12 Gruppen und Verwaltung

- **Ziel:** Brief §11 und §14.
- **Dateien:** `routes/leitung/gruppe/+page.svelte`, `routes/leitung/gruppe/[kind]/+page.svelte`, `lib/components/leitung/*`, `lib/components/gruppe/*`, `lib/components/stammblatt/*`, `routes/leitung/planen`, `routes/leitung/verwaltung/**`, `lib/components/verwaltung/*`.
- **In drei Schritten (je ein PR):**
  1. **P12a Gruppe** ✔ Anwesenheit umgesetzt 13.11. (Rest war schon da): Gruppenkopf (Name, Symbol, Alter, Leitung), Anwesenheit nach §11.3 („Alle auswählen“, „Alle abwählen“, Zähler, Suche ab 12 Kindern, bei aktivem Filter „Alle 4 Treffer auswählen“), Kinderliste, Abzeichen kompakt, Neuaufnahmen. Stammblatt am Handy mit aufklappbaren Abschnitten (ist da), am PC dreispaltig (ist da). A1 nach Entscheidung F1.
  2. **P12b Planen** ✔ 13.11., dazu „Bearbeiten…“ (Entscheidung 13.11.): Termine und Infos als Reiter (ist da), Terminzeile aus P8 mit „⋯“-Menü statt losem „Absagen“ (B9). Mehrgruppen-Termine und Dateianhänge sind Erweiterungen (§17) und kommen nur mit eigener Spezifikation.
  3. **P12c Verwaltung** ✔ 13.11.: Gruppen als kompakte Liste (ist nahe dran), Leitung mit Suche, Anfragen mit Filterleiste (Alle, Löschanfragen, Gruppenauflösungen, Admin-Übergaben, Massen-Löschungen; Hinweise getrennt), Papierkorb als Liste, Protokoll-Filter am Handy hinter einem Knopf (ist da).
- **Nicht in P12, weil Erweiterung mit offenen Regeln:** Einladungsverwaltung mit Verlauf, Direktbeitritt per persönlichem Link (E6), automatische Abzeichen. Je eine eigene Spezifikation nach P12.
- **Offene Fragen:** F1. Für E6: Frist des Links (Vorschlag 14 Tage) bestätigen.

#### P13 Profil, Einstellungen, Konto & Sicherheit ✔ umgesetzt (13.11.2026)

- **Umgesetzt**, Einzelheiten in STAND §0.

- **Ziel:** Brief §15 als Aufbau (E10), ohne Funktion bis zum Backend.
- **Dateien:** `routes/profil`, `routes/einstellungen`, `routes/konto`, `routes/anleitung`, `routes/feedback`.
- **Festlegungen:** Konto in vier Abschnitten (Kontodaten, Passwort, Anmeldemethoden mit Passkeys, Geräten und Sitzungen, Gefahrenbereich). Dialog „E-Mail ändern“ nach E4 als Attrappe mit dem Schritt „Stimmt diese Adresse?“. Alles deaktiviert mit dem bestehenden Testversions-Hinweis. Keine erfundenen Rechtstexte.
- **Offene Fragen:** keine neuen (E3, E4 sind entschieden).

### Phase 4: Bildwelt

**Stand 11.11.2026:** F3 ist entschieden: zuerst als eigene SVG-Serie, Higgsfield später mit Abo. B2 bis B4 sind als SVG umgesetzt und eingebaut ([Art Direction §9](art-direction.md)). Die Tabelle beschreibt, was eine spätere Higgsfield-Runde bzw. die Seitenpakete noch daraus machen.

| Paket | Inhalt | Ziel im Code |
|---|---|---|
| **B1 Startseite** | Fünf Ebenen (Wolken, Hügel, Wald, Lager, Boden) als WebP mit transparentem Hintergrund, 2400 px breit; Hügel, Wald und Boden nahtlos kachelbar. Für breite Fenster zusätzliche Motive rechts (B11). | `static/landschaft/`, Maße in `lib/landschaft.ts`, Typ `EbenenBild` anpassen |
| **B2 Aktionen** ✔ SVG | Titelbild je Aktion (Tierpark-Ausflug, Sternsingen im Schnee, Lager), 3:2, dazu ein neutrales Ersatzbild. Eingebaut in Karten und Detail; P10 baut das Layout darum. | `static/bilder/aktionen/`, `aktionsBild()` in `lib/bilder.ts` |
| **B3 Abzeichen** ✔ SVG | Ein runder Aufnäher je Abzeichen des Katalogs und der freie Platz. Eingebaut im Abenteuer-Pass; die Karte mit Weg kommt in P11. | `static/bilder/abzeichen/`, `AbenteuerPass.svelte` |
| **B4 Leerzustände und Platzhalter** ✔ SVG | Lagerfeuer (nichts zu tun), Lichtung (noch nichts da), Wegweiser (hier geht es nicht weiter), sechs Fundstück-Arten, vier Album-Cover. Eingebaut. Offen: Bilder für die Spielesammlung, Wegweiser bei „Kein Zugriff“ im Leitungs-Layout (P7). | `Leer.svelte` (Eigenschaft `bild`), `routes/fundbuero`, `routes/galerie` |

Für jedes Bild: Prüfliste aus Art Direction §8, Eintrag mit Prompt, Modell und Datum in `docs/quellen/README.md`, Größe unter 200 kB je Ebene bzw. 120 kB je Kartenbild, Ausschnitt bei 390 px und 1440 px prüfen.

### Phase 5: Qualitätssicherung

- **Q1 Rollen-Durchgang:** Testkonten bzw. Start-Schalter für die fehlenden Rollen anlegen (eingeschränkte GL, eingeteilte GL, Admin ohne Ursprung; Audit §3.2), dann jede Rolle gegen `matrix.md` durchgehen, mit Negativprüfung je Aktion.
- **Q2 Zustände:** Leerzustände, lange Namen und Titel (40 und 80 Zeichen), 320 px Breite, 200 % Schriftgröße, Zwischenbreite 1024 px (eigenes Playwright-Projekt, in P3 vorgemerkt).
- **Q3 Bedienung:** Tastatur durch alle Dialoge und Sheets, Fokus-Rückgabe, Screenreader-Stichprobe (NVDA), reduced motion auf jeder Seite mit Bewegung.
- **Q4 Abschluss:** Dieses Prüfskript als festen Bestandteil aufnehmen (Klickziele, Kontrast, Hover-Bewegung als E2E-Test über alle Routen), Datenschutz-Prüfliste vervollständigen, dann der Datenschutzreferent (einmal, am Ende).

## 6. Fragen an den Projektinitiator

| Nr. | Frage | Vorschlag |
|---|---|---|
| F1 | Soll in der Kinderliste neben dem Stammblatt (nur Leitung der Gruppe, nur am PC) weiter „Allergie“ beim Namen stehen? | **Entschieden 11.11.: bleibt wie jetzt**, weil man auf einen Blick sieht, bei wem man nachsehen muss, ohne dass dort steht, was es ist. Idee für P12a: das Warn-Icon als gemeinsames Zeichen für „wichtiger Hinweis“ (Allergie, Hinweis der Eltern …) und statt des Worts ein zweites, eigenes Icon je Art. |
| F2 | Galerie bis zum Backend: Alben „Nur wer dabei war“ für Familien ausblenden (wie jetzt bei den Neuigkeiten) oder wie bisher allen zeigen? | **Entschieden 11.11.: ausblenden** (umgesetzt). |
| F3 | ~~Musterbild und Art Direction freigeben; Higgsfield-Guthaben für die Serie.~~ **Entschieden 11.11.:** zuerst als SVG-Serie (umgesetzt), Higgsfield später mit Abo. | – |
| F4 | Soll ein reiner Minis-Verantwortlicher im Leitungsraum die Gruppenstunden der Jungschar-Gruppen sehen? | **Entschieden 11.11.: nein**, nur Pfarr- und Minis-Termine (P7). |
| F5 | Minis-Generator: die Fragen aus P9. | **Beantwortet 13./14.11.**, siehe [P9-Entscheidungen](../superpowers/specs/2026-11-14-rework-p9-minis-entscheidungen.md); vier Restfragen stehen dort in §3. |
