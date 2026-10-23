# Gruppen und Kinder verwalten · Paket 5b: Papier-Einwilligung, Rechte, Einteilung, Hinweise

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Paket 5b schließt die Verwaltung ab (Spez. §1, §2.2, §4.3, §4.4):
- **Ohne Konto der Erziehungsberechtigten:** Der Admin schaltet es beim Kind ein. Dann pflegen die GL der Gruppe das Stammblatt, und Zustimmungen werden per **Papier-Erklärung** erfüllt.
- **Rechte einschränken:** Der Admin nimmt einer GL einzelne GL-Aktionen weg. Ansehen bleibt erlaubt.
- **Einteilung auf Zeit aus einer Aktion:** Eine GL sieht die angemeldeten Kinder einer Aktion während deren Dauer.
- **Hinweise:** „seit 3 Monaten ohne Gruppe“ und „volljährig ohne eigenes Konto“ (mit „Trennen“), dazu der Hinweis an die Eltern bei Volljährigkeit.

**Architecture:**
- **Reine Regeln** in neuen Dateien: `lib/verwaltung/papier.ts` (Papier-Nachweise, Korrekturfrist, Dateiprüfung), `lib/verwaltung/hinweise.ts` (3 Monate ohne Gruppe, volljährig ohne Konto). Die Monatsrechnung kommt aus `loeschen.ts` (`loeschFrist` wird zu einer allgemeinen `monatePlus`).
- **Rechte** als geschlossene Liste `GlRecht` in `lib/verwaltung/modell.ts`, Prüfung `hatGlRecht(person, recht)` in `lib/verwaltung/rechte.ts`.
- **Aktionen in neuen Modulen**, `verwaltungAktionen.svelte.ts` (über 650 Zeilen) wächst nicht weiter:
  - `lib/demo/papierAktionen.svelte.ts`: ohne Eltern-Konto, Papier-Nachweise
  - `lib/demo/rechteAktionen.svelte.ts`: Rechte einschränken
  - `lib/demo/einteilungAktionen.svelte.ts`: Einteilung aus einer Aktion
  - `lib/demo/hinweisAktionen.svelte.ts`: Trennen, Selektoren der Hinweise
- **Wächter für eingeschränkte GL** sitzen in `zustand.svelte.ts` selbst (`glRechtFehlt(recht)`), denn dort liegen die GL-Aktionen. Sie lesen `demo.personen`/`demo.ichId` direkt und importieren nie `auswahl.svelte.ts`. Verwaltung (Verantwortliche, Admin) wird **nie** blockiert, auch nicht, wenn die Auflösung als Admin `ausGruppeNehmen`/`nichtMehrDabei` aufruft.
- **Papier-Einwilligung in den bestehenden Feldern:** Eine Papier-Erklärung setzt `kind.einwilligung.datenschutz` / `.gesundheit` / `.fotos` wie eine Einwilligung der Eltern und merkt sich die Quelle in `kind.einwilligung.papier[art] = nachweisId`. So funktionieren `gesundheitGueltig`, `fotosErlaubt`, Küche und Gruppenlisten unverändert. Die Nachweise hängen am `Kind` (`kind.papier`), damit Löschen, Papierkorb und Wiederherstellen sie automatisch mitnehmen.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright (`handy`, `pc`).

## Global Constraints

- Spezifikation: `docs/superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md` §1 (Rollen, Rechte wegnehmen), §2.2, §4.3, §4.4, §4.5, §5.
- **Entscheidungen des Projektinitiators vom 23.10.2026** (verbindlich):
  - **Papier-Erklärung hochladen:** die GL der Gruppe **und** die Verwaltung (Verantwortliche, Admin). Die Zustimmung gilt sofort („✓ Papier, {Datum}“).
  - **Fehler korrigieren:** Wer hochgeladen hat, darf die **eigene** Datei **7 Tage** lang ansehen, ersetzen oder löschen. Die Verwaltung darf das immer. Andere GL sehen nur das ✓, nie die Datei. Löschen nimmt auch die Zustimmung weg.
  - **Rechte einschränken:** **alle** GL-Aktionen einzeln (Liste `GlRecht` unten). Ansehen bleibt immer erlaubt. Nur der Admin.
  - **Trennen:** ein Einladungs-Link für ein eigenes Konto. Die Eltern-Konten werden erst beim **Einlösen** abgekoppelt, nicht beim Erzeugen.
- „Ohne Konto der Erziehungsberechtigten“ einschalten oder ausschalten: **nur der Admin** (Spez. §1).
- **Nichts wird automatisch gelöscht.** Die Hinweise sind nur Fragen. Löschen geht weiter über die bestehenden Wege (`kindLoeschen`, Rückfrage, Papierkorb).
- **Testversion: Es wird keine Datei gespeichert.** Beim Hochladen wird nur gemerkt, wie die Datei heißt, welchen Typ sie hat und wie groß sie ist. In der Oberfläche steht: „Testversion: Die Datei selbst wird nicht gespeichert.“ Im Backend liegt die Datei später verschlüsselt und wird mit dem Kind gelöscht (Prüfliste V9).
- **Protokoll:**
  - Alles wird protokolliert, nie der Inhalt (kein Dateiname, keine Begründung).
  - Protokolliert wird **vor** dem Entfernen.
  - `demo.protokoll` wird nie verändert.
  - „wird protokolliert“ steht nirgends in der Oberfläche.
- Nur Fantasiedaten. Oberflächentexte auf Deutsch, echte Umlaute, Gendern mit `*`. Es werden keine Mails verschickt.
- **Navigation schlank:** kein neuer Menüpunkt und kein fünfter Reiter in der Verwaltung. Hinweise kommen in den Teil „Anfragen“ und in „Bitte erledigen“.
- **Design:**
  - Tokens verwenden, keine `transform`-Hover-Effekte.
  - Touch-Ziele mindestens 44 px, bei 390 px kein seitliches Scrollen.
  - Dialoge über `Bestaetigung.svelte` mit `pruefen`.
  - Höchstens eine Hauptaktion pro Teil. Seltenes kommt ins `MehrMenue`. Gefährliches über `Knopf` mit Art `gefahr` und mit Rückfrage.
  - Jede Bezeichnung ohne Vorwissen verständlich. Wo nötig steht ein Satz Erklärung dabei.
- **Zeitregeln** sind rein und bekommen den `stichtag` als Parameter. In Seiten kommt der Stichtag aus `demoStichtag(tagSchluessel(new Date()))`.
- **Startdaten** müssen für jeden Stichtag vom 13.10. bis 12.12. stimmen. Bestehende Zähler in Tests vorher mit `grep` prüfen, angepasste Zähler im Commit begründen.
- **Importe:** In Komponenten `#lib/...` mit Endung, innerhalb von `src/lib` relativ ohne Endung. `zustand.svelte.ts` importiert nie `auswahl.svelte.ts` oder eines der `*Aktionen.svelte.ts`-Module.
- **Jede neue Aktion** prüft die Rolle selbst (`demo.rolle === 'leitung'` plus Stufe bzw. GL der Gruppe) und gibt bei falscher Rolle `false`/`null` zurück, ohne Änderung und ohne Protokoll. **Je Aktion ein Test dafür.** Die Oberfläche blendet Knöpfe nur zusätzlich aus.
- **E2E:**
  - `test`/`expect` aus `../lib/e2e-hilfen`.
  - Rollen über `alsAnsicht(page, /Verantwortliche/)` bzw. `/Admin/`, Wechsel ohne Neuladen über `kontoWechseln`. `page.goto` setzt den Zustand zurück.
  - `exact: true`, wo Namen überlappen können.
- **RAM ist knapp:** lokal nur die betroffenen Playwright-Dateien laufen lassen, den vollen Lauf macht CI. Vorschau-Server danach beenden (Windows: `Get-CimInstance Win32_Process` + `Stop-Process`).
- **Git:**
  - Branch `feat/verwaltung-5b` (schon angelegt). Nur explizite Pfade stagen, danach `git show --stat HEAD`. Nicht pushen (macht der Controller).
  - Commit-Nachrichten enden mit:
    ```
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_011CkieMzZvhQsUkXPa5zmZx
    ```
- **Review:** Jede Task bekommt ihr eigenes Review, am Ende kommt ein getrenntes Gesamt-Review, das ausdrücklich den Abschnitt „Zustandsketten“ prüft.

Alle Befehle laufen in `apps/web`:
- `npm run check`
- `npm run lint`
- `npx vitest run --project server`
- `npx vitest run --project client`
- `npx playwright test <dateien>`

## Zustandsketten (Querschnitt, jede mit eigenem Test)

Diese Abfolgen gehen über mehrere Tasks. Die angegebene Task schreibt den Test, das Gesamt-Review prüft alle.

| # | Abfolge | Erwartung | Test in |
|---|---|---|---|
| Z1 | Papier-Einwilligung Gesundheit → Elternteil löst Einladung ein | Zustimmung bleibt gültig, die Eltern sehen „✓ Papier, {Datum}“ und können widerrufen. Die GL darf das Stammblatt nicht mehr bearbeiten (Eltern übernehmen). | Task 1 |
| Z2 | Papier-Nachweis löschen nach Eltern-Einwilligung zum selben Punkt | Die Einwilligung der Eltern bleibt, denn `papier[art]` wurde bei ihrer Einwilligung entfernt. | Task 1 |
| Z3 | Kind mit Papier-Nachweisen löschen → wiederherstellen | Nachweise und `einwilligung.papier` sind wieder da. | Task 1 |
| Z4 | GL eingeschränkt → Admin macht sie zur Verantwortlichen → wieder zur GL | Nach dem Wechsel zur Verantwortlichen ist `eingeschraenkt` leer, die Einschränkung lebt nicht still wieder auf. | Task 2 |
| Z5 | Eingeschränkte GL löst über die Auflösung (als Admin) `ausGruppeNehmen` aus | Kein Block: Der Admin handelt, nicht die GL. | Task 2 |
| Z6 | Einteilung → `rolleNehmen` der Person | Die Einteilung ist weg (gibt es schon seit 5a), Test zur Absicherung. | Task 3 |
| Z7 | Einteilung → Kind wird gelöscht → wiederhergestellt | Das Kind steht wieder in der Einteilung (gibt es seit 5a über den Schnappschuss), Test zur Absicherung. | Task 3 |
| Z8 | Kind verliert letzte Gruppe → bekommt wieder eine → verliert sie wieder | `ohneGruppeSeit` wird gesetzt, gelöscht und mit dem neuen Datum wieder gesetzt. | Task 4 |
| Z9 | Trennen-Link erzeugt → Kind gelöscht → wiederhergestellt | Die Einladung kommt nach der Regel von 5a zurück (nur mit Gruppe). Die Eltern-Konten bleiben verbunden, solange nicht eingelöst wurde. | Task 4 |
| Z10 | Trennen-Link eingelöst | `kind.selbst` ist gesetzt, `kind.eltern` ist leer, `ohneElternKonto` ist weg, Protokoll `'konto-getrennt'`. | Task 4 |

---

### Task 1: Ohne Eltern-Konto und Papier-Einwilligung (Logik)

**Files:**
- Modify: `src/lib/verwaltung/modell.ts`
- Create: `src/lib/verwaltung/papier.ts`, `src/lib/verwaltung/papier.spec.ts`
- Create: `src/lib/demo/papierAktionen.svelte.ts`, `src/lib/demo/papierAktionen.spec.ts` (Projekt `server`, Aufbau wie `verwaltungAktionen.spec.ts`)
- Modify: `src/lib/demo/zustand.svelte.ts` (`kindBearbeiten` für die Leitung, `einwilligen`/`widerrufen` entfernen `papier[art]`)
- Modify: `src/lib/demo/verwaltung.ts` (+ spec): Startdaten Noah

**Interfaces:**
- Consumes: `istVerwaltung`, `istAdmin`, `eigeneGruppenIds` (rechte.ts), `protokollieren`, `neueId` (zustand), `tagPlus` (leitung.ts), `gesundheitGueltig`, `widerrufWirksamAb` (einwilligung.ts)
- Produces:
  - Typen `PapierArt`, `PapierNachweis`, Felder `Kind.ohneElternKonto`, `Kind.papier`, `Einwilligung.papier`
  - Reine Regeln `papierDarfVerwalten`, `papierDateiFehler`, `stammblattDurchLeitung`, `papierZustimmung`, Konstanten `PAPIER_KORREKTUR_TAGE`, `PAPIER_MAX_BYTES`, `PAPIER_TYPEN`
  - Aktionen `ohneElternKontoSetzen`, `papierHochladen`, `papierErsetzen`, `papierLoeschen`, `papierWiderrufen`
  - `kindBearbeiten` funktioniert auch für die Leitung bei `stammblattDurchLeitung(kind)`

**Modell (`modell.ts`):**

```ts
/** Welche Zustimmung eine Papier-Erklärung erfüllt (Spez. §4.4). */
export type PapierArt = 'datenschutz' | 'gesundheit' | 'fotos';

/**
 * Unterschriebene Erklärung (PDF oder Foto, Spez. §4.4). Testversion: Nur
 * Name, Typ und Größe der Datei werden gemerkt, nie der Inhalt.
 */
export type PapierNachweis = {
	id: string;
	art: PapierArt;
	/** Datum auf der Erklärung (Unterschrift), JJJJ-MM-TT. */
	datum: string;
	hochgeladenAm: string;
	vonId: string;
	vonName: string;
	dateiName: string;
	dateiTyp: string;
	groesse: number;
};
```

- `Kind` bekommt:
  - `ohneElternKonto?: { am: string; vonName: string }` (der Admin hat „Ohne Konto der Erziehungsberechtigten“ eingeschaltet)
  - `papier?: PapierNachweis[]`
- `Einwilligung` bekommt `papier?: Partial<Record<PapierArt, string>>`: Welche Zustimmung gerade aus welchem Nachweis kommt (`nachweisId`).
- `ProtokollAktion` dazu: `'ohne-elternkonto-gesetzt' | 'ohne-elternkonto-entfernt' | 'papier-hochgeladen' | 'papier-ersetzt' | 'papier-geloescht' | 'papier-widerrufen'`. Davon kommen `'ohne-elternkonto-gesetzt'`, `'ohne-elternkonto-entfernt'` und `'papier-geloescht'` in `HEIKLE_AKTIONEN`.

**Reine Regeln (`papier.ts`):**
- `PAPIER_KORREKTUR_TAGE = 7`, `PAPIER_MAX_BYTES = 10 * 1024 * 1024`, `PAPIER_TYPEN = ['application/pdf', 'image/jpeg', 'image/png', 'image/heic']`
- `stammblattDurchLeitung(kind: Kind): boolean`: `kind.ohneElternKonto !== undefined && kind.eltern.length === 0 && kind.selbst === undefined`. Nur dann pflegt die Leitung das Stammblatt (Spez. §4.4, „sobald ein Elternteil dazukommt …, übernehmen diese“).
- `papierErlaubt(kind: Kind): boolean`: `kind.eltern.length === 0 && (kind.ohneElternKonto !== undefined || kind.selbst !== undefined)`. Papier ersetzt die Zustimmung der Eltern, also nur ohne Eltern-Konto. Das deckt auch Jugendliche mit eigenem Konto ohne Eltern-Konto ab (Spez. §4.3).
- `papierDarfVerwalten(n: PapierNachweis, person: Person, stichtag: string): boolean` (ansehen, ersetzen, löschen): `istVerwaltung(person) || (n.vonId === person.id && stichtag < tagPlus(n.hochgeladenAm, PAPIER_KORREKTUR_TAGE))`. Am Tag 6 nach dem Hochladen ja, am Tag 7 nein.
- `papierDateiFehler(datei: { name: string; typ: string; groesse: number }): string | undefined`:
  - leerer Name → „Bitte eine Datei wählen.“
  - Typ nicht in `PAPIER_TYPEN` → „Bitte ein PDF oder Foto (JPG, PNG, HEIC) wählen.“
  - `groesse > PAPIER_MAX_BYTES` → „Die Datei ist größer als 10 MB.“
  - `groesse === 0` → „Die Datei ist leer.“
- `papierZustimmung(kind: Kind, art: PapierArt): PapierNachweis | undefined`: der Nachweis, aus dem die Zustimmung `art` gerade kommt (`kind.papier` per `kind.einwilligung.papier?.[art]`). Die Oberfläche zeigt damit „✓ Papier, {datum}“.

**Aktionen (`papierAktionen.svelte.ts`):**

| Funktion | Wer | Verhalten |
|---|---|---|
| `ohneElternKontoSetzen(kindId, an: boolean, stichtag): boolean` | nur Admin | `an`: nur wenn `kind.eltern.length === 0`, setzt `{ am: stichtag, vonName }`. Protokoll `'ohne-elternkonto-gesetzt'`. `!an`: entfernt das Feld, Protokoll `'ohne-elternkonto-entfernt'`. Ändert sich nichts → `false` ohne Protokoll. Papier-Nachweise bleiben in beiden Fällen. |
| `papierHochladen(kindId, art, datum, datei: { name; typ; groesse }, stichtag): string \| null` | GL einer Gruppe des Kindes (mit Recht `'stammblatt'`, siehe Task 2) oder Verwaltung | Voraussetzungen: `papierErlaubt(kind)`, `papierDateiFehler(datei)` leer, `datum` hat die Form JJJJ-MM-TT und liegt nicht nach `stichtag`. Neuer Nachweis in `kind.papier`. Setzt die Zustimmung: `datenschutz = datum` bzw. `gesundheit = { am: datum }` bzw. `fotos = { am: datum }`. Ein früherer Widerruf zu derselben Art wird damit überschrieben (neue Erklärung). `einwilligung.papier[art] = id`. Gibt es schon einen Nachweis zur selben Art, bleibt er als Beleg in `kind.papier`, die Zustimmung zeigt auf den neuen. Protokoll `'papier-hochgeladen'`. Rückgabe: die neue ID. |
| `papierErsetzen(kindId, nachweisId, datum, datei, stichtag): boolean` | `papierDarfVerwalten` | Gleiche Prüfungen wie beim Hochladen. Ersetzt Datum und Datei-Angaben im selben Nachweis, `hochgeladenAm` bleibt (die Frist läuft nicht neu). Zeigt die Zustimmung auf diesen Nachweis, wird ihr Datum mitgeändert. Protokoll `'papier-ersetzt'`. |
| `papierLoeschen(kindId, nachweisId, stichtag): boolean` | `papierDarfVerwalten` | Zuerst protokollieren (`'papier-geloescht'`), dann entfernen. Zeigt `einwilligung.papier[art]` auf diesen Nachweis, wird die Zustimmung entfernt (`datenschutz`/`gesundheit`/`fotos` gelöscht) und `papier[art]` ebenso. Gibt es einen älteren Nachweis derselben Art, kommt die Zustimmung **nicht** automatisch von dort zurück: Der Fehler soll sichtbar sein, ein neuer Upload ist ein Klick. |
| `papierWiderrufen(kindId, art: 'gesundheit' \| 'fotos', stichtag): boolean` | nur Verwaltung | Ein Widerruf auf Papier (Brief der Erziehungsberechtigten). Nur wenn `einwilligung.papier[art]` gesetzt ist. Gesundheit: `widerrufenAm = stichtag`, `wirksamAb` aus `widerrufWirksamAb(kindId, demo.termine, stichtag).datum`, wie bei `widerrufen`. Fotos: `widerrufenAm = stichtag`, sofort. Protokoll `'papier-widerrufen'`. |

- „GL einer Gruppe des Kindes“: `kind.gruppen.some((g) => eigeneGruppenIds(ich(), demo.gruppen).includes(g))`. `ich()` kommt aus `auswahl.svelte.ts`.
- **`zustand.svelte.ts`, `kindBearbeiten`:** Außer dem bisherigen Weg (eigenes Kind) gilt ein zweiter. `demo.rolle === 'leitung'`, `stammblattDurchLeitung(kind)`, die Person ist Verwaltung oder GL einer Gruppe des Kindes, und sie hat das Recht `'stammblatt'` (Task 2 ergänzt die Prüfung, hier vorerst ohne). Dann gelten die Rechte `{ daten: true, erlaubnisse: true, einwilligungen: false }`.
  - Die Person dafür direkt über `demo.personen.find((p) => p.id === demo.ichId)` holen, nicht über `auswahl`.
  - Die Notfallkarte braucht weiter die gültige Gesundheits-Einwilligung, die über Papier kommt.
- **`einwilligen`** (Eltern bzw. Mitglied willigen selbst ein): entfernt `einwilligung.papier[art]` für die betroffene Art. Die Zustimmung kommt jetzt vom Konto. **`widerrufen`** ebenso.

**Startdaten (`verwaltung.ts`):**
- Noah Steiner, Wichtel, Geburtsdatum `'2019-05-04'`, `eltern: []`, `ohneElternKonto: { am: '2026-09-15', vonName: 'Johanna' }`, `einwilligung: {}`, ohne Erlaubnisse, ohne Abholung.
- Vorher mit `grep` prüfen, welche Tests Wichtel-Kinder oder alle Kinder zählen (z. B. „5 Kinder“, `kinderDerGruppe('wichtel').length`). Zähler anpassen und im Commit begründen.

**Tests (`papier.spec.ts`, `papierAktionen.spec.ts`):**
- Korrekturfrist an der Grenze: Tag 6 ja, Tag 7 nein. Verwaltung immer.
- `papierDateiFehler`: jeder Fehlerfall, PDF mit 10 MB ok, 10 MB + 1 Byte nicht.
- Hochladen setzt `gesundheit`, danach `gesundheitGueltig` true, und `fotosErlaubt` bei `fotos` plus `erlaubnisse.fotos === true`.
- Hochladen bei einem Kind mit Eltern-Konto ergibt `null`.
- Sarah (GL Wichtel) darf bei Noah hochladen, Katrin (Füchse) nicht.
- Katrin löscht einen eigenen Upload in der Frist, ein fremder ergibt `false`. Nach Ablauf darf sie nicht mehr, Theresa schon.
- Löschen entfernt die Zustimmung, und das Protokoll nennt keinen Dateinamen.
- Falsche Rolle je Aktion: keine Änderung, kein Protokoll.
- `kindBearbeiten` als Sarah bei Noah: Abholung ja, Einwilligung nein. Als Sarah bei Lena (Eltern-Konto): `false`.
- Zustandsketten **Z1, Z2, Z3** (siehe oben). Für Z3 `kindLoeschen` und `wiederherstellen` aus `verwaltungAktionen` nutzen.

- [ ] Regeln (rot, grün) → Modell → Aktionen je mit Tests → `kindBearbeiten`/`einwilligen`/`widerrufen` → Startdaten → check, lint, Vitest `server` und `client` → Commit

---

### Task 2: Rechte einschränken (Logik)

**Files:**
- Modify: `src/lib/verwaltung/modell.ts`, `src/lib/verwaltung/rechte.ts` (+ `rechte.spec.ts`)
- Create: `src/lib/demo/rechteAktionen.svelte.ts`, `src/lib/demo/rechteAktionen.spec.ts`
- Modify: `src/lib/demo/zustand.svelte.ts` (Wächter), `src/lib/demo/verwaltungAktionen.svelte.ts` (nur `stufeSetzen` und `aufloesungBeantragen`)
- Modify: `src/lib/demo/papierAktionen.svelte.ts` (Recht `'stammblatt'`)

**Interfaces:**
- Produces:
  - `GlRecht`, `GL_RECHTE` (Reihenfolge und Beschriftung für die Oberfläche)
  - `Person.eingeschraenkt?: GlRecht[]`
  - `hatGlRecht(person: Person, recht: GlRecht): boolean`
  - `glRechtFehlt(recht: GlRecht): boolean` (exportiert aus `zustand.svelte.ts`, für Wächter und Oberfläche)
  - `rechteSetzen(personId: string, entzogen: GlRecht[]): boolean`

**Modell:**

```ts
/** GL-Aktionen, die der Admin einzeln wegnehmen kann (Spez. §1, Entscheidung 23.10.: alle). */
export type GlRecht =
	| 'aufnehmen'
	| 'stammblatt'
	| 'abzeichen'
	| 'anwesenheit'
	| 'wechsel'
	| 'herausnehmen'
	| 'gruppe-bearbeiten'
	| 'planen';

export const GL_RECHTE: readonly { recht: GlRecht; titel: string; text: string }[] = [
	{ recht: 'aufnehmen', titel: 'Kinder aufnehmen', text: 'Kind anlegen, Einladungs-Link und Gruppen-Code, Anmeldungen bestätigen' },
	{ recht: 'stammblatt', titel: 'Stammblatt', text: 'Vorschläge, Hinweis für die Leitung, Papier-Erklärungen' },
	{ recht: 'abzeichen', titel: 'Abzeichen', text: 'Abzeichen vergeben und entfernen' },
	{ recht: 'anwesenheit', titel: 'Anwesenheit', text: 'Anwesenheit eintragen' },
	{ recht: 'wechsel', titel: 'Gruppenwechsel', text: 'Wechsel vorschlagen, annehmen und ablehnen' },
	{ recht: 'herausnehmen', titel: 'Herausnehmen', text: 'Aus der Gruppe nehmen, „nicht mehr dabei“ melden, Auflösung beantragen' },
	{ recht: 'gruppe-bearbeiten', titel: 'Gruppe bearbeiten', text: 'Name, Symbol und Alter der Gruppe ändern' },
	{ recht: 'planen', titel: 'Termine und Infos', text: 'Termine anlegen und absagen, Infos an die Gruppe schicken' }
];
```

- `Person` bekommt `eingeschraenkt?: GlRecht[]` (entzogene Rechte; fehlt oder leer = alle Rechte).
- `ProtokollAktion` dazu: `'rechte-geaendert'` (heikel, in `HEIKLE_AKTIONEN`).

**Regel (`rechte.ts`):** `hatGlRecht(person, recht)`: `istVerwaltung(person) || !(person.eingeschraenkt ?? []).includes(recht)`.

**Wächter (`zustand.svelte.ts`):**
- `export function glRechtFehlt(recht: GlRecht): boolean`: Gibt `true` zurück, wenn `demo.rolle === 'leitung'` gilt, die Person zu `demo.ichId` existiert und `!hatGlRecht(person, recht)` ist. Sonst `false`: außerhalb der Leitung greifen die Wächter nicht, Eltern-Aktionen haben eigene Prüfungen.
- Jede Funktion der Tabelle beginnt mit `if (glRechtFehlt('<recht>')) return <Fehlwert>;`. Der Fehlwert ist der bestehende Fehl-Rückgabewert der Funktion (`false`, `null`, `0`, oder bei `void` ein frühes `return`).

| Recht | Funktionen |
|---|---|
| `aufnehmen` | `kindAnlegen`, `einladungErneuern`, `gruppenCodeErzeugen`, `anmeldungBestaetigen`, `anmeldungAblehnen` |
| `stammblatt` | `vorschlagMachen`, `hinweisSetzen`, `kindBearbeiten` (nur auf dem Leitungs-Weg aus Task 1), `papierHochladen`/`papierErsetzen`/`papierLoeschen` (in `papierAktionen`) |
| `abzeichen` | `abzeichenVergeben`, `abzeichenEntfernen` |
| `anwesenheit` | `anwesenheitSpeichern`, `anwesenheitUmschalten`, `alleAnwesend` |
| `wechsel` | `wechselVorschlagen`, `wechselAnnehmen`, `wechselAblehnen`, `wechselZurueckziehen` |
| `herausnehmen` | `ausGruppeNehmen`, `nichtMehrDabei`, `aufloesungBeantragen` (in `verwaltungAktionen`) |
| `gruppe-bearbeiten` | `gruppeBearbeiten` |
| `planen` | `terminAnlegen`, `terminAbsagen`, `terminLoeschen`, `absageZuruecknehmen`, `infoSenden`, `infoZurueckziehen` |

- Vorher die genauen Signaturen nachsehen. Hat eine Funktion keinen Fehlwert, bekommt `void` ein `return;` und der Rückgabetyp bleibt.
- Rufen andere Aktionen diese Funktionen auf (z. B. `gruppeAufloesen` ruft `ausGruppeNehmen` als Admin), blockiert der Wächter nicht, weil `hatGlRecht` für die Verwaltung immer `true` ergibt (Zustandskette Z5).

**Aktion (`rechteAktionen.svelte.ts`):**

| Funktion | Wer | Verhalten |
|---|---|---|
| `rechteSetzen(personId, entzogen: GlRecht[]): boolean` | nur Admin | Ziel ist eine Person mit `stufe === 'gl'`, nicht man selbst. Unbekannte Werte in `entzogen` ergeben `false`. Doppelte werden zusammengefasst, sortiert wie `GL_RECHTE`. Leere Liste: `eingeschraenkt` wird entfernt. Ändert sich nichts: `false` ohne Protokoll. Protokoll `'rechte-geaendert'` mit `zielPersonId`. |

- **`stufeSetzen`** (verwaltungAktionen): Beim Wechsel zu `'verantwortlich'` wird `eingeschraenkt` entfernt (Zustandskette Z4). Beim Wechsel zurück zur GL hat die Person dann alle Rechte.
- `rolleNehmen` entfernt die Person ohnehin ganz.
- Selektor `istEingeschraenkt(person: Person): boolean` (in `rechte.ts`): `person.stufe === 'gl' && (person.eingeschraenkt?.length ?? 0) > 0`. Die Oberfläche zeigt damit „GL (eingeschränkt)“.

**Tests:**
- `hatGlRecht`: Verwaltung immer, GL ohne Einschränkung alles, GL mit `['abzeichen']` kein Abzeichen, aber Anwesenheit.
- Je Zeile der Wächter-Tabelle **mindestens eine Funktion** als eingeschränkte Katrin (Fehlwert, keine Änderung, kein Protokoll) und dieselbe als Katrin ohne Einschränkung (klappt). Für `herausnehmen` zusätzlich `aufloesungBeantragen`.
- Die Wächter blockieren nicht außerhalb der Leitung (`demo.rolle = 'eltern'`, `kindBearbeiten` auf dem Eltern-Weg klappt).
- `rechteSetzen`: Admin ja; Theresa (Verantwortliche) `false`; Ziel Verantwortliche `false`; sich selbst `false`; unbekanntes Recht `false`; keine Änderung `false` ohne Protokoll.
- Zustandsketten **Z4, Z5**.

- [ ] Modell und Regel (rot, grün) → `glRechtFehlt` und Wächter Zeile für Zeile mit Tests → `rechteSetzen` → `stufeSetzen` → check, lint, Vitest `server` und `client` → Commit

---

### Task 3: Einteilung auf Zeit aus einer Aktion (Logik)

**Files:**
- Create: `src/lib/demo/einteilungAktionen.svelte.ts`, `src/lib/demo/einteilungAktionen.spec.ts`
- Modify: `src/lib/verwaltung/modell.ts` (Protokoll-Aktionen)

**Hintergrund:**
- Eine „Aktion“ ist hier ein Termin in `demo.termine` mit `gruppe === 'aktion'` und nicht leerem `fuer` (angemeldete Kinder, IDs aus `demo.kinder`). Beispiele: `a-1107` (Herbstausflug, Lena) und `a-1212` (Sternsinger-Probe, Lena und Jonas).
- Die Seite „Anmeldungen“ (`routes/leitung/aktionen`) nutzt eigene Testdaten (`anmeldungen.ts`) mit erfundenen Kindern. Die Einteilung richtet sich bewusst nach `fuer`, denn nur das sind echte Kinder mit Stammblatt.
- `darfKindSehen` (rechte.ts) wertet Einteilungen schon aus: eingeteilt, und der Stichtag liegt zwischen `von` und `bis`. Das bleibt so.

**Interfaces:**
- Produces:
  - `einteilbareAktionen(stichtag): KalenderTermin[]`: Aktionen mit `fuer`, deren letzter Tag (`(ende ?? start).slice(0, 10)`) am oder nach dem Stichtag liegt, nach Beginn sortiert
  - `einteilungAnlegen(personId: string, terminId: string): string | null`
  - `einteilungEntfernen(einteilungId: string): boolean`
  - `einteilungenVon(personId: string): Einteilung[]`
  - `meineAktivenEinteilungen(stichtag): { einteilung: Einteilung; termin: KalenderTermin | undefined }[]`: die eigenen Einteilungen von `ich()`, die am Stichtag gelten
- `ProtokollAktion` dazu: `'einteilung-angelegt' | 'einteilung-entfernt'`, beide heikel (sie geben Sicht auf Kinder), in `HEIKLE_AKTIONEN`.

| Funktion | Wer | Verhalten |
|---|---|---|
| `einteilungAnlegen(personId, terminId)` | Verwaltung | Die Person existiert und hat `stufe === 'gl'` (Verwaltung sieht ohnehin alles). Der Termin ist eine Aktion mit `fuer`. Es gibt noch keine Einteilung mit derselben `personId` und `aktionId === terminId`. Neue `Einteilung`: `id` per `neueId('e')`, `kinder` = Kopie von `fuer` (nur IDs, die es in `demo.kinder` gibt), `von` = `start.slice(0, 10)`, `bis` = `(ende ?? start).slice(0, 10)`, `aktionId = terminId`. Protokoll `'einteilung-angelegt'` mit `zielPersonId`. |
| `einteilungEntfernen(id)` | Verwaltung | Zuerst protokollieren (`'einteilung-entfernt'`, `zielPersonId`), dann entfernen. |

- Die Kinder werden beim Anlegen kopiert. Spätere Anmeldungen zur Aktion kommen nicht automatisch dazu. Das steht als Kommentar dabei, die Oberfläche bietet dafür „Neu einteilen“ (entfernen und neu anlegen) im Menü.
- Gesperrte Kinder sieht eine GL weiterhin nicht (`darfKindSehen`).

**Tests:**
- Anlegen für Katrin zu `a-1212`: `kinder` = Lena und Jonas, `von`/`bis` = 2026-12-12.
- `darfKindSehen` für Katrin bei einem Kind, das nur über die Einteilung kommt: Dafür im Test ein Kind aus einer anderen Gruppe in `fuer` eines Testtermins setzen. Vor `von` nein, an `von` und `bis` ja, danach nein.
- Doppelt anlegen `false`. Termin ohne `fuer` `null`. Verantwortliche als Ziel `null`.
- Falsche Rolle (Katrin als GL legt an) `null`, keine Änderung, kein Protokoll. Entfernen als GL `false`.
- `einteilbareAktionen` am 13.12. ohne `a-1212`, am 12.12. mit.
- Zustandsketten **Z6, Z7**.

- [ ] Aktionen und Selektoren je mit Test (rot, grün) → check, lint, Vitest `server` → Commit

---

### Task 4: Hinweise und Trennen (Logik)

**Files:**
- Modify: `src/lib/verwaltung/loeschen.ts` (+ spec): `monatePlus`
- Create: `src/lib/verwaltung/hinweise.ts`, `src/lib/verwaltung/hinweise.spec.ts`
- Modify: `src/lib/verwaltung/modell.ts`
- Modify: `src/lib/demo/zustand.svelte.ts` (`ohneGruppeSeit` pflegen, `codeEinloesen` für Trennen)
- Modify: `src/lib/demo/verwaltungAktionen.svelte.ts` (nur dort, wo Kinder ihre letzte Gruppe verlieren oder zurückbekommen)
- Create: `src/lib/demo/hinweisAktionen.svelte.ts`, `src/lib/demo/hinweisAktionen.spec.ts`
- Modify: `src/lib/demo/verwaltung.ts` (+ spec): Startdaten Paul und Hannah

**Interfaces:**
- Produces:
  - `monatePlus(datum: string, n: number): string`: gleicher Tag n Monate später, sonst der letzte Tag des Monats (`loeschFrist(a)` = `monatePlus(a.datum, 1)`, Verhalten unverändert)
  - `Kind.ohneGruppeSeit?: string`
  - `Einladung.art?: 'eltern' | 'selbst'` (fehlt = `'eltern'`)
  - Regeln `seitDreiMonatenOhneGruppe(kind, stichtag)`, `volljaehrigOhneKonto(kind, stichtag)`, `volljaehrigFuerEltern(kind, stichtag)`
  - Aktion `trennenEinladen(kindId, stichtag): string | null`
  - Selektoren `kinderLangeOhneGruppe(stichtag)`, `volljaehrigeOhneKonto(stichtag)` (nur für Verwaltung, sonst `[]`)
- `ProtokollAktion` dazu: `'trennen-eingeladen' | 'konto-getrennt'` (`'konto-getrennt'` heikel).

**`ohneGruppeSeit` pflegen:** Gesetzt wird es immer dann, wenn ein **aktives** Kind seine letzte Gruppe verliert (`= stichtag`). Gelöscht wird es, sobald das Kind wieder eine Gruppe hat. Die Stellen:

| Stelle | Änderung |
|---|---|
| `ausGruppeNehmen(kindId, gruppeId)` | Bekommt einen dritten Parameter `stichtag: string`. Alle Aufrufer anpassen (Oberfläche und `verwaltungAktionen`). Leer danach → setzen. |
| `nichtMehrDabei` | Das Kind wird gesperrt, wenn keine Gruppe übrig ist. Gesperrt heißt nicht „ohne Gruppe“ im Sinn des Hinweises, also nicht setzen. Bleibt eine Gruppe übrig, ändert sich nichts. |
| `loeschanfrageAblehnen` (beide Zweige, die entsperren) | Das Kind wird aktiv und hat keine Gruppe → setzen. |
| `kindZuordnen`, `wechselAnnehmen`, `anmeldungBestaetigen`, `kindAnlegen` | Das Kind hat danach eine Gruppe → löschen. |
| `wiederherstellen` (Kind ohne bestehende Gruppe) | Setzen auf den Tag des Wiederherstellens. |
| Auflösung mit `herausnehmen` | Geht über `ausGruppeNehmen`, also mit Stichtag. |

- Der Stichtag kommt bei den Aktionen von 5a schon als Parameter mit. Wo eine Funktion keinen hat, wird er ergänzt.

**Regeln (`hinweise.ts`):**
- `seitDreiMonatenOhneGruppe(kind, stichtag)`: `kind.status === 'aktiv' && kind.gruppen.length === 0 && kind.ohneGruppeSeit !== undefined && stichtag >= monatePlus(kind.ohneGruppeSeit, 3)`
- `volljaehrigOhneKonto(kind, stichtag)`: Kind aktiv, ohne `selbst`, mit `geburtsdatum`, und `stichtag >= monatePlus(achtzehnterGeburtstag, 3)`. `achtzehnterGeburtstag` = Geburtsdatum mit Jahr + 18; der 29.02. gilt dabei als 28.02.
- `volljaehrigFuerEltern(kind, stichtag)`: Kind aktiv, ohne `selbst`, mit `geburtsdatum`, `stichtag >= achtzehnterGeburtstag`. Gilt sofort ab dem 18. Geburtstag, für den Hinweis an die Eltern.

**Trennen:**

| Funktion | Wer | Verhalten |
|---|---|---|
| `trennenEinladen(kindId, stichtag)` (hinweisAktionen) | Verwaltung | Nur bei `volljaehrigFuerEltern(kind, stichtag)`. Ersetzt eine offene Trennen-Einladung desselben Kindes. Neue `Einladung` mit `art: 'selbst'` und Code aus `codeErzeugen`. Die Eltern bleiben verbunden. Protokoll `'trennen-eingeladen'`. Rückgabe: Code. |
| `codeEinloesen` (zustand), Einladung mit `art: 'selbst'` | Konto `art === 'mitglied'`, das bei keinem anderen Kind `selbst` ist | Gleiche Gültigkeit wie bisher (14 Tage, einmal, aktives Kind). Zuerst protokollieren (`'konto-getrennt'`), dann `kind.selbst = kontoId`, `kind.eltern = []`, `ohneElternKonto` entfernen. Rückgabe `{ art: 'einladung', kindId }`. Ein Eltern-Konto, das einen `selbst`-Code einlöst, bekommt `{ fehler: 'ungueltig' }`, ebenso ein Mitglieds-Konto, das einen Eltern-Code einlöst. |

- In der Testversion kann man kein neues Konto anlegen. Das Einlösen eines Trennen-Codes ist deshalb **nur per Unit-Test** geprüft (ein Test-Konto `art: 'mitglied'` in `demo.konten` anlegen). Das steht als Kommentar dabei.

**Startdaten (`verwaltung.ts`):**
- Paul Wagner: aktiv, `gruppen: []`, `ohneGruppeSeit: '2026-06-15'` (≤ 13.07., damit der Hinweis für jeden Stichtag gilt), Geburtsdatum `'2016-02-11'`, `eltern: ['k-familie-wagner']`, mit Konto `{ id: 'k-familie-wagner', name: 'Familie Wagner', art: 'eltern' }`.
- Hannah Leitner: aktiv, `gruppen: ['minis']`, Geburtsdatum `'2008-03-10'` (18 am 10.03.2026, 3 Monate später am 10.06., ≤ 13.07.), ohne `selbst`, `eltern: ['k-familie-leitner']`, mit Konto `{ id: 'k-familie-leitner', name: 'Familie Leitner', art: 'eltern' }`.
- Vorher mit `grep` prüfen, welche Tests „Nicht zugeordnet ({n})“, Minis-Kinder, Konten oder Kinder insgesamt zählen. Zähler anpassen und im Commit begründen. Die Hinweise zählen **nicht** in „Anfragen ({n})“ (siehe Task 7). Die Zähler „Anfragen (1)“ und „(0)“ aus `verwaltung.e2e.ts` bleiben.

**Tests:**
- `monatePlus`: 31.01. + 1 → 28.02. (2026), 29.02.2028 + 12 → 28.02.2029, 15.06. + 3 → 15.09.; `loeschFrist`-Tests bleiben grün.
- `seitDreiMonatenOhneGruppe`: am Tag davor nein, am Tag ja; gesperrt nein; ohne `ohneGruppeSeit` nein.
- `volljaehrigOhneKonto` und `volljaehrigFuerEltern` an den Grenzen, Geburtstag am 29.02.
- Jede Stelle der Tabelle `ohneGruppeSeit` mit eigenem Test.
- Trennen: nur Verwaltung, nur volljährig; der Code eines Eltern-Kontos ist ungültig; ein Mitglied, das schon `selbst` ist, ist ungültig; ein neues Mitglied klappt.
- Zustandsketten **Z8, Z9, Z10**.

- [ ] `monatePlus` (rot, grün) → Regeln → `ohneGruppeSeit` Stelle für Stelle → Trennen → Selektoren → Startdaten → check, lint, Vitest `server` und `client` → Commit

---

### Task 5: Stammblatt: ohne Eltern-Konto und Papier-Erklärungen (Oberfläche)

**Files:**
- Create: `src/lib/components/stammblatt/PapierNachweise.svelte`, `src/lib/components/stammblatt/PapierHochladen.svelte` (Dialog)
- Modify: `src/routes/leitung/gruppe/[kind]/+page.svelte`, `src/lib/components/gruppe/KindVerwalten.svelte`
- Modify: `src/lib/components/meinkind/EinwilligungenRechte.svelte` (bzw. `EinwilligungKarte.svelte`): „✓ Papier, {Datum}“ für Eltern
- Modify/Create: Komponenten-Tests (`client`) und `src/routes/verwaltung.e2e.ts` oder neue `src/routes/papier.e2e.ts`

**Interfaces:**
- Consumes: Task 1 komplett, `glRechtFehlt` (Task 2), `istVerwaltung`/`istAdmin`, `ich()`, die Bearbeiten-Komponenten aus `lib/components/meinkind/` (`StammdatenBearbeiten`, `ErlaubnisseBearbeiten`, `AbholungBearbeiten`, `NotfallkarteBearbeiten`). Wiederverwenden, nicht kopieren.

**Stammblatt der Leitung (`/leitung/gruppe/[kind]`):**
- **Marke im Kopf:** Bei `kind.ohneElternKonto` steht die Marke „Ohne Eltern-Konto“. Ein „ⓘ“ erklärt: „Die Erziehungsberechtigten haben kein Konto. Die Gruppenleitung pflegt das Stammblatt, Zustimmungen kommen als unterschriebene Erklärung.“
- **Admin, ⋯-Menü:**
  - „Ohne Eltern-Konto einschalten…“ nur bei `kind.eltern.length === 0`, mit Rückfrage „Die Gruppenleitung pflegt dann das Stammblatt von {Vorname}, Zustimmungen kommen als unterschriebene Erklärung.“
  - Ist es an: „Ohne Eltern-Konto ausschalten…“ mit Rückfrage „Die Gruppenleitung kann das Stammblatt dann nicht mehr bearbeiten. Hochgeladene Erklärungen bleiben.“
- **Bearbeiten bei `stammblattDurchLeitung(kind)`:** Die GL der Gruppe (mit Recht `'stammblatt'`) und die Verwaltung bekommen in den Abschnitten Stammdaten, Erlaubnisse, Abholung und Notfallkarte je einen Knopf „Bearbeiten“. Er öffnet dieselben Bearbeiten-Komponenten wie bei „Mein Kind“. Die Notfallkarte lässt sich erst bearbeiten, wenn die Gesundheits-Zustimmung gilt, sonst steht dort „Erst die Erklärung zu Gesundheitsdaten hochladen.“
- **Abschnitt „Zustimmungen“** (neu, nur bei `papierErlaubt(kind)`), Komponente `PapierNachweise`. Je Art (Datenschutzinfo, Gesundheitsdaten, Fotos) eine Zeile:
  - Status:
    - „✓ Papier, {Datum}“
    - „✓ Papier, {Datum} · widerrufen am {Datum}“
    - „fehlt“
  - Hauptaktion des Abschnitts: „Erklärung hochladen“ (Dialog `PapierHochladen`):
    - Auswahl der Art, Feld „Datum der Unterschrift“ und Datei-Auswahl (`accept=".pdf,.jpg,.jpeg,.png,.heic"`)
    - Prüfung über `papierDateiFehler`
    - der Satz „Testversion: Die Datei selbst wird nicht gespeichert.“
  - **Nachweise ansehen:** Eine Liste der Nachweise mit Art, Datum, „hochgeladen am {Datum} von {Name}“ und Dateiname. Sie steht nur für Nachweise, bei denen `papierDarfVerwalten` gilt.
    - Je Nachweis ein `MehrMenue` mit „Ersetzen…“ (gleicher Dialog) und „Löschen…“ (`gefahr`, Rückfrage „Die Erklärung wird gelöscht. Die Zustimmung zu {Art} gilt dann nicht mehr.“).
    - Bei eigenen Uploads steht dabei: „Du kannst diese Datei bis {Datum} korrigieren.“ (letzter Tag der Frist)
    - Andere GL sehen keine Liste, nur die Statuszeilen.
  - **Verwaltung**, bei einer Papier-Zustimmung zu Gesundheit bzw. Fotos: „Widerruf auf Papier eintragen…“ im `MehrMenue` der Zeile, Rückfrage mit dem Datum aus `widerrufWirksamAb` wie bei den Eltern.
- Alle Rückgabewerte prüfen, bei `false`/`null` die Meldung „Das war nicht möglich.“

**Eltern-Seite:** Kommt eine Zustimmung aus Papier (`papierZustimmung`), steht bei ihr „✓ Papier, {Datum}“ statt des normalen Datums. Einwilligen und Widerrufen gehen wie bisher und lösen die Papier-Quelle ab.

**Tests:**
- Komponenten-Tests (`client`):
  - `PapierNachweise` als Sarah (eigener Upload in der Frist: Liste mit Menü) und als Lukas (gleiche Gruppe, fremder Upload: nur Statuszeilen)
  - der Dialog mit falscher Datei zeigt den Fehler am Feld
- **E2E:**
  - Als Sarah (`alsAnsicht(page, /Sarah/)`; gibt es den Knopf nicht, über `kontoWechseln`) Noahs Stammblatt öffnen → Marke „Ohne Eltern-Konto“ → „Erklärung hochladen“ Gesundheitsdaten mit einer kleinen Test-PDF (`setInputFiles` mit `{ name: 'erklaerung.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') }`) → „✓ Papier, …“ → Notfallkarte bearbeiten → Allergie eintragen → gespeichert.
  - Als Katrin ist Noahs Stammblatt nicht erreichbar (anderes Gruppen-Kind), Prüfung über die Kinderliste.
  - Als Admin „Ohne Eltern-Konto ausschalten…“ → die Bearbeiten-Knöpfe sind weg.

- [ ] Marke und Admin-Menü → Bearbeiten für die Leitung → `PapierNachweise` und Dialog → Eltern-Anzeige → Tests → check, lint, Vitest `server` und `client`, Playwright nur die betroffenen Dateien → Commit

---

### Task 6: Leitung: Rechte einschränken, Einteilung, Sicht der GL (Oberfläche)

**Files:**
- Create: `src/lib/components/verwaltung/RechteEinschraenken.svelte`, `src/lib/components/verwaltung/EinteilungAnlegen.svelte` (Dialoge)
- Modify: `src/lib/components/verwaltung/LeitungVerwalten.svelte`
- Modify: `src/routes/leitung/gruppe/+page.svelte` (Abschnitt „Für Aktionen eingeteilt“)
- Modify: alle Stellen, an denen GL-Aktionen als Knopf stehen (Gruppe, Stammblatt, Abzeichen, Anwesenheit, Planen, Wechsel, Aufnehmen)
- Modify/Create: Komponenten-Tests und `src/routes/verwaltung.e2e.ts`

**Interfaces:**
- Consumes: Task 2 (`GL_RECHTE`, `rechteSetzen`, `istEingeschraenkt`, `glRechtFehlt`), Task 3 (`einteilbareAktionen`, `einteilungAnlegen`, `einteilungEntfernen`, `einteilungenVon`, `meineAktivenEinteilungen`), `darfIchSehen`

**Teil „Leitung“:**
- **Rolle:** Bei `istEingeschraenkt(person)` steht „GL (eingeschränkt)“ statt „GL“.
- **Menü je GL-Person:**
  - **Nur der Admin:** „Rechte einschränken…“ (Dialog `RechteEinschraenken`):
    - Je Eintrag aus `GL_RECHTE` ein Schalter mit Titel und Text. „An“ heißt: die Person darf das.
    - Darüber der Satz: „Nimm nur weg, was gerade nicht klappt. Ansehen bleibt immer erlaubt.“
    - Knopf „Speichern“, danach die Meldung „Rechte von {Name} gespeichert.“
  - **Verwaltung:** „Für eine Aktion einteilen…“ (Dialog `EinteilungAnlegen`):
    - Auswahl aus `einteilbareAktionen` als Radiogruppe mit Titel, Datum und „{n} Kinder angemeldet“
    - der Satz: „{Name} sieht die Stammblätter dieser Kinder nur während der Aktion.“
    - Gibt es keine Aktion, steht dort `Leer` mit „Gerade gibt es keine Aktion mit Anmeldungen.“
- **Einteilungen je Person:** als Marken „🗓 {Aktion} ({Datum})“.
  - Im Menü je Einteilung „Einteilung {Aktion} entfernen“ und „Neu einteilen“ (entfernen und neu anlegen, damit neue Anmeldungen dazukommen).

**Gruppenseite der GL (`/leitung/gruppe`):**
- Neuer Abschnitt „Für Aktionen eingeteilt“, nur wenn `meineAktivenEinteilungen(heute)` nicht leer ist.
  - Je Einteilung der Titel der Aktion und die sichtbaren Kinder (`darfIchSehen`) als Links zum Stammblatt.
  - Darunter der Satz „Nur bis {bis} sichtbar.“
- Das gilt auch für eine GL ohne eigene Gruppe: Statt nur „Noch keine Gruppe“ steht dann zusätzlich dieser Abschnitt.

**Eingeschränkte Rechte in der Oberfläche:**
- Jeder Knopf, Menüeintrag oder Teil einer GL-Aktion wird bei `glRechtFehlt(recht)` ausgeblendet. Die Zuordnung steht in der Tabelle von Task 2.
- Fehlt einem Teil damit jede Aktion, steht dort einmal der Satz „Diese Aktion ist für dich gerade nicht freigeschaltet. Frag bei der Jungschar-Leitung nach.“ Ansehen bleibt.
  - Beispiele: Anwesenheit nur lesen; Abzeichen ohne „Vergeben“.

**Tests:**
- Komponenten-Test `RechteEinschraenken`: Schalter stimmen mit `eingeschraenkt` überein, Speichern ruft `rechteSetzen`.
- **E2E:**
  - Admin schränkt Katrin bei „Abzeichen“ ein → „GL (eingeschränkt)“ → `kontoWechseln` zu Katrin → Gruppenseite: kein „Abzeichen vergeben“ und der Erklärsatz, aber die Anwesenheit geht.
  - Theresa teilt Sarah für die Sternsinger-Probe ein → die Marke ist bei Sarah. Die Sicht der GL selbst prüft ein Komponenten-Test der Gruppenseite mit festem Stichtag 2026-12-12, denn E2E hat den echten Stichtag.

- [ ] Rolle und Rechte-Dialog → Einteilung-Dialog und Marken → Gruppenseite → Ausblenden je Recht → Tests → check, lint, Vitest `server` und `client`, Playwright `src/routes/verwaltung.e2e.ts src/routes/leitung.e2e.ts` → Commit

---

### Task 7: Hinweise in Verwaltung, „Bitte erledigen“ und für Eltern (Oberfläche)

**Files:**
- Create: `src/lib/components/verwaltung/HinweiseVerwaltung.svelte`
- Modify: `src/lib/components/verwaltung/AnfragenBearbeiten.svelte` oder `src/routes/leitung/verwaltung/+page.svelte` (Hinweise unter den Anfragen)
- Modify: `src/lib/leitung.ts` (`aufgaben`, + `leitung.spec.ts`), `src/routes/leitung/+page.svelte`
- Modify: die Liste „Nicht zugeordnet“ (auf `/leitung/gruppe`): „seit {Datum}“
- Modify: Startseite der Familie (Hinweis Volljährigkeit), dort nachsehen, wo „Daten noch aktuell?“ steht
- Modify: `src/routes/verwaltung.e2e.ts`, ggf. `src/routes/meinkind.e2e.ts`

**Interfaces:**
- Consumes: Task 4 (`kinderLangeOhneGruppe`, `volljaehrigeOhneKonto`, `volljaehrigFuerEltern`, `trennenEinladen`), `kindLoeschen` (5a), `istVerwaltung`

**Teil „Anfragen“, Abschnitt „Hinweise“** (unter den Anfragen, eigene Überschrift, zählt **nicht** in „Anfragen ({n})“):
- Darüber steht: „Nur Hinweise, es wird nichts automatisch gelöscht.“
- **Seit 3 Monaten ohne Gruppe:**
  - Je Kind „{Name} ist seit {Datum} ohne Gruppe.“
  - Knöpfe: „Einer Gruppe zuordnen…“ (vorhandener `KindZuordnenDialog`) und im `MehrMenue` „Löschen…“ (`gefahr`, Rückfrage wie in 5a).
- **Volljährig ohne eigenes Konto:**
  - Je Kind „{Name} ist seit {Datum} volljährig und hat kein eigenes Konto.“ (`Datum` = 18. Geburtstag)
  - Knöpfe: „Trennen…“ und im `MehrMenue` „Löschen…“.
  - Dialog „Trennen“:
    - Text: „{Vorname} bekommt einen Einladungs-Link für ein eigenes Konto mit allen Daten. Erst wenn {Vorname} ihn einlöst, werden die Eltern-Konten getrennt.“
    - Knopf „Link erzeugen“. Danach steht der Link zum Kopieren da, wie bei `EinladungsLink.svelte`.
- Ohne Hinweise erscheint der Abschnitt nicht.

**„Bitte erledigen“** (`aufgaben`, neue optionale Felder, je mit Test, nur bei `istVerwaltung(ich())`, für GL 0):
- `ohneGruppeLange: number` → „{n} Kind(er) seit 3 Monaten ohne Gruppe“, nicht dringend, Pfad `/leitung/verwaltung#anfragen`
- `volljaehrigOhneKonto: number` → „{n} volljährig ohne eigenes Konto“, nicht dringend, gleicher Pfad

**Liste „Nicht zugeordnet“:** Je Kind mit `ohneGruppeSeit` steht „seit {Datum}“.

**Eltern:** Auf der Startseite der Familie kommt für jedes eigene Kind mit `volljaehrigFuerEltern` eine Karte (nicht dringend): „{Vorname} ist jetzt volljährig. Bitte meldet euch bei der Jungschar-Leitung, damit {Vorname} ein eigenes Konto bekommt.“ Das gilt nur für Eltern-Konten, nicht für das Kind selbst.

**Tests:**
- `leitung.spec.ts`: beide neuen Felder mit Einzahl, Mehrzahl und 0.
- **E2E:**
  - Theresa sieht in „Bitte erledigen“ „1 Kind seit 3 Monaten ohne Gruppe“ und „1 volljährig ohne eigenes Konto“ → Anfragen → Abschnitt „Hinweise“ mit Paul und Hannah. Der Reiter heißt weiter „Anfragen (1)“.
  - Paul „Einer Gruppe zuordnen…“ Füchse → der Hinweis ist weg.
  - Hannah „Trennen…“ → „Link erzeugen“ → ein Link steht da.
  - Katrin sieht keine dieser Zeilen.
  - Der Eltern-Hinweis zu Hannah: Familie Leitner hat keinen Anmeldeknopf, deshalb prüft ihn ein Komponenten-Test der Startseiten-Karte.

- [ ] Hinweise-Abschnitt → Trennen-Dialog → `aufgaben` mit Tests → Startseite → „Nicht zugeordnet“ mit Datum → Eltern-Karte → Tests → check, lint, Vitest `server` und `client`, Playwright `src/routes/verwaltung.e2e.ts src/routes/leitung.e2e.ts src/routes/meinkind.e2e.ts` → Commit

---

### Task 8: Sichtprüfung, Doku, PR (Controller)

- [ ] Build und Vorschau. Sichtprüfung in Brave als Sarah, Theresa und Johanna.
  - Hängen die Screenshots, den Inhalt per `javascript_tool` prüfen.
  - Screenshots bei 390 px und am PC per Playwright-Skript:
    - Noahs Stammblatt mit Zustimmungen und Upload-Dialog
    - Leitung mit „GL (eingeschränkt)“ und Rechte-Dialog
    - Anfragen mit Hinweisen
    - Gruppenseite mit „Für Aktionen eingeteilt“
- [ ] **Prüfliste** `docs/datenschutz-pruefliste.md`, V9 und V10 aktualisieren und neue Punkte ergänzen:
  - Papier-Erklärungen: Wer lädt hoch, Korrekturfrist 7 Tage, wer sieht die Datei
  - Einschränkung von GL-Rechten
  - Einteilung auf Zeit (Sicht nur während der Aktion, kopierte Kinderliste)
  - Trennen ab 18 (Eltern verlieren den Zugang erst beim Einlösen)
  - Hinweise ohne automatisches Löschen
- [ ] STAND.md §0: 5b erledigt, als Nächstes Paket 6 Protokoll-Ansicht. Die Startdaten Noah, Paul und Hannah erwähnen.
- [ ] Gedächtnis `project_jungschar_idea.md` aktualisieren.
- [ ] Gesamt-Review (eigener Durchgang, mit Zustandsketten Z1–Z10) → eine Fix-Welle → PR, Checks, Squash-Merge.
