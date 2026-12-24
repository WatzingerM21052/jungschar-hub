// Titelbilder mit Menschen (Grafik-Runde 24.12.2026): dieselbe Zeichensprache
// wie die Startlandschaft (landschaft-kit, landschaft-figuren).
//
// Aufruf aus dem Repo-Wurzelordner:  node tools/bildwelt/szenenbilder.mjs [Zielordner]
//
// Aktionsbilder werden auf der Detailseite bis 3:1 beschnitten: Wichtiges
// gehört bei 1200 × 800 zwischen y 230 und 575.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { optimize } from "svgo";
import {
  blume,
  fels,
  fichte,
  lagerfeuer,
  laubbaum,
  material,
  mische,
  r1,
  sitzstamm,
  spielartenHoechstens,
  svg,
  zufall,
} from "./landschaft-kit.mjs";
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
  fileURLToPath(new URL("../../apps/web/static/bilder/", import.meta.url));
const T = Math.PI * 2;
spielartenHoechstens(2);
const BW = 1200;
const BH = 800;

const kamm =
  (basis, ...w) =>
  (x) =>
    basis +
    w.reduce((s, [a, k, p]) => s + a * Math.sin((T * k * x) / BW + p), 0);
const flaeche = (f, fuell) => {
  let d = `M0 ${BH}`;
  for (let x = 0; x <= BW; x += 12) d += `L${x} ${r1(f(x))}`;
  return `<path d="${d}V${BH}Z" fill="${fuell}"/>`;
};
const verlauf = (id, ...s) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${s.map((f, i) => `<stop offset="${r1((i / (s.length - 1)) * 100)}%" stop-color="${f}"/>`).join("")}</linearGradient>`;
const schein = (id, f, a) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${f}" stop-opacity="${a}"/><stop offset=".45" stop-color="${f}" stop-opacity="${r1(a * 35) / 100}"/><stop offset="1" stop-color="${f}" stop-opacity="0"/></radialGradient>`;

/** Gras in Nestern, nach vorn größer. */
function gras(z, oben, unten, n, dunkel, hell, frei = () => false) {
  let a = "";
  let b = "";
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt(z());
    const x = z() * BW;
    const y = oben(x) + 8 + t * (unten - oben(x));
    const g = 6 + t * 14;
    if (frei(x, y)) continue;
    for (let k = 0; k < 3; k++) {
      const d = `M${Math.round(x + (k - 1) * g * 0.45)} ${Math.round(y)}q${k - 1} ${Math.round(-g * 0.6)} ${Math.round((k - 1) * g * 0.4)} ${Math.round(-g * (0.8 + z() * 0.4))}`;
      if (k === 1) b += d;
      else a += d;
    }
  }
  return `<path d="${a}" stroke="${dunkel}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/><path d="${b}" stroke="${hell}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"/>`;
}

/** Firstzelt: Giebel vorn mit offener Plane, Längsseite nach rechts hinten. */
function zelt(x, y, h, [licht, seite, innen], fahne) {
  const b = h * 0.62;
  const l = h * 1.25;
  const g = `M${r1(x - b)} ${y}L${x} ${r1(y - h)}L${r1(x + b)} ${y}Z`;
  const s = `M${x} ${r1(y - h)}L${r1(x + l)} ${r1(y - h * 1.02)}L${r1(x + l + b * 0.72)} ${r1(y - h * 0.13)}L${r1(x + b)} ${y}Z`;
  return (
    `<ellipse cx="${r1(x + l * 0.45)}" cy="${r1(y + 1)}" rx="${r1(l * 0.95)}" ry="${r1(h * 0.085)}" fill="#12331f" opacity=".26"/>` +
    `<path d="M${x} ${r1(y - h)}L${r1(x - b * 1.45)} ${r1(y + h * 0.06)}M${r1(x + l)} ${r1(y - h * 1.02)}L${r1(x + l + b * 1.35)} ${r1(y - h * 0.06)}" stroke="#7a6a4c" stroke-width="1.6"/>` +
    `<path d="${s}" fill="${seite}"/>${material(s, "stoff")}` +
    `<path d="M${r1(x + l * 0.5)} ${r1(y - h * 1.01)}L${r1(x + l * 0.5 + b * 0.86)} ${r1(y - h * 0.065)}" stroke="#6b5430" stroke-width="1.4" opacity=".35"/>` +
    `<path d="${g}" fill="${licht}"/>${material(g, "stoff")}` +
    `<path d="M${x} ${r1(y - h * 0.8)}L${r1(x - b * 0.42)} ${y}H${r1(x + b * 0.42)}Z" fill="${innen}"/>` +
    `<path d="M${x} ${r1(y - h * 0.8)}Q${r1(x - b * 0.1)} ${r1(y - h * 0.3)} ${r1(x - b * 0.62)} ${r1(y - h * 0.04)}L${r1(x - b * 0.42)} ${y}Z" fill="${mische(licht, "#ffffff", 0.4)}"/>` +
    `<path d="M${x} ${r1(y - h * 0.8)}Q${r1(x + b * 0.14)} ${r1(y - h * 0.3)} ${r1(x + b * 0.64)} ${r1(y - h * 0.04)}L${r1(x + b * 0.42)} ${y}Z" fill="${mische(licht, seite, 0.6)}"/>` +
    `<path d="M${x} ${r1(y - h)}L${r1(x + l)} ${r1(y - h * 1.02)}" stroke="${mische(licht, "#ffffff", 0.5)}" stroke-width="3" stroke-linecap="round"/>` +
    (fahne
      ? `<path d="M${x} ${r1(y - h)}v${r1(-h * 0.34)}" stroke="#6e5226" stroke-width="3.4" stroke-linecap="round"/><path d="M${x} ${r1(y - h * 1.34)}q${r1(h * 0.14)} ${r1(-h * 0.05)} ${r1(h * 0.3)} ${r1(h * 0.06)}q${r1(-h * 0.1)} ${r1(h * 0.06)} ${r1(-h * 0.02)} ${r1(h * 0.12)}q${r1(-h * 0.14)} ${r1(-h * 0.06)} ${r1(-h * 0.28)} 0z" fill="${fahne}"/>`
      : "")
  );
}

/** Wimpelkette zwischen zwei Punkten. */
function wimpel(x1, y1, x2, y2, durch, n, g) {
  const p = (t) => [
    x1 + (x2 - x1) * t,
    (1 - t) ** 2 * y1 +
      2 * (1 - t) * t * ((y1 + y2) / 2 + durch * 2) +
      t * t * y2,
  ];
  const F = ["#d5483c", "#f2c14e", "#2f8f86", "#f4efe2"];
  let s = `<path d="M${x1} ${y1}Q${r1((x1 + x2) / 2)} ${r1((y1 + y2) / 2 + durch * 2)} ${x2} ${y2}" fill="none" stroke="#6e5a3c" stroke-width="2"/>`;
  for (let i = 0; i < n; i++) {
    const [x, y] = p((i + 0.5) / n);
    s += `<path d="M${r1(x - g / 2)} ${r1(y)}h${g}l${r1(-g / 2 + (i % 2 ? 2 : -2))} ${r1(g * 1.2)}z" fill="${F[i % 4]}"/><path d="M${r1(x)} ${r1(y)}h${r1(g / 2)}l${r1(-g / 2 + (i % 2 ? 2 : -2))} ${r1(g * 1.2)}z" fill="#1a1208" opacity=".12"/>`;
  }
  return s;
}

const K = (jacke, haut, haar, frisur, mehr = {}) => ({
  jacke,
  haut: HAUT[haut],
  haar: HAAR[haar],
  frisur,
  ...mehr,
});
/** Figur mit Schatten am Boden. */
const mensch = (x, y, s, r, pose, k, dazu) =>
  fussSchatten(x, y, s, 3.4) + figur(x, y, s, r, POSE[pose], k, dazu).svg;
const sitzend = (x, y, s, r, pose, k, dazu) =>
  figur(x, y, s, r, POSE[pose], k, dazu).svg;

/** `album`: 800 × 500, gezeichnet wird auf 1200 × 750. */
function schreib(name, inhalt, defs, album = false) {
  const pfad = join(ZIEL, `${name}.svg`);
  mkdirSync(dirname(pfad), { recursive: true });
  const roh = album
    ? svg(500, `<g transform="scale(.66667)">${inhalt}</g>`, defs, 800)
    : svg(BH, inhalt, defs, BW);
  const { data } = optimize(roh, {
    multipass: true,
    plugins: ["preset-default"],
  });
  writeFileSync(pfad, `${data}\n`);
  console.log(name, `${r1(gzipSync(data).length / 1000)} KB gepackt`);
}

/* ── Jungscharlager ─────────────────── */
{
  const z = zufall(27);
  const berg = kamm(262, [26, 1.6, 1], [12, 4.1, 2], [5, 9, 0]);
  const fern = kamm(318, [14, 1.2, 3], [5, 3.4, 1]);
  const wiese = kamm(392, [9, 1.1, 0.6], [3, 3, 2]);
  const saum = (f, von, bis, n, h1, h2, nurFichte) => {
    const l = [];
    for (let i = 0; i < n; i++) {
      const x = von + ((i + z() * 0.8) / n) * (bis - von);
      const h = h1 + z() * (h2 - h1);
      l.push([f(x) + 6 + z() * 8, x, h]);
    }
    // Verkleinert gezeichnet und wieder vergrößert: Das wählt eine einfachere Vorlage und hält die Datei klein.
    const G = 2;
    return (
      `<g transform="scale(${G})">` +
      l
        .sort((a, b) => a[0] - b[0])
        .map(([y, x, h]) =>
          nurFichte || z() < 0.62
            ? fichte(x / G, y / G, h / G, "#1f5a50", "#3f8570")
            : laubbaum(
                x / G,
                y / G,
                (h * 0.85) / G,
                "#3f7a45",
                "#6aa055",
                "#9cc870",
                z,
              ),
        )
        .join("") +
      "</g>"
    );
  };
  const wegMitte = (y) =>
    y < 480 ? 700 : y < 600 ? 690 + (y - 480) * 1.0 : 830 + (y - 600) * 0.5;
  const aufWeg = (x, y) => Math.abs(x - wegMitte(y)) < 34 + (y - 398) * 0.17;
  const F = 6.6;
  const feuer = [505, 548];
  const bild =
    `<rect width="${BW}" height="${BH}" fill="url(#himmel)"/><circle cx="905" cy="128" r="300" fill="url(#sonne)"/><circle cx="905" cy="128" r="38" fill="#fff6d0"/>` +
    `<g fill="#fff"><path transform="translate(300 118) scale(1.15)" d="M-92 24c-24 0-26-30-2-32 0-24 30-32 44-17 11-28 55-32 67-4 21-13 47 0 45 21 28-2 32 32 4 32z" opacity=".85"/><path transform="translate(640 74) scale(.7)" d="M-92 24c-24 0-26-30-2-32 0-24 30-32 44-17 11-28 55-32 67-4 21-13 47 0 45 21 28-2 32 32 4 32z" opacity=".65"/></g>` +
    flaeche(berg, "url(#berg)") +
    flaeche(fern, "url(#fern)") +
    saum(fern, 0, BW, 46, 36, 60, false) +
    flaeche(wiese, "url(#wiese)") +
    saum(wiese, -20, 270, 9, 150, 235, false) +
    saum(wiese, 950, 1220, 9, 160, 250, false) +
    // Weg vom Waldrand zu den Zelten und nach vorn aus dem Bild
    `<path d="M700 398C742 428 690 452 676 480C650 536 742 590 800 660C830 700 838 760 836 800H1010C985 700 905 640 830 576C776 530 744 500 758 470C770 444 772 420 716 397Z" fill="url(#weg)"/>` +
    `<path d="M694 470q14-8 24-2M716 540q16 6 30 2M800 620q20 4 36-2M860 700q24 6 46 0" stroke="#b99a68" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>` +
    gras(z, wiese, 800, 150, "#3f7a3c", "#a8d27c", aufWeg) +
    // Wimpel hinter den Zelten
    `<path d="M292 338V470M668 334V462" stroke="#7f5f33" stroke-width="6" stroke-linecap="round"/>` +
    zelt(815, 452, 92, ["#f0c9a4", "#c9825c", "#4a2f22"]) +
    zelt(330, 470, 128, ["#f6e8c6", "#d9bd86", "#3d3a2c"], "#d5483c") +
    wimpel(292, 340, 668, 336, 17, 15, 19) +
    // zwei Kinder kommen mit Rucksack den Weg herunter
    mensch(
      712,
      474,
      4.4,
      -1,
      "gehen",
      K("#3f8dbf", 1, "braun", "kurz", {
        rucksack: "#c0501a",
        isomatte: "#e9b949",
      }),
    ) +
    mensch(
      752,
      482,
      4.4,
      -1,
      "gehen2",
      K("#d5483c", 0, "dunkel", "zopf", {
        rucksack: "#3b6f8a",
        isomatte: "#9ac46a",
      }),
    ) +
    // Feuerkreis
    sitzstamm(356, 553, 122) +
    sitzstamm(580, 556, 122) +
    sitzend(
      366,
      541,
      F,
      1,
      "sitzenErzaehlen",
      K("#2f8f86", 2, "dunkel", "kurz", { tuch: "#f2c14e" }),
    ) +
    sitzend(
      428,
      543,
      F * 0.94,
      1,
      "sitzenStock",
      K("#f2b53c", 0, "rot", "zopf", { hose: "#4a5a7a" }),
      { vorne: (h, s, r) => DING.stockbrot(h, s, r, [488, 510]) },
    ) +
    lagerfeuer(...feuer, 1.05) +
    sitzend(
      664,
      545,
      F * 0.95,
      -1,
      "sitzen",
      K("#b84a7a", 1, "braun", "lang", { tuch: "#2f8f86" }),
    ) +
    sitzend(
      600,
      545,
      F,
      -1,
      "sitzenStock",
      K("#4f78c4", 3, "schwarz", "locken"),
      { vorne: (h, s, r) => DING.stockbrot(h, s, r, [522, 510]) },
    ) +
    // Kind bringt Holz, Kind winkt
    mensch(
      208,
      566,
      F,
      1,
      "tragen",
      K("#d5653c", 2, "blond", "kurz", { kappe: "#2f6f9a" }),
      { vorne: DING.holz },
    ) +
    mensch(
      900,
      520,
      F * 0.9,
      -1,
      "winken",
      K("#7a5ab0", 0, "dunkel", "dutt", { tuch: "#f2c14e" }),
    ) +
    mensch(
      1112,
      640,
      6.9,
      -1,
      "laufen",
      K("#d5483c", 1, "braun", "kurz", { hose: "#46618a" }),
    ) +
    mensch(
      945,
      636,
      6.9,
      1,
      "laufen2",
      K("#3f8dbf", 2, "schwarz", "zopf", { hose: "#5a4a3a" }),
    ) +
    `<g transform="translate(1034 632) scale(.85)"><ellipse cx="0" cy="13" rx="15" ry="3" fill="#12331f" opacity=".25"/><circle r="13" fill="#fbfaf5"/><path d="M-4-5l5-3 5 4-2 6h-6zM-13 0l5-1 1 7-4 3M9 7l4 1M1 13l1-5" fill="#38444c" stroke="#38444c" stroke-width="1.4"/><path d="M-9 9a13 13 0 0 0 22-7a13 13 0 0 1-22 7" fill="#1a1208" opacity=".16"/></g>` +
    fels(640, 640, 1.7, ["#7c8078", "#a3a79c", "#cbcec2"]) +
    fels(108, 640, 1.5, ["#7c8078", "#a3a79c", "#cbcec2"]) +
    Array.from({ length: 46 }, () => {
      const x = z() * BW;
      const y = 610 + z() * 170;
      return aufWeg(x, y)
        ? ""
        : blume(
            x,
            y,
            3 + (y - 600) / 60,
            ["#ffffff", "#fdc638", "#e8705f", "#b08be0"][Math.floor(z() * 4)],
          );
    }).join("");
  schreib(
    "aktionen/lager-2027",
    bild,
    verlauf("himmel", "#8fcbe4", "#c9e7ee", "#fdf0cf", "#fdf0cf") +
      schein("sonne", "#fff0b0", 0.95) +
      schein("glut", "#ffb347", 0.6) +
      verlauf("berg", "#9dbfd0", "#cfe0dc", "#cfe0dc") +
      verlauf("fern", "#8dbb95", "#a9cf96", "#a9cf96") +
      verlauf("wiese", "#a4cf74", "#7fb75c", "#5c9a48") +
      verlauf("weg", "#ead6a8", "#d9bd86", "#cfae74"),
  );
}

/* ── Gemeinsamer Grund der übrigen Bilder ─────────────────── */
const wolken = (liste, farbe = "#fff") =>
  liste
    .map(
      ([x, y, g, o]) =>
        `<path transform="translate(${x} ${y}) scale(${g})" d="M-92 24c-24 0-26-30-2-32 0-24 30-32 44-17 11-28 55-32 67-4 21-13 47 0 45 21 28-2 32 32 4 32z" fill="${farbe}" opacity="${o}"/>`,
    )
    .join("");
const FICHTE = ["#1f5a50", "#3f8570"];
const LAUB = [["#3f7a45", "#6aa055", "#9cc870"]];
const HERBST = [
  ["#9a3f22", "#c8622c", "#e9964a"],
  ["#a8741c", "#d39a2e", "#f0c65a"],
  ["#7d3a26", "#b04a2c", "#d97848"],
];
/** Waldsaum entlang `f`, von hinten nach vorn. */
function wald(
  z,
  f,
  von,
  bis,
  n,
  h1,
  h2,
  { fichten = FICHTE, laub = LAUB, anteil = 0.4, g = 2 } = {},
) {
  const l = [];
  for (let i = 0; i < n; i++) {
    const x = von + ((i + z() * 0.8) / n) * (bis - von);
    l.push([f(x) + 6 + z() * 8, x, h1 + z() * (h2 - h1), z()]);
  }
  return (
    `<g transform="scale(${g})">` +
    l
      .sort((a, b) => a[0] - b[0])
      .map(([y, x, h, w]) =>
        w > anteil
          ? fichte(x / g, y / g, h / g, ...fichten)
          : laubbaum(
              x / g,
              y / g,
              (h * 0.85) / g,
              ...laub[Math.floor((w / anteil) * laub.length) % laub.length],
              z,
            ),
      )
      .join("") +
    "</g>"
  );
}
const TAG = {
  himmel: ["#8fcbe4", "#c9e7ee", "#fdf0cf", "#fdf0cf"],
  berg: ["#9dbfd0", "#cfe0dc", "#cfe0dc"],
  fern: ["#8dbb95", "#a9cf96", "#a9cf96"],
  wiese: ["#a4cf74", "#7fb75c", "#5c9a48"],
};
const landDefs = (l, sonne = "#fff0b0", a = 0.95) =>
  verlauf("himmel", ...l.himmel) +
  schein("sonne", sonne, a) +
  verlauf("berg", ...l.berg) +
  verlauf("fern", ...l.fern) +
  verlauf("wiese", ...l.wiese) +
  verlauf("weg", ...(l.weg ?? ["#ead6a8", "#d9bd86", "#cfae74"]));
const blumen = (z, n, oben, unten, frei = () => false) => {
  let d = "";
  for (let i = 0; i < n; i++) {
    const x = z() * BW;
    const y = oben + z() * (unten - oben);
    if (!frei(x, y))
      d += blume(
        x,
        y,
        3 + (y - oben) / 60,
        ["#ffffff", "#fdc638", "#e8705f", "#b08be0"][Math.floor(z() * 4)],
      );
  }
  return d;
};
const LAUBTON = ["#d1842e", "#bd5630", "#dfb13a"];
const blaetter = (z, n, oben, unten) => {
  let d = "";
  for (let i = 0; i < n; i++) {
    const g = 5 + z() * 6;
    d += `<path transform="translate(${Math.round(z() * BW)} ${Math.round(oben + z() * (unten - oben))}) rotate(${Math.round(z() * 360)})" d="M0 0Q${r1(g * 0.6)} ${r1(-g * 0.7)} ${r1(g * 1.5)} 0Q${r1(g * 0.6)} ${r1(g * 0.7)} 0 0z" fill="${LAUBTON[i % 3]}"/>`;
  }
  return d;
};
/** Haus in Schrägsicht. `nacht`: Fenster leuchten, `schnee` auf dem Dach. */
function haus(
  x,
  y,
  g,
  {
    dach = "#b0563a",
    wand = ["#f6ead2", "#dccaa6"],
    nacht = false,
    schnee = false,
  } = {},
) {
  const q = (a, c) => `${r1(x + a * g)} ${r1(y + c * g)}`;
  const f = nacht ? "#ffcf62" : "#7fa7b5";
  const dachweg = `M${q(-58, -46)}L${q(0, -98)}L${q(120, -98)}L${q(178, -46)}L${q(62, -46)}L${q(2, -96)}Z`;
  const fenster = (a, c) =>
    `<path d="M${q(a, c)}h${r1(17 * g)}v${r1(20 * g)}h${r1(-17 * g)}z" fill="${f}" stroke="#fffaf0" stroke-width="${r1(2.4 * g)}"/><path d="M${q(a + 8.5, c)}v${r1(20 * g)}M${q(a, c + 9)}h${r1(17 * g)}" stroke="#fffaf0" stroke-width="${r1(1.6 * g)}"/>`;
  return (
    `<ellipse cx="${r1(x + 60 * g)}" cy="${r1(y + 1)}" rx="${r1(130 * g)}" ry="${r1(7 * g)}" fill="#12331f" opacity=".22"/>` +
    `<path d="M${q(-50, 0)}L${q(-50, -50)}L${q(0, -96)}L${q(56, -46)}L${q(56, 0)}Z" fill="${wand[0]}"/><path d="M${q(56, 0)}L${q(56, -46)}H${r1(x + 170 * g)}V${r1(y)}Z" fill="${wand[1]}"/>` +
    `<path d="${dachweg}" fill="${schnee ? "#f3f7fb" : dach}"/>${schnee ? "" : material(dachweg, "ziegel")}` +
    fenster(-34, -38) +
    fenster(14, -38) +
    fenster(74, -34) +
    fenster(136, -34) +
    `<path d="M${q(104, 0)}v${r1(-34 * g)}h${r1(20 * g)}v${r1(34 * g)}z" fill="#7a5230"/><path d="M${q(-10, -62)}a${r1(9 * g)} ${r1(9 * g)} 0 1 1 ${r1(18 * g)} 0a${r1(9 * g)} ${r1(9 * g)} 0 1 1 ${r1(-18 * g)} 0" fill="${f}" stroke="#fffaf0" stroke-width="${r1(2 * g)}"/>`
  );
}
/** Kirche mit Spitzturm links, Schiff nach rechts. */
function kirche(x, y, g, { nacht = false, schnee = false } = {}) {
  const q = (a, c) => `${r1(x + a * g)} ${r1(y + c * g)}`;
  const f = nacht ? "#ffcf62" : "#7fa7b5";
  const schiff = `M${q(28, -62)}L${q(48, -104)}H${r1(x + 158 * g)}L${q(182, -62)}Z`;
  const spitz = `M${q(-32, -116)}L${q(0, -206)}L${q(32, -116)}Z`;
  const bogen = (a, c, h) =>
    `<path d="M${q(a, c)}v${r1(-h * g)}a${r1(7 * g)} ${r1(8 * g)} 0 0 1 ${r1(14 * g)} 0v${r1(h * g)}z" fill="${f}" stroke="#fffaf0" stroke-width="${r1(1.8 * g)}"/>`;
  return (
    `<ellipse cx="${r1(x + 74 * g)}" cy="${r1(y + 1)}" rx="${r1(128 * g)}" ry="${r1(8 * g)}" fill="#12331f" opacity=".22"/>` +
    `<path d="M${q(26, 0)}V${r1(y - 64 * g)}H${r1(x + 174 * g)}V${r1(y)}Z" fill="#e6d6b4"/><path d="${schiff}" fill="${schnee ? "#f3f7fb" : "#b0563a"}"/>${schnee ? "" : material(schiff, "ziegel")}` +
    `<path d="M${q(-27, 0)}V${r1(y - 118 * g)}H${r1(x + 27 * g)}V${r1(y)}Z" fill="#f8eed8"/><path d="M${q(6, 0)}V${r1(y - 118 * g)}H${r1(x + 27 * g)}V${r1(y)}Z" fill="#dfcda6"/>` +
    `<path d="${spitz}" fill="#4a7a70"/>${material(spitz, "schindel")}${schnee ? `<path d="M${q(-32, -116)}L${q(0, -206)}L${q(5, -190)}L${q(-14, -116)}Z" fill="#f7fafc"/>` : ""}` +
    `<path d="M${q(0, -206)}v${r1(-26 * g)}m${r1(-8 * g)} ${r1(9 * g)}h${r1(16 * g)}" stroke="#d9a93a" stroke-width="${r1(3.4 * g)}" stroke-linecap="round" fill="none"/>` +
    `<circle cx="${r1(x)}" cy="${r1(y - 94 * g)}" r="${r1(12 * g)}" fill="#fffaf0" stroke="#8a6535" stroke-width="${r1(2 * g)}"/><path d="M${q(0, -94)}v${r1(-8 * g)}m0 ${r1(8 * g)}h${r1(6 * g)}" stroke="#3a2c1e" stroke-width="${r1(1.8 * g)}" stroke-linecap="round"/>` +
    bogen(-7, -50, 14) +
    bogen(54, -16, 22) +
    bogen(90, -16, 22) +
    bogen(126, -16, 22) +
    `<path d="M${q(-11, 0)}v${r1(-22 * g)}a${r1(11 * g)} ${r1(12 * g)} 0 0 1 ${r1(22 * g)} 0v${r1(22 * g)}z" fill="#6e4626"/>`
  );
}
const FERNZAUN = (x, y, n, a = 62, h = 60) => {
  let d = "";
  for (let i = 0; i < n; i++)
    d += `<path d="M${x + i * a} ${y}v${-h}q5-6 10 0v${h}z" fill="${i % 2 ? "#8a6535" : "#97713d"}"/>`;
  const l = (n - 1) * a + 22;
  return (
    `<path d="M${x - 8} ${y + 2}h${l}" stroke="#12331f" stroke-width="7" stroke-linecap="round" opacity=".2"/>${d}` +
    [0.3, 0.72]
      .map(
        (t) =>
          `<path d="M${x - 6} ${r1(y - h * t)}h${l}" stroke="#a9834c" stroke-width="9" stroke-linecap="round"/><path d="M${x - 4} ${r1(y - h * t - 2.5)}h${l - 4}" stroke="#cfa971" stroke-width="2" stroke-linecap="round"/>`,
      )
      .join("")
  );
};
const REH = `<path d="M22 52L18 106M36 56L38 106M80 56L78 106M92 50L98 106" stroke="#7a4d25" stroke-width="7" stroke-linecap="round"/><path d="M12 40Q14 26 40 28Q72 32 88 24Q100 8 104 -14L118 -26Q134 -22 138 -10Q130 -2 120 0Q118 28 102 50Q84 66 40 62Q14 62 12 40Z" fill="url(#fell)"/><path d="M12 40Q4 34 8 26Q18 28 20 38Z" fill="#fbf1dc"/><path d="M104 -16Q90 -26 88 -38Q104 -36 112 -22ZM118 -26Q122 -40 134 -44Q134 -30 126 -20Z" fill="#a4682f"/><path d="M108 -24Q100 -46 108 -62M106 -46l-10 -10M118 -26Q120 -48 132 -60M121 -44l-6 -12" fill="none" stroke="#6e5226" stroke-width="4" stroke-linecap="round"/><circle cx="123" cy="-14" r="2.6" fill="#2b1c0e"/><circle cx="137" cy="-9" r="3" fill="#2b1c0e"/><path d="M40 36h.1M54 42h.1M66 36h.1M46 50h.1" stroke="#ecd2a4" stroke-width="5" stroke-linecap="round"/>`;
const wegStueck = (d, risse = "") =>
  `<path d="${d}" fill="url(#weg)"/>${risse ? `<path d="${risse}" stroke="#a98a5a" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>` : ""}`;

/* ── Herbstausflug in den Tierpark ─────────────────── */
{
  const z = zufall(61);
  const berg = kamm(270, [24, 1.4, 2], [10, 3.8, 1]);
  const fern = kamm(322, [13, 1.3, 1], [5, 3.1, 2]);
  const wiese = kamm(394, [8, 1.2, 2], [3, 3.2, 0]);
  const F = 6.8;
  const L = {
    ...TAG,
    himmel: ["#a9d3e0", "#e6ebdc", "#fbe3b4", "#fbe3b4"],
    berg: ["#b3bfb4", "#dcd6bc", "#dcd6bc"],
    fern: ["#b3b878", "#cfc27c", "#cfc27c"],
    wiese: ["#d6cc7c", "#b3b05c", "#8c9048"],
    weg: ["#ecd6a6", "#d8b981", "#c7a469"],
  };
  const frei = (x, y) => y > 560 && Math.abs(x - 640) < 150 + (y - 560) * 0.5;
  schreib(
    "aktionen/herbstausflug",
    `<rect width="${BW}" height="${BH}" fill="url(#himmel)"/><circle cx="930" cy="130" r="300" fill="url(#sonne)"/><circle cx="930" cy="130" r="36" fill="#fff0c4"/>` +
      wolken(
        [
          [260, 110, 1.1, 0.8],
          [620, 80, 0.7, 0.6],
        ],
        "#fffdf6",
      ) +
      `<path d="M452 178l24-12 28 3 26-14 28 5M470 196l18-9 22 2" fill="none" stroke="#6d6a53" stroke-width="3" stroke-linecap="round" stroke-dasharray="8 12" opacity=".6"/>` +
      flaeche(berg, "url(#berg)") +
      flaeche(fern, "url(#fern)") +
      wald(z, fern, 0, BW, 44, 36, 62, { laub: HERBST, anteil: 0.62 }) +
      flaeche(wiese, "url(#wiese)") +
      wald(z, wiese, -20, 300, 8, 160, 240, { laub: HERBST, anteil: 0.62 }) +
      wald(z, wiese, 910, 1230, 8, 160, 240, { laub: HERBST, anteil: 0.62 }) +
      gras(z, wiese, 800, 130, "#7a7a34", "#dcd888", frei) +
      // Futterkrippe im Gehege
      `<ellipse cx="705" cy="452" rx="74" ry="7" fill="#3a3a18" opacity=".22"/><path d="M650 450l14-76M760 450l-14-76" stroke="#6e5226" stroke-width="8" stroke-linecap="round"/><path d="M652 404h106l-14 32h-78z" fill="#8a6535"/><path d="M660 404q8-20 24-14q12-16 28-4q18-8 24 6q14 0 14 12z" fill="#d9bd5a"/><path d="M636 378l69-34 69 34z" fill="#8a4f30"/>${material("M636 378l69-34 69 34z", "schindel")}` +
      `<ellipse cx="450" cy="494" rx="62" ry="7" fill="#3a3a18" opacity=".24"/><g transform="translate(396 386)">${REH}</g>` +
      `<ellipse cx="602" cy="482" rx="40" ry="5" fill="#3a3a18" opacity=".24"/><g transform="translate(640 410) scale(-.66 .66)">${REH.replace(/<path[^>]*data-geweih[^>]*>/, "")}</g>` +
      FERNZAUN(40, 545, 19) +
      wegStueck(
        "M0 612Q300 566 620 574T1200 590V690Q900 676 760 700Q700 730 720 800H520Q540 700 420 682Q220 660 0 700Z",
        "M150 628q16-6 32 0M330 610q14 6 28 1M860 620q20-6 36 0M1050 640q16 6 32 0M600 690q18 6 34 0",
      ) +
      // Kinder am Zaun, Leiterin mit Karte
      mensch(
        332,
        606,
        F,
        1,
        "zeigen",
        K("#d5483c", 0, "braun", "zopf", { muetze: "#f2c14e" }),
      ) +
      mensch(
        262,
        616,
        F,
        1,
        "warten",
        K("#3f8dbf", 2, "dunkel", "kurz", { rucksack: "#c0501a" }),
      ) +
      mensch(
        560,
        612,
        F * 0.92,
        -1,
        "zeigen",
        K("#2f8f86", 1, "rot", "locken", { rucksack: "#5a7a3a" }),
        {
          vorne: (h, s, r) =>
            `<path d="M${r1(h[0])} ${r1(h[1])}l${r1(r * 13)}-7M${r1(h[0])} ${r1(h[1])}l${r1(r * 14)}-1M${r1(h[0])} ${r1(h[1])}l${r1(r * 11)} 5" stroke="#5f8a3a" stroke-width="3.4" stroke-linecap="round"/>`,
        },
      ) +
      mensch(
        642,
        622,
        F,
        -1,
        "strecken",
        K("#f2b53c", 0, "dunkel", "dutt", { hose: "#5a4a6a" }),
      ) +
      mensch(
        880,
        634,
        F * 1.2,
        -1,
        "halten",
        K("#6a7f3c", 1, "braun", "lang", {
          rucksack: "#8a4f30",
          tuch: "#f2c14e",
        }),
        { vorne: DING.karte },
      ) +
      mensch(
        978,
        630,
        F * 0.95,
        -1,
        "gehen",
        K("#7a5ab0", 3, "schwarz", "kurz", {
          kappe: "#d5483c",
          rucksack: "#2f6f9a",
        }),
      ) +
      // Wegweiser
      `<ellipse cx="1102" cy="640" rx="34" ry="5" fill="#3a3a18" opacity=".25"/><path d="M1095 640V430h14v210z" fill="#7f5f33"/><path d="M1066 446h84l22 18-22 18h-84zM1140 498h-84l-22 18 22 18h84z" fill="#dcb97c"/>${material("M1066 446h84l22 18-22 18h-84zM1140 498h-84l-22 18 22 18h84z", "holz")}<path d="M1088 470q8-14 16-4q10-12 14 4M1072 516h44" stroke="#7a4d25" stroke-width="4" fill="none" stroke-linecap="round"/>` +
      fels(96, 742, 1.8, ["#7c8078", "#a3a79c", "#cbcec2"]) +
      blaetter(z, 46, 300, 790),
    landDefs(L, "#ffe2a0", 0.95) + verlauf("fell", "#b97a41", "#935a2b"),
  );
}

/* ── Sternsingen: vier Kinder ziehen durchs verschneite Dorf ─────────────────── */
{
  const z = zufall(88);
  const berg = kamm(268, [26, 1.5, 0], [11, 4, 2]);
  const fern = kamm(326, [13, 1.2, 2], [5, 3.3, 1]);
  const wiese = kamm(396, [8, 1.1, 1], [3, 3, 0]);
  const NF = ["#21485a", "#3d6a7e"];
  const F = 7.6;
  const L = {
    himmel: ["#16305c", "#3f5f92", "#b98f98", "#e9b98f"],
    berg: ["#6f87ad", "#a6b3cc", "#a6b3cc"],
    fern: ["#93a9c6", "#c3d0e0", "#c3d0e0"],
    wiese: ["#e9f0f7", "#cfdceb", "#b4c6dc"],
    weg: ["#c3d2e4", "#a9bcd3", "#9db2cb"],
  };
  let sterne = "";
  for (let i = 0; i < 70; i++)
    sterne += `M${Math.round(z() * BW)} ${Math.round(z() * 250)}h0`;
  /** Königsumhang hinter der Figur bis zu den Knöcheln, mit hellem Saum. */
  const umhang = (f, r, farbe) => {
    const [sx, sy] = f.schulter;
    const u = f.huefte[1] + 3.4 * F;
    const p = `M${r1(sx + r * 1.6 * F)} ${r1(sy + 0.2 * F)}Q${r1(sx - r * 4.4 * F)} ${r1(sy + F)} ${r1(sx - r * 5 * F)} ${r1(u)}Q${r1(sx - r * 1.6 * F)} ${r1(u + F)} ${r1(sx + r * 1.2 * F)} ${r1(u - 0.4 * F)}Z`;
    return `<path d="${p}" fill="${farbe}"/><path d="M${r1(sx - r * 5 * F)} ${r1(u)}Q${r1(sx - r * 1.6 * F)} ${r1(u + F)} ${r1(sx + r * 1.2 * F)} ${r1(u - 0.4 * F)}" fill="none" stroke="#f6ecd0" stroke-width="5" stroke-linecap="round"/><path d="M${r1(sx - r * 2.4 * F)} ${r1(sy + 2.4 * F)}L${r1(sx - r * 3 * F)} ${r1(u)}" stroke="#1a1208" stroke-width="3" opacity=".2" stroke-linecap="round"/>`;
  };
  const krone = (f, farbe = "#f2c14e") => {
    const [kx, ky] = f.kopf;
    const b = 2.7 * F;
    const y = ky - 1.5 * F;
    return `<path d="M${r1(kx - b)} ${r1(y)}l${r1(-0.3 * F)} ${r1(-2.4 * F)}l${r1(1.5 * F)} ${r1(1.2 * F)}l${r1(1.5 * F)} ${r1(-1.9 * F)}l${r1(1.5 * F)} ${r1(1.9 * F)}l${r1(1.5 * F)} ${r1(-1.2 * F)}l${r1(-0.3 * F)} ${r1(2.4 * F)}z" fill="${farbe}"/><path d="M${r1(kx - b)} ${r1(y)}h${r1(2 * b)}" stroke="#c98f24" stroke-width="4" stroke-linecap="round"/><path d="M${r1(kx - 1.4 * F)} ${r1(y - 0.7 * F)}h0M${r1(kx)} ${r1(y - 0.8 * F)}h0M${r1(kx + 1.4 * F)} ${r1(y - 0.7 * F)}h0" stroke="#c23a30" stroke-width="5" stroke-linecap="round"/>`;
  };
  const koenig = (x, y, pose, farbe, k, dazu) => {
    const f = figur(x, y, F, 1, POSE[pose], { ...k, jacke: k.jacke }, dazu);
    return (
      `<ellipse cx="${x - 8}" cy="${y + 1}" rx="${r1(5 * F)}" ry="7" fill="#4a6488" opacity=".35"/>` +
      umhang(f, 1, farbe) +
      f.svg +
      krone(f)
    );
  };
  const sx = 838;
  const sy = 300;
  let zacken = "";
  for (let i = 0; i < 8; i++) {
    const l = i % 2 ? 44 : 68;
    zacken += `<g transform="rotate(${i * 45})"><path d="M0 ${-l}L-13-18 0 0z" fill="#ffe99a"/><path d="M0 ${-l}L13-18 0 0z" fill="#f0ad35"/></g>`;
  }
  let schnee = "";
  for (let i = 0; i < 90; i++)
    schnee += `M${Math.round(z() * BW)} ${Math.round(z() * BH)}h0`;
  schreib(
    "aktionen/sternsingen-2027",
    `<rect width="${BW}" height="${BH}" fill="url(#himmel)"/><path d="${sterne}" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/><circle cx="196" cy="128" r="110" fill="url(#mond)"/><circle cx="196" cy="128" r="32" fill="#fbf3d6"/><circle cx="187" cy="120" r="6" fill="#e9dcb4"/><circle cx="206" cy="137" r="4.500" fill="#e9dcb4"/>` +
      flaeche(berg, "url(#berg)") +
      flaeche(fern, "url(#fern)") +
      wald(z, fern, 0, BW, 44, 36, 60, {
        fichten: ["#3a5c78", "#5b7d98"],
        anteil: 0,
      }) +
      flaeche(wiese, "url(#wiese)") +
      wald(z, wiese, -30, 130, 5, 170, 250, { fichten: NF, anteil: 0 }) +
      wald(z, wiese, 1090, 1240, 5, 170, 250, { fichten: NF, anteil: 0 }) +
      haus(208, 470, 0.92, { nacht: true, schnee: true }) +
      haus(960, 466, 0.8, {
        nacht: true,
        schnee: true,
        wand: ["#f0dcc0", "#cdb491"],
      }) +
      kirche(560, 452, 0.98, { nacht: true, schnee: true }) +
      `<circle cx="232" cy="440" r="110" fill="url(#licht)"/><circle cx="640" cy="430" r="110" fill="url(#licht)"/><circle cx="1010" cy="440" r="100" fill="url(#licht)"/>` +
      wegStueck(
        "M552 456Q520 500 420 520Q200 560 0 580V690Q300 650 620 652T1200 636V566Q900 590 700 548Q580 520 584 456Z",
      ) +
      `<path d="M60 640h0M100 624h0M150 640h0M190 622h0M240 636h0M700 640h0" stroke="#7f98b8" stroke-width="11" stroke-linecap="round" opacity=".6"/>` +
      `<circle cx="${sx}" cy="${sy}" r="260" fill="url(#sternlicht)"/>` +
      koenig(
        330,
        632,
        "gehen",
        "#7a3f9a",
        K("#e9dcc0", 0, "dunkel", "lang", { hose: "#4a3a5a" }),
        { vorne: (h, s, r) => DING.laterne(h, s, r, "#ffd873") },
      ) +
      koenig(
        486,
        628,
        "halten",
        "#2f7f6a",
        K("#f0e4ca", 2, "schwarz", "locken", { hose: "#3a4a5a" }),
        {
          vorne: (h) =>
            `<path d="M${r1(h[0] - 12)} ${r1(h[1] - 20)}h26v22h-26z" fill="#d9a93a"/><path d="M${r1(h[0] - 14)} ${r1(h[1] - 22)}h30v7h-30z" fill="#f2cf6a"/><path d="M${r1(h[0] + 1)} ${r1(h[1] - 14)}v9m-4-5h8" stroke="#8a5a14" stroke-width="3" stroke-linecap="round"/>`,
        },
      ) +
      koenig(
        642,
        632,
        "gehen2",
        "#b8312f",
        K("#f4ead4", 1, "rot", "kurz", { hose: "#4a3a30" }),
      ) +
      mensch(
        800,
        630,
        F,
        1,
        "zeigenHoch",
        K("#3f78b8", 0, "braun", "zopf", {
          muetze: "#d5483c",
          tuch: "#f2c14e",
        }),
        {
          vorne: (h) =>
            `<path d="M${r1(h[0] - 14)} ${r1(h[1] + 62)}L${sx} ${sy + 20}" stroke="#7f5f33" stroke-width="7" stroke-linecap="round"/><circle cx="${r1(h[0])}" cy="${r1(h[1])}" r="6" fill="${HAUT[0]}"/>`,
        },
      ) +
      `<g transform="translate(${sx} ${sy})"><path d="M2 40q-22 28-14 66M6 40q26 22 20 62" fill="none" stroke="#c23a30" stroke-width="6" stroke-linecap="round"/>${zacken}<circle r="17" fill="#c23a30"/><circle r="12" fill="#fff3c4"/><path d="M0-8v16M-8 0h16" stroke="#c23a30" stroke-width="3.4" stroke-linecap="round"/></g>` +
      `<path d="M0 724Q300 690 640 716T1200 700V800H0Z" fill="#f7fafd"/><path d="${schnee}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
    landDefs(L) +
      schein("mond", "#f7efd0", 0.5) +
      schein("licht", "#ffc85c", 0.5) +
      schein("sternlicht", "#ffd45e", 0.8),
  );
}

/* ── Aktion ohne eigenes Bild: Wanderung ─────────────────── */
{
  const z = zufall(35);
  const berg = kamm(250, [34, 1.3, 2.4], [14, 3.6, 1], [5, 8, 0]);
  const fern = kamm(316, [14, 1.3, 0.5], [5, 3.2, 1]);
  const wiese = kamm(390, [10, 1.1, 2.6], [3, 3, 1]);
  const F = 6.8;
  const frei = (x, y) => Math.abs(y - (640 - (x / 1200) * 60)) < 52;
  schreib(
    "aktionen/aktion",
    `<rect width="${BW}" height="${BH}" fill="url(#himmel)"/><circle cx="250" cy="130" r="300" fill="url(#sonne)"/><circle cx="250" cy="130" r="38" fill="#fff6d0"/>` +
      wolken([
        [560, 104, 1.1, 0.85],
        [1010, 150, 0.8, 0.7],
      ]) +
      flaeche(berg, "url(#berg)") +
      flaeche(fern, "url(#fern)") +
      wald(z, fern, 0, BW, 44, 36, 60) +
      kirche(742, 352, 0.36) +
      haus(830, 356, 0.3) +
      haus(660, 358, 0.28) +
      haus(900, 362, 0.28) +
      flaeche(wiese, "url(#wiese)") +
      wald(z, wiese, -20, 190, 6, 150, 230) +
      wald(z, wiese, 1040, 1230, 6, 150, 240) +
      gras(z, wiese, 800, 150, "#3f7a3c", "#a8d27c", frei) +
      // Picknick
      `<path d="M560 470l150-14 60 36-160 18z" fill="#d5483c"/><path d="M598 466l54 40M648 462l58 38M578 484l172-16M596 498l168-18" stroke="#fff4e4" stroke-width="5" opacity=".75"/><path d="M640 466q2-18 22-18t24 16l-4 14h-38z" fill="#a9773c"/><path d="M644 452q18-26 38 0" fill="none" stroke="#7a5126" stroke-width="4"/><circle cx="614" cy="482" r="7" fill="#7fb03c"/><circle cx="628" cy="486" r="7" fill="#e2483a"/>` +
      sitzend(556, 486, 5.4, 1, "schneider", K("#f2b53c", 1, "braun", "zopf")) +
      sitzend(
        786,
        492,
        5.4,
        -1,
        "schneider",
        K("#4f78c4", 2, "dunkel", "kurz"),
      ) +
      // Kind mit Drachen auf der Wiese
      `<path d="M996 452C1010 380 960 330 946 236" fill="none" stroke="#6e5a3c" stroke-width="1.8"/><g transform="translate(946 214) rotate(-16)"><path d="M0-46L-28 0h28z" fill="#fdc638"/><path d="M0-46L28 0H0z" fill="#e8a52c"/><path d="M-28 0L0 56V0z" fill="#d5483c"/><path d="M28 0L0 56V0z" fill="#a8322a"/><path d="M0 56q12 16 0 32t0 32" fill="none" stroke="#6e5a3c" stroke-width="2"/><path d="M-9 76l18 8v-8l-18 8zM-9 104l18 8v-8l-18 8z" fill="#2f8f86"/></g>` +
      mensch(980, 500, 5.2, -1, "zeigenHoch", K("#b84a7a", 0, "rot", "lang")) +
      // Wandergruppe auf dem Weg
      wegStueck(
        "M0 592Q320 610 620 586T1200 536V616Q900 640 640 664T0 690Z",
        "M120 640q18-6 34 0M420 642q16 6 30 0M700 616q18-6 36 0M960 596q18 6 32 0",
      ) +
      mensch(
        214,
        652,
        F * 1.22,
        1,
        "gehen",
        K("#6a7f3c", 1, "dunkel", "kurz", {
          rucksack: "#8a4f30",
          isomatte: "#5f86b0",
          tuch: "#f2c14e",
          kappe: "#c9a26a",
        }),
        { vorne: DING.stock },
      ) +
      mensch(
        356,
        648,
        F,
        1,
        "gehen2",
        K("#d5483c", 0, "braun", "zopf", { rucksack: "#2f6f9a" }),
      ) +
      mensch(
        462,
        646,
        F,
        1,
        "gehen",
        K("#3f8dbf", 2, "schwarz", "locken", { rucksack: "#c0501a" }),
      ) +
      mensch(
        568,
        642,
        F,
        1,
        "winken",
        K("#f2b53c", 1, "rot", "kurz", { rucksack: "#5a7a3a" }),
      ) +
      mensch(
        678,
        634,
        F,
        1,
        "gehen2",
        K("#7a5ab0", 0, "dunkel", "dutt", { rucksack: "#d28b2c" }),
      ) +
      `<ellipse cx="842" cy="622" rx="32" ry="5" fill="#12331f" opacity=".25"/><path d="M835 622V446h13v176z" fill="#7f5f33"/><path d="M820 460h84l20 16-20 16h-84z" fill="#dcb97c"/>${material("M820 460h84l20 16-20 16h-84z", "holz")}<path d="M836 476h50" stroke="#7a4d25" stroke-width="4" stroke-linecap="round"/><path d="M826 508h32v14h-32z" fill="#d5483c"/><path d="M826 512.700h32v4.600h-32z" fill="#fff"/>` +
      fels(1060, 706, 2, ["#7c8078", "#a3a79c", "#cbcec2"]) +
      fels(90, 738, 1.6, ["#7c8078", "#a3a79c", "#cbcec2"]) +
      blumen(z, 40, 680, 780),
    landDefs(TAG),
  );
}

/* ── Album: Badetag am See ─────────────────── */
{
  const z = zufall(73);
  const berg = kamm(238, [30, 1.4, 0.4], [12, 3.9, 2]);
  const fern = kamm(300, [11, 1.3, 2], [4, 3.2, 1]);
  const F = 6.4;
  schreib(
    "alben/album",
    `<rect width="${BW}" height="${BH}" fill="url(#himmel)"/><circle cx="900" cy="120" r="280" fill="url(#sonne)"/><circle cx="900" cy="120" r="36" fill="#fff6d0"/>` +
      wolken([
        [300, 100, 1.1, 0.85],
        [650, 70, 0.7, 0.65],
      ]) +
      flaeche(berg, "url(#berg)") +
      flaeche(fern, "url(#fern)") +
      wald(z, fern, 0, BW, 52, 44, 84) +
      // See mit Ufer, Spiegelung und Wellen
      `<path d="M0 352Q300 338 640 344T1200 340V600H0Z" fill="url(#see)"/><path d="M0 352Q300 338 640 344T1200 340V372Q900 384 640 378T0 388Z" fill="#2f6f66" opacity=".28"/>` +
      `<path d="M120 420h70M300 400h50M420 452h90M700 410h64M880 440h84M1040 404h60M560 500h100M980 500h90M260 480h60" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/><path d="M200 440h60M780 470h80M480 420h50M1080 462h60" stroke="#2f7f90" stroke-width="3" stroke-linecap="round" opacity=".45"/>` +
      `<path d="M872 396h58M860 418h84M876 442h62M858 468h80M880 494h52M866 520h70" stroke="#fff3c4" stroke-width="5" stroke-linecap="round" opacity=".6"/>` +
      // Ruderboot
      `<path d="M650 432q90 22 178 0q-8 38-40 42H694q-34-4-44-42z" fill="#a9552f"/><path d="M650 432q90 22 178 0l-2 9q-86 20-174 0z" fill="#d98a55"/><ellipse cx="740" cy="478" rx="86" ry="6" fill="#1f5a66" opacity=".35"/>` +
      sitzend(
        702,
        440,
        5.2,
        1,
        "sitzenZurueck",
        K("#f28c28", 1, "braun", "kurz"),
      ) +
      sitzend(776, 440, 5.2, -1, "sitzen", K("#f28c28", 0, "dunkel", "zopf")) +
      `<path d="M650 432q90 22 178 0q-8 38-40 42H694q-34-4-44-42z" fill="#a9552f" clip-path="url(#bootvorn)"/><path d="M726 428L640 484" stroke="#c9a26a" stroke-width="6" stroke-linecap="round"/><path d="M642 478l-24 14 8 8 22-14z" fill="#d5483c"/>` +
      // schwimmendes Kind
      `<path d="M452 486a22 9 0 1 0 44 0a22 9 0 1 0-44 0" fill="#fff" opacity=".5"/><circle cx="474" cy="472" r="15" fill="${HAUT[2]}"/><path d="M458 472a16 16 0 0 1 32-3q-14-6-20 0t-12 3z" fill="${HAAR.dunkel}"/><path d="M448 484q26 16 52 0l-4 12q-22 9-44 0z" fill="#f2c14e"/><path d="M456 487l3 9M474 491v8M492 487l-3 9" stroke="#d5483c" stroke-width="6"/>` +
      // Ufer
      `<path d="M0 560Q180 520 360 566T760 582T1200 540V800H0Z" fill="#e6d3a0"/><path d="M0 586Q180 548 360 590T760 606T1200 566V800H0Z" fill="url(#wiese)"/>` +
      gras(z, () => 600, 780, 90, "#3f7a3c", "#a8d27c") +
      // Steg mit Kindern
      `<path d="M150 560v44M250 540v44M350 512v40" stroke="#5c4322" stroke-width="10" stroke-linecap="round"/><path d="M96 596L372 486l40 14L170 618z" fill="#b98f55"/>${material("M96 596L372 486l40 14L170 618z", "holz")}<path d="M170 618l242-118v11L170 631z" fill="#7a5a30"/><path d="M130 582l56 20M176 564l52 18M222 546l48 16M268 528l44 14M314 510l42 14" stroke="#7a5a30" stroke-width="2.4"/>` +
      sitzend(
        330,
        516,
        F,
        1,
        "sitzen",
        K("#d5483c", 0, "rot", "lang", { hose: "#3f8dbf" }),
      ) +
      sitzend(
        268,
        544,
        F,
        1,
        "sitzenErzaehlen",
        K("#3f8dbf", 2, "dunkel", "kurz", { hose: "#d28b2c" }),
      ) +
      mensch(
        140,
        596,
        F,
        1,
        "laufen",
        K("#f2c14e", 1, "schwarz", "zopf", { hose: "#2f8f86" }),
      ) +
      // Decke, Sonnenschirm, Leiterin
      `<ellipse cx="950" cy="668" rx="120" ry="12" fill="#12331f" opacity=".2"/><path d="M850 652l176-14 50 34-190 18z" fill="#4f9fb8"/><path d="M880 650l50 38M936 645l52 38M990 641l54 36" stroke="#fff" stroke-width="7" opacity=".7"/><path d="M990 660L964 470" stroke="#e9dcc0" stroke-width="7" stroke-linecap="round"/><path d="M842 508Q950 392 1086 474Q1052 470 1026 484Q990 474 962 494Q930 482 902 502Q872 494 842 508Z" fill="#d5483c"/><path d="M902 502Q910 450 961 432Q1000 446 1026 484Q990 474 962 494Q930 482 902 502Z" fill="#fff4e4"/>` +
      sitzend(
        912,
        662,
        F * 1.12,
        1,
        "schneider",
        K("#2f8f86", 1, "braun", "dutt", { tuch: "#f2c14e" }),
        { vorne: DING.buch },
      ) +
      `<circle cx="690" cy="664" r="19" fill="#fff4e4"/><path d="M690 645a19 19 0 0 1 17 11l-17 8zM708 670a19 19 0 0 1-20 13l2-19zM673 673a19 19 0 0 1 1-20l16 11z" fill="#d5483c"/>` +
      blumen(z, 26, 640, 740, (x, y) => x > 820 && x < 1090 && y < 700),
    landDefs(TAG) +
      verlauf("see", "#a8d8e6", "#6db6cc", "#3f93ae") +
      '<clipPath id="bootvorn"><path d="M640 444h200v40H640z"/></clipPath>',
    true,
  );
}

/* ── Album: Startfest beim Pfarrheim ─────────────────── */
{
  const z = zufall(52);
  const berg = kamm(246, [24, 1.4, 1], [10, 3.9, 0]);
  const fern = kamm(312, [12, 1.2, 0], [5, 3.3, 2]);
  const wiese = kamm(404, [7, 1.1, 1], [3, 3.1, 2]);
  const F = 6.6;
  schreib(
    "alben/start",
    `<rect width="${BW}" height="${BH}" fill="url(#himmel)"/><circle cx="230" cy="120" r="270" fill="url(#sonne)"/><circle cx="230" cy="120" r="36" fill="#fff6d0"/>` +
      wolken([
        [640, 90, 1, 0.85],
        [930, 140, 0.7, 0.6],
      ]) +
      flaeche(berg, "url(#berg)") +
      flaeche(fern, "url(#fern)") +
      wald(z, fern, 0, BW, 44, 36, 62) +
      flaeche(wiese, "url(#wiese)") +
      haus(462, 474, 1.75) +
      `<ellipse cx="130" cy="560" rx="140" ry="13" fill="#12331f" opacity=".22"/><ellipse cx="1080" cy="560" rx="140" ry="13" fill="#12331f" opacity=".22"/><g transform="scale(3.6)">${laubbaum(130 / 3.6, 558 / 3.6, 116, "#3f7a45", "#6aa055", "#9cc870", z)}${laubbaum(1080 / 3.6, 558 / 3.6, 119, "#377046", "#5f9653", "#93c06c", z)}</g>` +
      gras(z, wiese, 780, 100, "#3f7a3c", "#a8d27c") +
      wimpel(236, 330, 972, 322, 26, 24, 24) +
      // Festtisch
      `<ellipse cx="560" cy="626" rx="230" ry="13" fill="#12331f" opacity=".22"/>` +
      sitzend(452, 570, F, 1, "sitzen", K("#3f8dbf", 2, "dunkel", "locken")) +
      sitzend(
        560,
        570,
        F,
        -1,
        "sitzenErzaehlen",
        K("#d5483c", 0, "braun", "zopf"),
      ) +
      sitzend(664, 570, F, -1, "sitzen", K("#f2b53c", 1, "rot", "kurz")) +
      `<path d="M392 560h352M392 560l-12 66M744 560l12 66M420 560l10 66M716 560l-10 66" stroke="#7f5f33" stroke-width="8" stroke-linecap="round"/><path d="M366 548h404l10 17H356z" fill="#d9b073"/>${material("M366 548h404l10 17H356z", "holz")}<path d="M356 565h424v7H356z" fill="#8a6535"/>` +
      `<g transform="translate(152 0)"><path d="M424 548q0-20 30-20t30 20z" fill="#8a4a22"/><path d="M428 540q10 7 18 0t18 0t14 1" stroke="#fff4e4" stroke-width="5" fill="none" stroke-linecap="round"/></g><path d="M494 548v-34h20v34zM716 548v-18h15v18zM398 548v-18h15v18z" fill="#3f8dbf"/><path d="M497 514v-10h14v10z" fill="#d5483c"/>` +
      // Gitarre, Ballons, Fangen
      sitzstamm(884, 614, 74) +
      sitzend(
        900,
        602,
        F * 1.15,
        -1,
        "sitzenGitarre",
        K("#6a7f3c", 1, "braun", "kurz", { tuch: "#f2c14e" }),
        {
          vorKoerper: (h) =>
            `<g transform="translate(${r1(h[0] + 14)} ${r1(h[1] + 2)}) rotate(-24)"><path d="M-22 0h-62" stroke="#6e4626" stroke-width="7" stroke-linecap="round"/><path d="M-24-12q12-10 22-2q14-10 26 2q8 12 0 24q-12 12-26 2q-10 8-22-2q-8-12 0-24z" fill="#d28b4c"/><circle cx="-6" r="7" fill="#4a2f1a"/></g>`,
        },
      ) +
      mensch(290, 640, F, 1, "winken", K("#7a5ab0", 0, "dunkel", "dutt"), {
        vorne: (h) =>
          `<path d="M${r1(h[0])} ${r1(h[1])}q-10-60-34-108M${r1(h[0])} ${r1(h[1])}q4-60 2-128M${r1(h[0])} ${r1(h[1])}q16-50 38-98" stroke="#7a6a4c" stroke-width="1.8" fill="none"/>${[
            [-36, -134, "#d5483c"],
            [2, -156, "#f2c14e"],
            [42, -124, "#2f8f86"],
          ]
            .map(
              ([a, b, c]) =>
                `<ellipse cx="${r1(h[0] + a)}" cy="${r1(h[1] + b)}" rx="22" ry="27" fill="${c}"/><ellipse cx="${r1(h[0] + a - 7)}" cy="${r1(h[1] + b - 9)}" rx="5" ry="8" fill="#fff" opacity=".45"/>`,
            )
            .join("")}`,
      }) +
      mensch(
        560,
        712,
        F * 1.05,
        1,
        "laufen",
        K("#2f8f86", 3, "schwarz", "kurz", { hose: "#6a4a3a" }),
      ) +
      mensch(
        740,
        716,
        F * 1.05,
        1,
        "laufen2",
        K("#b84a7a", 0, "braun", "lang", { hose: "#3f5a8a" }),
      ) +
      blumen(z, 34, 650, 745, (x) => x > 500 && x < 800),
    landDefs(TAG),
    true,
  );
}

/* ── Album: Erntedank vor der Kirche ─────────────────── */
{
  const z = zufall(19);
  const berg = kamm(250, [22, 1.4, 2], [9, 3.9, 1]);
  const fern = kamm(312, [12, 1.2, 1], [5, 3.3, 0]);
  const wiese = kamm(400, [8, 1.1, 0], [3, 3.1, 2]);
  const F = 6.8;
  const L = {
    ...TAG,
    himmel: ["#a4d0df", "#e4ecdc", "#fde6b4", "#fde6b4"],
    fern: ["#c3bd72", "#dcca7c", "#dcca7c"],
    wiese: ["#c8cc74", "#a3b358", "#7f9a48"],
  };
  const kuerbis = (x, y, g) =>
    `<g transform="translate(${x} ${y}) scale(${g})"><ellipse cy="34" rx="52" ry="7" fill="#3a3a18" opacity=".25"/><ellipse rx="48" ry="36" fill="#cf6d20"/><ellipse cx="-22" rx="22" ry="34" fill="#e8892c"/><ellipse cx="22" rx="22" ry="34" fill="#c9661d"/><ellipse rx="17" ry="36" fill="#f3a344"/><path d="M-3-32q-2-14 9-20l6 5q-8 6-5 16z" fill="#5f7a35"/></g>`;
  const garbe = (x, y, g) => {
    let d = "";
    for (let i = 0; i < 9; i++)
      d += `<g transform="rotate(${-28 + i * 7})"><path d="M0 0V-92" stroke="#cf9f36" stroke-width="4"/><path d="M0-84v-30" stroke="${i % 2 ? "#e9bd4f" : "#d9a83c"}" stroke-width="10" stroke-linecap="round" stroke-dasharray="1 7"/></g>`;
    return `<g transform="translate(${x} ${y}) scale(${g})"><ellipse cy="40" rx="44" ry="6" fill="#3a3a18" opacity=".25"/>${d}<path d="M0 0L-26 40H26z" fill="#c9962f"/><path d="M-12-6h24v12h-24z" fill="#b8312f"/></g>`;
  };
  const korb = (h, s, r) =>
    `<g transform="translate(${r1(h[0] + r * 6)} ${r1(h[1] - 2)})"><circle cx="-13" cy="-8" r="8" fill="#c23a30"/><circle cx="2" cy="-12" r="9" fill="#e8a52c"/><circle cx="15" cy="-8" r="8" fill="#7fa045"/><path d="M-26-4h52l-7 26h-38z" fill="#a9773c"/><path d="M-24 4h48M-22 12h44M-14-4l3 26M0-4v26M14-4l-3 26" stroke="#7a5126" stroke-width="2.4"/><path d="M-28-6h56" stroke="#d3a05c" stroke-width="6" stroke-linecap="round"/></g>`;
  const ehre = (() => {
    // Erntekrone: vier Bögen aus Ähren auf einem Kranz, Bänder
    const boegen = [
      "M-70 0C-70-70-30-92 0-96",
      "M70 0C70-70 30-92 0-96",
      "M-26 12C-30-56-14-84 0-96",
      "M26 12C30-56 14-84 0-96",
    ];
    return (
      boegen
        .map(
          (d) =>
            `<path d="${d}" fill="none" stroke="#b9822a" stroke-width="15" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#edc55c" stroke-width="11" stroke-dasharray="3 6" stroke-linecap="round"/>`,
        )
        .join("") +
      `<ellipse rx="72" ry="16" fill="none" stroke="#b9822a" stroke-width="16"/><ellipse rx="72" ry="16" fill="none" stroke="#edc55c" stroke-width="11" stroke-dasharray="4 6"/>` +
      `<path d="M-50 14q-6 34-20 52M-20 18q-2 40-8 60M20 18q4 40 10 60M50 14q8 34 22 50" stroke="#c23a30" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-60-4h0M-34 13h0M0 17h0M34 13h0M60-4h0M0-98h0" stroke="#c23a30" stroke-width="13" stroke-linecap="round"/><path d="M-48 7h0M-17 16h0M17 16h0M48 7h0" stroke="#5f8a3a" stroke-width="10" stroke-linecap="round"/>`
    );
  })();
  schreib(
    "alben/erntedank",
    `<rect width="${BW}" height="${BH}" fill="url(#himmel)"/><circle cx="220" cy="130" r="280" fill="url(#sonne)"/><circle cx="220" cy="130" r="36" fill="#fff0c4"/>` +
      wolken([[960, 100, 1, 0.8]], "#fffdf6") +
      flaeche(berg, "url(#berg)") +
      flaeche(fern, "url(#fern)") +
      wald(z, fern, 0, BW, 44, 36, 62, { laub: HERBST, anteil: 0.6 }) +
      flaeche(wiese, "url(#wiese)") +
      wald(z, wiese, -20, 180, 5, 160, 240, { laub: HERBST, anteil: 0.7 }) +
      wald(z, wiese, 1010, 1230, 6, 160, 240, { laub: HERBST, anteil: 0.7 }) +
      kirche(690, 478, 1.42) +
      gras(
        z,
        wiese,
        780,
        100,
        "#7a7a34",
        "#dcd888",
        (x, y) => y > 560 && y < 660,
      ) +
      wegStueck(
        "M676 480h34Q740 540 860 566T1200 590V668Q800 690 500 672T0 680V590Q360 590 520 566T676 480Z",
        "M140 630q18-6 34 0M420 640q16 6 30 0M780 640q18-6 36 0M1040 632q18 6 32 0",
      ) +
      // Erntekrone, von zwei Kindern auf einer Trage gebracht
      mensch(300, 640, F, 1, "halten", K("#3f8dbf", 1, "dunkel", "kurz")) +
      mensch(560, 640, F, 1, "gehen", K("#d5483c", 0, "braun", "zopf")) +
      `<path d="M316 592H560M316 602H560" stroke="#7f5f33" stroke-width="7" stroke-linecap="round"/><path d="M356 582h152v12H356z" fill="#a9773c"/><g transform="translate(432 562)">${ehre}</g>` +
      mensch(178, 644, F, 1, "tragen", K("#2f8f86", 2, "rot", "locken"), {
        vorne: korb,
      }) +
      mensch(
        716,
        636,
        F * 1.2,
        -1,
        "winken",
        K("#7a5ab0", 1, "braun", "lang", { tuch: "#f2c14e" }),
      ) +
      mensch(
        866,
        640,
        F,
        -1,
        "tragen",
        K("#f2b53c", 0, "schwarz", "dutt", { hose: "#5a4a6a" }),
        { vorne: korb },
      ) +
      garbe(1000, 640, 1) +
      garbe(1066, 652, 0.9) +
      kuerbis(1130, 676, 0.85) +
      kuerbis(1046, 694, 0.7) +
      kuerbis(92, 696, 0.8) +
      blaetter(z, 26, 420, 740),
    landDefs(L, "#ffe2a0", 0.95),
    true,
  );
}

/* ── Album: Lagerabend am Feuer ─────────────────── */
{
  const z = zufall(26);
  const berg = kamm(250, [26, 1.5, 1], [10, 3.9, 2]);
  const fern = kamm(314, [13, 1.2, 1], [5, 3.3, 0]);
  const wiese = kamm(396, [8, 1.1, 2], [3, 3.1, 1]);
  const F = 7;
  const L = {
    himmel: ["#101f45", "#33447a", "#9a6f86", "#d99a7c"],
    berg: ["#3f4f80", "#6f6f98", "#6f6f98"],
    fern: ["#2f4a6a", "#3f5f74", "#3f5f74"],
    wiese: ["#4a7064", "#35584f", "#1f3c3a"],
  };
  const N = ["#14323d", "#234c58"];
  const NL = [["#173a38", "#28564c", "#3c6f5c"]];
  let sterne = "";
  for (let i = 0; i < 80; i++)
    sterne += `M${Math.round(z() * BW)} ${Math.round(z() * 240)}h0`;
  let funken = "";
  for (let i = 0; i < 18; i++)
    funken += `M${Math.round(570 + z() * 64)} ${Math.round(500 - z() * 250)}h0`;
  const nachtzelt = [
    ["#f0cf94", "#a98a6a", "#ffdf9a"],
    ["#e3b487", "#94685a", "#ffd58a"],
  ];
  schreib(
    "alben/lager-2026",
    `<rect width="${BW}" height="${BH}" fill="url(#himmel)"/><path d="${sterne}" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/><circle cx="950" cy="116" r="130" fill="url(#mond)"/><circle cx="950" cy="116" r="34" fill="#fbf3d6"/><circle cx="940" cy="108" r="6" fill="#e9dcb4"/><circle cx="960" cy="126" r="4.500" fill="#e9dcb4"/>` +
      flaeche(berg, "url(#berg)") +
      flaeche(fern, "url(#fern)") +
      wald(z, fern, 0, BW, 46, 40, 68, {
        fichten: ["#1f3f58", "#2f566c"],
        laub: [["#23465a", "#32586a", "#40687a"]],
      }) +
      flaeche(wiese, "url(#wiese)") +
      wald(z, wiese, -20, 230, 7, 170, 250, { fichten: N, laub: NL }) +
      wald(z, wiese, 980, 1230, 7, 170, 250, { fichten: N, laub: NL }) +
      gras(z, wiese, 780, 110, "#17332f", "#6f9478") +
      `<circle cx="300" cy="430" r="170" fill="url(#zeltlicht)"/><circle cx="800" cy="430" r="160" fill="url(#zeltlicht)"/>` +
      zelt(270, 478, 124, nachtzelt[0], "#d5483c") +
      zelt(790, 470, 110, nachtzelt[1]) +
      `<path d="M452 466V320M746 466V316" stroke="#5c4322" stroke-width="6" stroke-linecap="round"/><path d="M452 324Q600 384 746 320" fill="none" stroke="#3a2c1e" stroke-width="2"/>` +
      [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92]
        .map((t) => {
          const x = 452 + 294 * t;
          const y = (1 - t) ** 2 * 324 + 2 * (1 - t) * t * 384 + t * t * 320;
          return `<circle cx="${r1(x)}" cy="${r1(y + 9)}" r="22" fill="url(#lampe)"/><circle cx="${r1(x)}" cy="${r1(y + 9)}" r="5" fill="#fff1b8"/>`;
        })
        .join("") +
      `<ellipse cx="600" cy="610" rx="430" ry="120" fill="url(#glut)"/>` +
      sitzstamm(352, 596, 180) +
      sitzstamm(716, 600, 180) +
      sitzend(
        366,
        584,
        F,
        1,
        "sitzenGitarre",
        K("#6a7f3c", 1, "braun", "kurz", { tuch: "#f2c14e" }),
        {
          vorKoerper: (h) =>
            `<g transform="translate(${r1(h[0] - 14)} ${r1(h[1] + 2)}) rotate(24)"><path d="M22 0h62" stroke="#6e4626" stroke-width="7" stroke-linecap="round"/><path d="M24-12q-12-10-22-2q-14-10-26 2q-8 12 0 24q12 12 26 2q10 8 22-2q8-12 0-24z" fill="#d28b4c"/><circle cx="6" r="7" fill="#4a2f1a"/></g>`,
        },
      ) +
      sitzend(
        474,
        586,
        F * 0.94,
        1,
        "sitzenStock",
        K("#d5483c", 0, "dunkel", "zopf"),
        { vorne: (h, s, r) => DING.stockbrot(h, s, r, [566, 540]) },
      ) +
      lagerfeuer(600, 600, 1.45) +
      sitzend(
        738,
        590,
        F * 0.94,
        -1,
        "sitzenStock",
        K("#f2b53c", 2, "schwarz", "locken"),
        { vorne: (h, s, r) => DING.stockbrot(h, s, r, [636, 540]) },
      ) +
      sitzend(
        850,
        590,
        F,
        -1,
        "sitzenErzaehlen",
        K("#4f9fc4", 0, "rot", "lang"),
      ) +
      mensch(980, 640, F, -1, "halten", K("#b84a7a", 1, "braun", "dutt"), {
        vorne: DING.tasse,
      }) +
      `<path d="${funken}" stroke="#ffc85c" stroke-width="4" stroke-linecap="round" opacity=".9"/>`,
    landDefs(L) +
      schein("mond", "#f7efd0", 0.5) +
      schein("zeltlicht", "#ffd07a", 0.42) +
      schein("lampe", "#ffe9a0", 0.8) +
      schein("glut", "#ffab4a", 0.62),
    true,
  );
}
