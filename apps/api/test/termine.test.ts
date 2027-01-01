import { beforeEach, describe, expect, it } from "vitest";
import { tagVor } from "../src/kindrechte";
import { testWelt, type Person } from "./welt";

/* Kalender für Familien und Gruppenleitungen (Entscheidung 0036): wer sieht welchen Termin. */
const { w, person, kind, satz, ohneLogin } = testWelt("termine", [
  "kind_gruppen",
  "rollen",
]);
const START = `${tagVor(-1)}T16:00`;
const termin = (id: string, gruppe: string, mehr: object = {}) =>
  satz("termine", id, {
    start: START,
    titel: id,
    ort: "Pfarrheim",
    gruppe,
    ...mehr,
  });
const ids = async (p: Person) =>
  (await p.ruf("")).d.termine.map((t: { id: string }) => t.id).sort();

beforeEach(async () => {
  await w.db.prepare("UPDATE gruppen SET minis = (id = 'zwei')").run();
  await termin("stunde-eins", "eins", {
    programm: { art: "gruppenstunde", id: "geheim" },
    fuer: ["fremdes-kind"],
  });
  await termin("stunde-zwei", "zwei");
  await termin("messe", "minis", { gottesdienst: true });
  await termin("probe", "minis", { probe: "probe" });
  await termin("hochzeit", "minis", { extra: true });
  await termin("pfarrfest", "pfarre");
  await termin("lager", "aktion", { aktionId: "a1" });
  await termin("aufgeloest", "gibtsnichtmehr");
  await satz("elternabende", "abend", { gruppen: ["eins"] });
  await termin("abend-eins", "eltern", { elternabendId: "abend" });
  await satz("elternabende", "abend2", { gruppen: "alle" });
  await termin("abend-alle", "eltern", { elternabendId: "abend2" });
});

describe("Kalender", () => {
  it("Familie sieht ihre Gruppe, Pfarre, Aktionen und ihre Elternabende", async () => {
    const mutter = await person("mutter", [["eltern", "eins"]]);
    await kind("lena", "eins", [[mutter]]);
    expect(await ids(mutter)).toEqual([
      "abend-alle",
      "abend-eins",
      "lager",
      "pfarrfest",
      "stunde-eins",
    ]);
    const d = (await mutter.ruf("")).d;
    expect(d.kinder).toEqual([
      { id: "lena", vorname: "lena", gruppen: ["eins"] },
    ]);
    expect(d.gruppen).toEqual([{ id: "eins", name: "eins" }]);
    expect(JSON.stringify(d)).not.toMatch(/fremdes-kind|geheim/);
  });

  it("Mini-Familie sieht Gottesdienste, auch wenn die Gruppe anders heißt", async () => {
    const vater = await person("vater");
    await kind("ben", "zwei", [[vater]]);
    expect(await ids(vater)).toEqual([
      "abend-alle",
      "lager",
      "messe",
      "pfarrfest",
      "stunde-zwei",
    ]);
    expect((await vater.ruf("")).d.kinder[0].gruppen).toEqual([
      "zwei",
      "minis",
    ]);
  });

  it("wer selbst das Mitglied ist, sieht keine Elternabende", async () => {
    const ich = await person("ich", [["jugend", "eins"]]);
    await kind("ich", "eins", [[ich, "selbst"]]);
    expect(await ids(ich)).toEqual(["lager", "pfarrfest", "stunde-eins"]);
  });

  it("sagt, was abgesagt ist, und lässt Gelöschtes und Uraltes weg", async () => {
    const mutter = await person("mutter");
    await kind("lena", "eins", [[mutter]]);
    await satz("abgesagt", "stunde-eins", {});
    await termin("uralt", "eins", { start: `${tagVor(2)}T16:00` });
    await w.db
      .prepare("UPDATE saetze SET geloescht = 1 WHERE id = 'pfarrfest'")
      .run();
    const liste = (await mutter.ruf("")).d.termine as {
      id: string;
      abgesagt?: true;
    }[];
    expect(liste.filter((t) => t.abgesagt).map((t) => t.id)).toEqual([
      "stunde-eins",
    ]);
    expect(liste.map((t) => t.id)).not.toContain("uralt");
    expect(liste.map((t) => t.id)).not.toContain("pfarrfest");
  });

  it("Gruppenleitung sieht alles, aber nur in einer starken Sitzung", async () => {
    const gl = await person("gl", [["gl", "eins"]]);
    const schwach = await person("schwach", [["gl", "eins"]], { stark: false });
    expect(await ids(gl)).toEqual([
      "abend-alle",
      "abend-eins",
      "aufgeloest",
      "lager",
      "messe",
      "pfarrfest",
      "stunde-eins",
      "stunde-zwei",
    ]);
    expect(await ids(schwach)).toEqual(["lager", "pfarrfest"]);
  });

  it("wer noch wartet, gesperrt ist oder in einen anderen Raum gehört, sieht nichts davon", async () => {
    const wartet = await person("wartet");
    const fremd = await person("fremd", [["admin"]], { raum: "testdaten" });
    const ehemals = await person("ehemals", [["eltern", "eins"]]);
    await kind("alt", "eins", [[ehemals]]);
    await w.db.prepare("UPDATE kinder SET status = 'gesperrt'").run();
    expect(await ids(wartet)).toEqual([]);
    expect(await ids(fremd)).toEqual([]);
    expect(await ids(ehemals)).not.toContain("stunde-eins");
    expect((await ehemals.ruf("")).d.kinder).toEqual([]);
    expect(await ohneLogin()).toBe(401);
  });
});
