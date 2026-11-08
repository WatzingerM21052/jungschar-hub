# Rework P4 – Profilmenü und Footer: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rechts oben in der Kopfleiste steht nur noch das Profilbild. Es öffnet das Profilmenü, am PC als Dropdown, am Handy als Bottom Sheet. Dazu kommen ein schlanker Footer auf jeder Seite und die Zielseiten Profil, Konto & Sicherheit, Anleitung, Feedback & Kontakt und Rechtstext-Platzhalter. Seitenleiste und Menüseite werden reine Navigation.

**Architecture:**

- Die Menüdaten liegen als reine Funktion `profilMenue()` in `lib/navigation.ts`.
- Eine Komponente `ProfilMenue.svelte` rendert je nach Breite ein Dropdown (`role="menu"`) oder ein Bottom Sheet (modaler `<dialog>`).
- `Kopfleiste.svelte` bindet sie ein, `AppRahmen` den neuen `Fusszeile.svelte`.
- Die neuen Seiten sind schlanke SvelteKit-Routen mit `SeitenKopf` und `InfoBox`.

**Tech Stack:** SvelteKit 2 und Svelte 5 (Runen), TypeScript, vitest (`*.spec.ts` Node, `*.svelte.spec.ts` Browser mit `vitest-browser-svelte`), Playwright (`*.e2e.ts`, Hilfen in `lib/e2e-hilfen.ts`), Lucide-Icons über `lib/icons.ts`.

**Spezifikation (verbindlich):** `docs/superpowers/specs/2026-11-08-rework-p4-profilmenue-footer-design.md`

## Global Constraints

- **Texte:** alle UI-Texte auf Deutsch, Begriffe aus `lib/wortschatz.ts`, wo vorhanden. Es heißt „Ausloggen“, nicht „Abmelden“ (E9). „wird protokolliert“ steht nirgends.
- **Kopfleiste:** kein Kontoname. Kein Herz bzw. Hilfe-Knopf in Kopfleiste und Seitenleiste. Hilfe & Kinderschutz nur im Profilmenü und im Footer.
- **Footer:** Text genau `Anleitung · Hilfe · Impressum · Datenschutz · Nutzungsbedingungen`, kein Kontakt.
- **Daten:**
  - Demo-E-Mails nur unter `example.org`.
  - Keine Betreiberangaben, Adressen oder Rechtstexte erfinden.
  - Feedback wird weder verschickt noch gespeichert. Meldung genau: „In der Testversion wird nichts verschickt.“
- **Icons und Klickziele:**
  - Keine Emoji bzw. Unicode-Zeichen als Icons, nur `Icon` aus `lib/icons.ts`. `icons.spec.ts` bleibt grün.
  - Kein Navigations- bzw. Menüpunkt teilt den Icon-Pfad mit einem anderen sichtbaren Punkt derselben Liste.
  - Klickziele mindestens 44 × 44 px. Kein `transform` bei `:hover`/`:active` auf Klickzielen. Die Sheet-Animation nur auf dem Panel und nicht bei `prefers-reduced-motion`.
- **Breakpoint:** Unter 960 px gilt Handy (Bottom Sheet), ab 960 px PC (Dropdown), wie Seitenleiste und untere Leiste.
- **Navigation:** immer nach `navRolle()` und `kontoSicht()`, Werkzeuge über `navRolle() === 'leitung' && kontoSicht().leitung ? leitungsWerkzeuge(ich()) : []` (#79).
- **Tests:**
  - Lokal nur die betroffenen Playwright-Dateien einzeln laufen lassen (RAM), den vollen Lauf macht CI.
  - Ist Port 4173 belegt, eine eigene Config auf 4174 nehmen und danach löschen.
  - Ein Playwright-Screenshot braucht etwa 800 ms Wartezeit nach dem Laden.
- **Commits:**
  - Commit je Task, nur explizite Pfade stagen. Die Nachricht endet mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Vor jedem Commit in `apps/web`: `npx prettier --write <Dateien>`, `npm run check`, die betroffenen vitest-Specs.

---

## Dateiübersicht

| Datei                                                                                                                                    | Aufgabe                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `src/lib/demo/konten.ts` (ändern)                                                                                                        | Feld `email` je Konto                                                    |
| `src/lib/navigation.ts` (ändern)                                                                                                         | `profilMenue()`, `fussNavigation` entfernen bzw. ersetzen, `footerLinks` |
| `src/lib/icons.ts` (ändern)                                                                                                              | neue Icons für das Profilmenü bzw. den Wechsel                           |
| `src/lib/components/ProfilMenue.svelte` (neu)                                                                                            | Knopf und Dropdown bzw. Sheet                                            |
| `src/lib/components/AnsichtWechseln.svelte` (neu)                                                                                        | Dialog mit `RollenSchalter`                                              |
| `src/lib/components/RollenSchalter.svelte` (ändern)                                                                                      | ohne Ausloggen-Knopf                                                     |
| `src/lib/components/Kopfleiste.svelte` (ändern)                                                                                          | Profilbild statt Herz, Testdaten am PC immer                             |
| `src/lib/components/Seitenleiste.svelte` (ändern)                                                                                        | ohne Kontoblock und Fuß-Links                                            |
| `src/lib/components/Fusszeile.svelte` (neu), `AppRahmen.svelte` (ändern)                                                                 | Footer                                                                   |
| `src/routes/mehr/+page.svelte` (ändern)                                                                                                  | ohne „Konto & Hilfe“                                                     |
| `src/routes/profil`, `konto`, `anleitung`, `feedback`, `impressum`, `datenschutz`, `nutzungsbedingungen` (neu), `einstellungen` (ändern) | Seiten                                                                   |
| `src/lib/e2e-hilfen.ts` (ändern) + betroffene `*.e2e.ts`                                                                                 | Kontowechsel über das Profilmenü                                         |
| `src/routes/profilmenue.e2e.ts` (neu)                                                                                                    | E2E für P4                                                               |

---

### Task 1: Daten – E-Mail, `profilMenue()`, Footer-Links

**Files:**

- Modify: `apps/web/src/lib/demo/konten.ts`, `apps/web/src/lib/navigation.ts`, `apps/web/src/lib/icons.ts`
- Test: `apps/web/src/lib/navigation.spec.ts`, `apps/web/src/lib/demo/konten.spec.ts`

**Interfaces:**

- Produces:

  ```ts
  // konten.ts: Konto bekommt
  /** Erfundene Adresse unter example.org (Testversion). */
  email: string;
  // navigation.ts
  export type ProfilEintrag = {
    id:
      "profil" | "einstellungen" | "anleitung" | "hilfe" | "feedback" | "konto";
    label: string;
    pfad: string;
    icon: IconName;
  };
  export function profilMenue(): ProfilEintrag[]; // genau diese Reihenfolge
  export const footerLinks: { id: string; label: string; pfad: string }[]; // Anleitung, Hilfe, Impressum, Datenschutz, Nutzungsbedingungen
  ```

  Labels: „Profil“, „Einstellungen“, „Anleitung“, „Hilfe & Kinderschutz“, „Feedback & Kontakt“, „Konto & Sicherheit“. Pfade: `/profil`, `/einstellungen`, `/anleitung`, `/hilfe`, `/feedback`, `/konto`. Footer-Pfade: `/anleitung`, `/hilfe`, `/impressum`, `/datenschutz`, `/nutzungsbedingungen`.

- [ ] **Step 1: Failing tests**

```ts
// navigation.spec.ts
import { footerLinks, profilMenue } from "./navigation";
import { icons } from "./icons"; // tatsächlichen Export-Namen in icons.ts nachsehen

describe("profilMenue (Rework P4)", () => {
  it("hat die Punkte aus Brief §5.3 in dieser Reihenfolge", () => {
    expect(profilMenue().map((e) => e.label)).toEqual([
      "Profil",
      "Einstellungen",
      "Anleitung",
      "Hilfe & Kinderschutz",
      "Feedback & Kontakt",
      "Konto & Sicherheit",
    ]);
    expect(profilMenue().map((e) => e.pfad)).toEqual([
      "/profil",
      "/einstellungen",
      "/anleitung",
      "/hilfe",
      "/feedback",
      "/konto",
    ]);
  });
  it("hat keine doppelten Icon-Pfade", () => {
    const pfade = profilMenue().map((e) => JSON.stringify(icons[e.icon]));
    expect(new Set(pfade).size).toBe(pfade.length);
  });
  it("Footer genau nach Brief §5.4, ohne Kontakt", () => {
    expect(footerLinks.map((l) => l.label).join(" · ")).toBe(
      "Anleitung · Hilfe · Impressum · Datenschutz · Nutzungsbedingungen",
    );
  });
});
// konten.spec.ts
it("jedes Demo-Konto hat eine erfundene Adresse unter example.org", () => {
  for (const a of ansichten)
    expect(konten[a].email).toMatch(/^[a-z0-9.-]+@example\.org$/);
  expect(new Set(ansichten.map((a) => konten[a].email)).size).toBe(
    ansichten.length,
  );
});
```

- [ ] **Step 2:** `npx vitest --run src/lib/navigation.spec.ts src/lib/demo/konten.spec.ts` → FAIL.
- [ ] **Step 3: Umsetzen.**
  - `email` in jedes Konto in `konten.ts`, aus dem Namen gebildet, z. B. `familie.berger@example.org`, `sophie@example.org`, `katrin.leitung@example.org`. Alle eindeutig, Kleinbuchstaben, ohne Umlaute.
  - `profilMenue()` und `footerLinks` in `navigation.ts`, nach den Interfaces oben.
  - Icons: Profil `user`, Einstellungen wie heute (`einstellungen`), Anleitung `book-open`, Hilfe & Kinderschutz wie heute (`hilfe`), Feedback `message-square` bzw. `message-circle`, Konto & Sicherheit `shield` bzw. `lock`.
  - Fehlende Icons als Lucide-Pfade in `icons.ts` ergänzen. Für „Ansicht wechseln“ (Task 2) gleich `repeat` bzw. `arrow-left-right`, für Ausloggen `log-out`.
  - `fussNavigation` bleibt in diesem Task (Task 2 entfernt die Nutzung).
- [ ] **Step 4:** Specs und `icons.spec.ts` grün, `npm run check`.
- [ ] **Step 5: Commit** `feat(nav): Profilmenü-Daten, Footer-Links, Demo-E-Mails (Rework P4)`

---

### Task 2: Profilmenü, Kopfleiste, Aufräumen

**Files:**

- Create: `apps/web/src/lib/components/ProfilMenue.svelte`, `apps/web/src/lib/components/AnsichtWechseln.svelte`, `apps/web/src/lib/components/profil-menue.svelte.spec.ts`
- Modify: `Kopfleiste.svelte`, `Seitenleiste.svelte`, `RollenSchalter.svelte`, `routes/mehr/+page.svelte`, `lib/navigation.ts` (`fussNavigation`/`menueNavigation` ohne Konto-Kategorie), `lib/e2e-hilfen.ts`, `navigation.spec.ts`, `mehr.svelte.spec.ts`, `seitenleiste.svelte.spec.ts` und alle betroffenen `*.e2e.ts` (Liste: `grep -rln "kontoWechseln\|RollenSchalter\|\.angemeldet\|Ausloggen\|Hilfe & Schutz\|aria-label=\"Konto" src`)
- Remove if unused: `Angemeldet.svelte`

**Interfaces:**

- Consumes: `profilMenue()`, Icons aus Task 1, `konten`, `ansichtVon`, `demo` (für das aktuelle Konto), `abmelden` aus `lib/demo/sitzung.svelte.ts`.
- Produces:
  - Knopf mit `aria-label="Profilmenü öffnen"`. Das Menü hat den Namen „Profilmenü“: am PC `role="menu" aria-label="Profilmenü"`, am Handy `<dialog aria-label="Profilmenü">`.
  - Punkte als Links bzw. `menuitem` mit genau den Labels aus Task 1, dazu die Knöpfe „Ansicht wechseln“ und „Ausloggen“.
  - Dialog „Ansicht wechseln (Testversion)“ mit den Radios aus `RollenSchalter`.
  - `kontoWechseln(page, konto: RegExp)` in `e2e-hilfen.ts` behält Signatur und Verhalten (ohne Neuladen) und läuft jetzt so: Profilbild → „Ansicht wechseln“ → Radio, am PC und am Handy.

- [ ] **Step 1: Failing Komponententest** `profil-menue.svelte.spec.ts`, Muster wie `seitenleiste.svelte.spec.ts`. Fälle:
  1. Ein Klick auf „Profilmenü öffnen“ zeigt Name, E-Mail (`familie.berger@example.org` bzw. der Wert aus Task 1) und alle 6 Punkte, „Ansicht wechseln“ und „Ausloggen“. Der Knopf hat `aria-expanded="true"`.
  2. Esc schließt, der Fokus liegt wieder auf dem Knopf.
  3. Am PC: Pfeil runter bewegt den Fokus vom ersten zum zweiten Punkt, Ende springt auf „Ausloggen“.
  4. „Ansicht wechseln“ öffnet den Dialog. Die Wahl „Sophie“ wechselt `demo.hauptrolle` auf Jugend.
  5. Die Kopfleiste enthält keinen Link bzw. Knopf mit dem Namen „Hilfe & Schutz“ oder dem Hilfe-Label aus `wortschatz.hilfe.name`.
- [ ] **Step 2:** Spec laufen lassen → FAIL.
- [ ] **Step 3: `ProfilMenue.svelte` bauen.**
  - Breite über `matchMedia('(min-width: 960px)')` mit Listener (Muster `AppRahmen`/Leiste aus P3).
  - **PC:** Dropdown absolut rechts unter dem Knopf, Breite ca. 300 px, Schatten `--schatten-2` (bzw. der Token aus P1).
    - Esc, Klick außerhalb (`pointerdown` am Dokument) und Routenwechsel (`$effect` auf `page.url.pathname`) schließen.
    - Pfeil hoch/runter/Pos1/Ende über die `menuitem`s.
  - **Handy:** `<dialog>` mit `showModal()`, am unteren Rand, `max-height: 85dvh`, Griff oben, `padding-bottom: env(safe-area-inset-bottom)`.
    - Klick auf `::backdrop`, also das Dialog-Element selbst außerhalb des Panels, schließt.
    - Wischen nach unten: Pointer-Events auf dem Griff bzw. Kopf, schließen ab 80 px nach unten.
    - Esc und Routenwechsel schließen.
  - **Kopf:** Initialen-Kreis 64 px in `konto.farbe`, `konto.name`, `konto.email`. Das Konto kommt aus `konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)]`, wie bisher in `Angemeldet`.
  - **Fokus:** Beim Öffnen auf den ersten Punkt, beim Schließen zurück auf den Knopf.
  - **Ausloggen:** wie bisher `raus()` im RollenSchalter, erst `goto('/einloggen')`, dann `abmelden()`. Die Logik wandert hierher, der RollenSchalter verliert Knopf und Funktion.
  - `AnsichtWechseln.svelte`: modaler `<dialog>` (Muster `Bestaetigung.svelte`, ohne Bestätigen-Knopf, mit „Schließen“). Darin `<RollenSchalter />`. Nach dem Wechsel schließt der Dialog.
- [ ] **Step 4: Kopfleiste.** Rechts `<ProfilMenue />` statt des Hilfe-Links. Am PC steht der `TestdatenHinweis` immer da (die Bedingung aus P3 fällt weg). Den Kommentar oben aktualisieren.
- [ ] **Step 5: Aufräumen.**
  - Seitenleiste: Konto-Kasten, `RollenSchalter`, Fuß-Links (Hilfe, Einstellungen) und das Konto-Icon der Icon-Leiste entfernen. Unten bleibt nur der Modusknopf.
  - `fussNavigation` entfernen.
  - In `menueNavigation` die Kategorie `konto` streichen (Typ `MenueKategorie['id']` anpassen). Auf `/mehr` den Block „Konto & Hilfe“ samt `Angemeldet`/`RollenSchalter` entfernen.
  - Den Icon-Dublettentest aus P3 (`navigation.spec.ts`) an die geänderte Fußliste anpassen.
  - `Angemeldet.svelte` löschen, wenn ungenutzt.
  - `handyNavigation` „Menü“-`auch`: `/hilfe` und `/einstellungen` bleiben drin. Seiten aus dem Profilmenü (`/profil`, `/konto`, `/anleitung`, `/feedback`, Rechtstexte) markieren keinen Punkt der unteren Leiste. Das ist so gewollt und bekommt keinen Test.
- [ ] **Step 6: E2E umstellen.**
  - `kontoWechseln` in `e2e-hilfen.ts` neu, siehe Interfaces.
  - Danach jede gefundene Datei anpassen: Selektoren `.seitenleiste .angemeldet` → prüfen über Profilbild öffnen und Namen im Menü lesen, oder über `konten`. Ausloggen → über das Profilmenü.
  - Hilfe-Wege → über das Profilmenü bzw. den Footer (Task 5) oder `page.goto('/hilfe')`.
  - Alle 17 E2E-Dateien nacheinander einzeln laufen lassen, bis alle grün sind.
- [ ] **Step 7:** vitest `src/lib` und betroffene Route-Specs, `npm run check`, `npm run lint`.
- [ ] **Step 8: Commit** `feat(shell): Profilmenü mit Ansicht wechseln und Ausloggen (Rework P4)`

---

#### Ergänzungen nach Plan-Review (verbindlich, gehen dem Text oben vor)

1. **Der Dialog „Ansicht wechseln“ liegt außerhalb des Menü-Panels.**
   - Sein Zustand (`wechselnOffen`) liegt auf Ebene von `ProfilMenue`, und er wird als Geschwister des Dropdowns bzw. Sheets gerendert, nie darin.
   - Ein Klick auf „Ansicht wechseln“ schließt erst das Menü und öffnet dann den Dialog.
   - Grund: Am PC würde der `pointerdown`-außerhalb-Handler den Klick im Dialog als „außerhalb“ werten. Am Handy würde ein `<dialog>` im Sheet-`<dialog>` mit dem Sheet verschwinden.
   - Komponententest 4 läuft für PC- und Handy-Breite.
2. **Der Menükopf zeigt zusätzlich eine kleine Zeile `konto.titel · konto.zusatz`**, wie bisher der Kontoblock, z. B. „Leiter*in · Leitung Füchse“, ohne `zusatz` nur der Titel.
   - Bestehende E2E-Prüfungen wie `angemeldetAls(page, 'Leitung Füchse')` in `rahmen.e2e.ts`, `katrinAngemeldet` in `doppelrolle.e2e.ts`, `leitung.e2e.ts` und `anmeldung.e2e.ts:178` werden nicht gelöscht oder abgeschwächt.
   - Sie lesen den Text jetzt aus dem geöffneten Profilmenü und schließen es danach wieder mit Esc. Gilt am PC und am Handy.
   - Die Prüfung „Kopfleiste enthält den Namen nicht“ bleibt.
3. **Die nativen Schließwege halten den Zustand synchron.**
   - Esc bzw. Zurück-Geste schließen den `<dialog>` am Browser vorbei. Deshalb `close`- und `cancel`-Events abfangen und `offen = false` setzen, für Sheet und Wechsel-Dialog.
   - Komponententest: Handy-Breite öffnen, Esc, erneut öffnen → sichtbar. Dasselbe für den Wechsel-Dialog.
4. **PC-Dropdown:** roving `tabindex`, also nur der fokussierte `menuitem` mit `tabindex=0`. Tab bzw. Shift+Tab schließen das Menü und geben den Fokus regulär weiter.

---

### Task 3: Seiten Profil, Einstellungen, Konto & Sicherheit, Anleitung, Rechtstexte

**Files:**

- Create: `apps/web/src/routes/profil/+page.svelte`, `routes/konto/+page.svelte`, `routes/anleitung/+page.svelte`, `routes/impressum/+page.svelte`, `routes/datenschutz/+page.svelte`, `routes/nutzungsbedingungen/+page.svelte`, Test `routes/profilseiten.svelte.spec.ts`
- Modify: `routes/einstellungen/+page.svelte`, `routes/einstellungen/einstellungen.svelte.spec.ts`

**Interfaces:**

- Consumes: `konten`/`ansichtVon`/`demo`, `familie` (`lib/demo/familie.svelte.ts`), `pcKategorien`, `leitungsWerkzeuge`, `ich`, `sichtbareGruppen` bzw. `eigeneGruppen` (`lib/demo/auswahl.svelte.ts`), `InfoBox`, `Leer`, `SeitenKopf`, `Knopf`.

- [ ] **Step 1: Failing Komponententest** `profilseiten.svelte.spec.ts` (Muster `uebersichten.svelte.spec.ts`):
  1. `/profil` als Eltern: h1 „Profil“, Name „Familie Berger“, E-Mail, die Kinder mit Gruppe und der Link „Meine Kinder“. Keine Benachrichtigungs-Schalter.
  2. `/profil` als Theresa: Kontoart, Gruppen, die Links „Leitungsraum“ und „Gruppe“ (bzw. die Werkzeuge nach `leitungsWerkzeuge`).
  3. `/einstellungen`: keine Karte „Familie“, keine Karte „Deine Daten“. Benachrichtigungen, Fotos und Darstellung sind vorhanden.
  4. `/konto` als Theresa: InfoBox mit „In der Testversion lässt sich hier nichts ändern“. Die Knöpfe „E-Mail ändern“, „Passwort ändern“, „Daten herunterladen“ und „Konto löschen“ sind `disabled`. Der Pflicht-Hinweis zur 2FA ist sichtbar. Als Eltern fehlt der Pflicht-Hinweis.
  5. `/anleitung` als Eltern: Das erste `<details>` hat die Überschrift „Für Eltern“ und ist `open`. Es gibt Abschnitte für Jugendliche, Mitglieder ab 18 und Leitung.
  6. `/impressum`, `/datenschutz`, `/nutzungsbedingungen`: h1 und der Text „Folgt mit dem Echtbetrieb“. Kein `@` im Text, also keine erfundenen Adressen.
- [ ] **Step 2:** Spec laufen lassen → FAIL.
- [ ] **Step 3: Seiten bauen** nach Spez. §5, Texte in eigenen Worten.
  - **Anleitung** in kurzen Schritten (3–6 je Rolle). Beschrieben wird nur, was es gibt: Start bzw. Leitungsraum, Kalender, Aktivitäten (Aktionen, Minis), Menü bzw. Seitenleiste mit den Kategorien, Profilmenü, die Testversion und „Ansicht wechseln“.
  - **Konto & Sicherheit:**
    - Karten „E-Mail-Adresse“ (zeigt `konto.email`), „Passwort“, „Anmeldung“ und „Deine Daten“.
    - In „Anmeldung“: Passkey empfohlen, zweiter Faktor. Für die Leitung zusätzlich „Für die Leitung Pflicht. Ein Passkey zählt als zweiter Faktor, ein Gerät bleibt 30 Tage gemerkt.“
    - Die Karte „Deine Daten“ samt Text und Knöpfen aus den Einstellungen hierher verschieben.
  - **Einstellungen:** „Familie“ nach `/profil` und „Deine Daten“ nach `/konto` verschieben. Untertitel: „Benachrichtigungen, Fotos und Darstellung.“ Den bestehenden `einstellungen.svelte.spec.ts` anpassen.
  - **Rechtstexte:** je ein Satz Zweck, z. B. „Hier stehen im Echtbetrieb die Angaben zum Betreiber nach dem E-Commerce-Gesetz und dem Mediengesetz.“, dazu die InfoBox „Folgt mit dem Echtbetrieb. Die Texte werden vorher juristisch geprüft.“
- [ ] **Step 4:** Specs grün, `npm run check`. Nach `npm run build` prüfen, dass alle neuen Routen unter `build/` liegen (Prerender).
- [ ] **Step 5: Commit** `feat: Seiten Profil, Konto & Sicherheit, Anleitung, Rechtstext-Platzhalter (Rework P4)`

---

### Task 4: Feedback & Kontakt

**Files:**

- Create: `apps/web/src/routes/feedback/+page.svelte`, `apps/web/src/lib/components/FeedbackDialog.svelte`, Test `apps/web/src/routes/feedback/feedback.svelte.spec.ts`
- Optional: reine Hilfsfunktion `feedbackBetreff(art)` / `geraetKurz(userAgent)` in `apps/web/src/lib/feedback.ts` + `feedback.spec.ts`

**Interfaces:**

- Consumes: `Bestaetigung.svelte` bzw. dessen Muster, `melden()` aus `lib/meldung.svelte.ts` (Signatur dort nachsehen).
- Produces: `type FeedbackArt = 'feedback' | 'fehler' | 'kontakt'`. Kartentitel „Feedback geben“, „Fehler melden“, „Kontaktanfrage“. Vorbelegte Betreffs „Feedback zum Jungschar-Hub“, „Fehler im Jungschar-Hub“, „Anfrage“.

- [ ] **Step 1: Failing tests:**
  - `feedback.spec.ts`:
    - `feedbackBetreff('fehler') === 'Fehler im Jungschar-Hub'`.
    - `geraetKurz` macht aus einem Chrome-User-Agent unter Windows etwa „Chrome · Windows“ und aus iPhone Safari „Safari · iOS“, mit unbekannten Werten → „Unbekanntes Gerät“.
  - `feedback.svelte.spec.ts`:
    1. Drei Karten, „Fehler melden“ öffnet den Dialog mit Betreff „Fehler im Jungschar-Hub“ und dem Kasten „Wird mitgeschickt“ (Seite, Gerät, abwählbar).
    2. „Senden“ mit leerer Nachricht bleibt offen und zeigt den Fehlertext am Feld, mit `aria-invalid`.
    3. Mit Nachricht schließt der Dialog, und die Meldung „In der Testversion wird nichts verschickt.“ erscheint.
    4. Der Zeichenzähler zeigt `0 / 2000`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Umsetzen.**
  - `FeedbackDialog` mit Props `art` und `offen` (bindable).
  - Die Felder Betreff und Nachricht (`textarea`, `maxlength=2000`) haben Labels.
  - „Wird mitgeschickt“ nur bei `fehler`, als Checkboxen „Seite: {pfad}“ und „Gerät: {geraetKurz}“, beide standardmäßig an.
  - Die Seite kommt aus `?von=` in der URL. Das Profilmenü bzw. der Footer hängt beim Link auf `/feedback` keinen Parameter an: `?von` wird nur genutzt, wenn er gesetzt ist, sonst `/feedback`.
  - Knöpfe „Senden“ und „Abbrechen“. Keine Speicherung, kein Netzwerk.
- [ ] **Step 4:** Specs grün, `npm run check`.
- [ ] **Step 5: Commit** `feat: Feedback & Kontakt mit Testversions-Formular (Rework P4)`

---

#### Ergänzung nach Plan-Review (verbindlich, geht dem Text oben vor)

- Die „Seite“ für „Fehler melden“ kommt nicht aus `?von=`. Die Seite `/feedback` merkt sich per `afterNavigate(({ from }) => …)` aus `$app/navigation` den Pfad, von dem man kam (ohne Basis, siehe `ohneBasis` in `lib/navigation.ts`), und nimmt ihn als Seite. Ohne `from`, also bei einem Direktaufruf, steht dort `/feedback`. Die URL bleibt sauber.
- Komponenten- bzw. E2E-Fall: Vom Kalender über das Profilmenü zu Feedback & Kontakt, dann „Fehler melden“. Der Kasten zeigt „Seite: /kalender“. Diesen Fall in `profilmenue.e2e.ts` (Task 5) aufnehmen, wenn er sich im Komponententest nicht abbilden lässt.

---

### Task 5: Footer und E2E

**Files:**

- Create: `apps/web/src/lib/components/Fusszeile.svelte`, `apps/web/src/routes/profilmenue.e2e.ts`
- Modify: `apps/web/src/lib/components/AppRahmen.svelte`, ggf. `apps/web/src/routes/einloggen/+page.svelte` (bzw. dessen Layout)

**Interfaces:**

- Consumes: `footerLinks` (Task 1), Seiten aus Tasks 3–4.
- Produces: `<nav aria-label="Rechtliches und Hilfe">` mit 5 Links.

- [ ] **Step 1: E2E schreiben** (`profilmenue.e2e.ts`, mit `test`/`expect`/`amHandy`/`kontoWechseln` aus `lib/e2e-hilfen.ts`):

```ts
import { amHandy, expect, kontoWechseln, test } from "../lib/e2e-hilfen";

const footer = (page) =>
  page.getByRole("navigation", { name: "Rechtliches und Hilfe" });

test("Profilmenü: Inhalt, kein Kontoname und kein Herz in der Kopfleiste", async ({
  page,
}) => {
  await page.goto("/");
  const kopf = page.getByRole("banner");
  await expect(kopf).not.toContainText("Familie Berger");
  await expect(kopf.getByRole("link", { name: /Hilfe/ })).toHaveCount(0);
  await kopf.getByRole("button", { name: "Profilmenü öffnen" }).click();
  const menue = amHandy(page)
    ? page.getByRole("dialog", { name: "Profilmenü" })
    : page.getByRole("menu", { name: "Profilmenü" });
  await expect(menue).toContainText("Familie Berger");
  await expect(menue).toContainText("@example.org");
  for (const p of [
    "Profil",
    "Einstellungen",
    "Anleitung",
    "Hilfe & Kinderschutz",
    "Feedback & Kontakt",
    "Konto & Sicherheit",
  ])
    await expect(
      menue.getByRole(amHandy(page) ? "link" : "menuitem", { name: p }),
    ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menue).toBeHidden();
  await expect(
    kopf.getByRole("button", { name: "Profilmenü öffnen" }),
  ).toBeFocused();
});

test("Ansicht wechseln und Ausloggen über das Profilmenü", async ({ page }) => {
  await page.goto("/");
  await kontoWechseln(page, /Katrin/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Leitungsraum",
  );
  await page
    .getByRole("banner")
    .getByRole("button", { name: "Profilmenü öffnen" })
    .click();
  await page
    .getByRole(amHandy(page) ? "button" : "menuitem", { name: "Ausloggen" })
    .click();
  await expect(page).toHaveURL(/\/einloggen$/);
});

test("Footer: fünf Links, führt zu den Seiten", async ({ page }) => {
  await page.goto("/kalender");
  await expect(footer(page).getByRole("link")).toHaveText([
    "Anleitung",
    "Hilfe",
    "Impressum",
    "Datenschutz",
    "Nutzungsbedingungen",
  ]);
  await footer(page).getByRole("link", { name: "Impressum" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Impressum");
  await expect(page.getByText("Folgt mit dem Echtbetrieb")).toBeVisible();
});

test("Handy: Sheet schließt per Tippen auf den Hintergrund, Footer über der unteren Leiste", async ({
  page,
}) => {
  test.skip(!amHandy(page), "nur Handy");
  await page.goto("/");
  await page
    .getByRole("banner")
    .getByRole("button", { name: "Profilmenü öffnen" })
    .click();
  const sheet = page.getByRole("dialog", { name: "Profilmenü" });
  await expect(sheet).toBeVisible();
  await page.mouse.click(195, 40);
  await expect(sheet).toBeHidden();
  await page.mouse.wheel(0, 5000);
  const f = await footer(page).boundingBox();
  const leiste = await page
    .getByRole("navigation", { name: "Hauptnavigation" })
    .locator("visible=true")
    .boundingBox();
  expect(f!.y + f!.height).toBeLessThanOrEqual(leiste!.y + 1);
});

test("Konto & Sicherheit: nichts änderbar in der Testversion", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("banner")
    .getByRole("button", { name: "Profilmenü öffnen" })
    .click();
  await page
    .getByRole(amHandy(page) ? "link" : "menuitem", {
      name: "Konto & Sicherheit",
    })
    .click();
  await expect(
    page.getByRole("button", { name: "Passwort ändern" }),
  ).toBeDisabled();
});
```

Hinweis: `page.mouse.click(195, 40)` trifft bei 390 × 844 den Hintergrund oberhalb des Sheets. Liegt dort das Sheet, eine freie Koordinate nehmen.

- [ ] **Step 2: Footer bauen.**
  - `Fusszeile.svelte` nach Spez. §6, in `AppRahmen` nach `main` innerhalb der Inhaltsspalte.
  - Der Rahmen bekommt `min-height: 100dvh` als Flex- bzw. Grid-Spalte, der Footer `margin-top: auto`, damit er auf kurzen Seiten unten sitzt.
  - Am Handy das untere Padding von `main` so verteilen, dass der Footer über der unteren Leiste endet: Der Footer bekommt das Padding für die Leiste, `main` nicht mehr.
  - Die Seite `/einloggen` (eigenes, schmales Layout ohne Rahmen?) bekommt denselben Footer, sofern sie nicht durch `AppRahmen` läuft.
- [ ] **Step 3:**
  - `npx playwright test src/routes/profilmenue.e2e.ts` einzeln, für die Projekte Handy und PC.
  - Danach `rahmen`, `navigation`, `shell` und `anmeldung` einzeln.
  - Prüfen, dass `shell.e2e.ts` (Kopfleiste klebt, Tab-Reihenfolge) weiter grün ist: Die Tab-Reihenfolge enthält jetzt den Profilmenü-Knopf statt Hilfe.
- [ ] **Step 4: Commit** `feat: Footer und E2E für Profilmenü (Rework P4)`

---

## Nach den Tasks (Controller)

- **Review:** Ein Gesamt-Review mit Zustandsketten-Tabelle (Breite × Konto × Menü offen/zu × Dialog), danach Fix-Runden an denselben Umsetzer und Nachkontrolle mit Sonnet.
- **Sichtprüfung:** am PC das Dropdown, Footer, Profil, Konto, Anleitung und Feedback, bei 390 px das Sheet und den Footer. Die Screenshots kommen per Node-Playwright-Skript in den SDD-Ordner. Vorher die Vorschau neu starten, denn `vite preview` hält nach einem Neubau die alte `index.html` im Cache.
- **Abschluss:** `docs/STAND.md` §0 und Memory aktualisieren, dann PR, CI und Merge.
