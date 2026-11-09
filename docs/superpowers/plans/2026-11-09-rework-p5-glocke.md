# Rework P5 – Glocke: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Links neben dem Profilbild steht eine Glocke. Sie zeigt mit einem dezenten Punkt, dass es Ungelesenes gibt, und öffnet eine Liste mit Meldungen über Neues und neu hinzugekommene Aufgaben, am PC als Panel, am Handy als Bottom Sheet. Gelesen gilt je Benutzerkonto.

**Architecture:**

- Reine Logik in `lib/meldungen.ts` (Typen, Zusammenführen, 30-Tage-Grenze, Sortierung, relative Zeit, Arten).
- Zustand in `lib/demo/zustand.svelte.ts`: `demo.meldungen` (gespeicherte Meldungen) und `demo.gelesenJe` (gelesen je Benutzerkennung). Das globale `demo.gelesen` entfällt (Audit R3).
- Die „Bitte erledigen“-Listen der Startseite und des Leitungsraums wandern aus den Routen in `lib/demo/aufgabenJetzt.svelte.ts`, damit Startseite, Leitungsraum und Glocke dieselbe Quelle nutzen.
- Live-Meldungen entstehen in den bestehenden Aktionen über einen Helfer `melden()` in `lib/demo/meldungenAktionen.svelte.ts`.
- `Glocke.svelte` (Knopf, Panel, Sheet) sitzt in `Kopfleiste.svelte` links neben `ProfilMenue`.

**Tech Stack:** SvelteKit 2 und Svelte 5 (Runen), TypeScript, vitest (`*.spec.ts` Node, `*.svelte.spec.ts` Browser mit `vitest-browser-svelte`), Playwright (`*.e2e.ts`, Hilfen in `lib/e2e-hilfen.ts`), Lucide-Icons über `lib/icons.ts`.

**Spezifikation (verbindlich):** `docs/superpowers/specs/2026-11-09-rework-p5-glocke-design.md`

## Global Constraints

- **Texte:** alle UI-Texte auf Deutsch. Überschrift „Benachrichtigungen“, Knopf „Alle als gelesen markieren“, Chips „Alle“ und „Ungelesen“, Auswahlfeld „Art“ mit „Alle Arten“, Leerzustände „Gerade nichts Neues.“ und „Alles gelesen.“. „wird protokolliert“ steht nirgends.
- **Glocke:** nur ein Punkt, keine Zahl. `aria-label` genau „Benachrichtigungen“ bzw. „Benachrichtigungen, ungelesene vorhanden“.
- **Keine Zähler an Navigationspunkten** (R5), weder in Seitenleiste, unterer Leiste noch Menüseite.
- **Aufbewahrung:** Meldungen älter als 30 Tage (bezogen auf `jetzt`) erscheinen nicht.
- **Daten:** keine Gesundheits-, Allergie- oder Notfalldaten in Meldungstexten. Kinder nur mit Vornamen, nur gegenüber der eigenen Familie bzw. der zuständigen Leitung. Wer eine Aktion auslöst, bekommt keine Meldung darüber.
- **Datum:** Vorbereitete Meldungen relativ zum echten Datum anlegen. Jeder Stichtag vom 13.10. bis 12.12. muss in Unit- und E2E-Tests passen (R6). In Unit-Tests `heute`/`jetzt` als Parameter übergeben, nie `new Date()` in reiner Logik.
- **Icons und Klickziele:** nur `Icon` aus `lib/icons.ts`, keine Emoji/Unicode-Icons (`icons.spec.ts` bleibt grün). Jede Art hat ein eigenes Icon, keins doppelt in der Liste. Klickziele mindestens 44 × 44 px. Kein `transform` bei `:hover`/`:active`. Sheet-Animation nur auf dem Panel und nicht bei `prefers-reduced-motion`.
- **Breakpoint:** unter 960 px Handy (Bottom Sheet), ab 960 px PC (Panel). Pro Breite rendert nur die zuständige Instanz Panel bzw. Sheet (Lehre aus P4, Prop `fuer` wie bei `ProfilMenue`).
- **Lehren aus dem P4-Review gelten:** zweiter Klick auf den Knopf schließt (Zustand beim `pointerdown` merken), ein Link zur aktuellen Seite schließt, Routenwechsel schließt, Esc schließt und gibt den Fokus an den Knopf zurück.
- **Rechte:** Empfänger nach denselben Regeln wie die Sichtbarkeit (`termineFuer`, `infoSichtFuer`, Leitungsraum-Regeln). Bestehende Rechteprüfungen (`glRechtFehlt` usw.) bleiben unverändert und laufen vor dem Melden.
- **Tests:**
  - Lokal nur die betroffenen Playwright-Dateien einzeln laufen lassen (RAM), den vollen Lauf macht CI.
  - Ist Port 4173 belegt, eine eigene Config auf 4174 nehmen und danach löschen.
- **Commits:**
  - Commit je Task, nur explizite Pfade stagen. Die Nachricht endet mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Vor jedem Commit in `apps/web`: `npx prettier --write <Dateien>`, `npm run check`, `npm run lint`, die betroffenen vitest-Specs.

## Dateiübersicht

| Datei | Aufgabe |
|---|---|
| `src/lib/meldungen.ts` (neu) | Typen `MeldungsArt`, `Meldung`, reine Funktionen |
| `src/lib/meldungen.spec.ts` (neu) | Unit-Tests der Logik |
| `src/lib/demo/zustand.svelte.ts` | `meldungen`, `gelesenJe`, Startdaten; `demo.gelesen` entfällt; `infoGelesen` je Kennung |
| `src/lib/demo/meldungenStart.ts` (neu) | vorbereitete Meldungen relativ zum Datum |
| `src/lib/demo/kennung.svelte.ts` (neu) | `meineKennung()`, `meineKennungen()` |
| `src/lib/demo/aufgabenJetzt.svelte.ts` (neu) | `startAufgaben(heute)`, `leitungsraumAufgaben(heute)` aus den Routen ausgelagert |
| `src/routes/+page.svelte`, `src/routes/leitung/+page.svelte` | nutzen `aufgabenJetzt` |
| `src/lib/demo/meldungenAktionen.svelte.ts` (neu) | `melden()`, `meldungenEntfernen()`, `meineMeldungen()`, `meldungGelesen()`, `alleGelesen()`, Empfänger-Helfer |
| bestehende Aktionen (`zustand.svelte.ts`, `minisAktionen.svelte.ts`, `verwaltungAktionen.svelte.ts`) | rufen `melden()` |
| `src/lib/components/Glocke.svelte` (neu) | Knopf, PC-Panel, Handy-Sheet |
| `src/lib/components/Kopfleiste.svelte` | Glocke links neben `ProfilMenue` |
| `src/lib/components/ProfilMenue.svelte` | schließt, wenn die Glocke öffnet (und umgekehrt) |
| `src/lib/shell/ueberlagerung.svelte.ts` (neu) | gemeinsamer Zustand „welches Overlay ist offen“ |
| `src/lib/icons.ts` | `bell` und Art-Icons |
| `src/routes/glocke.e2e.ts` (neu) | E2E |
| `docs/datenschutz-pruefliste.md` | Eintrag Glocke |

---

### Task 1: Logik und Zustand – `meldungen.ts`, Gelesen je Konto

**Files:**
- Create: `apps/web/src/lib/meldungen.ts`, `apps/web/src/lib/meldungen.spec.ts`, `apps/web/src/lib/demo/meldungenStart.ts`, `apps/web/src/lib/demo/kennung.svelte.ts`
- Modify: `apps/web/src/lib/demo/zustand.svelte.ts` (Feld `gelesen` Zeile ~165, `infoGelesen` Zeile ~564), alle Stellen, die `demo.gelesen` lesen (`grep -rn "demo.gelesen" src`), `apps/web/src/lib/demo/zustand.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  // lib/meldungen.ts
  export type MeldungsArt = 'aufgabe' | 'info' | 'termin' | 'minis' | 'anfrage';
  export type Meldung = {
  	id: string;      // stabil
  	art: MeldungsArt;
  	text: string;
  	pfad: string;    // App-Pfad ohne Basis, z. B. '/infos#i-3'
  	zeit: string;    // ISO
  };
  export type GespeicherteMeldung = Meldung & { an: string[]; von?: string };
  export const AUFBEWAHRUNG_TAGE = 30;
  export const artReihenfolge: MeldungsArt[]; // ['aufgabe','info','termin','minis','anfrage']
  export function zusammenfuehren(gespeichert: GespeicherteMeldung[], abgeleitet: Meldung[], kennungen: string[], jetzt: Date): Meldung[];
  export function istUngelesen(m: Meldung, gelesen: string[]): boolean;
  export function hatUngelesene(liste: Meldung[], gelesen: string[]): boolean;
  export function artenFuer(liste: Meldung[]): MeldungsArt[];       // in artReihenfolge, nur vorkommende
  export function filtern(liste: Meldung[], gelesen: string[], nurUngelesen: boolean, art: MeldungsArt | null): Meldung[];
  export function relativeZeit(zeit: string, jetzt: Date): string; // 'gerade eben' | 'vor 5 Min.' | 'vor 2 Std.' | 'gestern' | 'Mo., 3. Nov.'
  export function aufgabeAlsMeldung(a: { id: string; text: string; pfad: string }, art: MeldungsArt, zeit: string): Meldung;
  // id = `aufgabe:${a.id}:${a.text}` — ändert sich der Text (z. B. Anzahl), gilt die Meldung als neu
  // lib/demo/kennung.svelte.ts
  export function meineKennung(): string;     // Leitung: demo.ichId, sonst demo.kontoId ?? 'gast'
  export function meineKennungen(): string[]; // Leitung: [ichId, elternKontoVon(ichId)?.id] ohne undefined; sonst [kontoId]
  // zustand
  demo.meldungen: GespeicherteMeldung[];
  demo.gelesenJe: Record<string, string[]>;   // Schlüssel = meineKennung()
  export function infoGelesen(infoId: string): void; // schreibt `info:${infoId}` in gelesenJe[meineKennung()]
  export function infoIstGelesen(infoId: string): boolean;
  ```

Regeln für `zusammenfuehren`: gespeicherte nur, wenn `an` eine der `kennungen` enthält und `von` nicht in `kennungen` steht; alles mit `zeit` älter als `jetzt − 30 Tage` fällt weg; Doppelte (gleiche `id`) nur einmal; neueste zuerst, bei gleicher Zeit Reihenfolge der Eingabe.

`relativeZeit`: < 1 Min. „gerade eben“, < 60 Min. „vor n Min.“, gleicher Kalendertag „vor n Std.“, Vortag „gestern“, sonst `formatTag` aus `lib/format.ts` (z. B. „Mo., 3. Nov.“). Zeitzone wie der Rest der App (lokal).

`demo.gelesen` entfällt: Die Infos-Seite und `infoAufgaben` bekommen die gelesenen Info-IDs über einen Helfer `gelesenInfos(): string[]` (aus `gelesenJe[meineKennung()]` die `info:`-Einträge ohne Präfix). `infoAufgaben` behält seine Signatur.

Vorbereitete Meldungen (`meldungenStart(heute: string): GespeicherteMeldung[]`): je Konto 2–3 Stück der Arten termin/minis/anfrage mit `zeit` 1–20 Tage vor `heute`, z. B.:
- an `k-familie-berger`: „Gruppenstunde der Füchse am {Tag} fällt aus“ (termin, Pfad `/kalender`); „Anmeldung zum Jungscharlager 2027 ist offen“ (termin, Pfad `/aktivitaeten`)
- an `k-sophie`: „Lena fragt, ob du den Dienst am {Tag} übernimmst“ (minis, `/minis`)
- an `p-katrin`: „Neue Anmeldung für die Füchse“ (anfrage, `/leitung/gruppe#aufnehmen`)
- an die Verantwortlichen und den Admin (Personen-IDs aus `demo.personen`/`konten`): „Gruppe Wichtel: Auflösung beantragt“ (anfrage, `/leitung/verwaltung#anfragen`)

Die Texte dürfen keine echten Abhängigkeiten zum Demo-Zustand vortäuschen, die es nicht gibt. Jede vorbereitete Meldung verlinkt eine existierende Seite.

- [ ] **Step 1: Failing tests schreiben** in `meldungen.spec.ts`: Filter nach Empfänger und `von`, 30-Tage-Grenze (genau 30 Tage bleibt, 30 Tage + 1 Min. fällt weg), Sortierung, Doppelte, `artenFuer` Reihenfolge, `filtern` (Ungelesen, Art, beides), `relativeZeit` alle Stufen mit festem `jetzt`, `aufgabeAlsMeldung` ID mit Text. In `zustand.spec.ts`: `infoGelesen` als Familie Berger, dann Kontowechsel zu Sophie → dort ungelesen (R3).
- [ ] **Step 2:** `npx vitest --run src/lib/meldungen.spec.ts src/lib/demo/zustand.spec.ts` → FAIL.
- [ ] **Step 3:** Umsetzen (Logik, Zustand, `kennung.svelte.ts`, Startmeldungen, Umbau `demo.gelesen`).
- [ ] **Step 4:** Tests grün, dazu `npx vitest --run src/lib src/routes` (alle bisherigen Info-Tests bleiben grün), `npm run check`, `npm run lint`.
- [ ] **Step 5:** Commit `feat(glocke): Meldungen-Logik, Gelesen je Konto (Rework P5)`.

---

### Task 2: Aufgaben-Quellen bündeln (reine Umstellung)

**Files:**
- Create: `apps/web/src/lib/demo/aufgabenJetzt.svelte.ts`
- Modify: `apps/web/src/routes/+page.svelte` (Zeilen ~39–74: Berechnung `aufgaben`), `apps/web/src/routes/leitung/+page.svelte` (Berechnung rund um `aufgaben({ … })`, Zeile ~100–190)
- Test: bestehende Specs der beiden Seiten und `startseite.e2e.ts`, `leitung.e2e.ts` müssen unverändert grün bleiben; neu `apps/web/src/lib/demo/aufgabenJetzt.svelte.spec.ts`

**Interfaces:**
- Consumes: `lib/aufgaben.ts` (`dienstAufgaben`, `infoAufgaben`, `kindAufgaben`), `lib/leitung.ts` (`aufgaben`), Task 1 `gelesenInfos()`
- Produces:
  ```ts
  /** „Bitte erledigen“ der Startseite (Eltern, Jugendliche, Mitglieder), mit dem Kinder-Filter `kindFilter` (demo.kind). */
  export function startAufgaben(heute: string, kindFilter?: string | null): import('#lib/aufgaben.ts').Aufgabe[];
  /** „Bitte erledigen“ des Leitungsraums für die angemeldete Leitungsperson. */
  export function leitungsraumAufgaben(heute: string): import('#lib/leitung.ts').Aufgabe[];
  ```

Ziel: Die Routen rufen nur noch diese Funktionen in einem `$derived` auf. Verhalten, Reihenfolge, IDs und Texte bleiben exakt gleich. Hilfsgrößen, die die Seite sonst noch anzeigt (z. B. Zähler für Karten), dürfen in der Route bleiben oder ebenfalls aus dem Modul exportiert werden; doppelte Berechnung vermeiden, wo die Route sie ohnehin braucht.

- [ ] **Step 1:** `aufgabenJetzt.svelte.spec.ts`: Familie Berger hat „Neue Info der Füchse lesen“ (sofern die Info im Zustand ist) und die Dienst-Aufgabe, Katrin im Leitungsraum hat die Anwesenheits-Aufgabe; Testdaten über den Demo-Zustand mit festem `heute` aufbauen, wie in bestehenden Specs (`zustand.spec.ts` als Vorbild für Zurücksetzen).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Auslagern, Routen umstellen.
- [ ] **Step 4:** `npx vitest --run src/lib src/routes`, `npm run check`, `npm run lint`; Playwright einzeln `startseite.e2e.ts` und `leitung.e2e.ts`.
- [ ] **Step 5:** Commit `refactor: Aufgaben von Startseite und Leitungsraum als gemeinsame Quelle (Rework P5)`.

---

### Task 3: Meldungen erzeugen und lesen – Aktionen

**Files:**
- Create: `apps/web/src/lib/demo/meldungenAktionen.svelte.ts`, `apps/web/src/lib/demo/meldungenAktionen.spec.ts`
- Modify: `apps/web/src/lib/demo/zustand.svelte.ts` (`terminAbsagen`, `terminLoeschen`, `anmeldungBestaetigen`, `anmeldungAblehnen`), `apps/web/src/lib/demo/minisAktionen.svelte.ts` (`tauschAnfragen`, `tauschZurueckziehen`), `apps/web/src/lib/demo/verwaltungAktionen.svelte.ts` (`loeschanfrageBestaetigen`, `loeschanfrageAblehnen`, `aufloesungBeantragen`)

**Interfaces:**
- Consumes: Task 1 (Typen, `zusammenfuehren`, `aufgabeAlsMeldung`, `meineKennungen`, `meineKennung`), Task 2 (`startAufgaben`, `leitungsraumAufgaben`)
- Produces:
  ```ts
  export function melden(m: Omit<GespeicherteMeldung, 'zeit' | 'von'> & { zeit?: string }): void; // setzt zeit=jetzt, von=meineKennungen()[0]; ohne Empfänger nichts
  export function meldungenEntfernen(praefix: string): void;  // z. B. `termin:${id}`
  export function meineMeldungen(jetzt?: Date): Meldung[];     // gespeicherte + abgeleitete der wirkenden Rolle
  export function meldungGelesen(id: string): void;
  export function alleGelesen(): void;                         // alle aktuell sichtbaren von meineMeldungen()
  export function gelesenListe(): string[];                    // gelesenJe[meineKennung()] ?? []
  // Empfänger-Helfer
  export function familienKennungenDerGruppe(gruppeId: string): string[]; // Eltern-Konten mit Kind in der Gruppe + Jugend/Mitglied-Konten der Gruppe
  export function kennungenFuerTermin(terminId: string): string[];       // wer den Termin sieht (Gruppe → familienKennungenDerGruppe; Pfarre → alle Familien-/Jugendkonten)
  ```

**Abgeleitet in `meineMeldungen`** (wirkende Rolle = `navRolle()`):
- Leitung: `leitungsraumAufgaben(heute)` → Art `aufgabe`; Ausnahme: Aufgaben mit Pfad unter `/leitung/verwaltung` oder `/leitung/gruppe#aufnehmen` → Art `anfrage`.
- Sonst: `startAufgaben(heute)`; Info-Aufgaben (ID beginnt mit dem Präfix aus `infoAufgaben`) werden **nicht** als Aufgabe, sondern als Art `info` mit ID `info:<infoId>`, Zeit = `info.zeit`, Pfad wie die Aufgabe gemeldet. So gilt „Info gelesen“ an beiden Orten (Task 1). Dienst-Aufgaben → Art `minis`. Übrige → `aufgabe`.
- Zeit der übrigen Aufgaben: Tagesbeginn von `heute` (lokal).

**Auslöser:**

| Aktion | ID | Art | Text | Pfad | an |
|---|---|---|---|---|---|
| `terminAbsagen(id)` | `termin:${id}:abgesagt` | termin | „{Titel} am {formatTag} fällt aus“ | `/kalender` | `kennungenFuerTermin(id)` |
| `absageZuruecknehmen`, `terminLoeschen` | – | – | `meldungenEntfernen('termin:'+id)` | – | – |
| `tauschAnfragen` | `tausch:${anfrageId}` | minis | „{Vorname} fragt, ob du den Dienst am {Tag} übernimmst“ | `/minis` | Konto des angefragten Minis (falls vorhanden), sonst die Eltern-Konten des Kindes |
| `tauschZurueckziehen` | – | – | `meldungenEntfernen('tausch:'+id)` | – | – |
| `anmeldungBestaetigen` | `anmeldung:${id}` | anfrage | „Anmeldung von {Vorname} bei den {Gruppe} bestätigt“ | `/meine-kinder` | anmeldendes Konto |
| `anmeldungAblehnen` | `anmeldung:${id}` | anfrage | „Anmeldung bei den {Gruppe} wurde nicht angenommen“ | `/meine-kinder` | anmeldendes Konto |
| `loeschanfrageBestaetigen` / `…Ablehnen` | `loeschung:${id}` | anfrage | „Deine Löschanfrage für {Vorname} wurde bestätigt/abgelehnt“ | `/meine-kinder` | antragstellendes Konto |
| `aufloesungBeantragen` | `aufloesung:${gruppeId}` | anfrage | „Auflösung der Gruppe {Gruppe} beantragt“ | `/leitung/verwaltung#anfragen` | Personen mit Bestätigungsrecht (wie `offeneAufloesungen` im Leitungsraum: Admins) |

Vor dem Umsetzen jede Zeile gegen den Code prüfen: Gibt es das Feld (z. B. `kontoId` an `demo.wartend`, Antragsteller an der Löschanfrage, Konto des Minis)? Fehlt ein Feld, die Zeile weglassen und im Bericht nennen, statt Daten zu erfinden. Pfade müssen existieren (`ls src/routes`). Die Meldung entsteht erst **nach** erfolgreicher Prüfung in der Aktion (Rückgabe `false`/`null` → keine Meldung).

- [ ] **Step 1:** `meldungenAktionen.spec.ts`: je Auslöser Empfänger und Text; abgelehnte Rechteprüfung → keine Meldung; Zurücknehmen/Löschen/Zurückziehen entfernt; Auslöser bekommt nichts (Katrin sagt Füchse-Termin ab und ist Elternteil von Ben → keine Meldung für sie); `meineMeldungen` als Berger/Sophie/Katrin/Admin; Info gelesen über `meldungGelesen('info:…')` → `infoIstGelesen` true; `alleGelesen` → `hatUngelesene` false; erledigte Aufgabe verschwindet.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Umsetzen.
- [ ] **Step 4:** `npx vitest --run src/lib src/routes`, `npm run check`, `npm run lint`.
- [ ] **Step 5:** Commit `feat(glocke): Live-Meldungen aus den Aktionen (Rework P5)`.

---

### Task 4: Glocke und Panel

**Files:**
- Create: `apps/web/src/lib/components/Glocke.svelte`, `apps/web/src/lib/components/glocke.svelte.spec.ts`, `apps/web/src/lib/shell/ueberlagerung.svelte.ts`
- Modify: `apps/web/src/lib/components/Kopfleiste.svelte`, `apps/web/src/lib/components/ProfilMenue.svelte`, `apps/web/src/lib/icons.ts` (+ `docs/quellen/README.md` Icon-Vermerk)

**Interfaces:**
- Consumes: Task 3 (`meineMeldungen`, `meldungGelesen`, `alleGelesen`, `gelesenListe`), Task 1 (`filtern`, `artenFuer`, `hatUngelesene`, `istUngelesen`, `relativeZeit`)
- Produces:
  ```ts
  // lib/shell/ueberlagerung.svelte.ts
  export const ueberlagerung: { offen: 'glocke' | 'profil' | null };
  // Glocke.svelte props
  let { fuer }: { fuer?: 'pc' | 'handy' } = $props();
  ```

Aufbau nach Spez. §2–§3:
- Knopf 44 px mit `bell`, Punkt bei `hatUngelesene`, `aria-label`, `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`.
- **PC:** `div role="dialog" aria-labelledby` (Überschrift `h2` mit `tabindex="-1"`, Fokus beim Öffnen), nicht modal, Breite 380 px, rechtsbündig. Schließen: Esc (Fokus zurück), Klick daneben (`pointerdown` außerhalb), zweiter Knopf-Klick (Zustand beim `pointerdown` merken), Fokus verlässt das Panel, Routenwechsel, Klick auf einen Eintrag.
- **Handy:** `<dialog>` als Bottom Sheet. Gleiche Optik und Mechanik wie in `ProfilMenue.svelte` (Griff, 85 dvh, sichere Zone, Wischen ab 80 px, Hintergrund, `cancel`/`close`). Wenn sich das sauber trennen lässt, die Sheet-Hülle in eine gemeinsame Komponente `BottomSheet.svelte` auslagern und in beiden nutzen (mit Komponententest); sonst den Aufbau übernehmen und im Bericht nennen.
- Inhalt: Kopf (Überschrift + „Alle als gelesen markieren“, deaktiviert ohne Ungelesenes), Filterzeile (Umschalter „Alle“/„Ungelesen“ mit `aria-pressed` und 44 px wie die bestehenden FilterChips, daneben `<select>` „Art“ nur bei mehr als einer Art), Liste `<ul>` mit Links. Zeile: Art-Icon (`aria-hidden`), Text, Zeit; ungelesen: Punkt + `font-weight: 700` + versteckter Text „ungelesen: “. Klick: `meldungGelesen(id)`, schließen, navigieren (normaler Link mit `resolve`).
- `ueberlagerung.offen`: Glocke setzt `'glocke'` beim Öffnen; ein `$effect` schließt, wenn ein anderer Wert gesetzt wird. `ProfilMenue` bekommt dasselbe (`'profil'`).
- Kopfleiste: `<Glocke fuer={…} />` direkt vor `<ProfilMenue … />`, Abstand wie zwischen anderen Icon-Knöpfen.
- Icons: `bell` und je Art eins (Vorschlag: aufgabe `list-checks`, info `megaphone`, termin `calendar-x` oder `calendar`, minis das Minis-Icon aus P3, anfrage `inbox`); keine Dublette innerhalb der Glocke, und `bell` nicht anderswo in der Navigation.

- [ ] **Step 1:** `glocke.svelte.spec.ts` (Mocks wie in `profil-menue.svelte.spec.ts`): Punkt und `aria-label` mit/ohne Ungelesenes; Öffnen fokussiert die Überschrift; Esc → zu, Fokus auf Knopf; zweiter Klick schließt; Klick daneben schließt; Filter „Ungelesen“ zeigt nur Ungelesene und den Leerzustand „Alles gelesen.“; Art-Auswahl fehlt bei nur einer Art; „Alle als gelesen“ entfernt Punkte und deaktiviert sich; Klick auf Eintrag markiert gelesen und schließt; Handy (`fuer="handy"`, schmaler Viewport) öffnet `<dialog>`; Glocke öffnen schließt ein offenes Profilmenü und umgekehrt; leer → „Gerade nichts Neues.“.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Umsetzen.
- [ ] **Step 4:** `npx vitest --run src/lib src/routes`, `npm run check`, `npm run lint`; Playwright einzeln `profilmenue.e2e.ts`, `shell.e2e.ts`, `rahmen.e2e.ts` (Tab-Reihenfolge ändert sich: … Testdaten → Glocke → Profilbild …; bestehende Erwartungen anpassen).
- [ ] **Step 5:** Commit `feat(glocke): Glocke mit Panel und Bottom Sheet (Rework P5)`.

---

### Task 5: E2E, Prüfliste

**Files:**
- Create: `apps/web/src/routes/glocke.e2e.ts`
- Modify: `apps/web/src/lib/e2e-hilfen.ts` (Hilfen `glocke(page)`, `glockeOeffnen(page)`), `apps/web/src/routes/bereiche.e2e.ts` falls nötig, `docs/datenschutz-pruefliste.md`

E2E-Fälle (Handy und PC, wie die Projekte in `playwright.config.ts`):
1. Leitung (Katrin) schickt eine Info an die Füchse (über die bestehende Oberfläche, wie in vorhandenen Info-E2E-Tests). Ansicht wechseln zu Familie Berger → Glocke hat „ungelesene vorhanden“. Glocke öffnen → Eintrag mit dem Betreff, Klick → Infos-Seite mit der Info, Glocke-Liste zeigt den Eintrag nicht mehr als ungelesen.
2. „Alle als gelesen markieren“ → `aria-label` „Benachrichtigungen“.
3. Kontowechsel zu Sophie → Gelesen-Stand von Familie Berger gilt dort nicht (Sophie hat eigene Ungelesene).
4. Katrin sagt einen eigenen Termin ab (bestehender Weg) → Familie Berger sieht „… fällt aus“; Katrin selbst bekommt keine solche Meldung.
5. Filter: „Ungelesen“ und Art-Auswahl schränken ein.
6. Kein Navigationspunkt (Seitenleiste, untere Leiste, `/mehr`) enthält eine Zahl als Badge (R5): Prüfung, dass die Navigationslinks keine Ziffern-Badges haben.
7. 390 px: Sheet sichtbar, `scrollWidth` 390.

Prüfliste, Abschnitt „Kommunikation“, neue Zeile K6:
`| K6 | Benachrichtigungen (Glocke) | Zentrale Liste je Konto mit Meldungen über Neues (Infos, Terminabsagen, Tausch, Anfragen) und offenen Aufgaben. Texte nur mit Vornamen, ohne Gesundheitsdaten, mit Link statt Inhalt. Gelesen-Stand je Konto. Meldungen verschwinden nach 30 Tagen. Keine Push- oder Mail-Benachrichtigung in der Testversion. (Rework P5) | Reichen 30 Tage? Braucht es Push/Mail im Echtbetrieb, und mit welcher Einwilligung? |`

- [ ] **Step 1:** E2E schreiben, einzeln laufen lassen (eigene Config 4174 bei belegtem Port), bis grün.
- [ ] **Step 2:** Prüfliste ergänzen.
- [ ] **Step 3:** `npx vitest --run` gesamt, `npm run check`, `npm run lint`; Playwright einzeln: glocke, profilmenue, shell, rahmen, startseite, leitung, bereiche.
- [ ] **Step 4:** Commit `test(glocke): E2E und Datenschutz-Prüfliste (Rework P5)`.

## Nach den Tasks (Controller)

- Ein Gesamt-Review (Opus) mit Zustandsketten-Tabelle für Glocke/Panel/Sheet und die Wechselwirkung mit dem Profilmenü.
- Sichtung in Brave (PC) und mit Playwright bei 390 px.
- `docs/STAND.md` §0 nachziehen, PR, CI, Squash-Merge.
