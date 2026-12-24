// Kindergruppen für die Spielbilder (Grafik-Runde 24.12.2026): durchsichtige
// Bilder 320 × 140, die `SpielBild.svelte` vor Raum, Wiese oder Nachthimmel legt.
// Welche Szene zu welchem Spiel gehört, steht in `apps/web/src/lib/spielszene.ts`.
//
// Aufruf aus dem Repo-Wurzelordner:  node tools/bildwelt/spielszenen.mjs [Zielordner]
//
// Die Mitte liegt bei x 160: Am Handy zeigt die Karte nur einen schmalen
// Ausschnitt um die Mitte, darum steht das Wichtigste zwischen 100 und 220.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { optimize } from "svgo";
import { lagerfeuer, r1 } from "./landschaft-kit.mjs";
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
    new URL("../../apps/web/static/bilder/spiele/", import.meta.url),
  );
const S = 3.3;
const KINDER = [
  ["#d5483c", 0, "braun", "zopf", "#46618a"],
  ["#3f8dbf", 2, "schwarz", "locken", "#5a4a3a"],
  ["#f2b53c", 1, "rot", "kurz", "#3f5a8a"],
  ["#2f8f86", 0, "dunkel", "dutt", "#6a4a5a"],
  ["#7a5ab0", 1, "braun", "kurz", "#4a5a4a"],
  ["#b84a7a", 3, "dunkel", "lang", "#3a4656"],
  ["#6a9a3c", 2, "dunkel", "kurz", "#5a4a6a"],
];
const kind = (i, mehr = {}) => {
  const [jacke, haut, haar, frisur, hose] = KINDER[i % KINDER.length];
  return { jacke, haut: HAUT[haut], haar: HAAR[haar], frisur, hose, ...mehr };
};
const steh = (x, y, r, pose, i, dazu, mehr, s = S) =>
  fussSchatten(x, y, s, 3) +
  figur(
    x,
    y,
    s,
    r,
    typeof pose === "string" ? POSE[pose] : pose,
    kind(i, mehr),
    dazu,
  ).svg;
const sitz = (x, y, r, pose, i, dazu, mehr, s = S) =>
  figur(
    x,
    y,
    s,
    r,
    typeof pose === "string" ? POSE[pose] : pose,
    kind(i, mehr),
    dazu,
  ).svg;
const schatten = (x, y, rx) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="2.4" fill="#1d2a1a" opacity=".2"/>`;

/** Sessel mit Lehne hinter dem Kind (r = Blickrichtung), Sitzfläche bei y. */
const sessel = (x, y, r) =>
  `${schatten(x, y + 17, 12)}<path d="M${x - r * 8} ${y - 19}V${y + 17}M${x + r * 8} ${y + 1}V${y + 17}M${x - r * 8} ${y - 17}h${-r * 0.1}" stroke="#8a6535" stroke-width="2.6" stroke-linecap="round"/><path d="M${x - r * 8} ${y - 18}v9" stroke="#b98f55" stroke-width="4.4" stroke-linecap="round"/><path d="M${x - 9.5} ${y + 1}h19" stroke="#c99d64" stroke-width="3.4" stroke-linecap="round"/>`;
const aufSessel = (x, y, r, pose, i, dazu) =>
  sessel(x, y, r) + sitz(x - r, y - 1, r, pose, i, dazu);
const tisch = (x, y, b) =>
  `${schatten(x, y + 24, b * 0.55)}<path d="M${x - b / 2 + 5} ${y}v24M${x + b / 2 - 5} ${y}v24" stroke="#7f5f33" stroke-width="3.4" stroke-linecap="round"/><path d="M${x - b / 2} ${y - 4}h${b}l3 5h${-b - 6}z" fill="#d9b073"/><path d="M${x - b / 2 - 3} ${y + 1}h${b + 6}v2.600h${-b - 6}z" fill="#a17d49"/>`;
const ball = (x, y, g = 7, f = "#d5483c") =>
  `<circle cx="${x}" cy="${y}" r="${g}" fill="${f}"/><path d="M${x - g} ${y}q${g} ${g * 0.5} ${2 * g} 0" fill="none" stroke="#fff" stroke-width="${r1(g * 0.26)}"/><path d="M${r1(x + g * 0.7)} ${r1(y - g * 0.7)}a${g} ${g} 0 0 1 ${r1(-g * 1.1)} ${r1(g * 1.6)}a${r1(g * 1.2)} ${r1(g * 1.2)} 0 0 0 ${r1(g * 1.1)} ${r1(-g * 1.6)}" fill="#2b0f0c" opacity=".2"/><path d="M${r1(x - g * 0.6)} ${r1(y - g * 0.4)}q${r1(g * 0.2)} ${r1(-g * 0.3)} ${r1(g * 0.5)} ${r1(-g * 0.35)}" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".7"/>`;
const flug = (d) =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="1 5" opacity=".9"/>`;
const huetchen = (x, y) =>
  `${schatten(x, y, 6)}<path d="M${x - 6} ${y}h12l-1-2.500h-2L${x + 1} ${y - 12}h-2L${x - 3} ${y - 2.5}h-2z" fill="#e8752c"/><path d="M${x - 2.2} ${y - 6}h4.400l.7 2h-5.800z" fill="#fff"/>`;
/** Augenbinde über dem Gesicht der Figur. */
const blind = (x, y, r, pose, i) => {
  const f = figur(x, y, S, r, POSE[pose], kind(i));
  const [kx, ky] = f.kopf;
  return `${fussSchatten(x, y, S, 3)}${f.svg}<path d="M${r1(kx - r * 8.4)} ${r1(ky - 1.6)}L${r1(kx + r * 8.8)} ${r1(ky - 2.4)}v4.600L${r1(kx - r * 8.4)} ${r1(ky + 2.6)}z" fill="#f4efe2"/><path d="M${r1(kx - r * 8)} ${r1(ky)}l${-r * 6} -2M${r1(kx - r * 8)} ${r1(ky + 1)}l${-r * 5} 4" stroke="#f4efe2" stroke-width="2.6" stroke-linecap="round"/>`;
};
const busch = (x, y, g) =>
  `${schatten(x, y, 20 * g)}<path transform="translate(${x} ${y}) scale(${g})" d="M-20 0q-6-11 4-14q0-10 10-9q7-8 14 0q10-1 9 9q9 4 3 14z" fill="#3f7a45"/><path transform="translate(${x} ${y}) scale(${g})" d="M-14-5q-1-8 6-8q2-8 9-5q6-3 8 3" fill="none" stroke="#7fb567" stroke-width="2.6" stroke-linecap="round"/>`;
const note = (x, y, f) =>
  `<path d="M${x} ${y}v-13l9-2.500v12" fill="none" stroke="${f}" stroke-width="2.2"/><ellipse cx="${x - 2.6}" cy="${y}" rx="3.2" ry="2.4" fill="${f}"/><ellipse cx="${x + 6.4}" cy="${y - 3}" rx="3.2" ry="2.4" fill="${f}"/>`;
const blase = (x, y, r, inhalt) =>
  `<path d="M${x - 8} ${y - 15}h16q6 0 6 6v5q0 6-6 6h${r > 0 ? -7 : -1}l${-r * 6} 6v-6h${r > 0 ? -3 : -9}q-6 0-6-6v-5q0-6 6-6z" fill="#fffdf6" stroke="#cbb98e" stroke-width="1"/>${inhalt}`;

const schein = (id, f, a) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${f}" stop-opacity="${a}"/><stop offset="1" stop-color="${f}" stop-opacity="0"/></radialGradient>`;

const SZENEN = {
  // Laufen und Fangen
  fangen: () =>
    steh(86, 128, 1, "fangen", 2) +
    steh(150, 122, 1, "laufen", 0) +
    steh(206, 129, 1, "laufen2", 1) +
    steh(262, 121, 1, "laufen", 3) +
    `<path d="M118 108h12M116 116h9M176 104h10M174 112h8" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`,
  // Staffel, Hüpfen, Parcours
  staffel: () =>
    huetchen(62, 126) +
    huetchen(268, 126) +
    steh(104, 122, 1, "winken", 4) +
    steh(160, 128, 1, "laufen", 0, {
      vorne: (h) =>
        `<path d="M${r1(h[0] - 5)} ${r1(h[1] + 3)}l12-7" stroke="#f2c14e" stroke-width="3.6" stroke-linecap="round"/>`,
    }) +
    steh(220, 124, -1, "warten", 1),
  // Kreis im Stehen: hinten kleiner, vorne größer
  kreis: () =>
    steh(136, 108, 1, "halten", 3, {}, {}, 2.7) +
    steh(184, 108, -1, "halten", 4, {}, {}, 2.7) +
    steh(92, 119, 1, "zeigen", 0) +
    steh(228, 119, -1, "zeigen", 1) +
    steh(126, 133, 1, "warten", 2) +
    steh(196, 133, -1, "warten", 5),
  // Sesselkreis
  sessel: () =>
    aufSessel(130, 98, 1, "sitzen", 3) +
    aufSessel(190, 98, -1, "sitzen", 4) +
    aufSessel(84, 108, 1, "sitzenErzaehlen", 0) +
    aufSessel(236, 108, -1, "sitzen", 1),
  // Ball zuwerfen
  ball: () =>
    steh(92, 126, 1, "fangen", 0) +
    steh(228, 126, -1, "armeHoch", 1) +
    steh(160, 113, 1, "warten", 3, {}, {}, 2.8) +
    flug("M112 84Q150 50 184 62") +
    ball(192, 66, 8),
  // Auf ein Ziel werfen oder rollen
  zielen: () =>
    steh(96, 126, 1, "zeigen", 2) +
    steh(58, 122, 1, "armeHoch", 0, {}, {}, 2.9) +
    flug("M116 90Q146 66 176 84") +
    ball(182, 87, 5, "#3f8dbf") +
    tisch(222, 106, 62) +
    [
      [204, 102],
      [215, 102],
      [226, 102],
      [237, 102],
      [209.5, 91],
      [220.5, 91],
      [231.5, 91],
      [215, 80],
      [226, 80],
    ]
      .map(
        ([x, y], i) =>
          `<path d="M${x - 5} ${y - 10}h10v10h-10z" fill="${["#d5483c", "#f2c14e", "#2f8f86"][i % 3]}"/><path d="M${x - 5} ${y - 10}h10M${x - 5} ${y - 0.6}h10" stroke="#e8ecee" stroke-width="1.3"/>`,
      )
      .join(""),
  // Zeichnen am Tisch
  zeichnen: () =>
    sitz(116, 106, 1, "sitzenHalten", 0) +
    sitz(206, 106, -1, "sitzenHalten", 1) +
    tisch(160, 100, 104) +
    `<path d="M116 92l24-1 3 6h-27zM174 91l24 1 1 5h-27z" fill="#fffdf6" stroke="#d9cdb1" stroke-width=".8"/><path d="M121 95q5-3 9 0t8-1M179 95q4-4 8 0t8-1" stroke="#019aaa" stroke-width="1.3" fill="none"/><path d="M126 92l8-13M192 92l-7-13" stroke="#d5483c" stroke-width="2.6" stroke-linecap="round"/><path d="M152 95v-11h16v11z" fill="#3f8dbf"/><path d="M155 84v-9M159 84v-12M163 84v-8" stroke="#f2c14e" stroke-width="2.4" stroke-linecap="round"/><path d="M159 84v-12" stroke="#6a9a3c" stroke-width="2.4" stroke-linecap="round"/>`,
  // Karten und Tischspiele
  karten: () =>
    sitz(112, 106, 1, "sitzenHalten", 3, {
      vorne: (h) =>
        [-16, 0, 16]
          .map(
            (w) =>
              `<path transform="translate(${r1(h[0])} ${r1(h[1])}) rotate(${w})" d="M-4-13h8v12h-8z" fill="#fff" stroke="#b9a880" stroke-width=".8"/>`,
          )
          .join(""),
    }) +
    sitz(208, 106, -1, "sitzenHalten", 4, {
      vorne: (h) =>
        [-16, 0, 16]
          .map(
            (w) =>
              `<path transform="translate(${r1(h[0])} ${r1(h[1])}) rotate(${w})" d="M-4-13h8v12h-8z" fill="#d5483c" stroke="#fff" stroke-width="1"/>`,
          )
          .join(""),
    }) +
    tisch(160, 100, 100) +
    `<path d="M146 92l13-1 2 6h-14zM164 91l13 1v5h-13z" fill="#fff" stroke="#b9a880" stroke-width=".8"/><path d="M153 94h0M170 94h0" stroke="#d5483c" stroke-width="3" stroke-linecap="round"/>`,
  // Suchen, Spuren, Schatz
  suchen: () =>
    busch(252, 126, 1.3) +
    `<path d="M236 126v-11q9-7 18 0v11z" fill="#8a5a2e"/><path d="M235 117h20M245 113v13" stroke="#f2c14e" stroke-width="2.2"/>` +
    steh(174, 128, 1, "buecken", 1, {
      vorne: (h) =>
        `<path d="M${r1(h[0])} ${r1(h[1])}l5-5" stroke="#6e4626" stroke-width="3" stroke-linecap="round"/><circle cx="${r1(h[0] + 10)}" cy="${r1(h[1] - 9)}" r="6.500" fill="#cfeaf2" fill-opacity=".7" stroke="#c98f24" stroke-width="2.2"/>`,
    }) +
    steh(
      108,
      126,
      1,
      "halten",
      0,
      { vorne: DING.karte },
      { rucksack: "#c0501a" },
    ) +
    steh(66, 121, 1, "zeigen", 2, {}, { kappe: "#2f6f9a" }, 2.9),
  // Mit verbundenen Augen
  blind: () =>
    blind(150, 127, 1, "fangen", 0) +
    steh(212, 124, -1, "winken", 1) +
    steh(92, 121, 1, "zeigen", 3, {}, {}, 3),
  // Wasser
  wasser: () => {
    const kuebel = (x, y) =>
      `${schatten(x, y, 13)}<ellipse cx="${x}" cy="${y - 18}" rx="12" ry="3" fill="#8fd0e6"/><path d="M${x - 12} ${y - 18}q12 6 24 0l-3 18h-18z" fill="#3f8dbf"/><path d="M${x - 12} ${y - 18}q12-20 24 0" fill="none" stroke="#6b7a84" stroke-width="1.5"/>`;
    const becher = {
      vorne: (h, s, r) =>
        `<path d="M${r1(h[0] - 3)} ${r1(h[1] - 8)}h8l-1 9h-6z" fill="#f2c14e"/><path d="M${r1(h[0] + r * 7)} ${r1(h[1] - 8)}q${r * 5} 0 ${r * 6} 6M${r1(h[0] + r * 9)} ${r1(h[1] - 3)}h0" stroke="#5fb4d4" stroke-width="2.4" stroke-linecap="round" fill="none"/>`,
    };
    return (
      kuebel(56, 127) +
      kuebel(266, 127) +
      steh(104, 125, 1, "laufen2", 2, becher) +
      steh(162, 129, 1, "laufen", 0, becher) +
      steh(226, 124, 1, "halten", 1, becher) +
      `<path d="M130 126q8-4 16 0M190 129q9-4 18 0" stroke="#8fd0e6" stroke-width="3" stroke-linecap="round" opacity=".8"/>`
    );
  },
  // Vorspielen, Pantomime
  theater: () =>
    steh(214, 118, -1, "strecken", 5, {}, { tuch: "#f2c14e" }) +
    steh(258, 120, -1, "winken", 2, {}, {}, 2.9) +
    sitz(92, 124, 1, "schneider", 0) +
    sitz(130, 130, 1, "schneider", 1) +
    sitz(58, 118, 1, "schneider", 3, {}, {}, 2.9) +
    `<path d="M182 62l4-7 4 7M196 50v-7" stroke="#f2c14e" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  // Gemeinsam bauen
  bauen: () => {
    const kiste = (x, y, b, h, f) =>
      `<path d="M${x} ${y}h${b}v${-h}h${-b}z" fill="${f}"/><path d="M${x + b * 0.72} ${y}v${-h}h${r1(b * 0.28)}v${h}z" fill="#1a1208" opacity=".14"/><path d="M${r1(x + b / 2)} ${y - h}v${h}" stroke="#fff4e4" stroke-width="2" opacity=".5"/>`;
    return (
      schatten(160, 128, 34) +
      kiste(130, 128, 28, 20, "#c99d64") +
      kiste(160, 128, 30, 20, "#b98548") +
      kiste(142, 108, 30, 18, "#d9b073") +
      kiste(149, 90, 18, 15, "#c08c4e") +
      steh(104, 127, 1, "strecken", 2) +
      steh(222, 127, -1, "tragen", 0, {
        vorne: (h) => kiste(r1(h[0] - 10), r1(h[1] + 2), 18, 14, "#d5a45c"),
      }) +
      steh(268, 122, -1, "zeigen", 3, {}, {}, 2.9)
    );
  },
  // Seil und Kraft
  seil: () =>
    `<path d="M84 99Q160 103 236 99" stroke="#c9a26a" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M160 98v11l7-3-7-4z" fill="#d5483c"/>` +
    steh(116, 128, 1, "ziehen", 0) +
    steh(78, 126, 1, "ziehen", 4) +
    steh(204, 128, -1, "ziehen", 1) +
    steh(242, 126, -1, "ziehen", 2),
  // Stiller Kreis mit Kerze
  ruhig: () =>
    sitz(136, 112, 1, "schneider", 3, {}, {}, 2.8) +
    sitz(186, 112, -1, "schneider", 4, {}, {}, 2.8) +
    sitz(98, 126, 1, "schneider", 0) +
    sitz(222, 126, -1, "schneider", 1) +
    `${schein("k", "#ffd98a", 0.75)}<circle cx="160" cy="106" r="32" fill="url(#k)"/><ellipse cx="160" cy="128" rx="13" ry="3.4" fill="#d9b073"/><path d="M154 127v-15h12v15z" fill="#fff6e0"/><path d="M162 112h4v15h-4z" fill="#d9cba8"/><path d="M160 111q-5-5 0-13q5 8 0 13z" fill="#ffb53c"/><path d="M160 110q-2-3 0-7q2 4 0 7z" fill="#fff1b0"/>`,
  // Reden, Kennenlernen
  reden: () =>
    steh(112, 127, 1, "zeigen", 0) +
    steh(204, 127, -1, "warten", 1) +
    steh(158, 113, 1, "halten", 3, {}, {}, 2.8) +
    blase(
      136,
      58,
      1,
      '<path d="M128 49h16M128 54h11" stroke="#2f8f86" stroke-width="2.2" stroke-linecap="round"/>',
    ) +
    blase(
      192,
      54,
      -1,
      '<path d="M192 52l-5-5a3.200 3.200 0 0 1 5-4a3.200 3.200 0 0 1 5 4z" fill="#d5483c"/>',
    ),
  // Rätsel und Raten
  raten: () =>
    steh(214, 125, -1, "warten", 5, {
      vorne: (h) =>
        `<path d="M${r1(h[0] - 15)} ${r1(h[1] - 14)}h18v21h-18z" fill="#fffdf6" stroke="#cbb98e"/><path d="M${r1(h[0] - 9.5)} ${r1(h[1] - 7)}q0-4 4-4t4 3.500q0 2.500-4 4.500v2M${r1(h[0] - 5.5)} ${r1(h[1] + 3.2)}h0" stroke="#d5483c" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
    }) +
    steh(108, 127, 1, "zeigenHoch", 2) +
    steh(152, 131, 1, "warten", 1) +
    steh(68, 121, 1, "halten", 3, {}, {}, 2.9),
  // Musik und Tanz
  tanz: () =>
    steh(110, 127, 1, "armeHoch", 0) +
    steh(160, 131, -1, "strecken", 1) +
    steh(212, 126, -1, "armeHoch", 2) +
    note(82, 66, "#d5483c") +
    note(136, 52, "#2f8f86") +
    note(186, 58, "#7a5ab0") +
    note(242, 68, "#d28b2c"),
  // Luftballon
  ballon: () =>
    steh(104, 127, 1, "armeHoch", 3) +
    steh(216, 127, -1, "armeHoch", 2) +
    steh(160, 131, 1, "fangen", 0) +
    [
      [160, 58, "#d5483c"],
      [112, 52, "#f2c14e"],
      [212, 50, "#3f8dbf"],
    ]
      .map(
        ([x, y, f]) =>
          `<path d="M${x} ${y + 14}q-3 7 1 13" stroke="#8a7a5c" fill="none"/><ellipse cx="${x}" cy="${y}" rx="11" ry="13.500" fill="${f}"/><path d="M${x - 2} ${y + 15}l2-3 2 3z" fill="${f}"/><ellipse cx="${x - 4}" cy="${y - 5}" rx="2.4" ry="4" fill="#fff" opacity=".5"/>`,
      )
      .join(""),
  // Natur: legen, sammeln, stapeln
  natur: () =>
    steh(108, 128, 1, "knien", 0, {}, { kappe: "#6a7f3c" }) +
    steh(214, 128, -1, "knien", 1) +
    steh(
      256,
      121,
      -1,
      "tragen",
      2,
      {
        vorne: (h) =>
          `<path d="M${r1(h[0] - 8)} ${r1(h[1] - 2)}h16l-2 9h-12z" fill="#a9773c"/><path d="M${r1(h[0] - 5)} ${r1(h[1] - 4)}h0M${r1(h[0])} ${r1(h[1] - 6)}h0M${r1(h[0] + 5)} ${r1(h[1] - 4)}h0" stroke="#d1842e" stroke-width="6" stroke-linecap="round"/>`,
      },
      {},
      2.9,
    ) +
    `<ellipse cx="161" cy="124" rx="30" ry="8" fill="#6b5a3a" opacity=".3"/>${Array.from(
      { length: 12 },
      (_, i) => {
        const w = (i / 12) * 6.283;
        return `<ellipse cx="${r1(161 + Math.cos(w) * 25)}" cy="${r1(124 + Math.sin(w) * 6.4)}" rx="5" ry="2.8" fill="${["#d1842e", "#6a9a3c", "#bd5630", "#dfb13a"][i % 4]}"/>`;
      },
    ).join(
      "",
    )}<path d="M148 124h0M156 127h0M166 127h0M174 124h0M166 121h0M156 121h0" stroke="#a3a79c" stroke-width="6" stroke-linecap="round"/><circle cx="161" cy="124" r="3.4" fill="#d5483c"/>`,
  // Draußen im Dunkeln
  nacht: () => {
    const lampe = {
      vorne: (h, s, r) =>
        `<path d="M${r1(h[0] + r * 6)} ${r1(h[1] - 3)}L${r1(h[0] + r * 62)} ${r1(h[1] - 14)}V${r1(h[1] + 24)}z" fill="url(#l)"/><path d="M${r1(h[0] + r * 6)} ${r1(h[1] - 3)}L${r1(h[0] + r * 46)} ${r1(h[1] - 5)}V${r1(h[1] + 14)}z" fill="url(#l)"/>${DING.taschenlampe(h, s, r)}`,
    };
    return (
      `<linearGradient id="l"><stop offset="0" stop-color="#fff1b8" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></linearGradient>` +
      steh(70, 123, 1, "gehen", 3, {}, { muetze: "#d5483c" }, 3) +
      steh(112, 128, 1, "zeigen", 0, lampe) +
      steh(222, 127, -1, "gehen2", 1, {}, { rucksack: "#c0501a" }) +
      steh(
        262,
        123,
        -1,
        "warten",
        2,
        { vorne: (h, s, r) => DING.laterne(h, s, r, "#ffd873") },
        {},
        3,
      )
    );
  },
  // Lagerfeuerrunde
  feuer: () =>
    `${schein("g", "#ffb347", 0.5)}<ellipse cx="160" cy="110" rx="76" ry="30" fill="url(#g)"/><path d="M76 122h50M194 122h50" stroke="#7f5f33" stroke-width="8" stroke-linecap="round"/><path d="M76 120h50M194 120h50" stroke="#a9834c" stroke-width="2.4" stroke-linecap="round"/>` +
    sitz(86, 116, 1, "sitzenErzaehlen", 3) +
    sitz(116, 117, 1, "sitzen", 0) +
    lagerfeuer(160, 124, 0.62).replace(/<circle[^>]*url\(#glut\)[^>]*>/, "") +
    sitz(204, 117, -1, "sitzen", 1) +
    sitz(236, 116, -1, "sitzenHalten", 2),
  // Neutral: eine fröhliche Gruppe
  gruppe: () =>
    steh(112, 126, 1, "winken", 0) +
    steh(154, 131, 1, "armeHoch", 2) +
    steh(200, 127, -1, "zeigen", 1) +
    steh(236, 122, -1, "winken", 3, {}, {}, 3),
};

mkdirSync(ZIEL, { recursive: true });
for (const [name, zeichne] of Object.entries(SZENEN)) {
  const roh = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140" width="320" height="140">${zeichne()}</svg>`;
  const { data } = optimize(roh, {
    multipass: true,
    plugins: ["preset-default"],
  });
  writeFileSync(join(ZIEL, `${name}.svg`), `${data}\n`);
  console.log(name, `${r1(gzipSync(data).length / 1000)} KB gepackt`);
}
