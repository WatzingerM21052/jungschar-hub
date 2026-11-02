# Design-Runde B2: Erklären. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. **Sparmodus:** Ein Umsetzer (Opus, Design- und Textarbeit) übernimmt Task 1 und Task 2 nacheinander und committet nach jedem Task. Danach folgt ein einziges Review (Opus), die Nachkontrolle macht Sonnet. Task 3 (Doku) übernimmt der Controller. Bei einem Sitzungslimit den Umsetzer per SendMessage fortsetzen; sein Stand liegt in den Commits bzw. im Report. Die Schritte haben Checkbox-Syntax (`- [ ]`).

**Goal:** Die Spezifikation `docs/superpowers/specs/2026-11-02-design-runde-b2-erklaeren-design.md` umsetzen. Sie ist verbindlich.

**Architecture:**
- **Wortschatz:** `lib/wortschatz.ts` ist die eine Quelle für feste Bezeichnungen und Erklärtexte. Navigation, Seitentitel, Knöpfe und alle ⓘ lesen daraus.
- **ⓘ:** `lib/components/Erklaerung.svelte` ist der einzige ⓘ-Baustein. Er nutzt ein natives `<dialog>` und sieht aus wie `Bestaetigung.svelte`.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, TypeScript, Vitest (`server`, `client`), Playwright.

## Global Constraints

- **Aus Paket 5b:** Die Global Constraints aus `docs/superpowers/plans/2026-10-23-gruppen-kinder-paket-5b-verwaltung.md` (Abschnitt „## Global Constraints“) gelten weiter:
  - Importe
  - Design-Regeln
  - E2E unabhängig vom echten Datum
  - nur explizite Pfade stagen, nicht pushen, kein Amend
  - wenig Arbeitsspeicher, also nur die betroffenen Playwright-Dateien laufen lassen
- **B1-Tokens:** Nur Tokens aus `apps/web/src/lib/design/tokens.css` verwenden, keine neuen Hexwerte und keine Radien außerhalb der Tokens.
- **Branch:** `feat/design-b2-erklaeren`. Der Controller hat ihn angelegt, die Spezifikation ist dort schon committet.
- **Commit-Trailer:**
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_014ESq56QmpCYbJeKz2awGX3
  ```
- **Gestaltung:**
  - Keine hüpfenden Knöpfe (kein `transform` bei Hover/Active).
  - Touch-Ziele mindestens 44 px.
  - Kompakt und bildhaft.
  - „wird protokolliert“ steht nirgends in der Oberfläche.
- **Keine Abläufe ändern.** Es ändern sich nur Bezeichnungen, Erklärungen und Infokästen (→ ⓘ). Einzige Ausnahmen: die Umleitung `/anmelden` → `/einloggen` und der wegfallende Reiter „Was ist was?“.
- **Playwright lokal:**
  - Port 4173 ist von einem fremden Prozess belegt und darf **nicht beendet** werden.
  - Eine eigene Config mit Port 4174 außerhalb des Repos anlegen (`webServer.command` `npm run build && npm run preview -- --host 127.0.0.1 --port 4174 --strictPort`, `cwd` `apps/web`, `testDir` `apps/web/src`, `baseURL` `http://127.0.0.1:4174`).
  - Eine eigene Vorschau startest du direkt mit `node ../../node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4175 --strictPort` und stoppst sie selbst wieder.
  - Nie zwei Vorschauen gleichzeitig laufen lassen.
- **Python unter Windows:** `newline='\n'` angeben. Heredocs mit Backticks quoten (`<<'EOF'`).
- **Ersetzungsskripte:** Nach jedem Skript mit `grep` nach kaputten Ersetzungen suchen. In B1 hatte ein Skript `2.5px` zu `2var (…)` gemacht.

---

### Task 1: Wortschatz

**Files (voraussichtlich):**
- Create: `apps/web/src/lib/wortschatz.ts`, `apps/web/src/lib/wortschatz.spec.ts`
- Modify:
  - `apps/web/src/lib/navigation.ts`
  - `routes/anmelden` → `routes/einloggen` (plus Umleitung)
  - `lib/demo/freieSeiten.ts`
  - `KopfleisteHandy.svelte`
  - `routes/hilfe/+page.svelte`
  - Minis-Seiten (Familie und Leitung), Start (`lib/aufgaben.ts`)
  - Leitungsraum-Karten, Seitentitel Aktionen der Leitung
  - Stammblatt-Sprungmarken
  - `mehr/kinder` (Kind hinzufügen)
  - Abholungs- und Jahrestexte (Anrede bzw. „neues Jahr“)
  - betroffene `*.e2e.ts` und `*.spec.ts`

**Interfaces (Produces, Task 2 baut darauf auf):**

```ts
// apps/web/src/lib/wortschatz.ts
export type Begriff = {
	/** Die eine Bezeichnung, die überall gilt. */
	name: string;
	/** 1–3 Sätze Alltagssprache für das ⓘ. */
	erklaerung?: string;
	/** Entwurf, von der Jungschar fachlich zu prüfen. */
	pruefen?: boolean;
};

export const wortschatz = {
	einloggen: { name: 'Einloggen' },
	ausloggen: { name: 'Ausloggen' },
	kindHinzufuegen: { name: 'Kind hinzufügen', erklaerung: '…' },
	start: { name: 'Start' },
	aktionen: { name: 'Aktionen' },
	hilfe: { name: 'Hilfe & Schutz' },
	zusagen: { name: 'Zusagen' },
	minisDienstplan: { name: 'Minis-Dienstplan' },
	erlaubnisse: { name: 'Erlaubnisse', erklaerung: '…', pruefen: true },
	einwilligungen: { name: 'Einwilligungen', erklaerung: '…' },
	notfallkarte: { name: 'Notfallkarte' },
	hinweisLeitung: { name: 'Hinweis für die Leitung', erklaerung: '…', pruefen: true },
	abenteuerPass: { name: 'Abenteuer-Pass' }
	// … Task 2 ergänzt die ⓘ-Einträge
} satisfies Record<string, Begriff>;

export type BegriffSchluessel = keyof typeof wortschatz;

/** Alle Einträge mit pruefen: true, als Prüfliste für die Jungschar. */
export function zuPruefen(): { schluessel: BegriffSchluessel; begriff: Begriff }[];
```

Die `…` sind keine Platzhalter im Plan: Die Texte schreibt der Umsetzer nach Spezifikation §2.4.

- [ ] **Step 1: Test zuerst** (`wortschatz.spec.ts`, Projekt `server`). Er prüft:
  - Jeder Eintrag hat einen nicht leeren `name`.
  - Jede `erklaerung` hat höchstens drei Sätze. Zählen über `/[.!?](\s|$)/g`, Abkürzungen wie „z. B.“ dabei berücksichtigen.
  - `zuPruefen()` liefert genau die Einträge mit `pruefen: true`.
  - Die Handy- und die PC-Navigation haben für `start` und `aktionen` dasselbe Label.

  Der Test muss zuerst rot laufen.
- [ ] **Step 2:** `wortschatz.ts` anlegen und die Navigation daraus speisen. Danach muss der Test grün sein.
- [ ] **Step 3: Login umbenennen.**
  - Die Route `/einloggen` übernimmt die Seite.
  - `/anmelden` leitet um: `+page.ts` mit `redirect(307, …)` oder, falls `adapter-static`/Prerender das nicht kann, eine Seite mit `goto(…, { replaceState: true })` im `onMount`. Gewählten Weg im Report begründen.
  - `freieSeiten` bzw. der Login-Schutz kennen beide Pfade.
  - Alle Texte „Anmelden/Abmelden“, die den Login meinen, werden zu „Einloggen/Ausloggen“.
- [ ] **Step 4:** Alle übrigen Zeilen der Wortliste (Spezifikation §1.2) umsetzen.
  - Nach jedem Begriff im Repo greppen (z. B. `Übersicht`, `Aktionen & Anmeldungen`, `Kinderschutz`, `Bin da`, `bestätigen`, `Kind anmelden`, `Dienstplan`, `Jungscharjahr`, `Einwilligungen`, wo Erlaubnisse gemeint sind) und jede Fundstelle im Report listen.
  - Nur Begriffe aus der Tabelle umbenennen.
- [ ] **Step 5: Tests anpassen.**
  - In bestehenden Tests nur die Texte ändern, jede Änderung im Report begründen.
  - Neuer E2E-Test: `/anmelden` leitet auf `/einloggen` um, Einloggen als Elternteil klappt.
  - Betroffene E2E-Dateien einzeln über die 4174-Config laufen lassen. Mindestens: `anmeldung`, `bereiche`, `rahmen`, `startseite`, `leitung`, `konten` und `doppelrolle`, außerdem jede Datei, die per `grep` einen der alten Begriffe enthält.
- [ ] **Step 6:**
  - `npm run check`, `npm run lint`, `npx vitest run --project server` und `--project client` müssen grün sein.
  - Commit: „Design-Runde B2, Task 1: Wortschatz“.

### Task 2: ⓘ-Erklärung

**Files (voraussichtlich):**
- Create: `apps/web/src/lib/components/Erklaerung.svelte`, `apps/web/src/lib/components/erklaerung.svelte.spec.ts`
- Modify: alle Stellen aus Spezifikation §2.2 und §2.3:
  - `LeitungVerwalten`, `ElternInformiert`, Stammblatt
  - Erlaubnis-Kacheln (`stammblatt/…`, `ErlaubnisRaster`)
  - Minis-Seite (Reiter „Was ist was?“ entfällt)
  - Kalender
  - Kind hinzufügen
  - Einloggen (Passkey)
  - Hinweis für die Leitung
  - Hilfe (147)
  - Leitung: Vorschlag machen, Küche/Allergen-Codes, Verwaltung (Rollen, Anfragen, Papierkorb), Protokoll („Heikel“)
  - Fundbüro, Galerie, Leitungsraum (Infokästen)
  - `TestdatenHinweis`, `KopfleisteHandy`, `Seitenleiste` (Badge „Testdaten ⓘ“)
  - `lib/wortschatz.ts` (neue Einträge)

**Interfaces:**
- Consumes: `wortschatz`, `BegriffSchluessel` aus Task 1.
- Produces:

```ts
// Props von Erklaerung.svelte
type Props = {
	/** Eintrag aus dem Wortschatz: Titel = name, Text = erklaerung. */
	begriff?: BegriffSchluessel;
	/** Alternativ freier Titel und Text (z. B. Erlaubnis-Satz mit Kindnamen). */
	titel?: string;
	text?: string;
	/** Reicherer Inhalt unter dem Text (z. B. Farblegende). */
	children?: Snippet;
	/** Eigener Auslöser statt ⓘ (Chip, Kachel). Bekommt die öffnende Funktion. */
	ausloeser?: Snippet<[() => void]>;
	/** Dialog von außen steuern. */
	offen?: boolean; // $bindable
};
```

- [ ] **Step 1: Komponententest zuerst** (`erklaerung.svelte.spec.ts`, Projekt `client`). Er prüft:
  - Das ⓘ hat die `aria-label` „Was heißt ‚Erlaubnisse‘?“.
  - Die Trefferfläche ist mindestens 44 × 44 px (`getBoundingClientRect`).
  - Ein Klick öffnet den Dialog (`dialog[open]`), Titel und Text kommen aus dem Wortschatz.
  - „Verstanden“ und Esc schließen ihn, danach liegt der Fokus wieder auf dem ⓘ.
  - `titel`/`text` funktionieren, ein `ausloeser`-Snippet öffnet den Dialog ohne ⓘ.

  Der Test muss zuerst rot laufen.
- [ ] **Step 2:** `Erklaerung.svelte` umsetzen (Spezifikation §2.1).
  - Optik wie `Bestaetigung.svelte`.
  - Ein gemeinsamer Dialog-Rahmen ist erlaubt. Wenn du ihn herauslöst, `bestaetigung`-Tests mitlaufen lassen.
  - Danach muss der Test grün sein.
- [ ] **Step 3:** Die drei bestehenden ⓘ umstellen (§2.2). Ihre Texte wandern unverändert in den Wortschatz.
- [ ] **Step 4:** Die Stellen 1–14 aus §2.3 umsetzen.
  - Texte nach §2.4 schreiben: Alltagssprache, höchstens drei Sätze.
  - Fachliches mit `pruefen: true` markieren.
  - Die Erlaubnis-Sätze nennen den Vornamen des Kindes.
- [ ] **Step 5:** Infokästen und Testhinweise umsetzen (§2.3, Stellen 15–18).
  - Badge „Testdaten ⓘ“ in `KopfleisteHandy` und `Seitenleiste`.
  - Im Report eine Tabelle mit jedem Testsatz: entfernt oder behalten, mit Grund.
- [ ] **Step 6: Tests.**
  - Bestehende Tests anpassen, wenn ein Infokasten oder der Reiter „Was ist was?“ wegfällt, jeweils mit Begründung.
  - Neue E2E-Tests in einer Datei `erklaeren.e2e.ts` für Erlaubnis-Kachel, Minis-Chip, Kalender „Farben ⓘ“ und Testdaten-Badge: jeweils öffnen, Text sichtbar, schließen.
  - Betroffene E2E-Dateien einzeln über die 4174-Config laufen lassen.
- [ ] **Step 7: Sichtprüfung.**
  - Vorher-Screenshots macht der Umsetzer **vor Task 1**, auf dem Stand von `33b8736` (bzw. dem Startcommit des Branches).
  - Nachher-Screenshots danach, jeweils Handy 390 px und PC 1280 px per Node-Playwright.
  - Seiten: Start, Kalender, Minis, Stammblatt (Familie und Leitung), Einloggen, Leitungsraum, Verwaltung, Galerie, ein offener ⓘ-Dialog.
  - Ablage unter `.superpowers/sdd/2026-11-02-design-b2-erklaeren/vorher|nachher/`.
- [ ] **Step 8:**
  - `npm run check`, `npm run lint`, `npx vitest run --project server` und `--project client` müssen grün sein.
  - Commit: „Design-Runde B2, Task 2: ⓘ-Erklärung“.

### Task 3: Doku (Controller)

- `docs/verlauf/design-runde.md`: B2-Abschnitt plus Abschnitt „Texte fachlich prüfen“, erzeugt aus `zuPruefen()` bzw. dem Report.
- `docs/STAND.md` §0: B2 erledigt. Neue Einstiegsseite `/einloggen`. In §3 `lib/wortschatz.ts` und `Erklaerung.svelte` nennen.

## Zustandsketten (Review)

| # | Prüfung | Erwartung |
|---|---|---|
| 1 | Navigation Handy und PC | „Start“, „Aktionen“ auf beiden; „Hilfe & Schutz“ in Kopf, Navigation, Seitentitel |
| 2 | `/anmelden` aufrufen | landet auf `/einloggen`, Einloggen klappt, Ausloggen heißt „Ausloggen“ |
| 3 | Meine Kinder | „Kind hinzufügen“ mit Code-ⓘ, nirgends mehr „Kind anmelden“ |
| 4 | Aktion-Detail | weiterhin „anmelden/abmelden“ |
| 5 | Mini-Dienst auf Start und Minis | „Zusagen“ → „✓ Zugesagt · Rückgängig“, kein „Bin da“ |
| 6 | Erlaubnis-Kachel „Kleingruppe“ antippen | Dialog mit ganzem Satz und Vornamen, schließt mit Esc, Fokus zurück |
| 7 | Minis-Chip „Leuchter“ | Dialog mit Erklärung; kein Reiter „Was ist was?“ mehr, ⓘ am Titel |
| 8 | Galerie, Fundbüro, Leitungsraum | kein langer Infokasten oben, ⓘ am Titel mit demselben Inhalt |
| 9 | Testhinweise | ein Badge „Testdaten ⓘ“, verstreute Testsätze weg (Ausnahmen begründet) |
| 10 | `grep` nach „protokolliert“ in `src/**/*.svelte` | keine Fundstelle in der Oberfläche |
| 11 | jedes ⓘ | 44 px Trefferfläche, `aria-label`, gleiche Dialog-Optik |
