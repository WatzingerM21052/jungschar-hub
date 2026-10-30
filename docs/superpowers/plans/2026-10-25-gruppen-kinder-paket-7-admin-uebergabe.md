# Gruppen und Kinder verwalten · Paket 7: Admin-Übergabe und Ursprungs-Admin

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. **Sparmodus (Wochenlimit knapp, Wunsch 25.10.):** EIN Umsetzer (Opus) für Logik und Oberfläche, danach EIN gemeinsames Review (Opus), das zugleich Gesamt-Review ist und die „Zustandsketten“ prüft. Fixes gehen an denselben Umsetzer. Nachkontrolle nur bei Important. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Spezifikation §1.2 umsetzen: Fällt der Admin aus, können zwei Jungschar-Verantwortliche eine Admin-Übergabe beantragen. Der Admin kann widersprechen. Ohne Widerspruch wird die Zielperson nach 14 Tagen **zusätzlich** Admin. Dazu die Rechte des Ursprungs-Admins.

**Entscheidungen des Projektinitiators vom 25.10.2026** (verbindlich):
- **Gemeinsam beantragen:** Eine Verantwortliche stellt den Antrag, eine **zweite, andere** Verantwortliche bestätigt ihn. Erst mit der Bestätigung beginnt die Frist von 14 Tagen und der Admin wird benachrichtigt. Ohne Bestätigung verfällt der Antrag nach 7 Tagen.
- **Zielperson:** nur wer schon Verantwortliche ist. Das darf auch eine der beiden Antragstellenden sein.

**Controller-Entscheidungen** (sichere Varianten, User bestätigen lassen, stehen in STAND §0):
- **Widersprechen** darf jeder Admin.
- **Vollzug:** Nach Ablauf der 14 Tage ohne Widerspruch wird der Antrag automatisch vollzogen. Das passiert beim nächsten Laden des Leitungsraums durch irgendeine*n Angemeldete*n. Im Protokoll steht als Urheber „Jungschar-Hub (Frist abgelaufen)“. Im Backend erledigt das ein zeitgesteuerter Job.
- **Neuer Admin** ist `stufe: 'admin'` ohne `ursprung`. Einschränkungen und Einteilungen fallen weg, wie bei `stufeSetzen` zur Verantwortlichen.
- **Die 90-Tage-Sperre** gilt für das Paar der beiden Antragstellenden, ohne Rücksicht auf die Reihenfolge. Gezählt wird ab dem Tag des Widerspruchs.
  - Der Admin kann die Sperre vorzeitig aufheben.
  - Im selben Dialog kann er wahlweise beiden die Rolle nehmen. Beide werden dann GL, nicht gelöscht.
- **Ursprungs-Admin:**
  - Er kann einen anderen Admin zur Verantwortlichen **herabstufen**.
  - Er kann die Ursprungs-Rolle an einen anderen Admin **weitergeben**. Dafür tippt er den Namen der Zielperson ab. Danach ist er selbst normaler Admin.
  - Es gibt immer genau einen Ursprungs-Admin.
  - Der Ursprungs-Admin selbst kann nie herabgestuft werden.
- **Ein offener Antrag** zur gleichen Zeit. Das gilt für Entwürfe (unbestätigt) und laufende Anträge.
- **Benachrichtigung** am Tag 1, 7 und 13:
  - In der App gibt es einen großen Hinweis für alle Admins, oben im Leitungsraum und unter „Bitte erledigen“. Er bleibt während der ganzen Frist stehen.
  - Die Mail wird nur angezeigt: „Mail an {Admin} am {Datum} (Testversion: wird nicht verschickt)“. Die drei Daten stehen beim Antrag.

**Architecture:**
- Reine Regeln in `lib/verwaltung/uebergabe.ts`: Fristen, Sperre, Fälligkeit. Der `stichtag` kommt als Parameter.
- Aktionen in `lib/demo/uebergabeAktionen.svelte.ts`. Jede Aktion prüft ihre Rolle selbst.
- Zustand `demo.uebergaben: Uebergabeantrag[]` startet leer. Erledigte Anträge bleiben mit Status stehen, sie sind die Grundlage der Sperre.
- Oberfläche:
  - neue Komponente `UebergabeVerwalten.svelte` im Teil **Anfragen** der Verwaltung (kein neuer Reiter)
  - ein großer Hinweis `UebergabeHinweis.svelte` oben im Leitungsraum für Admins
  - Aktionen des Ursprungs-Admins im Teil **Leitung** (`LeitungVerwalten.svelte`), dort im ⋯-Menü der Person
- `protokollieren` bekommt eine Option `{ alsSystem: true }`: `wer = 'system'`, `werName = 'Jungschar-Hub (Frist abgelaufen)'`.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright.

## Global Constraints

- Es gelten alle Global Constraints aus `docs/superpowers/plans/2026-10-23-gruppen-kinder-paket-5b-verwaltung.md`. Lies dort den Abschnitt „## Global Constraints“:
  - Importe
  - Protokoll vor dem Entfernen, nie Inhalt
  - jede Aktion prüft ihre Rolle selbst, mit einem Test für die falsche Rolle, „ohne Änderung, ohne Protokoll“ wirklich prüfen
  - Design-Regeln
  - E2E unabhängig vom echten Datum, Stichtage 13.10.–12.12.
  - nur explizite Pfade stagen, nicht pushen, kein Amend
  - RAM knapp, nur betroffene Playwright-Dateien
  - Vorschau-Server nur über „vite“ UND „preview“ beenden
- Branch `feat/admin-uebergabe-7` (legt der Controller an).
- Commit-Trailer:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_011CkieMzZvhQsUkXPa5zmZx
  ```
- Neue Protokoll-Aktionen, **alle heikel**:
  - `uebergabe-beantragt`
  - `uebergabe-bestaetigt`
  - `uebergabe-zurueckgezogen`
  - `uebergabe-widersprochen`
  - `uebergabe-vollzogen`
  - `uebergabe-verfallen`
  - `uebergabe-sperre-aufgehoben`
  - `admin-herabgestuft`
  - `ursprung-weitergegeben`

  Jede Aktion bekommt einen Satz in `protokollSatz` und gegebenenfalls `zielPersonId`. `BUENDEL_PHRASEN` betrifft nur nicht heikle Aktionen.
- Texte für die Oberfläche (verbindlich):
  - Erklärung im Antrag: „Wenn der Admin länger nicht erreichbar ist, könnt ihr zu zweit beantragen, dass eine Verantwortliche zusätzlich Admin wird. Der Admin kann 14 Tage lang widersprechen.“
  - Hinweis beim Admin: „{Antragstellerin} und {Bestätigerin} haben beantragt, dass {Ziel} zusätzlich Admin wird. Wenn du nicht widersprichst, passiert das am {Datum}.“ Dazu der Knopf „Widersprechen“ (Art `gefahr`, mit Rückfrage).
  - Sperre: „{A} und {B} können bis {Datum} keinen neuen Antrag stellen.“
- Startdaten:
  - Eine zweite Verantwortliche **Veronika** (`p-veronika`, `stufe: 'verantwortlich'`) kommt dazu. Personen-Zähler in Tests (`toHaveLength(7)` in `verwaltungAktionen.spec.ts` und weitere per `grep`) werden angepasst. Die Anpassung im Commit begründen.
  - **Veronika bekommt ein eigenes Konto** in `lib/demo/konten.ts`, so wie Theresa (`person: 'p-veronika'`), und einen Knopf „Jungschar-Verantwortliche*r (Veronika)“ in der Test-Anmeldung und im Kontowechsel/`RollenSchalter`. Ohne diesen Knopf ließe sich die Übergabe in der Testversion nicht ausprobieren. Zähler und Rollen-Regexe in `anmeldung.e2e.ts`, `rahmen.e2e.ts` und den Specs zum RollenSchalter anpassen, weil zwei Knöpfe auf `/Verantwortliche/` passen. Bestehende Tests, die `alsAnsicht(page, /Verantwortliche/)` nutzen, müssen eindeutig auf Theresa zeigen.
  - `demo.uebergaben` startet leer.

---

### Task 1: Logik und Oberfläche

**Modell (`modell.ts`):**

```ts
export type Uebergabeantrag = {
	id: string;
	zielId: string; // Person, die zusätzlich Admin werden soll (stufe 'verantwortlich')
	vonId: string; // stellt den Antrag
	vonName: string;
	gestellt: string; // JJJJ-MM-TT
	bestaetigtVonId?: string; // zweite, andere Verantwortliche
	bestaetigtVonName?: string;
	bestaetigt?: string; // JJJJ-MM-TT, Beginn der 14 Tage
	status: 'entwurf' | 'laeuft' | 'widersprochen' | 'vollzogen' | 'verfallen' | 'zurueckgezogen';
	erledigt?: string; // JJJJ-MM-TT
	/** Bei 'widersprochen': Sperre vorzeitig aufgehoben am. */
	sperreAufgehoben?: string;
};
```

**Reine Regeln (`lib/verwaltung/uebergabe.ts`):**

```ts
export const ENTWURF_TAGE = 7;
export const FRIST_TAGE = 14;
export const SPERRE_TAGE = 90;
/** Ein Entwurf verfällt, wenn stichtag >= gestellt + 7 Tage. */
export function entwurfVerfallen(a: Uebergabeantrag, stichtag: string): boolean;
/** Tag des Vollzugs: bestaetigt + 14 Tage. */
export function vollzugAm(a: Uebergabeantrag): string;
/** Läuft und stichtag >= vollzugAm. */
export function vollzugFaellig(a: Uebergabeantrag, stichtag: string): boolean;
/** Benachrichtigungstage 1, 7, 13: bestaetigt + 0, + 6, + 12 Tage. */
export function benachrichtigungen(a: Uebergabeantrag): string[];
/** Ist das Paar {x, y} (Reihenfolge egal) gesperrt? Gesperrt, wenn ein widersprochener Antrag
 *  dieses Paars mit erledigt + 90 Tage > stichtag existiert und die Sperre nicht aufgehoben ist. */
export function paarGesperrtBis(antraege: readonly Uebergabeantrag[], x: string, y: string, stichtag: string): string | null;
/** Offen = 'entwurf' oder 'laeuft'. */
export function offenerAntrag(antraege: readonly Uebergabeantrag[]): Uebergabeantrag | undefined;
```

Grenz-Tests: genau am Tag +7, +14 und +90 sowie einen Tag davor.

**Aktionen (`lib/demo/uebergabeAktionen.svelte.ts`).** Alle prüfen `demo.rolle === 'leitung'` und die Stufe. Bei falscher Rolle `false`/`null`, ohne Änderung, ohne Protokoll.

```ts
/** Verantwortliche (nicht Admin): stellt Antrag für zielId (stufe 'verantwortlich'). Kein offener Antrag erlaubt. */
export function uebergabeBeantragen(zielId: string, stichtag: string): string | null;
/** Andere Verantwortliche als vonId bestätigt einen Entwurf. Gesperrtes Paar → false. Startet die Frist. */
export function uebergabeBestaetigen(id: string, stichtag: string): boolean;
/** Antragstellerin oder Bestätigerin ziehen zurück (entwurf oder laeuft). */
export function uebergabeZurueckziehen(id: string, stichtag: string): boolean;
/** Jeder Admin widerspricht einem laufenden Antrag. Startet die 90-Tage-Sperre. */
export function uebergabeWidersprechen(id: string, stichtag: string): boolean;
/** Admin hebt die Sperre auf; mitRolleNehmen: beide Antragstellenden werden GL (vorher protokolliert). */
export function sperreAufheben(id: string, mitRolleNehmen: boolean, stichtag: string): boolean;
/**
 * Ohne Rollenprüfung, idempotent, beim Laden des Leitungsraums aufgerufen:
 * verfallene Entwürfe → 'verfallen'; fällige laufende → Zielperson wird Admin
 * (nur wenn sie noch existiert und noch 'verantwortlich' ist, sonst 'verfallen'),
 * protokolliert mit { alsSystem: true }. Gibt die Anzahl der Änderungen zurück.
 */
export function uebergabenPruefen(stichtag: string): number;
/** Ursprungs-Admin stuft einen anderen Admin (nicht ursprung) zur Verantwortlichen herab. */
export function adminHerabstufen(personId: string): boolean;
/** Ursprungs-Admin gibt ursprung an einen anderen Admin weiter; bestaetigungName muss exakt dessen Name sein. */
export function ursprungWeitergeben(personId: string, bestaetigungName: string): boolean;
```

Zusätzliche Regeln:
- `rolleNehmen` und `stufeSetzen` bleiben für Admins gesperrt. Admins werden nur über `adminHerabstufen` geändert.
- Wird eine Person entfernt (`rolleNehmen`) oder herabgestuft, die Ziel, Antragstellerin oder Bestätigerin eines offenen Antrags ist, wird der Antrag `zurueckgezogen` (protokolliert). Anders kann eine Person nicht über einen alten Antrag Admin werden.

**Oberfläche:**
- **Verwaltung → Anfragen:** Abschnitt „Admin-Übergabe“ (`UebergabeVerwalten.svelte`).
  - **Verantwortliche ohne offenen Antrag:** Erklärung und „Übergabe beantragen…“. Ein Dialog wählt die Zielperson aus den Verantwortlichen.
  - **Offener Antrag:** Status als Zeitleiste der Schritte (gestellt, bestätigt, Benachrichtigungen 1/7/13 mit Mail-Hinweis, Vollzug am). Dazu „Bestätigen“ (nur andere Verantwortliche), „Zurückziehen“ (Rückfrage) bzw. für Admins „Widersprechen“.
  - **Sperre:** Text aus den Global Constraints. Beim Admin „Sperre aufheben…“ mit dem Kontrollkästchen „Beiden die Rolle Verantwortliche nehmen“.
  - Offene Anträge zählen in „Anfragen ({n})“.
- **Leitungsraum oben:** `UebergabeHinweis.svelte` für Admins, solange ein Antrag läuft. Gut sichtbar, `role="alert"` nur einmal beim Erscheinen, nicht bei jedem Rendern. Text aus den Global Constraints, Knopf „Widersprechen“.
- **„Bitte erledigen“:**
  - Admins sehen den laufenden Antrag.
  - Verantwortliche außer der Antragstellerin sehen einen Entwurf zum Bestätigen.
- **`uebergabenPruefen(heute)`** einmal beim Laden des Leitungs-Layouts (`routes/leitung/+layout.svelte`) aufrufen, in `onMount` bzw. ganz in `untrack(...)`. Ein normaler `$effect` würde sich selbst wieder auslösen, weil die Funktion `demo.uebergaben` und `demo.personen` liest und schreibt. Sie hat absichtlich **keine Rollenprüfung**: Sie ist der Ersatz für einen zeitgesteuerten Systemjob und wird nur hier aufgerufen. Im Code-Kommentar begründen.
- **Leitung, ⋯ der Person:**
  - Nur für den Ursprungs-Admin, nur bei anderen Admins: „Zur Verantwortlichen herabstufen…“ (Rückfrage, Art `gefahr`) und „Ursprungs-Rolle weitergeben…“ (Name abtippen, `pruefen`).
  - In der Liste ist der Ursprungs-Admin mit „Ursprungs-Admin“ und einem ⓘ gekennzeichnet, das in einem Satz erklärt, was das heißt.

**Tests:**
- Server-Tests:
  - jede Aktion mit falscher Rolle
  - alle Grenzen
  - Sperre in beiden Reihenfolgen des Paars
  - kein zweiter offener Antrag
  - Vollzug macht Admin ohne `ursprung` und entfernt Einschränkung und Einteilungen
  - Vollzug bei inzwischen herabgestufter Zielperson → `'verfallen'`
  - `uebergabenPruefen` zweimal → zweites Mal 0
  - Systemeintrag im Protokoll
  - Ursprung weitergeben mit falschem Namen → false
  - Herabstufen des Ursprungs-Admins → false
- Client-Test: Hinweis beim Admin und Widersprechen.
- Client-Komponententests (dort ist `demo` direkt setzbar): Vollzug nach Fristablauf (Antrag mit früherem `bestaetigt` setzen, Leitungsraum laden → Zielperson ist Admin, Systemeintrag), Ursprung weitergeben (Name abtippen), Admin herabstufen.
- E2E `src/routes/uebergabe.e2e.ts`, nur was am selben Tag geht: Theresa beantragt für Veronika → Kontowechsel zu Veronika, sie bestätigt → Johanna sieht den Hinweis und widerspricht → Theresa sieht die Sperre → Johanna hebt die Sperre auf.
- 390 px: kein seitliches Scrollen.

- [x] Step 1: Branch prüfen, Modell, `uebergabe.ts` mit Tests (testgetrieben).
- [x] Step 2: Aktionen mit Tests, `alsSystem` in `protokollieren`, Protokoll-Sätze, Startperson und Konto Veronika, Zähler anpassen. **Commit** (Logik grün), falls das Limit abbricht.
- [x] Step 3: Oberfläche (inkl. Knopf Veronika) und Client-Tests. **Commit.**
- [x] Step 4: E2E-Datei und die betroffenen bestehenden E2E-Dateien (verwaltung, leitung) einzeln laufen lassen.
- [x] Step 5: Sichtprüfung in Brave (PC) und mit Playwright bei 390 px, Screenshots in den SDD-Ordner.
- [x] Step 6: check, lint, server, betroffene Client-Specs grün, Commit(s).

### Task 2: Doku (Controller)

- STAND §0:
  - Paket 7 erledigt, Controller-Entscheidungen zum Bestätigen.
  - „Gruppen und Kinder verwalten“ ist fertig.
  - Nächster Schritt: „GL zugleich Elternteil“.
- Prüfliste: neu V27 (Admin-Übergabe: Frist, Sperre, Vollzug ohne Admin-Zustimmung, Mail-Benachrichtigung im Backend).

---

## Zustandsketten (für das gemeinsame Review)

| # | Kette | Erwartung |
|---|---|---|
| 1 | Entwurf → 7 Tage ohne Bestätigung → Laden | `verfallen`, protokolliert als System, neuer Antrag möglich |
| 2 | Entwurf → Antragstellerin bestätigt selbst | false |
| 3 | Läuft → Admin widerspricht → dasselbe Paar (auch umgekehrt) | Beantragen bleibt erlaubt; Bestätigen durch den gesperrten Partner → false, Sperrtext sichtbar; ein anderes Paar darf bestätigen |
| 4 | Widersprochen → Sperre aufgehoben mit Rolle nehmen | beide GL, Einträge `rolle`/`stufe` vor Änderung protokolliert, kein offener Antrag hängt an ihnen |
| 5 | Läuft → Zielperson wird von Admin zur GL zurückgestuft → Frist um | `zurueckgezogen` (beim Zurückstufen, siehe „Zusätzliche Regeln“), niemand wird Admin |
| 6 | Läuft → Antragstellerin verliert Rolle | Antrag `zurueckgezogen` |
| 7 | Vollzogen → neuer Admin ist eingeschränkt/eingeteilt gewesen | Einschränkung und Einteilungen weg |
| 8 | Neuer Admin versucht Ursprungs-Admin herabzustufen / Ursprung weiterzugeben | false |
| 9 | Ursprung weitergegeben → alter Ursprungs-Admin | normaler Admin, kann von der neuen Ursprungs-Person herabgestuft werden; genau eine Person mit `ursprung` |
| 10 | `uebergabenPruefen` mehrfach / durch Eltern-Konto ausgelöst | idempotent; wird nur im Leitungs-Layout aufgerufen |
| 11 | Läuft → Admin öffnet Leitungsraum | Hinweis oben + „Bitte erledigen“, `role="alert"` nicht bei jedem Rendern |
| 12 | Herabgestufter Admin hat offene Seite /leitung/verwaltung/protokoll offen | Archiv-Teil weg (Paket 6 `admin` reaktiv) |
