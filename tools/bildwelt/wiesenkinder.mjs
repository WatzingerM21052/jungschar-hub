// Kinder am Lagerplatz über der Fußzeile (Grafik-Runde 24.12.2026): zwei
// durchsichtige Bilder im Maß der Kulisse (`Wiesenkulisse.svelte`, x 0–1440,
// y 96–272), eines für den Tag und eines für Abend und Nacht am Feuer.
//
// Aufruf aus dem Repo-Wurzelordner:  node tools/bildwelt/wiesenkinder.mjs [Zielordner]
//
// Am Handy sieht man nur x 420–1020, darum steht dort das meiste.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { optimize } from "svgo";
import { r1 } from "./landschaft-kit.mjs";
import {
  DING,
  HAAR,
  HAUT,
  POSE,
  figur,
  fussSchatten,
} from "./landschaft-figuren.mjs";

const ZIEL =
  process.argv[2] ??
  fileURLToPath(
    new URL("../../apps/web/static/bilder/szenen/", import.meta.url),
  );
const S = 2.15;
const LEUTE = [
  ["#d5483c", 0, "braun", "zopf", "#46618a"],
  ["#3f8dbf", 2, "schwarz", "locken", "#5a4a3a"],
  ["#f2b53c", 1, "rot", "kurz", "#3f5a8a"],
  ["#2f8f86", 0, "dunkel", "dutt", "#6a4a5a"],
  ["#7a5ab0", 1, "braun", "kurz", "#4a5a4a"],
  ["#b84a7a", 3, "dunkel", "lang", "#3a4656"],
];
const kleidung = (i, mehr) => {
  const [jacke, haut, haar, frisur, hose] = LEUTE[i % LEUTE.length];
  return { jacke, haut: HAUT[haut], haar: HAAR[haar], frisur, hose, ...mehr };
};
const steh = (x, y, r, pose, i, dazu, mehr) =>
  fussSchatten(x, y, S, 3) +
  figur(x, y, S, r, POSE[pose], kleidung(i, mehr), dazu).svg;
const sitz = (x, y, r, pose, i, dazu, mehr) =>
  figur(x, y, S, r, POSE[pose], kleidung(i, mehr), dazu).svg;
const stamm = (x, y, b) =>
  `<path d="M${x} ${y}h${b}" stroke="#7a5a36" stroke-width="6.500" stroke-linecap="round"/><path d="M${x} ${y - 1.6}h${b}" stroke="#a9834c" stroke-width="1.8" stroke-linecap="round"/><circle cx="${x + b}" cy="${y}" r="2.6" fill="#d9b98a"/>`;

const TAG = () =>
  // Fangen unter den Wimpeln
  steh(468, 254, 1, "fangen", 2) +
  steh(508, 252, 1, "laufen", 0) +
  steh(548, 255, 1, "laufen2", 1) +
  // Kinder mit Karte beim Wegweiser
  steh(
    648,
    253,
    -1,
    "halten",
    3,
    { vorne: DING.karte },
    { rucksack: "#c0501a" },
  ) +
  steh(676, 251, -1, "zeigen", 4, {}, { kappe: "#2f6f9a" }) +
  // Ball neben der Feuerstelle
  steh(894, 253, 1, "zeigen", 5) +
  `<circle cx="918" cy="222" r="5" fill="#d5483c"/><path d="M913 222q5 2.600 10 0" stroke="#fff" stroke-width="1.3" fill="none"/>` +
  steh(944, 253, -1, "armeHoch", 2) +
  // Drachen steigen lassen: Die Schnur führt zum Drachen bei 1002/166
  steh(990, 254, 1, "zeigenHoch", 0, {
    vorne: (h) =>
      `<path d="M${r1(h[0])} ${r1(h[1])}Q1016 196 1002 166" fill="none" stroke="#8a7055" stroke-width="1"/>`,
  }) +
  // Lesen unter dem Baum, Wandern beim kleinen Zelt
  sitz(326, 252, 1, "schneider", 3, { vorne: DING.buch }) +
  steh(140, 252, 1, "winken", 4) +
  steh(196, 254, -1, "gehen", 1, {}, { rucksack: "#d28b2c" }) +
  steh(1080, 250, 1, "gehen", 4, {}, { rucksack: "#2f6f9a" }) +
  steh(1200, 252, 1, "tragen", 3, { vorne: DING.holz }) +
  steh(1316, 252, -1, "winken", 0);

const ABEND = () => {
  const lampe = {
    vorne: (h, s, r) =>
      `<circle cx="${r1(h[0])}" cy="${r1(h[1] + 6)}" r="13" fill="url(#s)"/>${DING.laterne(h, s, r, "#ffd873")}`,
  };
  return (
    `<radialGradient id="s"><stop offset="0" stop-color="#ffd98a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>` +
    stamm(780, 253, 46) +
    stamm(888, 253, 46) +
    sitz(790, 249, 1, "sitzenErzaehlen", 3) +
    sitz(815, 250, 1, "sitzenHalten", 0, {
      vorne: (h) =>
        `<path d="M${r1(h[0])} ${r1(h[1])}L846 240" stroke="#6e4626" stroke-width="1.6" stroke-linecap="round"/><path d="M840 241.500l7-2" stroke="#e0b06a" stroke-width="4" stroke-linecap="round"/>`,
    }) +
    sitz(900, 250, -1, "sitzen", 1) +
    sitz(926, 249, -1, "sitzenHalten", 2, { vorne: DING.tasse }) +
    steh(500, 253, 1, "gehen", 4, lampe) +
    steh(534, 254, 1, "gehen2", 5, {}, { muetze: "#d5483c" }) +
    steh(684, 252, -1, "winken", 2) +
    steh(984, 253, -1, "gehen", 3, lampe) +
    steh(170, 253, 1, "gehen", 1, lampe) +
    sitz(1196, 252, 1, "schneider", 0) +
    steh(1316, 252, -1, "warten", 4, lampe)
  );
};

mkdirSync(ZIEL, { recursive: true });
for (const [name, zeichne] of [
  ["wiese-tag", TAG],
  ["wiese-abend", ABEND],
]) {
  const roh = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 96 1440 176" width="1440" height="176">${zeichne()}</svg>`;
  const { data } = optimize(roh, {
    multipass: true,
    plugins: ["preset-default"],
  });
  writeFileSync(join(ZIEL, `${name}.svg`), `${data}\n`);
  console.log(name, `${r1(gzipSync(data).length / 1000)} KB gepackt`);
}
