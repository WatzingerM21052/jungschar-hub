# Rework P9e: Minis – Grundlagen für Familien – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Familien sehen ohne Suchen, wann ihre Minis dran sind („Du bist dran“-Karte), werden in der Glocke erinnert und können ihre Dienste als `.ics` in den eigenen Kalender übernehmen.

**Architecture:** Drei reine Logik-Module in `apps/web/src/lib/minis/` (`dran.ts`, `erinnerung.ts`, `ics.ts`), die `jetzt` von außen bekommen. Eine Komponente `DienstKarte.svelte` zeigt den Zustand; Startseite, `/minis`, `/einstellungen` und die Glocke binden die Module ein. Einstellungen liegen je Konto im Demo-Zustand.

**Tech Stack:** SvelteKit (Svelte 5 Runes), TypeScript, vitest 5 (Projekt `server` für `*.spec.ts`, Projekt `client` für `*.svelte.spec.ts` mit vitest-browser-svelte), Playwright (`*.e2e.ts`, Projekte `handy` und `pc`).

**Spezifikation:** `docs/superpowers/specs/2026-11-16-rework-p9e-minis-familien-design.md`

## Global Constraints

- Arbeitsordner: `M:\FunProjects\JungscharHub-p6`, Branch `feat/rework-p9e-minis-familien`. Alle Befehle aus `apps/web`.
- Nur Fantasiedaten. Keine echten Namen. In Glocken-Meldungen und in der `.ics`-Datei stehen **keine Namen** (E-P9e-6).
- „wird protokolliert“ steht nirgends in der Oberfläche.
- Kein `transform` auf Hover oder Active von Klickzielen. Klickziele mindestens 44 px. Farbe ist nie die einzige Information.
- In `.svelte`-Dateien außerhalb von Kommentaren keine der Zeichen `→ › ‹ ← ✓ ⋯ × ✕` (`src/lib/icons.spec.ts`). Icons über `Icon.svelte`.
- Logik-Module rufen nie `Date.now()` oder `new Date()` ohne Argument auf.
- Tests nur gezielt: `npx vitest run --maxWorkers=2 <Datei>`. Kein lokaler Gesamtlauf (RAM).
- Git: nur explizite Pfade stagen (`git add <Pfad>`), nie Ordner. Commit-Nachrichten deutsch, am Ende `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- Push/Fetch nur mit `git -c http.sslBackend=schannel`.
- E2E laufen mit dem echten Datum: Aussagen müssen an jedem Stichtag 13.10.–12.12.2026 gelten.

## Abweichungen von der Spezifikation (bewusst)

- `Meldung` hat nur ein Feld `text`. Die „Unterzeile“ der Erinnerungen steht darum im selben Text: „Nächste Woche: Dienstwoche der Minis (22.–28. November)“ bzw. „Morgen 9:30: Ministrieren · Pfarrgottesdienst, Pfarrkirche …“.
- `dran.ts` und `erinnerung.ts` nutzen den Typ `PlanGottesdienst` und `wochenZeitraumLang` aus `lib/demo/minis.ts` (dort liegen Ort und Zeitraum-Text bereits).
- Der E2E-Test prüft die Schalter, nicht ihre Wirkung auf die Glocke: Im Prüffenster gibt es nicht an jedem Tag eine Erinnerung. Die Wirkung prüft der Komponententest der Einstellungen mit eigenen Testwochen.
- Startseite: Jugendliche und Mitglieder sehen die Karte nur in den Zuständen `laeuft` und `geschafft`; davor zeigt die große Karte „Dein nächster Dienst“ schon dasselbe.
- Der Alarm im Kalender ist relativ zum Beginn gerechnet (Vortag 18:00 als Abstand). In der Nacht einer Zeitumstellung kann er um eine Stunde abweichen.

## Dateien

| Datei                                                                                       | Aufgabe                                  |
| ------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Neu `apps/web/src/lib/minis/dran.ts` + `dran.spec.ts`                                       | Zustand der Karte, eigene Dienste, Texte |
| Neu `apps/web/src/lib/minis/erinnerung.ts` + `erinnerung.spec.ts`                           | Heute gültige Erinnerungen als Meldungen |
| Neu `apps/web/src/lib/minis/ics.ts` + `ics.spec.ts`                                         | Text der `.ics`-Datei                    |
| Neu `apps/web/src/lib/components/minis/DienstKarte.svelte` + `dienst-karte.svelte.spec.ts`  | Anzeige der Zustände                     |
| Neu `apps/web/src/lib/demo/minisErinnerung.svelte.ts`                                       | Einstellungen je Konto lesen und setzen  |
| Ändern `apps/web/src/lib/demo/zustand.svelte.ts`                                            | Feld `minisErinnerung`                   |
| Ändern `apps/web/src/lib/demo/meldungenAktionen.svelte.ts`                                  | Erinnerungen in die Glocke               |
| Ändern `apps/web/src/routes/einstellungen/+page.svelte` + Spec                              | Schalter                                 |
| Ändern `apps/web/src/routes/minis/+page.svelte` + Spec                                      | Karte, Knopf „In meinen Kalender“        |
| Ändern `apps/web/src/lib/components/minis/katalog/MinisKatalog.svelte`                      | Menüeintrag                              |
| Ändern `apps/web/src/routes/+page.svelte` + Specs                                           | Karte statt Pille                        |
| Neu `apps/web/src/routes/minis-familie.e2e.ts`, ändern `startseite.e2e.ts`, `konten.e2e.ts` | E2E                                      |
| Ändern `docs/STAND.md`                                                                      | Stand                                    |

---

### Task 1: `dran.ts` – Zustand und eigene Dienste

**Files:**

- Create: `apps/web/src/lib/minis/dran.ts`
- Test: `apps/web/src/lib/minis/dran.spec.ts`

**Interfaces:**

- Consumes: `dientBei`, `gottesdiensteDerWoche`, `tagPlus`, `wochenEnde`, `Dienstwoche`, `Vertretung` aus `./dienstwochen`; Typ `PlanGottesdienst` aus `../demo/minis`; `formatTag` aus `../format`.
- Produces: `DranEingabe`, `EigenerTermin`, `Dran`, `eigeneWochen(wochen, miniIds)`, `eigeneDienste(e)`, `dran(e)`, `uhrzeit(start)`, `wannText(start, heute)`, `abstandText(tage)`, `und(namen)`, `dranTitel(d, namen)`.

- [ ] **Step 1: Test schreiben**

`apps/web/src/lib/minis/dran.spec.ts`:

```ts
import { describe, expect, it } from "vitest";
import type { PlanGottesdienst } from "../demo/minis";
import type { Dienstwoche, Vertretung } from "./dienstwochen";
import {
  abstandText,
  dran,
  dranTitel,
  eigeneDienste,
  und,
  wannText,
  type DranEingabe,
} from "./dran";

const g = (
  id: string,
  start: string,
  titel = "Pfarrgottesdienst",
): PlanGottesdienst => ({
  id,
  start,
  titel,
  ort: "Pfarrkirche",
});
// 22.11., 29.11., 6.12. und 20.12.2026 sind Sonntage.
const gottesdienste = [
  g("g1", "2026-11-22T09:30"),
  g("g2", "2026-11-26T19:00", "Abendmesse"),
  g("g3", "2026-11-29T09:30"),
  g("g4", "2026-12-06T09:30"),
  g("gx", "2026-12-24T16:00", "Kindermette"),
];
const wochen: Dienstwoche[] = [
  {
    id: "w1",
    beginn: "2026-11-22",
    minis: ["a", "b", "x"],
    veroeffentlicht: true,
  },
  { id: "w2", beginn: "2026-11-29", minis: ["x", "y"], veroeffentlicht: true },
  { id: "w3", beginn: "2026-12-06", minis: ["c", "x"], veroeffentlicht: true },
  {
    id: "w4",
    beginn: "2026-12-20",
    minis: [],
    veroeffentlicht: true,
    alle: true,
  },
];
const eingabe = (
  jetzt: string,
  miniIds: string[] = ["a"],
  vertretungen: Vertretung[] = [],
  w: Dienstwoche[] = wochen,
): DranEingabe => ({ wochen: w, gottesdienste, vertretungen, miniIds, jetzt });

describe("dran", () => {
  it("davor: nächste eigene Woche mit Tagen bis zum Beginn und erstem Gottesdienst", () => {
    const d = dran(eingabe("2026-11-16T10:00"));
    expect(d).toMatchObject({ zustand: "davor", tageBis: 6, minis: ["a"] });
    if (d.zustand !== "davor") throw new Error("falscher Zustand");
    expect(d.woche.id).toBe("w1");
    expect(d.erster?.id).toBe("g1");
  });

  it("läuft ab Sonntag 0:00 mit nächstem und weiteren Gottesdiensten", () => {
    const d = dran(eingabe("2026-11-22T00:00"));
    if (d.zustand !== "laeuft") throw new Error("falscher Zustand");
    expect(d.naechster.id).toBe("g1");
    expect(d.weitere.map((x) => x.id)).toEqual(["g2"]);
  });

  it("am Samstag davor noch davor („ab morgen“)", () => {
    const d = dran(eingabe("2026-11-21T23:59"));
    expect(d).toMatchObject({ zustand: "davor", tageBis: 1 });
  });

  it("nach dem ersten Gottesdienst ist der zweite der nächste", () => {
    const d = dran(eingabe("2026-11-22T10:00"));
    if (d.zustand !== "laeuft") throw new Error("falscher Zustand");
    expect(d.naechster.id).toBe("g2");
    expect(d.weitere).toEqual([]);
  });

  it("geschafft, sobald der letzte eigene Gottesdienst begonnen hat; danach die nächste Woche", () => {
    const d = dran(eingabe("2026-11-26T19:00"));
    if (d.zustand !== "geschafft") throw new Error("falscher Zustand");
    expect(d.woche.id).toBe("w1");
    expect(d.danach?.id).toBe("w4");
  });

  it("keine: ohne eigene Minis oder ohne kommende eigene Woche", () => {
    expect(dran(eingabe("2026-11-16T10:00", [])).zustand).toBe("keine");
    const ohneAlle = wochen.filter((w) => !w.alle);
    expect(dran(eingabe("2026-11-16T10:00", ["z"], [], ohneAlle)).zustand).toBe(
      "keine",
    );
    expect(dran(eingabe("2026-12-28T10:00")).zustand).toBe("keine");
  });

  it("nicht veröffentlichte Wochen zählen nicht", () => {
    const entwurf = wochen.map((w) => ({ ...w, veroeffentlicht: false }));
    expect(dran(eingabe("2026-11-16T10:00", ["a"], [], entwurf)).zustand).toBe(
      "keine",
    );
  });

  it("ein bestätigt abgegebener Gottesdienst zählt nicht", () => {
    const ab: Vertretung[] = [
      {
        id: "v1",
        dienstwocheId: "w1",
        gottesdienstId: "g1",
        von: "a",
        uebernimmt: "y",
        bestaetigt: true,
      },
    ];
    const d = dran(eingabe("2026-11-22T00:00", ["a"], ab));
    if (d.zustand !== "laeuft") throw new Error("falscher Zustand");
    expect(d.naechster.id).toBe("g2");
  });

  it("bestätigte Vertretung in fremder Woche: eigener Dienst, aber keine Hervorhebung", () => {
    const ein: Vertretung[] = [
      {
        id: "v2",
        dienstwocheId: "w2",
        gottesdienstId: "g3",
        von: "y",
        uebernimmt: "a",
        bestaetigt: true,
      },
    ];
    const d = dran(eingabe("2026-11-29T08:00", ["a"], ein));
    expect(d.zustand).toBe("davor");
    expect(d.vertretung?.id).toBe("g3");
    const dienste = eigeneDienste(eingabe("2026-11-29T08:00", ["a"], ein));
    expect(dienste[0]).toMatchObject({ eigeneWoche: false });
    expect(dienste[0].gottesdienst.id).toBe("g3");
  });

  it("unbestätigte Übernahme zählt noch nicht", () => {
    const offen: Vertretung[] = [
      {
        id: "v3",
        dienstwocheId: "w2",
        gottesdienstId: "g3",
        von: "y",
        uebernimmt: "a",
        bestaetigt: false,
      },
    ];
    expect(
      dran(eingabe("2026-11-29T08:00", ["a"], offen)).vertretung,
    ).toBeUndefined();
  });

  it("zwei Minis in derselben Woche stehen beide dabei, in verschiedenen gilt die frühere", () => {
    const beide = dran(eingabe("2026-11-16T10:00", ["a", "b"]));
    expect(beide).toMatchObject({ zustand: "davor", minis: ["a", "b"] });
    const getrennt = dran(eingabe("2026-11-16T10:00", ["a", "c"]));
    if (getrennt.zustand !== "davor") throw new Error("falscher Zustand");
    expect(getrennt.woche.id).toBe("w1");
    expect(getrennt.minis).toEqual(["a"]);
  });

  it("Woche für alle zählt wie eine eigene", () => {
    const d = dran(eingabe("2026-12-21T08:00"));
    if (d.zustand !== "laeuft") throw new Error("falscher Zustand");
    expect(d.woche.id).toBe("w4");
    expect(d.naechster.id).toBe("gx");
    expect(d.minis).toEqual([]);
  });
});

describe("eigeneDienste", () => {
  it("alle kommenden eigenen Gottesdienste nach Zeit, ohne vergangene", () => {
    const ids = eigeneDienste(eingabe("2026-11-22T10:00")).map(
      (d) => d.gottesdienst.id,
    );
    expect(ids).toEqual(["g2", "gx"]);
  });
});

describe("Texte", () => {
  it("wannText: heute, morgen, sonst Tag und Uhrzeit", () => {
    expect(wannText("2026-11-22T09:30", "2026-11-22")).toBe("heute 9:30");
    expect(wannText("2026-11-22T09:30", "2026-11-21")).toBe("morgen 9:30");
    const sonst = wannText("2026-12-24T16:00", "2026-11-21");
    expect(sonst).toContain("24.");
    expect(sonst.endsWith("· 16:00")).toBe(true);
  });

  it("abstandText und und()", () => {
    expect(abstandText(1)).toBe("ab morgen");
    expect(abstandText(6)).toBe("in 6 Tagen");
    expect(und([])).toBe("");
    expect(und(["Jonas"])).toBe("Jonas");
    expect(und(["Jonas", "Mia"])).toBe("Jonas und Mia");
    expect(und(["Jonas", "Mia", "Theo"])).toBe("Jonas, Mia und Theo");
  });

  it("dranTitel je Zustand und Anrede", () => {
    const davor = dran(eingabe("2026-11-16T10:00"));
    expect(dranTitel(davor, ["Jonas"])).toBe("Nächste Dienstwoche von Jonas");
    expect(dranTitel(davor, [])).toBe("Nächste Dienstwoche");
    const laeuft = dran(eingabe("2026-11-22T00:00"));
    expect(dranTitel(laeuft, ["Jonas"])).toBe("Diese Woche ist Jonas dran");
    expect(dranTitel(laeuft, ["Jonas", "Mia"])).toBe(
      "Diese Woche sind Jonas und Mia dran",
    );
    expect(dranTitel(laeuft, [])).toBe("Diese Woche bist du dran");
    const alle = dran(eingabe("2026-12-21T08:00"));
    expect(dranTitel(alle, [])).toBe("Diese Woche sind alle Minis gebeten");
    const geschafft = dran(eingabe("2026-11-26T19:00"));
    expect(dranTitel(geschafft, ["Jonas"])).toBe(
      "Für diese Woche geschafft. Danke!",
    );
    expect(dranTitel({ zustand: "keine" }, [])).toBe("Nächster Dienst");
  });
});
```

- [ ] **Step 2: Test laufen lassen, er muss scheitern**

Run: `npx vitest run --maxWorkers=2 src/lib/minis/dran.spec.ts`
Expected: FAIL, Modul `./dran` fehlt.

- [ ] **Step 3: Umsetzen**

`apps/web/src/lib/minis/dran.ts`:

```ts
/**
 * „Du bist dran“ (Rework P9e, Spez. §1): Zustand der Dienst-Karte und die
 * eigenen Dienste einer Familie. Reine Funktionen, `jetzt` kommt von außen
 * als lokale Zeit „JJJJ-MM-TTTHH:MM“ (wie die Startzeiten im Kalender).
 *
 * Eigene Woche: veröffentlicht und entweder für alle (E-P9e-7) oder mit
 * einem eigenen Mini. Eigener Dienst: `dientBei` nennt einen eigenen Mini
 * (E-P9e-8), in Wochen für alle jeder Gottesdienst der Woche.
 */
import type { PlanGottesdienst } from "../demo/minis";
import { formatTag } from "../format";
import {
  dientBei,
  gottesdiensteDerWoche,
  tagPlus,
  wochenEnde,
  type Dienstwoche,
  type Vertretung,
} from "./dienstwochen";

export type DranEingabe = {
  wochen: readonly Dienstwoche[];
  gottesdienste: readonly PlanGottesdienst[];
  vertretungen: readonly Vertretung[];
  miniIds: readonly string[];
  /** Lokale Zeit „JJJJ-MM-TTTHH:MM“. */
  jetzt: string;
};

/** Ein Gottesdienst, bei dem ein eigener Mini dient. */
export type EigenerTermin = {
  woche: Dienstwoche;
  gottesdienst: PlanGottesdienst;
  /** false: bestätigte Vertretung in einer fremden Woche. */
  eigeneWoche: boolean;
};

type Gemeinsam = {
  /** Nächster eigener Dienst in einer fremden Woche (bestätigte Vertretung). */
  vertretung?: PlanGottesdienst;
};

export type Dran =
  | ({ zustand: "keine" } & Gemeinsam)
  | ({
      zustand: "davor";
      woche: Dienstwoche;
      /** Die eigenen Minis dieser Woche (leer bei „für alle“). */
      minis: string[];
      tageBis: number;
      erster?: PlanGottesdienst;
    } & Gemeinsam)
  | ({
      zustand: "laeuft";
      woche: Dienstwoche;
      minis: string[];
      naechster: PlanGottesdienst;
      weitere: PlanGottesdienst[];
    } & Gemeinsam)
  | ({
      zustand: "geschafft";
      woche: Dienstwoche;
      minis: string[];
      danach?: Dienstwoche;
    } & Gemeinsam);

const istEigeneWoche = (w: Dienstwoche, miniIds: readonly string[]) =>
  w.veroeffentlicht && (!!w.alle || w.minis.some((id) => miniIds.includes(id)));

/** Die veröffentlichten eigenen Wochen (auch „für alle“), nach Beginn. */
export function eigeneWochen(
  wochen: readonly Dienstwoche[],
  miniIds: readonly string[],
): Dienstwoche[] {
  if (!miniIds.length) return [];
  return wochen
    .filter((w) => istEigeneWoche(w, miniIds))
    .sort((a, b) => a.beginn.localeCompare(b.beginn));
}

/** Alle eigenen Dienste, auch vergangene, nach Zeit. */
function alleEigenen(e: DranEingabe): EigenerTermin[] {
  if (!e.miniIds.length) return [];
  return e.wochen
    .filter((w) => w.veroeffentlicht)
    .flatMap((woche) =>
      gottesdiensteDerWoche(e.gottesdienste, woche.beginn)
        .filter(
          (g) =>
            !!woche.alle ||
            dientBei(woche, g.id, e.vertretungen).some((id) =>
              e.miniIds.includes(id),
            ),
        )
        .map((gottesdienst) => ({
          woche,
          gottesdienst,
          eigeneWoche: istEigeneWoche(woche, e.miniIds),
        })),
    )
    .sort((a, b) => a.gottesdienst.start.localeCompare(b.gottesdienst.start));
}

/** Die kommenden eigenen Dienste (noch nicht begonnen), nach Zeit. */
export function eigeneDienste(e: DranEingabe): EigenerTermin[] {
  return alleEigenen(e).filter((d) => e.jetzt < d.gottesdienst.start);
}

const tageZwischen = (von: string, bis: string) =>
  Math.round((Date.parse(`${bis}T12:00`) - Date.parse(`${von}T12:00`)) / 864e5);

/** Zustand der Dienst-Karte (Spez. §1). */
export function dran(e: DranEingabe): Dran {
  const heute = e.jetzt.slice(0, 10);
  const alle = alleEigenen(e);
  const kommend = alle.filter((d) => e.jetzt < d.gottesdienst.start);
  const fremd = kommend.find((d) => !d.eigeneWoche)?.gottesdienst;
  const gemeinsam: Gemeinsam = fremd ? { vertretung: fremd } : {};

  const eigene = eigeneWochen(e.wochen, e.miniIds);
  const minisIn = (w: Dienstwoche) =>
    w.minis.filter((id) => e.miniIds.includes(id));
  const inWoche = (liste: EigenerTermin[], w: Dienstwoche) =>
    liste.filter((d) => d.woche.id === w.id).map((d) => d.gottesdienst);

  const laufend = eigene.find(
    (w) => w.beginn <= heute && heute <= wochenEnde(w.beginn),
  );
  const naechste = eigene.find((w) => w.beginn > heute);

  if (laufend) {
    const offen = inWoche(kommend, laufend);
    if (offen.length)
      return {
        zustand: "laeuft",
        woche: laufend,
        minis: minisIn(laufend),
        naechster: offen[0],
        weitere: offen.slice(1),
        ...gemeinsam,
      };
    if (inWoche(alle, laufend).length)
      return {
        zustand: "geschafft",
        woche: laufend,
        minis: minisIn(laufend),
        ...(naechste ? { danach: naechste } : {}),
        ...gemeinsam,
      };
  }
  if (naechste) {
    const erster = inWoche(kommend, naechste)[0];
    return {
      zustand: "davor",
      woche: naechste,
      minis: minisIn(naechste),
      tageBis: tageZwischen(heute, naechste.beginn),
      ...(erster ? { erster } : {}),
      ...gemeinsam,
    };
  }
  return { zustand: "keine", ...gemeinsam };
}

/** „9:30“ aus „2026-11-22T09:30“. */
export const uhrzeit = (start: string): string =>
  `${Number(start.slice(11, 13))}:${start.slice(14, 16)}`;

/** „heute 9:30“, „morgen 9:30“, sonst „Do., 24. Dez. · 16:00“. */
export function wannText(start: string, heute: string): string {
  const tag = start.slice(0, 10);
  if (tag === heute) return `heute ${uhrzeit(start)}`;
  if (tag === tagPlus(heute, 1)) return `morgen ${uhrzeit(start)}`;
  return `${formatTag(start)} · ${uhrzeit(start)}`;
}

/** „ab morgen“ (1 Tag) bzw. „in 6 Tagen“. */
export const abstandText = (tage: number): string =>
  tage === 1 ? "ab morgen" : `in ${tage} Tagen`;

/** „Jonas“, „Jonas und Mia“, „Jonas, Mia und Theo“. */
export const und = (namen: readonly string[]): string =>
  namen.length <= 1
    ? (namen[0] ?? "")
    : `${namen.slice(0, -1).join(", ")} und ${namen[namen.length - 1]}`;

/**
 * Überschrift der Karte. `namen`: Vornamen der eigenen Minis der Woche, leer
 * für die du-Anrede (Jugendliche, Mitglieder) und in Wochen für alle.
 */
export function dranTitel(d: Dran, namen: readonly string[]): string {
  switch (d.zustand) {
    case "keine":
      return "Nächster Dienst";
    case "davor":
      return namen.length
        ? `Nächste Dienstwoche von ${und(namen)}`
        : "Nächste Dienstwoche";
    case "geschafft":
      return "Für diese Woche geschafft. Danke!";
    case "laeuft":
      if (d.woche.alle) return "Diese Woche sind alle Minis gebeten";
      if (!namen.length) return "Diese Woche bist du dran";
      return namen.length === 1
        ? `Diese Woche ist ${namen[0]} dran`
        : `Diese Woche sind ${und(namen)} dran`;
  }
}
```

- [ ] **Step 4: Test laufen lassen**

Run: `npx vitest run --maxWorkers=2 src/lib/minis/dran.spec.ts`
Expected: PASS (alle Tests).

- [ ] **Step 5: Commit**

```bash
npx prettier --write src/lib/minis/dran.ts src/lib/minis/dran.spec.ts
npx eslint src/lib/minis/dran.ts src/lib/minis/dran.spec.ts
git add apps/web/src/lib/minis/dran.ts apps/web/src/lib/minis/dran.spec.ts
git commit -m "P9e: Zustand der Dienst-Karte und eigene Dienste (dran.ts)"
```

(`git add` aus dem Repo-Wurzelordner bzw. mit `../../`-Pfaden aus `apps/web`.)

---

### Task 2: `ics.ts` – Kalenderdatei

**Files:**

- Create: `apps/web/src/lib/minis/ics.ts`
- Test: `apps/web/src/lib/minis/ics.spec.ts`

**Interfaces:**

- Consumes: nichts.
- Produces: `type IcsTermin = { id: string; start: string; titel: string; ort: string }`, `icsText(termine: readonly IcsTermin[], jetzt: Date): string`, `ICS_DATEINAME = 'minis-dienste.ics'`.

- [ ] **Step 1: Test schreiben**

`apps/web/src/lib/minis/ics.spec.ts`:

```ts
import { describe, expect, it } from "vitest";
import { icsText, type IcsTermin } from "./ics";

const jetzt = new Date("2026-11-16T09:20:21.000Z");
const winter: IcsTermin = {
  id: "m-1122",
  start: "2026-11-22T09:30",
  titel: "Pfarrgottesdienst",
  ort: "Pfarrkirche Hofkirchen an der Trattnach",
};
const sommer: IcsTermin = {
  id: "m-0705",
  start: "2027-07-04T19:00",
  titel: "Abendmesse; mit Chor, Orgel\nund Band",
  ort: "Pfarrkirche",
};
const zeilen = (text: string) => text.split("\r\n");

describe("icsText", () => {
  it("Rahmen, CRLF und Zeitzone", () => {
    const text = icsText([winter], jetzt);
    expect(text.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(text.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(text.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    const z = zeilen(text);
    expect(z).toContain("TZID:Europe/Vienna");
    expect(z).toContain("BEGIN:DAYLIGHT");
    expect(z).toContain("BEGIN:STANDARD");
    expect(z.filter((x) => x === "BEGIN:VEVENT")).toHaveLength(1);
  });

  it("Termin: feste UID, Ortszeit mit TZID, 60 Minuten, Stempel aus jetzt", () => {
    const z = zeilen(icsText([winter], jetzt));
    expect(z).toContain("UID:m-1122@jungschar-hub");
    expect(z).toContain("DTSTAMP:20261116T092021Z");
    expect(z).toContain("DTSTART;TZID=Europe/Vienna:20261122T093000");
    expect(z).toContain("DTEND;TZID=Europe/Vienna:20261122T103000");
    expect(z).toContain("SUMMARY:Ministrieren: Pfarrgottesdienst");
    expect(z).toContain("LOCATION:Pfarrkirche Hofkirchen an der Trattnach");
  });

  it("Sommerzeit: dieselbe Ortszeit, Ende über die volle Stunde", () => {
    const z = zeilen(icsText([sommer], jetzt));
    expect(z).toContain("DTSTART;TZID=Europe/Vienna:20270704T190000");
    expect(z).toContain("DTEND;TZID=Europe/Vienna:20270704T200000");
  });

  it("Erinnerung am Vortag um 18:00 als Abstand zum Beginn", () => {
    const z = zeilen(icsText([winter], jetzt));
    expect(z).toContain("BEGIN:VALARM");
    expect(z).toContain("ACTION:DISPLAY");
    expect(z).toContain("TRIGGER:-PT15H30M");
    expect(zeilen(icsText([sommer], jetzt))).toContain("TRIGGER:-PT25H0M");
  });

  it("maskiert Komma, Strichpunkt und Zeilenumbruch", () => {
    const text = icsText([sommer], jetzt).replace(/\r\n /g, "");
    expect(text).toContain(
      "SUMMARY:Ministrieren: Abendmesse\\; mit Chor\\, Orgel\\nund Band",
    );
  });

  it("faltet Zeilen über 75 Oktette, ohne Zeichen zu zerteilen", () => {
    const lang: IcsTermin = {
      ...winter,
      titel: "Fest der Jünger und Jüngerinnen ".repeat(6),
    };
    const text = icsText([lang], jetzt);
    const enc = new TextEncoder();
    for (const zeile of zeilen(text))
      expect(enc.encode(zeile).length).toBeLessThanOrEqual(75);
    expect(text.replace(/\r\n /g, "")).toContain(
      `SUMMARY:Ministrieren: ${lang.titel}`,
    );
  });

  it("mehrere Termine in der gegebenen Reihenfolge, keine Namen, keine Teilnehmer", () => {
    const text = icsText([winter, sommer], jetzt);
    expect(text.indexOf("m-1122")).toBeLessThan(text.indexOf("m-0705"));
    expect(text).not.toContain("ATTENDEE");
    expect(text).not.toMatch(/^DESCRIPTION:.*(Jonas|Sophie)/m);
  });

  it("leere Liste: gültiger Kalender ohne Termin", () => {
    const text = icsText([], jetzt);
    expect(text).not.toContain("BEGIN:VEVENT");
    expect(text.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
});
```

- [ ] **Step 2: Test laufen lassen, er muss scheitern**

Run: `npx vitest run --maxWorkers=2 src/lib/minis/ics.spec.ts`
Expected: FAIL, Modul `./ics` fehlt.

- [ ] **Step 3: Umsetzen**

`apps/web/src/lib/minis/ics.ts`:

```ts
/**
 * Kalender-Export der eigenen Dienste (Rework P9e, Spez. §3) als Text nach
 * RFC 5545. Reine Funktion: `jetzt` kommt von außen. In der Datei stehen
 * keine Namen (E-P9e-6), nur Titel, Zeit und Ort.
 */

/** Ein Dienst für den Export. `start` ist Ortszeit „JJJJ-MM-TTTHH:MM“. */
export type IcsTermin = {
  id: string;
  start: string;
  titel: string;
  ort: string;
};

export const ICS_DATEINAME = "minis-dienste.ics";

const CRLF = "\r\n";
const ZONE = "Europe/Vienna";
const DAUER_MINUTEN = 60;
/** Stunden von 18:00 am Vortag bis Mitternacht. */
const VORTAG_STUNDEN = 6;

const maske = (text: string): string =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

/** Zeilen über 75 Oktette falten; Folgezeilen beginnen mit einem Leerzeichen. */
function falten(zeile: string): string {
  const enc = new TextEncoder();
  const teile: string[] = [];
  let teil = "";
  let oktette = 0;
  for (const zeichen of zeile) {
    const n = enc.encode(zeichen).length;
    const grenze = teile.length ? 74 : 75;
    if (oktette + n > grenze) {
      teile.push(teil);
      teil = "";
      oktette = 0;
    }
    teil += zeichen;
    oktette += n;
  }
  teile.push(teil);
  return teile.join(`${CRLF} `);
}

/** „20261122T093000“ aus „2026-11-22T09:30“. */
const kompakt = (lokal: string): string =>
  `${lokal.slice(0, 16).replace(/[-:]/g, "")}00`;

/** Ortszeit plus Minuten, ohne Zeitzonen-Rechnung (reine Uhr-Rechnung). */
function plusMinuten(lokal: string, minuten: number): string {
  const [j, m, t, h, mi] = lokal.slice(0, 16).split(/[-T:]/).map(Number);
  return new Date(Date.UTC(j, m - 1, t, h, mi + minuten))
    .toISOString()
    .slice(0, 16);
}

/** „20261116T092021Z“ */
const stempel = (d: Date): string =>
  `${d.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;

/** Abstand vom Beginn zurück bis 18:00 am Vortag, z. B. „-PT15H30M“. */
function vortagAbstand(start: string): string {
  const minuten =
    Number(start.slice(11, 13)) * 60 +
    Number(start.slice(14, 16)) +
    VORTAG_STUNDEN * 60;
  return `-PT${Math.floor(minuten / 60)}H${minuten % 60}M`;
}

const zeitzone = [
  "BEGIN:VTIMEZONE",
  `TZID:${ZONE}`,
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "TZNAME:CEST",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "TZNAME:CET",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

function termin(t: IcsTermin, jetzt: Date): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${t.id}@jungschar-hub`,
    `DTSTAMP:${stempel(jetzt)}`,
    `DTSTART;TZID=${ZONE}:${kompakt(t.start)}`,
    `DTEND;TZID=${ZONE}:${kompakt(plusMinuten(t.start, DAUER_MINUTEN))}`,
    `SUMMARY:${maske(`Ministrieren: ${t.titel}`)}`,
    `LOCATION:${maske(t.ort)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Ministrieren",
    `TRIGGER:${vortagAbstand(t.start)}`,
    "END:VALARM",
    "END:VEVENT",
  ];
}

/** Der Text der `.ics`-Datei für die gegebenen Dienste, in ihrer Reihenfolge. */
export function icsText(termine: readonly IcsTermin[], jetzt: Date): string {
  const zeilen = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Jungschar-Hub//Minis//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...zeitzone,
    ...termine.flatMap((t) => termin(t, jetzt)),
    "END:VCALENDAR",
  ];
  return zeilen.map(falten).join(CRLF) + CRLF;
}
```

- [ ] **Step 4: Test laufen lassen**

Run: `npx vitest run --maxWorkers=2 src/lib/minis/ics.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
npx prettier --write src/lib/minis/ics.ts src/lib/minis/ics.spec.ts
npx eslint src/lib/minis/ics.ts src/lib/minis/ics.spec.ts
git add apps/web/src/lib/minis/ics.ts apps/web/src/lib/minis/ics.spec.ts
git commit -m "P9e: Kalender-Export der Dienste als .ics (ics.ts)"
```

---

### Task 3: Erinnerungen in der Glocke und Schalter in den Einstellungen

**Files:**

- Create: `apps/web/src/lib/minis/erinnerung.ts`, `apps/web/src/lib/minis/erinnerung.spec.ts`, `apps/web/src/lib/demo/minisErinnerung.svelte.ts`
- Modify: `apps/web/src/lib/demo/zustand.svelte.ts` (Startzustand, nach `gelesenJe`), `apps/web/src/lib/demo/meldungenAktionen.svelte.ts:43-61`, `apps/web/src/routes/einstellungen/+page.svelte:1-41`
- Test: `apps/web/src/routes/einstellungen/einstellungen.svelte.spec.ts`

**Interfaces:**

- Consumes (Task 1): `DranEingabe`, `eigeneDienste(e)`, `eigeneWochen(wochen, miniIds)`, `uhrzeit(start)` aus `lib/minis/dran.ts`.
- Produces: `type MinisErinnerungEinstellung = { wocheVorher: boolean; vortag: boolean }`, `minisErinnerungen(e: DranEingabe & { einstellung: MinisErinnerungEinstellung }): Meldung[]`; `minisErinnerung(): MinisErinnerungEinstellung`, `minisErinnerungSetzen(teil: Partial<MinisErinnerungEinstellung>): void`; Zustand `demo.minisErinnerung: Record<string, MinisErinnerungEinstellung>`.

- [ ] **Step 1: Test für `erinnerung.ts` schreiben**

`apps/web/src/lib/minis/erinnerung.spec.ts`:

```ts
import { describe, expect, it } from "vitest";
import type { PlanGottesdienst } from "../demo/minis";
import type { Dienstwoche } from "./dienstwochen";
import {
  minisErinnerungen,
  type MinisErinnerungEinstellung,
} from "./erinnerung";

const g = (
  id: string,
  start: string,
  titel = "Pfarrgottesdienst",
): PlanGottesdienst => ({
  id,
  start,
  titel,
  ort: "Pfarrkirche",
});
const gottesdienste = [
  g("g1", "2026-11-22T09:30"),
  g("g1b", "2026-11-22T19:00", "Abendmesse"),
  g("g2", "2026-11-26T19:00", "Abendmesse"),
  g("gx", "2026-12-24T16:00", "Kindermette"),
];
const wochen: Dienstwoche[] = [
  { id: "w1", beginn: "2026-11-22", minis: ["a", "x"], veroeffentlicht: true },
  {
    id: "w4",
    beginn: "2026-12-20",
    minis: [],
    veroeffentlicht: true,
    alle: true,
  },
];
const an: MinisErinnerungEinstellung = { wocheVorher: true, vortag: true };
const liste = (jetzt: string, einstellung = an, miniIds = ["a"]) =>
  minisErinnerungen({
    wochen,
    gottesdienste,
    vertretungen: [],
    miniIds,
    einstellung,
    jetzt,
  });
const ids = (jetzt: string, einstellung = an) =>
  liste(jetzt, einstellung).map((m) => m.id);

describe("eine Woche vorher", () => {
  it("gilt vom Sonntag davor bis zum Samstag davor", () => {
    expect(ids("2026-11-14T12:00")).toEqual([]);
    expect(ids("2026-11-15T00:00")).toEqual(["minis-woche:2026-11-22"]);
    expect(ids("2026-11-20T23:59")).toEqual(["minis-woche:2026-11-22"]);
    expect(ids("2026-11-21T08:00")).toContain("minis-woche:2026-11-22");
    expect(ids("2026-11-22T00:00")).not.toContain("minis-woche:2026-11-22");
  });

  it("Text mit Zeitraum, Art minis, Pfad /minis, Zeit = Beginn des Fensters", () => {
    const [m] = liste("2026-11-16T10:00");
    expect(m.text).toBe(
      "Nächste Woche: Dienstwoche der Minis (22.–28. November)",
    );
    expect(m.art).toBe("minis");
    expect(m.pfad).toBe("/minis");
    expect(m.zeit).toBe(new Date("2026-11-15T00:00").toISOString());
  });

  it("gilt auch für Wochen für alle", () => {
    expect(ids("2026-12-14T10:00")).toEqual(["minis-woche:2026-12-20"]);
  });
});

describe("am Vortag", () => {
  it("je Gottesdienst eine Meldung, nur am Kalendertag davor", () => {
    expect(ids("2026-11-21T08:00")).toEqual([
      "minis-woche:2026-11-22",
      "minis-vortag:g1",
      "minis-vortag:g1b",
    ]);
    expect(ids("2026-11-22T08:00")).toEqual([]);
    expect(ids("2026-11-25T23:59")).toEqual(["minis-vortag:g2"]);
  });

  it("Text mit Uhrzeit, Titel und Ort", () => {
    const m = liste("2026-11-25T10:00")[0];
    expect(m.text).toBe("Morgen 19:00: Ministrieren · Abendmesse, Pfarrkirche");
    expect(m.zeit).toBe(new Date("2026-11-25T00:00").toISOString());
  });
});

describe("Schalter und Datensparsamkeit", () => {
  it("beide Schalter wirken einzeln", () => {
    expect(
      ids("2026-11-21T08:00", { wocheVorher: false, vortag: true }),
    ).toEqual(["minis-vortag:g1", "minis-vortag:g1b"]);
    expect(
      ids("2026-11-21T08:00", { wocheVorher: true, vortag: false }),
    ).toEqual(["minis-woche:2026-11-22"]);
    expect(
      ids("2026-11-21T08:00", { wocheVorher: false, vortag: false }),
    ).toEqual([]);
  });

  it("ohne eigene Minis keine Meldung, und nie eine Mini-ID im Text", () => {
    expect(liste("2026-11-21T08:00", an, [])).toEqual([]);
    for (const m of liste("2026-11-21T08:00"))
      expect(m.text).not.toMatch(/\ba\b|\bx\b/);
  });
});
```

- [ ] **Step 2: Test laufen lassen, er muss scheitern**

Run: `npx vitest run --maxWorkers=2 src/lib/minis/erinnerung.spec.ts`
Expected: FAIL, Modul `./erinnerung` fehlt.

- [ ] **Step 3: `erinnerung.ts` umsetzen**

`apps/web/src/lib/minis/erinnerung.ts`:

```ts
/**
 * Erinnerungen an die Dienste der Minis (Rework P9e, Spez. §2): die heute
 * gültigen Meldungen für die Glocke. Reine Funktion, `jetzt` kommt von außen.
 * In den Texten stehen keine Namen (E-P9e-6).
 */
import { wochenZeitraumLang } from "../demo/minis";
import type { Meldung } from "../meldungen";
import { tagPlus } from "./dienstwochen";
import { eigeneDienste, eigeneWochen, uhrzeit, type DranEingabe } from "./dran";

export type MinisErinnerungEinstellung = {
  wocheVorher: boolean;
  vortag: boolean;
};

/** Beginn eines lokalen Kalendertags als ISO-Zeitpunkt. */
const tagesBeginn = (tag: string): string =>
  new Date(`${tag}T00:00`).toISOString();

export function minisErinnerungen(
  e: DranEingabe & { einstellung: MinisErinnerungEinstellung },
): Meldung[] {
  const heute = e.jetzt.slice(0, 10);
  const liste: Meldung[] = [];
  if (!e.miniIds.length) return liste;

  // Eine Woche vorher: vom Sonntag 7 Tage vor Beginn bis zum Samstag davor.
  if (e.einstellung.wocheVorher)
    for (const w of eigeneWochen(e.wochen, e.miniIds)) {
      const ab = tagPlus(w.beginn, -7);
      if (ab <= heute && heute < w.beginn)
        liste.push({
          id: `minis-woche:${w.beginn}`,
          art: "minis",
          text: `Nächste Woche: Dienstwoche der Minis (${wochenZeitraumLang(w.beginn)})`,
          pfad: "/minis",
          zeit: tagesBeginn(ab),
        });
    }

  // Am Vortag: den ganzen Kalendertag vor dem Gottesdienst.
  if (e.einstellung.vortag) {
    const morgen = tagPlus(heute, 1);
    for (const { gottesdienst: g } of eigeneDienste(e))
      if (g.start.slice(0, 10) === morgen)
        liste.push({
          id: `minis-vortag:${g.id}`,
          art: "minis",
          text: `Morgen ${uhrzeit(g.start)}: Ministrieren · ${g.titel}, ${g.ort}`,
          pfad: "/minis",
          zeit: tagesBeginn(heute),
        });
  }
  return liste;
}
```

- [ ] **Step 4: Test laufen lassen**

Run: `npx vitest run --maxWorkers=2 src/lib/minis/erinnerung.spec.ts`
Expected: PASS.

- [ ] **Step 5: Zustand und Helfer**

In `apps/web/src/lib/demo/zustand.svelte.ts` im Rückgabeobjekt von `startzustand()` direkt nach dem Feld `gelesenJe` einfügen:

```ts
		/**
		 * P9e: Erinnerungen an Mini-Dienste je Benutzerkonto (Schlüssel
		 * `meineKennung()`). Fehlt ein Eintrag, sind beide an.
		 */
		minisErinnerung: {} as Record<string, { wocheVorher: boolean; vortag: boolean }>,
```

Neu `apps/web/src/lib/demo/minisErinnerung.svelte.ts`:

```ts
/**
 * Einstellungen der Mini-Erinnerungen des angemeldeten Benutzerkontos
 * (Rework P9e, Spez. §2). Standard: beide an. Liest den Demo-Zustand, darum
 * im `$derived` bzw. im Template verwenden.
 */
import type { MinisErinnerungEinstellung } from "../minis/erinnerung";
import { demo, meineKennung } from "./zustand.svelte";

const STANDARD: MinisErinnerungEinstellung = {
  wocheVorher: true,
  vortag: true,
};

export function minisErinnerung(): MinisErinnerungEinstellung {
  return { ...STANDARD, ...demo.minisErinnerung[meineKennung()] };
}

export function minisErinnerungSetzen(
  teil: Partial<MinisErinnerungEinstellung>,
): void {
  demo.minisErinnerung[meineKennung()] = { ...minisErinnerung(), ...teil };
}
```

- [ ] **Step 6: In die Glocke einspeisen**

In `apps/web/src/lib/demo/meldungenAktionen.svelte.ts`:

Importe ergänzen:

```ts
import { minisErinnerungen } from "../minis/erinnerung";
import { eigeneKinder, kinderDesKontos, meineMiniIds } from "./familie.svelte";
import { lokalIso } from "./minis";
import { alleGottesdienste } from "./minisAktionen.svelte";
import { minisErinnerung } from "./minisErinnerung.svelte";
```

(Die bestehende Zeile `import { eigeneKinder, kinderDesKontos } from './familie.svelte';` wird durch die mit `meineMiniIds` ersetzt.)

In `abgeleitet()` die letzte Zeile

```ts
return familienMeldungen(gruppen, startAufgaben(heute), ab);
```

ersetzen durch:

```ts
return [
  ...familienMeldungen(gruppen, startAufgaben(heute), ab),
  // P9e: Erinnerungen an die eigenen Mini-Dienste (ohne Namen).
  ...minisErinnerungen({
    wochen: demo.dienstwochen,
    gottesdienste: alleGottesdienste(),
    vertretungen: demo.vertretungen,
    miniIds: meineMiniIds(),
    einstellung: minisErinnerung(),
    jetzt: lokalIso(jetzt),
  }),
];
```

Den Kommentar über `abgeleitet()` um einen Satz ergänzen: „Dazu die Erinnerungen an Mini-Dienste (P9e).“

- [ ] **Step 7: Test der Einstellungen-Seite erweitern (scheitert zuerst)**

In `apps/web/src/routes/einstellungen/einstellungen.svelte.spec.ts`:

- In dem bestehenden Test die Zeile `expect(page.getByRole('switch').elements()).toHaveLength(2); // Push, Erinnerung` ersetzen durch `expect(page.getByRole('switch').elements()).toHaveLength(4); // Push, Gruppenstunden, zwei für Minis`.
- Importe ergänzen und einen zweiten `describe`-Block anhängen:

```ts
import { meineMeldungen } from "#lib/demo/meldungenAktionen.svelte.ts";
import { anmelden } from "#lib/demo/sitzung.svelte.ts";
import { demoJetzt } from "#lib/demo/zustand.svelte.ts";
import { tagPlus, wochenBeginn } from "#lib/minis/dienstwochen.ts";
import { tagSchluessel } from "#lib/kalender.ts";

describe("Erinnerungen an Mini-Dienste (P9e)", () => {
  beforeEach(() => demoZuruecksetzen());

  const minisMeldungen = () =>
    meineMeldungen().filter((m) => m.id.startsWith("minis-woche:"));

  it("Schalter „Minis: eine Woche vorher“ nimmt die Meldung aus der Glocke", async () => {
    anmelden("eltern");
    // Jonas ist in der Woche nach der laufenden dran: heute gilt „eine Woche vorher“.
    const naechste = tagPlus(wochenBeginn(tagSchluessel(demoJetzt())), 7);
    demo.dienstwochen = [
      {
        id: "dw-test",
        beginn: naechste,
        minis: ["k-jonas"],
        veroeffentlicht: true,
      },
    ];
    render(Einstellungen);
    expect(minisMeldungen()).toHaveLength(1);
    expect(minisMeldungen()[0].text).not.toContain("Jonas");

    const woche = page.getByRole("switch", {
      name: /Minis: eine Woche vorher/,
    });
    await expect.element(woche).toBeChecked();
    await woche.click();
    await expect.element(woche).not.toBeChecked();
    expect(minisMeldungen()).toHaveLength(0);

    await expect
      .element(page.getByRole("switch", { name: /Minis: am Vortag/ }))
      .toBeChecked();
    await expect
      .element(page.getByRole("switch", { name: /Gruppenstunden: am Vortag/ }))
      .toBeVisible();
    await expect
      .element(
        page.getByText(
          "Erinnerungen erscheinen derzeit in der Glocke der App.",
        ),
      )
      .toBeVisible();
  });

  it("ohne eigene Minis keine Minis-Schalter", async () => {
    anmelden("eltern");
    for (const k of demo.kinder)
      k.gruppen = k.gruppen.filter((gr) => gr !== "minis");
    render(Einstellungen);
    await expect
      .element(page.getByRole("switch", { name: /Gruppenstunden: am Vortag/ }))
      .toBeVisible();
    expect(page.getByRole("switch").elements()).toHaveLength(2);
  });
});
```

Run: `npx vitest run --maxWorkers=2 src/routes/einstellungen/einstellungen.svelte.spec.ts`
Expected: FAIL (Schalter fehlen).

- [ ] **Step 8: Einstellungen-Seite umsetzen**

In `apps/web/src/routes/einstellungen/+page.svelte` den `<script>`-Kopf so ändern:

```svelte
<script lang="ts">
	import { resolve } from '$app/paths';
	import Schalter from '#lib/components/Schalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { familie, meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import { minisErinnerung, minisErinnerungSetzen } from '#lib/demo/minisErinnerung.svelte.ts';

	// Testversion: Push und Gruppenstunden werden noch nicht gespeichert.
	let push = $state(false);
	let erinnerungen = $state(true);
	// P9e: Die beiden Minis-Schalter wirken auf die Glocke (je Konto im Demo-Zustand).
	const hatMinis = $derived(meineMiniIds().length > 0);
	const minis = $derived(minisErinnerung());
	// (bestehende Kommentare zu Fotos, P4 und P13 bleiben stehen)
</script>
```

Die Karte im Abschnitt „Benachrichtigungen“ ersetzen durch:

```svelte
		<div class="karte">
			<Schalter
				id="push"
				label="Push-Nachrichten"
				beschreibung="Nur kurze Hinweise ohne Namen, z. B. „Neue Info in deiner Gruppe“"
				bind:an={push}
			/>
			<Schalter
				id="erinnerung"
				label="Gruppenstunden: am Vortag"
				beschreibung="Erinnerung an die nächste Gruppenstunde"
				bind:an={erinnerungen}
			/>
			{#if hatMinis}
				<Schalter
					id="minis-woche"
					label="Minis: eine Woche vorher"
					beschreibung="Am Sonntag, bevor die Dienstwoche beginnt"
					bind:an={() => minis.wocheVorher, (an) => minisErinnerungSetzen({ wocheVorher: an })}
				/>
				<Schalter
					id="minis-vortag"
					label="Minis: am Vortag"
					beschreibung="Am Tag vor jedem Gottesdienst der Dienstwoche"
					bind:an={() => minis.vortag, (an) => minisErinnerungSetzen({ vortag: an })}
				/>
			{/if}
			<p class="hinweis">
				Erinnerungen erscheinen derzeit in der Glocke der App. Nachrichten aufs Handy folgen später.
			</p>
		</div>
```

Im `<style>` ergänzen:

```css
.hinweis {
  margin: var(--abstand-1) 0 0;
  color: var(--text-leise);
  font-size: 14px;
  line-height: 1.5;
}
```

- [ ] **Step 9: Tests laufen lassen**

Run: `npx vitest run --maxWorkers=2 src/routes/einstellungen/einstellungen.svelte.spec.ts src/lib/minis/erinnerung.spec.ts src/lib/demo/meldungenAktionen.spec.ts src/lib/demo/zustand.spec.ts`
Expected: PASS. Scheitert ein bestehender Test in `meldungenAktionen.spec.ts`, weil er die genaue Zahl der Meldungen einer Familie mit Minis erwartet und heute eine Erinnerung gilt: dort die Minis-Erinnerungen ausfiltern (`.filter((m) => !m.id.startsWith('minis-'))`), nicht die Erwartung an die übrigen Meldungen ändern.

- [ ] **Step 10: Commit**

```bash
npx prettier --write src/lib/minis/erinnerung.ts src/lib/minis/erinnerung.spec.ts src/lib/demo/minisErinnerung.svelte.ts src/lib/demo/zustand.svelte.ts src/lib/demo/meldungenAktionen.svelte.ts src/routes/einstellungen/+page.svelte src/routes/einstellungen/einstellungen.svelte.spec.ts
npx eslint src/lib/minis/erinnerung.ts src/lib/minis/erinnerung.spec.ts src/lib/demo/minisErinnerung.svelte.ts src/lib/demo/zustand.svelte.ts src/lib/demo/meldungenAktionen.svelte.ts src/routes/einstellungen
git add apps/web/src/lib/minis/erinnerung.ts apps/web/src/lib/minis/erinnerung.spec.ts apps/web/src/lib/demo/minisErinnerung.svelte.ts apps/web/src/lib/demo/zustand.svelte.ts apps/web/src/lib/demo/meldungenAktionen.svelte.ts apps/web/src/routes/einstellungen/+page.svelte apps/web/src/routes/einstellungen/einstellungen.svelte.spec.ts
git commit -m "P9e: Erinnerungen an Mini-Dienste in der Glocke, Schalter in den Einstellungen"
```

---

### Task 4: `DienstKarte.svelte`

**Files:**

- Create: `apps/web/src/lib/components/minis/DienstKarte.svelte`
- Test: `apps/web/src/lib/components/minis/dienst-karte.svelte.spec.ts`

**Interfaces:**

- Consumes (Task 1): `Dran`, `dranTitel(d, namen)`, `wannText(start, heute)`, `abstandText(tage)` aus `#lib/minis/dran.ts`; `wochenZeitraumLang(beginn)` aus `#lib/demo/minis.ts`; `Icon` (`name="minis"`, `name="chevron-right"`).
- Produces: Komponente mit Props `dran: Dran`, `namen?: string[]` (Vornamen der eigenen Minis der Woche; leer = du-Anrede), `heute: string` (ISO-Tag), `href?: string` (vorhanden: Link „Zu den Dienstwochen“), `children?: Snippet` (Aktionen bzw. Gottesdienst-Liste der Seite). Wurzel: `<section class="dienstkarte">` mit zugänglichem Namen = Titel. Ohne Zustand und ohne Vertretung rendert sie nichts.

- [ ] **Step 1: Test schreiben**

`apps/web/src/lib/components/minis/dienst-karte.svelte.spec.ts`:

```ts
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { PlanGottesdienst } from "#lib/demo/minis.ts";
import type { Dienstwoche } from "#lib/minis/dienstwochen.ts";
import type { Dran } from "#lib/minis/dran.ts";
import DienstKarte from "./DienstKarte.svelte";

const woche: Dienstwoche = {
  id: "w1",
  beginn: "2026-11-22",
  minis: ["k-jonas"],
  veroeffentlicht: true,
};
const g = (id: string, start: string, titel: string): PlanGottesdienst => ({
  id,
  start,
  titel,
  ort: "Pfarrkirche",
});
const g1 = g("g1", "2026-11-22T09:30", "Pfarrgottesdienst");
const g2 = g("g2", "2026-11-26T19:00", "Abendmesse");
const karte = (name: string | RegExp) => page.getByRole("region", { name });

describe("DienstKarte", () => {
  it("davor: ruhig, Zeitraum, Abstand in Worten, erster Gottesdienst", async () => {
    const dran: Dran = {
      zustand: "davor",
      woche,
      minis: ["k-jonas"],
      tageBis: 6,
      erster: g1,
    };
    render(DienstKarte, { dran, namen: ["Jonas"], heute: "2026-11-16" });
    const k = karte("Nächste Dienstwoche von Jonas");
    await expect.element(k).toBeVisible();
    expect(k.element().classList.contains("laeuft")).toBe(false);
    expect(k.element().textContent).toContain("22.–28. November");
    expect(k.element().textContent).toContain("in 6 Tagen");
    expect(k.element().textContent).toContain("9:30");
  });

  it("läuft: hervorgehoben mit Icon, nächster Gottesdienst groß, weitere darunter", async () => {
    const dran: Dran = {
      zustand: "laeuft",
      woche,
      minis: ["k-jonas"],
      naechster: g1,
      weitere: [g2],
    };
    render(DienstKarte, {
      dran,
      namen: ["Jonas"],
      heute: "2026-11-22",
      href: "/minis",
    });
    const k = karte("Diese Woche ist Jonas dran");
    await expect.element(k).toBeVisible();
    expect(k.element().classList.contains("laeuft")).toBe(true);
    expect(k.element().querySelector("svg")).not.toBeNull();
    await expect.element(k.getByText("heute 9:30")).toBeVisible();
    expect(k.element().textContent).toContain("Pfarrgottesdienst");
    expect(k.element().textContent).toContain("Pfarrkirche");
    expect(k.element().textContent).toContain("Abendmesse");
    await expect
      .element(k.getByRole("link", { name: "Zu den Dienstwochen" }))
      .toHaveAttribute("href", "/minis");
  });

  it("du-Anrede und Woche für alle", async () => {
    const dran: Dran = {
      zustand: "laeuft",
      woche,
      minis: ["k-sophie"],
      naechster: g1,
      weitere: [],
    };
    const { unmount } = render(DienstKarte, { dran, heute: "2026-11-21" });
    await expect.element(karte("Diese Woche bist du dran")).toBeVisible();
    await expect.element(page.getByText("morgen 9:30")).toBeVisible();
    unmount();
    const alle: Dran = {
      zustand: "laeuft",
      woche: { ...woche, minis: [], alle: true },
      minis: [],
      naechster: g1,
      weitere: [],
    };
    render(DienstKarte, { dran: alle, namen: [], heute: "2026-11-22" });
    await expect
      .element(karte("Diese Woche sind alle Minis gebeten"))
      .toBeVisible();
  });

  it("geschafft: Dank und die nächste Woche klein", async () => {
    const dran: Dran = {
      zustand: "geschafft",
      woche,
      minis: ["k-jonas"],
      danach: { ...woche, id: "w9", beginn: "2026-12-13" },
    };
    render(DienstKarte, { dran, namen: ["Jonas"], heute: "2026-11-27" });
    const k = karte("Für diese Woche geschafft. Danke!");
    await expect.element(k).toBeVisible();
    expect(k.element().classList.contains("laeuft")).toBe(false);
    expect(k.element().textContent).toContain(
      "Nächste Dienstwoche: 13.–19. Dezember",
    );
  });

  it("Vertretung in fremder Woche als ruhige Zeile; ohne alles keine Karte", async () => {
    const { unmount } = render(DienstKarte, {
      dran: { zustand: "keine", vertretung: g2 },
      heute: "2026-11-22",
    });
    const k = karte("Nächster Dienst");
    await expect.element(k).toBeVisible();
    expect(k.element().textContent).toContain("Vertretung:");
    expect(k.element().textContent).toContain("Abendmesse");
    unmount();
    render(DienstKarte, { dran: { zustand: "keine" }, heute: "2026-11-22" });
    expect(document.querySelector(".dienstkarte")).toBeNull();
  });
});
```

- [ ] **Step 2: Test laufen lassen, er muss scheitern**

Run: `npx vitest run --maxWorkers=2 src/lib/components/minis/dienst-karte.svelte.spec.ts`
Expected: FAIL, Komponente fehlt.

- [ ] **Step 3: Komponente umsetzen**

`apps/web/src/lib/components/minis/DienstKarte.svelte`:

```svelte
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { wochenZeitraumLang } from '#lib/demo/minis.ts';
	import { abstandText, dranTitel, wannText, type Dran } from '#lib/minis/dran.ts';

	/*
	 * „Du bist dran“ (Rework P9e, Spez. §1): eine Karte für Startseite und
	 * „Meine Wochen“. Hervorgehoben nur, solange die eigene Woche läuft; die
	 * Überschrift und das Icon sagen dasselbe wie die Farbe.
	 */
	let {
		dran,
		namen = [],
		heute,
		href,
		children
	}: {
		dran: Dran;
		/** Vornamen der eigenen Minis der Woche; leer = du-Anrede. */
		namen?: string[];
		/** Stichtag (ISO-Tag). */
		heute: string;
		/** Vorhanden: Link „Zu den Dienstwochen“ am Fuß der Karte. */
		href?: string;
		/** Aktionen der Seite, z. B. die Gottesdienste mit „… kann nicht“. */
		children?: Snippet;
	} = $props();

	const uid = $props.id();
	const titel = $derived(dranTitel(dran, namen));
</script>

{#if dran.zustand !== 'keine' || dran.vertretung}
	<section
		class="dienstkarte"
		class:laeuft={dran.zustand === 'laeuft'}
		aria-labelledby="{uid}-titel"
	>
		{#if dran.zustand === 'laeuft'}
			<div class="kopf">
				<span class="zeichen" aria-hidden="true"><Icon name="minis" groesse={22} /></span>
				<h2 class="titel" id="{uid}-titel">{titel}</h2>
			</div>
			<p class="gross">{wannText(dran.naechster.start, heute)}</p>
			<p class="wo">{dran.naechster.titel} · {dran.naechster.ort}</p>
			{#if !children && dran.weitere.length}
				<ul class="weitere" aria-label="Weitere Gottesdienste dieser Woche">
					{#each dran.weitere as g (g.id)}
						<li>{wannText(g.start, heute)} · {g.titel}</li>
					{/each}
				</ul>
			{/if}
		{:else if dran.zustand === 'davor'}
			<span class="ueber" id="{uid}-titel">{titel}</span>
			<h2 class="zeitraum">{wochenZeitraumLang(dran.woche.beginn)}</h2>
			<p class="wo">
				{abstandText(dran.tageBis)}{dran.erster
					? ` · erster Gottesdienst: ${wannText(dran.erster.start, heute)}`
					: ''}
			</p>
			{#if dran.woche.alle}
				<p class="leise">Woche für alle: Wir bitten alle Minis zu ministrieren.</p>
			{/if}
		{:else if dran.zustand === 'geschafft'}
			<h2 class="titel ruhig" id="{uid}-titel">{titel}</h2>
			{#if dran.danach}
				<p class="leise">Nächste Dienstwoche: {wochenZeitraumLang(dran.danach.beginn)}</p>
			{/if}
		{:else}
			<span class="ueber" id="{uid}-titel">{titel}</span>
		{/if}

		{#if dran.vertretung}
			<p class="leise">
				Vertretung: {wannText(dran.vertretung.start, heute)} · {dran.vertretung.titel}
			</p>
		{/if}

		{@render children?.()}

		{#if href}
			<a class="weiter" {href}>Zu den Dienstwochen <Icon name="chevron-right" groesse="1em" /></a>
		{/if}
	</section>
{/if}

<style>
	.dienstkarte {
		background: var(--flaeche);
		border: 2px solid transparent;
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	/* Läuft die eigene Woche: gelbe Fläche und kräftiger Rand, dazu Icon und Überschrift. */
	.dienstkarte.laeuft {
		background: var(--hinweis-flaeche);
		border-color: var(--akzent);
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.zeichen {
		display: inline-flex;
		color: var(--akzent);
		flex: none;
	}
	.ueber {
		font-size: var(--text-ueberzeile, var(--text-klein));
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--akzent);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.titel.ruhig {
		font-size: var(--text-h3, 20px);
	}
	p {
		margin: 0;
	}
	.gross {
		font-size: var(--text-h2);
		font-weight: 700;
		line-height: 1.15;
	}
	.wo {
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: 14px;
	}
	.weitere {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-1);
		color: var(--text-leise);
		font-size: 14px;
	}
	.weiter {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		color: var(--text);
		font-weight: 700;
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 4px;
	}
	.weiter:hover {
		text-decoration-color: var(--akzent);
	}
</style>
```

- [ ] **Step 4: Tests laufen lassen**

Run: `npx vitest run --maxWorkers=2 src/lib/components/minis/dienst-karte.svelte.spec.ts src/lib/icons.spec.ts`
Expected: PASS. Prüfe zusätzlich im laufenden Test oder per Suche, dass `--hinweis-flaeche`, `--akzent`, `--text-leise`, `--farbe-linie` und `--radius-gross` in den Tokens existieren (`grep -rn "hinweis-flaeche" src/lib/styles src/app.css`). Fehlt eines, das nächstliegende vorhandene Token aus `KatalogLegende.svelte` bzw. `routes/minis/+page.svelte` nehmen.

- [ ] **Step 5: Commit**

```bash
npx prettier --write src/lib/components/minis/DienstKarte.svelte src/lib/components/minis/dienst-karte.svelte.spec.ts
npx eslint src/lib/components/minis/DienstKarte.svelte src/lib/components/minis/dienst-karte.svelte.spec.ts
git add apps/web/src/lib/components/minis/DienstKarte.svelte apps/web/src/lib/components/minis/dienst-karte.svelte.spec.ts
git commit -m "P9e: DienstKarte für Startseite und Meine Wochen"
```

---

### Task 5: Seiten – „Meine Wochen“, Plan-Menü, Startseite

**Files:**

- Modify: `apps/web/src/routes/minis/+page.svelte` (Script ab Zeile 87, Template Zeilen 398–412, Zeile 482–492, Style)
- Modify: `apps/web/src/lib/components/minis/katalog/MinisKatalog.svelte` (Props Zeilen 43–80, `aktionen` Zeilen 202–210)
- Modify: `apps/web/src/routes/+page.svelte` (Script Zeilen 82–90, Template Zeilen 226–252, Style `.naechstes-minis`)
- Test: `apps/web/src/routes/minis/minis.svelte.spec.ts`, `apps/web/src/routes/startseite-aufbau.svelte.spec.ts`

**Interfaces:**

- Consumes: `dran(e)`, `eigeneDienste(e)`, `DranEingabe` (Task 1); `icsText`, `ICS_DATEINAME` (Task 2); `DienstKarte` (Task 4); `herunterladen(daten: Blob, dateiname: string)` aus `#lib/herunterladen.ts`; `melden(text)` aus `#lib/meldung.svelte.ts`.
- Produces: `MinisKatalog`-Prop `onkalender?: () => void` (vorhanden ⇒ Menüeintrag „Meine Dienste in den Kalender“). Auf `/minis` Knopf „In meinen Kalender“.

- [ ] **Step 1: Tests für `/minis` ergänzen (scheitern zuerst)**

In `apps/web/src/routes/minis/minis.svelte.spec.ts`:

1. Die Testwoche `dw-alle` liegt am 20.12. und wäre seit E-P9e-7 die nächste eigene Woche. Damit die bestehenden Erwartungen („27. Dezember – 2. Jänner“ als nächste Woche) gelten, in der Konstante `wochen` ihren Beginn auf `'2027-01-17'` setzen. Danach die Spec laufen lassen und nur Erwartungen anpassen, die das Datum der Woche für alle nennen (z. B. „20.–26. Dezember“ wird „17.–23. Jänner“).
2. Am Ende der Datei anhängen:

```ts
describe("P9e: Dienst-Karte und Kalender", () => {
  it("Woche für alle zählt als nächste Woche und zeigt den Abstand", async () => {
    anmelden("eltern");
    demo.dienstwochen = [
      {
        id: "dw-alle2",
        beginn: "2026-12-20",
        minis: [],
        veroeffentlicht: true,
        alle: true,
      },
    ];
    await render(Seite);
    const karte = page.getByRole("region", { name: "Nächste Dienstwoche" });
    await expect.element(karte).toBeVisible();
    expect(karte.element().textContent).toContain("20.–26. Dezember");
    expect(karte.element().textContent).toMatch(/in \d+ Tagen|ab morgen/);
    expect(karte.element().textContent).toContain("Woche für alle");
  });

  it("läuft die eigene Woche, steht „Diese Woche ist Jonas dran“ hervorgehoben", async () => {
    anmelden("eltern");
    const beginn = wochenBeginn(lokalIso(demoJetzt()).slice(0, 10));
    demo.dienstwochen = [
      { id: "dw-jetzt", beginn, minis: ["k-jonas"], veroeffentlicht: true },
    ];
    // Ein Gottesdienst am Samstag dieser Woche um 23:59 ist an jedem Tag der Woche kommend.
    const samstag = new Date(`${beginn}T12:00`);
    samstag.setDate(samstag.getDate() + 6);
    const tag = lokalIso(samstag).slice(0, 10);
    demo.termine = [
      ...demo.termine.filter((t) => !t.gottesdienst),
      {
        ...demo.termine.find((t) => t.gottesdienst)!,
        id: "m-test",
        start: `${tag}T23:59`,
        titel: "Testmesse",
      },
    ];
    await render(Seite);
    const karte = page.getByRole("region", {
      name: "Diese Woche ist Jonas dran",
    });
    await expect.element(karte).toBeVisible();
    expect(karte.element().classList.contains("laeuft")).toBe(true);
    expect(karte.element().textContent).toContain("Testmesse");
    await expect
      .element(karte.getByRole("button", { name: /Jonas kann nicht/ }))
      .toBeVisible();
  });

  it("„In meinen Kalender“ nur mit kommenden eigenen Diensten, mit Hinweis", async () => {
    anmelden("eltern");
    await render(Seite);
    await expect
      .element(page.getByRole("button", { name: "In meinen Kalender" }))
      .toBeVisible();
    await expect
      .element(
        page.getByText("Der Kalender aktualisiert sich nicht von selbst.", {
          exact: false,
        }),
      )
      .toBeVisible();
  });

  it("ohne kommende Dienste kein Kalender-Knopf", async () => {
    anmelden("eltern");
    demo.dienstwochen = [
      {
        id: "dw-alt",
        beginn: "2026-10-11",
        minis: ["k-jonas"],
        veroeffentlicht: true,
      },
    ];
    await render(Seite);
    expect(
      page.getByRole("button", { name: "In meinen Kalender" }).elements(),
    ).toHaveLength(0);
  });
});
```

Run: `npx vitest run --maxWorkers=2 src/routes/minis/minis.svelte.spec.ts`
Expected: die neuen Tests FAIL.

- [ ] **Step 2: `/minis` umsetzen**

In `apps/web/src/routes/minis/+page.svelte`:

Importe ergänzen:

```ts
import DienstKarte from "#lib/components/minis/DienstKarte.svelte";
import { herunterladen } from "#lib/herunterladen.ts";
import { dran as dranVon, eigeneDienste } from "#lib/minis/dran.ts";
import { ICS_DATEINAME, icsText } from "#lib/minis/ics.ts";
```

Den Block „Meine Wochen“ im Script (bisher `naechste`/`weitere`) so ändern:

```ts
// Meine Wochen: die Dienst-Karte (P9e), weitere kommende und Vergangenes eingeklappt.
// „Offen“ ist dieselbe Regel wie auf Startseite und im Leitungsraum (`wocheOffen`).
const meineWochen = $derived(
  minis.length ? wochenDerMinis(demo.dienstwochen, minis) : [],
);
const offen = (w: Dienstwoche) => wocheOffen(w, gottesdienste, jetzt);
const kommende = $derived(meineWochen.filter(offen));
const dranEingabe = $derived({
  wochen: demo.dienstwochen,
  gottesdienste,
  vertretungen: demo.vertretungen,
  miniIds: minis,
  jetzt,
});
const stand = $derived(dranVon(dranEingabe));
// Die Woche der Karte (läuft oder steht bevor), auch eine Woche für alle (E-P9e-7).
const kartenWoche = $derived(
  stand.zustand === "davor" || stand.zustand === "laeuft"
    ? stand.woche
    : undefined,
);
const kartenNamen = $derived(
  fuerKind && stand.zustand !== "keine" ? stand.minis.map(name) : [],
);
const weitere = $derived(kommende.filter((w) => w.id !== kartenWoche?.id));
const vergangene = $derived(meineWochen.filter((w) => !offen(w)));
const eigeneIn = (w: Dienstwoche) => w.minis.filter((id) => minis.includes(id));

// Kalender-Export (P9e, Spez. §3): alle kommenden eigenen Dienste, ohne Namen.
const dienste = $derived(eigeneDienste(dranEingabe));
function inKalender() {
  const termine = dienste.map(({ gottesdienst: g }) => ({
    id: g.id,
    start: g.start,
    titel: g.titel,
    ort: g.ort,
  }));
  herunterladen(
    new Blob([icsText(termine, new Date())], {
      type: "text/calendar;charset=utf-8",
    }),
    ICS_DATEINAME,
  );
  melden("Datei gespeichert. Öffne sie, um die Termine zu übernehmen.");
}
```

(Die bisherige Zeile `const naechste = …` entfällt; `naechste` wird nirgends mehr gebraucht.)

Im Template den Block `{#if naechste} … {:else} <Leer …/> {/if}` (Zeilen 399–412) ersetzen durch:

```svelte
	{#if stand.zustand === 'keine' && !stand.vertretung}
		<Leer
			titel={vergangene.length ? 'Keine kommende Dienstwoche' : 'Noch keine Dienstwoche'}
			text="Sobald der Plan veröffentlicht ist, steht die nächste Woche hier."
		/>
	{:else}
		<div class="haupt-karte">
			<DienstKarte dran={stand} namen={kartenNamen} {heute}>
				{#if kartenWoche}{@render woche(kartenWoche, !kartenWoche.alle)}{/if}
			</DienstKarte>
		</div>
	{/if}

	{#if dienste.length}
		<div class="kalender">
			<Knopf onclick={inKalender}>In meinen Kalender</Knopf>
			<p class="leise">
				Der Kalender aktualisiert sich nicht von selbst. Nach einem neuen Plan oder einer Änderung
				bitte noch einmal übernehmen.
			</p>
		</div>
	{/if}
```

Beim `<MinisKatalog …>` ergänzen:

```svelte
		onkalender={dienste.length ? inKalender : undefined}
```

Im `<style>` ergänzen (und `.haupt-karte` behält `max-width: 720px`):

```css
.kalender {
  max-width: 720px;
  margin-top: var(--abstand-3);
  display: grid;
  gap: var(--abstand-2);
  justify-items: start;
}
.kalender p {
  margin: 0;
}
```

Wird die Klasse `.ueber` oder das Snippet `wochenKopf` danach nur noch an anderen Stellen gebraucht, bleiben sie; meldet svelte-check „unused CSS selector“ für `.ueber`, die Regel entfernen.

- [ ] **Step 3: Menüeintrag im Katalog**

In `apps/web/src/lib/components/minis/katalog/MinisKatalog.svelte`:

Bei den Props nach `ondrucken,` die Zeile `onkalender,` einfügen und im Typ nach dem `ondrucken`-Eintrag:

```ts
		/** Vorhanden ⇒ „⋯“ → „Meine Dienste in den Kalender“ (nur Familien-Seite, P9e). */
		onkalender?: () => void;
```

In `aktionen` nach der `ondrucken`-Zeile:

```ts
			...(onkalender ? [{ text: 'Meine Dienste in den Kalender', aktion: onkalender }] : []),
```

In `apps/web/src/lib/components/minis/katalog/minis-katalog.svelte.spec.ts` einen Test anhängen. Dafür das Render-Muster und die Requisiten des vorhandenen Tests zu „Drucken oder als PDF“ in derselben Datei übernehmen und nur `onkalender` zusätzlich übergeben:

```ts
it("P9e: „Meine Dienste in den Kalender“ im Menü, wenn onkalender gesetzt ist", async () => {
  let gerufen = 0;
  // Requisiten wie im Test zu „Drucken oder als PDF“, zusätzlich:
  render(MinisKatalog, { ...requisiten, onkalender: () => gerufen++ });
  await page.getByRole("button", { name: /^Weitere Aktionen/ }).click();
  await page
    .getByRole("menuitem", { name: "Meine Dienste in den Kalender" })
    .click();
  expect(gerufen).toBe(1);
});
```

(`requisiten` steht für das Objekt, das der Druck-Test an `render` übergibt; heißt es dort anders oder wird es inline gebaut, denselben Aufbau verwenden.)

- [ ] **Step 4: Startseite umsetzen**

In `apps/web/src/routes/+page.svelte`:

Importe ergänzen:

```ts
import DienstKarte from "#lib/components/minis/DienstKarte.svelte";
import { dran as dranVon } from "#lib/minis/dran.ts";
```

Im Script die Zeilen zu `wocheKinder` (88–90) ersetzen durch:

```ts
// P9e: „Du bist dran“. Eltern immer, Jugendliche und Mitglieder nur, wenn die
// Woche läuft oder geschafft ist (davor steht oben schon „Dein nächster Dienst“).
const stand = $derived(
  dranVon({
    wochen: demo.dienstwochen,
    gottesdienste: alleGottesdienste(),
    vertretungen: demo.vertretungen,
    miniIds: gezeigteMinis,
    jetzt: jetztLokal(),
  }),
);
const standNamen = $derived(
  jugend || stand.zustand === "keine"
    ? []
    : kinder.filter((k) => stand.minis.includes(k.id)).map((k) => k.vorname),
);
const karteZeigen = $derived(
  !jugend || stand.zustand === "laeuft" || stand.zustand === "geschafft",
);
```

(`dienstwoche` bleibt, die Vorschau der Erlebnis-Karte „Minis“ nutzt sie.)

Im Template den Block `{#if !jugend && dienstwoche && wocheKinder.length} … {/if}` (die Pille `.naechstes-minis`, Zeilen 226–235) löschen. In `<div class="daneben">` als erstes Kind einfügen:

```svelte
					{#if karteZeigen}
						<DienstKarte dran={stand} namen={standNamen} {heute} href={resolve('/minis')} />
					{/if}
```

Im `<style>` die Regeln `.naechstes-minis`, `.naechstes-minis:hover` und `.naechstes-minis:focus-visible` samt Kommentar entfernen.

- [ ] **Step 5: Bestehende Startseiten-Spec anpassen**

In `apps/web/src/routes/startseite-aufbau.svelte.spec.ts` Zeile 213:

```ts
expect(document.querySelector(".naechstes-minis")).toBeNull();
```

ersetzen durch:

```ts
expect(document.querySelector(".dienstkarte")).toBeNull();
```

und dort einen Test anhängen (Aufbau, Anmeldung und `render` wie die Tests daneben in derselben Datei):

```ts
it("P9e: die Dienst-Karte steht auf der Startseite und führt zu den Minis", async () => {
  demoZuruecksetzen();
  anmelden("eltern");
  render(Seite);
  const karte = page.getByRole("region", {
    name: /Dienstwoche|dran|gebeten|geschafft/,
  });
  await expect.element(karte).toBeVisible();
  await expect
    .element(karte.getByRole("link", { name: "Zu den Dienstwochen" }))
    .toHaveAttribute("href", expect.stringMatching(/\/minis$/));
});
```

(Namen der Importe `Seite`, `anmelden`, `demoZuruecksetzen` an die in der Datei vorhandenen angleichen.)

- [ ] **Step 6: Tests laufen lassen**

Run: `npx vitest run --maxWorkers=2 src/routes/minis/minis.svelte.spec.ts src/routes/startseite-aufbau.svelte.spec.ts src/lib/components/minis/katalog/minis-katalog.svelte.spec.ts src/lib/icons.spec.ts`
Expected: PASS. Scheitern weitere Startseiten-Specs (`grep -rln "naechstes-minis\|Dienstwoche von" src/routes --include=*.spec.ts`), die Erwartung auf die Karte umstellen: Region mit Namen `/Dienstwoche|dran|gebeten|geschafft/` statt Link „Dienstwoche von Jonas: …“.

- [ ] **Step 7: Prüfen und Commit**

```bash
npx prettier --write src/routes/minis/+page.svelte src/routes/minis/minis.svelte.spec.ts src/routes/+page.svelte src/routes/startseite-aufbau.svelte.spec.ts src/lib/components/minis/katalog/MinisKatalog.svelte src/lib/components/minis/katalog/minis-katalog.svelte.spec.ts
npx eslint src/routes/minis src/routes/+page.svelte src/routes/startseite-aufbau.svelte.spec.ts src/lib/components/minis/katalog
npm run check
git add apps/web/src/routes/minis/+page.svelte apps/web/src/routes/minis/minis.svelte.spec.ts apps/web/src/routes/+page.svelte apps/web/src/routes/startseite-aufbau.svelte.spec.ts apps/web/src/lib/components/minis/katalog/MinisKatalog.svelte apps/web/src/lib/components/minis/katalog/minis-katalog.svelte.spec.ts
git commit -m "P9e: Dienst-Karte auf Startseite und in Meine Wochen, Kalender-Export"
```

`npm run check` (svelte-check) muss ohne Fehler und ohne neue Warnungen enden.

---

### Task 6: E2E, Stand, Abschluss

**Files:**

- Create: `apps/web/src/routes/minis-familie.e2e.ts`
- Modify: `apps/web/src/routes/startseite.e2e.ts:26-27,92-99`, `apps/web/src/routes/konten.e2e.ts:46,58`, `docs/STAND.md`

**Interfaces:**

- Consumes: alles aus Task 1–5; `test`, `expect`, `direktAls` aus `../lib/e2e-hilfen`.
- Produces: nichts für spätere Aufgaben.

- [ ] **Step 1: Neuer E2E-Test**

`apps/web/src/routes/minis-familie.e2e.ts`:

```ts
import { readFile } from "node:fs/promises";
import { expect, test } from "../lib/e2e-hilfen";

/**
 * Rework P9e: Grundlagen für Familien. Familie Berger (Jonas) sieht die
 * Dienst-Karte, lädt die Dienste als .ics und findet die Schalter. Läuft an
 * jedem Stichtag 13.10.–12.12.: Der Zustand der Karte wird nicht fest
 * erwartet (davor, läuft oder geschafft), die Woche für alle (20.–26.12.)
 * sorgt an jedem Tag für kommende Dienste.
 */
const KARTE = /Dienstwoche|dran|gebeten|geschafft/;

test("Startseite zeigt die Dienst-Karte und führt zu den Minis (P9e)", async ({
  page,
}) => {
  await page.goto("/");
  const karte = page.getByRole("region", { name: KARTE });
  await expect(karte).toBeVisible();
  await karte.getByRole("link", { name: "Zu den Dienstwochen" }).click();
  await expect(page).toHaveURL(/\/minis$/);
  await expect(page.getByRole("region", { name: KARTE })).toBeVisible();
});

test("„In meinen Kalender“ lädt eine .ics ohne Namen (P9e)", async ({
  page,
}) => {
  await page.goto("/minis");
  const laden = page.waitForEvent("download");
  await page.getByRole("button", { name: "In meinen Kalender" }).click();
  const datei = await laden;
  expect(datei.suggestedFilename()).toBe("minis-dienste.ics");
  const text = await readFile((await datei.path())!, "utf8");
  expect(text.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
  expect(text).toContain("BEGIN:VEVENT");
  expect(text).toContain("TZID=Europe/Vienna");
  expect(text).toContain("SUMMARY:Ministrieren: ");
  expect(text).not.toContain("Jonas");
  await expect(
    page.getByText("Datei gespeichert.", { exact: false }),
  ).toBeVisible();
});

test("Plan: „Meine Dienste in den Kalender“ steht im Menü (P9e)", async ({
  page,
}) => {
  await page.goto("/minis");
  await page.getByRole("radio", { name: "Plan", exact: true }).check();
  await page.getByRole("button", { name: /^Weitere Aktionen/ }).click();
  await expect(
    page.getByRole("menuitem", { name: "Meine Dienste in den Kalender" }),
  ).toBeVisible();
});

test("Einstellungen: Minis-Erinnerungen einzeln abschaltbar (P9e)", async ({
  page,
}) => {
  await page.goto("/einstellungen");
  const woche = page.getByRole("switch", { name: /Minis: eine Woche vorher/ });
  const vortag = page.getByRole("switch", { name: /Minis: am Vortag/ });
  await expect(woche).toBeChecked();
  await expect(vortag).toBeChecked();
  await woche.click();
  await expect(woche).not.toBeChecked();
  await expect(vortag).toBeChecked();
  await expect(
    page.getByRole("switch", { name: /Gruppenstunden: am Vortag/ }),
  ).toBeVisible();
  await expect(
    page.getByText("Erinnerungen erscheinen derzeit in der Glocke"),
  ).toBeVisible();
});
```

- [ ] **Step 2: Bestehende E2E anpassen**

`apps/web/src/routes/startseite.e2e.ts`:

- Zeilen 26–27 (Erwartung des Links „Dienstwoche von Jonas: …“ in `naechstes`) ersetzen durch:

```ts
// P9e: die Dienst-Karte von Jonas statt der Pille (Zustand je Stichtag verschieden).
await expect(
  page.getByRole("region", { name: /Dienstwoche|dran|gebeten|geschafft/ }),
).toBeVisible();
```

- Den Test ab Zeile 92 („Nächste Dienstwoche: die Pille führt zu den Minis (P9a)“) löschen; `minis-familie.e2e.ts` deckt den Weg ab.

`apps/web/src/routes/konten.e2e.ts` Zeilen 46 und 58: `{ name: 'Nächste Dienstwoche' }` jeweils ersetzen durch `{ name: /Dienstwoche|dran|gebeten|geschafft/ }`.

- [ ] **Step 3: E2E gezielt laufen lassen**

```bash
npm run build
npx playwright test src/routes/minis-familie.e2e.ts src/routes/startseite.e2e.ts src/routes/konten.e2e.ts src/routes/minisplan.e2e.ts src/routes/minis-katalog.e2e.ts src/routes/glocke.e2e.ts --workers=2
```

Expected: alle grün in den Projekten `handy` und `pc`. Scheitert `glocke.e2e.ts`, weil heute eine Minis-Erinnerung dazukommt und ein Test die genaue Zahl der Meldungen erwartet: den Test so umstellen, dass er Meldungen mit dem Text „Ministrieren“ bzw. „Dienstwoche der Minis“ nicht mitzählt.

- [ ] **Step 4: Gesamtprüfung der geänderten Dateien**

```bash
npx prettier --check src/lib/minis src/lib/components/minis src/lib/demo/minisErinnerung.svelte.ts src/lib/demo/zustand.svelte.ts src/lib/demo/meldungenAktionen.svelte.ts src/routes/minis src/routes/einstellungen src/routes/+page.svelte src/routes/minis-familie.e2e.ts src/routes/startseite.e2e.ts src/routes/konten.e2e.ts
npx eslint src/lib/minis src/lib/components/minis src/lib/demo src/routes
npm run check
npx vitest run --maxWorkers=2 src/lib/icons.spec.ts src/lib/minis src/lib/components/minis/dienst-karte.svelte.spec.ts
```

Expected: alles ohne Fehler.

- [ ] **Step 5: `docs/STAND.md` nachziehen**

Den Stand auf den 16.11.2026 lassen bzw. setzen und im Abschnitt der Minis-Pakete einen Absatz „P9e Grundlagen für Familien“ ergänzen, im Stil des P9c2-Absatzes. Inhalt: Dienst-Karte mit vier Zuständen auf Startseite und in „Meine Wochen“; Erinnerungen in der Glocke (eine Woche vorher, am Vortag) mit zwei Schaltern je Konto; `.ics`-Download ohne Namen; Entscheidungen E-P9e-1 bis -8 mit Verweis auf die Spezifikation; offen: „Plan offline“ als P9e2 mit PWA (#40), Push und Kalender-Abo mit dem Backend (#38). Kein „wird protokolliert“.

- [ ] **Step 6: Commit**

```bash
npx prettier --write ../../docs/STAND.md src/routes/minis-familie.e2e.ts src/routes/startseite.e2e.ts src/routes/konten.e2e.ts
git add apps/web/src/routes/minis-familie.e2e.ts apps/web/src/routes/startseite.e2e.ts apps/web/src/routes/konten.e2e.ts docs/STAND.md
git commit -m "P9e: E2E für Familien-Grundlagen, STAND.md"
```

- [ ] **Step 7: Sichtung**

Vorschau starten (`node ../../node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4177 --strictPort` aus `apps/web`, nach dem Build). In Brave am PC als Elternteil ansehen: Startseite (Karte), `/minis` (Karte, Knopf, Hinweis, Menü im Plan), `/einstellungen` (Schalter), Glocke. Mit Playwright bei 390 px Bildschirmfotos derselben Seiten; `document.documentElement.scrollWidth - innerWidth` muss 0 sein. Temporäre Skripte und Bilder nicht committen.
