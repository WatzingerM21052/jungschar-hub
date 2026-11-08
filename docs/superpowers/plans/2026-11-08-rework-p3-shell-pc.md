# Rework P3 – Shell PC: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die PC-Seitenleiste hat drei Zustände (offen, Icon-Leiste, aus) und einklappbare Kategorien nach Brief §5.2. Dazu kommen eine gemeinsame mitlaufende Kopfleiste und die Übersichtsseiten `/mein-bereich`, `/entdecken` und `/organisation`.

**Architecture:**

- Die Navigationsdaten bleiben reine Funktionen in `lib/navigation.ts` (`pcKategorien`) und speisen Seitenleiste, Übersichtsseiten und Menü.
- Der Leistenzustand liegt in einem kleinen Runen-Store `lib/shell/leiste.svelte.ts` mit `localStorage` (try/catch).
- `AppRahmen` steuert das Raster nach dem Modus. Aus `KopfleisteHandy` wird `Kopfleiste` für beide Größen.

**Tech Stack:**

- SvelteKit 2 und Svelte 5 (Runen), TypeScript
- vitest: `*.spec.ts` für Logik, `*.svelte.spec.ts` als Browser-Komponententest mit `vitest-browser-svelte`
- Playwright (`*.e2e.ts`, Hilfen in `lib/e2e-hilfen.ts`)
- Lucide-Icons über `lib/icons.ts`

**Spezifikation:** `docs/superpowers/specs/2026-11-08-rework-p3-shell-pc-design.md`. Sie ist verbindlich, bei Zweifeln gilt sie.

## Global Constraints

- Alle UI-Texte sind auf Deutsch, Begriffe kommen aus `lib/wortschatz.ts`, wo es sie gibt. „wird protokolliert“ steht nirgends.
- Keine Emoji bzw. Unicode-Zeichen als Icons. Nur `Icon`-Namen aus `lib/icons.ts`, neue Icons als Lucide-Pfade dort ergänzen. `lib/icons.spec.ts` muss grün bleiben. Auch « und » werden als Icons umgesetzt (`chevrons-left`/`chevrons-right` bzw. `panel-left`).
- Klickziele mindestens 44 × 44 px, kein `transform` bei `:hover`/`:active` auf Klickzielen.
- Die Navigation wird immer nach `navRolle()` und `kontoSicht()` gebaut, nie nach der wirkenden Rolle (#79). Werkzeuge nur über `navRolle() === 'leitung' && kontoSicht().leitung ? leitungsWerkzeuge(ich()) : []`.
- Kein Kontoname in der Kopfleiste.
- `localStorage`-Zugriffe immer in try/catch, ohne Speicher gelten die Standardwerte.
- Breakpoints: Seitenleiste ab 960 px; Standardmodus ab 1200 px `offen`, darunter `kompakt`.
- Lokal nur die betroffenen Playwright-Dateien laufen lassen (RAM), den vollen Lauf macht CI. Port 4173 evtl. belegt → eigene Config auf 4174 (siehe Memory/P2-Plan).
- Commit je Task, nur explizite Pfade stagen (`git add <datei>`), nie Ordner. Commit-Nachricht endet mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Vor jedem Commit in `apps/web`: `npx prettier --write <geänderte Dateien>`, `npm run check`, `npx vitest --run <betroffene Specs>`.

---

## Dateiübersicht

| Datei                                                                                                                     | Aufgabe                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `src/lib/navigation.ts` (ändern)                                                                                          | `pcKategorien`, `PcBlock`, `blockAktiv`; Wegfall von `seitenNavigation`/`pcNavigation` (Task 3); Menü-`auch` erweitern |
| `src/lib/navigation.spec.ts` (ändern)                                                                                     | Tests auf `pcKategorien` umstellen, Vollständigkeit                                                                    |
| `src/lib/shell/leiste.svelte.ts` (neu)                                                                                    | Zustand Modus + zugeklappte Kategorien, Speichern                                                                      |
| `src/lib/shell/leiste.spec.ts` (neu)                                                                                      | Store-Tests                                                                                                            |
| `src/lib/components/Seitenleiste.svelte` (umbauen)                                                                        | offen/kompakt mit Kategorien                                                                                           |
| `src/lib/components/Kopfleiste.svelte` (neu, aus `KopfleisteHandy.svelte`)                                                | gemeinsame Kopfleiste, Knopf „Navigation“                                                                              |
| `src/lib/components/AppRahmen.svelte` (ändern)                                                                            | Raster nach Modus, Kopfleiste wirklich sticky                                                                          |
| `src/lib/components/UebersichtKarten.svelte` (neu)                                                                        | Kartenliste für Kategorieübersichten                                                                                   |
| `src/routes/mein-bereich/+page.svelte`, `src/routes/entdecken/+page.svelte`, `src/routes/organisation/+page.svelte` (neu) | Übersichten                                                                                                            |
| `src/routes/mehr/+page.svelte` (ändern)                                                                                   | Kategorietitel als Links                                                                                               |
| `src/routes/shell.e2e.ts` (neu)                                                                                           | E2E für drei Zustände, Klappen, Übersichten, Kopfleiste                                                                |
| bestehende `doppelrolle.e2e.ts`, `routes/leitung/doppelrolle.svelte.spec.ts`, ggf. `rahmen.e2e.ts`, `anmeldung.e2e.ts`    | Erwartungen „Familie“ → „Mein Bereich“, Selektoren anpassen                                                            |

---

### Task 1: Navigationsdaten `pcKategorien`

**Files:**

- Modify: `apps/web/src/lib/navigation.ts`
- Test: `apps/web/src/lib/navigation.spec.ts`

**Interfaces:**

- Produces:

  ```ts
  export type PcKategorie = {
    art: "kategorie";
    id: "aktivitaeten" | "bereich" | "entdecken" | "organisation";
    titel: string;
    /** Übersicht; bei genau einem Eintrag dessen Pfad. */
    pfad: string;
    icon: IconName;
    eintraege: MenueEintrag[]; // mit hinweis (für Übersichtskarten)
  };
  export type PcBlock = { art: "punkt"; eintrag: NavEintrag } | PcKategorie;
  export function pcKategorien(
    rolle: Rolle,
    mitFamilie: boolean,
    werkzeuge: readonly LeitungsWerkzeug[],
  ): PcBlock[];
  export function kategorieAktiv(k: PcKategorie, pfad: string): boolean;
  export const uebersichtPfade: {
    bereich: "/mein-bereich";
    entdecken: "/entdecken";
    organisation: "/organisation";
    aktivitaeten: "/aktivitaeten";
  };
  ```

  `MenueEintrag` wird exportiert (`export type MenueEintrag`).

- [ ] **Step 1: Failing tests schreiben** (in `navigation.spec.ts`, neuer `describe`)

```ts
import {
  pcKategorien,
  kategorieAktiv,
  type PcBlock,
  type PcKategorie,
} from "./navigation";

const alleW = ["gruppe", "planen", "minis", "aktionen", "verwaltung"] as const;
const kats = (b: PcBlock[]) =>
  b.filter((x): x is PcKategorie => x.art === "kategorie");
const struktur = (b: PcBlock[]) =>
  b.map((x) =>
    x.art === "punkt"
      ? x.eintrag.label
      : `${x.titel}:${x.eintraege.map((e) => e.label).join(",")}`,
  );

describe("pcKategorien (Rework P3)", () => {
  it("Eltern: Start, Kalender, Aktivitäten, Mein Bereich, Entdecken", () => {
    expect(struktur(pcKategorien("eltern", false, []))).toEqual([
      wortschatz.start.name,
      "Kalender",
      `Aktivitäten:${wortschatz.aktionen.name},Minis`,
      `Mein Bereich:${familie.join(",")}`,
      "Entdecken:Galerie,Spielesammlung,Fundbüro",
    ]);
  });

  it("Jugend: Mein Bereich mit nur „Meine Daten“ führt direkt dorthin", () => {
    const bereich = kats(pcKategorien("jugend", false, [])).find(
      (k) => k.id === "bereich",
    )!;
    expect(bereich.eintraege.map((e) => e.label)).toEqual(["Meine Daten"]);
    expect(bereich.pfad).toBe("/mehr/kinder");
  });

  it("Leitung: Leitungsraum statt Start, Organisation nach Werkzeugen", () => {
    const b = pcKategorien("leitung", false, alleW);
    expect(b[0]).toMatchObject({
      art: "punkt",
      eintrag: { label: "Leitungsraum", exakt: true },
    });
    const org = kats(b).find((k) => k.id === "organisation")!;
    expect(org.pfad).toBe("/organisation");
    expect(org.eintraege.map((e) => e.id)).toEqual([
      "gruppe",
      "planen",
      "minisplan",
      "leitung-aktionen",
      "verwaltung",
    ]);
    expect(kats(b).some((k) => k.id === "bereich")).toBe(false);
  });

  it("Minis-Verantwortlicher (Markus): Organisation nur mit Dienstplan, aber als Übersicht", () => {
    const w = leitungsWerkzeuge(person("p-markus"));
    const org = kats(pcKategorien("leitung", false, w)).find(
      (k) => k.id === "organisation",
    )!;
    expect(org.eintraege.map((e) => e.id)).toEqual(["minisplan"]);
    expect(org.pfad).toBe("/leitung/minis");
  });

  it("GL zugleich Elternteil: Mein Bereich mit Familienpunkten", () => {
    const bereich = kats(pcKategorien("leitung", true, alleW)).find(
      (k) => k.id === "bereich",
    )!;
    expect(bereich.eintraege.map((e) => e.label)).toEqual(familie);
  });

  it("Leitung ohne Werkzeug: keine Organisation", () => {
    expect(
      kats(pcKategorien("leitung", false, [])).some(
        (k) => k.id === "organisation",
      ),
    ).toBe(false);
  });

  it("geht keinen Zugang verloren: alle Ziele der alten PC-Seitenleiste kommen vor", () => {
    // Feste Liste aus der alten `seitenNavigation` (vor P3), nicht daraus abgeleitet,
    // weil `pcKategorien` selbst auf `menueNavigation` aufbaut.
    const alt: Record<string, string[]> = {
      eltern: [
        "/",
        "/kalender",
        "/aktionen",
        "/minis",
        "/mehr/kinder",
        "/mehr/infos",
        "/mehr/pass",
        "/spiele",
        "/fundbuero",
        "/galerie",
      ],
      jugend: [
        "/",
        "/kalender",
        "/aktionen",
        "/minis",
        "/mehr/kinder",
        "/spiele",
        "/fundbuero",
        "/galerie",
      ],
      leitung: [
        "/leitung",
        "/kalender",
        "/aktionen",
        "/minis",
        "/spiele",
        "/fundbuero",
        "/galerie",
      ],
      "leitung+familie": [
        "/leitung",
        "/kalender",
        "/aktionen",
        "/minis",
        "/mehr/kinder",
        "/mehr/infos",
        "/mehr/pass",
        "/spiele",
        "/fundbuero",
        "/galerie",
      ],
    };
    const ziele = (b: PcBlock[]) =>
      b.flatMap((x) =>
        x.art === "punkt"
          ? [x.eintrag.pfad]
          : [x.pfad, ...x.eintraege.map((e) => e.pfad)],
      );
    for (const rolle of rollen)
      for (const p of alt[rolle])
        expect(
          ziele(pcKategorien(rolle, false, [])),
          `${rolle}: ${p}`,
        ).toContain(p);
    for (const p of alt["leitung+familie"])
      expect(
        ziele(pcKategorien("leitung", true, [])),
        `leitung+familie: ${p}`,
      ).toContain(p);
    // Zusätzlich die Leitungswerkzeuge (früher nur über Leitungsraum/Menü erreichbar):
    for (const p of [
      "/leitung/gruppe",
      "/leitung/planen",
      "/leitung/minis",
      "/leitung/aktionen",
      "/leitung/verwaltung",
    ])
      expect(ziele(pcKategorien("leitung", false, alleW))).toContain(p);
  });

  it("enthält alle Ziele aus Menü und Handy-Leiste", () => {
    for (const rolle of rollen)
      for (const mitFamilie of [false, true]) {
        const pc = pcKategorien(rolle, mitFamilie, alleW).flatMap((b) =>
          b.art === "punkt"
            ? [b.eintrag.pfad]
            : [b.pfad, ...b.eintraege.map((e) => e.pfad)],
        );
        const ziele = [
          ...hauptNavigation(rolle)
            .map((e) => e.pfad)
            .filter((p) => p !== "/mehr"),
          ...menueNavigation(rolle, mitFamilie, alleW)
            .filter((k) => k.id !== "konto")
            .flatMap((k) => k.eintraege.map((e) => e.pfad)),
        ];
        for (const z of ziele)
          expect(pc, `${rolle}/${mitFamilie}: ${z}`).toContain(z);
      }
  });

  it("Kategorie ist aktiv auf Übersicht und Einträgen, Leitungsraum nur exakt", () => {
    const b = pcKategorien("leitung", false, alleW);
    const org = kats(b).find((k) => k.id === "organisation")!;
    expect(kategorieAktiv(org, "/organisation")).toBe(true);
    expect(kategorieAktiv(org, "/leitung/gruppe/k-lena")).toBe(true);
    expect(kategorieAktiv(org, "/kalender")).toBe(false);
    const raum = (b[0] as { eintrag: NavEintrag }).eintrag;
    expect(eintragAktiv(raum, "/leitung")).toBe(true);
    expect(eintragAktiv(raum, "/leitung/gruppe")).toBe(false);
    const akt = kats(b).find((k) => k.id === "aktivitaeten")!;
    expect(kategorieAktiv(akt, "/aktionen/lager-2027")).toBe(true);
  });

  it("Menü am Handy bleibt auf den neuen Übersichten aktiv", () => {
    const menue = hauptNavigation("eltern")[3];
    for (const p of ["/mein-bereich", "/entdecken", "/organisation"])
      expect(eintragAktiv(menue, p)).toBe(true);
  });
});
```

(Personen-IDs: `p-markus` (nur Minis), `p-katrin` (GL + Mutter), `p-theresa` (Verantwortliche), `p-sarah` (GL + Minis). Den Import `NavEintrag` als Typ ergänzen.)

- [ ] **Step 2: Tests laufen lassen, sie schlagen fehl**

Run: `cd apps/web && npx vitest --run src/lib/navigation.spec.ts`
Expected: FAIL, `pcKategorien is not a function` bzw. Exportfehler.

- [ ] **Step 3: Umsetzen** (in `navigation.ts`)

```ts
export type MenueEintrag = NavEintrag & { hinweis: string }; // bisher nicht exportiert

export const uebersichtPfade = {
  aktivitaeten: "/aktivitaeten",
  bereich: "/mein-bereich",
  entdecken: "/entdecken",
  organisation: "/organisation",
} as const;

export type PcKategorie = {
  art: "kategorie";
  id: keyof typeof uebersichtPfade;
  titel: string;
  pfad: string;
  icon: IconName;
  eintraege: MenueEintrag[];
};
export type PcBlock = { art: "punkt"; eintrag: NavEintrag } | PcKategorie;

const aktivitaetenEintraege: NavEintrag[] = [
  {
    id: "aktionen",
    label: wortschatz.aktionen.name,
    pfad: "/aktionen",
    icon: "aktionen",
  },
  { id: "minis", label: "Minis", pfad: "/minis", icon: "minis" },
];

export function pcKategorien(
  rolle: Rolle,
  mitFamilie: boolean,
  werkzeuge: readonly LeitungsWerkzeug[],
): PcBlock[] {
  const start: NavEintrag =
    rolle === "leitung" ? { ...leitungsraum, exakt: true } : handyNavigation[0];
  const menue = menueNavigation(rolle, mitFamilie, werkzeuge);
  const aus = (id: MenueKategorie["id"]) =>
    menue.find((k) => k.id === id)?.eintraege ?? [];
  const kategorie = (
    id: PcKategorie["id"],
    titel: string,
    icon: IconName,
    eintraege: MenueEintrag[],
  ): PcKategorie[] =>
    eintraege.length === 0
      ? []
      : [
          {
            art: "kategorie",
            id,
            titel,
            icon,
            eintraege,
            pfad:
              eintraege.length === 1 ? eintraege[0].pfad : uebersichtPfade[id],
          },
        ];
  return [
    { art: "punkt", eintrag: start },
    { art: "punkt", eintrag: handyNavigation[1] },
    ...kategorie(
      "aktivitaeten",
      "Aktivitäten",
      "aktivitaeten",
      aktivitaetenEintraege.map(mitHinweis),
    ),
    ...kategorie("bereich", "Mein Bereich", "person", aus("bereich")),
    ...kategorie("entdecken", "Entdecken", "galerie", aus("entdecken")),
    ...kategorie(
      "organisation",
      "Organisation",
      "leitung",
      aus("organisation"),
    ),
  ];
}

export function kategorieAktiv(k: PcKategorie, pfad: string): boolean {
  return (
    istAktiv(k.pfad, pfad) ||
    istAktiv(uebersichtPfade[k.id], pfad) ||
    k.eintraege.some((e) => eintragAktiv(e, pfad))
  );
}
```

- `hinweise` um `aktionen: 'Ausflüge, Lager, Feste'` und `minis: 'Dienstplan und Tausch'` ergänzen (gleiche Texte wie `/aktivitaeten`, dort prüfen).
- Icons für die Kategorie-Köpfe aus dem vorhandenen Satz wählen. Wenn es ein passenderes Lucide-Icon gibt (z. B. `compass` für Entdecken, `briefcase` für Organisation), in `lib/icons.ts` ergänzen.
- `entdecken` im Modul so umbauen, dass es nicht mehr aus `pcNavigation` liest: eine eigene Konstante `entdeckenEintraege: NavEintrag[]` in der Reihenfolge Galerie, Spielesammlung, Fundbüro.
- Beim Menü-Punkt in `handyNavigation` `auch` um `'/mein-bereich', '/entdecken', '/organisation'` ergänzen.
- `seitenNavigation` und `pcNavigation` bleiben in diesem Task noch bestehen (die Seitenleiste nutzt sie bis Task 3).

- [ ] **Step 4: Tests laufen lassen, alle grün**

Run: `npx vitest --run src/lib/navigation.spec.ts src/lib/icons.spec.ts` · Expected: PASS
Dazu `npm run check`, ohne Fehler.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/lib/navigation.ts apps/web/src/lib/navigation.spec.ts [apps/web/src/lib/icons.ts]
git commit -m "feat(nav): PC-Kategorien als Daten (Rework P3)"
```

---

### Task 2: Leistenzustand `lib/shell/leiste.svelte.ts`

**Files:**

- Create: `apps/web/src/lib/shell/leiste.svelte.ts`
- Test: `apps/web/src/lib/shell/leiste.spec.ts`

**Interfaces:**

- Produces:

  ```ts
  export type LeistenModus = "offen" | "kompakt" | "aus";
  export const leiste: {
    readonly modus: LeistenModus;
    readonly zu: ReadonlySet<string>;
  };
  export function leisteLaden(breitPc: boolean): void; // einmal im Browser (AppRahmen onMount)
  export function modusSetzen(m: "offen" | "kompakt"): void;
  export function leisteUmschalten(): void; // aus ↔ letzter sichtbarer Modus
  export function kategorieUmschalten(id: string): void; // zu ↔ offen, gemerkt
  export function kategorieOffen(id: string): boolean;
  export function kategorieBetreten(id: string): void; // beim Routenwechsel in eine Kategorie: aus `zu` entfernen (gemerkt)
  export const SPEICHER_SCHLUESSEL = "jh.leiste";
  /** nur für Tests */ export function leisteZuruecksetzen(): void;
  ```

  Gespeichertes Format: `{"modus":"offen"|"kompakt"|"aus","zuletzt":"offen"|"kompakt","zu":["entdecken"]}`. Ohne gespeicherten `modus` gilt `breitPc ? 'offen' : 'kompakt'`. `zu` wird auch ohne gespeicherten Modus gemerkt: Das Speichern eines Klapp-Zustands schreibt `modus` nur, wenn er vorher gesetzt war, damit der Standard weiter der Breite folgt.

- [ ] **Step 1: Failing tests**

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  kategorieBetreten,
  kategorieOffen,
  kategorieUmschalten,
  leiste,
  leisteLaden,
  leisteUmschalten,
  leisteZuruecksetzen,
  modusSetzen,
  SPEICHER_SCHLUESSEL,
} from "./leiste.svelte";

const speicher = new Map<string, string>();
beforeEach(() => {
  speicher.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => speicher.get(k) ?? null,
    setItem: (k: string, v: string) => void speicher.set(k, v),
    removeItem: (k: string) => void speicher.delete(k),
  });
  leisteZuruecksetzen();
});

describe("Leistenzustand (Rework P3)", () => {
  it("folgt ohne eigene Wahl der Breite", () => {
    leisteLaden(true);
    expect(leiste.modus).toBe("offen");
    leisteLaden(false);
    expect(leiste.modus).toBe("kompakt");
  });

  it("merkt die eigene Wahl und lädt sie wieder", () => {
    leisteLaden(true);
    modusSetzen("kompakt");
    leisteZuruecksetzen();
    leisteLaden(true);
    expect(leiste.modus).toBe("kompakt");
  });

  it("blendet aus und kommt im letzten Modus zurück", () => {
    leisteLaden(true);
    modusSetzen("kompakt");
    leisteUmschalten();
    expect(leiste.modus).toBe("aus");
    leisteUmschalten();
    expect(leiste.modus).toBe("kompakt");
    expect(JSON.parse(speicher.get(SPEICHER_SCHLUESSEL)!).modus).toBe(
      "kompakt",
    );
  });

  it("merkt zugeklappte Kategorien, beim Betreten öffnet sich die Kategorie", () => {
    leisteLaden(true);
    kategorieUmschalten("entdecken");
    expect(kategorieOffen("entdecken")).toBe(false);
    leisteZuruecksetzen();
    leisteLaden(true);
    expect(kategorieOffen("entdecken")).toBe(false);
    kategorieBetreten("entdecken");
    expect(kategorieOffen("entdecken")).toBe(true);
    kategorieUmschalten("entdecken"); // danach normal wieder zuklappbar
    expect(kategorieOffen("entdecken")).toBe(false);
    expect(leiste.modus).toBe("offen"); // Klappen setzt keinen Modus fest
    leisteLaden(false);
    expect(leiste.modus).toBe("kompakt");
  });

  it("bricht ohne Speicher oder mit kaputtem Inhalt nicht", () => {
    speicher.set(SPEICHER_SCHLUESSEL, "{kaputt");
    leisteLaden(true);
    expect(leiste.modus).toBe("offen");
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("gesperrt");
      },
      setItem: () => {
        throw new Error("gesperrt");
      },
    });
    leisteZuruecksetzen();
    expect(() => leisteLaden(false)).not.toThrow();
    expect(() => modusSetzen("offen")).not.toThrow();
    expect(leiste.modus).toBe("offen");
  });
});
```

- [ ] **Step 2: Laufen lassen, schlägt fehl** (`npx vitest --run src/lib/shell/leiste.spec.ts`, Modul fehlt). Hinweis: Wenn die vitest-Projekte `*.svelte.ts` nur im Browser-Projekt kompilieren, an `zustand.spec.ts` ansehen, wie andere Runen-Module (`zustand.svelte.ts`) im Node-Projekt getestet werden, und dem folgen.

- [ ] **Step 3: Umsetzen**

```ts
/**
 * Zustand der PC-Seitenleiste (Rework P3, Spez. §3.1): drei Modi und zugeklappte
 * Kategorien, am Gerät gemerkt. Ohne eigene Wahl folgt der Modus der Breite.
 */
export type LeistenModus = "offen" | "kompakt" | "aus";
type Sichtbar = Exclude<LeistenModus, "aus">;
export const SPEICHER_SCHLUESSEL = "jh.leiste";

const zustand = $state<{
  modus: LeistenModus;
  zuletzt: Sichtbar;
  zu: Set<string>;
  gewaehlt: boolean;
}>({
  modus: "offen",
  zuletzt: "offen",
  zu: new Set(),
  gewaehlt: false,
});
export const leiste = {
  get modus() {
    return zustand.modus;
  },
  get zu(): ReadonlySet<string> {
    return zustand.zu;
  },
};

function lesen(): Partial<{
  modus: LeistenModus;
  zuletzt: Sichtbar;
  zu: string[];
}> {
  try {
    return JSON.parse(localStorage.getItem(SPEICHER_SCHLUESSEL) ?? "{}") ?? {};
  } catch {
    return {};
  }
}
function schreiben(): void {
  try {
    localStorage.setItem(
      SPEICHER_SCHLUESSEL,
      JSON.stringify({
        ...(zustand.gewaehlt
          ? { modus: zustand.modus, zuletzt: zustand.zuletzt }
          : {}),
        zu: [...zustand.zu],
      }),
    );
  } catch {
    /* ohne Speicher gilt nur der Moment */
  }
}
const modi: LeistenModus[] = ["offen", "kompakt", "aus"];

export function leisteLaden(breitPc: boolean): void {
  const s = lesen();
  const standard: Sichtbar = breitPc ? "offen" : "kompakt";
  zustand.gewaehlt = modi.includes(s.modus as LeistenModus);
  zustand.modus = zustand.gewaehlt ? (s.modus as LeistenModus) : standard;
  zustand.zuletzt =
    s.zuletzt === "offen" || s.zuletzt === "kompakt" ? s.zuletzt : standard;
  zustand.zu = new Set(
    Array.isArray(s.zu) ? s.zu.filter((x) => typeof x === "string") : [],
  );
}
export function modusSetzen(m: Sichtbar): void {
  zustand.modus = m;
  zustand.zuletzt = m;
  zustand.gewaehlt = true;
  schreiben();
}
export function leisteUmschalten(): void {
  if (zustand.modus === "aus") zustand.modus = zustand.zuletzt;
  else {
    zustand.zuletzt = zustand.modus;
    zustand.modus = "aus";
  }
  zustand.gewaehlt = true;
  schreiben();
}
export function kategorieUmschalten(id: string): void {
  const zu = new Set(zustand.zu);
  if (zu.has(id)) zu.delete(id);
  else zu.add(id);
  zustand.zu = zu;
  schreiben();
}
export function kategorieOffen(id: string): boolean {
  return !zustand.zu.has(id);
}
/** Brief §5.2: Die aktive Kategorie öffnet sich automatisch, bleibt danach aber zuklappbar. */
export function kategorieBetreten(id: string): void {
  if (!zustand.zu.has(id)) return;
  const zu = new Set(zustand.zu);
  zu.delete(id);
  zustand.zu = zu;
  schreiben();
}
export function leisteZuruecksetzen(): void {
  zustand.modus = "offen";
  zustand.zuletzt = "offen";
  zustand.zu = new Set();
  zustand.gewaehlt = false;
}
```

Die aktive Kategorie öffnet sich beim Betreten (Routenwechsel) automatisch über `kategorieBetreten`. Danach lässt sie sich normal zuklappen, es gibt keinen toten Knopf.

- [ ] **Step 4: Tests grün** (`npx vitest --run src/lib/shell/leiste.spec.ts`), `npm run check`.

- [ ] **Step 5: Commit** `feat(shell): Leistenzustand mit Speicher (Rework P3)`, nur die zwei Dateien.

---

### Task 3: Seitenleiste, Kopfleiste und Rahmen

**Files:**

- Modify: `apps/web/src/lib/components/Seitenleiste.svelte` (umbauen)
- Create: `apps/web/src/lib/components/Kopfleiste.svelte` (aus `KopfleisteHandy.svelte` per `git mv`, dann erweitern)
- Modify: `apps/web/src/lib/components/AppRahmen.svelte`
- Modify: `apps/web/src/lib/navigation.ts`, `navigation.spec.ts` (Wegfall von `seitenNavigation`/`pcNavigation`, betroffene alte Tests auf `pcKategorien` umschreiben oder löschen, wenn sie durch Task 1 abgedeckt sind)
- Modify: `apps/web/src/routes/leitung/doppelrolle.svelte.spec.ts`, `apps/web/src/routes/doppelrolle.e2e.ts` („Familie“ → „Mein Bereich“), ggf. `rahmen.e2e.ts`/`anmeldung.e2e.ts` (`.seitenleiste .angemeldet` bleibt im offenen Modus gültig, prüfen)
- Test: `apps/web/src/lib/components/seitenleiste.svelte.spec.ts` (neu, Browser-Komponententest)

**Interfaces:**

- Consumes: `pcKategorien`, `kategorieAktiv`, `eintragAktiv`, `fussNavigation` (Task 1); `leiste`, `modusSetzen`, `leisteUmschalten`, `kategorieUmschalten`, `kategorieOffen`, `leisteLaden` (Task 2).
- Produces:
  - Die Seitenleiste hat `id="hauptnavigation"`, das `nav` hat `aria-label="Hauptnavigation"`.
  - Kategorie-Pfeil-Knöpfe: `aria-label="{titel} zuklappen"` bzw. `"{titel} aufklappen"`.
  - Modusknopf unten: `aria-label="Als Icon-Leiste zeigen"` bzw. `"Leiste mit Namen zeigen"`.
  - Knopf in der Kopfleiste: `aria-label="Navigation ausblenden"` bzw. `"Navigation einblenden"`, `aria-controls="hauptnavigation"`.
  - Diese Texte nutzt Task 5 in den E2E-Tests.

**Umsetzung:**

- [ ] **Step 1: Failing Komponententest** `seitenleiste.svelte.spec.ts`. Muster wie in `routes/leitung/doppelrolle.svelte.spec.ts` (render, `page.getByRole`). Fälle:
  1. Offen als Eltern: Links „Aktivitäten“, „Mein Bereich“, „Entdecken“ vorhanden, kein „Organisation“, Knopf „Entdecken zuklappen“ mit `aria-expanded="true"`.
  2. Klick auf „Entdecken zuklappen“ → Link „Galerie“ ist nicht mehr sichtbar, Knopf heißt „Entdecken aufklappen“. Auch die aktive Kategorie lässt sich zuklappen, kein Knopf ist ohne Wirkung.
  3. `modusSetzen('kompakt')` → keine Kategorietitel, Link mit `aria-label` „Galerie“ ist vorhanden, Trennlinien `role="separator"` ≥ 3.
  4. Als Leitung (wie `doppelrolle.svelte.spec.ts` einrichten): „Organisation“ mit „Verwaltung“, kein „Mein Bereich“ für Theresa; für Katrin „Mein Bereich“ mit „Meine Kinder“.

  Run: `npx vitest --run src/lib/components/seitenleiste.svelte.spec.ts`, schlägt fehl.

- [ ] **Step 2: Seitenleiste umbauen.** Gerüst:

```svelte
<script lang="ts">
	// … bestehende Imports, dazu:
	import { kategorieAktiv, pcKategorien, eintragAktiv, fussNavigation, ohneBasis } from '#lib/navigation.ts';
	import { kategorieOffen, kategorieUmschalten, leiste, modusSetzen } from '#lib/shell/leiste.svelte.ts';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { leitungsWerkzeuge } from '#lib/verwaltung/rechte.ts';

	const rolle = $derived(navRolle());
	const sicht = $derived(kontoSicht());
	const bloecke = $derived(pcKategorien(rolle, rolle === 'leitung' && !!sicht.elternKonto,
		rolle === 'leitung' && sicht.leitung ? leitungsWerkzeuge(ich()) : []));
	const kompakt = $derived(leiste.modus === 'kompakt');
</script>

<nav id="hauptnavigation" class="seitenleiste" class:kompakt aria-label="Hauptnavigation">
	<!-- Marke: kompakt nur Logo (Link mit aria-label „Jungschar-Hub, Startseite“) -->
	<!-- Konto-Kasten nur offen -->
	{#each bloecke as b, i (b.art === 'punkt' ? b.eintrag.id : b.id)}
		{#if b.art === 'punkt'}
			<!-- Link wie heute; kompakt: nur Icon, aria-label + title = Label -->
		{:else}
			{@const aktiv = kategorieAktiv(b, pfadOhneBasis)}
			{@const offen = kategorieOffen(b.id)}
			{#if kompakt}
				<hr role="separator" />  <!-- vor jeder Kategorie -->
				<!-- alle b.eintraege als Icon-Links -->
			{:else}
				<div class="kategorie-kopf">
					<a href={resolve(b.pfad as '/')} class:aktiv={istAktiv(b.pfad, pfadOhneBasis, true)} …>
						<Icon name={b.icon} groesse={20} />{b.titel}</a>
					{#if b.eintraege.length > 1}
						<button type="button" class="pfeil" aria-expanded={offen} aria-controls="kat-{b.id}"
							aria-label="{b.titel} {offen ? 'zuklappen' : 'aufklappen'}"
							onclick={() => kategorieUmschalten(b.id)}>
							<Icon name={offen ? 'chevron-down' : 'chevron-right'} groesse={18} />
						</button>
					{/if}
				</div>
				{#if b.eintraege.length > 1}
					<div id="kat-{b.id}" class="eintraege" hidden={!offen}> <!-- Einträge eingerückt --> </div>
				{/if}
			{/if}
		{/if}
	{/each}
	<div class="fuss">
		<!-- offen: RollenSchalter + fussNavigation wie heute;
		     kompakt: Icon-Links Hilfe (gelb) und Einstellungen + Knopf „Konto“ (Icon person,
		     aria-label „Konto und Kontowechsel“) → modusSetzen('offen') -->
		<button type="button" class="modus" onclick={() => modusSetzen(kompakt ? 'offen' : 'kompakt')}
			aria-label={kompakt ? 'Leiste mit Namen zeigen' : 'Als Icon-Leiste zeigen'}>
			<Icon name={kompakt ? 'chevrons-right' : 'chevrons-left'} groesse={20} />{#if !kompakt}<span>Icon-Leiste</span>{/if}
		</button>
	</div>
</nav>
```

- Ein `$effect` in der Seitenleiste ruft bei jedem Pfadwechsel für die Kategorie, deren `kategorieAktiv` wahr ist, `kategorieBetreten(id)` auf. Er hängt nur vom Pfad ab, nicht von `leiste.zu` (Store-Zugriff in `untrack`). Sonst klappt Zuklappen sofort wieder auf.
- Die Kategorie-Kopfzeile ist nur auf ihrer Übersicht selbst `aria-current="page"`, wenn ihr `pfad` die Übersicht ist. Eine aktive Kategorie bekommt nur eine leise Markierung (z. B. hellere Schrift), keine Vollfläche.
- Bei einem aktiven Eintrag zeigt nur der Eintrag die Vollfläche.
- Fehlende Icons (`chevron-down`, `chevrons-left`, `chevrons-right`, `panel-left`) als Lucide-Pfade in `lib/icons.ts` ergänzen.
- CSS: In der kompakten Leiste sind die Links 44 × 44 px groß und zentriert, `hr` mit `border-color: rgba(255,255,255,0.15)`, der Fuß bleibt unten (`margin-top: auto`). Kein `transform`.

- [ ] **Step 3: Kopfleiste.**
  - `git mv KopfleisteHandy.svelte Kopfleiste.svelte`. Prop `pc: boolean`.
  - Bei `pc` links der Knopf `leisteUmschalten()` mit Icon `panel-left`, `aria-label` je nach `leiste.modus === 'aus'` „Navigation einblenden“ bzw. „Navigation ausblenden“, `aria-expanded={leiste.modus !== 'aus'}` und `aria-controls="hauptnavigation"`.
  - Wortmarke und Testdaten-Hinweis am PC nur bei `modus === 'aus'`, am Handy immer. Rechts Hilfe wie bisher.
  - Den Kommentar oben aktualisieren.

- [ ] **Step 4: AppRahmen.**
  - `onMount(() => leisteLaden(matchMedia('(min-width: 1200px)').matches))`.
  - Raster: Ab 960 px gilt `grid-template-columns: var(--leiste-breite) minmax(0,1fr)`, mit `--leiste-breite` gleich `272px`, `72px` bzw. `0px` per Klasse am `.rahmen` (`class:kompakt`, `class:aus`).
  - Bei `aus` wird `<Seitenleiste />` nicht gerendert (`{#if leiste.modus !== 'aus'}`).
  - Transition `grid-template-columns 160ms`, unter `@media (prefers-reduced-motion: reduce)` keine Transition.
  - Kopfleiste so platzieren, dass sie wirklich klebt:
    - Handy: `<Kopfleiste pc={false} />` direkt im Body-Fluss, nicht in einem Wrapper, der nur so hoch ist wie sie selbst. Das war der Fehler: Sticky wirkt nur innerhalb des Elternelements. Daher die Sichtbarkeit per Klasse auf der Kopfleiste selbst steuern bzw. den Wrapper `display: contents` setzen.
    - PC: `<Kopfleiste pc />` als erstes Kind der Inhaltsspalte (`.spalte` = Kopfleiste + `main`).
    - Die Kopfleiste braucht dafür Hilfsklassen, die die Handy- bzw. PC-Variante je Breakpoint ausblenden.
  - Das Innen-Padding von `.inhalt` am PC anpassen, damit die Kopfleiste nicht doppelt Abstand erzeugt.
- [ ] **Step 5: Alte Daten entfernen.**
  - In `navigation.ts` `seitenNavigation` und `pcNavigation` samt Kommentaren löschen.
  - In `navigation.spec.ts` alle Tests mit `seitenNavigation`/`pcNavigation` löschen bzw. auf `pcKategorien` umstellen, etwa den Test „keine einzelnen Termine“: Labels aus `pcKategorien(rolle, true, alleW)` prüfen.
  - Abschließend `grep -rn "seitenNavigation\|pcNavigation\|KopfleisteHandy" src` muss leer sein.
- [ ] **Step 6: Bestehende Tests anpassen.**
  - `doppelrolle.svelte.spec.ts` und `doppelrolle.e2e.ts`: „Familie“ wird zu „Mein Bereich“, die Kategorie ist der Link `getByRole('link', { name: 'Mein Bereich' })`. Den Kommentar dort anpassen.
  - Prüfen, dass `.seitenleiste .angemeldet` (`rahmen.e2e.ts`, `anmeldung.e2e.ts`, `doppelrolle.e2e.ts`) weiter findet: Das PC-Projekt in `playwright.config.ts` läuft mit 1440 × 900, der Standard ist also `offen`, und die alten Selektoren bleiben gültig.
- [ ] **Step 6b: Mehrdeutige Links und Leitungsraum-Markierung.**
  - Am PC stehen jetzt Leitungswerkzeuge, Familienpunkte und Entdecken-Einträge in der Seitenleiste. Jedes `page.getByRole('link', { name: 'Gruppe' | 'Planen' | 'Verwaltung' | 'Galerie' | 'Fundbüro' | 'Spielesammlung' | 'Meine Kinder' | 'Infos' | … })` ohne Eingrenzung trifft dann zwei Links (Strict-Mode-Verletzung). `{ name: 'Minis' }` ohne `exact` trifft auch „Minis-Dienstplan“.
  - Suchen mit `grep -rn "getByRole('link', { name:" src --include=*.e2e.ts --include=*.svelte.spec.ts | grep -v "getByRole('main')\|hauptnavigation"`. Treffer auf `page.getByRole('main')` eingrenzen. Das ist die Absicht der Tests, sie meinen den Inhalt.
  - „Leitungsraum“ ist am PC jetzt nur auf `/leitung` selbst aktiv.
    - `leitung.e2e.ts` um Zeile 42 erwartet Leitungsraum mit `aria-current` auf der Gruppenseite. Am PC gilt dort stattdessen: „Gruppe“ in der Seitenleiste hat `aria-current`.
    - Am Handy bleibt der Leitungsraum aktiv (P2), dafür per `amHandy(page)` verzweigen.
    - Weitere Stellen mit `grep -n "aria-current" src/routes/*.e2e.ts` prüfen.
  - Lokale Liste für Step 7 zusätzlich: `leitung.e2e.ts`, `verwaltung.e2e.ts`, `uebergabe.e2e.ts`, `protokoll.e2e.ts`, `konten.e2e.ts`, `bereiche.e2e.ts`, `meinkind.e2e.ts`. Wegen des RAMs einzeln nacheinander.
- [ ] **Step 7: Prüfen.**
  - `npx vitest --run src/lib` grün, `npm run check` und `npm run lint` grün.
  - Playwright nur für `doppelrolle.e2e.ts`, `rahmen.e2e.ts`, `startseite.e2e.ts`, `navigation.e2e.ts`, `anmeldung.e2e.ts` lokal.
- [ ] **Step 8: Commit** `feat(shell): PC-Seitenleiste mit drei Zuständen und Kategorien (Rework P3)`, nur die explizit geänderten Dateien.

---

### Task 4: Übersichtsseiten und Menü-Links

**Files:**

- Create: `apps/web/src/lib/components/UebersichtKarten.svelte`
- Create: `apps/web/src/routes/mein-bereich/+page.svelte`, `apps/web/src/routes/entdecken/+page.svelte`, `apps/web/src/routes/organisation/+page.svelte`
- Modify: `apps/web/src/routes/mehr/+page.svelte`
- Modify: `apps/web/src/lib/verwaltung/doppelrolle.ts`, `apps/web/src/lib/verwaltung/doppelrolle.spec.ts`
- Test: `apps/web/src/routes/uebersichten.svelte.spec.ts` (neu)

**Interfaces:**

- Consumes: `pcKategorien`, `uebersichtPfade`, `type MenueEintrag` (Task 1).
- Produces:
  - `UebersichtKarten` mit den Props `{ eintraege: MenueEintrag[]; vorschau?: Record<string, string> }` (Schlüssel = `eintrag.id`).
  - Jede Karte ist ein Link mit Icon-Feld, `<strong>`-Name, Hinweis und optionaler Vorschauzeile, Chevron rechts.
  - Optik wie `routes/aktivitaeten/+page.svelte` (`.karte .haupt`). Die CSS-Regeln dafür ziehen wir in die Komponente um, ohne `/aktivitaeten` umzubauen.

- [ ] **Step 1: Failing Komponententest** `uebersichten.svelte.spec.ts` (Muster `routes/aktivitaeten/aktivitaeten.svelte.spec.ts`):
  1. `/entdecken` als Eltern: h1 „Entdecken“, Links „Galerie“, „Spielesammlung“, „Fundbüro“ in dieser Reihenfolge, jede Karte mit Vorschauzeile (Text mit Zahl `/\d/`).
  2. `/mein-bereich` als Eltern: Karten „Meine Kinder“ (Vorschau enthält die Kinderzahl aus `familie.kinder.length`), „Infos“, „Abenteuer-Pass“.
  3. `/organisation` als Eltern: Kein Karten-Link, der Hinweistext „nur für die Leitung“ (genauer Text aus Step 3) ist sichtbar.
  4. `/organisation` als Theresa bzw. Admin: Karten „Gruppe“, „Planen“, „Verwaltung“ …; als Markus nur der Minis-Dienstplan.

- [ ] **Step 2: Laufen lassen, schlägt fehl.**

- [ ] **Step 3: Seiten umsetzen.** Jede Seite holt ihre Kategorie über `pcKategorien(...)` mit derselben Ermittlung von Rolle und Werkzeugen wie `/mehr` und `/aktivitaeten` und sucht die passende `id`.
  - **Vorschauen nur aus vorhandenen Funktionen** (Spez. §5, keine neue Fachlogik). Vorschläge, in der Umsetzung prüfen:
    - `kinder`: `${familie.kinder.length} Kinder` bzw. Einzahl
    - `infos`: Anzahl ungelesener Infos wie in `routes/mehr/infos/+page.svelte` (`infoGelesen`), sonst „Alles gelesen“
    - `pass`: Summe der Abzeichen der Kinder, falls ein Selektor da ist
    - `galerie`: sichtbare Alben aus `lib/demo/galerie.ts` mit der Sichtbarkeitsregel, die `/galerie` nutzt
    - `spiele`: `spiele.length`
    - `fundbuero`: offene `fundstuecke`
    - Organisation: Zahlen, die die Leitungsraum-Karten schon berechnen (`wartendeTausche`, `offeneAnmeldungen`, `offeneLoeschanfragen` usw.)
  - Gibt es für einen Punkt keine fertige Funktion, entfällt die Vorschau.
  - Einzahl und Mehrzahl immer richtig („1 Kind“, „2 Kinder“).
  - **Leer-Zustände** mit `Leer`:
    - `/organisation` ohne Werkzeug: „Diese Übersicht ist für die Leitung.“ mit Link zur Startseite des Kontos
    - `/mein-bereich` ohne Bereich: „Hier gibt es für dein Konto nichts.“
    - Jugend auf `/mein-bereich`: eine Karte „Meine Daten“
  - `<svelte:head><title>{Titel} · Jungschar-Hub</title></svelte:head>`, `SeitenKopf titel=…`.
  - Die Navigation markiert die Kategorie über `kategorieAktiv` (Task 1), dafür ist hier nichts nötig.

- [ ] **Step 3b: Bereich der neuen Routen (#79).**
  - `bereichVon` in `lib/verwaltung/doppelrolle.ts` ordnet Routen über die Liste `FAMILIE` zu. Dort `/mein-bereich` aufnehmen, damit Katrin hier als Mutter wirkt und „Meine Kinder“ ihre Kinder zählt.
  - `/entdecken` und `/organisation` bleiben `gemeinsam`. Organisation prüft über `navRolle()`/`kontoSicht()`.
  - Tests:
    - `doppelrolle.spec.ts`: `bereichVon('/mein-bereich') === 'familie'`.
    - `uebersichten.svelte.spec.ts`: Als Katrin zeigt `/mein-bereich` bei „Meine Kinder“ die Zahl, die `familie.kinder` für sie liefert (Ben → „1 Kind“).
- [ ] **Step 4: Menüseite.**
  - In `routes/mehr/+page.svelte` wird das `h2` der Kategorien `bereich` (nur bei > 1 Eintrag), `entdecken` und `organisation` zu `<h2 id=…><a href={resolve(uebersichtPfade[k.id])}>{k.titel} <Icon name="chevron-right" groesse={16} /></a></h2>`, mindestens 44 px hoch.
  - `aria-labelledby` bleibt, damit `getByRole('region', { name: 'Entdecken' })` in `navigation.e2e.ts` weiter passt. Der Linktext ist der Titel.
- [ ] **Step 5: Prüfen** wie in Task 3 Step 7, zusätzlich `navigation.e2e.ts`. Nach `npm run build` prüfen, dass `build/organisation`, `build/mein-bereich` und `build/entdecken` existieren (Root-Layout: `prerender = true`, `ssr = false`). Sonst die Routen in `prerender.entries` aufnehmen. **Commit** `feat: Kategorieübersichten Mein Bereich, Entdecken, Organisation (Rework P3)`.

---

### Task 5: E2E für die Shell

**Files:**

- Create: `apps/web/src/routes/shell.e2e.ts`

**Interfaces:**

- Consumes: `aria-label`s aus Task 3, Seiten aus Task 4, Hilfen `test`, `expect`, `amHandy`, `alsLeitung`, `hauptnavigation` aus `lib/e2e-hilfen.ts`.

- [ ] **Step 1: Tests schreiben.**

```ts
import {
  alsLeitung,
  amHandy,
  expect,
  hauptnavigation,
  test,
} from "../lib/e2e-hilfen";

test.describe("PC-Seitenleiste (Rework P3)", () => {
  test.beforeEach(({ page }) => test.skip(amHandy(page), "nur PC"));

  test("drei Zustände, nach Neuladen gemerkt", async ({ page }) => {
    await page.goto("/");
    const nav = hauptnavigation(page);
    await nav.getByRole("button", { name: "Als Icon-Leiste zeigen" }).click();
    await expect(nav.getByRole("link", { name: "Galerie" })).toBeVisible();
    await expect(nav.getByText("Entdecken", { exact: true })).toHaveCount(0);
    await page.reload();
    await expect(
      hauptnavigation(page).getByRole("button", {
        name: "Leiste mit Namen zeigen",
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Navigation ausblenden" }).click();
    await expect(
      page.getByRole("navigation", { name: "Hauptnavigation" }),
    ).toHaveCount(0);
    await page.reload();
    await page.getByRole("button", { name: "Navigation einblenden" }).click();
    await expect(
      hauptnavigation(page).getByRole("button", {
        name: "Leiste mit Namen zeigen",
      }),
    ).toBeVisible();
  });

  test("Kategorie klappen, beim Betreten öffnet sie sich, Name führt zur Übersicht", async ({
    page,
  }) => {
    await page.goto("/");
    const nav = hauptnavigation(page);
    await nav.getByRole("button", { name: "Entdecken zuklappen" }).click();
    await expect(nav.getByRole("link", { name: "Fundbüro" })).toBeHidden();
    await page.reload();
    await expect(
      hauptnavigation(page).getByRole("link", { name: "Fundbüro" }),
    ).toBeHidden();
    await hauptnavigation(page)
      .getByRole("link", { name: "Entdecken" })
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Entdecken",
    );
    await expect(
      hauptnavigation(page).getByRole("link", { name: "Fundbüro" }),
    ).toBeVisible();
  });

  test("Pfeil per Tastatur", async ({ page }) => {
    await page.goto("/kalender");
    const pfeil = hauptnavigation(page).getByRole("button", {
      name: "Aktivitäten zuklappen",
    });
    await pfeil.focus();
    await page.keyboard.press("Enter");
    await expect(
      hauptnavigation(page).getByRole("button", {
        name: "Aktivitäten aufklappen",
      }),
    ).toBeFocused();
  });

  test("Organisation nur für Leitung", async ({ page }) => {
    await page.goto("/");
    await expect(
      hauptnavigation(page).getByRole("link", { name: "Organisation" }),
    ).toHaveCount(0);
    // Direktaufruf als Eltern: In der App navigieren statt Deep-Link, wenn die Vorschau-Basis
    // das verlangt (siehe Fallen). Sonst page.goto('/organisation').
    await page.goto("/organisation");
    await expect(
      page.getByText("Diese Übersicht ist für die Leitung."),
    ).toBeVisible();
    await alsLeitung(page);
    await hauptnavigation(page)
      .getByRole("link", { name: "Organisation" })
      .click();
    await expect(
      page.getByRole("main").getByRole("link", { name: /^Gruppe/ }),
    ).toBeVisible();
  });
});

test("Handy: Kopfleiste bleibt beim Scrollen sichtbar, Menütitel verlinken Übersichten", async ({
  page,
}) => {
  test.skip(!amHandy(page), "nur Handy");
  await page.goto("/kalender");
  await page.mouse.wheel(0, 2000);
  await expect(page.getByRole("banner")).toBeInViewport();
  await hauptnavigation(page).getByRole("link", { name: "Menü" }).click();
  await page.getByRole("link", { name: "Entdecken" }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Entdecken");
});
```

Anmerkungen:

- Die Fixture meldet bei jedem `goto` als Eltern an. Wenn das `localStorage` der Leiste dabei gelöscht wird, schlägt der Neuladen-Test fehl: dann in `e2e-hilfen.ts` nachsehen und den Schlüssel `jh.leiste` erhalten.
- Die Rolle `banner` setzt `<header>` außerhalb von `main` voraus.
- Wenn `/kalender` am Handy zu kurz zum Scrollen ist, eine längere Seite nehmen, z. B. `/spiele`.
- [ ] **Step 2: Lokal laufen lassen**: `npx playwright test src/routes/shell.e2e.ts` (bei Bedarf eigene Config auf 4174), alle grün. Fehler systematisch beheben, nicht die Erwartung aufweichen, außer der Text weicht bewusst ab.
- [ ] **Step 3: Commit** `test(e2e): Shell PC und Kopfleiste (Rework P3)`.

---

## Nach den Tasks (Controller)

- Review mit Zustandsketten-Tabelle (Modus × Breite × Rolle × Kategorie aktiv/zu), dann eine Fix-Runde an denselben Umsetzer.
- Sichtprüfung in Brave: PC in allen drei Zuständen als Eltern, Leitung (Theresa), Katrin und Markus; Übersichten; 390 px mit Playwright, Screenshots im Session-Scratchpad.
- Doku: `docs/STAND.md` §0 (P3 erledigt, als Nächstes P4) und Memory-Eintrag. PR, CI abwarten, `gh pr merge --squash --delete-branch`.
