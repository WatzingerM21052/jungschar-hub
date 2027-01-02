# Entwicklung

Technik, Befehle, Arbeitsweise und bekannte Stolperfallen. Der Ablauf für Beiträge (Branch, Pull Request, Review) steht in [CONTRIBUTING.md](../CONTRIBUTING.md).

## Technik

| Teil     | Technik                                                                                                                                                                                                                                                                                                                                                                                                 | Ort                                         |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Frontend | SvelteKit 3 + Svelte 5 (Runes), TypeScript 6, `adapter-static`                                                                                                                                                                                                                                                                                                                                          | `apps/web`                                  |
| Backend  | Hono auf Cloudflare Workers (portabel gehalten)                                                                                                                                                                                                                                                                                                                                                         | `apps/api`                                  |
| Hosting  | Ein Cloudflare Worker für App und API, D1 / R2 mit **EU-Jurisdiktion**; GitHub Pages leitet nur noch weiter                                                                                                                                                                                                                                                                                             | Entscheidungen 0001, 0002, 0006             |
| Design   | Theme „Wald“: Tokens in `apps/web/src/lib/design/tokens.css` (seit B1 verbindlich: Status `--erfolg*`/`--warnung*`/`--hinweis-*`, Gruppenfarben `--gruppe-*` über `lib/gruppenFarben.ts`, Kinderpalette, Radien `--radius-gross/-mittel/-klein/-pille`, Schriftstufen `--text-*`, Abstände `--abstand-1…6`, Knöpfe und Felder 44 px), Schriften DM Serif Display und DM Sans über `@fontsource` (lokal) | Entscheidung 0003                           |
| Tests    | Vitest mit den Projekten **server** (Node) und **client** (Browser-Komponententests), Playwright mit den Projekten **handy** (Pixel 7) und **pc** (1440×900)                                                                                                                                                                                                                                            | `*.spec.ts`, `*.svelte.spec.ts`, `*.e2e.ts` |
| CI       | nur an PRs: `ci.yml` (Typen, Lint, Unit, Client, API), `datenschutz-guard.yml` (gitleaks, keine Datendateien); E2E nur lokal vor jedem Push oder von Hand über `e2e.yml`                                                                                                                                                                                                                                | `.github/workflows`                         |
| Deploy   | `deploy-app.yml`: auf `main` Typen und Build, dann zu Cloudflare ausliefern (Tests liefen schon am PR); `deploy-pages.yml` stellt nur die Umleitung bereit                                                                                                                                                                                                                                              |                                             |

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
  routes/                        Seiten (siehe docs/funktionen.md)
apps/api/src/index.ts            Hono-Worker (Einstieg: worker.ts, mit nächtlichem Aufräumen)
```

### Befehle

```sh
npm install
npx vite dev --host 127.0.0.1 --port 5173   # in apps/web (siehe „Werkzeuge und Fallen“)
npm run check                            # Typen Web + API
npm test                                 # Unit-Tests Web + API
npm run lint -w @jungschar-hub/web       # Prettier + ESLint
npm run test:e2e -w @jungschar-hub/web   # Playwright Handy + PC (baut selbst)
```

In `apps/web`: `npx vitest run --project server` (Logik), `npx vitest run --project client <datei>` (Komponenten im Browser), `npx playwright test <datei>` (einzelne E2E-Datei).

**Teststand (31.12.2026):** 4424 Unit-Tests (server), 1465 Komponententests (client), 377 API-Tests, 751 E2E-Tests (Handy und PC, lokal), alle grün. Im vollen Lauf scheitern einzelne Komponententests manchmal am Zeitlimit; die betroffenen Dateien dann einzeln wiederholen.

## Arbeitsweise

### Grundregeln

- **Arbeitsordner:** `code/main` (ein Worktree, Branch je Paket). Vorschau mit `npm run dev` in `apps/web` (Port 5180), UI-Prüfung in Brave, 390 px zusätzlich mit Playwright.
- **Branches und Merge:** `main` ist geschützt (nur Squash, Pflicht-Checks Secrets-Scan, Keine Datendateien, Web, API; kein Bypass). Branch → PR → grüne CI → kurzes Review → `gh pr merge <nr> --squash`.
- **Vor jedem Push:**
  - Prettier, ESLint, `svelte-check` und `icons.spec` (keine Pfeil-, Haken- oder ⋯-Zeichen außerhalb von Kommentaren).
  - Nach CSS-Änderungen `npm run build`, denn der Dev-Server verschluckt kaputtes CSS.
  - Vitest mit `--maxWorkers=2`. Vitest und Playwright nie gleichzeitig laufen lassen.
  - **E2E lokal ist Pflicht** (`npm run test:e2e` in `apps/web`, gut eine Stunde). Die CI prüft sie seit 6.12. nicht mehr. Bricht der Lauf wegen Speichermangels ab, nicht pushen, sondern neu starten, wenn genug Speicher frei ist.
  - **Handy und PC nacheinander** (`--project=handy`, dann `--project=pc`). Gleichzeitig reichen 16 GB Arbeitsspeicher nicht, dann scheitern Tests ohne Grund.
  - **Bildvergleich:** `bildvergleich.e2e.ts` vergleicht zehn Seiten mit den Bildern in `apps/web/bildvergleich/`. Ist die Änderung gewollt: Unterschiede ansehen, dann `npx playwright test bildvergleich --update-snapshots`. Läuft nur unter Windows (Schriften sehen sonst anders aus).
  - **Actions-Minuten sparen:** erst lokal alles grün, dann pro PR nur einmal pushen, keine Nachbesserungs-Pushes; mehrere Pakete in einem PR bündeln.
  - Datumsabhängige Tests immer relativ zu `demoJetzt()` schreiben, nie mit festen Tagen wie „Rorate“.
- **Hell bleibt Hell:** Änderungen für Dunkel nur über Tokens oder Regeln unter `:root[data-modus='dunkel']`; der helle Modus soll pixelgleich bleiben (Vergleich vorher/nachher mit fester Uhr).
- **Kontrast-Scan:** `node tools/darstellung/kontrast-scan.mjs <Rolle> <Seiten> <Themes> [Breite]` (Dev-Server auf 5180) misst im Dunkeln jede Schrift und jedes Icon. Bei neuen Seiten oder Komponenten laufen lassen, Ziel: keine Funde.
- **Dunkle Farben** nur über `tools/darstellung/dunkel.mjs` ändern, dann `node dunkel.mjs ../../apps/web/src/lib/design/dunkel.css` in `tools/darstellung`.
- **Private Unterlagen nie einchecken:** `Spielideen/`, `privat/` und `static/_dummy/` stehen in `.gitignore`. Fremde Unterlagen nur in eigenen Worten, keine Namen anderer Schulungsteilnehmer.
- **Doku:** STAND.md ist die eine Stelle für „aktuell“. Fertige Spezifikationen und Pläne kommen nach `docs/archiv/` (Regeln in [docs/README.md](README.md)).

### Ablauf

- **Immer auf einem eigenen Branch arbeiten** (`feat/…`, `fix/…`, `docs/…`). `main` ist geschützt und nimmt nur PRs mit grünen Checks an. Vor jedem Commit `git branch --show-current` prüfen.
- **Nur explizite Pfade stagen**, nie ganze Ordner (`git add -- <dateien>`).
- **PR → Checks abwarten → Squash-Merge.** Branches werden danach automatisch gelöscht.
- **Größere Aufgaben:** zuerst Spezifikation (`docs/archiv/specs/`), dann je Paket ein interner Umsetzungsplan (nicht im Repo) mit einer Tabelle „Zustandsketten“ für das Review. Nach dem Merge den Verlauf in `docs/archiv/verlauf/` und STAND.md nachziehen.

### Werkzeuge und Fallen

- **Git unter Windows:** Netzbefehle mit `git -c http.sslBackend=schannel push|pull|fetch`. `gh pr merge` meldet danach beim lokalen Nachziehen einen SSL-Fehler, der Merge selbst klappt; danach mit schannel pullen.
- **Ausliefern:** Push auf `main` startet „Deploy App (Cloudflare)“. Dafür braucht GitHub einmalig das Secret `CLOUDFLARE_API_TOKEN` (Cloudflare-Vorlage „Edit Cloudflare Workers“, nur das Konto der Jungschar). Ohne Secret oder von Hand: `npm run ausliefern` im Hauptordner. Nie `wrangler deploy` direkt, sonst geht womöglich ein Test-Build online. Neue Migrationen vorher anwenden: in `apps/api` `npx wrangler d1 migrations apply jungschar-hub --remote`.
- **Basispfad in Git Bash:** Ein lokaler Build mit Basispfad braucht `MSYS_NO_PATHCONV=1 BASE_PATH=/jungschar-hub …`, sonst wird der Pfad umgewandelt.
- **Playwright lokal:** Er läuft mit `workers: 1`. Mehrere parallele Chromium-Instanzen ließen Seitenaufrufe hängen, wenn wenig Arbeitsspeicher frei war. Der volle Lauf ist vor jedem Push Pflicht (die CI prüft E2E nicht mehr); beim Entwickeln nur die betroffenen Dateien laufen lassen.
- **Port 4173:** Playwright startet die Vorschau selbst und bricht ab, wenn der Port schon belegt ist. Für eigene Sichtprüfungen deshalb einen anderen Port nehmen oder die Vorschau danach beenden (nur den Prozess mit „vite“ **und** „preview“, sonst trifft man den Playwright-MCP-Server).
- **Vorschau-Server nach jedem Build neu starten:** `vite preview` kennt sonst die neuen Dateinamen nicht und liefert 404.
- **Dev-Server:**
  - `npm run dev:web -- --port …` reicht das Argument falsch weiter. Besser in `apps/web` `npx vite dev --host 127.0.0.1 --port 5173 --strictPort`.
  - Nach vielen Hot-Reloads lädt Vite Module doppelt (`?t=…`), die Anzeige wirkt dann inkonsistent, oder der Server hängt. Neu starten.
  - Unter Windows beendet das Stoppen der Shell den Vite-Prozess nicht. Den Node-Prozess gezielt beenden.
  - Für Sichtprüfungen ist `vite preview` am Build stabiler.
- **Svelte-Fallen:**
  - `obj[key] ??= []` auf `$state` gibt das rohe Array zurück, nicht den Proxy (`assignment_value_stale`). Deshalb erst zuweisen, dann lesen. Server-Unit-Tests (Node, ohne Proxys) fangen das **nicht**, nur Client- und E2E-Tests.
  - Nach einer Aktion, die den angezeigten Datensatz entfernt oder abschließt, nicht mehr aus abgeleiteten Werten (`$derived`) lesen: Werte vorher in eine Konstante holen (Paket 7: Absturz nach „Widersprechen“).
  - Funktionen, die Zustand lesen und schreiben, nie direkt in `$effect` aufrufen, sondern in `untrack(...)` bzw. `onMount`.
- **Testdaten folgen dem echten Datum:** `demoStichtag()` reicht das echte Datum bis 12.12.2026 durch, danach läuft es in einem Kreis von 8 Wochen ab dem 13.10. weiter (gleicher Wochentag, nie außerhalb der Testdaten). „Heute“ immer über `demoStichtag` bzw. `demoJetzt` holen, nie direkt `new Date()`; in E2E-Tests `baldIso()`. Mit `E2E_DATUM=JJJJ-MM-TT` laufen die E2E-Tests an einem beliebigen Tag (nur Tests mit dem `test` aus `e2e-hilfen`). Startdaten und Tests müssen für **jeden** Stichtag vom 13.10. bis 12.12. stimmen. Beim Ergänzen immer gegen das Ende des Fensters prüfen, nicht nur gegen heute. Tests legen ihre Termine möglichst selbst an und hängen nicht an „vergangen“ oder „kommend“ einzelner Termine (am 16./17.10. und ab 26.10. kippten deshalb schon Tests).
- **E2E:** Konten über `lib/e2e-hilfen.ts` wechseln (`alsAnsicht`, `kontoWechseln`, `alsLeitung`, `ueberMehr`), nicht mit `goto` neu laden: Neuladen setzt den Demo-Zustand zurück. `test`/`expect` kommen aus `lib/e2e-hilfen.ts` (jede Seite startet als Elternteil).
- **E2E:** Termine mit `baldIso()` aus `lib/e2e-hilfen.ts` anlegen (rechnet vom Demo-Stichtag, nie vom echten Datum). Einträge in langen Listen (z. B. Archiv, 60 je Seite) über die Suche finden statt über die Position.
- **Komponententests:** `Bestaetigung` meldet Schließen und Abbrechen erst im `close`-Ereignis, das der Browser asynchron schickt. Rückrufe und Meldungen danach mit `vi.waitFor` bzw. `expect.poll` prüfen, sonst fallen die Tests in der CI gelegentlich.
- **E2E:** Vor einem Klick nicht `count()` auf noch nicht gerenderte Listen verwenden, sondern auf `toHaveCount(n)` bzw. `toBeVisible()` warten.
- **Python unter Windows** schreibt Dateien mit CRLF. Mit `newline='\n'` öffnen oder danach Prettier laufen lassen.

### Sicherung zurückholen

Zuerst prüfen, ob Cloudflares eigener Rückweg reicht (sieben Tage, ganze Datenbank): `npx wrangler d1 time-travel restore jungschar-hub --timestamp=…`. Sonst in `apps/api`:

1. Kennung suchen: `npx wrangler d1 execute jungschar-hub --remote --command "SELECT id, tag FROM sicherungen WHERE fertig IS NOT NULL ORDER BY tag DESC"`. Gibt es die Datenbank nicht mehr, stehen die Ordner im Cloudflare-Dashboard unter R2, `sicherung/`.
2. `PFEFFER` aus dem Passwortmanager in `$env:PFEFFER` legen, dann `npm run wiederherstellen -- <Kennung> <Datei.sql>`. Am Server ändert das nichts.
3. Leere Datenbank mit `--jurisdiction=eu` anlegen, alle Migrationen anwenden, Datei mit `npx wrangler d1 execute <Name> --remote --file <Datei.sql>` einspielen und nachsehen.
4. Erst dann die Kennung der Datenbank in `wrangler.toml` tauschen und ausliefern. Die SQL-Datei enthält alles im Klartext: danach löschen.

### Abhängigkeiten

- **TypeScript 7** und **@types/node 26** sind zurückgestellt, Dependabot ignoriert diese Major-Updates. Grund: TS 7 bricht `eslint-plugin-svelte`, und die Laufzeit ist Node 24.

### Inhalte und Datenschutz

- **Svelte-Links** brauchen `resolve()` aus `$app/paths` (ESLint-Regel). Externe Links bekommen einen Kommentar `eslint-disable-next-line svelte/no-navigation-without-resolve`.
- **Keine echten Daten** im Repo, in Issues oder in Screenshots. Fremde Dokumente nur verlinken.
- **Externe Dienste und Inhalte** sind erlaubt, wo sie gebraucht werden oder am besten passen, aber mit so wenig Daten wie möglich (Entscheidung 0004).

## Bekannt unzuverlässige Tests

**Bekannt unzuverlässig:**

- `protokoll.e2e.ts` „Kind-Protokoll: freigeben…“: Der Klick auf Lena landet manchmal nicht im Stammblatt, auch auf `main`. Einzeln wiederholen.
- `album.svelte.spec.ts` (Galerie): Lokal verliert der Browser die Verbindung, wenn die Datei nach `einteilung-anlegen.svelte.spec.ts` läuft, auch auf `main`. Einzeln ist sie grün, die CI ebenso. Bei Vollläufen die Client-Tests in Teilen laufen lassen.
- `leitung-minis.svelte.spec.ts` (Reiter „Minis“) und `Bestaetigung.svelte.spec.ts` („verschieben …“) fallen unter Last gelegentlich, einzeln grün.
