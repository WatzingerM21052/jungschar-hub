# Plan P9c: Minis-Katalog und Kirchenjahr

> **Für Umsetzer:** superpowers:subagent-driven-development, Sparmodus (ein Opus-Umsetzer für alle Tasks, Commit je Task, ein Review am Ende).

**Spezifikation:** [2026-11-15-rework-p9c-minis-katalog-design.md](../specs/2026-11-15-rework-p9c-minis-katalog-design.md) · **Branch:** `feat/rework-p9c-minis-katalog` · **Worktree:** `M:\FunProjects\JungscharHub-p6`

**Ziel:** Veröffentlichte Minis-Pläne werden Ausgaben mit Kirchenjahr-Titelblatt, durch die Familien und Leitung in einem Katalog (Regal/Kompakt, Archiv, „Gehe zu“) blättern.

**Architektur:** Reine Logik in `lib/minis/kirchenjahr.ts` und `lib/minis/katalog.ts`; Demo-Zustand `demo.ausgaben` plus Aktionen in `lib/demo/minisPlanAktionen.svelte.ts`; Oberfläche als Komponentenfamilie unter `lib/components/minis/katalog/`, eingesetzt in beiden Reitern „Plan“ und als Vorschau im Reiter „Neu“.

**Technik:** SvelteKit 3 / Svelte 5 (Runes), TypeScript, vitest (+ vitest-browser für `*.svelte.spec.ts`), Playwright-E2E (`*.e2e.ts`).

## Globale Regeln

- Ein Commit je Task, **nur explizite Pfade stagen**, nie Ordner. Vor jedem Commit `npx prettier --check <dateien>` und `npx eslint <dateien>`.
- `npm run check` läuft im Worktree nicht zuverlässig: Typen sorgfältig halten.
- Tests gezielt: `npx vitest run <dateien> --maxWorkers=2` (aus `apps/web`). Kein Gesamtlauf lokal (RAM), den macht die CI.
- E2E nur betroffene Dateien, eigene Vorschau/Port (4176/4177), nie 4173.
- E2E laufen mit dem echten Datum: Alles muss an jedem Stichtag vom 13.10. bis 12.12.2026 stimmen.
- Nur Fantasienamen. Keine `transform`-Hover/Active auf Klickzielen. Farbe nie alleinige Information. Knöpfe mindestens 44 px.
- Texte in österreichischem Deutsch („Jänner“), „Abmelden“ statt „Ausloggen“, nirgends „wird protokolliert“.
- Neue Icons nur über `lib/icons.ts` (Lucide) inkl. Suchtest `lib/icons.spec.ts`.

---

## Task 1: Kirchenjahr und Katalog-Logik

**Dateien:**

- Neu: `apps/web/src/lib/minis/kirchenjahr.ts`, `apps/web/src/lib/minis/kirchenjahr.spec.ts`
- Neu: `apps/web/src/lib/minis/katalog.ts`, `apps/web/src/lib/minis/katalog.spec.ts`
- Ändern: `apps/web/src/lib/minis/dienstwochen.ts` (Typ `Ausgabe`)

**Schnittstellen (liefert):**

```ts
// kirchenjahr.ts
export type Zeit =
  | "advent"
  | "weihnachten"
  | "jahreskreis"
  | "fastenzeit"
  | "ostern"
  | "pfingsten";
export type LiturgischeFarbe = "violett" | "weiss" | "gruen" | "rot";
export function ostersonntag(jahr: number): string;
export function zeitAm(tag: string): Zeit;
export function zeitDerWoche(beginn: string): Zeit;
export const zeitName: Record<Zeit, string>; // „Advent“, „Weihnachtszeit“, „Zeit im Jahreskreis“, „Fastenzeit“, „Osterzeit“, „Pfingsten“
export const zeitKurz: Record<Zeit, string>; // „Advent“, „Weihnachten“, „Jahreskreis“, „Fastenzeit“, „Ostern“, „Pfingsten“
export const zeitFarbe: Record<Zeit, LiturgischeFarbe>;
export function ausgabeTitel(beginnTage: string[]): string;
export function leitendeZeit(beginnTage: string[]): Zeit;

// dienstwochen.ts
export type Ausgabe = {
  id: string;
  beginn: string;
  ende: string;
  titel?: string;
  gruss?: string;
};

// katalog.ts
export const ARCHIV_MONATE = 12;
export const GRUSS_MAX = 140;
export function wochenDerAusgabe<W extends { beginn: string }>(
  a: Ausgabe,
  wochen: W[],
): W[];
export function ausgabeTitelVon(
  a: Ausgabe,
  wochen: { beginn: string }[],
): string;
export function archivGrenze(heute: string): string; // heute − 12 Monate (ISO-Tag)
export function katalog(e: { ausgaben: Ausgabe[]; heute: string }): {
  archiv: Ausgabe[];
  aktuell: Ausgabe | null;
  kuenftig: Ausgabe[];
};
export function ausgabeAm(
  ausgaben: Ausgabe[],
  tag: string,
  heute: string,
): { ausgabe: Ausgabe } | { ausgabe: null; grund: "zu-alt" | "kein-plan" };
```

**Regeln** (Spez. §3/§4, wörtlich umsetzen):

- Ostern nach Meeus/Jones/Butcher (gregorianisch).
- Advent: ab 1. Adventsonntag (der Sonntag zwischen 27.11. und 3.12.) bis 23.12. Weihnachtszeit: 24.12. bis einschließlich Taufe des Herrn = Sonntag nach dem 6.1. (ist der 6.1. ein Sonntag: 13.1.). Fastenzeit: Aschermittwoch (Ostern − 46) bis Karsamstag. Osterzeit: Ostersonntag bis Samstag vor Pfingsten. Pfingsten: Pfingstsonntag (Ostern + 49) bis Samstag danach. Sonst Jahreskreis.
- `zeitDerWoche(beginn)` = `zeitAm(beginn)` (beginn ist ein Sonntag).
- Titel: Wochen je Zeit zählen. **Nur Zeiten mit mindestens 2 Wochen zählen.** Zählt außer Jahreskreis keine Zeit, heißt die Ausgabe „Zeit im Jahreskreis“. Sonst entfällt der Jahreskreis; von den zählenden Festzeiten die zwei mit den meisten Wochen (Gleichstand: frühere), in zeitlicher Reihenfolge. Zwei Zeiten: `zeitKurz` mit „ & “ („Fastenzeit & Ostern“); eine Zeit: `zeitName` („Osterzeit“). `leitendeZeit` = erste Zeit des Titels (bzw. `jahreskreis`).
- Feste Erwartungen (in `kirchenjahr.spec.ts` aufnehmen): A 2026-04-05, 13 Wochen (7 Ostern, 1 Pfingsten, 5 Jahreskreis) → „Osterzeit“; B 2026-07-05, 14 Wochen → „Zeit im Jahreskreis“; C 2026-10-11, 13 Wochen → „Advent & Weihnachten“; Entwurf 2027-01-10, 13 Wochen (1 Weihnachten, 4 Jahreskreis, 6 Fastenzeit, 2 Ostern) → „Fastenzeit & Ostern“.
- `archivGrenze`: gleicher Tag zwölf Monate früher; gibt es den Tag nicht (29.2.), der letzte Tag des Monats (28.2.).
- `katalog`: `aktuell` = Ausgabe mit `beginn <= heute <= ende`, sonst die nächste künftige, sonst `null`; `kuenftig` = alle mit `beginn > heute` außer `aktuell`, aufsteigend; `archiv` = `ende < heute` und `ende >= archivGrenze(heute)`, absteigend.
- `ausgabeAm`: Treffer, wenn `beginn <= tag <= ende` und `ende >= archivGrenze(heute)`; sonst `zu-alt`, wenn `tag < archivGrenze(heute)`, sonst `kein-plan`.

- [ ] **Schritt 1: Tests schreiben** (`kirchenjahr.spec.ts`), u. a.:

```ts
import { describe, expect, it } from "vitest";
import {
  ausgabeTitel,
  leitendeZeit,
  ostersonntag,
  zeitAm,
} from "./kirchenjahr";
import { tagPlus } from "./dienstwochen";

const wochenAb = (beginn: string, n: number) =>
  Array.from({ length: n }, (_, i) => tagPlus(beginn, 7 * i));

describe("ostersonntag", () => {
  it.each([
    [2025, "2025-04-20"],
    [2026, "2026-04-05"],
    [2027, "2027-03-28"],
    [2028, "2028-04-16"],
    [2029, "2029-04-01"],
    [2030, "2030-04-21"],
  ])("%i → %s", (j, t) => expect(ostersonntag(j)).toBe(t));
});

describe("zeitAm", () => {
  it("Advent 2026 beginnt am 29.11.", () => {
    expect(zeitAm("2026-11-28")).toBe("jahreskreis");
    expect(zeitAm("2026-11-29")).toBe("advent");
    expect(zeitAm("2026-12-23")).toBe("advent");
    expect(zeitAm("2026-12-24")).toBe("weihnachten");
  });
  it("Taufe des Herrn 2027 (10.1.) ist noch Weihnachtszeit", () => {
    expect(zeitAm("2027-01-10")).toBe("weihnachten");
    expect(zeitAm("2027-01-11")).toBe("jahreskreis");
  });
  it("6.1. an einem Sonntag (2030) → Taufe des Herrn am 13.1.", () => {
    expect(zeitAm("2030-01-13")).toBe("weihnachten");
    expect(zeitAm("2030-01-14")).toBe("jahreskreis");
  });
  it("Fastenzeit, Ostern, Pfingsten 2027", () => {
    expect(zeitAm("2027-02-09")).toBe("jahreskreis");
    expect(zeitAm("2027-02-10")).toBe("fastenzeit"); // Aschermittwoch
    expect(zeitAm("2027-03-27")).toBe("fastenzeit"); // Karsamstag
    expect(zeitAm("2027-03-28")).toBe("ostern");
    expect(zeitAm("2027-05-15")).toBe("ostern");
    expect(zeitAm("2027-05-16")).toBe("pfingsten");
    expect(zeitAm("2027-05-22")).toBe("pfingsten");
    expect(zeitAm("2027-05-23")).toBe("jahreskreis");
  });
});

describe("ausgabeTitel", () => {
  it("Plan ab 11.10.2026, 13 Wochen → „Advent & Weihnachten“, leitend Advent", () => {
    const w = wochenAb("2026-10-11", 13);
    expect(ausgabeTitel(w)).toBe("Advent & Weihnachten");
    expect(leitendeZeit(w)).toBe("advent");
  });
  it("Ausgabe A ab Ostersonntag 2026 → „Osterzeit“", () =>
    expect(ausgabeTitel(wochenAb("2026-04-05", 13))).toBe("Osterzeit"));
  it("Entwurf ab 10.1.2027 → „Fastenzeit & Ostern“", () =>
    expect(ausgabeTitel(wochenAb("2027-01-10", 13))).toBe(
      "Fastenzeit & Ostern",
    ));
  it("nur Jahreskreis", () =>
    expect(ausgabeTitel(wochenAb("2026-07-05", 10))).toBe(
      "Zeit im Jahreskreis",
    ));
  it("Fastenzeit & Ostern 2027", () =>
    expect(ausgabeTitel(wochenAb("2027-02-14", 10))).toBe(
      "Fastenzeit & Ostern",
    ));
  it("eine einzelne Festwoche verdrängt den Jahreskreis nicht", () =>
    expect(ausgabeTitel(wochenAb("2026-11-01", 5))).toBe(
      "Zeit im Jahreskreis",
    )); // 4× Jahreskreis, 1× Advent (29.11.)
});
```

- [ ] **Schritt 2:** `katalog.spec.ts` mit drei Ausgaben (A: 2026-04-05…2026-07-04, B: 2026-07-05…2026-10-10, C: 2026-10-11…2027-01-09) und Fällen: heute in C → aktuell C, archiv [B, A]; heute 2027-01-20 → aktuell null, archiv [C, B, A]; Ausgabe D künftig → kuenftig [D]; Archivgrenze: A fällt bei heute 2027-07-10 weg; `ausgabeAm` für Treffer, `'kein-plan'` (2027-03-03) und `'zu-alt'` (2025-01-01); `ausgabeTitelVon` mit und ohne eigenen Titel.
- [ ] **Schritt 3:** Tests laufen lassen → FAIL.
- [ ] **Schritt 4:** Implementieren, Tests → PASS.
- [ ] **Schritt 5:** Commit „P9c Task 1: Kirchenjahr und Katalog-Logik“.

---

## Task 2: Ausgaben im Zustand und Aktionen

**Dateien:**

- Ändern: `apps/web/src/lib/demo/zustand.svelte.ts` (`ausgaben: Ausgabe[]`, Zurücksetzen)
- Ändern: `apps/web/src/lib/demo/minis.ts` (Start-Ausgaben, vergangene Start-Wochen)
- Ändern: `apps/web/src/lib/demo/minisPlanAktionen.svelte.ts`, `apps/web/src/lib/demo/minisPlanAktionen.spec.ts`
- Ändern, wo nötig: Tests mit festen Team-Inhalten (`minisAktionen.spec.ts`, `neuer-plan.svelte.spec.ts`, `minisplan.e2e.ts` …)
- Ändern: `docs/datenschutz-pruefliste.md` (Archiv 12 Monate, freier Gruß)

**Schnittstellen:**

- Konsumiert: `Ausgabe`, `ausgabeTitel`, `GRUSS_MAX`, `wochenDerAusgabe` aus Task 1.
- Liefert:

```ts
// minis.ts
export const startAusgaben: Ausgabe[]; // 2 vergangene + aktuelle (ab PLAN_AB), keine künftige
// startDienstwochen enthält zusätzlich die Wochen der zwei vergangenen Ausgaben (veroeffentlicht: true)

// minisPlanAktionen.svelte.ts
export function planVeroeffentlichen(beschriftung?: {
  titel?: string;
  gruss?: string;
}): boolean;
export function ausgabeBeschriften(
  id: string,
  b: { titel?: string; gruss?: string },
): Umkehr | null;
```

**Regeln:**

- Vergangene Start-Ausgaben: „A“ 2026-04-05 bis 2026-07-04 (13 Wochen) und „B“ 2026-07-05 bis 2026-10-10 (14 Wochen), Wochen über `vorschlag()` mit denselben Start-Minis erzeugt, ids eindeutig (Präfix wie bestehende Wochen prüfen). Die aktuelle Ausgabe „C“ umfasst die bestehenden 13 Wochen ab `PLAN_AB`, mit Gruß „Probe für die Christmette: Sa., 19. Dez., 10 Uhr“.
- `planVeroeffentlichen` legt nach dem Anhängen der Wochen die Ausgabe an (`beginn` = erste, `ende` = `wochenEnde(letzte)`). `titel` nur speichern, wenn getrimmt nicht leer und ungleich `ausgabeTitel(...)`; `gruss` getrimmt, leer → weglassen, länger als `GRUSS_MAX` → Veröffentlichen lehnt ab (`false`).
- `ausgabeBeschriften`: `darfPlanFuehren()` sonst `null`; unbekannte id → `null`; gleiche Regeln für titel/gruss; Umkehr nur, solange die Ausgabe seither unverändert ist (Stand-Vergleich wie `amEntwurf`).
- Vergangene Wochen ändern die Gerechtigkeit in `teamsBilden`: Bestehende Tests, die feste Teams oder Namen erwarten, an das neue Ergebnis anpassen (Logik nicht ändern). Die P9a/P9b-Start-Vertretungen und -Zeiträume dürfen sich dadurch nicht verschieben (sie werden aus Wochen nach dem Prüffenster gewählt, also nur Wochen ab `PLAN_AB` verwenden — filtern, falls nötig).
- Tests: Ausgabe wird angelegt (mit/ohne eigenem Titel, Gruß zu lang), Negativtests Rolle (Familie, Leitung ohne Minis-Rolle) für beide Aktionen, Umkehr nur bei unverändertem Stand, Startdaten: 3 Ausgaben, überlappen nicht, jede Woche liegt in genau einer Ausgabe.

- [ ] **Schritt 1:** Failing Tests in `minisPlanAktionen.spec.ts` schreiben.
- [ ] **Schritt 2:** Zustand, Startdaten, Aktionen umsetzen; betroffene bestehende Tests gezielt laufen lassen und anpassen.
- [ ] **Schritt 3:** Prüfliste ergänzen.

**Vorab prüfen (Risiko durch vergangene Wochen):** Per Suche alle Stellen finden, die sich auf Position oder Anzahl in `demo.dienstwochen`/`startDienstwochen` verlassen: `zielGroesse(anzahl, wochenNummer)` im Reiter „Plan“, `[0]`, `.at(-1)` ohne Sortierung, „erste veröffentlichte Woche“, die Kalender-Markierung der eigenen Dienstwoche, „Meine Wochen“ und `naechsteDienstwoche`. `demo.dienstwochen` bleibt **nach `beginn` sortiert**. Vergangene Wochen dürfen in „Meine Wochen“, Startseite und Kalender nur so erscheinen, wie es vergangene Wochen dort schon tun (keine neuen Hinweise, keine Markierungen in der Zukunft). Wochennummern für `zielGroesse` zählen je Ausgabe ab 0.

- [ ] **Schritt 4:** Commit „P9c Task 2: Ausgaben im Zustand, Veröffentlichen mit Titel und Gruß“.

---

## Task 3: Katalog-Komponenten

**Dateien (neu, `apps/web/src/lib/components/minis/katalog/`):** `MinisKatalog.svelte`, `KatalogWerkzeug.svelte`, `KatalogRegal.svelte`, `AusgabeHeft.svelte`, `AusgabeBand.svelte`, `WochenZeile.svelte`, `Signet.svelte`, `motive.ts` (+ Platzhalter-SVG-Komponenten je Zeit, z. B. `motive/Advent.svelte` …), `liturgie.css` oder Tokens in `lib/design/tokens.css` (`--liturgie-violett`, `--liturgie-weiss`, `--liturgie-gruen`, `--liturgie-rot` samt Text-Farben mit ≥ 4,5:1), Test `minis-katalog.svelte.spec.ts`.

**Schnittstellen:**

```ts
// MinisKatalog.svelte Props
{
  ausgaben: Ausgabe[];
  wochen: Dienstwoche[];
  gottesdienste: PlanGottesdienst[];
  minis: Mini[];                 // für Namen/Obermini/„+“ (wie PlanTabelle heute)
  heute: string;
  eigeneMinis?: string[];        // gelb hervorheben (nur /minis)
  entwurf?: { beginn: string; ende: string; titel: string; wochen: Dienstwoche[] } | null; // nur Leitung, schraffiert
  beschriften?: (a: Ausgabe) => void;   // vorhanden ⇒ „⋯ → Titel und Gruß ändern …“
}
// motive.ts
export const motive: Record<Zeit, Component>;
```

**Verhalten:** Spez. §5 vollständig (Regal als `tablist` mit Pfeiltasten, Archiv am Regalende mit „Zurück zu aktuell“, Heft mit Titelblatt, Wochenzeilen, Kompakt-Bänder, „Gehe zu“ mit `role="status"`-Meldungen „Für den 3. März gibt es noch keinen Plan.“ / „Pläne älter als 12 Monate sind nicht mehr gespeichert.“, „Heute“, Ansicht in `localStorage` `jungschar-hub:minis-katalog-ansicht` mit try/catch, Voreinstellung Ausführlich, Übergang nur ohne `prefers-reduced-motion`). Namen- und Obermini-/„+“-Darstellung aus der bestehenden `PlanTabelle.svelte` übernehmen (dort nachsehen, wie `anzeigeNamen` und das Schild-Icon verwendet werden). Regal scrollt bei 390 px in sich, die Seite nie waagrecht.

**Lücke zwischen Plänen:** Ist `aktuell` `null` (z. B. nach dem 9.1. ohne neuen Plan), zeigt der Katalog die jüngste Archiv-Ausgabe offen und darüber den Hinweis „Der nächste Plan ist noch nicht veröffentlicht.“; ohne Archiv: leerer Zustand „Noch kein Minis-Plan veröffentlicht.“. Beides mit Komponenten-Test.

**Liturgisch Weiß:** Nie Weiß auf Weiß. `--liturgie-weiss` ist ein Gold-/Cremeton: Wochenstrich gold mit sichtbarem Rand, Titelblatt als Goldverlauf mit dunkler Schrift (Kontrast ≥ 4,5:1). Prüffall: Ausgabe A („Osterzeit“).

- [ ] **Schritt 1:** Komponenten-Tests schreiben: aktuelle Ausgabe offen (Titel „Advent & Weihnachten“ sichtbar), Wechsel per Klick und Pfeiltaste, Archiv öffnen/zurück, „Gehe zu“ alle drei Ergebnisse, „Heute“, Umschalter merkt Wahl (mit gemocktem und mit werfendem `localStorage`), eigene Woche markiert (zugänglicher Text, z. B. „deine Woche“), Zeitname je Woche im Text vorhanden, Woche für alle zeigt „Wir bitten ALLE Minis“, Feiertag mit ✦.
- [ ] **Schritt 2:** Umsetzen, Tests → PASS.
- [ ] **Schritt 3:** Commit „P9c Task 3: Katalog mit Regal, Heft, Kompakt und Archiv“.

---

## Task 4: Einbau, Vorschau, Druck, E2E

**Dateien:**

- Ändern: `apps/web/src/routes/minis/+page.svelte` (Reiter „Plan“ → `MinisKatalog` mit `eigeneMinis`)
- Ändern: `apps/web/src/routes/leitung/minis/+page.svelte` (Reiter „Plan“ → `MinisKatalog` mit `beschriften` und `entwurf`; Dialog „Titel und Gruß ändern“ mit Rückgängig; Druck der gewählten Ausgabe)
- Ändern: `apps/web/src/lib/components/minis/NeuerPlan.svelte` (Titelblatt-Vorschau „So sehen es die Familien“ mit Feldern Titel/Gruß; Veröffentlichen übergibt beides)
- Ändern: `apps/web/src/lib/components/minis/PlanDruck.svelte` (nur Wochen der gewählten Ausgabe, Titel + Gruß oben)
- `PlanTabelle.svelte` entfernen, falls nicht mehr verwendet (samt Tests), sonst belassen
- Tests: betroffene `*.svelte.spec.ts` der beiden Seiten; E2E `apps/web/src/routes/minisplan.e2e.ts` erweitern, neue Datei `apps/web/src/routes/minis-katalog.e2e.ts`

**E2E-Abläufe (Handy + PC):**

1. Familie Berger: /minis → Reiter „Plan“ → „Advent & Weihnachten“ ist offen → ins Archiv → ältere Ausgabe öffnen → „Zurück zu aktuell“ → „Gehe zu“ 3. März 2027 → Meldung „noch keinen Plan“ → Umschalter „Kompakt“ → neu laden (vor Änderungen am Demo-Zustand!) → Kompakt bleibt.
2. Markus (`direktAls(page, 'minis', '/leitung/minis')`): Reiter „Plan“ → ⋯ → Titel „Minis im Advent“ und Gruß setzen → sichtbar → Reiter „Neu“ → Vorschlag → Vorschau zeigt automatischen Titel → Titel ändern → veröffentlichen → im Reiter „Plan“ steht die neue Ausgabe im Regal.

- [ ] **Schritt 1:** Einbau und Vorschau umsetzen, Komponenten-Tests der Seiten anpassen.
- [ ] **Schritt 2:** E2E schreiben, gezielt laufen lassen (betroffene Dateien: `minisplan.e2e.ts`, `minis-katalog.e2e.ts`, `leitung.e2e.ts`, `bereiche.e2e.ts`, `startseite.e2e.ts` soweit Minis betroffen, `kalender*.e2e.ts` wegen der Markierung der eigenen Dienstwoche), je handy+pc.
- [ ] **Schritt 3:** Screenshots 390 px (Playwright; die PC-Sichtung macht der Controller selbst in Brave) (Familie Plan ausführlich/kompakt/Archiv, Leitung Plan, Neu mit Vorschau) nach Scratchpad `bilder/p9c/`, Liste der Pfade im Bericht.
- [ ] **Schritt 4:** Commit „P9c Task 4: Katalog in /minis und /leitung/minis, Vorschau, Druck je Ausgabe, E2E“.
