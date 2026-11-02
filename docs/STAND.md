# Projektstand & Übergabe

**Stand:** 2. November 2026 · `main` = live · **Design-Runde: D1, D2, D2b, B1 Grundlagen und B2 Erklären fertig. Als Nächstes das Design Rework 2.0, Phase 1 Audit (siehe §0)**

Dieses Dokument ist der Einstieg für jede neue Arbeitssitzung: Was gibt es, wie läuft es, worauf muss man achten, was kommt als Nächstes. Was in früheren Paketen im Detail gebaut und entschieden wurde, steht im [Verlauf](verlauf/). Einen Überblick über alle Dokumente gibt [docs/README.md](README.md).

---

## 0. ⚠️ Hier weitermachen (Übergabe 2. November 2026)

**Design-Runde (läuft, Verlauf: [verlauf/design-runde.md](verlauf/design-runde.md)):**
- **Bestandsaufnahme** am 31.10.: alle Seiten je Rolle, Handy und PC, 112 Befunde, 8 gemeinsame Bausteine. Übersicht als privates Artifact „Design-Runde Jungschar-Hub“ (https://claude.ai/artifact/LaEfVDeV6NUk5jrjX8re3G). Rohdaten nur lokal unter `.superpowers/brainstorm/design-runde/` (`befunde-familie.md`, `befunde-leitung.md`, Screenshots).
- **Reihenfolge (entschieden 31.10.):** 1. D1 Widersprüche und Zelt-Icon, 2. D2 Fotos (Foto-Karte aus den Einstellungen ins Stammblatt, F-31/F-54), 3. gemeinsame Bausteine (ⓘ-Erklärung, kompakte Listenzeile, Dialoge, Wortschatz, Farb- und Icon-System, Seitenkopf und Reiter am Handy), 4. Bereiche (zuerst Familie).
- **D1 erledigt:** Spezifikation `docs/superpowers/specs/2026-10-31-design-runde-d1-widersprueche-design.md`.
- **D2 Fotos erledigt:** Spezifikation `docs/superpowers/specs/2026-11-01-design-runde-d2-fotos-design.md`. F1–F7 im Stammblatt (Dialog), Galerie drei Stufen, #44 entschieden.
- **D2b Foto-Icons erledigt** (#83): Vergleich bei 14–17 als Kind-/Erwachsenen-Symbol mit ✓/✗, Zeile grün (gilt), rot (gilt trotz Zustimmung nicht), neutral (beide nein, Seite fehlt). Neuer Grundsatz: **kompakt und bildhaft** statt Textketten.
- **Design-Bericht** (Ist-Stand 1.11., ohne Vorschläge): privates Artifact „Design-Bericht Jungschar-Hub“ (https://claude.ai/artifact/MbZc4FPigF5UUSztvjEWvJ) mit kompletter Farbpalette (70 Farben), Schrift, Formen, Layout, Navigation, Bausteinen, Verhalten und allen Seiten je Rolle. Rohtexte lokal unter `.superpowers/brainstorm/design-bericht/` (`teil-a-system.md`, `teil-b-familie.md`, `teil-c-leitung.md`, Screenshots, `bauen.py` baut die Seite neu).
- **Bausteine, Reihenfolge entschieden 1.11.:** B1 Grundlagen → B2 Erklären (ⓘ-Erklärung, Wortschatz) → B3 Kompakt (Listenzeile, Dialoge statt offener Formulare, Reiter am Handy). Danach die Bereiche, zuerst Familie.
- **B1 Grundlagen erledigt** (2.11., Details im [Verlauf](verlauf/design-runde.md)). Spezifikation `docs/superpowers/specs/2026-11-02-design-runde-b1-grundlagen-design.md`, Plan `docs/superpowers/plans/2026-11-02-design-b1-grundlagen.md`. Inhalt: ein Grün/Rot für Status, Gruppenfarben als Tokens (Füchse Orange überall, Adler eigene Farbe), eigene Kinder-/Avatarpalette, 4 Radien, 2 Abschnittsgrößen, Abstands-Skala wirklich nutzen, Knöpfe 44 px mit Hover, Seitenkopf ohne doppelte Überzeile.
- **Design Rework 2.0:** Der Projektinitiator liefert später eine detailliertere Rework-Beschreibung. B1–B3 sind Vorarbeit; wenn die Beschreibung kommt, hat sie Vorrang vor den bisherigen Bereichs-Plänen.

**Zuletzt fertig geworden:**
- **Gruppenleitung zugleich Elternteil** (Plan `docs/superpowers/plans/2026-10-30-gl-zugleich-elternteil.md`, Prüfliste V20). Details im [Verlauf](verlauf/gruppen-kinder-verwalten.md). Kurz: Katrin (GL Füchse) ist Mutter von Ben. Ein Konto, kein Umschalter, der Bereich bestimmt die wirkende Rolle (`demo.hauptrolle` aus der Anmeldung, `demo.rolle` je Bereich über `bereichBetreten`).
- **Gruppen und Kinder verwalten**, Pakete 1–7c (PR #61–#78). Zuletzt 7c: Passwortfeld statt „Erneut anmelden“, Ursprungs-Admins können einer Übergabe sofort zustimmen oder jemanden direkt zum Admin machen. Was jedes Paket gebracht hat: [verlauf/gruppen-kinder-verwalten.md](verlauf/gruppen-kinder-verwalten.md). Spezifikation: [2026-10-17-gruppen-und-kinder-verwalten-design.md](superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md).
- **Testtermine** reichen bis 18.12. (PR #74). Vorher scheiterten ab dem 26.10. Kalender-Tests auch auf `main`.
- **Anmeldung und Datensparsamkeit** entschieden am 30.10.: [Entscheidung 0004](entscheidungen/0004-anmeldung-und-externe-dienste.md), Prüfliste A1–A3.

**Als Nächstes, in dieser Reihenfolge:**
1. **Design Rework 2.0** (Brief und Claude-Auftrag in `docs/design-rework-2.0/`): zuerst Phase 1 Audit mit Routen-/Feature-/Rollenmatrix und priorisiertem Umsetzungsplan, dem Projektinitiator vorlegen. Higgsfield-MCP für die Bildwelt (Phase 4). B3 Kompakt geht im Rework auf.
   - **B2 Erklären erledigt** (Details im [Verlauf](verlauf/design-runde.md)): `lib/wortschatz.ts`, `Erklaerung.svelte`, Login unter `/einloggen`. Liste „Texte fachlich prüfen“ im Verlauf.
   - Aus B1 entschieden (2.11.): Aktion ist Oliv-Limette `#7d8807` (Gold war neben Minis-Ocker kaum unterscheidbar), Admin-Avatar Dunkeltürkis bestätigt. **In B3:** FilterChips und Umschalter von 40 auf 44 px. Hinweis für B3 bzw. Rework: Gruppen-Marken in der Terminzeile sind neutral, nicht in Gruppenfarbe.
2. **Backend #38** (siehe §5).

**Noch vom Projektinitiator zu bestätigen:** Die Controller-Entscheidungen aus Paket 7 sind am 30.10. bestätigt worden (Widerspruch jeder Admin, Auto-Vollzug nach 14 Tagen, Sperre fürs Paar in beiden Reihenfolgen, Admins sehen Entwürfe sofort). Aktuell ist nichts offen.

**Für später gesammelt:**
- **Alles, was man hinzufügt, muss man auch wieder entfernen können** (Wunsch vom 25.10.). Es kann immer etwas versehentlich angekreuzt werden. Prüfen und vervollständigen:
  - Abzeichen auf der Ausweis-Karte bzw. im Pass entfernen. Die eigene GL kann das heute, eine eingeteilte GL kann ihre eigenen Vergaben bei der Aktion nicht zurücknehmen.
  - Anwesenheit abwählen, auch nach „Alle da“ und bei Aktionen.
  - Weitere Stellen, an denen nur Hinzufügen geht.
  - Entfernen immer protokollieren. Rückgängig ist besser als Rückfrage, wo es nur einen selbst betrifft.
- **Mehrere Jungscharen aus verschiedenen Orten.** Heute gibt es nur Gruppen einer Jungschar, dann müssen Sicht und Teamarbeit je Jungschar getrennt werden.
- **Design-Runde** (Wünsche vom 19.10.):
  - Mehr mit Dialogen arbeiten. Icon-Knöpfe und ein „ⓘ“ mit Erklärung statt großer Knöpfe.
  - Jede Bezeichnung ohne Vorwissen verständlich, z. B. nicht nur „Erlaubnisse: Kleingruppe“.
  - Kompakter und übersichtlicher, jugendfreundlich und freundlich für Eltern, die mit Technik wenig zu tun haben.
  - Dazu: die Farbe der Füchse im Kalender, der doppelte Hinweis „Leitungsraum“ über dem Rücklink. (Die Foto-Karte ist mit D2 ins Stammblatt gewandert.)
  - **„wird protokolliert“ soll nirgends in der Oberfläche stehen** (Entscheidung 17.10.). Protokolliert wird trotzdem, das steht einmal in der Datenschutzinformation. Vorschläge, einen solchen Hinweis einzublenden, entfallen.
- **Offene Kleinigkeiten aus Reviews:**
  - Aus 5a: Zeichenzähler ohne `aria-live`, „Aus {Gruppe} nehmen“ und „Zurückziehen“ ohne Rückfrage, doppelte Hilfetexte zwischen `GruppeAufloesen` und `AnfragenBearbeiten`, `verwaltungAktionen.svelte.ts` (über 650 Zeilen) bei weiterem Wachstum aufteilen, am Handy ist der Reiter „Papierkorb“ im Umschalter der Verwaltung angeschnitten.
  - Aus 6: „Gruppe bearbeitet“ zeigt im Schnappschuss den neuen Namen, Löschfälle den alten. Gesperrte Kinder haben kein ⋯-Menü und damit kein „Protokoll ansehen“, der Weg geht über den Kind-Filter. Die Uhrzeiten der Startdaten hängen von der Zeitzone ab.
  - Aus 7: Stuft ein Admin eine Antragstellerin herab, steht im Protokoll „… hat den Antrag zurückgezogen“, ein eigener Satz wäre klarer. „zur Verantwortlichen“ im Protokoll nicht gegendert.
- **Fürs Backend #38 vorgemerkt:**
  - PDF des Kind-Protokolls: `kind-protokoll-geschickt` wird heute vor dem Erzeugen der Datei protokolliert. Im Backend erst erzeugen bzw. verschicken, dann protokollieren.
  - Admin-Übergabe: Vollzug als zeitgesteuerter Job, Mail-Versand echt. Widersprechen und Zurückziehen serverseitig gegen die Frist prüfen (ein offener Tab über den Vollzugstag geht heute noch).
  - Anmeldung nach [Entscheidung 0004](entscheidungen/0004-anmeldung-und-externe-dienste.md).
  - Ein Benutzerkonto hat Rollen (Leitungsperson, Eltern-Konto). Die wirkende Rolle ergibt sich je Anfrage aus dem Bereich, genau wie heute `bereichBetreten`. Meldet eine GL mit Eltern-Konto ihr Kind auf einer gemeinsamen Seite zu einer Aktion an, läuft das als Eltern-Konto.
  - `demo.gelesen` (gelesene Infos) gilt heute global, im Backend je Konto.
- **Bekannt unzuverlässig:** `protokoll.e2e.ts` „Kind-Protokoll: freigeben…“ (der Klick auf Lena landet manchmal nicht im Stammblatt), auch auf `main`. CI fängt es mit Wiederholungen ab.

---

## 1. Kurzfassung

- **Was ist das?** Eine mobile Web-App (PWA) für die Jungschar und die Minis der **Pfarre Hofkirchen an der Trattnach**. Später vielleicht ein Vorzeigemodell für die KJS OÖ.
- **Phase:** Phase 1 (MVP) wird gebaut, **ausschließlich mit Fantasiedaten**. Vor der öffentlichen Nutzung mit echten Daten braucht es die Freigabe von Pfarre und diözesanem Datenschutzreferat (Phase 0 als „Tor vor dem Go-live“).
- **Live (Testversion):** https://watzingerm21052.github.io/jungschar-hub/ (Suchmaschinen sind gesperrt)
- **Repo:** https://github.com/WatzingerM21052/jungschar-hub (privat)
- **Design-Leinwand:** https://claude.ai/artifact/B6EEaQAHWNFJB7TRVwYP1N (Runde 1: 15 Richtungen, Runde 2: R1–R5 + Farbtafel)
- **Konzept:** [docs/konzept/konzept-v2.md](konzept/konzept-v2.md)

---

## 2. Was fertig ist (Frontend, nur Fantasiedaten)

Die App startet auf `/einloggen` (`/anmelden` leitet um). Dort wählt man, als wer man die Testversion ausprobiert: Elternteil (Familie Berger), Jugendliche*r (Sophie, 15), Mitglied ab 18 (Elias), Leiter*in Katrin (Füchse) bzw. Sarah (Wichtel), Jungschar-Verantwortliche*r Theresa bzw. Veronika, Admin Johanna. Der Kontowechsel bleibt als Abkürzung.

| Bereich | Pfad | Inhalt |
|---|---|---|
| Einloggen | `/einloggen` | Test-Login je Rolle, steht im `sessionStorage`. Ohne Login offen sind nur `/einloggen` (bzw. die Umleitung `/anmelden`) und `/hilfe`. |
| Start | `/` | Begrüßung, Kinder-Leiste (Eltern), „Als Nächstes“, „Bitte erledigen“ (Mini-Dienst bestätigen, neue Info lesen), „Freiwillig“ (offene Anmeldungen) bzw. Tauschbörse (Jugendliche), Link zum Kalender |
| Kalender | `/kalender` | Liste nach Tagen oder Monatsansicht. Eltern filtern nach Kind, Jugendliche sehen nur Eigenes, die Leitung filtert nach Gruppe. Marken „Jonas · Minis“ mit Kreis-Initial. Hinweis zum Kalender-Abo |
| Aktionen | `/aktionen`, `/aktionen/[id]` | Status (offen / fast voll / Warteliste / beendet), Belegung, Detailseiten mit Ablauf und Mitbringliste. Statisch vorgerendert. Anmelde-Knöpfe je Konto (je Kind, „Mich“, Leitung → Anmeldeliste), zeigen nur einen Hinweis. |
| Minis | `/minis` | Meine Dienste (je Konto: Jonas bzw. Sophie) mit „Bin da“ und „Tausch anfragen“, Dienstplan, Tauschbörse („Ich kann übernehmen“), alles sofort mit Rückgängig. Glossar „Was ist was?“ |
| Meine Kinder / Meine Daten | `/mehr/kinder`, `/mehr/kinder/[kind]`, `/mehr/kinder/anmelden`, `/mehr/kinder/info/[kind]` | Stammblatt ausfüllen, Einwilligungen und Widerruf, Vorschläge der Leitung bestätigen, Kind über Gruppen-Code oder Einladung hinzufügen, Löschung beantragen, Kind-Protokoll (wenn freigegeben). Volljährige koppeln ihre Eltern selbst (Info-Seite für gekoppelte Eltern). |
| Leitungsraum | `/leitung`, `/leitung/gruppe`, `/leitung/gruppe/[kind]`, `/leitung/planen`, `/leitung/minis`, `/leitung/aktionen` (alte Pfade `/gruppen`, `/abzeichen`, `/termine`, `/info` leiten weiter) | „Bitte erledigen“, Bereichskarten, die nächsten 7 Tage, großer Hinweis bei einer laufenden Admin-Übergabe. **Gruppe:** Anwesenheit, Kinder, Abzeichen, „Aufnehmen“ (Einladung, Gruppen-Code, Anmeldungen, Wechsel). **Stammblatt** je Kind (Notfallkarte und Abholung protokolliert, Vorschläge, Hinweis, Papier-Erklärungen, ⋯-Menü). **Planen**, **Minis**, **Aktionen** (Anmeldelisten, Küchenübersicht: zuerst nur Zahlen, Namen erst auf Nachfrage, protokolliert). |
| Verwaltung | `/leitung/verwaltung`, `/leitung/verwaltung/protokoll` | Nur Verantwortliche und Admin. Teile Gruppen · Leitung · Anfragen · Papierkorb: Gruppen anlegen, auflösen, löschen; Personen, Rollen, Rechte einschränken, Einteilung auf Zeit, Ursprungs-Admin; Löschanfragen, Hinweise, Admin-Übergabe; Papierkorb 30 Tage. **Protokoll:** Zeitleiste mit Filtern, Kind-Protokoll freigeben und als PDF, Archiv-Fristen. |
| Hilfe & Kinderschutz | `/hilfe` | 147 und Notrufe **nur zum Lesen, ohne Anruf-Knopf und ohne tel:-Link** (Kinderschutz), Beratungsstellen laut KJS Linz, eigene Abschnitte für Kinder und Erwachsene |
| Spielesammlung | `/spiele` | 7 eigene Spiele, Suche, Filter nach Alter, Ort und Dauer |
| Fundbüro | `/fundbuero` | Nur Gegenstände. „Das gehört uns!“ sofort mit Rückgängig. Fundstücke bleiben, bis die Leitung sie über „⋯“ als abgeholt austrägt (sofort, mit Rückgängig). |
| Galerie | `/galerie` | Bewusst ohne Fotos. Die Leitung stellt die Sichtbarkeit direkt in der Albumkarte ein (4 Stufen), sofort mit Rückgängig, nur „Öffentlich“ mit Rückfrage. Fotos bleiben dauerhaft. |
| Mehr | `/mehr`, `/mehr/infos`, `/mehr/pass` | Kontowechsel, für Eltern Infos (mit „Neu“, öffnen = gelesen) und Abenteuer-Pass je Kind, Werkzeuge, Hilfe, Einstellungen |
| Einstellungen | `/einstellungen` | Familie, Benachrichtigungen, gestaffelte Foto-Zustimmungen F1–F6, Theme-Vorschau, Datenexport (deaktiviert) |

**Querschnitt:**
- **Navigation:**
  - Handy: Kopfleiste oben (angemeldete Person, Hilfe-Knopf), untere Leiste mit genau 5 Punkten: Eltern und Jugendliche Start · Kalender · Aktionen · Minis · Mehr, die Leitung **Leitungsraum** · Kalender · Aktionen · Minis · Mehr.
  - PC ab 960 px: Seitenleiste links, unten Kontowechsel, Hilfe & Kinderschutz und Einstellungen.
  - Logik in `lib/navigation.ts`. **Nie ein Menüpunkt pro Termin oder Aktion**, ein Test prüft das. **Keine zweite Navigationsleiste** innerhalb eines Bereichs.
- **Rückgängig statt Rückfrage** (UX-Spezifikation §4):
  - Was nur einen selbst oder die App-Daten betrifft, passiert sofort. `melden(text, { rueckgaengig })` zeigt dann „Rückgängig“ mit Zeitbalken, ca. 8 Sekunden, pausiert bei Hover oder Fokus.
  - Rückfragen (`Bestaetigung.svelte`) gibt es nur, wenn andere betroffen sind.
  - Jede Zustandsänderung in `zustand.svelte.ts` hat eine Umkehr. Sofort-Aktionen geben `Umkehr | null` zurück.
- **Knopf-Sprache:** `Knopf.svelte` (haupt/neben/leise/gefahr) und `MehrMenue.svelte` („⋯“ für seltene Aktionen). Höchstens eine Hauptaktion pro Seite bzw. Unter-Tab.
- **Rollen und Rechte:** Positivliste in `lib/verwaltung/rechte.ts` (`istVerwaltung`, `istAdmin`, `teamDarfKind`). Jede Aktion in `lib/demo/*Aktionen.svelte.ts` prüft ihre Rolle selbst, die Oberfläche blendet nur zusätzlich aus.
- **Protokoll:** wer, was, wann, bei wem, nie der Inhalt. Heikle Aktionen stehen einzeln, Routine wird gebündelt. Namen und Gruppen werden als Schnappschuss gespeichert.
- **Gemeinsamer Demo-Zustand** in `lib/demo/zustand.svelte.ts`: bleibt beim Seitenwechsel erhalten, wird beim Neuladen zurückgesetzt. `demoZuruecksetzen()` für Tests.
- **Konten (Testversion):** `lib/demo/konten.ts` (Ansichten und Konten), `lib/demo/sitzung.svelte.ts` (Anmeldung). „Du siehst die App als“ steht am PC unten in der Seitenleiste und am Handy unter „Mehr“. Ein Wechsel führt zur Startseite des Kontos. Ein Direktaufruf von `/leitung/*` setzt die Rolle auf Leitung.
- **Verständlichkeit:** Marken an Terminen nennen Kind und Gruppe („Lena, Jonas · Gruppe Füchse“). Filter haben eine sichtbare Überschrift. Die Monatsansicht hat eine Farblegende.
- **Namen:** `anzeigeNamen()` in `lib/namen.ts` (Vorname, bei Doppelten das Nachnamen-Initial, sonst Nummer). Den vollen Nachnamen sieht nur, wer das Stammblatt sehen darf.
- **Logo, Favicon und App-Icon** sind das Jungschar-Bildzeichen, ausgeschnitten aus dem Logo auf jungschar.at. ⚠️ Die Zustimmung der KJS ist offen (E8, #10).
- **Barrierefreiheit:** „Zum Inhalt springen“, `aria-current`, echte Radio-Gruppen, natives `<dialog>`, `prefers-reduced-motion`, Touch-Ziele mindestens 44 px.
- **Backend** (`apps/api`): bisher nur `GET /api/status` und CORS. Noch keine Datenbank angelegt.

---

## 3. Technik

| Teil | Technik | Ort |
|---|---|---|
| Frontend | SvelteKit 3 + Svelte 5 (Runes), TypeScript 6, `adapter-static`, Basispfad `/jungschar-hub` | `apps/web` |
| Backend | Hono auf Cloudflare Workers (portabel gehalten) | `apps/api` |
| Hosting | GitHub Pages (Frontend), Cloudflare Workers / D1 / R2 mit **EU-Jurisdiktion** (Backend, noch nicht deployt) | Entscheidungen 0001, 0002 |
| Design | Theme „Wald“: Tokens in `apps/web/src/lib/design/tokens.css` (seit B1 verbindlich: Status `--erfolg*`/`--warnung*`/`--hinweis-*`, Gruppenfarben `--gruppe-*` über `lib/gruppenFarben.ts`, Kinderpalette, Radien `--radius-gross/-mittel/-klein/-pille`, Schriftstufen `--text-*`, Abstände `--abstand-1…6`, Knöpfe und Felder 44 px), Schriften DM Serif Display und DM Sans über `@fontsource` (lokal) | Entscheidung 0003 |
| Tests | Vitest mit den Projekten **server** (Node) und **client** (Browser-Komponententests), Playwright mit den Projekten **handy** (Pixel 7) und **pc** (1440×900) | `*.spec.ts`, `*.svelte.spec.ts`, `*.e2e.ts` |
| CI | `ci.yml` (Typen, Lint, Unit, Client, E2E, API), `datenschutz-guard.yml` (gitleaks, keine Datendateien) | `.github/workflows` |
| Deploy | `deploy-pages.yml`: auf `main` erst nach grüner CI | |

### Wichtige Dateien

```
apps/web/src/
  lib/design/tokens.css          Farben, Schriften, Radien, Abstände (nur Tokens verwenden, siehe B1)
  lib/wortschatz.ts              feste Bezeichnungen und ⓘ-Texte (eine Quelle, pruefen-Markierung)
  lib/components/Erklaerung.svelte  ⓘ-Erklärung im Dialog
  lib/gruppenFarben.ts           Gruppe → Farb-Token (Terminzeile, Kalender, Legende; unbekannt → --gruppe-sonst)
  lib/navigation.ts              feste Navigation
  lib/aufgaben.ts                „Bitte erledigen“ und „Als Nächstes“
  lib/verwaltung/                reine Regeln ohne Zustand: modell.ts (Typen), rechte.ts, einwilligung.ts,
                                 stammblatt.ts, loeschen.ts, papier.ts, hinweise.ts, infoEltern.ts,
                                 protokoll.ts (+ protokollPdf.ts), uebergabe.ts, gruppen.ts
  lib/demo/zustand.svelte.ts     gemeinsamer Demo-Zustand mit Umkehrfunktionen
  lib/demo/*Aktionen.svelte.ts   Aktionen mit Rollenprüfung und Protokoll (verwaltung, papier, rechte,
                                 einteilung, hinweis, infoEltern, protokoll, uebergabe)
  lib/demo/*.ts                  Fantasiedaten: termine, aktionen, minis, spiele, fundbuero, galerie,
                                 verwaltung (Personen, Kinder), konten, protokollStart
  lib/meldung.svelte.ts          Rückmeldungen (Toast) mit Rückgängig
  lib/namen.ts                   anzeigeNamen()
  lib/e2e-hilfen.ts              gemeinsame Schritte für Playwright
  lib/components/                Bausteine (Knopf, MehrMenue, Bestaetigung, Feld, Umschalter, …) und
                                 Ordner je Bereich: leitung, gruppe, stammblatt, meinkind, verwaltung, protokoll
  routes/                        Seiten (siehe Tabelle in §2)
apps/api/src/index.ts            Hono-Worker
```

### Befehle

```sh
npm install
npx vite dev --host 127.0.0.1 --port 5173   # in apps/web (siehe §4)
npm run check                            # Typen Web + API
npm test                                 # Unit-Tests Web + API
npm run lint -w @jungschar-hub/web       # Prettier + ESLint
npm run test:e2e -w @jungschar-hub/web   # Playwright Handy + PC (baut selbst)
```

In `apps/web`: `npx vitest run --project server` (Logik), `npx vitest run --project client <datei>` (Komponenten im Browser), `npx playwright test <datei>` (einzelne E2E-Datei).

**Teststand (30.10.2026):** 945 Unit-Tests (server), rund 125 Komponententests (client), 2 API-Tests, 294 E2E-Tests (147 je Gerät), alle grün.

---

## 4. Arbeitsweise und Stolperfallen

**Arbeitsweise:**
- **Immer auf einem eigenen Branch arbeiten** (`feat/…`, `fix/…`, `docs/…`). `main` ist geschützt und nimmt nur PRs mit grünen Checks an. Vor jedem Commit `git branch --show-current` prüfen.
- **Nur explizite Pfade stagen**, nie ganze Ordner (`git add -- <dateien>`).
- **PR → Checks abwarten → Squash-Merge.** Branches werden danach automatisch gelöscht.
- **Größere Aufgaben:** zuerst Spezifikation (`docs/superpowers/specs/`), dann je Paket ein Plan (`docs/superpowers/plans/`) mit einer Tabelle „Zustandsketten“ für das Review. Nach dem Merge den Verlauf in `docs/verlauf/` und §0 hier nachziehen.

**Werkzeuge und Fallen:**
- **Git unter Windows:** Netzbefehle mit `git -c http.sslBackend=schannel push|pull|fetch`. `gh pr merge` meldet danach beim lokalen Nachziehen einen SSL-Fehler, der Merge selbst klappt; danach mit schannel pullen.
- **Basispfad in Git Bash:** Ein lokaler Build mit Basispfad braucht `MSYS_NO_PATHCONV=1 BASE_PATH=/jungschar-hub …`, sonst wird der Pfad umgewandelt.
- **Playwright lokal:** Er läuft mit `workers: 1`. Mehrere parallele Chromium-Instanzen ließen Seitenaufrufe hängen, wenn wenig Arbeitsspeicher frei war. Lokal nur die betroffenen Dateien laufen lassen, den vollen Lauf macht CI (parallel, mit 2 Wiederholungen).
- **Port 4173:** Playwright startet die Vorschau selbst und bricht ab, wenn der Port schon belegt ist. Für eigene Sichtprüfungen deshalb einen anderen Port nehmen oder die Vorschau danach beenden (nur den Prozess mit „vite“ **und** „preview“, sonst trifft man den Playwright-MCP-Server).
- **Vorschau-Server nach jedem Build neu starten:** `vite preview` kennt sonst die neuen Dateinamen nicht und liefert 404.
- **Brave-Screenshots** (claude-in-chrome) hängen, wenn das Fenster im Hintergrund ist oder direkt nach einem Resize. Dann den Inhalt per `javascript_tool` prüfen. Die Handy-Breite (390 px) wird mit Playwright geprüft.
- **Dev-Server:**
  - `npm run dev:web -- --port …` reicht das Argument falsch weiter. Besser in `apps/web` `npx vite dev --host 127.0.0.1 --port 5173 --strictPort`.
  - Nach vielen Hot-Reloads lädt Vite Module doppelt (`?t=…`), die Anzeige wirkt dann inkonsistent, oder der Server hängt. Neu starten.
  - Unter Windows beendet das Stoppen der Shell den Vite-Prozess nicht. Den Node-Prozess gezielt beenden.
  - Für Sichtprüfungen ist `vite preview` am Build stabiler.
- **Svelte-Fallen:**
  - `obj[key] ??= []` auf `$state` gibt das rohe Array zurück, nicht den Proxy (`assignment_value_stale`). Deshalb erst zuweisen, dann lesen. Server-Unit-Tests (Node, ohne Proxys) fangen das **nicht**, nur Client- und E2E-Tests.
  - Nach einer Aktion, die den angezeigten Datensatz entfernt oder abschließt, nicht mehr aus abgeleiteten Werten (`$derived`) lesen: Werte vorher in eine Konstante holen (Paket 7: Absturz nach „Widersprechen“).
  - Funktionen, die Zustand lesen und schreiben, nie direkt in `$effect` aufrufen, sondern in `untrack(...)` bzw. `onMount`.
- **Testdaten folgen dem echten Datum:** `demoStichtag()` reicht das echte Datum bis 12.12.2026 durch, danach gilt der 13.10. Startdaten und Tests müssen für **jeden** Stichtag vom 13.10. bis 12.12. stimmen. Beim Ergänzen immer gegen das Ende des Fensters prüfen, nicht nur gegen heute. Tests legen ihre Termine möglichst selbst an und hängen nicht an „vergangen“ oder „kommend“ einzelner Termine (am 16./17.10. und ab 26.10. kippten deshalb schon Tests).
- **E2E:** Konten über `lib/e2e-hilfen.ts` wechseln (`alsAnsicht`, `kontoWechseln`, `alsLeitung`, `ueberMehr`), nicht mit `goto` neu laden: Neuladen setzt den Demo-Zustand zurück. `test`/`expect` kommen aus `lib/e2e-hilfen.ts` (jede Seite startet als Elternteil).
- **E2E:** Vor einem Klick nicht `count()` auf noch nicht gerenderte Listen verwenden, sondern auf `toHaveCount(n)` bzw. `toBeVisible()` warten.
- **Python unter Windows** schreibt Dateien mit CRLF. Mit `newline='\n'` öffnen oder danach Prettier laufen lassen.

**Abhängigkeiten:**
- **TypeScript 7** und **@types/node 26** sind zurückgestellt, Dependabot ignoriert diese Major-Updates. Grund: TS 7 bricht `eslint-plugin-svelte`, und die Laufzeit ist Node 24.

**Inhalte und Datenschutz:**
- **Svelte-Links** brauchen `resolve()` aus `$app/paths` (ESLint-Regel). Externe Links bekommen einen Kommentar `eslint-disable-next-line svelte/no-navigation-without-resolve`.
- **Keine echten Daten** im Repo, in Issues oder in Screenshots. Fremde Dokumente nur verlinken.
- **Externe Dienste und Inhalte** sind erlaubt, wo sie gebraucht werden oder am besten passen, aber mit so wenig Daten wie möglich (Entscheidung 0004).

---

## 5. Nächste Schritte nach §0

### Backend, erste echte API (#38), **nach der Design-Runde**

- D1-Datenbank **mit `--jurisdiction=eu`** anlegen. Das geht nur beim Anlegen, siehe Hinweis in `wrangler.toml`.
- Zuerst Tabellen ohne Personenbezug: Termine, Aktionen (ohne Anmeldungen) und Spiele. Die Fantasiedaten dienen als Seed.
- Lesen ohne Login. Schreiben erst mit Leitungs-Login nach [Entscheidung 0004](entscheidungen/0004-anmeldung-und-externe-dienste.md) (E-Mail + Passwort, 2FA für die Leitung, Passkey empfohlen).
- Frontend: Wechsel von `lib/demo` auf `fetch`, mit Lade- und Fehlerzuständen.
- Die Regeln in `lib/verwaltung/` und die Prüfungen in `lib/eingaben.ts` gelten im Backend genauso.

### Weitere Bausteine

- Impressum, Datenschutzinformation, Nutzungsbedingungen (#39). Pflicht vor dem Go-live.
- PWA mit Offline-Modus und Installation (#40).
- Dunkles Theme und Theme-Auswahl (#41).
- Später, nach DSFA-Freigabe (Phase 2): Anmeldung mit Notfalldaten, Lager-Modus offline, Galerie mit echten Fotos.
- Mögliche Erweiterungen aus dem Leitungsbereich: Warteliste, Anmeldung durch Familien (Phase 2), PDF-Export der Anmeldelisten.

### Organisatorisch: Phase 0, vor dem Go-live (Issues #14–#20)

Gespräch mit der Pfarrleitung (#14), Datenschutzreferat der Diözese (#15), KJS Linz (#16), DSFA (#17), AVV (#18), Einwilligungstexte (#19), Leiter-Onboarding (#20). Der Datenschutzreferent bekommt erst ganz am Ende alles auf einmal: [datenschutz-pruefliste.md](datenschutz-pruefliste.md).

### Offene Entscheidungen

| # | Frage | Issue |
|---|---|---|
| E2 | Pfarrleitung als Verantwortlicher | #4 |
| E3 | Nutzt die Pfarre die Mini-App der KJSÖ? | #5 |
| E4 | Rechtsgrundlage Gruppenzugehörigkeit | #6 |
| E6 | Pfarr-Admin und Datenschutzzuständige*r | #8 |
| E7 | Speicherfristen | #9 |
| E8 | Projektname und **Jungschar-Logo** | #10 |
| E9 | Interesse der KJS OÖ (DiLK) | #11 |
| E10 | Haftpflicht für den ehrenamtlichen Betrieb | #12 |
| E11 | Foto-Einwilligung 14–17 | #13 |

E1 (Hofkirchen an der Trattnach) und E5 (Hosting) sind entschieden.

---

## 6. Wünsche und Vorgaben des Projektinitiators

- **Design:** Theme „Wald“ als Standard, Abenteuer-Pass aus R5, andere Richtungen später als Themes. Modern, klar und intuitiv für Kinder, Jugendliche und Erwachsene. Am PC und am Handy gleich gut, mit eigenem Layout je Gerät.
- **Farben:** zuerst Jungschar-Petrol, dann Pfarre und Diözese (Ocker, Gelb), die Gemeindewappenfarben nur für kleine Details.
- **Navigation:** übersichtlich, feste Bereiche, kein Menüpunkt pro Event. Keine überfüllten Leisten: Die Leitung bekommt einen Punkt „Leitungsraum“, darin keine zweite Leiste, sondern eine eigene, lebendige Seite (16. Oktober 2026).
- **Funktion zuerst, Design später gemeinsam:** Gestaltung und Struktur aller Seiten werden in einer eigenen Runde angesehen, wenn das meiste an Funktionalität steht (16. Oktober 2026).
- **Funktionen selbst bauen**, aber immer mit Link zum offiziellen Jungschar-Angebot.
- **Notrufe:** Die App wählt nie selbst, auch nicht nach Rückfrage. Die Nummern stehen nur als Text da, damit Kinder nicht aus Versehen anrufen (14. Oktober 2026).
- **Rückfragen nur, wenn andere betroffen sind**, sonst sofort mit „Rückgängig“ (Spezifikation vom 14. Oktober 2026).
- **Alles, was man hinzufügt, muss man auch wieder entfernen können** (25. Oktober 2026).
- Die **Wahl- und Geschäftsordnung** der KJS Linz dient nur als Verweis und als Wissensquelle für die KI, das Konzept baut kein DiLK-Werkzeug.
- **Diözese erst vor der öffentlichen Nutzung kontaktieren.** Bis dahin wird mit Fantasiedaten gebaut.
- **Datenschutzreferent erst ganz am Ende, dann alles auf einmal.** Bis dahin nicht pro Änderung nachfragen. Offene Fragen kommen in [datenschutz-pruefliste.md](datenschutz-pruefliste.md).
- **Immer höchste Sicherheitsstandards, Best Practices und moderne Technik.** Im Zweifel die sicherere Variante wählen.
- **Anmeldung (30. Oktober 2026):** E-Mail + Passwort ist Pflicht, Passkey zusätzlich empfohlen, die Leitung zusätzlich mit 2FA. Google/GitHub erst nach der Anmeldung verknüpfbar, als schnellerer Weg. Details: [Entscheidung 0004](entscheidungen/0004-anmeldung-und-externe-dienste.md).
- **Externe Dienste (30. Oktober 2026):** Fremdinhalte, Schriften, Assets, Standort usw. sind erlaubt, wo sie gebraucht werden oder am besten passen. Daten an Externe aber immer so gering wie möglich halten, nichts Unnötiges weitergeben.
- **Alles verständlich und intuitiv:** Es muss klar erkennbar sein, was z. B. ein Gruppenname ist.
- **Fundbüro und Galerie speichern dauerhaft.** Fundstücke bleiben bis zum Austragen. In der Galerie wählt die Leitung pro Album die Sichtbarkeit: Teilnehmende, Familien der Pfarre, alle Angemeldeten oder öffentlich.
- **Fotos (1. November 2026, #44 entschieden):** F1–F7 an einer Stelle im Stammblatt, Galerie mit drei Stufen (F2, F7, F4), bei 14–17 je Punkt beide Zustimmungen. Details in der Spezifikation D2.
- **Bedienung einfacher (14. Oktober 2026):** weniger Infos auf einmal, Infos dort, wo man sie braucht, klar strukturierte Navigation, Leisten bündig am Rand.
- **Kontenmodell klar zeigen:** Eltern mit mehreren Kindern, Kinder in mehreren Gruppen, Jugendlichen-Konten ab 14, Leitungskonten. Bei gleichen Vornamen in Listen den Nachnamen-Initial dazu.
