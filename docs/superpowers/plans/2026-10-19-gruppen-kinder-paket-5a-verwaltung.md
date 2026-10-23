# Gruppen und Kinder verwalten · Paket 5a: Verwaltung (Gruppen, Leitung, Löschen)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Jungschar-Verantwortliche und Admin bekommen den Bereich „Verwaltung“ (Spez. §1.1, §2.3, §5, §7):
- **Gruppen:** anlegen, leere Gruppen löschen, Gruppen mit Kindern über eine Anfrage an den Admin auflösen.
- **Leitung:** GL ernennen und entfernen. Der Admin ernennt Verantwortliche und setzt sie ab.
- **Löschen:** Löschanfragen bestätigen oder ablehnen, Kinder direkt löschen, Papierkorb mit 30 Tagen, Massen-Löschung (Gruppe samt Kindern) nur durch den Admin.
- **„Bitte erledigen“** zeigt Verantwortlichen und Admin ihre Aufgaben, auch ohne eigene Gruppe.

**Aufteilung (Entscheidung 19.10.):** Paket 5 kommt in zwei PRs.
- **5a (dieser Plan):** Rollen, Gruppen, Leitung, Löschen, Papierkorb.
- **5b (eigener Plan nach dem Merge von 5a):**
  - Kinder ohne Konto der Erziehungsberechtigten mit Papier-Einwilligung (§4.4), auch für Jugendliche unter 18 mit eigenem Konto und ohne Eltern-Konto
  - Rechte einschränken: Der Admin kann einer GL **alle GL-Aktionen** einzeln wegnehmen, das Ansehen bleibt erlaubt.
  - Einteilung auf Zeit **aus einer Aktion**: Person wählen, Kinder aus `fuer`, Zeitraum aus dem Datum.
  - Hinweise „seit 3 Monaten ohne Gruppe“ (§2.2) und „volljährig ohne eigenes Konto“ mit „Trennen“ (§4.3)
- **Paket 7:** andere Admins herabstufen, Ursprungs-Admin, Admin-Übergabe. **Nicht hier.** Reviewer bitte nicht als fehlend melden.
- **Paket 6:** Protokoll-Ansicht. Hier entstehen nur die neuen Protokoll-Aktionen und die Liste der heiklen Aktionen.

**Architecture:**
- **Rollen als Positivliste:** `istVerwaltung(person)` (Verantwortliche oder Admin) und `istAdmin(person)` in `lib/verwaltung/rechte.ts`. Jede bisherige Prüfung `stufe !== 'gl'` bzw. `stufe === 'gl'` wird ersetzt. Eine unbekannte Stufe gilt wie eine GL: Sie sieht nur die eigenen Gruppen.
- **Reine Regeln** für Papierkorb und Fristen in `lib/verwaltung/loeschen.ts`.
- **Aktionen** von Paket 5 in einem neuen Modul `lib/demo/verwaltungAktionen.svelte.ts`. `zustand.svelte.ts` hat schon rund 1200 Zeilen und darf `auswahl.svelte.ts` nicht importieren. Das neue Modul importiert beide und prüft die Rolle über `ich()`.
  - Jede Aktion gibt bei falscher Rolle `false` bzw. `null` zurück.
  - Die Oberfläche blendet Knöpfe nur zusätzlich aus.
  - Aus `zustand.svelte.ts` werden dafür `neueId`, `codeErzeugen` und `protokollieren` exportiert, falls noch nicht.
- **Oberfläche:**
  - `/leitung/verwaltung` mit Unter-Teilen über `Umschalter` (wie `leitung/planen`): **Gruppen · Leitung · Anfragen · Papierkorb**. `#anfragen` und `#papierkorb` wählen den Teil vor.
  - Im Leitungsraum eine Bereichskarte „Verwaltung“, nur für Verantwortliche und Admin. Kein neuer Menüpunkt.
  - Eine GL, die `/leitung/verwaltung` direkt öffnet, sieht „Diesen Bereich sehen nur Jungschar-Verantwortliche und Admin.“

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright (`handy`, `pc`).

## Global Constraints

- Spezifikation: `docs/superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md` §1 (Rollen), §1.1 (GL ernennen), §2.3 (Gruppe auflösen), §5 (Löschen und Sperren), §7 (Bildschirme).
- **Nichts wird automatisch gelöscht.**
  - Jede Löschung bestätigen Admin oder Verantwortliche.
  - Danach liegt sie **30 Tage** im Papierkorb.
  - Wiederherstellen darf **nur der Admin**, egal wer gelöscht hat.
  - Das Ablaufen ist eine reine Regel mit Stichtag. Es gibt keine Timer.
- **Löschanfragen ablehnen (Entscheidung 19.10.: beide Arten):**
  - **Antrag der Eltern bzw. Jugendlichen:** nur mit **Begründung** (Pflicht, 10–300 Zeichen). Die Eltern sehen sie im Stammblatt „Mein Kind“. Die DSGVO verlangt bei einer Ablehnung die Gründe (Art. 12 Abs. 4).
  - **„Nicht mehr dabei“:** „Doch behalten“. Das Kind wird entsperrt und steht dann unter „Nicht zugeordnet“. Eine Begründung gibt es dabei nicht.
- **Fristen:**
  - Eltern-Anträge gelten nach **14 Tagen** als überfällig und stehen dann dringend in „Bitte erledigen“.
  - Die DSGVO-Frist ist **1 Monat** ab Antrag. Sie wird als „Frist bis {Datum}“ angezeigt.
- **Massen-Löschung** (Gruppe samt Kindern) darf nur der Admin.
  - Er tippt dazu den Gruppennamen ab und meldet sich erneut an. In der Testversion ist das ein simulierter Schritt „Erneut anmelden“.
  - Kinder, die zusätzlich in einer anderen Gruppe sind, werden nur aus dieser Gruppe genommen, nicht gelöscht.
  - Alle anderen Verantwortlichen und Admins sehen danach einen Hinweis in „Bitte erledigen“, bis sie ihn zur Kenntnis nehmen.
- **Gruppe auflösen:**
  - **Leere Gruppe:** Verantwortliche oder Admin löschen sie mit Rückfrage. Sie kommt in den Papierkorb.
  - **Gruppe mit Kindern:** Die GL der Gruppe oder Verantwortliche stellen eine Anfrage mit genau einer Wahl: in Gruppe X verschieben, nur aus der Gruppe nehmen oder als „nicht mehr dabei“ melden. Der Admin bestätigt in einem Schritt.
  - Der Admin selbst führt die Auflösung nach Rückfrage direkt aus.
  - Es gibt höchstens eine offene Anfrage je Gruppe.
- **GL ernennen und entfernen:** Admin und Verantwortliche. Eine GL kann keine weiteren GL holen.
- **Verantwortliche ernennen und absetzen:** nur der Admin.
- **Admins** ändert hier niemand (Paket 7). Niemand nimmt sich selbst eine Rolle.
- **Protokoll:**
  - Alles wird protokolliert, nie der Inhalt. Auch eine Begründung kommt nicht ins Protokoll.
  - Beim Löschen wird **vor** dem Entfernen protokolliert, damit der Schnappschuss den Namen noch findet.
  - `demo.protokoll` wird nie verändert.
- Nur Fantasiedaten. Oberflächentexte auf Deutsch, echte Umlaute, Gendern mit `*`. Es werden keine Mails verschickt.
- „wird protokolliert“ steht nirgends in der Oberfläche.
- **Navigation schlank:** kein neuer Punkt in der Leiste, die Verwaltung ist eine Karte im Leitungsraum.
- **Design:**
  - Tokens verwenden, keine `transform`-Hover-Effekte.
  - Touch-Ziele mindestens 44 px, bei 390 px kein seitliches Scrollen.
  - Dialoge über `Bestaetigung.svelte` mit `pruefen`.
  - Höchstens eine Hauptaktion pro Teil. Seltenes kommt ins `MehrMenue`.
  - Gefährliches (Löschen) über `Knopf` mit Art `gefahr` und mit Rückfrage.
- **Zeitregeln** sind rein und bekommen den `stichtag` als Parameter. Kein `Date.now()` in den Regeln. In Seiten kommt der Stichtag aus `demoStichtag(tagSchluessel(new Date()))`.
- **Startdaten** müssen für jeden Stichtag vom 13.10. bis 12.12. stimmen (`demoStichtag`). Der Papierkorb startet deshalb leer.
- **Importe:** In Komponenten `#lib/...` mit Endung, innerhalb von `src/lib` relativ ohne Endung. `zustand.svelte.ts` importiert nie `auswahl.svelte.ts` oder `verwaltungAktionen.svelte.ts`.
- **E2E:**
  - `test`/`expect` aus `../lib/e2e-hilfen`.
  - Verantwortliche über `alsAnsicht(page, /Verantwortliche/)`, Admin über `alsAnsicht(page, /Admin/)`.
  - Rollenwechsel ohne Neuladen über `kontoWechseln`. `page.goto` setzt den Zustand zurück.
  - `exact: true`, wo Namen überlappen können.
- **RAM ist knapp:** lokal nur die betroffenen Playwright-Dateien laufen lassen. Den vollen Lauf macht CI.
- **Git:**
  - Branch `feat/verwaltung-5a` (schon angelegt). Nur explizite Pfade stagen, danach `git show --stat HEAD`.
  - Commit-Nachrichten enden mit:
    ```
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_01C8xC1Xza2FRz4CiM1F1Z84
    ```
- **Review:** Jede Task bekommt ihr eigenes Review, am Ende kommt ein getrenntes Gesamt-Review. Nicht zusammenlegen wie bei Paket 4, denn Löschen und Rechte sind genau die Stellen, an denen ein gemeinsamer Durchgang etwas übersieht.

Alle Befehle laufen in `apps/web`:
- `npm run check`
- `npm run lint`
- `npx vitest run --project server`
- `npx vitest run --project client`
- `npx playwright test <dateien>`

---

### Task 1: Rollen als Positivliste, Datenmodell, neues Aktionsmodul

**Files:**
- Modify: `src/lib/verwaltung/rechte.ts` (+ `rechte.spec.ts`)
- Modify: `src/lib/demo/auswahl.svelte.ts`, `src/lib/components/gruppe/KindVerwalten.svelte`
- Modify: `src/lib/verwaltung/modell.ts`
- Modify: `src/lib/demo/zustand.svelte.ts` (+ `zustand.spec.ts`)
- Create: `src/lib/demo/verwaltungAktionen.svelte.ts` (erst nur das Gerüst mit Kopfkommentar und Importen, sodass Lint und Check grün sind)

**Interfaces:**
- Produces:
  - `istVerwaltung(p: Person): boolean`: `p.stufe === 'verantwortlich' || p.stufe === 'admin'`
  - `istAdmin(p: Person): boolean`: `p.stufe === 'admin'`
  - Typen `Papierkorbeintrag`, `KindSchnappschuss`, `Aufloesungsanfrage`, `AufloesungsWahl`, die neuen `ProtokollAktion`-Werte, `HEIKLE_AKTIONEN`
  - Exporte `neueId`, `codeErzeugen` und `protokollieren` aus `zustand.svelte.ts`
  - `demo.papierkorb`, `demo.aufloesungen`

**Positivliste:**
- `sichtbareGruppen`: `istVerwaltung(person) ? gruppen : gruppen.filter(... leitung.includes(person.id))`
- `darfKindSehen`: `if (istVerwaltung(person)) return true;` danach wie bisher.
- In `auswahl.svelte.ts` folgen `nichtZugeordneteKinder`, `eingehendeWechsel`, `ausgehendeWechsel` und `darfGruppeVerwalten` demselben Muster.
- `KindVerwalten.svelte:45` wird zu `istVerwaltung(ich())`.
- Danach muss `grep -rn "stufe !==\|stufe ===" src --include=*.ts --include=*.svelte` außerhalb von `rechte.ts` und Tests leer sein.
- Tests in `rechte.spec.ts`:
  - Eine Person mit unbekannter Stufe (`'irgendwas' as Stufe`) ohne eigene Gruppe sieht keine Gruppe und kein Kind.
  - Verantwortliche und Admin sehen alles.
  - Eine GL sieht wie bisher nur die eigenen Gruppen.

**Modell (`modell.ts`):**

```ts
/** Kind samt allem, was beim Löschen mit verschwindet, zum Wiederherstellen (Spez. §5). */
export type KindSchnappschuss = {
	kind: Kind;
	abzeichen: VergebenesAbzeichen[];
	/** Termin-IDs, bei denen das Kind als anwesend eingetragen war. */
	anwesenheit: string[];
	/** Termin-IDs, bei denen das Kind in `fuer` stand (Anmeldungen zu Aktionen). */
	fuer: string[];
	einladungen: Einladung[];
	wechsel: Wechselanfrage[];
	/** Einteilungen (per `id`), in denen das Kind stand. */
	einteilungen: string[];
};

/** Gelöscht, aber 30 Tage wiederherstellbar (Spez. §5). */
export type Papierkorbeintrag = {
	id: string;
	art: 'kind' | 'gruppe';
	geloeschtAm: string; // JJJJ-MM-TT
	vonId: string;
	vonName: string;
	/** Bei `art: 'kind'` genau eins, bei einer Massen-Löschung alle gelöschten Kinder. */
	kinder: KindSchnappschuss[];
	/** Bei `art: 'gruppe'`. */
	gruppe?: Verwaltungsgruppe;
	/** Massen-Löschung: Person-IDs, die den Hinweis zur Kenntnis genommen haben. */
	gesehenVon: string[];
};

export type AufloesungsWahl =
	| { art: 'verschieben'; zielGruppe: string }
	| { art: 'herausnehmen' }
	| { art: 'nicht-mehr-dabei' };

/** Anfrage an den Admin, eine Gruppe mit Kindern aufzulösen (Spez. §2.3). */
export type Aufloesungsanfrage = {
	id: string;
	gruppeId: string;
	wahl: AufloesungsWahl;
	vonId: string;
	vonName: string;
	datum: string;
};
```

- `Einteilung` bekommt `id: string`. Es gibt keine Startdaten, Tests bauen ihre eigenen.
- `Wechselanfrage` bekommt `vonGruppeName?: string`. Das setzt nur die Auflösung, weil die alte Gruppe danach nicht mehr existiert. `eingehendeWechselAnsicht` nimmt `gruppePerId(w.vonGruppe)?.name ?? w.vonGruppeName ?? w.vonGruppe`.
- `Kind` bekommt `loeschAblehnung?: { am: string; vonName: string; begruendung: string }`, die letzte abgelehnte Löschanfrage der Eltern. Sie wird gelöscht, sobald eine neue Anfrage gestellt wird (`loeschungBeantragen`).
- `ProtokollEintrag` bekommt `zielPersonId?: string` und `zielPersonName?: string` (Schnappschuss). `protokollieren(aktion, ziel)` nimmt `zielPersonId` an und ergänzt `zielPersonName` aus `demo.personen`.
- `ProtokollAktion` bekommt dazu: `'gruppe-angelegt' | 'gruppe-geloescht' | 'gl-ernannt' | 'gl-entfernt' | 'person-angelegt' | 'rolle-genommen' | 'stufe-geaendert' | 'loeschung-bestaetigt' | 'loeschung-abgelehnt' | 'kind-geloescht' | 'wiederhergestellt' | 'aufloesung-beantragt' | 'aufloesung-bestaetigt' | 'aufloesung-zurueckgezogen' | 'massen-loeschung'`.
- `HEIKLE_AKTIONEN: readonly ProtokollAktion[]` (Spez. §6.1) für Paket 6: `'kind-geloescht' | 'loeschung-bestaetigt' | 'wiederhergestellt' | 'massen-loeschung' | 'gruppe-geloescht' | 'aufloesung-bestaetigt' | 'gl-ernannt' | 'gl-entfernt' | 'rolle-genommen' | 'stufe-geaendert'`.

**Zustand:**
- `demo.papierkorb: Papierkorbeintrag[]` (Start leer).
- `demo.aufloesungen: Aufloesungsanfrage[]` (Start leer).
- `demoZuruecksetzen` setzt beides zurück.

**Kleiner Fix (vorgemerkt):** Ändern Eltern bzw. das Kind selbst in `kindBearbeiten` ein Feld, zu dem ein offener Vorschlag der GL besteht, verschwindet dieser Vorschlag. Die eigene Eingabe ersetzt ihn.
- Gemeint sind Allergie-Vorschläge, wenn `notfall` geändert wird, und Erlaubnis-Vorschläge zur jeweiligen Erlaubnis, wenn `erlaubnisse` geändert wird.
- Test: Katrin schlägt „Eier“ vor, die Eltern speichern die Notfallkarte ohne Eier, danach ist `vorschlaege` leer und Eier fehlt.
- Ein Test, dass ein Vorschlag zu einer **anderen** Erlaubnis bleibt.

- [ ] Rechte-Tests (rot) → `istVerwaltung`/`istAdmin` → alle Stellen ersetzen → grün
- [ ] Modell, Zustand, `protokollieren` mit Zielperson (+ Test) und Wechsel-Ansicht mit `vonGruppeName` (+ Test)
- [ ] Vorschlag-Fix mit Tests
- [ ] Gerüst `verwaltungAktionen.svelte.ts`
- [ ] check, lint, Vitest `server` und `client` → Commit

---

### Task 2: Löschen und Papierkorb (Logik)

**Files:**
- Create: `src/lib/verwaltung/loeschen.ts`, `src/lib/verwaltung/loeschen.spec.ts`
- Modify: `src/lib/demo/verwaltungAktionen.svelte.ts`
- Create: `src/lib/demo/verwaltungAktionen.spec.ts`. Läuft im Projekt `server` wie `zustand.spec.ts`; dort nachsehen, wie Svelte-Zustand in Server-Tests geladen wird, und genauso machen.
- Modify: `src/lib/demo/verwaltung.ts` (+ spec): eine Start-Löschanfrage

**Interfaces:**
- Consumes: `istVerwaltung`, `istAdmin`, `ich()`, `protokollieren`, `neueId`, `KindSchnappschuss`, `Papierkorbeintrag`
- Produces (alle im Aktionsmodul, außer den reinen Regeln):
  - Reine Regeln in `loeschen.ts`:
    - `PAPIERKORB_TAGE = 30`, `LOESCHANTRAG_ERINNERN_TAGE = 14`, `BEGRUENDUNG_MIN = 10`, `BEGRUENDUNG_MAX = 300`
    - `papierkorbAbgelaufen(e: Papierkorbeintrag, stichtag: string): boolean`: `stichtag >= tagPlus(e.geloeschtAm, 30)`
    - `papierkorbRestTage(e, stichtag): number`: 30 am Löschtag, 1 am letzten Tag
    - `loeschanfrageUeberfaellig(a: Loeschanfrage, stichtag): boolean`: nur `grund === 'eltern'` und `stichtag >= tagPlus(a.datum, 14)`
    - `loeschFrist(a: Loeschanfrage): string`: gleicher Tag im Folgemonat. Gibt es den Tag nicht, gilt der letzte Tag des Monats (31.01. → 28./29.02.).
    - `begruendungFehler(text: string): string | undefined`
  - Aktionen:
    - `kindLoeschen(kindId, stichtag): boolean`
    - `loeschanfrageBestaetigen(id, stichtag): boolean`
    - `loeschanfrageAblehnen(id, stichtag, begruendung?: string): boolean`
    - `wiederherstellen(eintragId, stichtag): boolean`
    - `sichtbarerPapierkorb(stichtag): Papierkorbeintrag[]` (Selektor, neueste zuerst)
    - Die interne Hilfe `kindEntfernen(kindId): KindSchnappschuss | null` nutzt Task 3 mit.

**Verhalten:**

| Funktion | Wer | Verhalten |
|---|---|---|
| `kindEntfernen(kindId)` (intern) | – | Baut den `KindSchnappschuss` aus `structuredClone($state.snapshot(...))` und entfernt dann das Kind aus `demo.kinder`, `demo.abzeichen[kindId]`, allen `demo.anwesenheit`-Listen, allen `termine[].fuer`, `demo.einladungen`, `demo.wechsel`, `demo.loeschanfragen` und `demo.einteilungen[].kinder`. Unbekanntes Kind ergibt `null`. |
| `kindLoeschen(kindId, stichtag)` | Verwaltung | Mit Rückfrage in der Oberfläche. Zuerst `protokollieren('kind-geloescht', { kindId })`, dann `kindEntfernen`, dann ein Papierkorbeintrag `art: 'kind'` mit `geloeschtAm = stichtag`. |
| `loeschanfrageBestaetigen(id, stichtag)` | Verwaltung | Wie `kindLoeschen`, aber mit der Aktion `'loeschung-bestaetigt'`. Die Anfrage verschwindet. |
| `loeschanfrageAblehnen(id, stichtag, begruendung?)` | Verwaltung | **`grund: 'eltern'`:** `begruendungFehler` muss leer sein, sonst `false`. Dann `kind.loeschAblehnung = { am: stichtag, vonName, begruendung: getrimmt }`. **`grund: 'nicht-mehr-dabei'`:** `status = 'aktiv'`, die Gruppen bleiben leer, also „Nicht zugeordnet“. Eine Begründung wird ignoriert. In beiden Fällen verschwindet die Anfrage, Protokoll `'loeschung-abgelehnt'`. |
| `wiederherstellen(eintragId, stichtag)` | nur Admin | Abgelaufen ergibt `false`. **`art: 'kind'`:** jedes Kind samt Abhängigkeiten zurück. Gruppen, die es nicht mehr gibt, fallen aus `kind.gruppen` weg, `status = 'aktiv'`. Einladungen und Wechsel kommen nur zurück, wenn ihre Gruppen noch existieren. **`art: 'gruppe'`:** zuerst die Gruppe zurück (in `leitung` bleiben nur Personen, die es noch gibt), danach bei einer Massen-Löschung die Kinder wie bei `art: 'kind'`. So behalten sie die Gruppe in `kind.gruppen`. Gibt es eine ID schon (Gruppe oder Kind), ergibt das `false` und es ändert sich nichts. Der Eintrag verschwindet, Protokoll `'wiederhergestellt'`. |

- **Falsche Rolle** (eine GL wie Katrin, oder `demo.rolle !== 'leitung'`): `false`, keine Änderung, kein Protokoll. **Je Aktion ein Test dafür.**
- **Abgelaufene Einträge** zeigt `sichtbarerPapierkorb` nicht mehr. Sie bleiben im Zustand, bis die Seite neu lädt. Das Backend leert den Papierkorb später nächtlich, das steht als Kommentar dabei.

**Startdaten:** eine Eltern-Löschanfrage vom `'2026-09-20'`. Sie ist für jeden Stichtag ab dem 13.10. überfällig.
- Nimm dafür ein Wichtel-Kind, das in keinem E2E-Test als Elternkind vorkommt.
- Dazu ein Eltern-Konto, das mit dem Kind verbunden ist, z. B. `{ id: 'k-familie-gruber', name: 'Familie Gruber', art: 'eltern' }`, wenn das Kind Gruber heißt. Sonst passend zum Nachnamen.
- Prüfe vorher mit `grep`, dass Zähler in bestehenden Tests (Konten, Löschanfragen) nicht brechen. Brechen sie, passe sie an und begründe es im Commit.

**Tests (`verwaltungAktionen.spec.ts`, `loeschen.spec.ts`):**
- Fristen an den Grenzen: Tag 13 und Tag 14, Papierkorb Tag 29 und Tag 30, `loeschFrist` am 31.01.
- Löschen und Wiederherstellen ergibt denselben Zustand. Vergleich mit `$state.snapshot` für Kind, Abzeichen, Anwesenheit, `fuer` und Einladungen.
- Wiederherstellen eines Kindes, dessen Gruppe inzwischen gelöscht ist: `gruppen` ohne diese Gruppe, das Kind ist „Nicht zugeordnet“.
- Das Protokoll hat nach dem Löschen den Kindnamen im Eintrag, und kein alter Eintrag wurde verändert.
- Ablehnen bei einem Eltern-Antrag ohne bzw. mit zu kurzer Begründung ergibt `false`.
- Ablehnen bei „nicht mehr dabei“ entsperrt das Kind.
- Eine Verantwortliche darf nicht wiederherstellen, der Admin schon.
- Nach `loeschungBeantragen` ist `loeschAblehnung` weg.

- [ ] Regeln (rot, grün) → Aktionen mit Tests → Startdaten → check, lint, Vitest `server` → Commit

---

### Task 3: Gruppen und Leitung verwalten (Logik)

**Files:**
- Modify: `src/lib/demo/verwaltungAktionen.svelte.ts` (+ spec)
- Modify: `src/lib/demo/zustand.svelte.ts` (`loeschungBeantragen` setzt `loeschAblehnung` zurück, falls nicht schon in Task 2 erledigt)

**Interfaces:**
- Consumes: alles aus Task 1 und 2, `gruppeEingabeFehler`, `kindEntfernen`, `ausGruppeNehmen`, `nichtMehrDabei`
- Produces:

| Funktion | Wer | Verhalten |
|---|---|---|
| `gruppeAnlegen(eingabe: GruppeBearbeitenEingabe): string \| null` | Verwaltung | Gleiche Prüfung wie beim Bearbeiten (`gruppeEingabeFehler`). Die ID kommt aus dem Namen (Kleinbuchstaben, Umlaute als ae/oe/ue, ß als ss, nur `a-z0-9-`). Gibt es sie schon, wird `-2`, `-3` usw. angehängt. Sondergruppen-IDs (`minis` usw. aus `termine.ts`) sind tabu. `leitung: []`. Protokoll `'gruppe-angelegt'`. |
| `leereGruppeLoeschen(gruppeId, stichtag): boolean` | Verwaltung | Nur ohne Kinder: kein Kind mit dieser Gruppe in `gruppen`, auch kein gesperrtes. Entfernt Gruppe, Gruppen-Code, wartende Anmeldungen und Wechsel von oder zu dieser Gruppe sowie eine offene Auflösungsanfrage. Papierkorbeintrag `art: 'gruppe'` mit `kinder: []`. Protokoll `'gruppe-geloescht'` (mit `gruppeId`). |
| `aufloesungBeantragen(gruppeId, wahl: AufloesungsWahl, datum): boolean` | GL dieser Gruppe oder Verwaltung | Die Gruppe hat Kinder. Bei `verschieben` existiert `zielGruppe` und ist nicht die Gruppe selbst. Es gibt noch keine offene Anfrage für die Gruppe. Protokoll `'aufloesung-beantragt'`. |
| `aufloesungZurueckziehen(id): boolean` | Wer beantragt hat, oder Verwaltung | Protokoll `'aufloesung-zurueckgezogen'`. |
| `aufloesungBestaetigen(id, stichtag): boolean` | nur Admin | Je Kind der Gruppe gilt die Wahl. **`verschieben`:** Das Kind verlässt die Gruppe, und eine `Wechselanfrage` mit `vonGruppe = gruppeId`, `vonGruppeName` (Schnappschuss), `nachGruppe = zielGruppe` und `vonId`/`vonName` = Admin entsteht. Ist das Kind schon in der Zielgruppe, gibt es keinen Wechsel. Ein schon offener Wechsel des Kindes wird ersetzt. **`herausnehmen`:** `ausGruppeNehmen`. **`nicht-mehr-dabei`:** `nichtMehrDabei`. Danach wie `leereGruppeLoeschen` (Papierkorb, Protokoll `'aufloesung-bestaetigt'` statt `'gruppe-geloescht'`). Die Anfrage verschwindet. |
| `gruppeAufloesenDirekt(gruppeId, wahl, stichtag): boolean` | nur Admin | Wie beantragen und bestätigen in einem Schritt, ohne liegen bleibende Anfrage. |
| `gruppeSamtKindernLoeschen(gruppeId, bestaetigung: { gruppenname: string; neuAngemeldet: boolean }, stichtag): boolean` | nur Admin | `gruppenname.trim()` muss genau `gruppe.name` sein, und `neuAngemeldet === true`. Kinder **nur** in dieser Gruppe werden über `kindEntfernen` gelöscht, Kinder mit weiteren Gruppen nur herausgenommen. Danach wie `leereGruppeLoeschen`, aber **ein** Papierkorbeintrag `art: 'gruppe'` mit allen `kinder`-Schnappschüssen und `gesehenVon: [ich().id]`. Protokoll: je gelöschtes Kind `'kind-geloescht'` (vor dem Entfernen), dann einmal `'massen-loeschung'` mit `gruppeId`. |
| `massenHinweisGesehen(eintragId): boolean` | Verwaltung | Fügt `ich().id` zu `gesehenVon` hinzu. |
| `personAnlegen(name: string): string \| null` | Verwaltung | Name getrimmt, 1–40 Zeichen. Neue Person mit `stufe: 'gl'`. Protokoll `'person-angelegt'` mit `zielPersonId`. In der Testversion gibt es keine Einladung per Mail, das steht als Kommentar dabei. |
| `glErnennen(personId, gruppeId): boolean` | Verwaltung | Die Person existiert, die Gruppe existiert, und die Person ist noch nicht in `leitung`. Dann `leitung.push`. Protokoll `'gl-ernannt'` mit `gruppeId` und `zielPersonId`. |
| `glEntfernen(personId, gruppeId): boolean` | Verwaltung | Die Person ist in `leitung`. Protokoll `'gl-entfernt'`. Die letzte GL einer Gruppe zu entfernen ist erlaubt, die Gruppe steht dann als „ohne Leitung“ da. |
| `rolleNehmen(personId): boolean` | Verwaltung | Nicht man selbst, keine Admins. Verantwortliche nur durch den Admin. Die Person verschwindet aus allen `leitung`-Listen, aus `demo.einteilungen` und aus `demo.personen`. Protokoll `'rolle-genommen'` (zuerst protokollieren, damit der Name noch gefunden wird). |
| `stufeSetzen(personId, stufe: 'gl' \| 'verantwortlich'): boolean` | nur Admin | Nicht man selbst, keine Admins (Paket 7). Ändert sich nichts, `false` ohne Protokoll. Protokoll `'stufe-geaendert'`. |

- **Falsche Rolle:** `false` bzw. `null`, keine Änderung, kein Protokoll. Je Aktion ein Test.
- **Selektoren** (im Aktionsmodul oder in `auswahl.svelte.ts`):
  - `offeneLoeschanfragen(): Loeschanfrage[]`
  - `offeneAufloesungen(): Aufloesungsanfrage[]`
  - `ungeseheneMassenHinweise(stichtag): Papierkorbeintrag[]`: nicht abgelaufen, `art: 'gruppe'`, `kinder.length > 0`, und `ich().id` nicht in `gesehenVon`
  - `gruppeOhneLeitung(g): boolean`

**Tests:** zu jeder Zeile der Tabelle die Rand- und Rechtefälle, insbesondere:
- Bei der Auflösung mit `verschieben` sieht die Zielgruppe die Anfrage mit dem alten Gruppennamen.
- Ein Kind, das zusätzlich bei den Minis ist, bleibt nach der Auflösung bei den Minis.
- Die Massen-Löschung mit falschem Namen oder ohne `neuAngemeldet` ändert nichts.
- Nach der Massen-Löschung und dem Wiederherstellen (Task 2) sind Gruppe und Kinder wieder da.
- `rolleNehmen` auf sich selbst oder einen Admin ergibt `false`.
- Eine Verantwortliche kann keine Verantwortliche absetzen, der Admin schon.
- `gruppeAnlegen('Füchse')` ergibt `fuechse-2`.

- [ ] Aktionen in Tabellenreihenfolge, je mit Test (rot, grün) → Selektoren → check, lint, Vitest `server` → Commit(s)

---

### Task 4: Verwaltungsseite: Karte, Gruppen, Leitung (Oberfläche)

**Files:**
- Create: `src/routes/leitung/verwaltung/+page.svelte`
- Create: `src/lib/components/verwaltung/GruppenVerwalten.svelte`, `GruppeAnlegen.svelte`, `LeitungVerwalten.svelte`
- Modify: `src/routes/leitung/+page.svelte` (Bereichskarte)
- Modify: `src/lib/components/gruppe/GruppeBearbeiten.svelte` oder `src/routes/leitung/gruppe/+page.svelte` („Gruppe auflösen…“)
- Create: `src/lib/components/verwaltung/GruppeAufloesen.svelte` (Dialog, auch von der Gruppenseite genutzt)
- Create: `src/routes/verwaltung.e2e.ts`

**Interfaces:**
- Consumes: Aktionen und Selektoren aus Task 2 und 3, `istVerwaltung`, `istAdmin`, `ich()`, `Umschalter`, `Bestaetigung`, `Knopf`, `MehrMenue`, `Leer`, `SeitenKopf`, `KindZuordnenDialog` (zum Nachsehen, wie Dialoge gebaut sind)

**Seite `/leitung/verwaltung`:**
- `SeitenKopf` mit `ueber="Leitungsraum"`, `titel="Verwaltung"` und dem Untertitel „Gruppen, Leitung und Anfragen für die ganze Jungschar.“
- Ohne Verwaltungsrolle steht nur `Leer` mit dem Titel „Kein Zugriff“ und dem Text „Diesen Bereich sehen nur Jungschar-Verantwortliche und Admin.“
- `Umschalter` mit Gruppen · Leitung · Anfragen ({n}) · Papierkorb. Anfragen und Papierkorb füllt Task 5, bis dahin steht dort `Leer`. Der Hash wählt den Teil vor wie in `planen`.

**Teil „Gruppen“ (`GruppenVerwalten`):**
- Je Gruppe eine Zeile mit Symbol und Name, Altersbereich, Anzahl Kinder und Leitungsnamen. Ohne GL steht dort die Marke „ohne Leitung“, mit offener Auflösungsanfrage „Auflösung beantragt“.
- Je Zeile ein `MehrMenue`:
  - „Bearbeiten…“ (vorhandener Dialog `GruppeBearbeiten` bzw. dessen Inhalt)
  - „Löschen…“ nur bei leerer Gruppe, mit Rückfrage „Die Gruppe {Name} wird gelöscht. Der Admin kann sie 30 Tage lang wiederherstellen.“
  - „Auflösen…“ bei Gruppe mit Kindern
  - nur Admin: „Samt Kindern löschen…“
- Hauptaktion des Teils: „Gruppe anlegen“ (Dialog: Name, Symbol, Alter von/bis, Prüfung über `gruppeEingabeFehler`).
- Unten ein Link „Nicht zugeordnet ({n}) →“ zur bestehenden Liste auf `/leitung/gruppe`. Dort nachsehen, wie die Liste angesprungen wird, z. B. über `OHNE_GRUPPE`.

**Dialog `GruppeAufloesen`:**
- Frage „Was passiert mit den {n} Kindern?“, als Radiogruppe:
  - „In eine andere Gruppe verschieben“ mit Auswahl der Zielgruppe. Darunter: „Die Leitung der neuen Gruppe nimmt sie an.“
  - „Nur aus der Gruppe nehmen“. Darunter: „Sie stehen dann bei den Verantwortlichen unter ‚Nicht zugeordnet‘.“
  - „Als ‚nicht mehr dabei‘ melden“. Darunter: „Sie werden gesperrt, und es entsteht je Kind eine Löschanfrage.“
- Ein Satz dazu: „Kinder, die auch in einer anderen Gruppe sind, bleiben dort.“
- **Admin:** Der Knopf heißt „Auflösen“ und führt `gruppeAufloesenDirekt` aus.
- **Sonst:** Der Knopf heißt „Anfrage an den Admin“ und führt `aufloesungBeantragen` aus. Danach die Meldung „Anfrage gestellt. Der Admin bestätigt die Auflösung.“
- **Auf der Gruppenseite** für die GL der Gruppe: „Gruppe auflösen…“ als seltene Aktion neben „Gruppe bearbeiten“, im `MehrMenue`, nicht als zweiter großer Knopf. Ist schon eine Anfrage offen, steht dort „Auflösung beantragt“ mit „Zurückziehen“.

**Dialog „Samt Kindern löschen“** (nur Admin):
- Text: „{n} Kinder werden gelöscht, {m} sind auch in einer anderen Gruppe und bleiben dort. Der Admin kann alles 30 Tage lang wiederherstellen. Alle Verantwortlichen bekommen einen Hinweis.“
- Feld „Zum Bestätigen den Gruppennamen eintippen“.
- Knopf „Erneut anmelden“. In der Testversion setzt er nur `neuAngemeldet`, danach steht dort „✓ Angemeldet“. Ein Satz dazu: „Testversion: Im Echtbetrieb meldest du dich hier mit Passkey oder Passwort neu an.“
- „Löschen“ (`gefahr`) geht erst, wenn beides erfüllt ist (`pruefen`).

**Teil „Leitung“ (`LeitungVerwalten`):**
- Liste aller Personen mit Name und Rolle (GL, Verantwortliche*r, Admin) und den Gruppen als Marken.
- Je Person mit GL-Rolle ein `MehrMenue`:
  - „Gruppe zuweisen…“ (Dialog mit Auswahl der Gruppen, in denen die Person noch nicht ist)
  - „Aus {Gruppe} nehmen“ je Gruppe
  - nur Admin: „Zu Verantwortlichen machen“ bzw. bei Verantwortlichen „Zur GL machen“
  - „Rolle nehmen…“ mit Rückfrage „{Name} sieht danach keine Kinder mehr und kommt nicht mehr in den Leitungsraum.“
- Für einen selbst und für Admins gibt es kein Menü und keinen Erklärsatz (Admins ändern kommt mit Paket 7).
- Hauptaktion des Teils: „Person hinzufügen“ (Dialog: Name, dazu optional gleich eine Gruppe). Der Satz dazu: „Im Echtbetrieb bekommt die Person eine Einladung per Mail.“

**Bereichskarte „Verwaltung“** im Leitungsraum (`routes/leitung/+page.svelte`, Array `bereiche`):
- Nur mit `istVerwaltung(ich())`. Pfad `/leitung/verwaltung`.
- Ein passendes Icon aus `Icon.svelte`, nimm ein vorhandenes, z. B. `einstellungen` oder `gruppen`. Ein neues Icon nur, wenn keins passt.
- Stand: „{n} Anfragen · {m} im Papierkorb“, bzw. „Keine offenen Anfragen“.
- Schnellweg: „Anfragen bearbeiten“ → `/leitung/verwaltung#anfragen`.

**E2E (`src/routes/verwaltung.e2e.ts`):**
- Katrin sieht keine Karte „Verwaltung“.
- „Kein Zugriff“ für die GL prüft ein Komponententest der Seite (`client`, Zustand mit `demo.rolle = 'leitung'`, `demo.ichId = 'p-katrin'`), nicht E2E: `page.goto` würde die Anmeldung auf Elternteil zurücksetzen.
- Theresa: Karte → Verwaltung → „Gruppe anlegen“ „Biber“ 🦫 6–8 → in der Liste mit „ohne Leitung“ → Leitung: Katrin „Gruppe zuweisen…“ Biber → die Marke Biber ist bei Katrin.
- Theresa: leere Gruppe Biber löschen → weg.
- Johanna (Admin): „Zu Verantwortlichen machen“ bei Maria → Rolle Verantwortliche*r.
- Theresa: Füchse „Auflösen…“ → verschieben nach Adler → „Auflösung beantragt“ → `kontoWechseln` zu Admin → Johanna sieht die Marke (die Bestätigung selbst kommt in Task 5 dazu).

- [ ] Seite und Gerüst mit Zugriffsschutz → Gruppen-Teil und Dialoge → Leitungs-Teil → Bereichskarte → Gruppenseite „Gruppe auflösen…“
- [ ] check, lint, Vitest `server` und `client`
- [ ] Playwright `src/routes/verwaltung.e2e.ts src/routes/leitung.e2e.ts`, dazu `/leitung/verwaltung` in die Liste „scrollt nicht seitwärts“ aufnehmen (in `startseite.e2e.ts` oder wo sie steht)
- [ ] Commit(s)

---

### Task 5: Anfragen, Papierkorb, „Bitte erledigen“, Löschen im Stammblatt, Eltern-Seite

**Files:**
- Create: `src/lib/components/verwaltung/AnfragenBearbeiten.svelte`, `Papierkorb.svelte`
- Modify: `src/routes/leitung/verwaltung/+page.svelte`
- Modify: `src/lib/leitung.ts` (`aufgaben`, + `leitung.spec.ts`), `src/routes/leitung/+page.svelte`
- Modify: `src/lib/components/gruppe/KindVerwalten.svelte` (Löschen für die Verwaltung)
- Modify: `src/lib/components/meinkind/EinwilligungenRechte.svelte` (Ablehnung und Pass sichern)
- Modify: `src/routes/verwaltung.e2e.ts`, ggf. `src/routes/meinkind.e2e.ts`

**Interfaces:**
- Consumes: alles aus Task 2 bis 4, `loeschanfrageUeberfaellig`, `loeschFrist`, `papierkorbRestTage`, `begruendungFehler`

**Teil „Anfragen“:**
- **Löschanfragen** (zuerst die überfälligen):
  - Je Zeile: Kindname, Gruppen, Grund („Eltern beantragen die Löschung“ bzw. „{vonName} meldet: nicht mehr dabei“), Datum.
  - Bei Eltern-Anträgen zusätzlich „Frist bis {loeschFrist}“, überfällig mit Marke „seit über 2 Wochen offen“.
  - Knöpfe:
    - „Löschen“ (`gefahr`) mit Rückfrage „{Vorname} wird gelöscht. Der Admin kann das 30 Tage lang wiederherstellen.“
    - im `MehrMenue` bei Eltern „Ablehnen…“ (Dialog mit Pflichtfeld „Begründung für die Familie“, 10–300 Zeichen und Zähler) bzw. bei „nicht mehr dabei“ „Doch behalten“ (Rückfrage: „{Vorname} wird entsperrt und steht dann unter ‚Nicht zugeordnet‘.“)
- **Auflösungsanfragen:**
  - Je Zeile: „{vonName} möchte {Gruppe} auflösen“ und die Wahl als Satz, z. B. „Kinder → Adler“.
  - Admin: „Bestätigen“ mit Rückfrage, die die Folgen nennt wie im Dialog aus Task 4.
  - Wer beantragt hat bzw. Verwaltung: „Zurückziehen“ im `MehrMenue`.
  - Verantwortliche sehen den Satz „Wartet auf den Admin.“
- **Massen-Hinweise** (`ungeseheneMassenHinweise`): „{vonName} hat die Gruppe {Name} samt {n} Kindern gelöscht ({Datum}).“ mit dem Knopf „Zur Kenntnis genommen“.
- Ohne Einträge: `Leer` „Keine offenen Anfragen“.

**Teil „Papierkorb“:**
- Je Eintrag: was („Kind Lena Berger“ bzw. „Gruppe Biber“ bzw. „Gruppe Füchse samt 9 Kindern“), „gelöscht am {Datum} von {Name}“ und „noch {n} Tage“.
- Nur der Admin: „Wiederherstellen“ (kein Rückfrage-Dialog, mit Meldung). Klappt es nicht, weil eine ID inzwischen wieder vergeben ist, kommt die Meldung „Das geht nicht mehr, weil es inzwischen einen Eintrag mit gleicher Kennung gibt.“
- Verantwortliche sehen den Satz „Wiederherstellen kann nur der Admin.“
- Oben ein Satz: „Gelöschtes bleibt 30 Tage hier und ist danach endgültig weg.“

**„Bitte erledigen“ für Verantwortliche und Admin** (`aufgaben` in `lib/leitung.ts`, neue optionale Felder, je mit Test):
- `loeschanfragen: number` → „{n} Löschanfrage(n) zu bearbeiten“, Pfad `/leitung/verwaltung#anfragen`.
- `loeschanfragenUeberfaellig: number` → eine eigene, dringende Zeile „{n} Löschantrag/-anträge von Eltern seit über 2 Wochen offen“.
- `aufloesungen: number` (nur Admin) → „{n} Gruppe(n) auflösen bestätigen“.
- `massenHinweise: number` → „{n} Massen-Löschung(en) zur Kenntnis nehmen“.
- Die Startseite füllt diese Felder nur bei `istVerwaltung(ich())`. Für GL bleiben sie 0.

**Stammblatt (`KindVerwalten.svelte`):** Für die Verwaltung kommt im ⋯-Menü „Löschen…“ dazu (`gefahr`, Rückfrage wie oben). Danach geht es zurück zu `/leitung/gruppe` mit der Meldung „{Vorname} ist im Papierkorb.“ Für GL gibt es den Eintrag nicht.

**Eltern-Seite (`EinwilligungenRechte.svelte`):**
- Steht `kind.loeschAblehnung` da und gibt es keine offene Anfrage, erscheint eine `InfoBox`: „Eure Löschanfrage vom … wurde nicht umgesetzt. Begründung: {begruendung}. Bei Fragen meldet euch bei der Jungschar-Leitung. Ihr könnt euch auch bei der Datenschutzbehörde beschweren.“
- Ist eine Anfrage offen, steht beim Text „Löschung beantragt am …“ zusätzlich ein Link „Abenteuer-Pass vorher sichern“ → `/mehr/pass` (Spez. §5: Angebot vor dem Löschen).

**E2E (in `verwaltung.e2e.ts`):**
- Theresa sieht in „Bitte erledigen“ die überfällige Start-Löschanfrage → Anfragen → „Ablehnen…“ ohne Begründung geht nicht → mit Begründung → weg.
- Katrin meldet ein Kind „nicht mehr dabei“ (vorhandener Ablauf, wie in `leitung.e2e.ts`) → `kontoWechseln` zu Theresa → Anfragen → „Löschen“ → Papierkorb zeigt das Kind ohne „Wiederherstellen“ → `kontoWechseln` zu Admin → „Wiederherstellen“ → das Kind steht unter „Nicht zugeordnet“.
- Admin: Füchse „Samt Kindern löschen…“: Der Knopf ist gesperrt, bis Name und „Erneut anmelden“ erfüllt sind → gelöscht → `kontoWechseln` zu Theresa → Hinweis in „Bitte erledigen“ → „Zur Kenntnis genommen“ → weg.
- Auflösung aus Task 4 zu Ende: Johanna bestätigt → als Maria (Adler) … Maria hat keinen eigenen Anmeldeknopf. Prüfe stattdessen als Admin auf der Gruppenseite Adler, dass die Wechsel-Anfragen mit „von Füchse“ da sind.

- [ ] Anfragen-Teil → Papierkorb-Teil → `aufgaben` mit Tests → Startseite → Stammblatt-Löschen → Eltern-Seite
- [ ] check, lint, Vitest `server` und `client`
- [ ] Playwright `src/routes/verwaltung.e2e.ts src/routes/leitung.e2e.ts src/routes/meinkind.e2e.ts`
- [ ] Commit(s)

---

### Task 6: Sichtprüfung, Doku, PR (Controller)

- [ ] Build, Vorschau, Sichtprüfung in Brave als Theresa und Johanna, dazu 390-px-Screenshots per Playwright: Verwaltung (alle vier Teile), Dialog „Samt Kindern löschen“, Leitungsraum mit Karte.
- [ ] **Prüfliste** `docs/datenschutz-pruefliste.md`, neue Punkte:
  - Papierkorb 30 Tage auch bei Löschanträgen der Familie (Spez. §8 Nr. 7)
  - Ablehnung eines Löschantrags nur mit Begründung an die Familie, mit Hinweis auf die Beschwerde (Art. 12 Abs. 4)
  - Massen-Löschung mit erneuter Anmeldung (im Backend echte Re-Authentifizierung) und Benachrichtigung aller Verantwortlichen
  - Papierkorb nächtlich im Backend leeren, auch Datei-Anhänge (kommt mit 5b)
  - Rollen als Positivliste (unbekannte Rolle = minimale Rechte), im Backend genauso
- [ ] STAND.md §0: 5a erledigt, als Nächstes 5b (Inhalt siehe oben), dann 6 und 7. Die Startdaten (Löschanfrage) erwähnen.
- [ ] Gedächtnis `project_jungschar_idea.md` aktualisieren.
- [ ] Gesamt-Review (eigener Durchgang) → PR, Checks, Squash-Merge.
