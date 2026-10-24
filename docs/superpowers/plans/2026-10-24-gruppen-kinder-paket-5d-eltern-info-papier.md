# Gruppen und Kinder verwalten · Paket 5d: Eltern informiert halten, Papier für Erwachsene

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Task 1 (Logik) und Task 2 (Oberfläche) je ein Umsetzer, danach ein gemeinsames Review. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Umsetzung der Entscheidungen des Projektinitiators vom 24.10.2026.

**A) Eltern informiert halten:**
- Ein volljähriges Mitglied mit eigenem Konto kann seine Eltern **freiwillig** koppeln, mit eingeschränkter Sicht.
- Nur das Mitglied selbst erzeugt den Link, nie die GL oder die Verwaltung.
- Beim Erzeugen wählt es:
  - **Termine und Aktionen:** immer dabei
  - **Abenteuer-Pass:** ja oder nein
  - **Notfallkarte** (nur ansehen): ja oder nein
  - **Anmerkungen erlauben:** ja oder nein. Ein Feld „Anmerkung der Eltern“, höchstens 200 Zeichen, sichtbar für das Mitglied und die Leitung, gekennzeichnet als „von Familie …“. Das Mitglied kann sie löschen.
- Einstellungen sind jederzeit änderbar, die Kopplung ist jederzeit lösbar.
- Die Eltern ändern sonst nichts. Sie haben keine Rechte am Stammblatt, an den Einwilligungen, an Anmeldungen oder an Abmeldungen.

**B) Papier-Erklärungen für Erwachsene:**
- Papier-Erklärungen sind auch für volljährige Mitglieder mit eigenem Konto wieder erlaubt. Paket 5b hatte das vorsorglich gesperrt.
- Widerruft das Mitglied in der App, bleibt beim Dokument stehen: „Widerrufen am {Datum} (vom Mitglied selbst)“.
- **Schutzregel für alle:** Nach einem Widerruf zählt nur noch eine Erklärung, deren Unterschriftsdatum **nach** dem Widerruf liegt.

**Architecture:**
- **Kopplung getrennt von `kind.eltern`.** Die Kopplung ist **kein** Eintrag in `kind.eltern`, denn der gibt volle Eltern-Rechte. Sie steht in einem eigenen Feld `kind.infoEltern`.
  - Alle bestehenden Eltern-Wege (`meineKinder`, `istEigenesKind`, Anmeldungen zu Aktionen, Kalender-Kinderleiste) bleiben dadurch unverändert und gelten für gekoppelte Eltern nicht.
  - Die Sicht der gekoppelten Eltern ist eine eigene, nur lesende Ansicht.
- **Neue Module:**
  - Regeln in `lib/verwaltung/infoEltern.ts`
  - Aktionen in `lib/demo/infoElternAktionen.svelte.ts`
  - `zustand.svelte.ts` erweitert nur `codeEinloesen` um die neue Einladungsart. Er importiert dafür nur reine Regeln, keine `*Aktionen`-Module.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright.

## Global Constraints

- Es gelten alle Global Constraints aus `docs/superpowers/plans/2026-10-23-gruppen-kinder-paket-5b-verwaltung.md`. Im Repo lesen:
  - Importe
  - Protokoll vor dem Entfernen, nie Inhalt: kein Anmerkungstext, keine gewählten Sichtbereiche
  - jede Aktion prüft ihre Rolle selbst, mit einem Test für die falsche Rolle
  - Design-Regeln
  - E2E unabhängig vom echten Datum, Stichtage 13.10.–12.12.
  - nur explizite Pfade stagen, nicht pushen, kein Amend
  - Commit-Trailer mit `Claude-Session: https://claude.ai/code/session_011CkieMzZvhQsUkXPa5zmZx`
- Bestehende Sperren aus 5b bleiben unverändert:
  - Die GL und die Verwaltung erzeugen keine Eltern-Links für Volljährige mit eigenem Konto.
  - Beim Trennen verfallen offene Eltern-Links.
  - Ein Eltern-Code (`art: 'eltern'`) lässt sich für Volljährige mit eigenem Konto nicht einlösen.
- Eine Kopplung gibt **nie** Zugriff auf Einwilligungen, Erlaubnisse, Abholung, Stammdaten, Papier-Erklärungen oder Anmeldungen.
- Hinweis-Texte für die Oberfläche (verbindlich):
  - beim Erzeugen: „Deine Eltern sehen nur, was du hier auswählst. Du kannst das jederzeit ändern oder die Kopplung lösen.“
  - bei den Eltern: „{Vorname} hält euch freiwillig informiert. Ändern könnt ihr hier nichts.“

---

### Task 1: Logik (A und B)

**Files:**
- Modify: `src/lib/verwaltung/modell.ts`
- Create: `src/lib/verwaltung/infoEltern.ts` (+ spec)
- Create: `src/lib/demo/infoElternAktionen.svelte.ts` (+ spec)
- Modify: `src/lib/demo/zustand.svelte.ts` (`codeEinloesen`, `widerrufen`)
- Modify: `src/lib/verwaltung/papier.ts`, `src/lib/demo/papierAktionen.svelte.ts` (+ specs)
- Modify: `src/lib/demo/verwaltung.ts` (+ spec): Startdaten

**Modell:**

```ts
/** Was gekoppelte Eltern eines volljährigen Mitglieds sehen (Paket 5d). Termine/Aktionen immer. */
export type InfoSicht = { pass: boolean; notfallkarte: boolean };

/** Freiwillige Kopplung eines Eltern-Kontos an ein volljähriges Mitglied, ohne Eltern-Rechte. */
export type InfoKopplung = {
	kontoId: string;
	seit: string; // JJJJ-MM-TT
	sicht: InfoSicht;
	anmerkenErlaubt: boolean;
	/** Anmerkung der Eltern, höchstens 200 Zeichen. */
	anmerkung?: { text: string; am: string };
};
```

- `Kind.infoEltern?: InfoKopplung[]`
- `Einladung.art` bekommt zusätzlich `'info'`. `Einladung` bekommt `info?: { sicht: InfoSicht; anmerkenErlaubt: boolean }` (nur bei `art: 'info'`).
- `PapierNachweis` bekommt `widerrufen?: { am: string; vonSelbst: boolean }`.
- `ProtokollAktion` dazu: `'info-eingeladen' | 'info-gekoppelt' | 'info-geaendert' | 'info-geloest' | 'info-anmerkung' | 'info-anmerkung-geloescht'`. Dabei kommt `'info-gekoppelt'` in `HEIKLE_AKTIONEN`, denn es gibt Sicht auf Daten.

**Regeln (`infoEltern.ts`):**
- `ANMERKUNG_MAX = 200`
- `infoKopplungErlaubt(kind, stichtag)`: `mitgliedEntscheidetSelbst(kind, stichtag)`, also volljährig mit eigenem Konto.
- `anmerkungFehler(text)`: getrimmt leer → „Bitte schreib eine Anmerkung.“; über 200 Zeichen → „Höchstens 200 Zeichen.“
- `infoSichtFuer(kind, kontoId): InfoKopplung | undefined`

**Aktionen (`infoElternAktionen.svelte.ts`).** „Mitglied“ heißt: `demo.rolle` ist ein Konto mit `art: 'mitglied'`, `kind.selbst === demo.kontoId` und `infoKopplungErlaubt`.

| Funktion | Wer | Verhalten |
|---|---|---|
| `infoEinladen(kindId, sicht, anmerkenErlaubt, stichtag): string \| null` | Mitglied | Ersetzt eine offene `info`-Einladung desselben Kindes. Neue Einladung `art: 'info'` mit `info`, der Code aus `codeErzeugen('')`. Protokoll `'info-eingeladen'`. |
| `infoAendern(kindId, kontoId, sicht, anmerkenErlaubt): boolean` | Mitglied | Ändert eine bestehende Kopplung. Nimmt es `anmerkenErlaubt` weg, wird eine vorhandene Anmerkung entfernt (vorher protokollieren). Ändert sich nichts → `false` ohne Protokoll. Protokoll `'info-geaendert'`. |
| `infoLoesen(kindId, kontoId): boolean` | Mitglied | Zuerst protokollieren (`'info-geloest'`), dann die Kopplung samt Anmerkung entfernen. |
| `anmerkungSetzen(kindId, text, stichtag): boolean` | gekoppeltes Eltern-Konto (`demo.kontoId`) mit `anmerkenErlaubt` | `anmerkungFehler` muss leer sein. Ersetzt die eigene Anmerkung. Protokoll `'info-anmerkung'`. |
| `anmerkungLoeschen(kindId, kontoId): boolean` | das Mitglied, oder das gekoppelte Konto selbst für die eigene Anmerkung | Zuerst protokollieren, dann entfernen. |

- **Selektor `meineInfoKinder(): { kind: Kind; kopplung: InfoKopplung }[]`:**
  - für ein angemeldetes Eltern-Konto
  - nur aktive Kinder, für die `infoKopplungErlaubt` am Stichtag gilt; sonst liefert der Selektor das Kind nicht
- **`codeEinloesen`, Zweig `art: 'info'`:**
  - Nur ein Konto mit `art: 'eltern'` darf einlösen, das nicht schon in `kind.eltern` und nicht schon in `kind.infoEltern` steht.
  - Das Kind ist aktiv, und `infoKopplungErlaubt` gilt.
  - Es gelten dieselbe Gültigkeit (14 Tage, einmal einlösbar) und dieselbe Reihenfolge der Prüfungen wie bei den anderen Arten: zuerst die Kontoart, damit nichts verrät, ob ein Code einmal gültig war.
  - Ergebnis: eine neue `InfoKopplung` mit `seit = stichtag` und `sicht`/`anmerkenErlaubt` aus der Einladung. Die Einladung ist danach eingelöst. Protokoll `'info-gekoppelt'`.
  - `kind.eltern` bleibt unverändert.
- **Trennen:** Das Aufräumen offener Einladungen beim Trennen (5b) erfasst auch `info`-Einladungen. Das ist unkritisch, denn das Mitglied erzeugt nach dem Trennen neu.

**B) Papier:**
- **`papierErlaubt(kind, stichtag)`:** Die Sperre für Volljährige mit eigenem Konto entfällt. Es bleibt `kind.eltern.length === 0 && (kind.ohneElternKonto !== undefined || kind.selbst !== undefined)`.
- **Schutzregel in `papierHochladen` und `papierErsetzen`:** Hat `einwilligung[art]` ein `widerrufenAm` und ist `datum <= widerrufenAm`, gibt die Aktion `null` bzw. `false` zurück. Die Oberfläche zeigt dann: „Die Erklärung ist vom {datum}, der Widerruf vom {widerrufenAm}. Es zählt nur eine Erklärung, die nach dem Widerruf unterschrieben wurde.“ Die Prüfung gilt für alle, nicht nur für Erwachsene.
  - Eine reine Regel `papierVorWiderruf(kind, art, datum): string | undefined` liefert dafür das Widerrufsdatum. Sie steht in `papier.ts` und ist auch für die Oberfläche nutzbar.
  - `datenschutz` hat keinen Widerruf, die Regel greift dort nie.
- **`widerrufen`** (Mitglied oder Eltern widerrufen in der App): Kommt die Zustimmung aus Papier (`einwilligung.papier[art]`), markiert die Aktion den Nachweis mit `widerrufen = { am: stichtag, vonSelbst: <true, wenn das Konto das Kind selbst ist> }`, **bevor** sie `papier[art]` löst. Das Dokument bleibt in `kind.papier`.
- **`papierWiderrufen`** (Verwaltung trägt einen Papier-Widerruf ein) setzt ebenfalls `widerrufen = { am, vonSelbst: false }` am Nachweis.

**Startdaten:**
- Elias (19, eigenes Konto, Minis) bekommt eine Kopplung mit einem neuen Konto `{ id: 'k-familie-<Nachname von Elias>', name: 'Familie <Nachname>', art: 'eltern' }`.
  - `sicht: { pass: true, notfallkarte: false }`, `anmerkenErlaubt: true`, `seit: '2026-09-01'`
  - eine Anmerkung „Bitte bei Ausflügen an die Sonnencreme denken.“ vom `'2026-09-15'`
- Das neue Konto bekommt keinen Knopf in der Test-Anmeldung. Zähler mit `grep` prüfen und anpassen.

**Tests:**
- Jede Aktion: Erfolg und falsche Rolle. Falsche Rollen sind:
  - Eltern statt Mitglied
  - Jugendliche*r unter 18 mit eigenem Konto
  - die Leitung
  - ein fremdes Mitglied

  Jeweils keine Änderung und kein Protokoll.
- `codeEinloesen` mit `art: 'info'`:
  - Eltern-Konto: Kopplung angelegt, `kind.eltern` unverändert.
  - Mitglieds-Konto: `ungueltig`.
  - Konto schon in `kind.eltern`: `ungueltig`.
  - abgelaufener Code: `ungueltig` vor `abgelaufen`, wie bei den anderen Arten.
- Ein gekoppeltes Konto taucht **nicht** in `meineKinder()` auf. `istEigenesKind` ist für das gekoppelte Konto `false`. Eltern-Aktionen wie `kindBearbeiten`, `einwilligen` und `loeschungBeantragen` geben für das gekoppelte Konto den Fehlwert zurück.
- `infoAendern` mit `anmerkenErlaubt: false` entfernt die Anmerkung. Das Protokoll enthält keinen Text.
- Papier:
  - Hannah (Minis, 18) bekommt kein Papier, denn sie hat ein Eltern-Konto. Elias schon, falls `eltern` leer ist; sonst ein Testkind mit `selbst` und ohne `eltern` nehmen.
  - Schutzregel: Widerruf am 01.10., Erklärung vom 30.09. → abgelehnt; Erklärung vom 02.10. → angenommen.
  - Das Mitglied widerruft eine Papier-Zustimmung → Nachweis bleibt mit `widerrufen.vonSelbst === true`.

- [ ] Modell → Regeln (rot, grün) → Aktionen → `codeEinloesen` → Papier → Startdaten → check, lint, Vitest `server` und `client` → Commit

---

### Task 2: Oberfläche

**Files:**
- Modify: `src/routes/mehr/kinder/[kind]/+page.svelte` bzw. die Komponenten von „Meine Daten“ (`src/lib/components/meinkind/…`)
- Create: `src/lib/components/meinkind/ElternInformiert.svelte` (Mitglied), `src/lib/components/meinkind/InfoKind.svelte` (Eltern-Ansicht)
- Modify: `src/routes/mehr/kinder/+page.svelte` (Eltern: Abschnitt „Ihr werdet informiert“)
- Create: `src/routes/mehr/kinder/info/[kind]/+page.svelte` (+ `+page.ts` nach dem Muster von `[kind]`)
- Modify: `src/routes/leitung/gruppe/[kind]/+page.svelte` (Anmerkung der Eltern anzeigen)
- Modify: `src/lib/components/stammblatt/PapierNachweise.svelte` (Widerruf beim Dokument, Schutzregel-Meldung)
- Tests: Komponenten-Tests, dazu `src/routes/meinkind.e2e.ts`

**Mitglied („Meine Daten“, nur bei `infoKopplungErlaubt`):**
- Abschnitt „Eltern informiert halten“ mit ⓘ: „Deine Eltern können sehen, wann du bei Terminen und Aktionen dabei bist. Du entscheidest, was sie noch sehen.“
- Hauptaktion „Link für die Eltern erzeugen“ öffnet einen Dialog:
  - Text: „Deine Eltern sehen nur, was du hier auswählst. Du kannst das jederzeit ändern oder die Kopplung lösen.“
  - Auswahl:
    - „Termine und Aktionen“ ist immer an und nicht abwählbar, mit dem Zusatz „immer dabei“.
    - Schalter „Abenteuer-Pass“
    - Schalter „Notfallkarte (nur ansehen)“
    - Schalter „Anmerkungen erlauben“ mit dem Zusatz „Deine Eltern können eine kurze Notiz für dich und die Leitung hinterlassen.“
  - Danach steht der Link zum Kopieren da (`EinladungsLink`).
- Liste der Kopplungen, je Eintrag:
  - Familienname, „seit {Datum}“ und Marken für das, was sichtbar ist
  - die Anmerkung, falls vorhanden
  - `MehrMenue` mit:
    - „Ändern…“ (gleicher Dialog ohne Link)
    - „Anmerkung löschen…“ (Rückfrage)
    - „Kopplung lösen…“ (`gefahr`, Rückfrage „Familie {Name} sieht danach nichts mehr von dir.“)

**Eltern (gekoppeltes Konto):**
- In „Meine Kinder“ kommt unter den eigenen Kindern ein Abschnitt „Ihr werdet informiert“ mit einer Karte je gekoppeltem Mitglied. Die Karte führt zu `/mehr/kinder/info/[kind]`.
- Die Seite `/mehr/kinder/info/[kind]` zeigt nur lesend:
  - den Satz „{Vorname} hält euch freiwillig informiert. Ändern könnt ihr hier nichts.“
  - **Termine und Aktionen:** die kommenden Termine der Gruppen des Mitglieds und die Aktionen, für die es angemeldet ist (`fuer`)
  - **Abenteuer-Pass**, nur bei `sicht.pass`: die vorhandene `AusweisKarte` ohne Bearbeiten
  - **Notfallkarte**, nur bei `sicht.notfallkarte` und gültiger Gesundheits-Einwilligung: nur lesen
  - **Anmerkung**, nur bei `anmerkenErlaubt`: Feld mit Zähler (200), Speichern und Löschen der eigenen Anmerkung
- Ist die Kopplung weg oder die Seite fremd, kommt `Leer` mit „Diese Seite ist nicht (mehr) für euch freigegeben.“
- Auf Startseite und im Kalender der Eltern ändert sich **nichts**. Gekoppelte Mitglieder erscheinen dort nicht, damit keine Eltern-Aktionen (Anmeldungen) angeboten werden.

**Leitung (Stammblatt des Mitglieds):** Bei vorhandenen Anmerkungen ein Abschnitt „Anmerkung der Eltern“ mit „von Familie {Name}, {Datum}“ und dem Text, nur lesend. Er steht dort, wo die Leitung das Kind ohnehin sieht.

**Papier (`PapierNachweise`):**
- Bei einem Nachweis mit `widerrufen` steht „Widerrufen am {Datum} (vom Mitglied selbst)“ bzw. „(auf Papier)“ bei `vonSelbst: false`.
- Der Upload-Dialog zeigt die Meldung der Schutzregel am Datumsfeld, sobald `papierVorWiderruf` ein Datum liefert.

**Tests:**
- Komponenten-Tests:
  - Dialog des Mitglieds: Auswahl und Ergebnis
  - Liste mit Ändern und Lösen
  - Eltern-Seite mit und ohne Pass, Notfallkarte und Anmerkung
  - die fremde Seite zeigt `Leer`
  - die Anmerkung im Stammblatt der Leitung
  - Papier: Widerruf-Text und Schutzregel-Meldung
- **E2E (`meinkind.e2e.ts`):** Als „Mitglied ab 18“ (Elias) den Abschnitt öffnen, einen Link mit Pass erzeugen, ein Link ist da. Die bestehende Kopplung aus den Startdaten steht in der Liste, „Kopplung lösen…“ entfernt sie.

- [ ] Mitglied-Abschnitt → Eltern-Seite → Leitung-Anzeige → Papier-Anzeige → Tests → check, lint, Vitest, Playwright `meinkind.e2e.ts papier.e2e.ts verwaltung.e2e.ts` → Commit

---

### Task 3: Review, Doku, PR (Controller)
- [ ] Ein gemeinsames Review für Task 1 und 2 (mit Opus), eine Fix-Runde, bei wichtigen Befunden eine kurze Nachkontrolle.
- [ ] **Prüfliste:**
  - neuer Punkt V25 „Eltern informiert halten“
  - V9 und V23 anpassen: Papier wieder für Erwachsene, mit Schutzregel
- [ ] STAND §0: 5d erledigt, als Nächstes Paket 6.
- [ ] Gedächtnis aktualisieren.
- [ ] PR, CI, Squash-Merge.
