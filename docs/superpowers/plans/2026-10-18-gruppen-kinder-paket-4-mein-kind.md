# Gruppen und Kinder verwalten · Paket 4: Mein Kind

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eltern, Jugendliche ab 14 und Mitglieder ab 18 pflegen die Daten selbst (Spez. §3.2, §4.2–4.5):
- **Kinder und Daten pflegen:**
  - Eine Seite „Meine Kinder“ bzw. „Meine Daten“ mit dem Stammblatt jedes eigenen Kindes.
  - Ausfüllen und Ändern: Stammdaten, Erlaubnisse, Abholung, Notfallkarte.
  - Einwilligung einmal mit Datum.
  - Widerruf: Gesundheitsdaten erst nach den angemeldeten Aktionen, Fotos ab sofort.
- **Vorschläge der GL:** bestätigen oder ablehnen. Beim Ablehnen kommt der alte Wert zurück.
- **Kind anmelden:**
  - Mit dem Gruppen-Code: Die Anmeldung wartet dann auf die GL.
  - Mit dem Einladungs-Link: Das Kind wird mit dem Konto verbunden.
- **Weitere Wege:** zweites Elternteil einladen, Löschung beantragen, „Daten noch aktuell?“ im neuen Jungscharjahr.
- **Jugendliche ab 14:** Sie wählen, ob die Eltern alles sehen oder nur Zustimmungen.
- **Mitglied ab 18:** in der Test-Anmeldung freigeschaltet.

**Architecture:**
- **Konten:** Neben `demo.ichId` (Leitungsperson) gibt es `demo.kontoId` für Konten von Eltern, Jugendlichen und Mitgliedern. `Kind` bekommt `eltern: string[]` (Konto-IDs), `selbst?: string` (eigenes Konto ab 14) und `einwilligung`.
- **`familie.ts`:** wird aus `demo.kinder` abgeleitet. Es gibt keine zweite Datenquelle für Kinder mehr. Die Farbe je Kind bleibt eine Anzeige-Eigenschaft.
- **Regeln:** Reine Regeln (Einwilligung, Widerruf, Daten-aktuell) stehen in `src/lib/verwaltung/einwilligung.ts`.
- **Aktionen:** Die Aktionen der Eltern stehen in `zustand.svelte.ts` und protokollieren mit `wer = demo.kontoId`.
- **Oberfläche:**
  - Die Seite heißt `/mehr/kinder` (Übersicht) bzw. `/mehr/kinder/[kind]` (Stammblatt der Familie). Sie verwendet die Stammblatt-Bausteine aus Paket 2 wieder.
  - Der Eintrag steht bei den Eltern in der bestehenden Gruppe „Familie“ (wie Infos und Abenteuer-Pass). Bei Jugendlichen und Mitgliedern steht er unter „Mehr“. Ein neuer Punkt in der unteren Leiste kommt nicht dazu.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`, `client`), Playwright (`handy`, `pc`).

## Global Constraints

- Spezifikation: `docs/superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md` §3.2 (Vorschläge), §4.2 (mehrere Erziehungsberechtigte), §4.3 (Jugendliche), §4.5 (Einwilligung).
- **Einwilligung:**
  - Beim ersten Ausfüllen bestätigen die Eltern **einmal** Datenschutzinfo, Gesundheitsdaten (Notfallkarte) und Fotos, jeweils mit Datum. Gesundheitsdaten und Fotos sind **getrennt** widerrufbar.
  - Ohne Einwilligung in Gesundheitsdaten bleibt die Notfallkarte leer und ist als „nicht ausgefüllt“ markiert. Das Kind darf trotzdem dabei sein.
- **Widerruf Gesundheitsdaten:**
  - Er wird erst nach dem Ende aller Aktionen wirksam, für die das Kind schon angemeldet ist. Der Eltern-Text dazu: „Die Notfallkarte bleibt bis Ende von {Aktion} ({Datum}) für die Lagerleitung sichtbar, damit {Vorname} sicher versorgt ist.“
  - Die GL sehen „✎ Widerruf läuft bis {Datum}“.
  - Danach gilt die Notfallkarte als nicht eingewilligt und wird ausgeblendet. Gelöscht wird nichts automatisch, die Daten löscht der Admin (Paket 5).
- **Widerruf Fotos:** gilt ab sofort (`erlaubnisse.fotos = false`). Dazu der ehrliche Hinweis: „Alte Fotos werden nicht durchsucht. Nennt uns ein konkretes Foto, dann entfernen wir es. Gedrucktes bleibt.“
- **Fotos 14–17:** Es braucht die Zustimmung der Jugendlichen **und** eines Elternteils (KJS Linz). Fehlt eine davon, gilt „nein“.
- **Jugendliche 14–17:** Die Eltern bleiben immer verbunden. Die Jugendlichen wählen „Alles“ oder „Nur Zustimmungen“. Bei „Nur Zustimmungen“ sehen die Eltern Stammblatt und Notfallkarte nicht, nur Anfragen, die eine Zustimmung brauchen.
- **Vorschläge:**
  - **Bestätigen:** Der Vorschlag verschwindet, der Wert bleibt.
  - **Ablehnen:** Das Feld wird auf `vorher` zurückgesetzt. Bei Allergien: `vorher === true` heißt wieder hinzufügen, `false` heißt entfernen. Bei Erlaubnissen wird der Wert inklusive `undefined` zurückgesetzt.
  - Beides wird protokolliert.
- **Gruppen-Code und Einladung:** Sie gelten nur, wenn `istGueltig(erstellt, stichtag)` zutrifft. Eine Einladung lässt sich nur einmal einlösen.
- **Nichts wird automatisch gelöscht.** „Löschung beantragen“ erzeugt eine `Loeschanfrage` mit dem Grund `'eltern'`. Nach 2 Wochen erinnert die App die Verantwortlichen, das kommt in Paket 5.
- **„Daten noch aktuell?“:** Diese Karte erscheint nur in September und Oktober (`istJahreswechselZeit`), und nur wenn das Kind seit dem 1. September des laufenden Jahres nicht bestätigt wurde.
- **Datenschutz:** Eltern sehen den „Hinweis für die Leitung“ (Spez. §3.1). Das Kind-Protokoll kommt in Paket 6.
- Nur Fantasiedaten. Oberflächentexte Deutsch, echte Umlaute, Gendern mit `*`. Keine Mails, Links und Codes nur simuliert.
- „wird protokolliert“ steht nirgends in der Oberfläche.
- **Navigation schlank:** kein neuer Punkt in der unteren Leiste.
- **Design:**
  - Tokens verwenden, keine `transform`-Hover-Effekte.
  - Touch-Ziele mindestens 44 px. Bei 390 px kein seitliches Scrollen.
  - Dialoge über `Bestaetigung.svelte` mit `pruefen`.
  - Für die Darstellung die Stammblatt-Bausteine aus `src/lib/components/stammblatt/` wiederverwenden.
- Zeitregeln sind rein und bekommen den `stichtag` als Parameter. Kein `Date.now()` in den Regeln.
- Importe: in Komponenten `#lib/...` mit Endung. Innerhalb von `src/lib` relativ ohne Endung. `zustand.svelte.ts` importiert nicht `auswahl.svelte.ts`.
- **E2E:** `test`/`expect` aus `../lib/e2e-hilfen`. Dieser Fixture meldet als Elternteil an.
  - Für Sophie: `kontoWechseln(page, /Sophie/)`.
  - Für das Mitglied: `kontoWechseln(page, /Mitglied ab 18/)`.
  - Nach `page.goto` ist man wieder Elternteil.
  - `exact: true`, wo Namen überlappen können.
- **RAM ist knapp:** lokal nur die betroffenen Playwright-Dateien laufen lassen. Den vollen Lauf macht CI.
- **Git:**
  - Branch `feat/mein-kind` (schon angelegt). Nur explizite Pfade stagen, danach `git show --stat HEAD`.
  - Commit-Nachrichten enden mit:
    ```
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_01C8xC1Xza2FRz4CiM1F1Z84
    ```

Alle Befehle laufen in `apps/web`.

---

### Task 1: Konten und eine Quelle für Kinder

**Files:**
- Modify: `src/lib/verwaltung/modell.ts`
- Modify: `src/lib/demo/verwaltung.ts` (+ `verwaltung.spec.ts`)
- Modify: `src/lib/demo/zustand.svelte.ts` (+ `zustand.spec.ts`)
- Modify: `src/lib/demo/konten.ts` (+ `konten.spec.ts`), `src/lib/demo/sitzung.svelte.ts` (+ spec)
- Modify: `src/lib/demo/familie.ts` (+ `familie.spec.ts`), alle Leser (`KindAuswahl`, `KindMarke`, `TerminZeile`, `routes/+page.svelte`, `aktionen/[id]`, `einstellungen`, `kalender`, `mehr/infos`, `mehr/pass`, `minis`, `anmelden`)
- Modify: `src/routes/anmelden/+page.svelte` (Mitglied ab 18 freischalten)

**Modell:**

```ts
export type KontoArt = 'eltern' | 'jugend' | 'mitglied';
/** Konto ohne Leitungsrolle (Spez. §4). */
export type Konto = { id: string; name: string; art: KontoArt };

export type Einwilligung = {
	/** Datum der Bestätigung von Datenschutzinfo/Gesundheitsdaten/Fotos; fehlt = noch nicht. */
	datenschutz?: string;
	gesundheit?: { am: string; widerrufenAm?: string; wirksamAb?: string };
	fotos?: { am: string; widerrufenAm?: string };
	/** 14–17: Zustimmung der Jugendlichen selbst zu Fotos. */
	fotosSelbst?: { am: string; widerrufenAm?: string };
};

// Kind erweitern:
eltern: string[];            // Konto-IDs der Erziehungsberechtigten
selbst?: string;             // eigenes Konto (ab 14)
sichtbarFuerEltern?: 'alles' | 'zustimmungen'; // nur mit eigenem Konto, Standard 'alles'
einwilligung: Einwilligung;
bestaetigtAm?: string;       // „Daten noch aktuell?“
```

`WartendeAnmeldung` bekommt `elternKontoId: string`. `Loeschanfrage.grund` hat schon `'eltern'`. `ProtokollAktion` ergänzen um: `'kind-bearbeitet' | 'einwilligung-erteilt' | 'einwilligung-widerrufen' | 'vorschlag-bestaetigt' | 'vorschlag-abgelehnt' | 'kind-angemeldet' | 'einladung-eingeloest' | 'elternteil-eingeladen' | 'loeschung-beantragt' | 'daten-bestaetigt' | 'sichtbarkeit-geaendert'`.

**Startdaten:**
- Konten:
  - `{ id: 'k-familie-berger', name: 'Familie Berger', art: 'eltern' }`
  - `{ id: 'k-sophie', name: 'Sophie', art: 'jugend' }`
  - `{ id: 'k-familie-mayr', name: 'Familie Mayr', art: 'eltern' }`
  - `{ id: 'k-elias', name: 'Elias', art: 'mitglied' }`
- Lena und Jonas Berger: `eltern: ['k-familie-berger']`. Jonas ist zusätzlich in `'minis'` (Sondergruppe, wie bisher in `familie.ts`).
- Einwilligungen: Lena hat alle drei am `'2026-09-10'`, Jonas nur die Datenschutzinfo, also Gesundheitsdaten offen. Das zeigt den Fall „Notfallkarte nicht ausgefüllt“.
- **Sophie Mayr** wird ein echtes `Kind`:
  - `id: 'k-sophie'`, `gruppen: ['minis']`, `geburtsdatum: '2011-04-02'` (15)
  - `eltern: ['k-familie-mayr']`, `selbst: 'k-sophie'`, `sichtbarFuerEltern: 'alles'`
  - Einwilligung vollständig, `fotosSelbst` gesetzt
- **Elias Pichler** (19, Mitglied ab 18, Mini):
  - `id: 'k-elias'`, `gruppen: ['minis']`, `geburtsdatum: '2007-02-11'`
  - `eltern: []`, `selbst: 'k-elias'`
- Alle anderen Kinder: `eltern: []`. Ihre Eltern haben in der Testversion kein Konto. Einwilligung leer, außer bei Kindern mit vorhandenen Notfalldaten: Dort sind alle drei auf `'2026-09-01'` gesetzt, damit die bestehenden Notfallkarten gültig bleiben.

**Zustand:**
- Neu: `demo.konten`, `demo.kontoId: string | null`.
- `anmelden(ansicht)` setzt `demo.kontoId` über `konten[ansicht].konto`. In `konten.ts` bekommt jede Familien- bzw. Jugend-Ansicht ein Feld `konto`: `eltern → 'k-familie-berger'`, `jugend → 'k-sophie'`, neue Ansicht `mitglied → 'k-elias'` (rolle `'jugend'`, titel `'Mitglied ab 18'`, name `'Elias'`, zusatz `'19 Jahre'`).
- `demo.ichId` bleibt die Leitungsperson (unverändert).
- `protokollieren`: `wer` ist `demo.kontoId`, wenn `demo.rolle !== 'leitung'`. `werName` kommt dann aus `demo.konten`.
- `demoZuruecksetzen` setzt alles zurück.

**`familie.ts`** wird aus dem Zustand abgeleitet:
- `eigeneKinder(rolle)` heißt jetzt `eigeneKinder()`.
  - Eltern: Kinder mit `kontoId` in `eltern`.
  - Jugend und Mitglied: das Kind mit `selbst === kontoId`.
- `FamilienKind` bleibt als Anzeige-Typ (`farbe` nach Index in der Familie, `gruppen`).
- `familie.name` kommt aus dem Konto.
- `jugendliche` als Konstante fällt weg. Leser wie Startseite und Minis nehmen `eigeneKinder()[0]`.
- `termineFuer` und `meineMinis` arbeiten über `eigeneKinder()`.
- Die Datei heißt danach **`familie.svelte.ts`**, wenn sie Runen-Zustand liest. Bleibt der Name, muss sie trotzdem in Vitest `server` laufen, wie `auswahl.svelte.ts`. Alle Importe anpassen.

**Test-Anmeldung:** Der Knopf „Als Mitglied ab 18 anmelden“ ist aktiv und führt zur Startseite.

**Tests:**
- `familie.spec.ts` auf den Zustand umstellen. Die Familie Berger sieht Lena und Jonas, Sophie sieht nur sich selbst, Elias nur sich selbst.
- `konten.spec.ts`: Ansicht `mitglied`.
- `sitzung.spec.ts`: `kontoId` wird gesetzt.
- `zustand.spec.ts`: Ein Protokoll-Eintrag als Elternteil hat `wer: 'k-familie-berger'` und `werName: 'Familie Berger'`.
- E2E: Die bestehenden Tests müssen grün bleiben. Neu: Mitglied ab 18 anmelden zeigt „Hallo, Elias“.

- [ ] Steps: Modell → Startdaten → Zustand und Konten → `familie` umstellen (mit `npm run check` als Wegweiser) → Tests → `npm run check`, `npm run lint`, Vitest `server` und `client`, Playwright `src/routes/startseite.e2e.ts src/routes/konten.e2e.ts src/routes/anmeldung.e2e.ts src/routes/bereiche.e2e.ts` → Commit(s).

---

### Task 2: Regeln und Aktionen für Eltern und Jugendliche

**Files:**
- Create: `src/lib/verwaltung/einwilligung.ts`, `src/lib/verwaltung/einwilligung.spec.ts`
- Modify: `src/lib/demo/zustand.svelte.ts` (+ spec), `src/lib/demo/auswahl.svelte.ts` oder `familie` (Selektoren)

**Reine Regeln (`einwilligung.ts`):**
- `gesundheitGueltig(e: Einwilligung, stichtag): boolean`
  - Eingewilligt und nicht widerrufen → `true`.
  - Widerrufen, aber `stichtag < wirksamAb` → `true`.
  - Sonst `false`.
- `widerrufLaeuftBis(e, stichtag): string | undefined`: Wenn widerrufen und noch nicht wirksam, liefert sie `wirksamAb`.
- `widerrufWirksamAb(kindId, termine: KalenderTermin[], stichtag): { datum: string; titel?: string }`
  - Ausgangswert: Der späteste Tag (`ende`, sonst `start`), an dem eine Aktion mit `fuer` das Kind enthält und am oder nach dem Stichtag endet.
  - **Wirksam** ist der **Folgetag** dieses Tages.
  - Gibt es keine solche Aktion, wird der Widerruf sofort wirksam, also mit `datum = stichtag`.
  - `titel` ist der Name der letzten Aktion.
- `fotosErlaubt(kind, stichtag): boolean`
  - Unter 14 oder ohne eigenes Konto: Einwilligung der Eltern (`fotos` ohne `widerrufenAm`) **und** `erlaubnisse.fotos !== false`.
  - Von 14 bis 17 mit eigenem Konto: zusätzlich `fotosSelbst` ohne `widerrufenAm`.
  - Ab 18 und `selbst` gesetzt: nur `fotosSelbst`.
- `datenAktuellFaellig(kind, stichtag): boolean`: `istJahreswechselZeit(stichtag)` und (`!bestaetigtAm` oder `bestaetigtAm < '{jahr}-09-01'`).
- `elternSehenAlles(kind): boolean`: `!kind.selbst || kind.sichtbarFuerEltern !== 'zustimmungen'`.

**Aktionen** (protokolliert, nie Inhalt, `wer = demo.kontoId`):

| Funktion | Verhalten |
|---|---|
| `kindBearbeiten(kindId, aenderung: Partial<Pick<Kind,'rufname'|'geburtsdatum'|'tshirt'>> & { erlaubnisse?, abholung?, notfall? }, stichtag)` | Nur für eigene Kinder (Eltern, oder das Kind selbst mit eigenem Konto). `notfall` nur mit gültiger Einwilligung in Gesundheitsdaten, sonst `false`. Validierung: Name der Abholperson und Kontakt nicht leer, höchstens 2 Notfallkontakte, Telefon nicht leer. Gibt es keine Änderung, `false` ohne Protokoll. |
| `einwilligen(kindId, art: 'datenschutz'\|'gesundheit'\|'fotos'\|'fotosSelbst', stichtag)` | Setzt `am`, entfernt einen alten Widerruf. `fotosSelbst` nur für das Kind selbst mit eigenem Konto. |
| `widerrufen(kindId, art: 'gesundheit'\|'fotos'\|'fotosSelbst', stichtag, termine)` | Gesundheitsdaten: `widerrufenAm` und `wirksamAb` über `widerrufWirksamAb`. Fotos: `widerrufenAm`, dazu `erlaubnisse.fotos = false`. Gibt `{ wirksamAb, titel? }` bzw. `true` zurück. |
| `vorschlagBestaetigen(kindId, vorschlagId)` | Der Vorschlag verschwindet. |
| `vorschlagAblehnen(kindId, vorschlagId)` | Setzt nach `vorher` zurück und entfernt den Vorschlag. |
| `datenBestaetigen(kindId, stichtag)` | Setzt `bestaetigtAm`. |
| `sichtbarkeitSetzen(kindId, wert)` | Nur das Kind selbst mit eigenem Konto, das 14 bis 17 ist. |
| `loeschungBeantragen(kindId, stichtag)` | Erzeugt eine `Loeschanfrage` mit dem Grund `'eltern'`. Höchstens eine offene pro Kind. |
| `elternteilEinladen(kindId, stichtag)` | Erzeugt eine `Einladung` für dieses Kind (wie bei der GL) und gibt den Code zurück. |
| `codeEinloesen(code, stichtag, daten?: { vorname, nachname, geburtsdatum? })` | **Einladungscode:** gültig, nicht eingelöst und das Kind ist aktiv. Dann `kind.eltern.push(kontoId)`, `eingeloest = true`, Ergebnis `{ art: 'einladung', kindId }`. **Gruppen-Code:** gültig, `daten` Pflicht. Dann entsteht eine `WartendeAnmeldung` mit `elternKontoId = kontoId` und `elternName` aus dem Konto, Ergebnis `{ art: 'anmeldung', gruppeId }`. Codes werden ohne Beachtung der Groß- und Kleinschreibung verglichen, Leerzeichen getrimmt. **Ungültig oder abgelaufen:** `{ fehler: 'ungueltig' \| 'abgelaufen' }`. |

`anmeldungBestaetigen` (aus Paket 3) übernimmt `elternKontoId` in `kind.eltern` des neuen Kindes.

**Selektoren:** `meineKinder()` (`eigeneKinder` als `Kind[]` aus dem Zustand) und `darfIchBearbeiten(kind)`.

**Tests:** Für jede Regel und Aktion die Randfälle aus der Tabelle. Insbesondere:
- **Widerruf mit angemeldeter Aktion:** Seeds prüfen, ob Lena in einem Aktion-Termin mit `fuer` steht. Sonst eine Aktion im Test konstruieren, z. B. Herbstausflug. `wirksamAb` ist dann der Folgetag. Vorher gilt `gesundheitGueltig === true`, danach `false`.
- **Ablehnen stellt `vorher` wieder her,** auch `undefined` bei einer Erlaubnis.
- **`codeEinloesen`:** abgelaufen nach 14 Tagen. Groß- und Kleinschreibung zählt nicht. Eine Einladung lässt sich nicht zweimal einlösen.
- **`fotosErlaubt`:**
  - Bei Sophie (15) braucht es beide Zustimmungen.
  - Bei Elias (19) reicht seine eigene.

- [ ] Steps: Regeln (rot, grün) → Aktionen mit Tests → Selektoren → check, lint, Vitest `server` → Commit(s).

---

### Task 3: Seite „Meine Kinder“ / „Meine Daten“

**Files:**
- Create: `src/routes/mehr/kinder/+page.svelte` (Übersicht), `src/routes/mehr/kinder/[kind]/+page.svelte` + `+page.ts` (`entries` aus den Startkindern, wie beim Leitungs-Stammblatt; Sichtbarkeit in der Seite)
- Create: Komponenten unter `src/lib/components/meinkind/`: `EinwilligungKarte.svelte`, `VorschlaegeBestaetigen.svelte`, `StammdatenBearbeiten.svelte`, `ErlaubnisseBearbeiten.svelte`, `AbholungBearbeiten.svelte`, `NotfallkarteBearbeiten.svelte`
- Modify: `src/lib/navigation.ts` (+ spec):
  - Eltern bekommen in `familienEintraege` den Eintrag „Meine Kinder“ (`/mehr/kinder`, Icon passend aus `Icon.svelte`).
  - Jugend und Mitglied bekommen unter „Mehr“ den Eintrag „Meine Daten“. Am PC steht er in `pcNavigation[1]` nur für diese Rollen, oder als eigene kleine Gruppe „Ich“. Wähle die schlankste Lösung, die zu `seitenNavigation` passt, und begründe sie.
- Modify: `src/routes/einstellungen/+page.svelte`: Die Familienkarte verlinkt jedes Kind auf `/mehr/kinder/[kind]`.

**Übersicht:**
- Eine Karte je eigenem Kind mit Initiale und Farbe, Gruppen und Alter. Dazu Marken: „Notfallkarte nicht ausgefüllt“, „{n} Vorschlag zu bestätigen“, „Widerruf läuft bis …“, „Daten bestätigen“ (wenn fällig).
- Bei Jugendlichen und Mitgliedern gibt es nur die eigene Karte bzw. die Seite direkt.

**Stammblatt der Familie** (Handy: Abschnitte zum Aufklappen wie bei der Leitung; PC: zweispaltig ohne Kinderliste):
- **Oben:**
  - `EinwilligungKarte`, wenn die Datenschutzinfo noch nicht bestätigt ist. Text: kurz, was gespeichert wird und wer es sieht. Drei Schalter (Datenschutzinfo Pflicht für „Weiter“, Gesundheitsdaten optional, Fotos optional), Knopf „Bestätigen“.
  - `VorschlaegeBestaetigen`: je Vorschlag „{aenderungText} · vorgeschlagen von {vonName} am {datum}“ mit den Knöpfen „Passt so“ (bestätigen) und „Stimmt nicht“ (ablehnen, mit Rückfrage „Der alte Wert wird wiederhergestellt.“).
  - „Daten noch aktuell?“, wenn fällig: Knöpfe „Ja, alles aktuell“ und „Ansehen“ (springt zu den Stammdaten).
- **Abschnitte:**
  - **Stammdaten** mit „Bearbeiten“: Rufname, Geburtsdatum, T-Shirt.
  - **Erlaubnisse:** Raster plus „Bearbeiten“. Im Dialog je Erlaubnis Ja/Nein; „Fotos“ verweist auf die Einwilligung.
  - **Abholung:** Liste plus Hinzufügen und Entfernen.
  - **Notfallkarte:** Ohne gültige Einwilligung steht dort „Nicht ausgefüllt“ und der Knopf „Einwilligen und ausfüllen“. Mit Einwilligung: zwei Kontakte, Allergene (Mehrfachauswahl der 14 Allergene), Medikamente, Ernährung (`isst alles`/`vegetarisch`/`vegan`).
  - **Hinweis der Leitung** (nur lesen).
  - **Abenteuer-Pass** (Ausweis-Karte aus Paket 2, ohne Entfernen-Menü).
  - **Einwilligungen und Rechte** (unten):
    - Stand je Einwilligung mit Datum, dazu „Widerrufen…“ und „Erneut einwilligen“. Beim Widerruf der Gesundheitsdaten steht im Dialog der Text mit Aktion und Datum, beim Widerruf der Fotos der ehrliche Hinweis.
    - „Zweites Elternteil einladen“ (zeigt den Einladungs-Link wie bei der GL, nur für Eltern).
    - „Löschung beantragen“: gefährlich, mit Rückfrage. „Die Verantwortlichen bekommen die Anfrage und bestätigen sie innerhalb eines Monats. Bis dahin bleibt alles, wie es ist.“
- **Jugendliche 14–17** (eigenes Konto): zusätzlich die Karte „Was sehen deine Eltern?“ mit den Optionen „Alles“ und „Nur Zustimmungen“ (`Umschalter`) und einer kurzen Erklärung. Für Fotos gibt es eine eigene Zustimmung „Ich bin einverstanden“.
- **Eltern eines Jugendlichen mit „Nur Zustimmungen“:** Die Seite zeigt nur „{Vorname} hat entschieden, dass ihr nur Zustimmungen seht.“ und die Einwilligungen. Abschnitte mit Daten erscheinen nicht.
- **Rechte:** `darfIchBearbeiten` für Bearbeiten. Kinder, die nicht zum Konto gehören, zeigen „Dieses Kind gehört nicht zu deinem Konto.“

**Leitungs-Stammblatt:** Bei laufendem Widerruf steht die Marke „✎ Widerruf läuft bis {datum}“. Ist er wirksam, steht in der Notfallkarte „Keine Einwilligung (widerrufen)“ statt der Daten.

**E2E (neue Datei `src/routes/meinkind.e2e.ts`):**
- Elternteil → Meine Kinder: Lena und Jonas. Jonas hat „Notfallkarte nicht ausgefüllt“ → „Einwilligen und ausfüllen“ → Kontakt eintragen → gespeichert.
- Elternteil: Erlaubnis „Rad“ ändern. Als Leiter*in (`alsLeitung` + in der App navigieren) zeigt das Stammblatt den neuen Wert.
- Katrin macht einen Vorschlag für Lena (Allergie „Eier“) → zurück zum Elternteil per `kontoWechseln` (ohne `goto`!) → „Stimmt nicht“ → Eier ist weg.
- Sophie: „Nur Zustimmungen“ wählen → als Elternteil … Sophie gehört zur Familie Mayr, nicht Berger. Dieser Fall wird deshalb als Unit-Test von `elternSehenAlles` und als Komponententest der Seite geprüft, nicht E2E.
- Mitglied ab 18: Meine Daten zeigt Elias.
- Gesundheitsdaten widerrufen zeigt den Text mit Datum.

- [ ] Steps: Navigation (+ Test) → Komponenten → Seiten → Leitungs-Stammblatt-Marke → check, lint, Vitest `server` und `client` → Playwright `src/routes/meinkind.e2e.ts src/routes/leitung.e2e.ts src/routes/startseite.e2e.ts` (dort `/mehr/kinder` in die Liste „scrollt nicht seitwärts“ aufnehmen) → Commit(s).

---

### Task 4: Kind anmelden, Einladung einlösen, „Daten noch aktuell?“ auf der Startseite

**Files:**
- Create: `src/routes/mehr/kinder/anmelden/+page.svelte`: Eingabe „Code oder Einladung“ (Feld plus Knopf „Weiter“).
  - **Einladung:** Meldung „{Vorname} ist jetzt mit deinem Konto verbunden.“ und Weiterleitung zum Stammblatt.
  - **Gruppen-Code:** Formular mit Vorname, Nachname und Geburtsdatum → „Anmeldung abschicken“ → Bestätigung „Die Leitung der Gruppe X bestätigt die Anmeldung. Bis dahin sieht niemand außer dir die Daten.“
  - **Fehler:** am Feld „Dieser Code ist ungültig.“ bzw. „Dieser Code ist abgelaufen. Bitte frag die Leitung nach einem neuen.“
- Modify: Übersicht `/mehr/kinder`: Knopf „Kind anmelden“, nur für Eltern.
- Modify: `src/routes/+page.svelte` (Startseite der Familie):
  - In „Bitte erledigen“ steht „Daten von {Vorname} noch aktuell?“ (Pfad `/mehr/kinder/[kind]`), wenn fällig.
  - Dazu „{n} Vorschlag der Leitung zu bestätigen“, wenn Vorschläge offen sind.
  - Den Aufgaben-Typ bzw. die Funktion in `src/lib/aufgaben.ts` erweitern (mit Tests).
- Test: E2E in `meinkind.e2e.ts`:
  - Als Leiter*in einen Gruppen-Code erzeugen und den Code aus dem DOM lesen → `kontoWechseln` zum Elternteil → „Kind anmelden“ mit diesem Code → Formular → abgeschickt → `kontoWechseln` zur Leiter*in → „Aufnehmen“ zeigt die neue Anmeldung.
  - Einladung analog: Kind anlegen, Link-Code lesen, als Elternteil einlösen → das Kind steht in „Meine Kinder“.
  - Ungültiger Code zeigt den Fehler.

- [ ] Steps: Seite und Startseite → Aufgaben-Tests → check, lint, Vitest → Playwright `src/routes/meinkind.e2e.ts src/routes/startseite.e2e.ts` → Commit.

---

### Task 5: Sichtprüfung, Doku, PR (Controller)

- [ ] Build, Vorschau, Sichtprüfung. In Brave, sonst den Inhalt aus dem DOM auslesen. Dazu 390-px-Screenshots per Playwright.
- [ ] **Prüfliste:**
  - Die Punkte V3 bis V6 an die Umsetzung anpassen.
  - Neu aufnehmen:
    - Eltern sehen den Hinweis der Leitung.
    - Codes werden im Backend zufällig (CSPRNG), mit Rate-Limit und ohne Groß-/Kleinschreibung verglichen.
    - Gruppen-Code: Daten vor der Bestätigung sind nur für die Eltern sichtbar.
- [ ] STAND.md §0: Paket 4 erledigt, als Nächstes Paket 5. Dazu die offene Entscheidung „nicht mehr dabei bei mehreren Gruppen“ und die Einstellungen-Fotokarte (sechs Foto-Schalter des Konzepts) in der Design-Runde mit dem Stammblatt zusammenführen.
- [ ] PR, Checks, Squash-Merge.
