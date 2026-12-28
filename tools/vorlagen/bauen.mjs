/*
 * Leere Blätter zum Ausdrucken (A4) für „Oder nimm eine Vorlage“ beim Anhängen
 * (Entscheidung 0029). Aufruf in `apps/web`: node ../../tools/vorlagen/bauen.mjs
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const holen = createRequire(pathToFileURL(`${process.cwd()}/package.json`));
const { chromium } = holen("@playwright/test");
const ziel = "static/vorlagen";

const zeilen = (n, spalten, zelle = () => "") =>
  Array.from(
    { length: n },
    (_, i) =>
      `<tr>${Array.from({ length: spalten }, (_, s) => `<td>${zelle(i, s)}</td>`).join("")}</tr>`,
  ).join("");
const tabelle = (koepfe, breiten, inhalt) =>
  `<table><colgroup>${breiten.map((b) => `<col style="width:${b}%">`).join("")}</colgroup>
	<thead><tr>${koepfe.map((k) => `<th>${k}</th>`).join("")}</tr></thead><tbody>${inhalt}</tbody></table>`;
const feld = (wort) => `<span class="feld"><b>${wort}</b><i></i></span>`;

const BLAETTER = {
  punkteliste: [
    "Punkteliste",
    [feld("Spiel"), feld("Datum")],
    tabelle(
      ["Gruppe", "1", "2", "3", "4", "5", "6", "Summe"],
      [30, 9, 9, 9, 9, 9, 9, 16],
      zeilen(14, 8),
    ),
  ],
  laufzettel: [
    "Laufzettel",
    [feld("Gruppe"), feld("Start")],
    tabelle(
      ["", "Station", "Punkte", "Unterschrift"],
      [8, 46, 16, 30],
      zeilen(12, 4, (i, s) => (s ? "" : i + 1)),
    ),
  ],
  gruppeneinteilung: [
    "Gruppeneinteilung",
    [feld("Anlass"), feld("Datum")],
    `<div class="vier">${[1, 2, 3, 4]
      .map(
        (n) =>
          `<section><h2>Gruppe ${n}</h2>${'<i class="linie"></i>'.repeat(10)}</section>`,
      )
      .join("")}</div>`,
  ],
  materialliste: [
    "Materialliste",
    [feld("Wofür"), feld("Datum")],
    tabelle(
      ["", "Was", "Wie viel", "Wer bringt es"],
      [7, 45, 18, 30],
      zeilen(18, 4, (_, s) => (s ? "" : '<span class="kasten"></span>')),
    ),
  ],
  ablaufplan: [
    "Ablaufplan",
    [feld("Anlass"), feld("Datum")],
    tabelle(
      ["Uhrzeit", "Was", "Wer", "Material"],
      [14, 42, 20, 24],
      zeilen(14, 4),
    ),
  ],
};

const seite = ([
  titel,
  felder,
  inhalt,
]) => `<!doctype html><html lang="de"><meta charset="utf-8">
<title>${titel}</title><style>
@page { size: A4; margin: 16mm 15mm; }
* { box-sizing: border-box; }
body { margin: 0; font: 11pt/1.3 'Segoe UI', Arial, sans-serif; color: #1f2a30; }
header { border-bottom: 1.2mm solid #007883; padding-bottom: 3mm; margin-bottom: 6mm; }
h1 { margin: 0 0 5mm; font-size: 24pt; color: #00565e; }
.felder { display: flex; gap: 8mm; }
.feld { flex: 1; display: flex; align-items: flex-end; gap: 3mm; }
.feld i { flex: 1; border-bottom: .3mm solid #7b8a90; height: 6mm; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th { text-align: left; background: #e2f1f2; color: #00565e; }
th, td { border: .25mm solid #9fb0b5; padding: 0 2.5mm; height: 11.5mm; }
th { height: 9mm; }
.kasten { display: block; width: 5mm; height: 5mm; border: .4mm solid #00565e; border-radius: 1mm; }
.vier { display: grid; grid-template-columns: 1fr 1fr; gap: 7mm; }
.vier section { border: .4mm solid #9fb0b5; border-radius: 3mm; padding: 4mm 5mm 6mm; }
h2 { margin: 0; font-size: 13pt; color: #00565e; }
.linie { display: block; height: 9mm; border-bottom: .25mm solid #9fb0b5; }
</style><header><h1>${titel}</h1><div class="felder">${felder.join("")}</div></header>${inhalt}</html>`;

mkdirSync(ziel, { recursive: true });
const browser = await chromium.launch();
const blatt = await browser.newPage();
for (const [name, teile] of Object.entries(BLAETTER)) {
  await blatt.setContent(seite(teile));
  await blatt.pdf({
    path: `${ziel}/${name}.pdf`,
    preferCSSPageSize: true,
    printBackground: true,
  });
}
await browser.close();
