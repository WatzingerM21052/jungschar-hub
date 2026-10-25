# Gruppen und Kinder verwalten · Paket 6: Protokoll-Ansicht und Kind-Protokoll

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Task 1 (Logik, Sonnet) und Task 2 (Oberfläche, Opus) je ein Umsetzer. Danach ein Review pro Block mit Opus und am Ende ein Gesamt-Review, das ausdrücklich den Abschnitt „Zustandsketten“ prüft. Task 3 (Doku) macht der Controller. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Spezifikation §6 umsetzen.
- **Admin-Protokoll** für Verantwortliche und Admin: Zeitleiste, Bündelung von Routine, eigene Zeile für heikle Aktionen, Filter (Person, Kind, Gruppe, Zeitraum, „nur heikle“).
- **Kind-Protokoll**: alles zu einem Kind. Die Verwaltung kann es im Konto der Familie freigeben oder als echte PDF-Datei herunterladen (Versand simuliert).
- **Fristen**: 1 Jahr live, danach Archiv (für den Admin als JSON-Datei zum Herunterladen), nach 3 weiteren Jahren ein Hinweis an den Admin: „Archiv löschen?“ mit Rückfrage.

**Entscheidungen des Projektinitiators vom 25.10.2026** (verbindlich):
- Die PDF-Datei wird **wirklich erzeugt** (Bibliothek `jspdf`, nur bei Bedarf geladen). Das Schicken selbst wird nur simuliert: Die Datei wird heruntergeladen, eine Mail geht nicht hinaus.
- Archiv: Die Fristen sind reine Regeln mit Tests. Der Admin lädt das Archiv als JSON herunter und bekommt den Lösch-Hinweis. Ein echtes Archiv kommt mit dem Backend #38.
- Bestätigt: Bei Kindern ohne Eltern-Konto schlägt eine nur eingeteilte GL ausschließlich Allergien vor (5c). Bei Erwachsenen zählt eine Papier-Erklärung „Fotos“ als eigene Zustimmung (5d).

**Architecture:**
- **Reine Regeln** in `lib/verwaltung/protokoll.ts`: Satz je Aktion, Filter, Bündelung, Fristen. Bekommen Einträge und `stichtag` als Parameter, kein Zugriff auf `demo`.
- **Startverlauf getrennt vom laufenden Protokoll.** Der Verlauf aus den Fantasiedaten (`lib/demo/protokollStart.ts`) ist eine feste, nur lesbare Liste. `demo.protokoll` startet weiter leer, weil rund 200 Tests darauf zählen (`demo.protokoll.length`, `.at(-1)`, `[0]`). Die Ansicht liest beides über `alleProtokollEintraege()`.
- **Unveränderlich:** Kein Eintrag wird geändert oder entfernt. Das Löschen des Archivs setzt nur die Grenze `demo.protokollArchivGeloeschtBis`, die alle Lesewege beachten. Das Backend löscht später wirklich.
- **Aktionen** in `lib/demo/protokollAktionen.svelte.ts`. Jede prüft die Rolle selbst.
- **PDF** in `lib/verwaltung/protokollPdf.ts`: Die Zeilen baut eine reine Funktion (testbar), die Datei entsteht per `await import('jspdf')`, damit das Hauptbündel nicht wächst.
- **Navigation schlank:** kein neuer Menüpunkt und kein fünfter Reiter in der Verwaltung. Die Seite `/leitung/verwaltung/protokoll` erreicht man über einen Link im Kopf der Verwaltung und über „Protokoll ansehen“ im ⋯-Menü des Stammblatts (nur Verwaltung).

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright, neu `jspdf` ^4.2.1 (MIT, gepflegt, Stand 03/2026).

## Global Constraints

- Es gelten alle Global Constraints aus `docs/superpowers/plans/2026-10-23-gruppen-kinder-paket-5b-verwaltung.md`. Im Repo lesen, vor allem:
  - Importe
  - Protokoll vor dem Entfernen, nie Inhalt
  - jede Aktion prüft ihre Rolle selbst, mit einem Test für die falsche Rolle
  - Design-Regeln
  - E2E unabhängig vom echten Datum, Stichtage 13.10.–12.12.
  - nur explizite Pfade stagen, nicht pushen, kein Amend
  - RAM knapp: nur betroffene Playwright-Dateien lokal
- Abweichend von 5b: **ein Review pro Block**, nicht pro Task.
- Branch: `feat/protokoll-6` (legt der Controller an).
- Commit-Nachrichten enden mit:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_011CkieMzZvhQsUkXPa5zmZx
  ```
- **Wer was sieht:**
  - Admin-Protokoll und Kind-Protokoll in der Leitung: nur Verwaltung (`istVerwaltung`). Eine GL sieht kein Protokoll.
  - Archiv herunterladen und Archiv löschen: nur Admin (`istAdmin`).
  - Familie: nur ein freigegebenes Kind-Protokoll, nur für die freigegebenen Konten, nur solange das Konto noch Zugriff auf das Kind hat (siehe Regel `kontoDarfKindProtokoll`).
- **Nie Inhalt:** Sätze nennen Person, Aktion, Kind und Gruppe, nie Allergie, Nummer, Dateiname, Begründung oder Anmerkungstext. Das Modell speichert so etwas ohnehin nicht. Das bleibt so.
- **Alles wird protokolliert (Spez. §6.1), auch das Ansehen.** Damit es sich nicht selbst füllt, wie bei der Notfallkarte: **einmal pro Besuch** `protokoll-angesehen` (Routine, also bündelbar). Mit Kind-Filter trägt der Eintrag die `kindId`, ohne Kind-Filter keine. Ein Filterwechsel auf derselben Seite ist kein neuer Besuch. Ein anderes Kind im Filter schon.
- Heikel und protokolliert sind außerdem: Freigeben, Freigabe zurücknehmen, PDF erzeugt („geschickt“), Archiv heruntergeladen und Archiv gelöscht.
- **Fristen in Kalenderjahren, einheitlich:** live, wenn der Tag des Eintrags ≥ Stichtag minus 1 Jahr. Löschbar, wenn der Tag < Stichtag minus 4 Jahre. Dazwischen liegt das Archiv. Abziehen über die Jahreszahl, der 29.02. wird zum 28.02. Es gibt keine Rechnung mit 365 Tagen.
- **Zeitraum-Filter** (7 Tage, 30 Tage, 1 Jahr): Standard ist **„1 Jahr“**. Mit festen Startdaten wäre „30 Tage“ je nach echtem Datum leer.
- **14–17 mit eigenem Konto und Sicht „Nur Zustimmungen“** (`elternSehenAlles(kind) === false`): Die Eltern bekommen das Kind-Protokoll **nicht** angeboten und sehen es nicht, nur das eigene Konto. Das ist das gleiche Muster wie die Sicht-Regel aus Paket 4.
- „wird protokolliert“ steht weiterhin nirgends in der Oberfläche. Die Seite „Protokoll“ selbst ist davon nicht betroffen.
- Oberflächentexte (verbindlich):
  - Kopf der Seite: Titel „Protokoll“, Untertitel „Wer hat wann was bei wem gemacht. Inhalte stehen hier nie.“
  - Freigabe-Dialog: „Die Familie sieht dann im Konto alle Einträge zu {Vorname}. Du kannst die Freigabe jederzeit zurücknehmen.“
  - PDF: „Testversion: Die Datei wird nur heruntergeladen, es geht keine Mail hinaus.“
  - Bei der Familie: Abschnitt „Protokoll“ mit dem Satz „Die Jungschar hat euch freigegeben, wer wann was zu {Vorname} gemacht hat.“
  - Archiv-Hinweis (Admin): „{n} Einträge sind älter als 4 Jahre. Sie dürfen gelöscht werden.“

Alle Befehle laufen in `apps/web`:
- `npm run check`
- `npm run lint`
- `npx vitest run --project server`
- `npx vitest run --project client <Datei>`
- `npx playwright test <Datei>`

---

### Task 1: Logik

**Files:**
- Modify: `src/lib/verwaltung/modell.ts`
- Create: `src/lib/verwaltung/protokoll.ts` + `protokoll.spec.ts`
- Create: `src/lib/verwaltung/protokollPdf.ts` + `protokollPdf.spec.ts`
- Create: `src/lib/demo/protokollStart.ts` + `protokollStart.spec.ts`
- Create: `src/lib/demo/protokollAktionen.svelte.ts` + `protokollAktionen.spec.ts`
- Modify: `src/lib/demo/zustand.svelte.ts` (nur neues Feld `protokollArchivGeloeschtBis`)
- Modify: `src/lib/demo/verwaltungAktionen.svelte.ts` (`gruppeAufloesen`: Protokoll je Kind) + Spec
- Modify: `apps/web/package.json`, `package-lock.json` (`npm install jspdf@^4.2.1 -w apps/web` im Repo-Root ausführen, Lockfile prüfen)

**Modell (`modell.ts`):**

```ts
// ProtokollAktion um diese sechs erweitern:
	| 'protokoll-angesehen' // Routine, NICHT heikel
	| 'kind-protokoll-freigegeben'
	| 'kind-protokoll-zurueckgenommen'
	| 'kind-protokoll-geschickt'
	| 'protokoll-archiv-heruntergeladen'
	| 'protokoll-archiv-geloescht'
// … und die fünf ab 'kind-protokoll-freigegeben' in HEIKLE_AKTIONEN aufnehmen. Kommentar an HEIKLE_AKTIONEN:
// „(Oberfläche kommt erst mit Paket 6)“ entfernen.

/** Freigabe des Kind-Protokolls für bestimmte Konten der Familie (Spez. §6.2). */
export type ProtokollFreigabe = {
	/** Konto-IDs aus `kind.eltern` oder `kind.selbst`, nie aus `kind.infoEltern`. */
	kontoIds: string[];
	am: string; // JJJJ-MM-TT
	vonName: string;
};
// In `Kind`: optional
	protokollFreigabe?: ProtokollFreigabe;
```

**Reine Regeln (`lib/verwaltung/protokoll.ts`):**

```ts
import type { ProtokollAktion, ProtokollEintrag } from './modell';

/** Routine, die gebündelt werden darf (Spez. §6.1). Alles andere, was nicht heikel ist, ebenfalls. */
export const istHeikel = (aktion: ProtokollAktion): boolean;

/**
 * Ein ganzer deutscher Satz je Eintrag, z. B.
 * „Katrin Huber hat die Notfallkarte von Anna Kartoffel (Füchse) geöffnet.“
 * Muss als `Record<ProtokollAktion, (e: ProtokollEintrag) => string>` umgesetzt
 * werden, damit TypeScript jede neue Aktion erzwingt. Kind mit Gruppen in
 * Klammern aus dem Schnappschuss (`kindName`, `gruppenNamen`), Zielperson aus
 * `zielPersonName`, Gruppe ohne Kind über den Parameter `gruppenName`.
 * Fehlt ein Schnappschuss (z. B. Kind schon gelöscht), steht „ein Kind“.
 */
export function protokollSatz(e: ProtokollEintrag, gruppenName: (id: string) => string): string;

/** Kurzform für Bündel: „hat 14× eine Notfallkarte geöffnet“ (ohne Kind). */
export function buendelSatz(aktion: ProtokollAktion, anzahl: number): string;

export type ProtokollFilter = {
	personId?: string; // e.wer
	kindId?: string;
	gruppeId?: string; // e.gruppeIds enthält sie ODER e.gruppeId === sie
	zeitraum: 'woche' | 'monat' | 'jahr'; // Untergrenze: stichtag − 7 Tage / − 30 Tage / − 1 Kalenderjahr, KEINE Obergrenze (neue Einträge tragen das echte Datum, siehe Zustandskette 11)
	nurHeikle: boolean;
};

/** Grenze „1 Jahr live“: Tag des Eintrags ≥ stichtag − 1 Kalenderjahr (29.02. → 28.02.). Tag aus `zeit` per tagSchluessel. */
export function istLive(e: ProtokollEintrag, stichtag: string): boolean;
/** Nicht live und Tag ≥ stichtag − 4 Kalenderjahre (1 + 3). */
export function istArchiv(e: ProtokollEintrag, stichtag: string): boolean;
/** Tag < stichtag − 4 Kalenderjahre: darf nach Bestätigung durch den Admin gelöscht werden. */
export function istLoeschbar(e: ProtokollEintrag, stichtag: string): boolean;
/** Einträge vor der Grenze `geloeschtBis` (Tag, exklusiv) gelten als gelöscht. */
export function nichtGeloescht(e: ProtokollEintrag, geloeschtBis: string | undefined): boolean;

/** Filtert live-Einträge, neueste zuerst. */
export function protokollFiltern(
	eintraege: readonly ProtokollEintrag[],
	filter: ProtokollFilter,
	stichtag: string
): ProtokollEintrag[];

export type ProtokollZeile =
	| { art: 'einzeln'; eintrag: ProtokollEintrag; heikel: boolean }
	| { art: 'buendel'; wer: string; werName: string; aktion: ProtokollAktion; tag: string; eintraege: ProtokollEintrag[] };

/**
 * Bündelt (Spez. §6.1): Nicht heikle Einträge derselben Person mit derselben
 * Aktion am selben Tag werden ab 2 Stück zu einem Bündel (Reihenfolge: Zeit
 * des neuesten Eintrags). Heikle Einträge stehen immer einzeln. Eingabe neueste
 * zuerst, Ausgabe ebenso.
 */
export function protokollBuendeln(eintraege: readonly ProtokollEintrag[]): ProtokollZeile[];

/** Zeilen nach Tag gruppiert für die Zeitleiste: [{ tag, zeilen }], neueste zuerst. */
export function nachTag(zeilen: ProtokollZeile[]): { tag: string; zeilen: ProtokollZeile[] }[];
```

Tests (`protokoll.spec.ts`), mindestens:
- Jede `ProtokollAktion` ergibt einen Satz ohne `undefined` (über eine Liste aller Aktionen; `HEIKLE_AKTIONEN` plus die übrigen).
- Satz enthält Kind und Gruppen aus dem Schnappschuss, auch wenn sich das Kind danach ändert.
- Fristen an den Grenzen (Kalenderjahre): Stichtag 2026-10-13 → Eintrag 2025-10-13 live, 2025-10-12 Archiv; 2022-10-13 Archiv, 2022-10-12 löschbar. Dazu Stichtag 2028-02-29 → Grenze 2027-02-28.
- Filter je Feld einzeln, „nur heikle“, Gruppe über `gruppeIds` und über `gruppeId`.
- Bündel: 3× Notfallkarte gleiche Person gleicher Tag → 1 Bündel; anderer Tag → 2 Zeilen; heikle Aktion gleiche Person 2× → 2 Einzelzeilen; ein einzelner Routine-Eintrag bleibt einzeln.

**Startverlauf (`lib/demo/protokollStart.ts`):**

```ts
import type { ProtokollEintrag } from '../verwaltung/modell';
/** Fester Verlauf der Fantasiedaten (nur lesen). IDs `pr-s1` … */
export const startProtokollVerlauf: readonly ProtokollEintrag[];
```

Inhalt (Personen und Kinder aus den bestehenden Startdaten, Namen und Gruppen als Schnappschuss eintragen, Zeiten über `Date.UTC(...)` zur Mittagszeit):
- **Live für jeden Stichtag 13.10.–12.12.2026**, also Tage zwischen 13.12.2025 und 12.10.2026:
  - Katrin öffnet an einem Lager-Tag (z. B. 18.07.2026) 6× Notfallkarten verschiedener Füchse-Kinder → Bündel.
  - Sarah vergibt 3 Abzeichen bei den Wichteln an einem Tag.
  - Johanna (Admin) ernennt eine GL, ändert Rechte, bestätigt eine Löschung (heikle Zeilen).
  - Theresa legt eine Gruppe an, Eltern Berger bestätigen einen Vorschlag, Max Eders Eltern beantragen die Löschung am 20.09.2026 (passt zur Löschanfrage aus den Startdaten).
  - Mindestens 3 Einträge zu Lena Berger, damit das Kind-Protokoll etwas zeigt.
- **Archiv** für jeden Stichtag: Tage im Bereich **[12.12.2022, 13.10.2025)**, also frühestens 12.12.2022 und spätestens 12.10.2025. 4 Einträge, davon 1 zu Lena Berger.
- **Löschbar** für jeden Stichtag: vor dem 13.10.2022. 3 Einträge.
- **Live** liegt damit sicher zwischen 12.12.2025 und 12.10.2026 (Startdaten oben).
- Folge für bestehende Tests: Der Admin hat in „Bitte erledigen“ ab jetzt **dauerhaft einen Punkt mehr** (Archiv-Hinweis). Zähler in `leitung.e2e.ts`, `verwaltung.e2e.ts` und in den Komponententests der Leitungs-Startseite mit `grep` suchen und anpassen, im Commit begründen.

Test (`protokollStart.spec.ts`): Für die Stichtage `2026-10-13` und `2026-12-12` gilt jeweils: Anzahl live/Archiv/löschbar wie oben, alle IDs eindeutig, jede `kindId`/`wer` existiert in den Startdaten (Kinder, Personen, Konten).

**Aktionen (`lib/demo/protokollAktionen.svelte.ts`):**

```ts
/** Startverlauf + demo.protokoll, ohne gelöschtes Archiv, neueste zuerst. Keine Rollenprüfung (intern). */
export function alleProtokollEintraege(): ProtokollEintrag[];

/** Verwaltung: ein Besuch der Protokoll-Seite (einmal pro Besuch bzw. pro neuem Kind im Filter). Sonst false, kein Eintrag. */
export function protokollAngesehen(kindId?: string): boolean;

/** Live-Zeilen für die Verwaltung, sonst null. Protokolliert selbst nichts. */
export function protokollAnsicht(filter: ProtokollFilter, stichtag: string): ProtokollZeile[] | null;

/** Alle Einträge zu einem Kind (live UND Archiv, ohne gelöschte), neueste zuerst. Nur Verwaltung, sonst null. */
export function kindProtokoll(kindId: string): ProtokollEintrag[] | null;

/**
 * Darf dieses Konto das freigegebene Kind-Protokoll sehen? Rein lesend, wird bei
 * jedem Lesen neu geprüft: Freigabe enthält das Konto UND (Konto ist `kind.selbst`
 * ODER Konto steht in `kind.eltern` UND `!mitgliedEntscheidetSelbst(kind, stichtag)`
 * UND (kein `kind.selbst` ODER `elternSehenAlles(kind)`)). Konten aus `kind.infoEltern` nie.
 * Heißt: Wählt ein*e Jugendliche*r mit eigenem Konto „Nur Zustimmungen“, sehen die
 * Eltern das Kind-Protokoll nicht.
 */
export function kontoDarfKindProtokoll(kind: Kind, kontoId: string, stichtag: string): boolean;

/** Welche Konten die Verwaltung im Dialog anbieten darf (gleiche Regel ohne Freigabe-Bedingung). */
export function freigabeKonten(kind: Kind, stichtag: string): { kontoId: string; name: string }[];

/** Verwaltung gibt frei (ersetzt eine bestehende Freigabe). Leere Liste oder fremde Konten → false. */
export function kindProtokollFreigeben(kindId: string, kontoIds: string[], stichtag: string): boolean;
/** Verwaltung nimmt die Freigabe zurück. Ohne Freigabe → false, kein Protokoll. */
export function kindProtokollZuruecknehmen(kindId: string): boolean;

/** Für das angemeldete Konto (demo.rolle !== 'leitung'): Einträge oder null. */
export function freigegebenesKindProtokoll(kindId: string, stichtag: string): ProtokollEintrag[] | null;

/**
 * Verwaltung: protokolliert 'kind-protokoll-geschickt' und gibt die Daten fürs
 * PDF zurück (Einträge VOR dem neuen Protokolleintrag). Sonst null.
 */
export function kindProtokollSchicken(kindId: string): ProtokollEintrag[] | null;

/** Admin: Archiv als JSON-Text (eingerückt), protokolliert. Sonst null. */
export function archivHerunterladen(stichtag: string): string | null;
/** Admin: Anzahl löschbarer Einträge (für „Bitte erledigen“ und den Hinweis); andere Rollen 0. */
export function loeschbaresArchiv(stichtag: string): number;
/** Admin: setzt `demo.protokollArchivGeloeschtBis` auf stichtag − 4 Jahre. Nichts löschbar → false. */
export function archivLoeschen(stichtag: string): boolean;
```

`zustand.svelte.ts`: im Startzustand `protokollArchivGeloeschtBis: undefined as string | undefined`.

Tests (`protokollAktionen.spec.ts`): je Aktion die falsche Rolle (GL, Eltern) → `null`/`false`/`0` ohne Protokoll. Dazu:
- Freigabe an `kind.eltern` geht, an ein Info-Eltern-Konto nicht, an ein fremdes Konto nicht.
- Sophie Mayr (15, eigenes Konto): Bei Sicht „Alles“ bietet `freigabeKonten` Eltern und das eigene Konto an. Bei „Nur Zustimmungen“ nur das eigene Konto. Eine bestehende Freigabe an die Eltern wirkt dann nicht mehr (`kontoDarfKindProtokoll` = false).
- Nach Trennen (Konto aus `kind.eltern` entfernt) sieht das Konto nichts mehr, obwohl die Freigabe es noch enthält.
- Ein Mitglied ab 18 mit eigenem Konto: Eltern-Konto sieht nichts, das eigene Konto schon.
- `kindProtokollSchicken` liefert den Startverlauf-Eintrag aus dem Archiv mit.
- `archivLoeschen`: danach fehlen die 3 löschbaren Einträge in allen Lesewegen, die Archiv-Einträge bleiben, `demo.protokoll` enthält nur den neuen Eintrag `protokoll-archiv-geloescht`. Zweiter Aufruf → false.
- `archivHerunterladen` enthält keine löschbaren, keine gelöschten und keine live Einträge.

**PDF (`lib/verwaltung/protokollPdf.ts`):**

```ts
/** Reine Zeilen fürs PDF: Titel, Erstellt am/von, dann je Tag ein Datum und die Sätze. */
export function kindProtokollZeilen(
	kindName: string,
	eintraege: readonly ProtokollEintrag[],
	erstellt: { am: string; vonName: string },
	gruppenName: (id: string) => string
): string[];

/** Erzeugt die PDF-Datei (A4, Helvetica, Seitenumbruch, Seitenzahl „Seite x von y“). */
export async function kindProtokollPdf(zeilen: string[]): Promise<Blob>;
```

- `jspdf` nur über `await import('jspdf')` laden.
- Umlaute prüfen: Die Standardschrift von jsPDF kann ä ö ü ß. Ob „ “ – richtig erscheinen, im erzeugten PDF prüfen (Datei öffnen). Wenn nicht, diese drei Zeichen nur im PDF durch " und - ersetzen.
- Test (`protokollPdf.spec.ts`, Projekt `server`): Zeilen enthalten Titel und Sätze und keinen Inhalt. Das Blob beginnt mit `%PDF-`. Läuft jsPDF in Node nicht, den Test in das Projekt `client` verschieben und das im Bericht nennen.

**Fehler aus dem 5a-Review beheben („Protokoll je Kind beim Verschieben“):** In `gruppeAufloesen` bei `wahl.art === 'verschieben'` für jedes Kind **vor** dem Entfernen aus der Gruppe `protokollieren('aus-gruppe-genommen', { kindId, gruppeId })`, und nach dem Anlegen jeder Wechselanfrage `protokollieren('wechsel-vorgeschlagen', { kindId, gruppeId: wahl.zielGruppe })`. Test: Nach dem Auflösen hat jedes Kind beide Einträge, der erste mit dem alten Gruppennamen im Schnappschuss.

- [ ] Step 1: `jspdf` installieren, Modell erweitern, `npm run check` grün.
- [ ] Step 2: `protokoll.spec.ts` schreiben, rot sehen, `protokoll.ts` umsetzen, grün.
- [ ] Step 3: Startverlauf + Test.
- [ ] Step 4: Aktionen-Tests schreiben, rot, umsetzen, grün.
- [ ] Step 5: PDF-Zeilen + PDF-Datei + Test.
- [ ] Step 6: Auflösen-Fix + Test. Bestehende Specs prüfen, die nach einem Auflösen mit „verschieben“ `demo.protokoll.at(-1)` oder `.length` erwarten (`grep -n "at(-1)\|protokoll.length" src/lib/demo/verwaltungAktionen*.spec.ts`). Der letzte Eintrag ist künftig `wechsel-vorgeschlagen`, nicht mehr `aufloesung-bestaetigt`. Anpassen und im Commit begründen.
- [ ] Step 7: `npm run check`, `npm run lint`, `npx vitest run --project server` grün. Commit „Paket 6 Logik: Protokoll-Regeln, Kind-Protokoll, Archiv, PDF“ (nur explizite Pfade, danach `git show --stat HEAD`).

---

### Task 2: Oberfläche

**Files:**
- Create: `src/routes/leitung/verwaltung/protokoll/+page.svelte` (+ `protokoll-seite.svelte.spec.ts`, Projekt `client`)
- Create: `src/lib/components/protokoll/ProtokollZeitleiste.svelte` (gemeinsam für Leitung und Familie)
- Create: `src/lib/components/protokoll/ProtokollFilter.svelte`
- Create: `src/lib/components/protokoll/KindProtokollKopf.svelte` (Freigeben, Zurücknehmen, PDF)
- Create: `src/lib/components/protokoll/ProtokollArchiv.svelte` (nur Admin)
- Modify: `src/routes/leitung/verwaltung/+page.svelte` (Link „Protokoll ansehen“ im Kopf, kein Reiter)
- Modify: `src/lib/components/gruppe/KindVerwalten.svelte` (⋯-Menü des Stammblatts): Eintrag „Protokoll ansehen“ nur für Verwaltung → `/leitung/verwaltung/protokoll?kind={id}`
- Modify: `src/routes/leitung/+page.svelte` („Bitte erledigen“: Admin-Hinweis zum löschbaren Archiv mit Link `/leitung/verwaltung/protokoll#archiv`)
- Modify: `src/routes/mehr/kinder/[kind]/+page.svelte` (Abschnitt „Protokoll“ nur bei Freigabe)
- Create: `src/routes/protokoll.e2e.ts` (E2E, wie `verwaltung.e2e.ts`)

**Seite `/leitung/verwaltung/protokoll`:**
- Nicht Verwaltung → `Leer` „Kein Zugriff“ wie auf der Verwaltungsseite.
- `SeitenKopf` mit `ueber="Verwaltung"` und Rücklink, Texte aus den Global Constraints.
- Filter: Person (Auswahl aus allen `wer` der Einträge), Kind (Auswahl), Gruppe (Auswahl), Zeitraum als `Umschalter` (7 Tage · 30 Tage · 1 Jahr, Standard 30 Tage), Schalter „Nur heikle Aktionen“. Am Handy klappen Person/Kind/Gruppe hinter einen Knopf „Filter“ (Zähler aktiver Filter). Filter stehen in der URL (`?kind=…&person=…`), damit der Link aus dem Stammblatt funktioniert.
- **Zeitleiste:** je Tag eine Überschrift („Samstag, 18. Juli 2026“), darunter die Zeilen. Senkrechte Linie mit Punkten, keine Tabelle.
  - Einzelzeile: Uhrzeit, Satz. Heikle Zeilen haben eine eigene Marke „Heikel“ (Text plus Farbe, nicht nur Farbe) und einen kräftigeren Punkt.
  - Bündel: „Katrin Huber hat 6× eine Notfallkarte geöffnet“ mit Knopf zum Aufklappen (`aria-expanded`), darin die Einzelsätze mit Uhrzeit.
  - Leer: „Keine Einträge in diesem Zeitraum.“
- **Mit Kind-Filter** erscheint oben `KindProtokollKopf`:
  - Zeigt alle Einträge zum Kind (live UND Archiv, `kindProtokoll`), nicht nur den Zeitraum. Der Zeitraum-Umschalter ist dann ausgeblendet. Ein Satz erklärt: „Alle gespeicherten Einträge zu {Vorname}, auch aus dem Archiv.“
  - Hauptaktion „Für die Familie freigeben…“ → `Bestaetigung` mit je einem Kontrollkästchen pro `freigabeKonten` (Text aus den Global Constraints). Gibt es keine Konten: Knopf ausgeblendet, Satz „{Vorname} hat kein verbundenes Konto.“
  - Bei bestehender Freigabe: „Freigegeben für {Namen} seit {Datum}“ und im `MehrMenue` „Freigabe zurücknehmen“ (Rückfrage, Art `gefahr`).
  - „Als PDF herunterladen“ (zweitrangiger Knopf): ruft `kindProtokollSchicken`, dann `kindProtokollZeilen` + `kindProtokollPdf`, lädt `protokoll-{vorname}-{datum}.pdf` herunter (`URL.createObjectURL`, danach `revokeObjectURL`). Der Testversion-Satz steht darunter. Während des Erzeugens ist der Knopf gesperrt und zeigt „Wird erstellt…“.
- **`ProtokollArchiv`** (nur Admin, Anker `#archiv`, unter der Zeitleiste): „Archiv: {n} Einträge älter als 1 Jahr“, Knopf „Archiv herunterladen (JSON)“, Datei `protokoll-archiv-{stichtag}.json`. Bei `loeschbaresArchiv > 0` der Hinweis aus den Global Constraints und „Löschen…“ (Art `gefahr`, Rückfrage mit `pruefen`: „Diese {n} Einträge werden endgültig gelöscht. Vorher das Archiv herunterladen?“).
- Stichtag aus `demoStichtag(tagSchluessel(new Date()))`.
- Beim Öffnen einmal `protokollAngesehen()` aufrufen und bei jedem neu gewählten Kind `protokollAngesehen(kindId)`, nicht bei anderen Filterwechseln (Kette 14).
- `?kind=` und andere Filter nur in der Komponente aus `page.url.searchParams` lesen, nicht in einer `+page.ts` (die App wird vorab gebaut, `ssr = false`).

**Familie (`/mehr/kinder/[kind]`):** Bei `freigegebenesKindProtokoll` ≠ null ein eigener Abschnitt „Protokoll“ (zugeklappt, wie die anderen Abschnitte dort) mit `ProtokollZeitleiste` ohne Filter, Satz aus den Global Constraints. Sonst kein Abschnitt und kein Hinweis.

**Tests:**
- Alle Tests wählen den Zeitraum „1 Jahr“ ausdrücklich oder verlassen sich auf diesen Standard, nie auf „7 Tage“ oder „30 Tage“ mit den Startdaten.
- Komponententest (`client`): Verantwortliche sieht die Zeitleiste mit Bündel und Heikel-Marke. Aufklappen zeigt Einzelsätze. „Nur heikle“ blendet das Bündel aus. Eine GL sieht „Kein Zugriff“.
- E2E (`protokoll.e2e.ts`):
  1. Als Verantwortliche: Stammblatt Lena → ⋯ → „Protokoll ansehen“ → Kind-Protokoll inkl. Archiv-Eintrag → freigeben für Familie Berger → Kontowechsel zu Elternteil → `/mehr/kinder/<lena>` zeigt Abschnitt „Protokoll“ → zurück zur Verantwortlichen, Freigabe zurücknehmen → Elternteil sieht keinen Abschnitt mehr.
  2. PDF: `page.waitForEvent('download')`, Dateiname endet auf `.pdf`, Inhalt beginnt mit `%PDF-`.
  3. Als Admin: „Bitte erledigen“ zeigt den Archiv-Hinweis → Link → Löschen mit Rückfrage → Hinweis weg, Protokoll zeigt eine heikle Zeile „hat das Protokoll-Archiv gelöscht“.
  4. 390 px: Seite ohne seitliches Scrollen (`document.documentElement.scrollWidth <= 390`).
- [ ] Step 1: Zeitleiste + Filter + Seite + Komponententest.
- [ ] Step 2: Kind-Protokoll-Kopf, Stammblatt-Menü, Familie.
- [ ] Step 3: Archiv + „Bitte erledigen“.
- [ ] Step 4: E2E-Datei lokal laufen lassen (nur diese Datei), dazu die E2E-Dateien zu Verwaltung und Stammblatt, die ein geändertes Menü betreffen könnten.
- [ ] Step 5: Sichtprüfung in Brave (PC) und mit Playwright bei 390 px, Screenshots in den Bericht.
- [ ] Step 6: `npm run check`, `npm run lint`, Server- und betroffene Client-Tests grün. Commit „Paket 6 Oberfläche: Protokoll-Zeitleiste, Kind-Protokoll, Archiv“.

---

### Task 3: Doku (Controller)

- `docs/STAND.md` §0: Paket 6 erledigt, Bestätigungen vom 25.10. eintragen (5c Allergien, 5d Fotos), die Zeile „Protokoll je Kind beim Verschieben“ aus den offenen Kleinigkeiten streichen.
- `docs/datenschutz-pruefliste.md`: neuer Punkt V26 (Kind-Protokoll: an wen freigeben, ab 14 an Eltern oder nur an die Jugendlichen? Versand per Mail im Backend, Archiv-Format und Ort, Löschung nach 4 Jahren). V8 um „Ansehen des Protokolls wird nicht protokolliert“ ergänzen.
- `CREDITS`/`README` nur falls dort Abhängigkeiten aufgezählt werden: `jspdf` (MIT) ergänzen.

---

## Zustandsketten (für das Gesamt-Review)

| # | Kette | Erwartung |
|---|---|---|
| 1 | Freigabe an Eltern → Trennen eingelöst (Konto weg aus `kind.eltern`) → Eltern öffnen Seite | kein Abschnitt, `freigegebenesKindProtokoll` = null |
| 2 | Freigabe an Eltern → Kind wird 18 und hat eigenes Konto → Eltern öffnen | nichts; eigenes Konto sieht es, wenn freigegeben |
| 3 | Freigabe → Kind gelöscht (Papierkorb) → wiederhergestellt | Freigabe unverändert wie vor dem Löschen; während im Papierkorb sieht die Familie nichts (Kind nicht in `meineKinder`) |
| 4 | Info-Eltern (5d) gekoppelt → Freigabe-Dialog | Info-Konto wird nicht angeboten, Aktion mit seiner ID → false |
| 5 | Archiv löschen → Kind-Protokoll / PDF / JSON / Admin-Protokoll | gelöschte Einträge nirgends; neuer heikler Eintrag sichtbar |
| 6 | Archiv löschen 2× / ohne löschbare Einträge | false, kein zweiter Eintrag, Hinweis in „Bitte erledigen“ weg |
| 7 | Rolle genommen / zur GL zurückgestuft, während Protokoll-Seite offen | „Kein Zugriff“, Aktionen geben false/null |
| 8 | Verantwortliche (nicht Admin) | sieht Protokoll und Kind-Protokoll, kein Archiv-Teil, Archiv-Aktionen → null/false |
| 9 | Gruppe mit „verschieben“ aufgelöst → Kind-Protokoll | „aus Gruppe genommen“ mit altem Gruppennamen + „Wechsel vorgeschlagen“ je Kind |
| 10 | Kind umbenannt nach Einträgen | alte Einträge zeigen den alten Namen (Schnappschuss), Filter nach Kind findet sie über `kindId` |
| 11 | Neuer Eintrag heute (echtes `Date.now()`) bei Stichtag 13.10. nach dem 13.12. | erscheint als live (Grenze nur nach unten), nicht im Archiv |
| 12 | PDF schicken | Eintrag `kind-protokoll-geschickt` steht im Protokoll, aber nicht im gerade erzeugten PDF |
| 13 | Sophie (15, eigenes Konto) stellt auf „Nur Zustimmungen“ → Freigabe-Dialog | nur Sophies Konto wird angeboten; eine ältere Freigabe an die Eltern wirkt nicht mehr |
| 14 | Protokoll-Seite öffnen, Filter Zeitraum/heikel wechseln, dann Kind wählen | genau 1× `protokoll-angesehen` ohne Kind, 1× mit `kindId`; Filterwechsel ohne neuen Eintrag |
