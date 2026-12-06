# Gruppenleitung zugleich Elternteil: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. **Sparmodus wie Paket 7:** EIN Umsetzer (Opus) für Task 1 und Task 2 nacheinander, mit Commit nach jedem Task. Danach EIN gemeinsames Review (Opus), das zugleich Gesamt-Review ist und die „Zustandsketten“ prüft. Fixes gehen an denselben Umsetzer. Task 3 (Doku) macht der Controller. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Eine Gruppenleitung, die zugleich Elternteil ist, hat **ein** Konto mit beiden Rollen (Entscheidung 23.10., Prüfliste V20). Leitungsraum und „Meine Kinder“ stehen nebeneinander, es gibt keinen Umschalter. Die Rechte addieren sich nie zu mehr als der Summe, und das Protokoll trennt die Rollen.

**Entscheidungen des Projektinitiators** (verbindlich):
- 23.10.:
  - Ein Konto mit mehreren Rollen, kein Umschalter.
  - Am eigenen Kind ändert die Person, was Eltern zusteht (Einwilligungen, Notfallkarte), nur über „Meine Kinder“, damit das Protokoll die Rolle trennt. Am eigenen Kind gibt es keine GL-Vorschläge.
  - „Rolle nehmen“ entfernt nur die Leitungsrolle. Das Eltern-Konto und die Verbindung zum Kind bleiben. Löschen auf der einen Seite reißt die andere nicht mit.
- 30.10.:
  - **Testperson:** Katrin (GL Füchse) ist Mutter von **Ben Huber** (Füchse, also ihre eigene Gruppe). Ihr Eltern-Konto ist das bestehende `k-familie-huber`. Ihr Anmeldeknopf bleibt.
  - **Gemeinsame Seiten zeigen beides nebeneinander:**
    - Start ist der Leitungsraum, dort zusätzlich ein eigener Bereich „Meine Kinder“ mit den Familien-Aufgaben.
    - Kalender: Leitungsfilter nach Gruppe plus die Auswahl „Meine Kinder“.
    - Aktionen: Anmelde-Knöpfe für die eigenen Kinder neben dem Link zur Anmeldeliste.
  - **Am eigenen Kind im Leitungsraum:**
    - GL-Alltag ja: Anwesenheit, Abzeichen, Hinweis für die Leitung.
    - Keine GL-Vorschläge, keine Papier-Erklärungen.
    - Im Stammblatt ein Hinweis mit Link zu „Meine Kinder“.

**Architecture:**
- **Verbindung am Konto, nicht an der Person:** `Konto.personId?: string` heißt „dieses Eltern-Konto gehört demselben Benutzerkonto wie die Leitungsperson X“. Grund: `rolleNehmen` löscht die Person aus `demo.personen`, die Verbindung muss das überleben.
  - Reine Regeln in `lib/verwaltung/doppelrolle.ts`.
- **Hauptrolle und wirkende Rolle:**
  - Neu `demo.hauptrolle: Rolle` ist die Rolle aus der Anmeldung (Kontoart).
  - `demo.rolle` bleibt die **wirkende** Rolle. Alle bestehenden Rollenprüfungen und `protokollieren` (wer = `ichId` bzw. `kontoId`) bleiben damit unverändert richtig.
  - Die wirkende Rolle setzt `bereichBetreten(bereich)` aus `lib/demo/bereich.svelte.ts`.
  - **Familienbereich** (`/mehr/kinder…`, `/mehr/infos`, `/mehr/pass`): Katrin handelt als Elternteil (`rolle = 'eltern'`, `kontoId = k-familie-huber`).
  - **Überall sonst:** als Leitung.
- **Wann umgeschaltet wird:** **vor** dem Rendern der Zielseite, sonst protokolliert ein `einmalProBesuch` beim Laden unter der alten Rolle.
  - Familien-Layouts und das Leitungs-Layout rufen `bereichBetreten` oben im Script auf.
  - Das Root-Layout ruft es zusätzlich in `$effect.pre` je Route auf, für die gemeinsamen Seiten.
- **Navigation, Kopfzeile, Kontowechsel und Begrüßung** richten sich nach der **Hauptrolle** und `kontoSicht()`, nie nach der wirkenden Rolle. So bleibt die Navigation beim Wechsel zwischen den Bereichen stabil.
- **Anzeige vs. Rechte:**
  - `istEigenesKind` in `rechte.ts` bleibt **unverändert**. Es ist die Rechte-Schranke hinter `darfIchBearbeiten`/`meineRechteFuer` und lässt die Leitung nie durch.
  - Für Listen „meiner Kinder“ auf gemeinsamen Seiten gibt es den neuen Anzeige-Helfer `kinderDesKontos()`. Er vergibt keine Rechte.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright.

## Global Constraints

- **Aus dem Plan Paket 5b:** Es gelten alle Global Constraints aus `docs/archiv/plans/2026-10-23-gruppen-kinder-paket-5b-verwaltung.md`. Lies dort den Abschnitt „## Global Constraints“. Er regelt:
  - Importe
  - Protokoll vor dem Entfernen, nie Inhalt
  - jede Aktion prüft ihre Rolle selbst, mit einem Test für die falsche Rolle („ohne Änderung, ohne Protokoll“ wirklich prüfen)
  - Design-Regeln
  - E2E unabhängig vom echten Datum (Stichtage 13.10.–12.12.)
  - nur explizite Pfade stagen, nicht pushen, kein Amend
  - RAM knapp, nur betroffene Playwright-Dateien
- **Branch** `feat/gl-zugleich-elternteil` (legt der Controller an, Basis `main`).
- **Commit-Trailer:**
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  ```
- **Playwright lokal:** Port 4173 kann noch von einer alten Vorschau belegt sein. Dann mit `--config` auf eine eigene Konfiguration ausweichen, die `webServer` auf Port 4174 legt und `testDir` auf `apps/web/src` setzt. Vorschau-Server nur über die Kommandozeile mit „vite“ **und** „preview“ beenden. Am sichersten ist es, sie direkt mit `node …/vite.js preview` zu starten, das lässt sich sauber stoppen.
- **Kein neues Konto im Anmeldeschalter.** Katrin bekommt nur das Eltern-Konto dazu.
- **Nichts ist rein UI-seitig gesperrt.** Was die Oberfläche am eigenen Kind ausblendet (GL-Vorschlag), lehnt auch die Aktion selbst ab.
- **Rein additiv für Katrin:** Bestehende Leitungs-Tests (`alsLeitung`, 23 Aufrufe, und Direktaufrufe `page.goto('/leitung/…')`) laufen als Katrin.
  - Der Bereich „Meine Kinder“ im Leitungsraum hat **eigene Überschrift und eigene Zahl**, er geht nicht in „Bitte erledigen (n)“ ein.
  - Die Kalender-Auswahl „Meine Kinder“ gibt es nur für Konten mit Eltern-Konto.
  - Vorher per `grep` prüfen, welche Tests Links in Seitenleiste bzw. „Mehr“ oder Chips „Termine von“ als Leitung zählen. Betroffene Zähler im Commit begründen.
- **Texte (verbindlich):**
  - Hinweis im Stammblatt des eigenen Kindes: „{Vorname} ist dein Kind. Einwilligungen, Notfallkarte und Vorschläge regelst du als Elternteil unter „Meine Kinder“.“ Dazu der Link „Zu Meine Kinder“.
  - Bereich im Leitungsraum: Überschrift „Meine Kinder“, leer: „Bei deinen Kindern ist gerade nichts zu erledigen.“ Link „Alle Infos zu deinen Kindern“.
  - Leitungsraum ohne Leitungsrolle, aber mit Eltern-Konto, zusätzlich zu „Kein Zugriff“: „Deine Kinder findest du weiter unter „Meine Kinder“.“ mit Link.
  - Kalender-Chip: „Meine Kinder“.

---

### Task 1: Logik, Anmeldung, Bereiche, Rahmen

**Files:**
- Create: `apps/web/src/lib/verwaltung/doppelrolle.ts`, `apps/web/src/lib/verwaltung/doppelrolle.spec.ts`
- Create: `apps/web/src/lib/demo/bereich.svelte.ts`, `apps/web/src/lib/demo/bereich.spec.ts`
- Create: `apps/web/src/routes/mehr/kinder/+layout.svelte`, `apps/web/src/routes/mehr/infos/+layout.svelte`, `apps/web/src/routes/mehr/pass/+layout.svelte`
- Modify:
  - `apps/web/src/lib/verwaltung/modell.ts`: `Konto.personId`
  - `apps/web/src/lib/demo/verwaltung.ts`: `k-familie-huber` mit `personId: 'p-katrin'`
  - `apps/web/src/lib/demo/gruppen.ts`: Ben, Notfallkontakt „Mama (Katrin)“ statt „Mama (Julia)“
  - `apps/web/src/lib/demo/zustand.svelte.ts`: `hauptrolle` im Startzustand, `vorschlagMachen`
  - `apps/web/src/lib/demo/sitzung.svelte.ts`: `uebernehmen`
  - `apps/web/src/lib/demo/familie.svelte.ts`: `kinderDesKontos`, `familie.kinder`
  - `apps/web/src/lib/navigation.ts`: `seitenNavigation`, `mehrNavigation` mit `mitFamilie`
  - `apps/web/src/lib/components/Seitenleiste.svelte`, `UntereNavigation.svelte`, `Angemeldet.svelte`, `RollenSchalter.svelte`
  - `apps/web/src/routes/mehr/+page.svelte`, `apps/web/src/routes/+page.svelte` (Begrüßung), `apps/web/src/routes/+layout.svelte`, `apps/web/src/routes/leitung/+layout.svelte`
- Test: die neuen Spec-Dateien, dazu `zustand.spec.ts` (Vorschlag), `navigation.spec.ts`, `sitzung.spec.ts`, `familie.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  // lib/verwaltung/modell.ts
  export type Konto = { id: string; name: string; art: KontoArt; /** Dasselbe Benutzerkonto wie diese Leitungsperson (GL zugleich Elternteil). */ personId?: string };

  // lib/verwaltung/doppelrolle.ts (rein, ohne Zustand)
  export type Bereich = 'leitung' | 'familie' | 'gemeinsam';
  /** Das Eltern-Konto, das zu dieser Leitungsperson gehört (nur `art === 'eltern'`). */
  export function elternKontoVon(personId: string, konten: readonly Konto[]): Konto | undefined;
  /** Ist das Kind ein Kind dieser Leitungsperson (über ihr Eltern-Konto)? */
  export function istKindVonPerson(kind: Kind, personId: string, konten: readonly Konto[]): boolean;
  /** Bereich einer Route (SvelteKit `page.route.id`, ohne Basis). null → 'gemeinsam'. */
  export function bereichVon(routeId: string | null): Bereich;
  /** Wirkende Rolle. `leitung` = die Person steht (noch) in demo.personen. */
  export function wirkendeRolle(hauptrolle: Rolle, bereich: Bereich, hat: { leitung: boolean; elternKonto: boolean }): Rolle;

  // lib/demo/bereich.svelte.ts
  /** Setzt `demo.rolle` (und bei Leitungskonten `demo.kontoId`) passend zum Bereich. Idempotent. */
  export function bereichBetreten(bereich: Bereich): void;
  /** Was das angemeldete Benutzerkonto hat, für Navigation und Rahmen (unabhängig vom Bereich). */
  export function kontoSicht(): { leitung: boolean; elternKonto: Konto | undefined };
  /** Rolle für Navigation, Begrüßung und Kontowechsel: 'leitung' nur mit Leitungsrolle, sonst Eltern bzw. Hauptrolle. */
  export function navRolle(): Rolle;

  // lib/demo/familie.svelte.ts
  /** Kinder des angemeldeten Benutzerkontos zum ANZEIGEN, unabhängig vom Bereich. Vergibt keine Rechte. */
  export function kinderDesKontos(): FamilienKind[];

  // lib/navigation.ts
  export function seitenNavigation(rolle: Rolle, mitFamilie?: boolean): { titel?: string; eintraege: NavEintrag[] }[];
  export function mehrNavigation(rolle: Rolle, mitFamilie?: boolean): NavEintrag[];
  ```

**Regeln im Detail:**
- `bereichVon`:
  - `'/mehr/kinder'`, `'/mehr/kinder/…'`, `'/mehr/infos'`, `'/mehr/pass'` → `'familie'`
  - `'/leitung'` und `'/leitung/…'` → `'leitung'`
  - alles andere (auch `null`, `/`, `/kalender`, `/einstellungen`) → `'gemeinsam'`
- `wirkendeRolle`:
  - `hauptrolle !== 'leitung'`: Im Bereich `'leitung'` gilt `'leitung'`. Das ist der bisherige Direktaufruf der Testversion, siehe `bereichBetreten`. Sonst gilt `hauptrolle`.
  - `hauptrolle === 'leitung'`, `leitung: true`: `'familie'` und `elternKonto` → `'eltern'`, sonst `'leitung'`.
  - `hauptrolle === 'leitung'`, `leitung: false` (Rolle genommen): Bereich `'leitung'` → `'leitung'`, damit das Layout „Kein Zugriff“ zeigt. Sonst `elternKonto` → `'eltern'`, sonst `'leitung'`.
- `bereichBetreten(b)`:
  - Ist `hauptrolle !== 'leitung'` und `b === 'leitung'`, ist das ein **Direktaufruf**. Dann `hauptrolle = 'leitung'` setzen, `demo.ichId` bleibt, wie es ist (Standard `p-katrin`).
  - Bei `hauptrolle === 'leitung'` immer `demo.kontoId = elternKontoVon(demo.ichId, demo.konten)?.id ?? null`. **Nie** ein vorhandenes `kontoId` weiterverwenden: Es steht nach dem Start auf `k-familie-berger`.
  - Danach `demo.rolle = wirkendeRolle(...)`. Nur schreiben, wenn sich etwas ändert.
- `uebernehmen` (Anmeldung, Kontowechsel, Wiederherstellen):
  - `demo.hauptrolle = konto.rolle`.
  - Bei Leitungsansichten `demo.kontoId = elternKontoVon(person, demo.konten)?.id ?? null`.
  - Dann `demo.rolle = wirkendeRolle(hauptrolle, 'gemeinsam', …)`.
  - Der Wechsel führt wie bisher zur Startseite des Kontos.
- `kinderDesKontos()`:
  - Bei `hauptrolle === 'leitung'` die Kinder mit `eltern.includes(elternKontoVon(ichId)?.id)`.
  - Sonst `eigeneKinder()`.
  - `familie.kinder` nutzt `kinderDesKontos()`, `familie.name` bleibt.
- `vorschlagMachen`: Zusätzlich `false` ohne Protokoll, wenn `demo.rolle === 'leitung'` und `istKindVonPerson(kind, demo.ichId, demo.konten)`.
- **Layouts:**
  - `routes/mehr/kinder|infos|pass/+layout.svelte`: oben im Script `bereichBetreten('familie')`, dann `{@render children()}`.
  - `routes/+layout.svelte`: `$effect.pre(() => { const b = bereichVon(page.route.id); untrack(() => bereichBetreten(b)); })`.
  - `routes/leitung/+layout.svelte`: `demo.rolle = 'leitung'` wird zu `bereichBetreten('leitung')`. Die Umleitung `$effect` prüft `demo.hauptrolle !== 'leitung'` statt der wirkenden Rolle. Bei „Kein Zugriff“ mit Eltern-Konto steht zusätzlich der Satz aus den Global Constraints.
- **Navigation:**
  - `Seitenleiste`: `seitenNavigation(navRolle(), mitFamilie)` mit `mitFamilie = navRolle() === 'leitung' && !!kontoSicht().elternKonto`. Die Gruppe „Familie“ kommt zwischen Hauptnavigation und Werkzeuge, wie bei Eltern.
  - „Mehr“: entsprechend.
  - `UntereNavigation`: `hauptNavigation(navRolle())`, bleibt bei genau 5 Punkten.
  - `Angemeldet`, `RollenSchalter`, Begrüßung und Seitenleisten-Marke: `ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)`.
- **Startdaten:**
  - `k-familie-huber` bekommt `personId: 'p-katrin'`.
  - Bens Notfallkontakt heißt „Mama (Katrin)“. Vorher per `grep` prüfen, ob ein Test „Julia“ erwartet.
- **Zurücksetzen:** `startzustand()` bekommt `hauptrolle: 'eltern' as Rolle`.

- [x] Step 1: `doppelrolle.ts` testgetrieben:
  - `elternKontoVon`: nur `art === 'eltern'`, unbekannte Person → `undefined`.
  - `istKindVonPerson`: Ben → true, Lena → false, Person ohne Konto → false.
  - `bereichVon`: alle Fälle oben, auch `/mehr` (gemeinsam) und `/mehr/kinder/[kind]`.
  - `wirkendeRolle`: die volle Tabelle.
- [x] Step 2: `bereich.svelte.ts` und `uebernehmen` mit Tests (`bereich.spec.ts`, `sitzung.spec.ts`):
  - Katrin anmelden → `hauptrolle 'leitung'`, `rolle 'leitung'`, `kontoId 'k-familie-huber'`.
  - `bereichBetreten('familie')` → `rolle 'eltern'`. Zurück mit `'gemeinsam'` → `'leitung'`.
  - Theresa (ohne Eltern-Konto) in `'familie'` → bleibt `'leitung'`, `kontoId null`.
  - Direktaufruf: Als Familie Berger angemeldet, dann `bereichBetreten('leitung')` → `hauptrolle 'leitung'`, `kontoId 'k-familie-huber'` (nicht Berger!). `kinderDesKontos()` enthält nur Ben.
  - Rolle genommen: Katrin aus `demo.personen` entfernen → `'gemeinsam'` ergibt `'eltern'`, `'leitung'` ergibt `'leitung'`. `navRolle()` ist `'eltern'`.
  - `demoZuruecksetzen` setzt `hauptrolle` auf `'eltern'`.
- [x] Step 3: `vorschlagMachen` am eigenen Kind (`zustand.spec.ts`):
  - Katrin, Leitungsbereich, Ben → `false`, ohne Änderung, ohne Protokoll (mit `stand()`-Vergleich).
  - Lena bleibt möglich.
  - Theresa (nicht Elternteil von Ben) → möglich.
- [x] Step 4: Protokoll trennt die Rolle (`bereich.spec.ts`):
  - Katrin im Familienbereich bestätigt einen Vorschlag an Ben (`vorschlagBestaetigen`). Vorher legt Theresa einen Vorschlag an. Der Eintrag hat `wer: 'k-familie-huber'`.
  - Katrin im Leitungsbereich vergibt Ben ein Abzeichen oder schreibt den Hinweis für die Leitung → `wer: 'p-katrin'`.
- [x] Step 5: Löschen reißt nichts mit:
  - `rolleNehmen('p-katrin')` als Theresa: `demo.konten` enthält `k-familie-huber` weiter mit `personId: 'p-katrin'`, Ben hat weiter `eltern: ['k-familie-huber']`.
  - `kindLoeschen` von Ben als Verwaltung: Katrin steht weiter in `demo.personen`, Stufe unverändert.
- [x] Step 6: `familie.svelte.ts`, Navigation, Rahmen-Komponenten, Layouts wie oben. Tests in `navigation.spec.ts` für `mitFamilie`: Familie-Gruppe am PC, Familien-Kacheln unter „Mehr“, untere Leiste weiter 5.
- [x] Step 7: `npm run check`, `npm run lint`, `npx vitest run --project server`, betroffene Client-Specs. **Commit** „GL zugleich Elternteil, Task 1: Logik, Bereiche, Rahmen“.

### Task 2: Gemeinsame Seiten, Stammblatt, Tests

**Files:**
- Modify:
  - `apps/web/src/routes/leitung/+page.svelte`: Bereich „Meine Kinder“
  - `apps/web/src/routes/kalender/+page.svelte`: Chip „Meine Kinder“
  - `apps/web/src/routes/aktionen/[id]/+page.svelte`: Anmelde-Knöpfe für eigene Kinder
  - `apps/web/src/routes/einstellungen/+page.svelte`: Familie-Karte über `familie`, nur prüfen
  - `apps/web/src/routes/leitung/gruppe/[kind]/+page.svelte`: Hinweis am eigenen Kind, kein `VorschlagMachen`
- Create: `apps/web/src/routes/doppelrolle.e2e.ts`, `apps/web/src/routes/leitung/doppelrolle.svelte.spec.ts`
- Test: betroffene bestehende E2E (`leitung.e2e.ts`, `rahmen.e2e.ts`, `startseite.e2e.ts`, `konten.e2e.ts`, `kalender`-Tests) einzeln laufen lassen.

**Interfaces:**
- Consumes: `kinderDesKontos()`, `kontoSicht()`, `istKindVonPerson()`, `kindAufgaben(kinder, true, stichtag)`, `infoAufgaben(...)`, `kinderFuer(termin, kinder)` aus Task 1 bzw. dem Bestand.

**Inhalt:**
- **Leitungsraum:** Ist `kontoSicht().elternKonto` gesetzt, steht unter „Bitte erledigen“ ein eigener Abschnitt:
  - Überschrift „Meine Kinder“ und eine eigene Zahl.
  - Aufgaben aus `kindAufgaben(vollKinderDesKontos, true, heute)` und `infoAufgaben(demo.infos, Gruppen der eigenen Kinder, demo.gelesen)`. Die Pfade führen in den Familienbereich (`/mehr/kinder/…`, `/mehr/infos`).
  - Leer: der Satz aus den Global Constraints.
  - Immer der Link „Alle Infos zu deinen Kindern“ → `/mehr/kinder`.
  - Volle Kind-Objekte: `demo.kinder` gefiltert nach `istKindVonPerson(k, demo.ichId, demo.konten)`.
- **Kalender:**
  - Bei `navRolle() === 'leitung'` mit Eltern-Konto bekommen die `FilterChips` „Termine von“ zusätzlich `{ id: 'meine', label: 'Meine Kinder' }` direkt nach „Alle“.
  - Gefiltert wird mit `kinderFuer(t, kinderDesKontos()).length > 0`.
- **Aktionen-Detail:** Bei Leitung mit `kinderDesKontos().length > 0` stehen unter dem Link zur Anmeldeliste die Anmelde-Knöpfe wie bei Eltern (Auswahl bei mehreren Kindern).
  - Die Knöpfe zeigen weiter nur den Hinweis „Noch nicht verfügbar“, es ändert sich kein Zustand.
  - Fürs Backend: Die Anmeldung läuft dann als Eltern-Konto. Das in den Plan-Abschluss bzw. die STAND-Notiz übernehmen.
- **Einstellungen:** Die Karte „Familie“ zeigt über `familie` jetzt Familie Huber mit Ben. Nichts wird gespeichert, also keine weitere Änderung.
- **Minis:** bleibt in der Leitungssicht. Ben ist kein Mini. „Bin da“ und „Tausch anfragen“ dürfen auf gemeinsamen Seiten **nicht** für eigene Kinder erscheinen, also prüfen, dass `meineMinis()` für die Leitung leer bleibt (`meineKinder()` unverändert).
- **Stammblatt im Leitungsraum:** `eigenesKind = istKindVonPerson(kind, demo.ichId, demo.konten)`.
  - Ist es wahr, gibt es kein `VorschlagMachen` (Erlaubnis und Allergie).
  - Oben steht eine `InfoBox` mit dem Text aus den Global Constraints und dem Link „Zu Meine Kinder“ (`resolve('/mehr/kinder/[kind]', { kind: kind.id })`).
  - Anwesenheit, Abzeichen und der Hinweis für die Leitung bleiben.

**Tests:**
- Client (`leitung/doppelrolle.svelte.spec.ts`, `demo` direkt setzbar):
  - Leitungsraum als Katrin zeigt „Meine Kinder“ mit eigener Zahl, als Theresa nicht.
  - Stammblatt Ben als Katrin: Hinweis sichtbar, kein „Vorschlag“-Knopf. Stammblatt Lena als Katrin: „Vorschlag“-Knopf vorhanden.
  - Seitenleiste als Katrin: Gruppe „Familie“ mit „Meine Kinder“.
- E2E `doppelrolle.e2e.ts`. Termine legt der Test selbst an oder nutzt nur Termine, die es für jeden Stichtag gibt (Füchse bis 18.12.). Ablauf:
  1. Als Katrin anmelden → Leitungsraum mit „Meine Kinder“ → „Alle Infos zu deinen Kindern“ → `/mehr/kinder` zeigt Ben (als Elternteil) → zurück zum Leitungsraum ohne Umleitung, Navigation unverändert.
  2. Gruppe → Ben → Hinweis „Ben ist dein Kind…“, kein Vorschlag-Knopf → Link „Zu Meine Kinder“ führt zu Bens Stammblatt im Familienbereich.
  3. Kalender: Chip „Meine Kinder“ zeigt nur Termine der Füchse und Aktionen mit Ben.
  4. Protokoll trennt die Rolle:
     - Katrin öffnet am PC Bens Stammblatt im Leitungsraum. Die Abholung ist am PC beim Laden protokolliert.
     - Danach im Familienbereich eine Eltern-Aktion an Ben, z. B. Gesundheits-Einwilligung erteilen oder „Daten noch aktuell? → Passt so“.
     - Kontowechsel zu Theresa → Verwaltung → Protokoll mit Kind-Filter Ben: ein Eintrag von „Katrin“ und einer von „Familie Huber“.
  5. Rolle nehmen:
     - Theresa nimmt Katrin die Rolle.
     - Kontowechsel zu Katrin: Die Seitenleiste hat die Familien-Navigation, `/leitung` zeigt „Kein Zugriff“ und den Satz mit Link zu „Meine Kinder“.
     - „Meine Kinder“ zeigt Ben.
  6. Kontowechsel auf einer Familienseite zu Theresa: kein Ben unter „Mehr“, keine Gruppe „Familie“.
  7. 390 px: Leitungsraum und Stammblatt Ben scrollen nicht seitwärts.

- [x] Step 1: Client-Tests schreiben (rot), dann Leitungsraum, Kalender, Aktionen, Stammblatt umsetzen (grün).
- [x] Step 2: E2E-Datei schreiben und einzeln laufen lassen (Handy und PC).
- [x] Step 3: Betroffene bestehende E2E-Dateien einzeln laufen lassen. Zähler bzw. Regexe anpassen und im Commit begründen.
- [x] Step 4: Sichtprüfung:
  - in Brave am PC (claude-in-chrome). Hängen Screenshots, weil das Fenster im Hintergrund ist, den Inhalt per `javascript_tool` prüfen.
  - mit Playwright bei 390 px.
  - Screenshots in den SDD-Ordner.
- [x] Step 5: check, lint, server, betroffene Client-Specs grün. **Commit** „GL zugleich Elternteil, Task 2: gemeinsame Seiten und Stammblatt“.

### Task 3: Doku (Controller)

- STAND §0: Punkt erledigt, nächster Schritt Design-Runde. Verlauf `docs/archiv/verlauf/gruppen-kinder-verwalten.md` ergänzen.
- Prüfliste:
  - **V20** wird „umgesetzt“, mit Beschreibung.
  - Neue offene Frage dazu: Eine **Verantwortliche oder ein Admin, die zugleich Elternteil sind**, könnten heute über den Löschantrag der eigenen Familie entscheiden oder das Kind-Protokoll fürs eigene Konto freigeben. Nicht gesperrt. Frage an den Referenten, ob das gesperrt werden soll.
- Fürs Backend #38 notieren: Anmeldung zu Aktionen auf gemeinsamen Seiten läuft als Eltern-Konto. Ein Benutzerkonto hat Rollen, die wirkende Rolle ergibt sich je Anfrage aus dem Bereich.

---

## Zustandsketten (für das gemeinsame Review)

| # | Kette | Erwartung |
|---|---|---|
| 1 | Katrin: Leitungsraum → Meine Kinder → Ben → zurück zum Leitungsraum | keine Umleitung nach `/`, Navigation durchgehend Leitung + Familie, Kopfzeile „Katrin“ |
| 2 | Katrin: Neuladen auf `/mehr/kinder/k-ben` | wirkende Rolle `eltern`, Kopfzeile weiter „Katrin“, Ben bearbeitbar wie für Eltern |
| 3 | Katrin auf einer Familienseite → Kontowechsel zu Theresa | Theresa sieht keine Kinder von Huber, keine Gruppe „Familie“, `kontoId null` |
| 4 | Vorschlag an Ben direkt über `vorschlagMachen` als Katrin (Leitungsbereich) | `false`, ohne Änderung und Protokoll, nicht nur ausgeblendet |
| 5 | Kalender „Meine Kinder“ als Katrin | nur Termine mit Ben (Füchse, Aktionen mit `fuer` Ben) |
| 6 | Als Familie Berger angemeldet, dann `/leitung/minis` direkt aufrufen | wird Katrin mit `kontoId k-familie-huber`, Lena und Jonas sind **nicht** „ihre“ Kinder |
| 7 | Katrin öffnet am PC Bens Stammblatt (Leitung), dann eine Eltern-Aktion an Ben (Familie) | Protokoll: Abholung `wer p-katrin`, Eltern-Aktion `wer k-familie-huber` |
| 8 | Theresa nimmt Katrin die Rolle → Katrin meldet sich an | Eltern-Navigation, Meine Kinder mit Ben geht, `/leitung` „Kein Zugriff“ mit Link, `k-familie-huber.personId` bleibt |
| 9 | Verwaltung löscht Ben | Katrin bleibt GL, Leitungsraum ohne Kinder-Aufgaben, Abschnitt „Meine Kinder“ leer |
| 10 | Katrin im Leitungsraum: Abzeichen an Ben, Anwesenheit Ben, Hinweis an Ben | erlaubt, protokolliert als `p-katrin` |
| 11 | Theresa (kein Elternteil) im Stammblatt Ben | Vorschlag-Knopf da, kein Hinweis „dein Kind“ |
| 12 | Minis-Seite als Katrin | Leitungssicht, keine „Bin da“-Knöpfe für Ben |
