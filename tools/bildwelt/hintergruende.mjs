// Orte hinter dem Tisch der Rezept- und Briefbilder (Grafik-Runde 24.12.2026).
// Vorher hatten alle 18 dieselbe Landschaft. Der Tisch und die Gegenstände
// bleiben, nur die Ebenen vor der Tischplatte werden getauscht. Dazu zwei neue
// Gerichte: Palatschinken und Würstel.
//
// Aufruf aus dem Repo-Wurzelordner:
//   node tools/bildwelt/hintergruende.mjs <Quelle mit rezepte/ und briefe/> [Zielordner]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { optimize } from "svgo";
import { lagerfeuer, r1 } from "./landschaft-kit.mjs";
import { HAAR, HAUT, POSE, figur } from "./landschaft-figuren.mjs";

const quelle = process.argv[2];
const ZIEL =
  process.argv[3] ??
  fileURLToPath(new URL("../../apps/web/static/bilder/", import.meta.url));

const kind = (x, y, s, r, pose, jacke, haar, frisur, haut = 0) =>
  figur(x, y, s, r, POSE[pose], {
    jacke,
    haut: HAUT[haut],
    haar: HAAR[haar],
    frisur,
    hose: "#46618a",
  }).svg;
const verlauf = (id, a, b) =>
  `<linearGradient id="${id}" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const tanne = (x, y, h, f = "#3f7a62") =>
  `<path d="M${x} ${y - h}l${r1(h * 0.2)} ${r1(h * 0.4)}h${r1(-h * 0.08)}l${r1(h * 0.16)} ${r1(h * 0.3)}h${r1(-h * 0.08)}l${r1(h * 0.14)} ${r1(h * 0.24)}h${r1(-h * 0.68)}l${r1(h * 0.14)} ${r1(-h * 0.24)}h${r1(-h * 0.08)}l${r1(h * 0.16)} ${r1(-h * 0.3)}h${r1(-h * 0.08)}z" fill="${f}"/><path d="M${x} ${y - h}l${r1(h * 0.2)} ${r1(h * 0.4)}h${r1(-h * 0.08)}l${r1(h * 0.16)} ${r1(h * 0.3)}h${r1(-h * 0.28)}z" fill="#fff" opacity=".12"/><path d="M${x} ${r1(y - h * 0.07)}v${r1(h * 0.09)}" stroke="#6b4c2c" stroke-width="${r1(h * 0.07)}"/>`;
const baum = (x, y, g) =>
  `<g transform="translate(${x} ${y}) scale(${g})"><path d="M-3 0l1-26h4l1 26z" fill="#7a5636"/><path d="M0-58c11-3 19 5 18 12 9 3 9 16 0 18-4 8-13 7-18 3-6 5-15 4-18-3-9-2-9-15 0-18-1-8 8-15 18-12z" fill="#5b9a55"/><path d="M-4-55c-8 1-13 6-12 12-8 3-8 13-1 16 0-9 4-13 9-15 0-6 2-10 4-13z" fill="#8cc06e" opacity=".8"/><path d="M12-48q8 3 7 9M-12-36q3-5 8-5M2-46q5-3 9 0M4-32q5-3 9 0" stroke="#a6d184" stroke-width="1.6" stroke-linecap="round" fill="none"/></g>`;
const wolke = (x, y, g) =>
  `<path transform="translate(${x} ${y}) scale(${g})" d="M-22 6q-7 0-7-6t8-6q2-9 11-9 8 0 10 7 3-3 8-2 7 1 7 8 7 1 6 5 0 3-5 3z" fill="#fff" opacity=".9"/>`;
const himmel = (id, a = "#a9dcee", b = "#eaf6ee") =>
  verlauf(id, a, b) + `<path d="M0 0h320v118H0z" fill="url(#${id})"/>`;
const huegel =
  '<path d="M0 78q50-26 110-12t104-8 106 8v54H0z" fill="#b5d3cb"/><path d="M0 92q70-18 150-7t170-7v42H0z" fill="#a3cc92"/>';
const wiese = (f = "#83b965") =>
  `<path d="M0 102q90-9 170-3t150-4v23H0z" fill="${f}"/><path d="${Array.from({ length: 34 }, (_, i) => `M${r1(4 + i * 9.4)} ${r1(108 + ((i * 7) % 8))}l${(i % 3) - 1}-4`).join("")}" stroke="#5f9a4c" stroke-width="1" stroke-linecap="round" opacity=".7"/>`;
const zelt = (x, y, b, h, f, d) =>
  `<ellipse cx="${x}" cy="${y}" rx="${b * 0.6}" ry="2.6" fill="#2b4a2a" opacity=".2"/><path d="M${x - b / 2} ${y}L${x} ${y - h}l${b * 0.08} ${h}z" fill="${f}"/><path d="M${x} ${y - h}L${x + b / 2} ${y}h${-b * 0.42}z" fill="${d}"/><path d="M${x - b * 0.14} ${y}L${x} ${y - h * 0.62}l${b * 0.13} ${h * 0.62}z" fill="#3f6d68"/><path d="M${x} ${y - h}v-6l7 2.500-7 2.500" stroke="#8a6535" stroke-width="1" fill="#f2c14e"/>`;
const wimpel = (y0, tief) =>
  `<path d="M-4 ${y0}Q160 ${y0 + tief * 2} 324 ${y0}" stroke="#8a6a3c" fill="none"/>` +
  Array.from({ length: 15 }, (_, i) => {
    const t = (i + 0.5) / 15,
      x = -4 + 328 * t,
      y = y0 + 4 * tief * t * (1 - t);
    return `<path d="M${r1(x - 5.5)} ${r1(y)}h11l-5.500 11z" fill="${["#d5483c", "#f2c14e", "#2f8f86", "#fff8ea"][i % 4]}"/>`;
  }).join("");

// Innen: Wand mit Täfelung
const wand = (id, a, b) =>
  verlauf(id, a, b) + `<path d="M0 0h320v118H0z" fill="url(#${id})"/>`;
const fenster = (x, y, b, h, innen) =>
  `<svg x="${x}" y="${y}" width="${b}" height="${h}" viewBox="0 0 ${b} ${h}">${innen}</svg><path d="M${x} ${y}h${b}v${h}h${-b}z" fill="none" stroke="#fffaf0" stroke-width="6"/><path d="M${x + b / 2} ${y}v${h}M${x} ${y + h * 0.42}h${b}" stroke="#fffaf0" stroke-width="3.4"/><path d="M${x - 7} ${y + h + 4}h${b + 14}" stroke="#d8c39a" stroke-width="5" stroke-linecap="round"/><path d="M${x + 8} ${y + 14}l12-11M${x + 9} ${y + 23}l21-20" stroke="#fff" stroke-width="2" opacity=".45"/>`;
const ausblick = (b, h, nacht) =>
  nacht
    ? `<path d="M0 0h${b}v${h}H0z" fill="#24365f"/><path d="M${b * 0.7} 12a8 8 0 1 0 7 12 7 7 0 0 1-7-12z" fill="#f6e7b4"/><path d="M10 12h0M26 24h0M${b * 0.45} 10h0M16 38h0" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path d="M0 ${h - 16}q${b / 3}-14 ${b} 0v18H0z" fill="#1d4340"/>`
    : `<path d="M0 0h${b}v${h}H0z" fill="#b8e2ef"/>${wolke(b * 0.3, 16, 0.42)}<path d="M0 ${h - 24}q${b / 3}-16 ${b}-2v28H0z" fill="#a3cc92"/><path d="M0 ${h - 10}q${b / 2}-8 ${b} 0v12H0z" fill="#78b05c"/>${baum(b * 0.78, h - 5, 0.6)}`;
const vorhang = (x, h, r, f) =>
  `<path d="M${x} 6h${r * 26}q${-r * 3} ${h * 0.5} ${-r * 15} ${h * 0.62}q${-r * 6} ${h * 0.12} ${-r * 4} ${h * 0.34}h${-r * 7}z" fill="${f}"/><path d="M${x + r * 7} 7q${-r * 1} ${h * 0.4} ${-r * 4} ${h * 0.8}M${x + r * 14} 7q${-r * 1} ${h * 0.36} ${-r * 7} ${h * 0.55}M${x + r * 20} 7q${-r * 2} ${h * 0.3} ${-r * 8} ${h * 0.5}" stroke="#3a1c10" stroke-width="1.2" opacity=".18" fill="none"/>`;
const buecher = (x, y, n, saat) => {
  const F = ["#b8453a", "#2f8f86", "#d9a441", "#46618a", "#7a5ab0", "#5f8f4a"];
  let a = "",
    p = x;
  for (let i = 0; i < n; i++) {
    const b = 4 + ((i * 3 + saat) % 4),
      h = 17 + ((i * 5 + saat) % 9);
    a += `<path d="M${p} ${y}v${-h}h${b}v${h}z" fill="${F[(i + saat) % 6]}"/><path d="M${p + 1} ${y - h + 4}h${b - 2}" stroke="#fff4d8" stroke-width="1.2" opacity=".7"/>`;
    p += b + 0.6;
  }
  return a;
};
const brett = (x, y, b) =>
  `<path d="M${x} ${y}h${b}v3.600h${-b}z" fill="#a9824c"/><path d="M${x} ${y + 3.6}h${b}v1.600h${-b}z" fill="#5d4422" opacity=".35"/>`;
const pflanze = (x, y) =>
  `<path d="M${x} ${y - 9}c-3-9-10-11-13-9 1 6 6 10 13 9-2-12-2-18 1-22 5 5 4 13-1 22 3-9 9-12 13-10 0 6-5 11-13 10" fill="#4f9458"/><path d="M${x - 7} ${y - 10}h14l-2 10h-10z" fill="#c1694a"/><path d="M${x - 8} ${y - 11}h16v3h-16z" fill="#d88560"/>`;
const pfannen = (x, y) =>
  `<path d="M${x} ${y}h78" stroke="#6d5330" stroke-width="2.6" stroke-linecap="round"/>` +
  [
    [12, 10, "#46616a"],
    [38, 13, "#c1694a"],
    [65, 9, "#2f6f74"],
  ]
    .map(
      ([dx, r, f]) =>
        `<path d="M${x + dx} ${y}v${26 - r}" stroke="${f}" stroke-width="3" stroke-linecap="round"/><circle cx="${x + dx}" cy="${y + 26}" r="${r}" fill="${f}"/><circle cx="${x + dx}" cy="${y + 26}" r="${r - 2.6}" fill="#fff" opacity=".14"/>`,
    )
    .join("");
const glaeser = (x, y) =>
  [
    ["#d9a441", "#f3d27e"],
    ["#b8453a", "#de8274"],
    ["#5f8f4a", "#9cc37c"],
  ]
    .map(
      ([f, h], i) =>
        `<path d="M${x + i * 15} ${y}v-15q0-2 2-2h8q2 0 2 2v15z" fill="#eaf4f2"/><path d="M${x + i * 15 + 1.2} ${y - 0.8}v-10h9.600v10z" fill="${f}"/><path d="M${x + i * 15 + 2.6} ${y - 2}v-7.500" stroke="${h}" stroke-width="1.6"/><path d="M${x + i * 15 + 1} ${y - 17}h10v-3h-10z" fill="#8a6535"/>`,
    )
    .join("");
const fliesen =
  '<path d="M0 66h320M0 91h320M27 66v25M80 66v25M133 66v25M186 66v25M239 66v25M292 66v25M0 91v25M53 91v25M106 91v25M159 91v25M212 91v25M265 91v25M318 91v25" stroke="#b9d3cc" stroke-width="1.1" opacity=".8"/>';
const kueche = (id, tausch) =>
  wand(id, "#fbefd4", "#f3e2bd") +
  '<path d="M0 66h320v52H0z" fill="#e3efe9"/>' +
  fliesen +
  (tausch
    ? pfannen(26, 10) +
      fenster(122, 8, 82, 58, ausblick(82, 58)) +
      brett(222, 46, 92) +
      glaeser(228, 46) +
      pflanze(292, 46)
    : brett(8, 46, 88) +
      glaeser(14, 46) +
      pflanze(80, 46) +
      fenster(118, 8, 82, 58, ausblick(82, 58)) +
      pfannen(228, 10));
const zettel = (x, y, w, f, i) =>
  `<g transform="translate(${x} ${y}) rotate(${w})"><path d="M0 0h26v30H0z" fill="${f}"/><path d="M4 9h18M4 14h14${i ? "M4 19h16" : ""}" stroke="#6d8b88" stroke-width="1.5" opacity=".7"/><circle cx="13" cy="3" r="2.2" fill="#d5483c"/></g>`;
const foto = (x, y, w) =>
  `<g transform="translate(${x} ${y}) rotate(${w})"><path d="M0 0h36v30H0z" fill="#fffdf6"/><path d="M3 3h30v20H3z" fill="#a9dcee"/><path d="M3 18q15-8 30 0v5H3z" fill="#78b05c"/><path d="M13 21l6-10 6 10z" fill="#d5483c"/><circle cx="18" cy="1.500" r="2.200" fill="#2f8f86"/></g>`;

const ORTE = {
  lagerkueche: () =>
    himmel("h") +
    '<circle cx="262" cy="22" r="13" fill="#fff0b8"/><circle cx="262" cy="22" r="24" fill="#fff0b8" opacity=".3"/>' +
    wolke(70, 26, 0.9) +
    huegel +
    [12, 30, 46, 300, 312]
      .map((x, i) => tanne(x, 100 + (i % 2) * 3, 40 + (i % 3) * 7))
      .join("") +
    wiese() +
    zelt(92, 108, 62, 40, "#f6dc9f", "#dfb766") +
    zelt(236, 107, 54, 34, "#e8927a", "#c96f57") +
    wimpel(4, 9) +
    kind(150, 111, 1.7, 1, "laufen", "#d5483c", "braun", "zopf") +
    kind(176, 112, 1.7, 1, "fangen", "#3f8dbf", "schwarz", "locken", 1) +
    kind(286, 111, 1.7, -1, "tragen", "#2f8f86", "dunkel", "kurz"),
  see: () =>
    himmel("h", "#9fd6ec", "#e8f5f1") +
    wolke(230, 22, 1) +
    wolke(96, 34, 0.7) +
    '<path d="M0 72q60-30 124-10t196-12v30H0z" fill="#9dbfc6"/><path d="M0 80q90-12 170-4t150-6v14H0z" fill="#86b67c"/>' +
    [20, 34, 48, 262, 276, 292]
      .map((x, i) => tanne(x, 84, 20 + (i % 3) * 5))
      .join("") +
    '<path d="M0 82h320v24H0z" fill="#62b4cf"/><path d="M30 90h26M96 95h34M190 89h30M250 97h26M140 101h18" stroke="#d9f1f6" stroke-width="1.6" stroke-linecap="round"/><path d="M176 86h38q-4 9-10 9h-18q-7 0-10-9z" fill="#b8653a"/>' +
    kind(190, 87, 1.25, 1, "sitzen", "#e8752c", "braun", "kurz") +
    kind(202, 87, 1.25, -1, "sitzen", "#f2b53c", "dunkel", "dutt") +
    wiese("#8dc070") +
    baum(300, 114, 1.35) +
    baum(8, 116, 1.2),
  wald: () =>
    himmel("h", "#c5e7e0", "#f3f7dc") +
    '<path d="M0 60q80-20 160-8t160-6v72H0z" fill="#a9cfae"/>' +
    Array.from({ length: 12 }, (_, i) =>
      tanne(8 + i * 28, 94, 44 + ((i * 13) % 20), "#6aa286"),
    ).join("") +
    '<path d="M126 0L70 104h70zM196 0l-20 104h52z" fill="#fff8d0" opacity=".32"/>' +
    wiese() +
    baum(28, 114, 1.75) +
    baum(296, 114, 1.6) +
    kind(104, 112, 1.75, 1, "gehen", "#d5483c", "braun", "kurz") +
    kind(128, 112, 1.75, 1, "gehen2", "#f2b53c", "dunkel", "lang") +
    kind(214, 112, 1.75, -1, "knien", "#2f8f86", "rot", "zopf"),
  grillplatz: () =>
    himmel("h", "#f7c98f", "#fdebc6") +
    '<circle cx="54" cy="62" r="15" fill="#fff0b8"/><circle cx="54" cy="62" r="32" fill="#ffe39a" opacity=".35"/><path d="M0 80q60-28 130-12t190-10v60H0z" fill="#c9b28f"/><path d="M0 94q90-16 180-6t140-6v36H0z" fill="#9dba78"/>' +
    [284, 300, 314]
      .map((x, i) => tanne(x, 104, 46 + i * 5, "#5a7f5c"))
      .join("") +
    wiese("#86ad5c") +
    '<path d="M-4 8Q160 40 324 6" stroke="#6b4c2c" fill="none"/>' +
    Array.from({ length: 10 }, (_, i) => {
      const t = (i + 0.5) / 10,
        y = 8 + 62 * t * (1 - t);
      return `<circle cx="${r1(320 * t)}" cy="${r1(y + 3)}" r="6" fill="#fff0b0" opacity=".45"/><circle cx="${r1(320 * t)}" cy="${r1(y + 3)}" r="2.400" fill="#fff6cf"/>`;
    }).join("") +
    kind(36, 112, 1.75, 1, "winken", "#3f8dbf", "schwarz", "locken", 1) +
    kind(62, 113, 1.75, -1, "warten", "#d5483c", "braun", "zopf") +
    kind(262, 112, 1.75, -1, "tragen", "#2f8f86", "dunkel", "dutt"),
  lagerabend: () =>
    himmel("h", "#2b3a6b", "#b57f8c") +
    '<path d="M30 14h0M66 30h0M104 10h0M150 24h0M190 9h0M222 28h0M290 12h0M306 34h0" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M262 10a12 12 0 1 0 11 18 10 10 0 0 1-11-18z" fill="#f6e7b4"/><path d="M0 82q70-24 150-10t170-8v54H0z" fill="#4a5a78"/>' +
    [10, 26, 44, 286, 304]
      .map((x, i) => tanne(x, 104, 44 + (i % 3) * 7, "#2b4a4a"))
      .join("") +
    '<path d="M0 102q90-9 170-3t150-4v23H0z" fill="#3f5f48"/>' +
    zelt(92, 108, 60, 38, "#e3bf82", "#b98d52").replace("#3f6d68", "#ffd98a") +
    zelt(236, 107, 54, 33, "#c97a62", "#9c5341").replace("#3f6d68", "#ffd98a") +
    '<ellipse cx="164" cy="104" rx="46" ry="20" fill="#ffb65a" opacity=".3"/>' +
    kind(136, 110, 1.6, 1, "sitzen", "#d5483c", "braun", "zopf") +
    kind(192, 110, 1.6, -1, "sitzen", "#f2b53c", "dunkel", "kurz") +
    lagerfeuer(164, 113, 0.34).replace(/<circle[^>]*url\(#glut\)[^>]*>/, ""),
  kueche: () => kueche("h", false),
  kueche2: () => kueche("h", true),
  garten: () =>
    himmel("h", "#aee0ec", "#f2f8e4") +
    wolke(58, 24, 0.9) +
    wolke(212, 18, 0.7) +
    huegel +
    wiese("#8dc070") +
    baum(24, 112, 1.6) +
    `<path d="M196 104V62l34-22 34 22v42z" fill="#f4e6c8"/><path d="M188 66l42-30 42 30-5 5-37-26-37 26z" fill="#b8492f"/><path d="M222 104V82h16v22z" fill="#7a5636"/><path d="M204 72h12v12h-12zM244 72h12v12h-12z" fill="#9fd0de" stroke="#fffaf0" stroke-width="2"/>` +
    `<path d="M60 112V96M78 112V96M96 112V96M114 112V96M132 112V96M150 112V96M54 100h102M54 107h102" stroke="#c9a26a" stroke-width="3.400" stroke-linecap="round"/>` +
    Array.from(
      { length: 12 },
      (_, i) =>
        `<circle cx="${58 + i * 8.5}" cy="${110 + (i % 3) * 2}" r="2.400" fill="${["#d5483c", "#f2c14e", "#b84a7a", "#fff"][i % 4]}"/>`,
    ).join("") +
    baum(300, 114, 1.3),
  schreibtisch: () =>
    wand("h", "#f7ead0", "#efdcb6") +
    vorhang(96, 104, -1, "#5fa39a") +
    fenster(100, 8, 116, 86, ausblick(116, 86)) +
    vorhang(92, 100, 1, "#5fa39a") +
    vorhang(224, 100, -1, "#5fa39a") +
    '<path d="M84 5h148" stroke="#7a5a30" stroke-width="3" stroke-linecap="round"/>' +
    brett(4, 52, 74) +
    buecher(8, 52, 9, 2) +
    brett(242, 60, 74) +
    pflanze(256, 60) +
    buecher(272, 60, 6, 4) +
    brett(4, 98, 74) +
    buecher(14, 98, 7, 1),
  abendzimmer: () =>
    wand("h", "#e9d3ab", "#d8b983") +
    fenster(110, 8, 96, 82, ausblick(96, 82, true)) +
    vorhang(102, 98, 1, "#b8695a") +
    vorhang(214, 98, -1, "#b8695a") +
    '<path d="M94 5h128" stroke="#7a5a30" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="54" r="50" fill="#ffe7a6" opacity=".35"/><path d="M44 0v28" stroke="#5d4422" stroke-width="1.6"/><path d="M26 46q2-19 18-19t18 19z" fill="#d9a441"/><path d="M34 46h20q-2 8-10 8t-10-8z" fill="#fff6cf"/>' +
    brett(238, 56, 78) +
    buecher(244, 56, 10, 3),
  pinnwand: () =>
    wand("h", "#f7ead0", "#efdcb6") +
    '<path d="M70 6h180v88H70z" fill="#8a6535"/><path d="M76 12h168v76H76z" fill="#d3a566"/><path d="M86 22h0M104 46h0M120 76h0M150 18h0M170 60h0M196 30h0M214 78h0M232 24h0M96 70h0M140 48h0" stroke="#a97d42" stroke-width="2" stroke-linecap="round"/>' +
    zettel(88, 20, -5, "#fff6d8", 1) +
    foto(126, 18, 3) +
    zettel(174, 20, 5, "#d8efe9") +
    foto(104, 54, -4) +
    zettel(152, 54, -3, "#fbdcd2", 1) +
    foto(192, 54, 6) +
    brett(4, 60, 58) +
    buecher(8, 60, 7, 5) +
    '<circle cx="288" cy="30" r="17" fill="#fffaf0" stroke="#2f6f74" stroke-width="4"/><path d="M288 30V19M288 30l7 5" stroke="#3a3630" stroke-width="2.200" stroke-linecap="round"/>' +
    brett(260, 84, 56) +
    pflanze(304, 84) +
    buecher(264, 84, 4, 2),
};

const WAHL = {
  rezepte: {
    fruehstueck: "kueche",
    grill: "grillplatz",
    jause: "wald",
    nudeln: "kueche2",
    pfanne: "lagerkueche",
    salat: "garten",
    suess: "kueche",
    topf: "lagerabend",
    palatschinken: "kueche2",
    wuerstel: "lagerkueche",
  },
  briefe: {
    aktion: "garten",
    dank: "schreibtisch",
    elternabend: "abendzimmer",
    erinnerung: "pinnwand",
    foto: "see",
    jahr: "schreibtisch",
    lager: "lagerkueche",
    leer: "schreibtisch",
    protokoll: "pinnwand",
    zahlung: "schreibtisch",
  },
};

// ---------- Neue Gerichte ----------
const teller = (x, y, rx, ry) =>
  `<ellipse cx="${x}" cy="${y + 7}" rx="${rx}" ry="${ry}" fill="#2b1a0c" opacity=".3"/><ellipse cx="${x}" cy="${y + 2.4}" rx="${rx}" ry="${ry}" fill="#cfc6b4"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fdfaf2"/><ellipse cx="${x}" cy="${y + 1}" rx="${rx * 0.74}" ry="${ry * 0.7}" fill="#efe8d8"/><path d="M${x - rx * 0.86} ${y - ry * 0.2}Q${x - rx * 0.6} ${y - ry * 0.8} ${x - rx * 0.1} ${y - ry * 0.9}" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
const gabel = (x, y) =>
  `<path d="M${x} ${y + 1.6}l50-3.600" stroke="#2b1a0c" stroke-width="4" opacity=".25" stroke-linecap="round"/><path d="M${x} ${y}l44-3" stroke="#9fb7bd" stroke-width="3.6" stroke-linecap="round"/><path d="M${x + 44} ${y - 7}q-4 4 0 8l3 0M${x + 46} ${y - 7}h14M${x + 46} ${y - 3.8}h14M${x + 46} ${y - 0.6}h14" stroke="#9fb7bd" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;
const streu = (n, x, y, b, h, saat) =>
  Array.from({ length: n }, (_, i) => {
    const a = Math.sin((i + saat) * 12.9898) * 43758.5453,
      c = Math.sin((i + saat) * 78.233) * 12543.123;
    return `M${r1(x + (a - Math.floor(a)) * b)} ${r1(y + (c - Math.floor(c)) * h)}h0`;
  }).join("");
const GERICHTE = {
  palatschinken: () => {
    // Drei gerollte Palatschinken, an den Enden schaut die Marmelade heraus
    const rolle = (x, y, w) =>
      `<g transform="translate(${x} ${y}) rotate(${w})"><path d="M-46 6q46 8 92 0" stroke="#5d3a12" stroke-width="7" opacity=".22" fill="none" stroke-linecap="round"/><path d="M-44-9q44-5 88 0 5 8 0 17-44 5-88 0z" fill="#eebf6c"/><path d="M-44-9q44-5 88 0 2 3 2.400 6-46-5-93 0 .6-3 2.600-6z" fill="#f9dc9a"/><path d="M-44 8q44 5 88 0 1.600-3 2.200-6-46 5-92.600 0 .8 3 2.400 6z" fill="#c98f3e" opacity=".75"/><path d="M-30-7q8 6 4 14M-6-9q7 8 2 16M20-8q6 7 1 15" stroke="#b97a2c" stroke-width="2.600" opacity=".4" fill="none" stroke-linecap="round"/><ellipse cx="44.500" cy="-.5" rx="4" ry="8.500" fill="#f6d491"/><ellipse cx="44.800" cy="-.5" rx="2.700" ry="6" fill="#a3262e"/><path d="M44-4q2.500 2 .8 7" stroke="#e0757a" stroke-width="1.200" fill="none"/></g>`;
    return (
      teller(150, 162, 98, 23) +
      rolle(146, 160, -3) +
      rolle(152, 150, 2) +
      rolle(146, 139, -2) +
      `<path d="M122 131q14-6 26-2 14-5 26 2 3 7-5 9-3 9-7 9t-5-8q-9 2-14-1-2 7-6 7t-5-8q-11-1-10-8z" fill="#a3262e"/><path d="M130 132q9-3 15 0M158 131q8-2 12 2" stroke="#e78a8c" stroke-width="2" stroke-linecap="round" fill="none"/>` +
      `<path d="${streu(70, 104, 126, 92, 40, 3)}" stroke="#fff" stroke-width="1.700" stroke-linecap="round" opacity=".9"/>` +
      `<path d="M262 178h32l-3-26h-26z" fill="#a3262e"/><path d="M262 178h32l-3-26h-26z" fill="none" stroke="#e9f2f2" stroke-width="2"/><path d="M263 152v-7h30v7z" fill="#f4efe2"/><path d="M263 147h30M269 145v7M276 145v7M283 145v7" stroke="#d5483c" stroke-width="1.300"/><path d="M268 160h20v11h-20z" fill="#fffaf0"/><path d="M278 162q-5 0-5 4l5 4 5-4q0-4-5-4z" fill="#d5483c"/>` +
      gabel(6, 184)
    );
  },
  wuerstel: () => {
    const wurst = (d) =>
      `<path d="${d}" transform="translate(0 4)" stroke="#2b1a0c" stroke-width="13" opacity=".25" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#8f3a22" stroke-width="14" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#c4583a" stroke-width="10.500" stroke-linecap="round" fill="none"/><path d="${d}" transform="translate(0 -3)" stroke="#eb9a78" stroke-width="2.400" stroke-linecap="round" fill="none" opacity=".85"/>`;
    return (
      teller(146, 162, 100, 24) +
      wurst("M78 152Q124 170 170 150") +
      wurst("M86 164Q132 184 180 162") +
      '<path d="M96 155l5 7M116 160l4 7M138 159l3 7M108 169l4 7M130 174l4 6M152 171l3 7" stroke="#7a2c18" stroke-width="1.600" stroke-linecap="round" opacity=".6"/>' +
      // Semmel mit Kaiserstern
      '<ellipse cx="210" cy="164" rx="32" ry="7" fill="#2b1a0c" opacity=".25"/><path d="M178 154q0-22 32-22t32 22q0 11-32 11t-32-11z" fill="#d8963f"/><path d="M180 150q3-17 30-17t30 17q-5-8-30-8t-30 8z" fill="#f0bd68"/><path d="M210 146q-12-8-24-3M210 146q-6-9-3-13M210 146q9-8 18-8M210 146q14-1 23 6M210 146q-7 8-9 17M210 146q8 7 10 17" stroke="#9c6220" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      // Senf und Kren
      '<path d="M118 146q-4-7 6-9t13 1q12-2 11 5t-13 6q-13 3-17-3z" fill="#d9a520"/><path d="M123 142q8-5 14 0t8-1" stroke="#f7dc74" stroke-width="2.200" fill="none" stroke-linecap="round"/>' +
      '<path d="M272 178v-32q0-4 4-5v-9h12v9q4 1 4 5v32z" fill="#c8362c"/><path d="M275 176v-29" stroke="#ee8a7c" stroke-width="2.600" stroke-linecap="round"/><path d="M277 132l3-9h4l3 9z" fill="#f4efe2"/><path d="M273 153h18v13h-18z" fill="#fffaf0"/><circle cx="282" cy="159.500" r="4" fill="#d5483c"/><path d="M282 155.500v-2.500" stroke="#5f8f4a" stroke-width="1.600"/>' +
      gabel(2, 186)
    );
  },
};

// ---------- Zusammensetzen ----------
const PLATTE = /<path (?=[^>]*d="M0 116H320V200H0Z")[^>]*\/>/;
const lies = (n) => readFileSync(join(quelle, n), "utf8").trim();
for (const [ordner, bilder] of Object.entries(WAHL)) {
  mkdirSync(join(ZIEL, ordner), { recursive: true });
  for (const [name, ort] of Object.entries(bilder)) {
    const neu = GERICHTE[name];
    const t = lies(`${ordner}/${neu ? "suess" : name}.svg`);
    const schnitt = t.lastIndexOf("</defs>") + 7;
    const kopf = t.slice(0, schnitt);
    let rest = t.slice(schnitt);
    const m = PLATTE.exec(rest);
    if (!m) throw new Error(`${name}: Tischplatte nicht gefunden`);
    rest = rest.slice(m.index);
    if (neu) rest = `${rest.slice(0, rest.search(/<g[ >]/))}${neu()}</svg>`;
    // Ein Hauch Licht vor dem Ort: Die Gegenstände am Tisch bleiben vorne.
    const roh = `${kopf}${ORTE[ort]()}<path d="M0 0h320v118H0z" fill="#fdf8ea" opacity=".16"/><path d="M0 110h320v6H0z" fill="#2b1a0c" opacity=".1"/>${rest}`;
    const { data } = optimize(roh, {
      multipass: true,
      plugins: ["preset-default"],
    });
    writeFileSync(join(ZIEL, ordner, `${name}.svg`), `${data}\n`);
    const kb = gzipSync(data).length / 1000;
    console.log(`${ordner}/${name}`, r1(kb), "KB", kb > 25 ? "ZU GROSS" : "");
  }
}
