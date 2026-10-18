# Gruppen und Kinder verwalten · Paket 3: Gruppe verwalten

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die GL verwaltet ihre Gruppe selbst (Spez. §2, §4.1). Dazu gehört:
- **Kinder aufnehmen:**
  - Kind anlegen, mit persönlichem Einladungs-Link für die Eltern.
  - Gruppen-Code mit 14 Tagen Gültigkeit erzeugen, damit Eltern ihr Kind selbst anmelden.
  - Wartende Anmeldungen bestätigen oder ablehnen.
- **Kinder wechseln oder herausnehmen:**
  - Gruppenwechsel vorschlagen. Die GL der neuen Gruppe nimmt an oder lehnt ab.
  - Ein Kind aus der Gruppe nehmen.
  - Ein Kind als „nicht mehr dabei“ melden. Es wird dann gesperrt und es entsteht eine Löschanfrage.
- **Gruppe und Jahr:**
  - Gruppe bearbeiten: Name, Symbol, Altersbereich.
  - Jahreswechsel: Die App schlägt Wechsel für Kinder vor, die aus dem Altersbereich herauswachsen.
- **„Nicht zugeordnet“:** Für Verantwortliche und Admin gibt es eine Liste der Kinder ohne Gruppe. Das ist keine eigene Gruppe.
- **Gruppen-IDs zur Laufzeit:** Kalender und Infos arbeiten mit beliebigen Gruppen-IDs, nicht mehr nur mit Füchse und Wichtel.

**Nicht in Paket 3:**
- **Paket 4:** Die Eltern-Seite (Code eingeben, Einladung einlösen).
- **Paket 5:** Gruppen anlegen oder auflösen, Löschanfragen bearbeiten, Papierkorb.

In der Testversion werden wartende Anmeldungen und Wechselanfragen als Startdaten mitgeliefert, damit man alles ausprobieren kann.

**Architecture:**
- Reine Regeln (Gültigkeit, Jahreswechsel, Nicht zugeordnet) stehen in `src/lib/verwaltung/gruppen.ts`.
- Aktionen mit Protokoll stehen in `src/lib/demo/zustand.svelte.ts`.
- Gruppennamen für Kalender, Infos und Startseite kommen aus `src/lib/demo/gruppenNamen.svelte.ts`. Für Jungschar-Gruppen liest es `demo.gruppen`, für Minis, Pfarre und Aktion feste Namen.
- Die Oberfläche hängt an der bestehenden Seite `/leitung/gruppe`. Es gibt keinen neuen Menüpunkt.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright (`handy`, `pc`).

## Global Constraints

- Spezifikation: `docs/superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md` §2 (Gruppen), §4.1 (zwei Wege in die App), §5 (Sperren).
- **„Nicht zugeordnet“ ist keine Gruppe** (Wunsch 18.10.). Gemeint ist eine Liste aktiver Kinder ohne Gruppe, sichtbar nur für Verantwortliche und Admin. Wer Kinder ohne feste Gruppe irgendwo dabei haben will, legt selbst eine Gruppe an (Paket 5).
- **Nichts wird automatisch gelöscht.** „Nicht mehr dabei“ sperrt das Kind für die GL und erzeugt eine Löschanfrage. Bestätigt wird erst in Paket 5.
- **Gruppen-Code und Einladungs-Link gelten 14 Tage.** Den Code erzeugen und versenden nur die GL der Gruppe, sowie Verantwortliche und Admin. Ein neuer Code ersetzt den alten sofort.
- **Wechsel:** Die alte GL schlägt vor, die neue GL nimmt an oder lehnt ab. Erst nach dem Annehmen sieht die neue Gruppe das Kind. Nach 14 Tagen ohne Antwort erinnert die App die neue GL in „Bitte erledigen“.
- **Jahreswechsel:** Erinnerung im **September und Oktober** (Beginn des Jungscharjahrs). Die Ansicht selbst ist jederzeit über die Gruppenseite erreichbar.
- Nur Fantasiedaten. Oberflächentexte Deutsch, echte Umlaute, Gendern mit `*`. Kein Mailversand, Links und Codes sind nur simuliert und zum Kopieren gedacht.
- „wird protokolliert“ steht nirgends in der Oberfläche. Protokolliert wird jede Aktion dieses Pakets.
- Navigation schlank: kein neuer Menüpunkt.
- **Design:**
  - Bestehende Tokens, keine `transform`-Hover- oder Active-Effekte.
  - Touch-Ziele mindestens 44 px. Bei 390 px kein seitliches Scrollen.
  - Dialoge mit `Bestaetigung.svelte` (`pruefen` für Validierung). Meldungen mit `melden`.
- Zeitregeln sind rein und bekommen den `stichtag` als Parameter. In Komponenten kommt er aus `demoStichtag(tagSchluessel(new Date()))`.
- Importe in Komponenten mit `#lib/...` und Endung, in `src/lib` relativ ohne Endung. In `zustand.svelte.ts` nicht `auswahl.svelte.ts` importieren, sonst entsteht ein Kreis-Import.
- **E2E:**
  - `test`/`expect` aus `../lib/e2e-hilfen`.
  - Für die Leitung `alsLeitung(page)`. Für Sarah: `kontoWechseln(page, /Sarah/)`, für den Admin: `alsAnsicht(page, /^Admin/)`.
  - Nach dem Wechsel nur in der App navigieren. Wo Namen überlappen können, `exact: true`.
- **RAM ist knapp:** lokal nur die betroffenen Playwright-Dateien laufen lassen, den vollen Lauf macht CI.
- **Git:**
  - Branch `feat/gruppe-verwalten` (schon angelegt). Nur explizite Pfade stagen, `git show --stat HEAD`.
  - Commit-Nachrichten enden mit:
    ```
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_01C8xC1Xza2FRz4CiM1F1Z84
    ```

Alle Befehle laufen in `apps/web`.

---

### Task 1: Gruppen-IDs zur Laufzeit und dynamische Namen

**Files:**
- Modify: `src/lib/demo/termine.ts` (`Gruppe` öffnen, `gruppenNamen`/`gruppenMarke` als Sondernamen)
- Create: `src/lib/demo/gruppenNamen.svelte.ts` (`gruppenName(id)`, `gruppenMarke(id)`)
- Create: `src/lib/demo/gruppenNamen.spec.ts`
- Modify: alle Leser von `gruppenNamen[...]`/`gruppenMarke[...]`:
  - `src/lib/aufgaben.ts`
  - `src/lib/demo/familie.ts`
  - `src/lib/components/TerminZeile.svelte`
  - `src/routes/+page.svelte`
  - `src/routes/mehr/infos/+page.svelte`
  - `src/routes/kalender/+page.svelte`
- Modify: Casts `as Gruppe`/`as GruppenInfo['gruppe']` entfernen (`TerminePlanen.svelte`, `InfosSchicken.svelte`), `src/lib/demo/infos.ts` (`gruppe: string`)

**Interfaces:**
- `termine.ts`:

```ts
export type Sondergruppe = 'minis' | 'pfarre' | 'aktion';
/** Jungschar-Gruppen-ID (aus demo.gruppen) oder eine Sondergruppe. */
export type Gruppe = string;
export const sondergruppen: Record<Sondergruppe, { name: string; marke: string }> = {
	minis: { name: 'Minis', marke: 'Minis' },
	pfarre: { name: 'Pfarre', marke: 'Pfarre' },
	aktion: { name: 'Aktionen', marke: 'Aktion' }
};
```

  Die alten `gruppenNamen`/`gruppenMarke`-Records entfallen.
- `gruppenNamen.svelte.ts`:

```ts
import { sondergruppen, type Gruppe, type Sondergruppe } from './termine';
import { demo } from './zustand.svelte';

/** „Füchse“, „Minis“, … Unbekannte IDs geben die ID zurück. */
export function gruppenName(id: Gruppe): string {
	if (id in sondergruppen) return sondergruppen[id as Sondergruppe].name;
	return demo.gruppen.find((g) => g.id === id)?.name ?? id;
}

/** Marke an Terminen: „Gruppe Füchse“, aber „Minis“, „Pfarre“, „Aktion“. */
export function gruppenMarke(id: Gruppe): string {
	if (id in sondergruppen) return sondergruppen[id as Sondergruppe].marke;
	return `Gruppe ${gruppenName(id)}`;
}
```

- Reine Module (`aufgaben.ts`, `familie.ts`) bekommen den Namen per Parameter oder importieren `gruppenName` (die Datei `.svelte.ts` ist in Vitest-`server` lauffähig, wie `auswahl.svelte.ts`). Bevorzugt: direkt `gruppenName` importieren, wenn kein Kreis-Import entsteht. Sonst eine Funktion als Parameter.
- **Kalender:** Die Filter-Optionen „Gruppe Füchse / Gruppe Wichtel“ (`kalender/+page.svelte:94-95`) und die Legende (`Object.entries(gruppenMarke)`) werden aus `demo.gruppen` und den Sondergruppen erzeugt. Die Punktfarben pro Gruppe (CSS-Klassen `gruppe-fuechse` usw.) bekommen einen Rückfall für unbekannte IDs (neutrale Farbe).

- [ ] **Step 1: Test für die Namen** (`gruppenNamen.spec.ts`)

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { gruppenMarke, gruppenName } from './gruppenNamen.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

describe('Gruppennamen', () => {
	beforeEach(() => demoZuruecksetzen());
	it('liest Jungschar-Gruppen aus dem Zustand', () => {
		expect(gruppenName('fuechse')).toBe('Füchse');
		demo.gruppen.find((g) => g.id === 'fuechse')!.name = 'Rote Füchse';
		expect(gruppenMarke('fuechse')).toBe('Gruppe Rote Füchse');
	});
	it('kennt Sondergruppen', () => {
		expect(gruppenName('aktion')).toBe('Aktionen');
		expect(gruppenMarke('minis')).toBe('Minis');
	});
	it('gibt unbekannte IDs zurück', () => {
		expect(gruppenName('g-neu')).toBe('g-neu');
	});
});
```

- [ ] **Step 2: rot**, **Step 3: umsetzen**, **Step 4: grün**, dann alle Leser umstellen. Dabei `npm run check` als Wegweiser nutzen.
- [ ] **Step 5:** `npm run check`, `npm run lint`, `npx vitest --run --project server`, `npx playwright test src/routes/startseite.e2e.ts src/routes/bereiche.e2e.ts src/routes/leitung.e2e.ts`. Die Kalender-Tests liegen in `bereiche.e2e.ts`, prüfe das mit grep.
- [ ] **Step 6: Commit** „Gruppen-IDs zur Laufzeit: Namen aus dem Zustand“.

---

### Task 2: Modell, Regeln, Aktionen und Startdaten

**Files:**
- Modify: `src/lib/verwaltung/modell.ts`
- Create: `src/lib/verwaltung/gruppen.ts`, `src/lib/verwaltung/gruppen.spec.ts`
- Modify: `src/lib/demo/verwaltung.ts` (+ `verwaltung.spec.ts`)
- Modify: `src/lib/demo/zustand.svelte.ts` (+ `zustand.spec.ts`)
- Modify: `src/lib/demo/auswahl.svelte.ts` (+ `auswahl.spec.ts`)

**Interfaces (modell.ts):**

```ts
/** Persönlicher Einladungs-Link für die Eltern eines angelegten Kindes (Spez. §4.1 Weg 1). */
export type Einladung = { code: string; kindId: string; erstellt: string; eingeloest: boolean };

/** Gruppen-Code für Anmeldungen durch Eltern (Spez. §4.1 Weg 2). Einer pro Gruppe. */
export type GruppenCode = { code: string; gruppeId: string; erstellt: string };

/** Anmeldung über den Gruppen-Code, wartet auf die GL. Bis dahin sieht niemand außer den Eltern Notfalldaten. */
export type WartendeAnmeldung = {
	id: string;
	gruppeId: string;
	vorname: string;
	nachname: string;
	geburtsdatum?: string;
	elternName: string;
	datum: string;
};

/** Wechsel in eine andere Gruppe: alte GL schlägt vor, neue GL nimmt an (Spez. §2.1). */
export type Wechselanfrage = {
	id: string;
	kindId: string;
	vonGruppe: string;
	nachGruppe: string;
	vonId: string;
	vonName: string;
	datum: string;
	/** Aus dem Jahreswechsel entstanden. */
	jahreswechsel?: boolean;
};

/** Löschanfrage (Spez. §5). Bearbeitet in Paket 5. */
export type Loeschanfrage = {
	id: string;
	kindId: string;
	grund: 'nicht-mehr-dabei' | 'eltern';
	vonId: string;
	vonName: string;
	datum: string;
};
```

`ProtokollAktion` ergänzen um: `'kind-angelegt' | 'einladung-erstellt' | 'gruppencode-erstellt' | 'anmeldung-bestaetigt' | 'anmeldung-abgelehnt' | 'wechsel-vorgeschlagen' | 'wechsel-angenommen' | 'wechsel-abgelehnt' | 'wechsel-zurueckgezogen' | 'aus-gruppe-genommen' | 'nicht-mehr-dabei' | 'gruppe-bearbeitet'`. Für gruppenbezogene Einträge ohne Kind kommt ein optionales Feld `gruppeId?: string` in `ProtokollEintrag`.

**Reine Regeln (`gruppen.ts`):**

```ts
export const GUELTIG_TAGE = 14;
export const WECHSEL_ERINNERN_TAGE = 14;

/** Gültig von `erstellt` bis einschließlich erstellt + 13 Tage (14 Tage). */
export function istGueltig(erstellt: string, stichtag: string): boolean;
export function gueltigBis(erstellt: string): string; // erstellt + 13 Tage, JJJJ-MM-TT
/** September und Oktober: Beginn des Jungscharjahrs. */
export function istJahreswechselZeit(stichtag: string): boolean;
/** Aktive Kinder der Gruppe, die am Stichtag älter als alterBis sind; mit passender Zielgruppe, falls es eine gibt. */
export function jahreswechselVorschlaege(
	kinder: Kind[],
	gruppen: Verwaltungsgruppe[],
	gruppeId: string,
	stichtag: string
): { kind: Kind; alter: number; ziel?: Verwaltungsgruppe }[];
/** Aktive Kinder ohne Gruppe („Nicht zugeordnet“, keine Gruppe!). */
export function nichtZugeordnet(kinder: Kind[]): Kind[];
export function wechselUeberfaellig(a: Wechselanfrage, stichtag: string): boolean; // >= 14 Tage alt
```

Für Datumsrechnung `tagPlus` aus `../leitung` nutzen. Kinder ohne `geburtsdatum` tauchen im Jahreswechsel nicht auf. Als Ziel gilt die erste andere Gruppe, deren Altersbereich das Alter enthält.

Tests (`gruppen.spec.ts`), mindestens:
- `istGueltig('2026-10-01','2026-10-14')` ist `true`, `istGueltig('2026-10-01','2026-10-15')` ist `false`, `gueltigBis('2026-10-01')` ist `'2026-10-14'`.
- `istJahreswechselZeit('2026-09-01')` und `('2026-10-31')` sind `true`, `('2026-11-01')` und `('2026-08-31')` sind `false`.
- `jahreswechselVorschlaege`: Ein Kind mit 11 Jahren in einer Gruppe 8–10 wird vorgeschlagen, Ziel ist die Gruppe 11–13. Ein Kind mit 10 Jahren wird nicht vorgeschlagen. Ohne passende Gruppe gibt es kein `ziel`. Ein Kind ohne Geburtsdatum wird nie vorgeschlagen. Gesperrte Kinder werden nie vorgeschlagen.
- `nichtZugeordnet` liefert nur aktive Kinder mit `gruppen.length === 0`.
- `wechselUeberfaellig` ab dem 14. Tag.

**Startdaten (`verwaltung.ts`):**
- Neue Person `{ id: 'p-maria', name: 'Maria', stufe: 'gl' }` und neue Gruppe `{ id: 'adler', name: 'Adler', symbol: '🦅', alterVon: 11, alterBis: 13, leitung: ['p-maria'] }`. Die Gruppe ist anfangs **ohne Kinder**.
- **Felix Moser** (`k-felix`, Füchse) bekommt `geburtsdatum: '2015-05-20'`. Er ist am 2026-10-18 also 11 und damit ein Jahreswechsel-Kandidat für Adler.
- Startwerte im Zustand (neue Exporte):
  - `startWartend`: eine Anmeldung, `{ id: 'w-mia', gruppeId: 'fuechse', vorname: 'Mia', nachname: 'Hofer', geburtsdatum: '2017-06-02', elternName: 'Karin Hofer', datum: '2026-10-15' }`
  - `startWechsel`: eine Anfrage von Sarah, `{ id: 'x-ida', kindId: 'k-ida', vonGruppe: 'wichtel', nachGruppe: 'fuechse', vonId: 'p-sarah', vonName: 'Sarah', datum: '2026-10-01' }`. Sie ist zum Stichtag 2026-10-18 überfällig.
  - `startGruppenCodes: []`, `startEinladungen: []`, `startLoeschanfragen: []`

**Zustand (`zustand.svelte.ts`), neue Felder:** `einladungen`, `gruppenCodes`, `wartend`, `wechsel`, `loeschanfragen` (aus den Startwerten, `structuredClone`). Dazu die folgenden Aktionen. Alle protokollieren mit der passenden Aktion und `kindId` bzw. `gruppeId`, nie Inhalte:

| Funktion | Verhalten | Rückgabe |
|---|---|---|
| `kindAnlegen(gruppeId, vorname, nachname, stichtag)` | Getrimmt, beide Felder Pflicht. Neues `Kind` (status `aktiv`, `gruppen: [gruppeId]`, leere Erlaubnisse, Abholung, Kontakte und Vorschläge, kein Geburtsdatum). Dazu wird eine `Einladung` erzeugt. | `{ kindId, code }` oder `null` bei leeren Feldern |
| `einladungErneuern(kindId, stichtag)` | Alte Einladung des Kindes wird ersetzt. | neuer Code |
| `gruppenCodeErzeugen(gruppeId, stichtag)` | Ersetzt den alten Code der Gruppe. | Code |
| `anmeldungBestaetigen(id)` | Macht aus der wartenden Anmeldung ein aktives Kind in der Gruppe (mit Geburtsdatum, falls vorhanden) und entfernt sie. | `kindId` oder `null` |
| `anmeldungAblehnen(id)` | Entfernt die Anmeldung. | `boolean` |
| `wechselVorschlagen(kindId, vonGruppe, nachGruppe, datum, jahreswechsel = false)` | `false`, wenn schon eine offene Anfrage für dieses Kind besteht, wenn `von === nach`, wenn das Kind nicht in `vonGruppe` ist oder wenn es schon in `nachGruppe` ist. | `boolean` |
| `wechselAnnehmen(id)` | Ersetzt in `kind.gruppen` `vonGruppe` durch `nachGruppe`. Ist das Kind nicht mehr in `vonGruppe`, wird `nachGruppe` hinzugefügt. Anfrage wird entfernt. | `boolean` |
| `wechselAblehnen(id)`, `wechselZurueckziehen(id)` | Anfrage wird entfernt. | `boolean` |
| `ausGruppeNehmen(kindId, gruppeId)` | Entfernt die Gruppe. Offene Wechselanfragen mit dieser `vonGruppe` werden entfernt. Danach ohne Gruppe = „Nicht zugeordnet“. | `boolean` |
| `nichtMehrDabei(kindId, datum)` | Status `gesperrt`. Neue `Loeschanfrage` mit Grund `'nicht-mehr-dabei'`. Offene Wechselanfragen des Kindes werden entfernt. Hat das Kind schon eine offene Löschanfrage, entsteht keine zweite. | `boolean` |
| `gruppeBearbeiten(gruppeId, { name, symbol, alterVon, alterBis })` | Name getrimmt und Pflicht, höchstens 30 Zeichen. Symbol optional, höchstens 4 Zeichen. `0 ≤ alterVon ≤ alterBis ≤ 18`. Ungültig ergibt `false` und ändert nichts. Kein Protokoll, wenn sich nichts ändert. | `boolean` |

Codes und IDs: über `neueId(...)`. Codes für Menschen lesbar, z. B. `FUE-7K2Q`: Präfix aus den ersten 3 Buchstaben des Gruppennamens in Großbuchstaben (Umlaute ersetzt), dazu 4 Zeichen aus `ABCDEFGHJKMNPQRSTUVWXYZ23456789`. Ein Zähler sorgt dafür, dass Codes in Tests eindeutig und vorhersagbar sind (kein `Math.random` nötig).

**Selektoren (`auswahl.svelte.ts`):**
- `nichtZugeordneteKinder()`: Verantwortliche und Admin bekommen die Liste, GL eine leere.
- `eingehendeWechsel()`: Anfragen, deren `nachGruppe` eine eigene Gruppe ist. Verantwortliche und Admin sehen alle.
- `ausgehendeWechsel()`: Anfragen, deren `vonGruppe` eine eigene Gruppe ist. Verantwortliche und Admin sehen alle.
- `wartendeAnmeldungen(gruppeId)`.
- `darfGruppeVerwalten(gruppeId)`: GL dieser Gruppe, Verantwortliche oder Admin.

**Wichtig:**
- Ein Kind, für das eine eingehende Wechselanfrage besteht, ist für die Ziel-GL **noch nicht sichtbar**. In der Anfrage stehen nur Vorname, Nachnamen-Initial und Alter, keine Stammblatt-Daten. Die Regel `darfKindSehen` bleibt unverändert.
- `zustand.spec.ts` bekommt einen Block je Aktion mit den Randfällen aus der Tabelle. `auswahl.spec.ts` bekommt einen Block für die Selektoren (Katrin sieht eingehend `x-ida`, Sarah sieht sie ausgehend, Admin sieht beides).
- `verwaltung.spec.ts` und andere Tests, die „2 Gruppen“ erwarten (auch E2E: `anmeldung.e2e.ts` „2 Gruppen“, Admin-Tests in `leitung.e2e.ts`), auf 3 Gruppen anpassen.

- [ ] Steps: Tests für `gruppen.ts` (rot, umsetzen, grün) → Modell und Startdaten → Zustandsaktionen mit Tests → Selektoren mit Tests → `npm run check`, `npm run lint`, `npx vitest --run --project server`, Playwright `src/routes/leitung.e2e.ts src/routes/anmeldung.e2e.ts` → Commit(s).

---

### Task 3: Gruppenseite: Kinder aufnehmen, Wechsel, Gruppe bearbeiten

**Files:**
- Modify: `src/routes/leitung/gruppe/+page.svelte`
- Create: `src/lib/components/gruppe/KindAnlegen.svelte`: Knopf „Kind anlegen“ öffnet einen Dialog mit Vorname und Nachname (Pflicht). Nach dem Speichern zeigt ein zweiter Dialog oder Bereich: „Einladungs-Link für die Eltern“ mit dem simulierten Link `…/einladung/{code}`, „Gültig bis {datumText(gueltigBis)}“ und einem Knopf „Link kopieren“ (`navigator.clipboard.writeText` in try/catch; Meldung „Link kopiert.“ oder „Kopieren nicht möglich, bitte markieren.“). Dazu der Hinweis: „In der Testversion wird nichts verschickt.“
- Create: `src/lib/components/gruppe/GruppenCode.svelte`: Karte „Anmeldung mit Gruppen-Code“, je nach Stand:
  - **Kein Code:** Knopf „Code erzeugen“.
  - **Gültiger Code:** Code groß angezeigt, „gültig bis …“, die Knöpfe „Kopieren“ und „Neuen Code erzeugen“. „Neuen Code erzeugen“ fragt zurück: „Der alte Code gilt dann nicht mehr.“
  - **Abgelaufener Code:** „abgelaufen“ und „Neuen Code erzeugen“.
- Create: `src/lib/components/gruppe/WartendeAnmeldungen.svelte`: Liste „Anmeldung wartet ({n})“. Je Eintrag Name, Alter (falls Geburtsdatum da ist), „angemeldet von {elternName} am {datum}“, dazu die Knöpfe „Bestätigen“ und „Ablehnen“. „Ablehnen“ fragt zurück. „Bestätigen“ zeigt die Meldung „{Vorname} ist jetzt in der Gruppe.“ Gibt es keine wartenden Anmeldungen, wird nichts angezeigt.
- Create: `src/lib/components/gruppe/Wechselanfragen.svelte`: zwei Listen.
  - **„Möchte zu euch wechseln“** (eingehend): Vorname mit Nachnamen-Initial, Alter, „von Gruppe X, vorgeschlagen von {vonName} am {datum}“, Marke „seit über 2 Wochen offen“, wenn überfällig. Knöpfe „Annehmen“ und „Ablehnen“.
  - **„Wechsel vorgeschlagen“** (ausgehend): Name → Zielgruppe, Knopf „Zurückziehen“.
- Create: `src/lib/components/gruppe/GruppeBearbeiten.svelte`: Knopf „Gruppe bearbeiten“ im Seitenkopf-Bereich. Dialog mit Name, Symbol und Alter von–bis, Validierung über `pruefen`.
- Modify: `src/routes/leitung/gruppe/[kind]/+page.svelte`: ein `MehrMenue` am Kopf des Stammblatts (nur mit `darfGruppeVerwalten`) mit diesen Einträgen:
  - **„In andere Gruppe wechseln…“:** Dialog mit Auswahl der Zielgruppe aus allen anderen Gruppen, dann `wechselVorschlagen`. Meldung: „Wechsel vorgeschlagen. Die Leitung der Gruppe X nimmt an.“
  - **„Einladungs-Link für die Eltern“:** zeigt oder erneuert den Link.
  - **„Aus der Gruppe nehmen“:** Rückfrage. Text, wenn das Kind danach in keiner Gruppe mehr ist: „{Vorname} ist dann in keiner Gruppe mehr und steht bei den Verantwortlichen unter „Nicht zugeordnet“.“
  - **„Nicht mehr dabei melden“** (gefährlich): Rückfrage mit dem Text „{Vorname} ist danach für die Leitung gesperrt. Die Verantwortlichen bekommen eine Löschanfrage. Gelöscht wird erst nach ihrer Bestätigung.“
  - Nach „Aus der Gruppe nehmen“ und „Nicht mehr dabei“ geht es mit `goto` zurück zu `/leitung/gruppe`.

**Aufbau der Gruppenseite:**
- Der Kopf bekommt den Knopf „Gruppe bearbeiten“, wenn `darfGruppeVerwalten`.
- Der bestehende Umschalter „Teil der Gruppe“ bekommt einen vierten Teil: **„Aufnehmen“**. Dort stehen `WartendeAnmeldungen`, `GruppenCode`, `KindAnlegen` und `Wechselanfragen`. Der Teil „Kinder“ bekommt oben ebenfalls den Knopf „Kind anlegen“.
- Hat ein Teil offene Aufgaben (wartende Anmeldungen und eingehende Wechsel), zeigt das Label sie an, z. B. „Aufnehmen (2)“.
- **„Nicht zugeordnet“ (Verantwortliche und Admin):** Im Gruppen-Umschalter steht zusätzlich die Option „Nicht zugeordnet ({n})“, wenn n > 0. Ist sie gewählt, zeigt die Seite die Liste dieser Kinder (Links aufs Stammblatt) und den Hinweis: „Diese Kinder sind in keiner Gruppe. Gelöscht wird nichts automatisch.“ Das ist bewusst **keine Gruppe**: keine Anwesenheit, keine Abzeichen, kein Bearbeiten.

**E2E (`leitung.e2e.ts`, neuer Block):**
- **Katrin:**
  - Gruppe Füchse → „Aufnehmen“. Mia Hofer wartet → „Bestätigen“. Danach steht Mia in „Kinder“.
  - Eingehender Wechsel Ida (W.) ist mit „seit über 2 Wochen offen“ markiert → „Annehmen“. Danach steht Ida in den Füchse-Kindern.
- **Katrin:** „Kind anlegen“ (Tom Test). Der Einladungs-Link ist sichtbar, und Tom steht in „Kinder“.
- **Katrin:** Code erzeugen. Der Code ist sichtbar. „Neuen Code erzeugen“ mit Rückfrage führt zu einem anderen Code.
- **Katrin, Stammblatt Felix:**
  - „In andere Gruppe wechseln…“ → Adler → Meldung erscheint.
  - Admin-Wechsel: Unter Gruppe Adler → „Aufnehmen“ steht Felix eingehend.
- **Katrin, Stammblatt Clara:** „Nicht mehr dabei melden“ → bestätigen. Clara verschwindet aus den Kindern der Füchse.
- **Admin:** Stammblatt eines Kindes → „Aus der Gruppe nehmen“. Danach erscheint im Gruppen-Umschalter „Nicht zugeordnet (1)“, das Kind steht dort.
- **Katrin:** „Gruppe bearbeiten“ → Name „Rote Füchse“. Kopf und Kalender-Marke zeigen „Rote Füchse“.

- [ ] Steps: Komponenten → Seiten → `npm run check`, `npm run lint`, `npx vitest --run` → Playwright `src/routes/leitung.e2e.ts src/routes/startseite.e2e.ts` → 390-px-Screenshot prüfen (nicht committen) → Commit(s).

---

### Task 4: Jahreswechsel und „Bitte erledigen“

**Files:**
- Create: `src/lib/components/gruppe/Jahreswechsel.svelte`: Ansicht für eine Gruppe.
  - Überschrift „Neues Jungscharjahr“, Erklärtext.
  - Liste aus `jahreswechselVorschlaege`. Je Kind: Name, Alter, „passt zu Gruppe X“ mit dem Knopf „Wechsel vorschlagen“ (`wechselVorschlagen(..., jahreswechsel: true)`), ohne Ziel der Hinweis „keine passende Gruppe“.
  - Für alle Kinder: „Macht nicht weiter?“ führt zum Stammblatt („Nicht mehr dabei melden“).
  - Unten der Hinweis: „Die Eltern bekommen die Bitte „Daten noch aktuell?“ (kommt mit Paket 4).“
- Modify: `src/routes/leitung/gruppe/+page.svelte`:
  - Im Teil „Aufnehmen“ oder als eigener Abschnitt der Link „Jahreswechsel vorbereiten“ zur Ansicht `/leitung/gruppe#jahreswechsel`. Umsetzung als fünfter Teil des Umschalters **nur in September und Oktober**, sonst als kleiner Link unten im Teil „Kinder“.
  - Hinweis: Die Anzeige hängt am Stichtag. `demoStichtag` gibt das echte Datum zurück (heute Oktober). Prüfe das in den Tests mit festen Werten, bevorzugt mit Unit-Tests der reinen Regel. Im E2E nur die bedingungslose Variante, also den Link unten im Teil „Kinder“, oder einen Hash, der die Ansicht immer öffnet.
- Modify: `src/lib/leitung.ts` (`aufgaben`) und `src/routes/leitung/+page.svelte`: neue Aufgaben in „Bitte erledigen“:
  - „{n} Anmeldung(en) warten auf Bestätigung“, Pfad `/leitung/gruppe#aufnehmen`, dringend.
  - „{n} Wechsel-Anfrage(n) zu beantworten“, Pfad `/leitung/gruppe#aufnehmen`. Dringend, wenn eine überfällig ist.
  - „Neues Jungscharjahr: {n} Kinder wachsen aus der Gruppe heraus“, nur in September und Oktober und wenn n > 0, Pfad `/leitung/gruppe#jahreswechsel`.
  - Die Signatur von `aufgaben` um optionale Zähler erweitern (`anmeldungenWartend?`, `wechselOffen?`, `wechselUeberfaellig?`, `jahreswechsel?`), Tests in `leitung.spec.ts` ergänzen.
- Hash-Vorauswahl: `#aufnehmen` und `#jahreswechsel` wählen den passenden Teil, wie bisher `#kinder`.

**E2E:** Katrin sieht im Leitungsraum unter „Bitte erledigen“ „1 Anmeldung wartet auf Bestätigung“ und „1 Wechsel-Anfrage zu beantworten“. Ein Klick führt in den Teil „Aufnehmen“. Die Jahreswechsel-Ansicht ist über den Link erreichbar und zeigt Felix mit „passt zu Gruppe Adler“. Hängt die Anzeige vom Monat ab, im Test den Link unten im Teil „Kinder“ verwenden, der immer da ist.

- [ ] Steps: reine Aufgaben-Erweiterung mit Tests → Komponente → Seiten → check, lint, vitest → Playwright `src/routes/leitung.e2e.ts` → Commit.

---

### Task 5: Sichtprüfung, Doku, PR (Controller)

- [ ] Build und Vorschau. In Brave (sonst per DOM auslesen) als Katrin: Aufnehmen, Kind anlegen, Code, Wechsel annehmen, Felix vorschlagen. Als Admin: Adler annehmen, Nicht zugeordnet. 390 px per Playwright.
- [ ] Prüfliste: neue Punkte, falls nötig, z. B. dass Einladungs-Link und Gruppen-Code 14 Tage gelten und wartende Anmeldungen Daten vor der Bestätigung enthalten.
- [ ] STAND.md §0: Paket 3 erledigt, als Nächstes Paket 4.
- [ ] PR, Checks, Review, Squash-Merge.
