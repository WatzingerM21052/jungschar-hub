// Einzelne Szenen mit Kindern (Grafik-Runde 24.12.2026): Kirchweg der Minis,
// Weg zur Gruppenstunde, Jungschar-Ausweis (Wald und Kirche).
//
// Aufruf aus dem Repo-Wurzelordner:  node tools/bildwelt/einzelszenen.mjs [Zielordner]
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
import { baum, tanne, verlauf, wolke } from "./zeichenteile.mjs";

const ZIEL =
  process.argv[2] ??
  fileURLToPath(
    new URL("../../apps/web/static/bilder/szenen/", import.meta.url),
  );
const LEUTE = [
  ["#d5483c", 0, "braun", "zopf", "#46618a"],
  ["#3f8dbf", 2, "schwarz", "locken", "#5a4a3a"],
  ["#f2b53c", 1, "rot", "kurz", "#3f5a8a"],
  ["#2f8f86", 0, "dunkel", "dutt", "#6a4a5a"],
  ["#7a5ab0", 1, "braun", "kurz", "#4a5a4a"],
  ["#b84a7a", 3, "dunkel", "lang", "#3a4656"],
];
const wer = (i, mehr) => {
  const [jacke, haut, haar, frisur, hose] = LEUTE[i % LEUTE.length];
  return { jacke, haut: HAUT[haut], haar: HAAR[haar], frisur, hose, ...mehr };
};
const steh = (s, x, y, r, pose, i, dazu, mehr) =>
  fussSchatten(x, y, s, 3) +
  figur(x, y, s, r, POSE[pose], wer(i, mehr), dazu).svg;
const sitz = (s, x, y, r, pose, i, dazu, mehr) =>
  figur(x, y, s, r, POSE[pose], wer(i, mehr), dazu).svg;
/** Mini im Gewand: roter Talar bis zu den Schuhen, weißes Rochett darüber. */
const mini = (s, x, y, r, pose, i, dazu) => {
  const f = figur(
    x,
    y,
    s,
    r,
    POSE[pose],
    wer(i, { jacke: "#f8f4ea", hose: "#b3282d" }),
    dazu,
  );
  const [hx, hy] = f.huefte;
  const rock = `<path d="M${r1(hx - 2.7 * s)} ${r1(hy + 0.9 * s)}h${r1(5.4 * s)}l${r1(0.9 * s)} ${r1(y - hy - 1.9 * s)}q${r1(-3.6 * s)} ${r1(1.1 * s)} ${r1(-7.2 * s)} 0z" fill="#b3282d"/><path d="M${r1(hx - 0.7 * s)} ${r1(hy + 1.4 * s)}l${r1(-0.3 * s)} ${r1(y - hy - 2.6 * s)}M${r1(hx + 1.2 * s)} ${r1(hy + 1.4 * s)}l${r1(0.4 * s)} ${r1(y - hy - 2.6 * s)}" stroke="#7d171c" stroke-width="${r1(0.35 * s)}" opacity=".5"/>`;
  return fussSchatten(x, y, s, 3) + f.svg + rock;
};
const kerze = {
  vorne: (h) =>
    `<path d="M${r1(h[0] - 1)} ${r1(h[1] + 3)}v-14h2.400v14z" fill="#fffaf0"/><path d="M${r1(h[0] + 0.2)} ${r1(h[1] - 11)}q-2.500-3 0-7 2.500 4 0 7z" fill="#ffb53c"/>`,
};
const kreuz = {
  vorne: (h) =>
    `<path d="M${r1(h[0])} ${r1(h[1] + 14)}v-44M${r1(h[0] - 6)} ${r1(h[1] - 22)}h12" stroke="#b8862e" stroke-width="2.6" stroke-linecap="round"/>`,
};
const haus = (x, y, g, dach = "#b8492f") =>
  `<g transform="translate(${x} ${y}) scale(${g})"><path d="M-17 0v-19h34V0z" fill="#f6ead0"/><path d="M7 0v-19h10V0z" fill="#dcc9a0"/><path d="M-21-18L-13-33h26l8 15z" fill="${dach}"/><path d="M-13-33h26l2 3.500h-30z" fill="#fff" opacity=".18"/><path d="M-3 0v-10h6V0z" fill="#7a5636"/><path d="M-12-13h5v6h-5zM9-13h5v6H9z" fill="#8fb9c9" stroke="#fffaf0"/></g>`;
const kirche = (x, y, g) =>
  `<g transform="translate(${x} ${y}) scale(${g})"><path d="M8 0v-34h62V0z" fill="#fbf2de"/><path d="M8-6h62V0H8z" fill="#d9c7a0"/><path d="M4-33l10-20h50l12 20z" fill="#b8492f"/><path d="M8-39h64M11-45h58" stroke="#8a2f1c" stroke-width="1" opacity=".5"/><path d="M-14 0v-62H12V0z" fill="#fffaf0"/><path d="M4 0v-62h8V0z" fill="#e2d3b0"/><path d="M-18-61L-1-100 16-61z" fill="#a33f28"/><path d="M-1-100L16-61H3z" fill="#7f2d1b"/><path d="M-1-100v-14M-6-109H4" stroke="#c99a35" stroke-width="2.4" stroke-linecap="round"/><circle cx="-1" cy="-46" r="6" fill="#fffdf6" stroke="#8a6a3c" stroke-width="1.6"/><path d="M-1-46v-3.600M-1-46l2.600 1.600" stroke="#3a3630" stroke-width="1.1" stroke-linecap="round"/><path d="M-7 0v-15q6-8 12 0V0z" fill="#7a5636"/><path d="M18-10v-12q4.500-6 9 0v12zM34-10v-12q4.500-6 9 0v12zM50-10v-12q4.500-6 9 0v12z" fill="#f2c45c" stroke="#d9c7a0"/><path d="M-5-26v-8q4-5 8 0v8z" fill="#7fa9bb"/></g>`;
const halme = (n, b, y, h, f) =>
  `<path d="${Array.from({ length: n }, (_, i) => `M${r1(((i * 0.6180339) % 1) * b)} ${r1(y + (((i * 7) % 11) / 11) * h)}l${(i % 3) - 1}-5`).join("")}" stroke="${f}" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>`;
const zufall = (i, k) => {
  const w = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return w - Math.floor(w);
};
const blumen = (n, b, y, h) =>
  Array.from(
    { length: n },
    (_, i) =>
      `<circle cx="${r1(zufall(i, 1) * b)}" cy="${r1(y + zufall(i, 2) * h)}" r="1.9" fill="${["#fff", "#f2c14e", "#d5483c", "#b48ad0"][i % 4]}"/>`,
  ).join("");

const BILDER = {
  // Das Band zeigt den unteren Teil, links liegt der Titel darüber.
  kirchweg: [
    1312,
    300,
    () =>
      verlauf("h", "#a6dbee", "#f0f7ec") +
      '<path d="M0 0h1312v300H0z" fill="url(#h)"/><circle cx="700" cy="80" r="30" fill="#fff0b8"/><circle cx="700" cy="80" r="58" fill="#fff0b8" opacity=".35"/>' +
      wolke(470, 70, 1.6) +
      wolke(1010, 52, 1.4) +
      '<path d="M0 190q180-50 380-22t420-14 512 4v142H0z" fill="#b3d2cf"/><path d="M0 216q240-34 480-12t440-14 392 8v102H0z" fill="#a5cd94"/>' +
      [640, 662, 690, 712, 1130, 1152, 1240, 1264, 1290]
        .map((x, i) => tanne(x, 226, 40 + ((i * 7) % 16)))
        .join("") +
      haus(560, 222, 0.95) +
      haus(606, 226, 0.85, "#9a5434") +
      haus(1190, 224, 1, "#c25a38") +
      '<path d="M0 238q300-26 660-12t652-6v80H0z" fill="#86bd63"/>' +
      kirche(930, 236, 0.72) +
      baum(886, 240, 0.85) +
      baum(1012, 240, 0.95) +
      baum(1096, 250, 1.15) +
      '<path d="M560 300q120-34 240-44t128-20l12 0q-20 18-96 30T700 300z" fill="#ecd6a6"/><path d="M640 300q90-26 180-36" stroke="#c9ab72" stroke-width="2" fill="none" opacity=".6"/>' +
      halme(150, 1312, 250, 46, "#5f9a4c") +
      blumen(46, 1312, 256, 40) +
      mini(2.6, 846, 270, 1, "gehen", 4, kreuz) +
      mini(2.6, 806, 276, 1, "gehen2", 0, kerze) +
      mini(2.6, 768, 282, 1, "gehen", 1, kerze) +
      steh(2.6, 1040, 268, -1, "winken", 2) +
      steh(2.6, 1070, 272, -1, "gehen", 5) +
      mini(2.6, 1166, 276, -1, "gehen", 3),
  ],
  "kirchweg-schmal": [
    390,
    96,
    () =>
      verlauf("h", "#a6dbee", "#f0f7ec") +
      '<path d="M0 0h390v96H0z" fill="url(#h)"/><circle cx="196" cy="20" r="9" fill="#fff0b8"/>' +
      wolke(140, 20, 0.5) +
      wolke(338, 16, 0.5) +
      '<path d="M0 54q70-18 150-6t240-6v54H0z" fill="#b3d2cf"/><path d="M0 66q90-12 200-5t190-4v40H0z" fill="#a5cd94"/>' +
      [182, 194, 358, 372].map((x, i) => tanne(x, 72, 20 + i * 2)).join("") +
      '<path d="M0 74q110-9 210-4t180-3v29H0z" fill="#86bd63"/>' +
      kirche(290, 74, 0.48) +
      baum(264, 76, 0.5) +
      baum(344, 78, 0.6) +
      '<path d="M170 96q50-12 92-14t26-8h6q-6 10-40 14t-44 8z" fill="#ecd6a6"/>' +
      halme(40, 390, 80, 14, "#5f9a4c") +
      mini(1.35, 250, 86, 1, "gehen", 4) +
      mini(1.35, 230, 89, 1, "gehen2", 0) +
      steh(1.35, 322, 84, -1, "winken", 2),
  ],
  gruppenstunde: [
    760,
    170,
    () =>
      steh(1.75, 520, 146, 1, "gehen", 0, {}, { rucksack: "#f2b53c" }) +
      steh(1.75, 500, 149, 1, "gehen2", 1) +
      steh(1.75, 594, 139, -1, "winken", 4) +
      steh(1.75, 650, 144, -1, "laufen", 2) +
      steh(1.75, 672, 146, -1, "laufen2", 3) +
      steh(1.75, 452, 147, 1, "winken", 5, {
        vorne: (h, s, r) =>
          `<circle cx="${r1(h[0])}" cy="${r1(h[1] + 4)}" r="9" fill="#ffd98a" opacity=".3"/>${DING.laterne(h, s, r, "#ffd873")}`,
      }) +
      steh(1.75, 720, 148, -1, "gehen", 4, {}, { kappe: "#d5483c" }),
  ],
  "ausweis-wald": [
    240,
    240,
    () =>
      steh(2.1, 66, 186, 1, "gehen", 2, {}, { rucksack: "#c0501a" }) +
      steh(2.1, 86, 189, 1, "winken", 0) +
      sitz(2.1, 152, 186, -1, "schneider", 3, { vorne: DING.buch }) +
      steh(2.1, 178, 188, -1, "tragen", 1, { vorne: DING.holz }),
  ],
  "ausweis-kirche": [
    240,
    240,
    () =>
      mini(2, 128, 186, -1, "gehen", 4, kerze) +
      mini(2, 148, 191, -1, "gehen2", 0, kerze) +
      steh(2, 66, 186, 1, "winken", 2) +
      mini(2, 178, 186, -1, "halten", 5),
  ],
};

mkdirSync(ZIEL, { recursive: true });
for (const [name, [b, h, zeichne]] of Object.entries(BILDER)) {
  const roh = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}" preserveAspectRatio="xMidYMid slice">${zeichne()}</svg>`;
  const { data } = optimize(roh, {
    multipass: true,
    plugins: ["preset-default"],
  });
  writeFileSync(join(ZIEL, `${name}.svg`), `${data}\n`);
  console.log(name, `${r1(gzipSync(data).length / 1000)} KB gepackt`);
}
