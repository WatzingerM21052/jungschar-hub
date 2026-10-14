# Projektstand & Übergabe

**Stand:** 14. Oktober 2026, abends · nach PR #49 · `main` = live · **Als Nächstes: UX-Überarbeitung umsetzen (siehe §0)**

Dieses Dokument ist der Einstieg für jede neue Arbeitssitzung: Was gibt es, wie läuft es, worauf muss man achten, was kommt als Nächstes.

---

## 0. ⚠️ Hier weitermachen (Übergabe 14. Oktober 2026)

**Nächste Aufgabe: die UX-Überarbeitung umsetzen.** Sie ist mit dem Projektinitiator fertig abgestimmt.
- **Spezifikation:** [docs/superpowers/specs/2026-10-14-ux-ueberarbeitung-design.md](superpowers/specs/2026-10-14-ux-ueberarbeitung-design.md). Dort stehen alle Entscheidungen, die 6 Umsetzungspakete (§8) und die Tests (§7).
- **Ablauf:**
  1. Aus der Spezifikation mit dem Skill `superpowers:writing-plans` einen Umsetzungsplan schreiben, unter `docs/superpowers/plans/`.
  2. Die Pakete der Reihe nach umsetzen, jedes als eigener PR. Wie immer: eigener Branch, nur explizite Pfade stagen, Checks abwarten, Squash-Merge.
- **Danach:** Backend #38 (siehe §5.2).

**Entscheidungen aus dem Gespräch am 14. Oktober 2026 (Kurzfassung der Spezifikation):**
1. **Leisten bündig am Rand:** am Handy oben und unten, am PC links. Kein weißer Abstand und keine schwebenden Inseln.
2. **Navigation je Kontoart (Variante A):** Eltern und Jugendliche haben Start · Kalender · Aktionen · Minis · Mehr. Leiter*innen haben Übersicht · Gruppe · Planen · Minis · Mehr. Der Leitungsbereich schrumpft von 7 auf 5 Bereiche (Übersicht, Gruppe, Planen, Minis, Aktionen).
3. **Konto wechseln (Testversion):** Der Schalter „Du siehst die App als“ hat drei Werte: Elternteil (Familie Berger) / Jugendliche*r (Sophie, 15) / Leiter*in (Katrin). Die Kopfleiste zeigt immer, wer angemeldet ist.
4. **Kontenmodell sichtbar:**
   - Elternkonto mit mehreren Kindern. Jedes Kind hat Farbe und Initial, oben gibt es eine Kinder-Leiste mit Filter.
   - Kinder können in mehreren Gruppen sein (Jonas: Füchse und Minis). Jeder Eintrag zeigt Kind und Gruppe.
   - Ab 14 gibt es ein eigenes Konto.
5. **Gleiche Vornamen:** Der Nachnamen-Initial kommt automatisch dazu, wenn ein Vorname in derselben Liste doppelt vorkommt („Anna B.“, „Anna K.“). Den vollen Nachnamen sieht nur die Leitung der eigenen Gruppe im Kind-Detail.
6. **Seitenaufbau „Als Nächstes + Bitte erledigen“:**
   - „Bitte erledigen“ enthält nur Pflichten.
   - Freiwilliges wie das Lager steht getrennt unter „Freiwillig“ bzw. „Gut zu wissen“.
   - Alles andere steht in den eigenen Bereichen statt auf der Startseite.
7. **Rückgängig statt Rückfrage:**
   - Was nur einen selbst oder die App-Daten betrifft, passiert sofort, mit „Rückgängig“ in der Meldung.
   - Rückfragen gibt es nur, wenn andere betroffen sind: Info, Termin, Tausch bestätigen, Abzeichen, Galerie „öffentlich“.
8. **Alles später entfernbar:** Abzeichen entfernen, Absage zurücknehmen, eigenen Termin löschen, Info zurückziehen.
9. **Einheitliche Knöpfe:**
   - Hauptaktion (gefüllt, höchstens eine pro Bereich), Nebenaktion (mit Rahmen), leise Aktion (unterstrichen), Entfernen (rot).
   - Ein „⋯“-Menü für seltene Aktionen pro Eintrag.
   - Gemeinsame Komponenten `Knopf.svelte` und `MehrMenue.svelte`.

**Design-Entwürfe:** Die HTML-Mockups aus dem Gespräch liegen nur lokal unter `.superpowers/brainstorm/` (in `.gitignore`):
- `navigation.html`
- `startseite.html`
- `konten.html`
- `rueckgaengig.html`

Die Spezifikation ist vollständig auch ohne sie.

---

## 1. Kurzfassung

- **Was ist das?** Eine mobile Web-App (PWA) für die Jungschar und die Minis der **Pfarre Hofkirchen an der Trattnach**. Später vielleicht ein Vorzeigemodell für die KJS OÖ.
- **Phase:** Phase 1 (MVP) wird gebaut, **ausschließlich mit Fantasiedaten**. Vor der öffentlichen Nutzung mit echten Daten braucht es die Freigabe von Pfarre und diözesanem Datenschutzreferat (Phase 0 als „Tor vor dem Go-live“).
- **Live (Testversion):** https://watzingerm21052.github.io/jungschar-hub/ (Suchmaschinen sind gesperrt)
- **Repo:** https://github.com/WatzingerM21052/jungschar-hub (privat)
- **Design-Leinwand:** https://claude.ai/artifact/B6EEaQAHWNFJB7TRVwYP1N (Runde 1: 15 Richtungen, Runde 2: R1–R5 + Farbtafel)
- **Konzept:** [docs/konzept/konzept-v2.md](konzept/konzept-v2.md) (Version 2.1)

---

## 2. Was fertig ist (Frontend, nur Fantasiedaten)

| Bereich | Pfad | Inhalt |
|---|---|---|
| Start | `/` | Begrüßung, nächster Termin, Mini-Dienst (Zusage/Tausch mit Bestätigung), Lager-Anmeldung, Abenteuer-Pass, „Als Nächstes“ |
| Kalender | `/kalender` | Liste nach Tagen oder Monatsansicht, Gruppenfilter, Hinweis zum Kalender-Abo |
| Aktionen | `/aktionen`, `/aktionen/[id]` | Status (offen / fast voll / Warteliste / beendet), Belegung, Detailseiten mit Ablauf und Mitbringliste. Statisch vorgerendert. Anmelden zeigt nur einen Hinweis. |
| Minis | `/minis` | Meine Dienste, Dienstplan, Tauschbörse (Anfragen an die Gruppe, Übernahme mit Bestätigung), Glossar „Was ist was?“ |
| Hilfe & Kinderschutz | `/hilfe` | 147 und Notrufe **nur zum Lesen, ohne Anruf-Knopf und ohne tel:-Link** (Kinderschutz), Beratungsstellen laut KJS Linz, eigene Abschnitte für Kinder und Erwachsene |
| Spielesammlung | `/spiele` | 7 eigene Spiele, Suche, Filter nach Alter, Ort und Dauer |
| Fundbüro | `/fundbuero` | Nur Gegenstände, „Das gehört uns!“ mit Bestätigung. Fundstücke bleiben, bis die Leitung sie als abgeholt austrägt. |
| Galerie | `/galerie` | Bewusst ohne Fotos. Die Leitung stellt pro Album die Sichtbarkeit ein (4 Stufen bis „öffentlich“). Fotos bleiben dauerhaft. |
| Leitungsbereich | `/leitung`, `/leitung/gruppen`, `/leitung/termine`, `/leitung/minis`, `/leitung/aktionen`, `/leitung/abzeichen`, `/leitung/info` | Übersicht mit Kennzahlen und Aufgaben. Gruppen: Steckbrief, Anwesenheit, Notfallkarten nur für die eigene Gruppe, Zugriffe protokolliert. Dienstplan und Tausch bestätigen. Abzeichen an mehrere Kinder vergeben, erscheinen im Abenteuer-Pass. Termine planen (geprüftes Formular, erscheint im Kalender) und absagen (bleibt sichtbar, als abgesagt markiert). Info an alle Eltern einer Gruppe, die neueste steht auf der Startseite der Familie. Anmeldelisten je Aktion und Küchenübersicht: Ernährung und 14 LMIV-Allergene als Zahlen, Namen erst auf Nachfrage (protokolliert). |
| Mehr | `/mehr` | Übersicht der Werkzeuge |
| Einstellungen | `/einstellungen` | Familie, Benachrichtigungen, gestaffelte Foto-Zustimmungen F1–F6, Theme-Vorschau, Datenexport (deaktiviert) |

**Querschnitt:**
- **Navigation:**
  - Handy: Kopfleiste (Logo, Hilfe-Knopf) und untere Leiste mit Start · Kalender · Aktionen · Minis · Mehr.
  - PC ab 960 px: Seitenleiste mit der Gruppe „Werkzeuge“, unten Hilfe & Kinderschutz und Einstellungen.
  - **Nie ein Menüpunkt pro Termin oder Aktion**, ein Test prüft das.
- **Verbindliche Aktionen** laufen immer über den Bestätigungsdialog (`Bestaetigung.svelte`). Danach erscheint eine kurze Rückmeldung (`melden()` aus `lib/meldung.svelte.ts`).
- **Gemeinsamer Demo-Zustand** in `lib/demo/zustand.svelte.ts`:
  - Inhalt: Rolle, Zusagen, Dienstplan, Tausch, Termine, Fundbüro und Alben.
  - Er bleibt beim Seitenwechsel erhalten, beim Neuladen wird er zurückgesetzt.
  - `demoZuruecksetzen()` für Unit-Tests.
- **Rollenwechsel (Testversion):**
  - „Ansicht: Familie / Leitung“ in der Seitenleiste und unter „Mehr“.
  - Ein Direktaufruf von `/leitung/*` setzt die Rolle auf Leitung.
  - In E2E-Tests deshalb über „Mehr“ wechseln und in der App weiterklicken, nicht mit `goto` neu laden.
- **Verständlichkeit:**
  - Marken an Terminen sagen „Gruppe Füchse“ bzw. „für Lena“.
  - Filter haben eine sichtbare Überschrift.
  - Die Monatsansicht hat eine Farblegende.
- **Logo, Favicon und App-Icon** sind das Jungschar-Bildzeichen, ausgeschnitten aus dem Logo auf jungschar.at. ⚠️ Die Zustimmung der KJS ist offen (E8, #10).
- **Barrierefreiheit:**
  - „Zum Inhalt springen“, `aria-current` in der Navigation.
  - Umschalter und Filter sind echte Radio-Gruppen, Dialoge nutzen das native `<dialog>`.
  - `prefers-reduced-motion` wird beachtet, Touch-Ziele sind mindestens 44 px groß.
- **Backend** (`apps/api`): bisher nur `GET /api/status` und CORS. Noch keine Datenbank angelegt.

---

## 3. Technik

| Teil | Technik | Ort |
|---|---|---|
| Frontend | SvelteKit 3 + Svelte 5 (Runes), TypeScript 6, `adapter-static`, Basispfad `/jungschar-hub` | `apps/web` |
| Backend | Hono auf Cloudflare Workers (portabel gehalten) | `apps/api` |
| Hosting | GitHub Pages (Frontend), Cloudflare Workers / D1 / R2 mit **EU-Jurisdiktion** (Backend, noch nicht deployt) | Entscheidungen 0001, 0002 |
| Design | Theme „Wald“: Tokens in `apps/web/src/lib/design/tokens.css`, Schriften DM Serif Display und DM Sans über `@fontsource` (lokal) | Entscheidung 0003 |
| Tests | Vitest (Unit, Projekt `server`), Playwright mit den Projekten **handy** (Pixel 7) und **pc** (1440×900) | `*.spec.ts`, `*.e2e.ts` |
| CI | `ci.yml` (Typen, Lint, Unit, E2E, API), `datenschutz-guard.yml` (gitleaks, keine Datendateien) | `.github/workflows` |
| Deploy | `deploy-pages.yml`: auf `main` erst nach grüner CI | |

### Wichtige Dateien

```
apps/web/src/
  lib/design/tokens.css        Farben, Schriften, Radien (Rollen-Tokens!)
  lib/navigation.ts            feste Navigation (+ Tests)
  lib/kalender.ts              Monatsraster, Gruppierung (+ Tests)
  lib/demo/*.ts                Fantasiedaten: termine, aktionen, minis, spiele, fundbuero, daten
  lib/demo/zustand.svelte.ts   gemeinsamer Demo-Zustand (Tausch bestätigen usw.)
  lib/meldung.svelte.ts        Rückmeldungen (Toast)
  lib/components/              Bausteine (SeitenKopf, Umschalter, FilterChips, InfoBox,
                               Bestaetigung, AnrufKnopf, Schalter, StatusChip, Fortschritt …)
  routes/                      Seiten (siehe Tabelle oben)
apps/api/src/index.ts          Hono-Worker
docs/konzept/konzept-v2.md     Gesamtkonzept
docs/entscheidungen/           Entscheidungslog (0001 Hosting, 0002 Framework, 0003 Design)
```

### Befehle

```sh
npm install
npm run dev:web                          # http://localhost:5173
npm run check                            # Typen Web + API
npm test                                 # Unit-Tests Web + API
npm run lint -w @jungschar-hub/web       # Prettier + ESLint
npm run test:e2e -w @jungschar-hub/web   # Playwright Handy + PC (baut selbst)
```

**Teststand:** 59 Unit-Tests, 2 API-Tests, 95 E2E-Tests (plus 1 nur am PC), alle grün.

---

## 4. Arbeitsweise und Stolperfallen

**Arbeitsweise:**
- **Immer auf einem eigenen Branch arbeiten** (`feat/…`, `fix/…`, `docs/…`). `main` ist geschützt und nimmt nur PRs mit grünen Checks an. Vor jedem Commit `git branch --show-current` prüfen.
- **Nur explizite Pfade stagen**, nie ganze Ordner (`git add -- <dateien>`).
- **PR → Checks abwarten → Squash-Merge.** Branches werden danach automatisch gelöscht.

**Werkzeuge und Fallen:**
- **Git unter Windows:** Netzbefehle mit `git -c http.sslBackend=schannel push|pull|fetch`.
- **Basispfad in Git Bash:** Ein lokaler Build mit Basispfad braucht `MSYS_NO_PATHCONV=1 BASE_PATH=/jungschar-hub …`, sonst wird der Pfad umgewandelt.
- **Playwright lokal:** Er läuft mit `workers: 1`. Mehrere parallele Chromium-Instanzen ließen Seitenaufrufe hängen, wenn wenig Arbeitsspeicher frei war. In der CI läuft er parallel mit 2 Wiederholungen.
- **Vorschau-Server nach jedem Build neu starten:** `vite preview` kennt sonst die neuen Dateinamen nicht und liefert 404.
- **Brave-Screenshots** (claude-in-chrome) hängen gelegentlich direkt nach einem Fenster-Resize. Ein zweiter Versuch klappt meist. Die Handy-Breite (390 px) wird mit Playwright geprüft.

**Abhängigkeiten:**
- **TypeScript 7** und **@types/node 26** sind zurückgestellt, Dependabot ignoriert diese Major-Updates. Grund: TS 7 bricht `eslint-plugin-svelte`, und die Laufzeit ist Node 24.

**Inhalte und Datenschutz:**
- **Svelte-Links** brauchen `resolve()` aus `$app/paths` (ESLint-Regel). Externe Links bekommen einen Kommentar `eslint-disable-next-line svelte/no-navigation-without-resolve`.
- **Keine echten Daten** im Repo, in Issues oder in Screenshots. Fremde Dokumente nur verlinken.

---

## 5. Nächste Schritte

### 1. Leitungsbereich: Verwaltungszentrum für Gruppenleiter*innen (#37), **fertig** (wird mit der UX-Überarbeitung umgebaut, siehe §0)

**Erledigt:**
- PR #43: Punkt 1 (Rollenwechsel), Punkt 2 (Navigation), Punkt 3 (Übersicht), Punkt 6 (Dienstplan und Tausch)
- PR #46: Punkt 4 (Gruppen, Anwesenheit, Notfallkarte) und Punkt 8 (Abzeichen)
- PR #47: Punkt 5 (Termine planen) und Punkt 9 (Info an die Gruppe)
- Danach: Punkt 7 (Anmeldungen und Küchenübersicht). Damit ist #37 komplett.

**Mögliche Erweiterungen später:**
- Warteliste
- Anmeldung durch Familien (Phase 2)
- PDF-Export
- Mehrere eigene Gruppen pro Leiter*in im Test zeigen

**Bausteine für Formulare:**
- `Feld.svelte`: Beschriftung, Hilfe und Fehler mit `aria-describedby` und `aria-invalid`.
- `lib/eingaben.ts`: Prüfregeln. Dieselben Regeln prüft später auch das Backend.
- Neue Seiten jeweils in `leitungNavigation` eintragen. Sie dürfen erst dort stehen, wenn die Seite existiert, sonst bricht das Prerendering.

Ziel: Alles, was Leiter*innen organisieren, an einem Ort, professionell und übersichtlich. Der Umbau soll so laufen:

1. **Rollenwechsel für die Demo:** Schalter „Ansicht: Familie / Leitung“ in der Seitenleiste bzw. unter Mehr, gespeichert im Demo-Zustand.
2. **Navigation bleibt fest:**
   - PC: neue Seitenleisten-Gruppe „Leitung“ (Übersicht, Gruppen, Termine planen, Dienstplan, Anmeldungen, Abzeichen).
   - Handy: Einstieg über „Mehr → Leitungsbereich“ und auf der Startseite. Dort gibt es Unter-Tabs, keine neuen Menüpunkte pro Termin.
3. **`/leitung` Übersicht:** Kennzahlen (Termine der Woche, offene Mini-Dienste, Tauschanfragen, Anmeldungen) und eine Aufgabenliste („3 Tausche warten auf Bestätigung“, „Abzeichen nach Gruppenstunde vergeben“, „Fundstück übergeben“).
4. **`/leitung/gruppen`:**
   - Teilnehmerliste mit Vornamen.
   - Anwesenheit pro Gruppenstunde abhaken.
   - Notfallkarte (Notfallkontakt, Allergien) nur für die eigene Gruppe, erfundene Daten, mit Hinweis auf Phase 2.
5. **`/leitung/termine`:** Formular „Neuer Termin“ (Titel, Datum, Zeit, Gruppe, Ort, Hinweis, Prüfung der Eingaben). Speichern mit Bestätigung, Ergebnis in `demo.termine` → erscheint im Kalender.
6. **`/leitung/minis`:**
   - Dienstplan bearbeiten (Mini einem Dienst zuweisen).
   - **Tausch bestätigen** über `tauschBestaetigen()`, das in `zustand.svelte.ts` schon vorbereitet ist.
   - Freie Dienste hervorheben.
7. **`/leitung/aktionen`:**
   - Anmeldeliste je Aktion (erfundene Kinder).
   - Küchenübersicht zusammengefasst nach den 14 LMIV-Allergenen.
   - Export als PDF (deaktiviert, Phase 2).
8. **`/leitung/abzeichen`:** Abzeichen an mehrere Kinder einer Gruppe vergeben, mit Bestätigung.
9. **„Info an die Gruppe“:** Nachricht an alle Eltern einer Gruppe, sichtbar für mindestens zwei Leiter*innen, **keine 1:1-Nachrichten an Kinder** (Konzept Kap. 7.1).
10. **Tests:**
    - E2E für jeden Ablauf, inklusive „Abbrechen ändert nichts“.
    - Unit-Tests für die Zustandslogik (`tauschBestaetigen` usw.).

### 2. Backend, erste echte API ohne Personenbezug (#38), **nach der UX-Überarbeitung**

- D1-Datenbank **mit `--jurisdiction=eu`** anlegen. Das geht nur beim Anlegen, siehe Hinweis in `wrangler.toml`.
- Tabellen für Termine, Aktionen (ohne Anmeldungen) und Spiele. Die Fantasiedaten dienen als Seed.
- Lesen ohne Login. Schreiben erst mit Leitungs-Login (Passkeys laut Konzept Kap. 11.3).
- Frontend: Wechsel von `lib/demo` auf `fetch`, mit Lade- und Fehlerzuständen.

### 3. Weitere Bausteine

- Impressum, Datenschutzinformation, Nutzungsbedingungen (#39). Pflicht vor dem Go-live.
- PWA mit Offline-Modus und Installation (#40).
- Dunkles Theme und Theme-Auswahl (#41).
- Später, nach DSFA-Freigabe (Phase 2): Anmeldung mit Notfalldaten, Lager-Modus offline, Galerie mit echten Fotos.

### 4. Organisatorisch: Phase 0, vor dem Go-live (Issues #14–#20)

Gespräch mit der Pfarrleitung (#14), Datenschutzreferat der Diözese (#15), KJS Linz (#16), DSFA (#17), AVV (#18), Einwilligungstexte (#19), Leiter-Onboarding (#20).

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
| – | Datenschutz-Einstellungen der Eltern ↔ Galerie-Stufen, **nur gemeinsam mit dem Projektinitiator** | #44 |

E1 (Hofkirchen an der Trattnach) und E5 (Hosting) sind entschieden.

---

## 6. Wünsche und Vorgaben des Projektinitiators (bisher)

- **Design:** Theme „Wald“ als Standard, Abenteuer-Pass aus R5, andere Richtungen später als Themes. Modern, klar und intuitiv für Kinder, Jugendliche und Erwachsene. Am PC und am Handy gleich gut, mit eigenem Layout je Gerät.
- **Farben:** zuerst Jungschar-Petrol, dann Pfarre und Diözese (Ocker, Gelb), die Gemeindewappenfarben nur für kleine Details.
- **Navigation:** übersichtlich, feste Bereiche, kein Menüpunkt pro Event.
- **Funktionen selbst bauen**, aber immer mit Link zum offiziellen Jungschar-Angebot.
- **Notrufe:** Die App wählt nie selbst, auch nicht nach Rückfrage. Die Nummern stehen nur als Text da, damit Kinder nicht aus Versehen anrufen (Wunsch vom 14. Oktober 2026). Verbindliche Aktionen laufen immer mit Bestätigungsdialog.
- Die **Wahl- und Geschäftsordnung** der KJS Linz dient nur als Verweis und als Wissensquelle für die KI, das Konzept baut kein DiLK-Werkzeug.
- **Diözese erst vor der öffentlichen Nutzung kontaktieren.** Bis dahin wird mit Fantasiedaten gebaut.
- **Datenschutzreferent erst ganz am Ende, dann alles auf einmal.** Bis dahin nicht pro Änderung nachfragen. Offene Fragen kommen in [docs/datenschutz-pruefliste.md](datenschutz-pruefliste.md).
- **Immer höchste Sicherheitsstandards, Best Practices und moderne Technik.** Im Zweifel die sicherere Variante wählen.
- **Alles verständlich und intuitiv:** Es muss klar erkennbar sein, was z. B. ein Gruppenname ist.
- **Fundbüro und Galerie speichern dauerhaft.** Fundstücke bleiben bis zum Austragen. In der Galerie wählt die Leitung pro Album die Sichtbarkeit: Teilnehmende, Familien der Pfarre, alle Angemeldeten oder öffentlich.
- **Datenschutz-Einstellungen der Eltern** werden später gemeinsam überarbeitet (#44).
- **Bedienung einfacher (14. Oktober 2026):**
  - weniger Infos auf einmal, Infos dort, wo man sie braucht
  - klar strukturierte Navigation, Leisten bündig am Rand
  - alles rückgängig machbar bzw. entfernbar
  - Details siehe §0 und die Spezifikation.
- **Kontenmodell klar zeigen:** Eltern mit mehreren Kindern, Kinder in mehreren Gruppen, Jugendlichen-Konten ab 14, Leitungskonten. Bei gleichen Vornamen in Listen den Nachnamen-Initial dazu.
