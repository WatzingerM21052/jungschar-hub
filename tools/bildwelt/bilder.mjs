// Bildwelt des Jungschar-Hubs als eigene SVG-Serie (Phase 4, Art Direction in
// docs/design/art-direction.md). Erzeugt Aktions-Titelbilder,
// Abzeichen, Album-Cover, Fundstücke, Vignetten (auch für Leerzustände) und
// die Szene „Kirchweg“ (D2, Designbild §4).
//
// Aufruf aus dem Repo-Wurzelordner:  node tools/bildwelt/bilder.mjs
// Die Dateien landen unter apps/web/static/bilder/. Alles ist eigene Grafik,
// ohne Personen, Schrift oder fremde Vorlagen. Gleicher Aufruf, gleiche Bilder
// (fester Zufallsstart je Bild).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ziel = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "apps",
  "web",
  "static",
  "bilder",
);

/* ── Farben (Art Direction §3) ─────────────────────────────────────────── */
const F = {
  himmel: ["#e6f4f5", "#f3f7f6", "#fbf3e0"],
  fern: ["#cfe6e6", "#a9cfd1"],
  mitte: ["#7fb5ad", "#4f928c", "#2f6f6a"],
  nah: ["#1f5a58", "#0b4a50"],
  wiese: ["#d9e4b0", "#b9d6a8", "#9cc48c", "#7fae72", "#5f9458"],
  sand: ["#f1e7d2", "#e3d2ae", "#cdb07a"],
  erde: ["#a17d49", "#7f5f33", "#6e5226", "#4d3a1c"],
  gelb: "#fdc638",
  glut: "#d9952f",
  rot: "#b8312f",
  schnee: ["#fbfdfc", "#eaf4f4", "#d3ecee"],
};

/* ── Werkzeug ──────────────────────────────────────────────────────────── */
function zufall(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r = (n) => Math.round(n * 10) / 10;
let zaehler = 0;
/** Senkrechter Verlauf, gibt [defs, fill] zurück. */
function verlauf(oben, unten, mitte) {
  const id = "v" + zaehler++;
  const stopps = mitte
    ? `<stop offset="0" stop-color="${oben}"/><stop offset=".55" stop-color="${mitte}"/><stop offset="1" stop-color="${unten}"/>`
    : `<stop offset="0" stop-color="${oben}"/><stop offset="1" stop-color="${unten}"/>`;
  return [
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stopps}</linearGradient>`,
    `url(#${id})`,
  ];
}
function schein(farbe, staerke = 0.5) {
  const id = "g" + zaehler++;
  return [
    `<radialGradient id="${id}"><stop offset="0" stop-color="${farbe}" stop-opacity="${staerke}"/><stop offset="1" stop-color="${farbe}" stop-opacity="0"/></radialGradient>`,
    `url(#${id})`,
  ];
}
/** Wellige Höhenlinie über die Breite w. */
const linie = (w, basis, wellen) => (x) =>
  basis +
  wellen.reduce(
    (s, [amp, k, ph]) => s + amp * Math.sin((2 * Math.PI * k * x) / w + ph),
    0,
  );
function flaeche(w, h, f, fill) {
  let d = `M0 ${h}L0 ${r(f(0))}`;
  for (let x = 12; x <= w; x += 12) d += `L${x} ${r(f(Math.min(x, w)))}`;
  return `<path d="${d}L${w} ${h}Z" fill="${fill}"/>`;
}
function fichte(x, y, h, farbe, schnee) {
  const w = h * 0.42;
  const s = (f, b) =>
    `M${r(x)} ${r(y - h * f)}L${r(x + w * b)} ${r(y - h * (f - 0.42))}L${r(x - w * b)} ${r(y - h * (f - 0.42))}Z`;
  let aus = `<path d="${s(1, 0.55)}${s(0.74, 0.78)}${s(0.46, 1)}M${r(x - h * 0.035)} ${r(y - h * 0.06)}h${r(h * 0.07)}v${r(h * 0.08)}h${r(-h * 0.07)}z" fill="${farbe}"/>`;
  if (schnee) {
    const k = (f, b) =>
      `M${r(x)} ${r(y - h * f)}L${r(x + w * b * 0.5)} ${r(y - h * (f - 0.2))}Q${r(x)} ${r(y - h * (f - 0.13))} ${r(x - w * b * 0.5)} ${r(y - h * (f - 0.2))}Z`;
    aus += `<path d="${k(1, 0.55)}${k(0.74, 0.78)}${k(0.46, 1)}" fill="${schnee}"/>`;
  }
  return aus;
}
function laubbaum(x, y, h, farbe, licht, stamm = F.erde[2]) {
  const rx = h * 0.34;
  const ry = h * 0.4;
  return (
    `<rect x="${r(x - h * 0.035)}" y="${r(y - h * 0.4)}" width="${r(h * 0.07)}" height="${r(h * 0.42)}" fill="${stamm}"/>` +
    `<ellipse cx="${r(x)}" cy="${r(y - h * 0.62)}" rx="${r(rx)}" ry="${r(ry)}" fill="${farbe}"/>` +
    `<ellipse cx="${r(x - rx * 0.28)}" cy="${r(y - h * 0.72)}" rx="${r(rx * 0.6)}" ry="${r(ry * 0.55)}" fill="${licht}" opacity=".55"/>`
  );
}
function wolke(x, y, s, deck = 0.9) {
  const e = (dx, dy, rx, ry) =>
    `<ellipse cx="${r(x + dx * s)}" cy="${r(y + dy * s)}" rx="${r(rx * s)}" ry="${r(ry * s)}"/>`;
  return `<g fill="#fbfdfc" opacity="${deck}">${e(-58, 6, 46, 20)}${e(-14, -8, 44, 30)}${e(34, -2, 40, 24)}${e(74, 8, 34, 16)}<rect x="${r(x - 100 * s)}" y="${r(y + 6 * s)}" width="${r(204 * s)}" height="${r(20 * s)}" rx="${r(10 * s)}"/></g>`;
}
const vogel = (x, y, s, farbe = F.mitte[1]) =>
  `<path d="M${r(x - 9 * s)} ${r(y)}q${r(4.5 * s)} ${r(-6 * s)} ${r(9 * s)} 0q${r(4.5 * s)} ${r(-6 * s)} ${r(9 * s)} 0" fill="none" stroke="${farbe}" stroke-width="${r(1.8 * s)}" stroke-linecap="round"/>`;
const schatten = (x, y, rx, ry, farbe = F.wiese[4], deck = 0.45) =>
  `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(rx)}" ry="${r(ry)}" fill="${farbe}" opacity="${deck}"/>`;

/**
 * Firstzelt mit Wimpel (Art Direction §5.1). (x, y) = vordere Mitte am Boden, s = Größe.
 * Für Vignetten (D2): `hoch` streckt das Zelt senkrecht (steileres Dach), `heringe`
 * setzt Pflöcke an die Seilenden, `seil` gibt die Seilstärke vor, `mitSchatten: false`
 * überlässt den Schatten der Bodeninsel. Ohne Optionen bleibt das Zelt wie bisher.
 */
function zelt(
  x,
  y,
  s = 1,
  {
    wimpel = true,
    stoff = F.sand[0],
    seite = "#dccba2",
    boden = F.wiese[4],
    hoch = 1,
    heringe = false,
    seil,
    mitSchatten = true,
  } = {},
) {
  const p = (dx, dy) => `${r(x + dx * s)} ${r(y + dy * s * hoch)}`;
  return (
    (mitSchatten
      ? schatten(x + 52 * s, y + 3 * s, 96 * s, 9 * s, boden, 0.5)
      : "") +
    `<path d="M${p(0, -76)}L${p(70, -66)}L${p(112, -5)}L${p(50, 0)}Z" fill="${seite}"/>` +
    `<path d="M${p(-50, 0)}L${p(0, -76)}L${p(50, 0)}Z" fill="${stoff}"/>` +
    `<path d="M${p(-17, 0)}L${p(0, -48)}L${p(17, 0)}Z" fill="${F.nah[1]}"/>` +
    `<path d="M${p(0, -48)}L${p(17, 0)}L${p(27, 0)}L${p(5, -50)}Z" fill="${F.sand[1]}"/>` +
    `<path d="M${p(-50, 0)}L${p(-67, 5)}M${p(112, -5)}L${p(127, 2)}" stroke="${F.sand[2]}" stroke-width="${seil ?? r(1.6 * s)}" stroke-linecap="round"/>` +
    (heringe
      ? `<path d="M${p(-67, 2)}L${p(-67, 9)}M${p(127, -1)}L${p(127, 6)}" stroke="${F.erde[1]}" stroke-width="2.4" stroke-linecap="round"/>`
      : "") +
    (wimpel
      ? `<path d="M${p(0, -76)}L${p(0, -104)}" stroke="${F.erde[1]}" stroke-width="${r(2.6 * s)}" stroke-linecap="round"/><path d="M${p(0, -104)}L${p(28, -96.5)}L${p(0, -89)}Z" fill="${F.gelb}"/>`
      : "")
  );
}
/**
 * Wegweiser mit zwei Brettern ohne Schrift (§5.2). Für Vignetten (D2): `bretter`
 * färbt die beiden Bretter, `fein` ergänzt Kappe, Lichtkante am Pfosten,
 * Schattenkante unter den Brettern und je einen Nagel.
 */
function wegweiser(
  x,
  y,
  s = 1,
  boden = F.wiese[4],
  { bretter = [F.sand[2], "#b8975c"], fein = false, mitSchatten = true } = {},
) {
  const p = (dx, dy) => `${r(x + dx * s)} ${r(y + dy * s)}`;
  const nagel = (dx, dy) =>
    `<circle cx="${r(x + dx * s)}" cy="${r(y + dy * s)}" r="${r(1.4 * s)}" fill="${F.erde[3]}"/>`;
  return (
    (mitSchatten
      ? schatten(x + 14 * s, y + 1 * s, 24 * s, 4 * s, boden, 0.5)
      : "") +
    `<rect x="${r(x - 3.5 * s)}" y="${r(y - 78 * s)}" width="${r(7 * s)}" height="${r(79 * s)}" rx="${r(2 * s)}" fill="${F.erde[1]}"/>` +
    (fein
      ? `<rect x="${r(x - 3.5 * s)}" y="${r(y - 78 * s)}" width="${r(2.5 * s)}" height="${r(79 * s)}" rx="${r(1.2 * s)}" fill="${F.erde[0]}"/>` +
        `<path d="M${p(-5, -78)}L${p(5, -78)}L${p(3.5, -83)}L${p(-3.5, -83)}Z" fill="${F.erde[2]}"/>`
      : "") +
    `<path d="M${p(-6, -74)}L${p(34, -74)}L${p(44, -65.5)}L${p(34, -57)}L${p(-6, -57)}Z" fill="${bretter[0]}"/>` +
    `<path d="M${p(6, -50)}L${p(-30, -50)}L${p(-40, -42)}L${p(-30, -34)}L${p(6, -34)}Z" fill="${bretter[1]}"/>` +
    (fein
      ? `<path d="M${p(-6, -61)}L${p(39.2, -61)}L${p(34, -57)}L${p(-6, -57)}ZM${p(6, -38)}L${p(-35, -38)}L${p(-30, -34)}L${p(6, -34)}Z" fill="${F.sand[2]}"/>` +
        nagel(0, -65.5) +
        nagel(0, -42)
      : "")
  );
}
/**
 * Kleines Lagerfeuer im Steinring (§5.3). Für Vignetten (D2): `steine` und
 * `scheite` (2 = zwei gekreuzte Scheite als Flächen statt dicker Striche),
 * `lichthof` (Radius des Scheins vor `s`), `rauch: 'kurz'` (nur der untere Bogen),
 * `rauchFarbe` und `rauchStaerke`.
 */
function feuer(
  x,
  y,
  s = 1,
  defs,
  {
    rauch = true,
    rauchFarbe = F.himmel[1],
    rauchStaerke,
    steine = 9,
    scheite = 3,
    lichthof = 62,
  } = {},
) {
  const [d, glut] = schein(F.gelb, 0.5);
  defs.push(d);
  let ring = "";
  for (let i = 0; i < steine; i++) {
    const w = (i / steine) * Math.PI * 2;
    ring += `<ellipse cx="${r(x + Math.cos(w) * 24 * s)}" cy="${r(y + Math.sin(w) * 8 * s)}" rx="${r((6 + (i % 3)) * s)}" ry="${r((4 + (i % 2)) * s)}" fill="${i % 2 ? F.sand[1] : F.sand[2]}"/>`;
  }
  const p = (dx, dy) => `${r(x + dx * s)} ${r(y + dy * s)}`;
  const c = (...z) => z.map((v) => r(v * s)).join(" ");
  const scheit = (grad, farbe, ende) =>
    `<g transform="rotate(${grad} ${r(x)} ${r(y - 6 * s)})"><rect x="${r(x - 22 * s)}" y="${r(y - 10 * s)}" width="${r(44 * s)}" height="${r(8 * s)}" rx="${r(4 * s)}" fill="${farbe}"/><circle cx="${r(x + ende * 18 * s)}" cy="${r(y - 6 * s)}" r="${r(2.6 * s)}" fill="${F.erde[0]}"/></g>`;
  return (
    `<circle cx="${r(x)}" cy="${r(y - 14 * s)}" r="${r(lichthof * s)}" fill="${glut}"/>` +
    ring +
    (scheite === 2
      ? scheit(-20, F.erde[1], 1) + scheit(20, F.erde[2], -1)
      : `<path d="M${p(-19, -2)}l${c(34, -9)}M${p(19, -2)}l${c(-34, -9)}M${p(-4, 2)}l${c(8, -14)}" stroke="${F.erde[2]}" stroke-width="${r(5.5 * s)}" stroke-linecap="round"/>`) +
    `<path d="M${p(0, -44)}c${c(13, 12, 15, 22, 9, 31)}c${c(-4, 6, -14, 6, -18, 0)}c${c(-6, -9, -2, -17, 4, -22)}c${c(1, 5, 3, 7, 5, 7)}c${c(2, -5, 2, -10, 0, -16)}z" fill="${F.gelb}"/>` +
    `<path d="M${p(1, -26)}c${c(6, 6, 6, 11, 3, 14)}c${c(-2, 3, -7, 3, -9, 0)}c${c(-2, -4, 0, -8, 6, -14)}z" fill="${F.glut}"/>` +
    (rauch
      ? `<path d="M${p(2, -50)}c${c(-8, -12, 7, -18, 1, -32)}${rauch === "kurz" ? "" : `c${c(-3, -8, 4, -13, 3, -20)}`}" fill="none" stroke="${rauchFarbe}" stroke-width="${rauchStaerke ?? r(3 * s)}" stroke-linecap="round" opacity=".6"/>`
      : "")
  );
}
function gras(w, f, z, farbe = F.wiese[4], von = 0, bis = w) {
  let d = "";
  for (let x = von + 10; x < bis; x += 20 + z() * 44) {
    const y = f(x) + 3;
    const g = 7 + z() * 8;
    d += `M${r(x - g * 0.5)} ${r(y)}q${r(g * 0.1)} ${r(-g * 0.8)} ${r(-g * 0.3)} ${r(-g)}M${r(x)} ${r(y)}v${r(-g * 1.25)}M${r(x + g * 0.5)} ${r(y)}q${r(-g * 0.1)} ${r(-g * 0.8)} ${r(g * 0.35)} ${r(-g)}`;
  }
  return `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="2" stroke-linecap="round"/>`;
}
/** Stern mit n Zacken. */
function stern(x, y, aussen, innen, n = 5, drehung = -Math.PI / 2) {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 ? innen : aussen;
    const w = drehung + (i * Math.PI) / n;
    d += `${i ? "L" : "M"}${r(x + Math.cos(w) * rad)} ${r(y + Math.sin(w) * rad)}`;
  }
  return d + "Z";
}

/* ── Vignetten-Bausteine (D2, Designbild §4.2) ─────────────────────────────
 * Raster 160 × 160, Motiv rund 100 breit, Standlinie y = 132, Licht von links
 * oben (linke Fläche hell, rechte eine Stufe dunkler). Die Motive sind im
 * Vignetten-Raster gezeichnet (Fuß bei 80/132); `setzen()` stellt sie in
 * Szenen an eine andere Stelle und Größe.
 */
const setzen = (x, y, s, inhalt) =>
  x === 80 && y === 132 && s === 1
    ? inhalt
    : `<g transform="translate(${r(x - 80 * s)} ${r(y - 132 * s)}) scale(${s})">${inhalt}</g>`;

/**
 * Bodeninsel unter einer Vignette: Wiese draußen, Sand drinnen, mit
 * Schattenfleck nach rechts versetzt (`fleck` = Mitte, `breite` = Halbachse, 0 = ohne).
 */
function bodeninsel(
  art = "wiese",
  { fleck = 90, breite = 30, halme = art === "wiese" } = {},
) {
  const [grund, dunkel, rx, ry] =
    art === "sand"
      ? [F.sand[0], F.sand[1], 56, 10]
      : [F.wiese[1], F.wiese[2], 62, 11];
  return (
    `<ellipse cx="80" cy="132" rx="${rx}" ry="${ry}" fill="${grund}"/>` +
    (breite
      ? `<ellipse cx="${fleck}" cy="131.5" rx="${breite}" ry="${r(ry * 0.5)}" fill="${dunkel}"/>`
      : "") +
    (halme
      ? `<path d="M30 140l3-9 3 9zM112 142l3-10 3 10zM126 139l2-7 2 7z" fill="${F.wiese[3]}"/>`
      : "")
  );
}

/** Hülle einer Vignette: 160 × 160, freigestellt, ohne Hintergrund und ohne Titel (Dekoration, `alt=""`). */
function vignette(name, inhalt, defs = []) {
  schreiben(`vignetten/${name}.svg`, svg(160, 160, defs, inhalt));
}

/** V4 Leuchter: Messingfuß mit Knauf und Tropfteller, helle Kerze, Flamme mit Lichthof. */
function leuchter(x = 80, y = 132, s = 1) {
  return setzen(
    x,
    y,
    s,
    `<circle cx="80" cy="33" r="22" fill="${F.gelb}" opacity=".16"/>` +
      `<path d="M58 130q22 6 44 0l-6-10q-16 4-32 0z" fill="${F.erde[0]}"/><path d="M58 130q6 1.6 12 2.4l2-12.6q-4-.4-8-1.3z" fill="${F.sand[2]}"/>` +
      `<path d="M64 120q16 4 32 0l-6-8q-10 2-20 0z" fill="${F.sand[2]}"/>` +
      `<rect x="76" y="86" width="8" height="28" fill="${F.erde[0]}"/><rect x="76" y="86" width="3" height="28" fill="${F.sand[2]}"/>` +
      `<ellipse cx="80" cy="101" rx="9" ry="5" fill="${F.sand[2]}"/><path d="M71 101q9 8 18 0q-2 5-9 5t-9-5z" fill="${F.erde[0]}"/>` +
      `<path d="M62 82h36q-2 8-18 8t-18-8z" fill="${F.erde[0]}"/><ellipse cx="80" cy="82" rx="18" ry="4" fill="${F.sand[2]}"/>` +
      `<rect x="72" y="46" width="16" height="36" fill="${F.himmel[2]}"/><rect x="83" y="46" width="5" height="36" fill="${F.sand[0]}"/><ellipse cx="80" cy="46" rx="8" ry="2.5" fill="${F.sand[0]}"/>` +
      `<rect x="79.3" y="40" width="1.4" height="6" rx=".7" fill="${F.erde[3]}"/>` +
      `<path d="M80 21c6 8 7 14 0 19-7-5-6-11 0-19z" fill="${F.gelb}"/><path d="M80 30c3 4 3 7 0 9-3-2-3-5 0-9z" fill="${F.himmel[2]}"/>`,
  );
}

/** V5 Weihrauchfass: Schale mit Fuß, durchbrochener Deckel (Glut schimmert durch), drei Ketten zu einem Ring, zwei Rauchfäden. */
function weihrauchfass(x = 80, y = 132, s = 1) {
  return setzen(
    x,
    y,
    s,
    `<path d="M66 72c-10-8-2-18-10-28M94 72c10-8 2-18 10-28" fill="none" stroke="${F.fern[1]}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M80 27L61 90M80 27v30M80 27l19 63" fill="none" stroke="${F.erde[0]}" stroke-width="1.4" stroke-linecap="round"/>` +
      `<circle cx="80" cy="22" r="5" fill="none" stroke="${F.erde[0]}" stroke-width="2"/>` +
      `<path d="M60 88q2-22 20-26q18 4 20 26z" fill="${F.sand[2]}"/><path d="M80 62q18 4 20 26H88q2-18-8-26z" fill="${F.erde[0]}"/>` +
      `<circle cx="80" cy="60" r="3.5" fill="${F.erde[0]}"/>` +
      `<path d="M67.8 80a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0M77.8 75a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0M87.8 80a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0" fill="${F.gelb}"/>` +
      `<path d="M58 92h44q-2 24-22 26q-20-2-22-26z" fill="${F.erde[0]}"/><path d="M58 92h14q-2 20 8 26q-20-2-22-26z" fill="${F.sand[2]}"/>` +
      `<rect x="56" y="88" width="48" height="6" rx="3" fill="${F.erde[2]}"/>` +
      `<path d="M72 118h16l6 10H66z" fill="${F.erde[1]}"/><path d="M72 118h5l-3 10h-8z" fill="${F.erde[0]}"/>`,
  );
}

/** V6 Altarglocke: Glocke mit Holzgriff und Klöppel, je Seite zwei kräftige gelbe Klangbögen (auch bei 64 px sichtbar). */
function altarglocke(x = 80, y = 132, s = 1) {
  return setzen(
    x,
    y,
    s,
    // Klangbögen als Flächen (Sicheln), damit sie kräftig sind und trotzdem keine Linie über 3 Einheiten.
    `<path d="M114 81q12 16 0 32q4 1 5-1q10-15 0-30q-1-2-5-1zM46 81q-12 16 0 32q-4 1-5-1q-10-15 0-30q1-2 5-1zM126 72q17 25 0 50q4 1 5-1q15-24 0-48q-1-2-5-1zM34 72q-17 25 0 50q-4 1-5-1q-15-24 0-48q1-2 5-1z" fill="${F.gelb}"/>` +
      `<circle cx="80" cy="123" r="4.5" fill="${F.erde[2]}"/>` +
      `<rect x="76" y="36" width="8" height="32" rx="4" fill="${F.erde[1]}"/><rect x="76" y="36" width="3" height="32" rx="1.5" fill="${F.erde[0]}"/>` +
      `<rect x="73" y="63" width="14" height="6" rx="2" fill="${F.erde[2]}"/>` +
      `<path d="M80 68c18 2 20 24 26 44H54c6-20 8-42 26-44z" fill="${F.sand[2]}"/><path d="M80 68c18 2 20 24 26 44H90c-2-20-2-36-10-44z" fill="${F.erde[0]}"/>` +
      `<path d="M68 80c-3 10-5 20-7 28" fill="none" stroke="${F.sand[0]}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M53 111q27 9 54 0v5q-27 10-54 0z" fill="${F.erde[1]}"/>`,
  );
}

/** V7 Vortragekreuz: schlichtes Kreuz auf einem Stab mit Ständer, gelber Punkt in der Mitte. */
function vortragekreuz(x = 80, y = 132, s = 1) {
  return setzen(
    x,
    y,
    s,
    `<path d="M66 132h28l-6-12H72z" fill="${F.erde[2]}"/><path d="M66 132h8l2-12h-4z" fill="${F.erde[1]}"/><rect x="70" y="116" width="20" height="5" rx="2" fill="${F.erde[1]}"/>` +
      `<rect x="77.5" y="62" width="5" height="56" fill="${F.erde[1]}"/><rect x="77.5" y="62" width="2" height="56" fill="${F.erde[0]}"/>` +
      `<ellipse cx="80" cy="64" rx="7" ry="4" fill="${F.erde[0]}"/>` +
      `<rect x="74" y="14" width="12" height="50" rx="2" fill="${F.sand[2]}"/><rect x="80" y="14" width="6" height="50" rx="2" fill="${F.erde[0]}"/>` +
      `<rect x="58" y="26" width="44" height="12" rx="2" fill="${F.sand[2]}"/><rect x="58" y="32" width="44" height="6" rx="2" fill="${F.erde[0]}"/>` +
      `<rect x="74" y="26" width="6" height="6" fill="${F.sand[2]}"/>` +
      `<circle cx="80" cy="32" r="5" fill="${F.gelb}"/>`,
  );
}

/** V8 Gewand: helles Gewand an einer Hakenleiste, dunkler Halsausschnitt, Kordel. */
function gewand(x = 80, y = 132, s = 1) {
  return setzen(
    x,
    y,
    s,
    `<rect x="30" y="28" width="100" height="9" rx="3" fill="${F.erde[1]}"/><rect x="30" y="28" width="100" height="3" rx="1.5" fill="${F.erde[0]}"/>` +
      `<path d="M47 32.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M77 32.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M107 32.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0" fill="${F.erde[2]}"/>` +
      `<path d="M80 35v11" stroke="${F.erde[2]}" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M80 46c-10 0-18 4-26 10L40 92l12 6 6-20-6 48q28 8 56 0l-6-48 6 20 12-6-14-36c-8-6-16-10-26-10z" fill="${F.himmel[2]}"/>` +
      `<path d="M80 46c10 0 18 4 26 10l14 36-12 6-6-20 6 48q-10 3-20 4.5l2-70z" fill="${F.sand[0]}"/>` +
      `<path d="M72 47q8 11 16 0q-8-3-16 0z" fill="${F.nah[1]}"/>` +
      `<path d="M67.4 96h1.4l-3.9 31h-1.4zM79.3 96h1.4v35h-1.4z" fill="${F.sand[1]}"/>` +
      `<path d="M57 86q23 8 46 0" fill="none" stroke="${F.erde[0]}" stroke-width="3" stroke-linecap="round"/><path d="M73 91v15M77 92v20" stroke="${F.erde[0]}" stroke-width="2" stroke-linecap="round"/>`,
  );
}

/**
 * V18 Kalenderblatt: Abreißkalender an einem Nagel auf einem Pfosten, der auf
 * der Insel steht. Bindung, Abrissreste darunter, leeres Blatt mit großem
 * Zahlenfeld und leeren Zeilen (ohne Schrift), gelbe Eselsohr-Ecke.
 */
function kalenderblatt(x = 80, y = 132, s = 1) {
  return setzen(
    x,
    y,
    s,
    `<rect x="76.5" y="24" width="7" height="109" rx="2" fill="${F.erde[1]}"/><rect x="76.5" y="24" width="2.5" height="109" rx="1.2" fill="${F.erde[0]}"/>` +
      `<path d="M75 24h10l-1.5-5h-7z" fill="${F.erde[2]}"/>` +
      `<path d="M80 31L60 44M80 31L100 44" fill="none" stroke="${F.erde[2]}" stroke-width="1.4" stroke-linecap="round"/>` +
      `<circle cx="80" cy="31" r="2.4" fill="${F.erde[3]}"/>` +
      `<rect x="54" y="44" width="52" height="76" rx="4" fill="${F.erde[1]}"/><rect x="54" y="44" width="5" height="76" rx="2.5" fill="${F.erde[0]}"/>` +
      `<rect x="59" y="62" width="42" height="54" rx="1.5" fill="${F.sand[1]}"/>` +
      `<path d="M59 63h42v34l-13 13H59z" fill="${F.himmel[2]}"/><path d="M93 63h8v34l-8 8z" fill="${F.sand[0]}"/>` +
      `<rect x="65" y="69" width="26" height="20" rx="3" fill="${F.sand[0]}"/>` +
      `<rect x="65" y="94" width="20" height="2" rx="1" fill="${F.sand[1]}"/><rect x="65" y="99" width="16" height="2" rx="1" fill="${F.sand[1]}"/><rect x="65" y="104" width="18" height="2" rx="1" fill="${F.sand[1]}"/>` +
      `<path d="M101 97l-13 13v-11.5q0-1.5 1.5-1.5z" fill="${F.gelb}"/>` +
      `<path d="M59 54h42v6l-3 2.5-3-2.5-3 2.5-3-2.5-3 2.5-3-2.5-3 2.5-3-2.5-3 2.5-3-2.5-3 2.5-3-2.5-3 2.5-3-2.5z" fill="${F.sand[0]}"/>` +
      `<path d="M59 54h42v2.5l-3 2-4-1.5-3 2.5-5-2-3 1.5-4-2-4 2.5-3-1.5-5 2-4-2.5-4 1.5z" fill="${F.sand[1]}"/>` +
      `<rect x="52" y="42" width="56" height="13" rx="3" fill="${F.nah[1]}"/>` +
      `<rect x="66" y="38" width="4" height="10" rx="2" fill="${F.sand[2]}"/><rect x="90" y="38" width="4" height="10" rx="2" fill="${F.sand[2]}"/>`,
  );
}

/**
 * V19–V21 Monatsblatt (D3, Designbild §9.2 „Bilder zeigen die Lage selbst“):
 * Wandkalender mit Bindung auf einem Ständer, Blatt mit Wochenraster (7 × 5
 * Felder, ohne Schrift und Zahlen). `lage`:
 * - `dran`: eine Wochenzeile gelb markiert (Gelb nur dort),
 * - `erledigt`: grüner Haken über derselben Woche,
 * - `leer`: nur das leere Raster.
 */
function monatsblatt(lage, x = 80, y = 132, s = 1) {
  const spalten = 7;
  const zeilen = 5;
  const links = 46;
  const oben = 60;
  const breite = 9.4;
  const hoehe = 11;
  const woche = 2;
  let raster = "";
  for (let z = 0; z < zeilen; z++)
    for (let sp = 0; sp < spalten; sp++) {
      // Die markierte Woche ist ein durchgehender gelber Balken, ohne Felder darauf.
      if (lage === "dran" && z === woche) continue;
      raster += `<rect x="${r(links + sp * breite + 0.8)}" y="${r(oben + z * hoehe + 1)}" width="${r(breite - 1.6)}" height="${r(hoehe - 2.4)}" rx="1.6" fill="${F.sand[1]}"/>`;
    }
  const band =
    lage === "dran"
      ? `<rect x="${links - 1}" y="${r(oben + woche * hoehe - 0.5)}" width="${r(spalten * breite + 2)}" height="${r(hoehe + 1)}" rx="3" fill="${F.gelb}"/>`
      : "";
  // Haken als Fläche (zwei gerundete Balken), mit hellem Rand vom Raster abgesetzt.
  const balken = (x1, y1, x2, y2, dicke, farbe) => {
    const laenge = Math.hypot(x2 - x1, y2 - y1) + dicke;
    const winkel = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    return `<rect x="${r(mx - laenge / 2)}" y="${r(my - dicke / 2)}" width="${r(laenge)}" height="${dicke}" rx="${dicke / 2}" fill="${farbe}" transform="rotate(${r(winkel)} ${r(mx)} ${r(my)})"/>`;
  };
  const hy = oben + woche * hoehe + 4;
  const haken =
    lage === "erledigt"
      ? [
          [15, F.himmel[2]],
          [9, F.wiese[4]],
        ]
          .map(
            ([d, f]) =>
              balken(59, hy, 72, hy + 13, d, f) +
              balken(72, hy + 13, 101, hy - 18, d, f),
          )
          .join("")
      : "";
  return setzen(
    x,
    y,
    s,
    // Ständer: zwei Füße auf der Insel.
    `<path d="M58 124l-6 10h7l5-10zM102 124l6 10h-7l-5-10z" fill="${F.erde[2]}"/>` +
      // Rückwand und Blatt.
      `<rect x="38" y="34" width="84" height="92" rx="5" fill="${F.erde[1]}"/><rect x="38" y="34" width="6" height="92" rx="3" fill="${F.erde[0]}"/>` +
      `<rect x="43" y="44" width="74" height="77" rx="2" fill="${F.himmel[2]}"/><rect x="109" y="44" width="8" height="77" rx="2" fill="${F.sand[0]}"/>` +
      // Kopf des Blatts (ohne Schrift).
      `<rect x="46" y="49" width="66" height="6" rx="3" fill="${F.sand[0]}"/>` +
      band +
      raster +
      haken +
      // Bindung mit zwei Ringen.
      `<rect x="36" y="30" width="88" height="14" rx="4" fill="${F.nah[1]}"/>` +
      `<rect x="56" y="25" width="5" height="12" rx="2.5" fill="${F.sand[2]}"/><rect x="99" y="25" width="5" height="12" rx="2.5" fill="${F.sand[2]}"/>`,
  );
}

/**
 * Kleine Dorfkirche: Turm mit Kupferhelm vor dem Giebel, Satteldach, ein
 * gelbes Fenster. `blass` färbt alles in einem Ton (Silhouette für Szenen),
 * nur die Fenster bleiben gelb.
 */
function kirche(x = 80, y = 132, s = 1, { blass } = {}) {
  const t = (farbe) => blass ?? farbe;
  return setzen(
    x,
    y,
    s,
    `<path d="M104 132V99L134 95V128Z" fill="${t(F.sand[1])}"/>` +
      `<path d="M76 72L106 68L137 95.5L106 100Z" fill="${t(F.mitte[2])}"/>` +
      `<path d="M48 132V99L76 73L104 99V132Z" fill="${t(F.sand[0])}"/>` +
      `<path d="M44.5 100.5L76 70.5L107.5 100.5L104 101L76 75L48 101Z" fill="${t(F.mitte[1])}"/>` +
      `<path d="M85 132V60L91 58.5V132Z" fill="${t(F.sand[1])}"/>` +
      `<rect x="63" y="60" width="22" height="72" fill="${t(F.himmel[2])}"/>` +
      `<path d="M61 61L74 27L87 61Z" fill="${t(F.mitte[1])}"/><path d="M74 27L87 61L93 59.5Z" fill="${t(F.mitte[2])}"/>` +
      `<rect x="73.2" y="14" width="1.6" height="14" rx=".8" fill="${t(F.nah[1])}"/><rect x="70" y="17.5" width="8" height="1.6" rx=".8" fill="${t(F.nah[1])}"/>` +
      (blass
        ? ""
        : `<path d="M69 132v-12a5 5 0 0 1 10 0v12zM71 80v-6a3 3 0 0 1 6 0v6z" fill="${F.nah[1]}"/>`) +
      `<path d="M115 121v-10a3 3 0 0 1 6 -.8v10z" fill="${F.gelb}"/>`,
  );
}

function svg(w, h, defs, inhalt, extra = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${extra}>${defs.length ? `<defs>${defs.join("")}</defs>` : ""}${inhalt}</svg>\n`;
}
function schreiben(pfad, text) {
  const datei = join(ziel, pfad);
  mkdirSync(dirname(datei), { recursive: true });
  writeFileSync(datei, text);
}

/** Gemeinsamer Hintergrund einer Szene: Himmel, zwei ferne Hügel, Waldkamm. Gibt Teile und Höhenlinien zurück. */
function landschaft(w, h, seed, { winter = false, horizont = 0.42 } = {}) {
  const z = zufall(seed);
  const defs = [];
  const [dh, himmel] = winter
    ? verlauf("#d3ecee", "#f3f7f6", "#e6f4f5")
    : verlauf(F.himmel[0], F.himmel[2], F.himmel[1]);
  defs.push(dh);
  const H = h * horizont;
  const fern1 = linie(w, H - h * 0.1, [
    [h * 0.035, 1.3, z() * 6],
    [h * 0.02, 3.1, z() * 6],
  ]);
  const fern2 = linie(w, H - h * 0.02, [
    [h * 0.035, 1.7, z() * 6],
    [h * 0.016, 4.3, z() * 6],
  ]);
  const kamm = linie(w, H + h * 0.07, [
    [h * 0.03, 1.1, z() * 6],
    [h * 0.014, 3.7, z() * 6],
  ]);
  const [d1, f1] = winter
    ? verlauf("#dcefef", "#cfe6e6")
    : verlauf(F.fern[0], "#bddbdc");
  const [d2, f2] = winter
    ? verlauf("#c3e0e2", "#b4d6d8")
    : verlauf(F.fern[1], "#93c2c1");
  const [d3, f3] = winter
    ? verlauf("#a9cfd1", "#9cc6c6")
    : verlauf(F.mitte[0], "#6aa69c");
  defs.push(d1, d2, d3);
  let baeume = "";
  for (let x = 8; x < w; x += 12 + z() * 22) {
    if (Math.sin((2 * Math.PI * 2.3 * x) / w + seed) < -0.3) continue;
    baeume += fichte(
      x,
      kamm(x) + 4,
      h * (0.035 + z() * 0.03),
      winter ? "#7fb5ad" : z() < 0.5 ? F.mitte[1] : "#5c9d94",
      winter ? F.schnee[1] : null,
    );
  }
  const teile =
    `<rect width="${w}" height="${h}" fill="${himmel}"/>` +
    flaeche(w, h, fern1, f1) +
    flaeche(w, h, fern2, f2) +
    baeume +
    flaeche(w, h, kamm, f3);
  return { defs, teile, z, kamm, H };
}

/* ── Aktions-Titelbilder (3:2) ─────────────────────────────────────────── */
{
  const w = 1200;
  const h = 800;

  // Jungscharlager: drei Zelte am Waldrand, Feuer vorn.
  {
    const { defs, teile, z, H } = landschaft(w, h, 11);
    const hang = linie(w, H + 120, [
      [26, 1.4, 0.7],
      [10, 3.3, 2],
    ]);
    const wiese = linie(w, H + 215, [
      [18, 1.2, 2.1],
      [7, 3.9, 0.4],
    ]);
    const vorn = linie(w, h - 86, [
      [12, 2.2, 1.2],
      [5, 5.3, 0],
    ]);
    const [dh, fh] = verlauf("#8fc09a", "#a6cc9c");
    const [dw, fw] = verlauf("#c3dcae", F.wiese[2]);
    const [dv, fv] = verlauf(F.wiese[3], "#6c9f63");
    defs.push(dh, dw, dv);
    let wald = "";
    const b = [];
    for (let x = 20; x < w; x += 30 + z() * 40) {
      if (x > 380 && x < 820 && z() < 0.75) continue;
      b.push({
        x,
        y: hang(x) + 10 + z() * 26,
        h: 90 + z() * 80,
        laub: z() < 0.25,
        t: z(),
      });
    }
    b.sort((p, q) => p.y - q.y);
    for (const t of b)
      wald += t.laub
        ? laubbaum(t.x, t.y, t.h * 0.8, "#3f8478", "#6aa69c")
        : fichte(t.x, t.y, t.h, t.t < 0.5 ? F.mitte[2] : F.nah[0]);
    const inhalt =
      teile +
      wolke(250, 110, 1.1, 0.85) +
      wolke(900, 80, 0.8, 0.8) +
      vogel(620, 150, 1.4) +
      vogel(660, 172, 1) +
      flaeche(w, h, hang, fh) +
      wald +
      flaeche(w, h, wiese, fw) +
      zelt(330, 560, 1.15, { wimpel: false }) +
      zelt(820, 548, 1.05, { wimpel: false }) +
      zelt(560, 610, 1.7) +
      feuer(420, 690, 1.6, defs) +
      flaeche(w, h, vorn, fv) +
      gras(w, vorn, z);
    schreiben("aktionen/lager-2027.svg", svg(w, h, defs, inhalt));
  }

  // Herbstausflug Tierpark: Weggabelung mit Wegweiser, Zaun, ein Reh am Waldrand, Herbstlaub.
  {
    const { defs, teile, z, H } = landschaft(w, h, 23);
    const hang = linie(w, H + 110, [
      [22, 1.2, 2.4],
      [9, 3.1, 0.5],
    ]);
    const wiese = linie(w, H + 200, [
      [16, 1.5, 0.3],
      [6, 4.1, 1.8],
    ]);
    const vorn = linie(w, h - 80, [
      [11, 2.4, 0.2],
      [5, 5.1, 2],
    ]);
    const [dh, fh] = verlauf("#a8c79a", "#bcd3a0");
    const [dw, fw] = verlauf("#d3deaa", "#bfd49f");
    const [dv, fv] = verlauf("#8fb47a", "#789f68");
    const [dp, fp] = verlauf("#efe3c6", "#dcc79c");
    defs.push(dh, dw, dv, dp);
    let wald = "";
    const b = [];
    for (let x = 20; x < w; x += 34 + z() * 42) {
      if (x > 430 && x < 760) continue;
      b.push({
        x,
        y: hang(x) + 12 + z() * 30,
        h: 100 + z() * 80,
        laub: z() < 0.55,
        t: z(),
      });
    }
    b.sort((p, q) => p.y - q.y);
    const herbst = [
      [F.sand[2], "#e3d2ae"],
      ["#c79a4a", "#dcb86a"],
      [F.glut, "#e9b75c"],
      ["#3f8478", "#6aa69c"],
    ];
    for (const t of b) {
      const [c1, c2] = herbst[Math.floor(t.t * herbst.length)];
      wald += t.laub
        ? laubbaum(t.x, t.y, t.h * 0.82, c1, c2)
        : fichte(t.x, t.y, t.h, t.t < 0.5 ? F.mitte[2] : F.nah[0]);
    }
    // Weg: aus dem Vordergrund, gabelt sich nach links und rechts.
    const weg =
      `<path d="M520 ${h}C540 700 600 640 590 590C584 560 520 545 430 532L436 526C540 532 628 548 640 588C652 632 640 700 700 ${h}Z" fill="${fp}"/>` +
      `<path d="M612 596C640 566 720 548 830 538L832 544C740 552 664 574 640 604Z" fill="${fp}"/>`;
    // Zaun rechts.
    let zaun = "";
    for (let i = 0; i < 7; i++) {
      const x = 800 + i * 58;
      const y = wiese(x) + 60 + i * 3;
      zaun += `<rect x="${x - 4}" y="${r(y - 46)}" width="8" height="50" rx="2" fill="${F.erde[1]}"/>`;
      if (i < 6) {
        const y2 = wiese(x + 58) + 63 + i * 3;
        zaun += `<path d="M${x} ${r(y - 34)}L${x + 58} ${r(y2 - 34)}M${x} ${r(y - 16)}L${x + 58} ${r(y2 - 16)}" stroke="${F.erde[0]}" stroke-width="6" stroke-linecap="round"/>`;
      }
    }
    // Reh als kleine Silhouette am Waldrand.
    const rx = 300;
    const ry = hang(300) + 62;
    const reh =
      schatten(rx + 6, ry + 2, 34, 5) +
      `<g fill="${F.erde[1]}"><ellipse cx="${rx}" cy="${ry - 34}" rx="26" ry="13"/><path d="M${rx + 16} ${ry - 40}l14 -24l9 3l-8 26z"/><ellipse cx="${rx + 36}" cy="${ry - 66}" rx="10" ry="7"/><path d="M${rx + 30} ${ry - 72}l-3 -11l5 2l2 8zM${rx + 38} ${ry - 73}l3 -11l3 4l-1 8z"/><path d="M${rx - 18} ${ry - 28}l-3 28h5l4 -26zM${rx - 6} ${ry - 26}l1 26h5l1 -26zM${rx + 10} ${ry - 26}l-1 26h5l3 -26zM${rx + 20} ${ry - 30}l4 30h5l-3 -32z"/><ellipse cx="${rx - 26}" cy="${ry - 38}" rx="5" ry="6" fill="${F.sand[0]}"/></g>`;
    // Fallende Blätter.
    let laub = "";
    for (let i = 0; i < 16; i++) {
      const x = 60 + z() * (w - 120);
      const y = H + 60 + z() * 330;
      laub += `<ellipse cx="${r(x)}" cy="${r(y)}" rx="6" ry="3" transform="rotate(${Math.round(z() * 180)} ${r(x)} ${r(y)})" fill="${[F.glut, "#c79a4a", F.sand[2]][i % 3]}" opacity=".85"/>`;
    }
    const inhalt =
      teile +
      wolke(300, 120, 1, 0.85) +
      wolke(960, 90, 0.9, 0.8) +
      vogel(700, 150, 1.3) +
      flaeche(w, h, hang, fh) +
      wald +
      reh +
      flaeche(w, h, wiese, fw) +
      weg +
      zaun +
      wegweiser(600, 600, 1.9, "#789f68") +
      laub +
      flaeche(w, h, vorn, fv) +
      gras(w, vorn, z, "#5f8a52");
    schreiben("aktionen/herbstausflug.svg", svg(w, h, defs, inhalt));
  }

  // Sternsingen: Winterabend, großer Stern, Sternstab im Schnee, Fußspuren.
  {
    const { defs, teile, z, H } = landschaft(w, h, 37, { winter: true });
    const hang = linie(w, H + 120, [
      [24, 1.3, 1.1],
      [9, 3.4, 2.6],
    ]);
    const feld = linie(w, H + 220, [
      [16, 1.6, 0.4],
      [6, 4.4, 1.2],
    ]);
    const vorn = linie(w, h - 90, [
      [12, 2.1, 2.2],
      [5, 5.2, 0.6],
    ]);
    const [dh, fh] = verlauf("#e6f1f1", "#d8eaeb");
    const [df, ff] = verlauf("#f6fafa", "#e6f1f2");
    const [dv, fv] = verlauf("#fbfdfc", "#e3eff0");
    const [dg, glanz] = schein(F.gelb, 0.55);
    defs.push(dh, df, dv, dg);
    let wald = "";
    const b = [];
    for (let x = 20; x < w; x += 36 + z() * 48) {
      if (x > 470 && x < 760 && z() < 0.8) continue;
      b.push({ x, y: hang(x) + 14 + z() * 30, h: 100 + z() * 90, t: z() });
    }
    b.sort((p, q) => p.y - q.y);
    for (const t of b)
      wald += fichte(
        t.x,
        t.y,
        t.h,
        t.t < 0.5 ? F.mitte[2] : F.nah[0],
        F.schnee[0],
      );
    // Großer Stern tief am Himmel.
    const sx = 840;
    const sy = 190;
    const gross = `<circle cx="${sx}" cy="${sy}" r="150" fill="${glanz}"/><path d="${stern(sx, sy, 62, 24, 8, -Math.PI / 2)}" fill="${F.gelb}"/><path d="${stern(sx, sy, 30, 12, 8, -Math.PI / 2 + Math.PI / 8)}" fill="#fde08a"/>`;
    // Kleine Sterne.
    let klein = "";
    for (let i = 0; i < 14; i++)
      klein += `<circle cx="${r(40 + z() * (w - 80))}" cy="${r(30 + z() * (H - 150))}" r="${r(1.6 + z() * 2)}" fill="#fbfdfc"/>`;
    // Sternstab: Stange mit Stern, im Schnee steckend.
    const stab =
      schatten(430, 652, 46, 7, "#b4d6d8", 0.6) +
      `<path d="M430 650V430" stroke="${F.erde[1]}" stroke-width="9" stroke-linecap="round"/>` +
      `<path d="${stern(430, 400, 74, 30, 8, -Math.PI / 2)}" fill="${F.gelb}"/>` +
      `<path d="${stern(430, 400, 38, 15, 8, -Math.PI / 2 + Math.PI / 8)}" fill="#fde08a"/>` +
      `<circle cx="430" cy="400" r="9" fill="${F.glut}"/>`;
    // Fußspuren zum Horizont.
    let spuren = "";
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const x = 640 + Math.sin(t * 3.2) * 60 - t * 40;
      const y = h - 110 - t * 250;
      const g = 9 - t * 5;
      spuren += `<ellipse cx="${r(x + (i % 2 ? g : -g))}" cy="${r(y)}" rx="${r(g)}" ry="${r(g * 0.5)}" fill="#c3dde0" opacity=".9"/>`;
    }
    const inhalt =
      teile +
      klein +
      gross +
      flaeche(w, h, hang, fh) +
      wald +
      flaeche(w, h, feld, ff) +
      spuren +
      stab +
      flaeche(w, h, vorn, fv);
    schreiben("aktionen/sternsingen-2027.svg", svg(w, h, defs, inhalt));
  }

  // Ersatzbild für Aktionen ohne eigenes Bild: ein Zelt auf der Wiese.
  {
    const { defs, teile, z, H } = landschaft(w, h, 51);
    const wiese = linie(w, H + 170, [
      [20, 1.3, 1.4],
      [8, 3.6, 0.2],
    ]);
    const vorn = linie(w, h - 84, [
      [12, 2.3, 0.9],
      [5, 5, 2.4],
    ]);
    const [dw, fw] = verlauf("#c3dcae", F.wiese[2]);
    const [dv, fv] = verlauf(F.wiese[3], "#6c9f63");
    defs.push(dw, dv);
    let wald = "";
    for (const [x, hh, laub] of [
      [120, 190, 0],
      [220, 150, 1],
      [1010, 200, 0],
      [1100, 160, 0],
      [930, 140, 1],
    ])
      wald += laub
        ? laubbaum(x, wiese(x) + 40, hh * 0.85, F.mitte[2], F.mitte[1])
        : fichte(x, wiese(x) + 40, hh, F.nah[0]);
    const inhalt =
      teile +
      wolke(320, 110, 1.1, 0.85) +
      wolke(880, 140, 0.8, 0.8) +
      vogel(600, 130, 1.3) +
      flaeche(w, h, wiese, fw) +
      wald +
      zelt(560, 620, 2) +
      flaeche(w, h, vorn, fv) +
      gras(w, vorn, z);
    schreiben("aktionen/aktion.svg", svg(w, h, defs, inhalt));
  }
}

/* ── Album-Cover (16:10) ───────────────────────────────────────────────── */
{
  const w = 800;
  const h = 500;
  const szene = (seed) => {
    const l = landschaft(w, h, seed, { horizont: 0.4 });
    const wiese = linie(w, l.H + 110, [
      [14, 1.3, seed],
      [6, 3.7, 1],
    ]);
    const vorn = linie(w, h - 54, [
      [8, 2.2, seed * 2],
      [4, 5.1, 0.3],
    ]);
    const [dw, fw] = verlauf("#c3dcae", F.wiese[2]);
    const [dv, fv] = verlauf(F.wiese[3], "#6c9f63");
    l.defs.push(dw, dv);
    return { ...l, wiese, vorn, fw, fv };
  };

  // Erntedank: Korb mit Kürbissen und Äpfeln, Ährenbündel.
  {
    const s = szene(61);
    const kuerbis = (x, y, g, farbe) =>
      `<ellipse cx="${x}" cy="${y}" rx="${g}" ry="${r(g * 0.78)}" fill="${farbe}"/><ellipse cx="${x}" cy="${y}" rx="${r(g * 0.5)}" ry="${r(g * 0.78)}" fill="none" stroke="#b8791f" stroke-width="2.5" opacity=".6"/><path d="M${x} ${r(y - g * 0.78)}q4 -12 12 -12" fill="none" stroke="${F.wiese[4]}" stroke-width="5" stroke-linecap="round"/>`;
    let aehren = "";
    for (let i = -3; i <= 3; i++) {
      const x = 560 + i * 9;
      const k = i * 7;
      aehren += `<path d="M${x} 392Q${x + k * 0.4} 330 ${x + k} 262" fill="none" stroke="#c79a4a" stroke-width="3.5" stroke-linecap="round"/>`;
      for (let j = 0; j < 5; j++)
        aehren += `<ellipse cx="${r(x + k * (0.72 + j * 0.07))}" cy="${262 + j * 13 - 26}" rx="5" ry="9" transform="rotate(${k * 1.4} ${r(x + k)} ${262 + j * 13 - 26})" fill="${F.sand[2]}"/>`;
    }
    const inhalt =
      s.teile +
      wolke(180, 70, 0.7, 0.85) +
      flaeche(w, h, s.wiese, s.fw) +
      laubbaum(110, 330, 150, F.sand[2], "#e3d2ae") +
      laubbaum(700, 320, 130, "#c79a4a", "#dcb86a") +
      schatten(390, 402, 170, 14) +
      aehren +
      `<path d="M548 360h26l-3 34h-20z" fill="${F.erde[0]}"/>` +
      `<path d="M250 330h260l-22 78h-216z" fill="${F.erde[0]}"/><path d="M250 330h260" stroke="${F.erde[1]}" stroke-width="10" stroke-linecap="round"/><path d="M262 352h236M268 374h224M274 396h212" stroke="${F.erde[1]}" stroke-width="3" opacity=".6"/>` +
      kuerbis(320, 312, 46, F.glut) +
      kuerbis(420, 318, 36, "#e9b75c") +
      `<circle cx="372" cy="322" r="17" fill="${F.rot}"/><circle cx="468" cy="324" r="15" fill="${F.rot}"/><circle cx="450" cy="300" r="14" fill="#7fae72"/>` +
      kuerbis(610, 396, 30, F.glut) +
      flaeche(w, h, s.vorn, s.fv) +
      gras(w, s.vorn, s.z);
    schreiben("alben/erntedank.svg", svg(w, h, s.defs, inhalt));
  }

  // Jungschar-Start: Wimpelkette zwischen zwei Bäumen, Zelt.
  {
    const s = szene(73);
    let kette = `<path d="M150 190Q400 290 650 180" fill="none" stroke="${F.erde[1]}" stroke-width="3"/>`;
    const farben = [F.gelb, "#007883", F.rot, F.sand[0], "#3b7a3f"];
    for (let i = 0; i < 11; i++) {
      const t = (i + 0.5) / 11;
      const x = (1 - t) * (1 - t) * 150 + 2 * (1 - t) * t * 400 + t * t * 650;
      const y = (1 - t) * (1 - t) * 190 + 2 * (1 - t) * t * 290 + t * t * 180;
      kette += `<path d="M${r(x - 15)} ${r(y)}L${r(x + 15)} ${r(y)}L${r(x)} ${r(y + 34)}Z" fill="${farben[i % farben.length]}"/>`;
    }
    const inhalt =
      s.teile +
      wolke(560, 70, 0.7, 0.85) +
      vogel(300, 90, 1.1) +
      flaeche(w, h, s.wiese, s.fw) +
      laubbaum(150, 400, 290, F.mitte[2], F.mitte[1]) +
      laubbaum(650, 395, 300, F.nah[0], F.mitte[2]) +
      kette +
      zelt(370, 410, 1.2) +
      flaeche(w, h, s.vorn, s.fv) +
      gras(w, s.vorn, s.z);
    schreiben("alben/start.svg", svg(w, h, s.defs, inhalt));
  }

  // Lager: Zelte und Feuer.
  {
    const s = szene(89);
    let wald = "";
    for (const [x, hh] of [
      [60, 170],
      [130, 130],
      [700, 180],
      [760, 140],
      [630, 120],
    ])
      wald += fichte(x, s.wiese(x) + 30, hh, F.nah[0]);
    const inhalt =
      s.teile +
      wolke(240, 60, 0.7, 0.85) +
      flaeche(w, h, s.wiese, s.fw) +
      wald +
      zelt(230, 390, 0.9, { wimpel: false }) +
      zelt(470, 400, 1.25) +
      feuer(340, 440, 1.2, s.defs) +
      flaeche(w, h, s.vorn, s.fv) +
      gras(w, s.vorn, s.z);
    schreiben("alben/lager-2026.svg", svg(w, h, s.defs, inhalt));
  }

  // Ersatz: Lichtung mit Weg.
  {
    const s = szene(97);
    const [dp, fp] = verlauf("#efe3c6", "#dcc79c");
    s.defs.push(dp);
    const inhalt =
      s.teile +
      wolke(400, 70, 0.8, 0.85) +
      flaeche(w, h, s.wiese, s.fw) +
      fichte(120, 380, 230, F.nah[0]) +
      laubbaum(230, 370, 170, F.mitte[2], F.mitte[1]) +
      fichte(690, 385, 240, F.nah[1]) +
      laubbaum(590, 365, 150, "#3f8478", "#6aa69c") +
      `<path d="M330 ${h}C350 440 440 410 420 370C410 350 380 340 372 322L380 320C394 336 440 344 452 368C472 410 430 450 480 ${h}Z" fill="${fp}"/>` +
      flaeche(w, h, s.vorn, s.fv) +
      gras(w, s.vorn, s.z);
    schreiben("alben/album.svg", svg(w, h, s.defs, inhalt));
  }
}

// Leerzustände: seit D2 die Vignetten Lagerfeuer, Lichtung und Wegweiser (unten).

/* ── Abzeichen (1:1, gestickter Aufnäher) ──────────────────────────────── */
{
  const w = 200;
  const feld = {
    petrol: ["#0e6b74", "#0b4a50", "#d3ecee"],
    gelb: ["#fdc638", "#a17d49", "#6e5226"],
    rot: ["#b8312f", "#8a1f17", "#f1e7d2"],
  };
  /** Aufnäher: Rand mit Naht, Feld in der Farbe, Motiv darin. */
  const patch = (farbe, motiv, defs = []) => {
    const [grund, rand, naht] = feld[farbe];
    return svg(
      w,
      w,
      defs,
      `<circle cx="100" cy="104" r="92" fill="#0b4a50" opacity=".12"/>` +
        `<circle cx="100" cy="100" r="94" fill="${rand}"/>` +
        `<circle cx="100" cy="100" r="80" fill="${grund}"/>` +
        `<circle cx="100" cy="100" r="87" fill="none" stroke="${naht}" stroke-width="2.5" stroke-dasharray="7 6" stroke-linecap="round" opacity=".9"/>` +
        motiv,
    );
  };
  const huegel = (farbe) =>
    `<path d="M24 128Q62 104 100 122T176 122A80 80 0 0 1 24 128Z" fill="${farbe}"/>`;

  // 1. Lager: Zelt mit Wimpel.
  schreiben(
    "abzeichen/lager-1.svg",
    patch(
      "petrol",
      huegel("#3b8f7a") + zelt(86, 142, 0.72, { boden: "#0b4a50" }),
    ),
  );
  // Sternsingen: achtzackiger Stern auf Stab.
  schreiben(
    "abzeichen/sternsingen.svg",
    patch(
      "gelb",
      `<path d="M100 150V96" stroke="#6e5226" stroke-width="7" stroke-linecap="round"/><path d="${stern(100, 88, 50, 20, 8)}" fill="#fbfdfc"/><path d="${stern(100, 88, 26, 10, 8, -Math.PI / 2 + Math.PI / 8)}" fill="#fde9a8"/><circle cx="100" cy="88" r="6" fill="#a17d49"/>`,
    ),
  );
  // Rallye: Wegweiser.
  schreiben(
    "abzeichen/rallye.svg",
    patch("rot", huegel("#8a1f17") + wegweiser(100, 150, 1.25, "#5c120d")),
  );
  // Herbstwerkstatt: Blatt.
  schreiben(
    "abzeichen/herbstwerkstatt.svg",
    patch(
      "petrol",
      `<path d="M100 44C132 60 146 92 132 124C124 142 110 150 100 154C90 150 76 142 68 124C54 92 68 60 100 44Z" fill="#e9b75c"/>` +
        `<path d="M100 54V168M100 84L82 70M100 84L118 70M100 108L76 92M100 108L124 92M100 132L82 120M100 132L118 120" fill="none" stroke="#a17d49" stroke-width="4" stroke-linecap="round"/>`,
    ),
  );
  // Martinsfest: Laterne am Stab.
  {
    const defs = [];
    const [d, glanz] = schein("#fffbe6", 0.7);
    defs.push(d);
    schreiben(
      "abzeichen/martinsfest.svg",
      patch(
        "gelb",
        `<path d="M52 150L122 52" stroke="#6e5226" stroke-width="6" stroke-linecap="round"/><path d="M122 52V70" stroke="#6e5226" stroke-width="3"/>` +
          `<circle cx="122" cy="106" r="46" fill="${glanz}"/>` +
          `<rect x="100" y="70" width="44" height="10" rx="3" fill="#6e5226"/><rect x="100" y="132" width="44" height="10" rx="3" fill="#6e5226"/>` +
          `<rect x="103" y="80" width="38" height="52" fill="#b8312f"/><path d="M103 80h38M112.500 80v52M122 80v52M131.500 80v52" stroke="#8a1f17" stroke-width="2"/>` +
          `<path d="M122 96c7 7 8 13 4 18c-2 3 -6 3 -8 0c-4 -5 -3 -11 4 -18z" fill="#fdc638"/>`,
        defs,
      ),
    );
  }
  // Tierpark: Pfotenabdruck.
  schreiben(
    "abzeichen/tierpark.svg",
    patch(
      "rot",
      `<g fill="#f1e7d2"><path d="M100 96c18 0 34 16 34 32c0 12 -10 18 -20 16c-6 -1 -9 -4 -14 -4s-8 3 -14 4c-10 2 -20 -4 -20 -16c0 -16 16 -32 34 -32z"/><ellipse cx="62" cy="88" rx="11" ry="15" transform="rotate(-24 62 88)"/><ellipse cx="86" cy="66" rx="11" ry="16" transform="rotate(-8 86 66)"/><ellipse cx="114" cy="66" rx="11" ry="16" transform="rotate(8 114 66)"/><ellipse cx="138" cy="88" rx="11" ry="15" transform="rotate(24 138 88)"/></g>`,
    ),
  );
  // Noch frei: gestrichelter Platz für das nächste Abzeichen.
  schreiben(
    "abzeichen/frei.svg",
    svg(
      w,
      w,
      [],
      `<circle cx="100" cy="100" r="86" fill="#f3f7f6" stroke="#a9cfd1" stroke-width="4" stroke-dasharray="12 10" stroke-linecap="round"/><path d="${stern(100, 100, 30, 13, 5)}" fill="none" stroke="#a9cfd1" stroke-width="4" stroke-linejoin="round"/>`,
    ),
  );
}

/* ── Fundstücke (1:1, freigestellter Gegenstand mit weichem Schatten) ──── */
{
  const w = 200;
  // `grund` bleibt als Hinweis auf die Farbe des Gegenstands, die Fläche setzt die Seite.
  const rahmen = (motiv) =>
    svg(
      w,
      w,
      [],
      `<ellipse cx="100" cy="164" rx="62" ry="10" fill="#0b4a50" opacity=".12"/>${motiv}`,
    );
  schreiben(
    "fundstuecke/flasche.svg",
    rahmen(
      `<rect x="86" y="30" width="28" height="18" rx="5" fill="#0b4a50"/><path d="M82 48h36l8 22v82a12 12 0 0 1 -12 12h-28a12 12 0 0 1 -12 -12v-82z" fill="#3d8fb8"/><path d="M74 96h52v36h-52z" fill="#d3ecee"/><path d="M84 60l-4 12v74" fill="none" stroke="#fbfdfc" stroke-width="5" stroke-linecap="round" opacity=".5"/>`,
    ),
  );
  schreiben(
    "fundstuecke/kappe.svg",
    rahmen(
      `<path d="M46 126a54 54 0 0 1 108 0z" fill="#3b7a3f"/><path d="M100 72v54M73 80q12 20 12 46M127 80q-12 20 -12 46" fill="none" stroke="#2e6b32" stroke-width="3"/><path d="M40 126h120q24 6 26 20q-70 -14 -146 0z" fill="#2e6b32"/><circle cx="100" cy="70" r="6" fill="#2e6b32"/>`,
      "#e7f3e7",
    ),
  );
  schreiben(
    "fundstuecke/schuh.svg",
    rahmen(
      `<path d="M40 150v-34q0 -22 22 -22h26q10 0 14 10q10 26 44 30q18 2 18 16z" fill="#7b8a8c"/><path d="M36 148h132v8a8 8 0 0 1 -8 8h-116a8 8 0 0 1 -8 -8z" fill="#4e6567"/><path d="M62 94h26q10 0 14 10l4 10q-30 6 -66 0v-4q0 -16 22 -16z" fill="#a9b6b7"/>`,
      "#eef1f1",
    ),
  );
  schreiben(
    "fundstuecke/jacke.svg",
    rahmen(
      `<path d="M70 40l-36 20l-10 78h28v24h96v-24h28l-10 -78l-36 -20q-30 12 -60 0z" fill="#fdc638"/><path d="M100 46v116" stroke="#a17d49" stroke-width="4"/><path d="M70 40q30 22 60 0l-8 -8q-22 12 -44 0z" fill="#e3ad1f"/><path d="M52 138v-52M148 138v-52" stroke="#e3ad1f" stroke-width="3"/><rect x="62" y="116" width="26" height="20" rx="3" fill="#e3ad1f"/><rect x="112" y="116" width="26" height="20" rx="3" fill="#e3ad1f"/>`,
      "#fcefc7",
    ),
  );
  schreiben(
    "fundstuecke/federpennal.svg",
    rahmen(
      `<rect x="30" y="84" width="140" height="60" rx="18" fill="#b8312f"/><path d="M38 114h124" stroke="#f4c7c2" stroke-width="3" stroke-dasharray="6 5"/><rect x="150" y="106" width="16" height="16" rx="4" fill="#f1e7d2"/><path d="M60 78l52 -34l10 14l-52 34l-16 4z" fill="#fdc638"/><path d="M112 44l10 14l8 -5l-10 -14z" fill="#b8312f"/><path d="M60 78l6 18l-16 4z" fill="#4d3a1c"/>`,
      "#fdecea",
    ),
  );
  // Sonstiges: Fundkiste.
  schreiben(
    "fundstuecke/sonst.svg",
    rahmen(
      `<path d="M40 86h120v64a8 8 0 0 1 -8 8h-104a8 8 0 0 1 -8 -8z" fill="#cdb07a"/><path d="M32 66h136v24h-136z" fill="#a17d49"/><rect x="84" y="78" width="32" height="14" rx="4" fill="#6e5226"/><path d="M52 104v40M148 104v40" stroke="#a17d49" stroke-width="3"/>`,
      "#f1e7d2",
    ),
  );
}

/* ── Vignetten (D2, 160 × 160, freigestellt auf der Bodeninsel) ────────── */
// Stehen am Ende, damit die Verlaufs-Nummern der älteren Bilder gleich bleiben.
{
  // V1 Zelt: steiles Firstzelt, Seile mit Heringen, Wimpel als einziges Gelb.
  vignette(
    "zelt",
    bodeninsel("wiese", { fleck: 94, breite: 44 }) +
      zelt(59, 131, 0.66, {
        seite: F.sand[1],
        hoch: 1.5,
        heringe: true,
        seil: 1.2,
        mitSchatten: false,
      }),
  );
  // V2 Wegweiser: zwei leere Bretter, Kappe, Nägel, zwei Steine am Fuß.
  vignette(
    "wegweiser",
    bodeninsel("wiese", { fleck: 92, breite: 28 }) +
      `<ellipse cx="60" cy="132" rx="8" ry="4.5" fill="${F.sand[1]}"/><ellipse cx="101" cy="134" rx="6" ry="3.5" fill="${F.sand[2]}"/>` +
      wegweiser(80, 132, 1.25, F.wiese[2], {
        bretter: [F.sand[1], F.sand[0]],
        fein: true,
        mitSchatten: false,
      }),
  );
  // V3 Lagerfeuer: zwei gekreuzte Scheite, sieben Steine, Flamme mit Lichthof, Rauchfaden.
  {
    const defs = [];
    vignette(
      "lagerfeuer",
      bodeninsel("wiese", { breite: 0 }) +
        feuer(80, 128, 1.3, defs, {
          steine: 7,
          scheite: 2,
          lichthof: 28,
          rauch: "kurz",
          rauchFarbe: F.fern[1],
          rauchStaerke: 2.4,
        }),
      defs,
    );
  }
  // V4 bis V8: liturgische Geräte auf Sand (drinnen).
  vignette(
    "leuchter",
    bodeninsel("sand", { fleck: 88, breite: 30 }) + leuchter(),
  );
  vignette(
    "weihrauchfass",
    bodeninsel("sand", { fleck: 88, breite: 26 }) + weihrauchfass(),
  );
  vignette(
    "altarglocke",
    bodeninsel("sand", { fleck: 86, breite: 26 }) + altarglocke(),
  );
  vignette(
    "vortragekreuz",
    bodeninsel("sand", { fleck: 88, breite: 24 }) + vortragekreuz(),
  );
  vignette("gewand", bodeninsel("sand", { fleck: 90, breite: 30 }) + gewand());
  // V18 Kalenderblatt: hängt wie das Gewand über dem Sand (drinnen).
  vignette(
    "kalenderblatt",
    bodeninsel("sand", { fleck: 88, breite: 26 }) + kalenderblatt(),
  );
  // V19–V21 Monatsblatt: die Lage selbst (dran, erledigt, leer), auf Sand (drinnen).
  for (const lage of ["dran", "erledigt", "leer"])
    vignette(
      `kalender-${lage}`,
      bodeninsel("sand", { fleck: 90, breite: 30 }) + monatsblatt(lage),
    );
  // Kirche (Entscheidung §9.2, neutrales Motiv): Dorfkirche auf der Wiese.
  vignette(
    "kirche",
    bodeninsel("wiese", { fleck: 100, breite: 40 }) + kirche(),
  );
  // Lichtung: zwei Bäume auf der Wiese (Ersatz für das alte Leerbild).
  vignette(
    "lichtung",
    bodeninsel("wiese", { fleck: 92, breite: 42 }) +
      fichte(102, 131, 80, F.mitte[1]) +
      laubbaum(66, 133, 78, F.mitte[0], F.fern[1], F.erde[1]) +
      `<path d="M44 134a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M52 137a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0M118 135a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0" fill="${F.gelb}"/>`,
  );
}

/* ── Szene „Kirchweg“ (D2, Designbild §4.3) ─────────────────────────────
 * Blasse Sonne oben in der Mitte, zwei ferne Hügelketten, kleine blasse Kirche in der zweiten
 * Lage rechts, Waldrand, Wiese mit Weg, vorn Wegweiser und Zelt. Links oben
 * bleibt Ruhe für Text (D3/D4). Noch auf keiner Seite eingesetzt (D3/D4).
 */
{
  const schnitt = ' preserveAspectRatio="xMidYMid slice"';
  // Wie flaeche(), aber mit gleichmäßigen Schritten bis genau an den rechten Rand.
  const huegel = (w, h, f, fill) => {
    const n = Math.ceil(w / 12);
    let d = `M0 ${h}L0 ${r(f(0))}`;
    for (let i = 1; i <= n; i++) d += `L${r((i * w) / n)} ${r(f((i * w) / n))}`;
    return `<path d="${d}L${w} ${h}Z" fill="${fill}"/>`;
  };
  const halmeBei = (punkte) =>
    `<path d="${punkte.map(([x, y, g]) => `M${x} ${y}l${r(g * 0.35)}-${g} ${r(g * 0.35)} ${g}z`).join("")}" fill="${F.wiese[3]}"/>`;

  // Breit: 1312 × 300.
  {
    const w = 1312;
    const h = 300;
    const defs = [];
    const [dh, himmel] = verlauf(F.himmel[0], F.himmel[2], F.himmel[1]);
    defs.push(dh);
    const fern1 = linie(w, 164, [
      [16, 1.4, 2.2],
      [7, 3.3, 0.6],
    ]);
    const fern2 = linie(w, 208, [
      [11, 1.7, 0.4],
      [5, 4.1, 2.4],
    ]);
    const wald = linie(w, 240, [
      [5, 1.2, 1.1],
      [3, 3.7, 0.2],
    ]);
    const wiese = linie(w, 262, [
      [5, 1.1, 2.6],
      [2, 4.4, 1],
    ]);
    let baeume = "";
    for (const [x, hh] of [
      [46, 44],
      [80, 36],
      [124, 50],
      [164, 34],
      [336, 42],
      [370, 34],
      [1046, 44],
      [1082, 36],
      [1212, 50],
      [1250, 38],
    ])
      baeume += fichte(x, wald(x) + 6, hh, F.mitte[2]);
    for (const [x, hh] of [
      [220, 42],
      [254, 32],
      [822, 32],
      [1144, 44],
      [1176, 32],
    ])
      baeume += laubbaum(
        x,
        wald(x) + 6,
        hh,
        F.mitte[1],
        F.mitte[0],
        F.mitte[2],
      );
    const inhalt =
      `<rect width="${w}" height="${h}" fill="${himmel}"/>` +
      `<circle cx="720" cy="74" r="54" fill="${F.gelb}" opacity=".14"/><circle cx="720" cy="74" r="30" fill="${F.gelb}" opacity=".45"/>` +
      wolke(470, 64, 0.32, 0.9) +
      wolke(1060, 48, 0.26, 0.9) +
      vogel(560, 96, 0.7) +
      vogel(588, 84, 0.6) +
      vogel(616, 100, 0.6) +
      huegel(w, h, fern1, F.fern[0]) +
      huegel(w, h, fern2, F.fern[1]) +
      kirche(930, fern2(930) + 30, 1.05, { blass: F.mitte[0] }) +
      baeume +
      huegel(w, h, wald, F.mitte[1]) +
      huegel(w, h, wiese, F.wiese[1]) +
      `<ellipse cx="400" cy="${r(wiese(400) + 13)}" rx="290" ry="7" fill="${F.wiese[0]}"/>` +
      `<path d="M560 300c40-20 140-28 200-38 40-6 90-12 140-16l12 2c-52 8-112 16-152 24-40 10-80 18-100 28z" fill="${F.sand[0]}"/>` +
      wegweiser(349, 284, 0.68, F.wiese[2], {
        bretter: [F.sand[1], F.sand[0]],
        fein: true,
      }) +
      zelt(1106, 282, 0.5, {
        seite: F.sand[1],
        hoch: 1.5,
        heringe: true,
        seil: 1.2,
        boden: F.wiese[2],
      }) +
      halmeBei([
        [70, 290, 11],
        [480, 292, 12],
        [980, 288, 9],
        [1250, 292, 12],
      ]);
    schreiben("szenen/kirchweg.svg", svg(w, h, defs, inhalt, schnitt));
  }

  // Schmal fürs Handy: 390 × 96, nur Hügel, Kirche und Bäume.
  {
    const w = 390;
    const h = 96;
    const defs = [];
    const [dh, himmel] = verlauf(F.himmel[0], F.himmel[2], F.himmel[1]);
    defs.push(dh);
    const fern1 = linie(w, 42, [
      [5, 1.2, 1.8],
      [2, 3.1, 0.4],
    ]);
    const fern2 = linie(w, 56, [
      [4, 1.5, 0.6],
      [2, 3.9, 2],
    ]);
    const wald = linie(w, 74, [
      [2.5, 1.1, 0.9],
      [1.2, 3.4, 0.2],
    ]);
    const wiese = linie(w, 86, [
      [1.6, 1.3, 2.2],
      [0.8, 4.2, 1],
    ]);
    let baeume = "";
    for (const [x, hh] of [
      [18, 20],
      [34, 16],
      [196, 19],
      [350, 21],
      [368, 16],
    ])
      baeume += fichte(x, wald(x) + 2, hh, F.mitte[2]);
    for (const [x, hh] of [
      [60, 17],
      [212, 15],
      [234, 13],
    ])
      baeume += laubbaum(
        x,
        wald(x) + 2,
        hh,
        F.mitte[1],
        F.mitte[0],
        F.mitte[2],
      );
    const inhalt =
      `<rect width="${w}" height="${h}" fill="${himmel}"/>` +
      huegel(w, h, fern1, F.fern[0]) +
      huegel(w, h, fern2, F.fern[1]) +
      kirche(282, wald(282) + 3, 0.56, { blass: F.mitte[0] }) +
      baeume +
      huegel(w, h, wald, F.mitte[1]) +
      huegel(w, h, wiese, F.wiese[1]);
    schreiben("szenen/kirchweg-schmal.svg", svg(w, h, defs, inhalt, schnitt));
  }
}

/* ── Rezepte (E2c, 16:10, Holztisch im Lager) ─────────────────────────────
 * Wie ein Food-Foto: ferne Hügel weich unscharf (wenig Schärfentiefe),
 * Holztisch mit Planken und Maserung, Licht von links oben, weiche
 * Schatten, Glanzlichter auf Gefäßen, Vignette am Rand. Nur App-Farben
 * (Verläufe und Deckkraft erlaubt), höchstens ein gelbes Teil, keine
 * Umrisse, kein Mensch, keine Schrift. Vektor, darum in jeder Größe scharf.
 * Überarbeitet 19.12. (Wunsch: professioneller, detaillierter).
 */
{
  const w = 320;
  const h = 200;
  /** Werkzeug je Bild: Verläufe landen in `defs`. */
  const werkzeug = (defs) => {
    const stopps = (s) =>
      s
        .map(
          ([o, c, a = 1]) =>
            `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ""}/>`,
        )
        .join("");
    return {
      /** Linearer Verlauf; Richtung als x1 y1 x2 y2 (0 bis 1). */
      lg(s, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
        const id = "v" + zaehler++;
        defs.push(
          `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stopps(s)}</linearGradient>`,
        );
        return `url(#${id})`;
      },
      /** Radialer Verlauf, Mittelpunkt und Brennpunkt relativ. */
      rg(s, cx = 0.5, cy = 0.5, rr = 0.5, fx = cx, fy = cy) {
        const id = "g" + zaehler++;
        defs.push(
          `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${rr}" fx="${fx}" fy="${fy}">${stopps(s)}</radialGradient>`,
        );
        return `url(#${id})`;
      },
    };
  };
  const FILTER =
    '<filter id="fern" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>' +
    '<filter id="weich" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="3.2"/></filter>' +
    '<filter id="fein" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="1.1"/></filter>' +
    '<filter id="hauch" x="-60%" y="-30%" width="220%" height="160%"><feGaussianBlur stdDeviation="1.8"/></filter>';

  const grund = (t, seed) => {
    const z = zufall(seed);
    const himmel = t.lg([
      [0, F.himmel[0]],
      [0.55, F.himmel[1]],
      [1, F.himmel[2]],
    ]);
    const sonne = t.rg([
      [0, F.himmel[2], 1],
      [1, F.himmel[2], 0],
    ]);
    const fern1 = linie(w, 80, [
      [7, 1.2, z() * 6],
      [3, 3.3, z() * 6],
    ]);
    const fern2 = linie(w, 96, [
      [6, 1.6, z() * 6],
      [2.5, 4.1, z() * 6],
    ]);
    const fern3 = linie(w, 108, [
      [3, 2.1, z() * 6],
      [1.5, 5.3, z() * 6],
    ]);
    let baeume = "";
    for (const x of [22, 38, 52, 262, 280, 298])
      baeume += fichte(x, fern2(x) + 3, 13 + z() * 7, F.mitte[0]);
    // Tisch: vier Planken, hinten schmal, vorne breit (Tiefe).
    const kanten = [116, 131, 150, 174, 200];
    const tisch = t.lg([
      [0, F.sand[2]],
      [0.45, F.erde[0]],
      [1, F.erde[1]],
    ]);
    let planken = `<path d="M0 116H320V200H0Z" fill="${tisch}"/>`;
    const toene = [
      [F.sand[1], 0.18],
      [F.erde[1], 0.1],
      [F.sand[2], 0.14],
      [F.erde[2], 0.12],
    ];
    for (let i = 0; i < 4; i++) {
      const [o, u] = [kanten[i], kanten[i + 1]];
      planken += `<path d="M0 ${o}H320V${u}H0Z" fill="${toene[i][0]}" opacity="${toene[i][1]}"/>`;
      // Maserung: lange, leicht wellige Linien.
      const n = 3 + i;
      for (let k = 0; k < n; k++) {
        const y = r(o + ((u - o) * (k + 0.6)) / (n + 0.4));
        const a = r(1 + z() * 1.8);
        planken += `<path d="M-4 ${y}C${r(60 + z() * 40)} ${r(y - a)} ${r(130 + z() * 40)} ${r(y + a)} ${r(200 + z() * 30)} ${y}S${r(290 + z() * 20)} ${r(y - a)} 326 ${r(y + a * 0.5)}" fill="none" stroke="${F.erde[2]}" stroke-width="${r(0.5 + z() * 0.5)}" stroke-linecap="round" opacity="${r(0.16 + z() * 0.14)}"/>`;
      }
      // Ast im Holz
      if (i > 0) {
        const ax = r(30 + z() * 260);
        const ay = r(o + (u - o) * 0.55);
        planken += `<ellipse cx="${ax}" cy="${ay}" rx="${r(4 + i)}" ry="${r(1.4 + i * 0.4)}" fill="${F.erde[2]}" opacity=".35"/><ellipse cx="${ax}" cy="${ay}" rx="${r(7 + i * 1.6)}" ry="${r(2.4 + i * 0.6)}" fill="none" stroke="${F.erde[2]}" stroke-width=".6" opacity=".22"/>`;
      }
      // Fuge mit Lichtkante darunter
      if (i < 3)
        planken += `<path d="M0 ${u}H320" stroke="${F.erde[3]}" stroke-width="1.1" opacity=".5"/><path d="M0 ${r(u + 1.1)}H320" stroke="${F.sand[0]}" stroke-width=".6" opacity=".35"/>`;
      const stoss = r(40 + z() * 240);
      planken += `<path d="M${stoss} ${o + 1}V${u}" stroke="${F.erde[3]}" stroke-width=".8" opacity=".35"/>`;
    }
    const licht = t.rg([
      [0, F.sand[0], 0.55],
      [1, F.sand[0], 0],
    ]);
    return (
      `<rect width="${w}" height="${h}" fill="${himmel}"/>` +
      `<ellipse cx="74" cy="34" rx="130" ry="80" fill="${sonne}"/>` +
      `<g filter="url(#fern)">` +
      flaeche(w + 12, h, fern1, F.fern[0]) +
      baeume +
      flaeche(w + 12, h, fern2, F.fern[1]) +
      `<g opacity=".55">${flaeche(w + 12, h, fern3, F.mitte[0])}</g>` +
      `</g>` +
      planken +
      `<path d="M0 116H320" stroke="${F.sand[0]}" stroke-width="1.4" opacity=".7"/>` +
      `<ellipse cx="150" cy="148" rx="150" ry="48" fill="${licht}"/>`
    );
  };
  const vignette = (t) =>
    `<rect width="${w}" height="${h}" fill="${t.rg(
      [
        [0, F.nah[1], 0],
        [0.62, F.nah[1], 0],
        [1, F.nah[1], 0.28],
      ],
      0.48,
      0.42,
      0.78,
    )}"/>`;
  /** Weicher Schlagschatten nach rechts plus dunkler Kontakt direkt darunter. */
  const schatten = (cx, cy, rx, ry = 8) =>
    `<ellipse cx="${cx + 5}" cy="${cy + 1.5}" rx="${rx + 3}" ry="${ry + 2}" fill="${F.nah[1]}" opacity=".3" filter="url(#weich)"/>` +
    `<ellipse cx="${cx + 2}" cy="${cy}" rx="${rx}" ry="${ry * 0.55}" fill="${F.nah[1]}" opacity=".42" filter="url(#fein)"/>`;
  /** Liegt flach auf dem Tisch: Schatten eng darunter, kaum versetzt. */
  const liegt = (formen) =>
    `<g transform="translate(1 1.8)" opacity=".38" filter="url(#fein)">${formen(F.nah[1], F.nah[1])}</g>` +
    formen(null, null);
  /** Gabel, flach liegend, Zinken nach rechts; (x, y) = Griffende. */
  const gabel = (t, x, y, winkel = -4) => {
    const metall = t.lg(
      [
        [0, F.schnee[1]],
        [0.55, F.fern[1]],
        [1, F.mitte[1]],
      ],
      0,
      0,
      0,
      1,
    );
    return `<g transform="rotate(${winkel} ${x} ${y})">${liegt(
      (a, b) =>
        `<path d="M${x} ${y}h40q4 0 7-1.6l4-1.4h22v8h-22l-4-1.4q-3-1.6-7-1.6h-40z" fill="${a ?? metall}"/>` +
        `<rect x="${x}" y="${y - 1.6}" width="34" height="5" rx="2.5" fill="${b ?? metall}"/>` +
        (a
          ? ""
          : `<path d="M${x + 2} ${y - 0.6}h30" stroke="${F.schnee[0]}" stroke-width=".9" stroke-linecap="round" opacity=".8"/>` +
            `<path d="M${x + 58} ${y - 1}h16M${x + 58} ${y + 1.6}h16M${x + 58} ${y + 4.2}h16" stroke="${F.sand[1]}" stroke-width=".7" opacity=".9"/>`),
    )}</g>`;
  };
  /** Holzwender, flach liegend; (x, y) = Griffende. */
  const wender = (t, x, y, winkel = -5) => {
    const holz = t.lg([
      [0, F.sand[2]],
      [1, F.erde[1]],
    ]);
    return `<g transform="rotate(${winkel} ${x} ${y})">${liegt(
      (a) =>
        `<rect x="${x}" y="${y - 2.2}" width="46" height="4.4" rx="2.2" fill="${a ?? holz}"/>` +
        `<path d="M${x + 44} ${y - 2.2}l6-4h20q4 0 4 4v4.4q0 4-4 4h-20l-6-4z" fill="${a ?? holz}"/>` +
        (a
          ? ""
          : `<path d="M${x + 2} ${y - 1.1}h42M${x + 52} ${y - 4.6}h18" stroke="${F.sand[0]}" stroke-width=".8" stroke-linecap="round" opacity=".6"/>`),
    )}</g>`;
  };
  const glanz = (d, o = 0.5) =>
    `<path d="${d}" fill="${F.schnee[0]}" opacity="${o}"/>`;
  const dampf = (xs, y0, hoehe = 36) =>
    `<g filter="url(#hauch)">` +
    xs
      .map(
        (x, i) =>
          `<path d="M${x} ${y0}c-8 -${r(hoehe * 0.28)} 8 -${r(hoehe * 0.5)} 0 -${r(hoehe * 0.75)}s4 -${r(hoehe * 0.18)} 2 -${r(hoehe * 0.25)}" fill="none" stroke="${F.schnee[0]}" stroke-width="${i % 2 ? 3 : 4}" stroke-linecap="round" opacity="${i % 2 ? 0.55 : 0.75}"/>`,
      )
      .join("") +
    `</g>`;
  const blatt = (x, y, l, winkel, f1, f2) =>
    `<g transform="rotate(${winkel} ${x} ${y})"><path d="M${x} ${y}q${r(l * 0.5)} -${r(l * 0.42)} ${l} 0q-${r(l * 0.5)} ${r(l * 0.42)} -${l} 0z" fill="${f1}"/><path d="M${x} ${y}h${r(l * 0.9)}" stroke="${f2}" stroke-width=".6" stroke-linecap="round" opacity=".8"/></g>`;
  /** Teller von schräg oben: Fahne, Spiegel, Lichtkante. */
  const teller = (t, cx, cy, rx, ry) =>
    schatten(cx, cy + ry * 0.55, rx * 0.92, ry * 0.5) +
    `<ellipse cx="${cx}" cy="${cy + 2.5}" rx="${rx}" ry="${ry}" fill="${F.sand[2]}" opacity=".55"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${t.lg([
      [0, F.schnee[0]],
      [1, F.sand[0]],
    ])}"/>` +
    `<ellipse cx="${cx + 1}" cy="${cy + 1.5}" rx="${r(rx * 0.74)}" ry="${r(ry * 0.7)}" fill="${t.rg(
      [
        [0, F.sand[0]],
        [1, F.sand[1]],
      ],
      0.45,
      0.4,
      0.6,
    )}"/>` +
    `<path d="M${r(cx - rx * 0.86)} ${r(cy - ry * 0.25)}A${rx} ${ry} 0 0 1 ${r(cx + rx * 0.2)} ${r(cy - ry * 0.99)}" fill="none" stroke="${F.schnee[0]}" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>`;
  /** Brett aus Holz, leicht perspektivisch. */
  const brett = (t, x, y, bw, bh, schraeg = 6) =>
    schatten(x + bw / 2, y + bh, bw / 2, 5) +
    `<path d="M${x} ${y + bh}l${schraeg} -${bh}h${bw - schraeg}l${schraeg} ${bh}z" fill="${F.erde[2]}"/>` +
    `<path d="M${x} ${r(y + bh - 3)}l${schraeg} -${bh - 3}h${bw - schraeg}l${schraeg} ${bh - 3}z" fill="${t.lg(
      [
        [0, F.sand[2]],
        [1, F.erde[0]],
      ],
      0,
      0,
      1,
      1,
    )}"/>` +
    `<path d="M${x + schraeg + 6} ${r(y + bh * 0.35)}h${bw - 24}M${x + schraeg + 2} ${r(y + bh * 0.65)}h${bw - 20}" stroke="${F.erde[1]}" stroke-width=".6" opacity=".35" stroke-linecap="round"/>` +
    `<path d="M${x + schraeg} ${y + 0.6}h${bw - schraeg}" stroke="${F.sand[0]}" stroke-width=".9" opacity=".6" stroke-linecap="round"/>`;
  const apfel = (t, x, y, s = 1) =>
    schatten(x, y + 11 * s, 11 * s, 3 * s) +
    `<path d="M${x} ${r(y - 9 * s)}c${r(7 * s)} -${r(4 * s)} ${r(15 * s)} 0 ${r(13 * s)} ${r(10 * s)}c-${r(1 * s)} ${r(9 * s)} -${r(7 * s)} ${r(12 * s)} -${r(13 * s)} ${r(11 * s)}c-${r(6 * s)} ${r(1 * s)} -${r(12 * s)} -${r(2 * s)} -${r(13 * s)} -${r(11 * s)}c-${r(2 * s)} -${r(10 * s)} ${r(6 * s)} -${r(14 * s)} ${r(13 * s)} -${r(10 * s)}z" fill="${t.rg(
      [
        [0, F.glut],
        [0.45, F.rot],
        [1, F.erde[3]],
      ],
      0.35,
      0.3,
      0.75,
    )}"/>` +
    glanz(
      `M${r(x - 8 * s)} ${r(y - 2 * s)}q1 -${r(5 * s)} ${r(5 * s)} -${r(6 * s)}q-${r(3 * s)} ${r(3 * s)} -${r(5 * s)} ${r(6 * s)}z`,
      0.6,
    ) +
    `<path d="M${x} ${r(y - 8 * s)}q0 -${r(4 * s)} ${r(2.5 * s)} -${r(6.5 * s)}" stroke="${F.erde[3]}" stroke-width="${r(1.6 * s)}" stroke-linecap="round" fill="none"/>` +
    blatt(x + 2 * s, y - 13 * s, 10 * s, -18, F.wiese[3], F.wiese[1]);

  const motive = {
    topf: (t, z) => {
      const koerper = t.lg(
        [
          [0, F.mitte[0]],
          [0.22, F.mitte[1]],
          [0.68, F.mitte[2]],
          [1, F.nah[0]],
        ],
        0,
        0,
        1,
        0,
      );
      const holz = t.lg(
        [
          [0, F.sand[2]],
          [1, F.erde[1]],
        ],
        0,
        0,
        1,
        1,
      );
      let reis = "";
      for (let i = 0; i < 22; i++) {
        const rx0 = r(62 + z() * 30);
        const ry0 = r(144.5 + z() * 3.5);
        reis += `<ellipse cx="${rx0}" cy="${ry0}" rx="1.5" ry=".8" fill="${F.schnee[0]}" opacity=".9" transform="rotate(${r(z() * 180)} ${rx0} ${ry0})"/>`;
      }
      let karotten = "";
      for (const [x, y] of [
        [238, 158],
        [250, 162],
        [262, 157],
        [246, 154],
      ])
        karotten += `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.6" fill="${F.erde[1]}" opacity=".5"/><ellipse cx="${x}" cy="${y - 1}" rx="5" ry="2.6" fill="${F.glut}"/><ellipse cx="${x}" cy="${y - 1}" rx="2.2" ry="1.1" fill="${F.sand[2]}" opacity=".8"/>`;
      return (
        // Reisschale links
        schatten(77, 160, 22, 5) +
        `<path d="M55 147h44q-2 15-22 15t-22-15z" fill="${t.lg(
          [
            [0, F.sand[0]],
            [1, F.sand[1]],
          ],
          0,
          0,
          1,
          0,
        )}"/>` +
        `<ellipse cx="77" cy="147" rx="22" ry="5" fill="${F.sand[1]}"/><path d="M58 147q19-9 38 0q-19 4-38 0z" fill="${F.schnee[0]}"/>` +
        reis +
        // Topf
        schatten(160, 164, 62, 10) +
        `<rect x="90" y="102" width="20" height="9" rx="4.5" fill="${F.nah[1]}"/><rect x="210" y="102" width="20" height="9" rx="4.5" fill="${F.nah[1]}"/>` +
        `<rect x="91" y="102.5" width="10" height="3" rx="1.5" fill="${F.mitte[1]}" opacity=".7"/>` +
        `<path d="M104 96h112v50q0 18-18 18h-76q-18 0-18-18z" fill="${koerper}"/>` +
        `<path d="M104 138h112v8q0 18-18 18h-76q-18 0-18-18z" fill="${F.nah[1]}" opacity=".22"/>` +
        `<rect x="114" y="102" width="7" height="54" rx="3.5" fill="${F.schnee[0]}" opacity=".32"/>` +
        `<rect x="125" y="104" width="2.4" height="48" rx="1.2" fill="${F.schnee[0]}" opacity=".2"/>` +
        `<path d="M104 118h112" stroke="${F.nah[0]}" stroke-width="1" opacity=".25"/>` +
        `<ellipse cx="160" cy="96" rx="56" ry="9" fill="${F.mitte[2]}"/>` +
        `<ellipse cx="160" cy="96.5" rx="52" ry="7" fill="${F.nah[0]}"/>` +
        // Curry, offen im Topf, mit Gemüse
        `<ellipse cx="160" cy="98" rx="49" ry="5.6" fill="${t.rg(
          [
            [0, F.glut],
            [0.7, F.erde[0]],
            [1, F.erde[1]],
          ],
          0.45,
          0.4,
          0.6,
        )}"/>` +
        `<ellipse cx="140" cy="97" rx="3" ry="1.4" fill="${F.wiese[3]}"/><ellipse cx="168" cy="99" rx="2.6" ry="1.2" fill="${F.rot}"/>` +
        `<ellipse cx="152" cy="100" rx="2.4" ry="1.1" fill="${F.glut}"/><ellipse cx="178" cy="96.6" rx="2.8" ry="1.2" fill="${F.wiese[4]}"/>` +
        `<ellipse cx="130" cy="99.5" rx="2" ry="1" fill="${F.sand[0]}"/>` +
        `<path d="M118 97.5q30-5 58-4" fill="none" stroke="${F.sand[1]}" stroke-width="1" stroke-linecap="round" opacity=".5"/>` +
        // Vorderer Rand liegt über dem Curry
        `<path d="M104 96a56 9 0 0 0 112 0a52 7 0 0 1 -104 0z" fill="${F.mitte[2]}"/>` +
        `<path d="M106 98a54 8 0 0 0 48 7" fill="none" stroke="${F.schnee[0]}" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>` +
        // Kochlöffel steckt im Curry, lehnt am hinteren Rand
        `<path d="M184 97l40-46" stroke="${holz}" stroke-width="4.2" stroke-linecap="round"/>` +
        `<path d="M185.5 96l38-44" stroke="${F.sand[0]}" stroke-width="1" stroke-linecap="round" opacity=".5"/>` +
        `<ellipse cx="184" cy="98" rx="5" ry="1.6" fill="${F.erde[1]}" opacity=".5"/>` +
        dampf([138, 156, 172], 92, 42) +
        // Brett mit Karotten und Petersilie
        brett(t, 224, 150, 58, 16) +
        karotten +
        blatt(268, 152, 11, -30, F.wiese[4], F.wiese[2]) +
        blatt(271, 155, 9, 12, F.wiese[3], F.wiese[1])
      );
    },
    pfanne: (t, z) => {
      const eisen = t.lg(
        [
          [0, F.nah[0]],
          [1, F.nah[1]],
        ],
        0,
        0,
        1,
        1,
      );
      const boden = t.rg(
        [
          [0, F.nah[0]],
          [1, F.nah[1]],
        ],
        0.4,
        0.35,
        0.65,
      );
      const kruste = t.rg(
        [
          [0, F.glut],
          [0.55, F.erde[0]],
          [1, F.erde[2]],
        ],
        0.4,
        0.35,
        0.7,
      );
      let laibchen = "";
      for (const [x, y, s] of [
        [122, 146, 1],
        [154, 141, 1.05],
        [178, 152, 0.95],
        [140, 158, 1],
        [110, 158, 0.85],
      ]) {
        laibchen +=
          `<ellipse cx="${x + 2}" cy="${y + 2.5}" rx="${r(15 * s)}" ry="${r(6.5 * s)}" fill="${F.nah[1]}" opacity=".6" filter="url(#fein)"/>` +
          `<ellipse cx="${x}" cy="${y}" rx="${r(15 * s)}" ry="${r(6.8 * s)}" fill="${kruste}"/>` +
          `<ellipse cx="${x - 3}" cy="${y - 2}" rx="${r(8 * s)}" ry="${r(2.4 * s)}" fill="${F.sand[2]}" opacity=".55"/>`;
        for (let k = 0; k < 5; k++)
          laibchen += `<circle cx="${r(x - 10 * s + z() * 20 * s)}" cy="${r(y - 3 + z() * 6)}" r=".7" fill="${k % 2 ? F.wiese[4] : F.erde[3]}" opacity=".8"/>`;
      }
      return (
        schatten(150, 166, 72, 10) +
        // Stiel mit Holzgriff
        `<path d="M206 150l52-8l2 8l-52 10z" fill="${eisen}"/>` +
        `<path d="M254 141l40-6q7 0 7 6t-6 7l-39 6z" fill="${t.lg([
          [0, F.erde[0]],
          [1, F.erde[2]],
        ])}"/>` +
        `<path d="M258 143l36-5" stroke="${F.sand[2]}" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>` +
        `<circle cx="262" cy="146" r="1.6" fill="${F.nah[1]}"/><circle cx="292" cy="141" r="1.8" fill="${F.erde[3]}"/>` +
        // Pfanne
        `<ellipse cx="148" cy="155" rx="70" ry="21" fill="${F.nah[1]}"/>` +
        `<ellipse cx="148" cy="150" rx="70" ry="21" fill="${eisen}"/>` +
        `<path d="M80 147A70 21 0 0 1 170 129.5" fill="none" stroke="${F.mitte[0]}" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>` +
        `<ellipse cx="148" cy="151" rx="62" ry="16.5" fill="${boden}"/>` +
        `<ellipse cx="128" cy="146" rx="28" ry="5" fill="${F.glut}" opacity=".16"/>` +
        laibchen +
        blatt(166, 140, 9, -20, F.wiese[4], F.wiese[2]) +
        blatt(132, 152, 8, 30, F.wiese[3], F.wiese[1]) +
        dampf([126, 150, 172], 132, 34) +
        // Pfannenwender liegt vorn links
        wender(t, 22, 182) +
        // Dip-Schälchen vorn rechts
        schatten(236, 180, 18, 4) +
        `<path d="M218 172h36q-2 11-18 11t-18-11z" fill="${t.lg(
          [
            [0, F.mitte[0]],
            [1, F.mitte[2]],
          ],
          0,
          0,
          1,
          0,
        )}"/>` +
        `<ellipse cx="236" cy="172" rx="18" ry="4.5" fill="${F.sand[0]}"/>` +
        `<ellipse cx="236" cy="172.5" rx="14.5" ry="3.2" fill="${F.sand[1]}"/>` +
        `<circle cx="232" cy="172" r="1" fill="${F.wiese[4]}"/><circle cx="240" cy="173" r=".8" fill="${F.wiese[4]}"/>`
      );
    },
    nudeln: (t, z) => {
      let faeden = "";
      for (let i = 0; i < 26; i++) {
        const a = z() * Math.PI * 2;
        const rx = 12 + z() * 34;
        const ry = rx * 0.3;
        const cx = r(160 + Math.cos(a) * 3);
        const cy = r(145 + Math.sin(a) * 2);
        const start = z() * Math.PI * 2;
        const ende = start + 1.4 + z() * 2.2;
        const p = (w0) => [
          r(cx + Math.cos(w0) * rx),
          r(cy + Math.sin(w0) * ry),
        ];
        const [x0, y0] = p(start);
        const [x1, y1] = p(ende);
        faeden += `<path d="M${x0} ${y0}A${r(rx)} ${r(ry)} 0 0 1 ${x1} ${y1}" fill="none" stroke="${[F.sand[1], F.sand[2], F.sand[0]][i % 3]}" stroke-width="${r(1.3 + z() * 0.7)}" stroke-linecap="round"/>`;
      }
      let kaese = "";
      for (let i = 0; i < 16; i++)
        kaese += `<rect x="${r(140 + z() * 40)}" y="${r(132 + z() * 12)}" width="1.6" height="1" rx=".4" fill="${F.schnee[0]}" opacity=".9"/>`;
      return (
        teller(t, 160, 150, 82, 24) +
        `<ellipse cx="160" cy="146" rx="50" ry="15" fill="${F.sand[2]}"/>` +
        faeden +
        // Soße mit Glanz und Stückchen
        `<path d="M136 138q4-10 24-10t26 8q2 8-12 11t-28-1q-12-2-10-8z" fill="${t.rg(
          [
            [0, F.glut],
            [0.5, F.rot],
            [1, F.erde[2]],
          ],
          0.4,
          0.35,
          0.7,
        )}"/>` +
        `<circle cx="148" cy="136" r="2.2" fill="${F.erde[2]}"/><circle cx="168" cy="139" r="2.6" fill="${F.erde[2]}"/><circle cx="158" cy="141" r="1.8" fill="${F.rot}"/><circle cx="176" cy="135" r="1.6" fill="${F.erde[1]}"/>` +
        glanz("M144 133q8-4 16-3q-8 2-16 3z", 0.55) +
        kaese +
        blatt(162, 130, 11, -28, F.wiese[4], F.wiese[2]) +
        blatt(164, 131, 9, 22, F.wiese[3], F.wiese[1]) +
        // Gabel liegt links neben dem Teller
        gabel(t, 10, 174, -3) +
        // Basilikumzweig rechts
        `<path d="M250 176q10-8 24-10" stroke="${F.wiese[3]}" stroke-width="1.2" stroke-linecap="round" fill="none"/>` +
        blatt(256, 172, 10, -40, F.wiese[4], F.wiese[2]) +
        blatt(264, 169, 11, 10, F.wiese[3], F.wiese[1]) +
        blatt(272, 167, 9, -60, F.wiese[4], F.wiese[2])
      );
    },
    grill: (t) => {
      const kessel = t.lg(
        [
          [0, F.mitte[2]],
          [0.4, F.nah[0]],
          [1, F.nah[1]],
        ],
        0,
        0,
        1,
        0,
      );
      const glut = t.rg([
        [0, F.glut, 0.95],
        [0.6, F.rot, 0.55],
        [1, F.rot, 0],
      ]);
      const wurst = t.lg([
        [0, F.glut],
        [0.45, F.erde[0]],
        [1, F.erde[2]],
      ]);
      let wuerste = "";
      for (const [x, y, l] of [
        [118, 104, 42],
        [140, 112, 44],
        [166, 104, 40],
      ]) {
        wuerste +=
          `<rect x="${x}" y="${y + 1.5}" width="${l}" height="10" rx="5" fill="${F.nah[1]}" opacity=".5" filter="url(#fein)"/>` +
          `<rect x="${x}" y="${y}" width="${l}" height="10" rx="5" fill="${wurst}"/>` +
          `<path d="M${x + 8} ${y + 1.5}l-3 7M${x + 18} ${y + 1.5}l-3 7M${x + 28} ${y + 1.5}l-3 7" stroke="${F.erde[3]}" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>` +
          `<rect x="${x + 4}" y="${y + 1.6}" width="${l - 12}" height="2" rx="1" fill="${F.sand[0]}" opacity=".45"/>`;
      }
      return (
        schatten(160, 182, 58, 7) +
        // Beine mit Rädchen
        `<path d="M126 134l-14 46M194 134l14 46M160 140v42" stroke="${F.nah[1]}" stroke-width="4.5" stroke-linecap="round"/>` +
        `<path d="M128 136l-13 42" stroke="${F.mitte[1]}" stroke-width="1.2" stroke-linecap="round" opacity=".6"/>` +
        `<circle cx="112" cy="181" r="4" fill="${F.nah[1]}"/><circle cx="112" cy="181" r="1.4" fill="${F.fern[1]}"/>` +
        // Kessel
        `<path d="M98 114h124q-4 34-62 36q-58-2-62-36z" fill="${kessel}"/>` +
        `<path d="M106 120q4 18 26 26" fill="none" stroke="${F.mitte[0]}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>` +
        `<ellipse cx="160" cy="114" rx="62" ry="11" fill="${F.nah[1]}"/>` +
        `<ellipse cx="160" cy="115" rx="57" ry="9" fill="${glut}"/>` +
        // Rost
        `<g stroke="${F.fern[1]}" stroke-width="1.1" stroke-linecap="round" opacity=".9">` +
        `<path d="M106 115h108M110 111h100M110 119h100M118 107h84M118 123h84"/>` +
        `</g>` +
        `<ellipse cx="160" cy="114" rx="57" ry="9" fill="none" stroke="${F.fern[0]}" stroke-width="1.2" opacity=".8"/>` +
        wuerste +
        // Maiskolben (einziges Gelb)
        `<g transform="rotate(-10 200 104)"><ellipse cx="200" cy="104" rx="15" ry="5.5" fill="${F.gelb}"/>` +
        `<path d="M190 102v4M195 101v6M200 100.5v7M205 101v6M210 102v4" stroke="${F.glut}" stroke-width=".8" opacity=".75"/>` +
        `<path d="M186 104q-9-4-12 1q7 5 12-1z" fill="${F.wiese[3]}"/></g>` +
        dampf([140, 162, 184], 98, 40) +
        // Teller mit Brot rechts unten
        schatten(250, 178, 26, 4) +
        `<ellipse cx="250" cy="174" rx="28" ry="7" fill="${t.lg([
          [0, F.schnee[0]],
          [1, F.sand[1]],
        ])}"/>` +
        `<path d="M236 172q2-9 14-9t14 8q-2 4-14 4t-14-3z" fill="${t.lg([
          [0, F.glut],
          [1, F.erde[0]],
        ])}"/>` +
        `<path d="M242 166l3 4M250 165l2 5M257 166l2 4" stroke="${F.sand[1]}" stroke-width="1" stroke-linecap="round"/>`
      );
    },
    fruehstueck: (t, z) => {
      const kruste = t.rg(
        [
          [0, F.glut],
          [0.55, F.erde[0]],
          [1, F.erde[2]],
        ],
        0.35,
        0.3,
        0.8,
      );
      let mehl = "";
      for (let i = 0; i < 20; i++)
        mehl += `<circle cx="${r(92 + z() * 60)}" cy="${r(116 + z() * 16)}" r="${r(0.5 + z() * 0.8)}" fill="${F.sand[0]}" opacity="${r(0.5 + z() * 0.4)}"/>`;
      let poren = "";
      for (let i = 0; i < 9; i++)
        poren += `<ellipse cx="${r(160 + z() * 14)}" cy="${r(140 + z() * 14)}" rx="${r(0.8 + z())}" ry=".7" fill="${F.sand[1]}"/>`;
      return (
        brett(t, 76, 152, 112, 14, 8) +
        // Laib
        schatten(122, 156, 44, 5) +
        `<path d="M80 156q-4-40 46-42q46 2 42 42z" fill="${kruste}"/>` +
        `<path d="M98 126q6 8 6 14M116 120q6 8 6 16M134 120q6 8 5 16M150 126q4 6 4 12" fill="none" stroke="${F.sand[2]}" stroke-width="3.4" stroke-linecap="round"/>` +
        `<path d="M99 127q5 7 5 13M117 121q5 7 5 15M135 121q5 7 4 15" fill="none" stroke="${F.erde[2]}" stroke-width="1" stroke-linecap="round" opacity=".6"/>` +
        glanz("M88 142q2-18 22-24q-14 8-18 24z", 0.3) +
        mehl +
        // Angeschnittene Scheibe
        `<path d="M156 160q-2-26 10-28q12 2 12 28z" fill="${F.erde[1]}"/>` +
        `<path d="M158 158q-1-22 8-24q9 2 10 24z" fill="${t.rg([
          [0, F.schnee[0]],
          [1, F.sand[1]],
        ])}"/>` +
        poren +
        // Becher mit Kaffee
        schatten(214, 162, 22, 5) +
        `<path d="M232 120q18 2 18 15t-18 14" fill="none" stroke="${F.mitte[2]}" stroke-width="6" stroke-linecap="round"/>` +
        `<path d="M232 121q15 2 15 14" fill="none" stroke="${F.mitte[0]}" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>` +
        `<path d="M194 116h40v38q0 8-8 8h-24q-8 0-8-8z" fill="${t.lg(
          [
            [0, F.mitte[0]],
            [0.3, F.mitte[1]],
            [1, F.nah[0]],
          ],
          0,
          0,
          1,
          0,
        )}"/>` +
        `<rect x="199" y="120" width="4" height="36" rx="2" fill="${F.schnee[0]}" opacity=".3"/>` +
        `<ellipse cx="214" cy="116" rx="20" ry="4.2" fill="${F.mitte[2]}"/>` +
        `<ellipse cx="214" cy="116.6" rx="17.5" ry="3.2" fill="${F.erde[3]}"/>` +
        `<ellipse cx="212" cy="116.4" rx="9" ry="1.5" fill="${F.glut}" opacity=".55"/>` +
        dampf([206, 220], 108, 30) +
        // Marmeladeglas
        schatten(262, 164, 13, 3) +
        `<rect x="250" y="138" width="26" height="26" rx="5" fill="${F.rot}"/>` +
        `<rect x="250" y="138" width="26" height="26" rx="5" fill="${F.schnee[0]}" opacity=".18"/>` +
        `<rect x="254" y="142" width="3.5" height="18" rx="1.7" fill="${F.schnee[0]}" opacity=".5"/>` +
        `<rect x="248" y="131" width="30" height="9" rx="3" fill="${t.lg(
          [
            [0, F.mitte[1]],
            [1, F.nah[0]],
          ],
          0,
          0,
          1,
          0,
        )}"/>` +
        apfel(t, 282, 164, 0.8)
      );
    },
    suess: (t, z) => {
      const teig = t.lg([
        [0, F.sand[1]],
        [0.6, F.sand[2]],
        [1, F.glut],
      ]);
      let stuecke = "";
      // Locker aufgehäuft: drei Lagen, oben enger und höher.
      const lagen = [];
      for (const [n, rx, ry, dy] of [
        [8, 40, 9, 0],
        [6, 26, 6, -7],
        [3, 12, 3, -13],
      ])
        // Je Lage hinten zuerst, Lagen von unten nach oben.
        lagen.push(
          ...Array.from({ length: n }, (_, k) => {
            const a = (k / n) * Math.PI * 2 + z() * 0.5;
            return [156 + Math.cos(a) * rx, 147 + dy + Math.sin(a) * ry];
          }).sort((p1, p2) => p1[1] - p2[1]),
        );
      for (const [x, y] of lagen) {
        // Weiche, gezupfte Stücke: Kurve durch die Mitten der Ecken.
        const ecken = [0, 1, 2, 3, 4, 5].map((k) => {
          const a = (k / 6) * Math.PI * 2 + z() * 0.5;
          const rr = 6 + z() * 4.5;
          return [x + Math.cos(a) * rr * 1.45, y + Math.sin(a) * rr * 0.62];
        });
        const mitte = (i) => {
          const [a1, b1] = ecken[i % 6];
          const [a2, b2] = ecken[(i + 1) % 6];
          return `${r((a1 + a2) / 2)} ${r((b1 + b2) / 2)}`;
        };
        let d = `M${mitte(5)}`;
        for (let i = 0; i < 6; i++)
          d += `Q${r(ecken[i][0])} ${r(ecken[i][1])} ${mitte(i)}`;
        d += "Z";
        stuecke +=
          `<path d="${d}" fill="${F.erde[1]}" opacity=".4" transform="translate(1.2 2)" filter="url(#fein)"/>` +
          `<path d="${d}" fill="${teig}"/>` +
          `<path d="${d}" fill="none" stroke="${F.glut}" stroke-width="1.1" opacity=".55"/>` +
          `<ellipse cx="${r(x - 2)}" cy="${r(y - 1.6)}" rx="4" ry="1.4" fill="${F.sand[0]}" opacity=".7"/>`;
      }
      let rosinen = "";
      for (let i = 0; i < 10; i++)
        rosinen += `<ellipse cx="${r(126 + z() * 60)}" cy="${r(132 + z() * 20)}" rx="1.8" ry="1.1" fill="${F.erde[3]}"/>`;
      let zucker = "";
      for (let i = 0; i < 70; i++)
        zucker += `<circle cx="${r(118 + z() * 80)}" cy="${r(128 + z() * 30)}" r="${r(0.4 + z() * 0.6)}" fill="${F.schnee[0]}" opacity="${r(0.6 + z() * 0.4)}"/>`;
      return (
        teller(t, 156, 152, 80, 23) +
        stuecke +
        rosinen +
        `<ellipse cx="156" cy="140" rx="34" ry="9" fill="${F.schnee[0]}" opacity=".45" filter="url(#hauch)"/>` +
        zucker +
        // Apfelmus-Schale
        schatten(258, 174, 22, 4) +
        `<path d="M236 162h44q-2 14-22 14t-22-14z" fill="${t.lg(
          [
            [0, F.mitte[0]],
            [0.4, F.mitte[1]],
            [1, F.nah[0]],
          ],
          0,
          0,
          1,
          0,
        )}"/>` +
        `<ellipse cx="258" cy="162" rx="22" ry="5" fill="${F.mitte[2]}"/>` +
        `<ellipse cx="258" cy="162.5" rx="19" ry="3.8" fill="${t.rg([
          [0, F.sand[0]],
          [1, F.sand[2]],
        ])}"/>` +
        `<circle cx="254" cy="162" r=".8" fill="${F.erde[1]}"/><circle cx="262" cy="163" r=".7" fill="${F.erde[1]}"/><circle cx="259" cy="161.5" r=".6" fill="${F.erde[1]}"/>` +
        `<path d="M240 165q6 7 14 8" fill="none" stroke="${F.schnee[0]}" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>` +
        // Gabel liegt vorn links
        gabel(t, 14, 182, -3)
      );
    },
    salat: (t, z) => {
      const schale = t.lg(
        [
          [0, F.mitte[0]],
          [0.3, F.mitte[1]],
          [1, F.nah[0]],
        ],
        0,
        0,
        1,
        0,
      );
      let blaetter = "";
      for (let i = 0; i < 26; i++) {
        const x = r(106 + z() * 108);
        const y = r(98 + z() * 22);
        const f = [F.wiese[2], F.wiese[3], F.wiese[4], F.wiese[1]][i % 4];
        const g = r(-50 + z() * 100);
        blaetter += `<g transform="rotate(${g} ${x} ${y})"><path d="M${x} ${y + 16}q-16-18-2-34q18 14 2 34z" fill="${f}"/><path d="M${x} ${y + 13}q-3-12 -1-27" stroke="${F.wiese[0]}" stroke-width=".7" fill="none" opacity=".7"/></g>`;
      }
      const tomate = (x, y) =>
        `<circle cx="${x}" cy="${y}" r="6.5" fill="${t.rg(
          [
            [0, F.glut],
            [0.5, F.rot],
            [1, F.erde[3]],
          ],
          0.35,
          0.3,
          0.75,
        )}"/><path d="M${x - 4.5} ${y}a4.5 3 0 0 0 9 0z" fill="${F.glut}" opacity=".6"/><circle cx="${x - 2}" cy="${y - 2.5}" r="1.3" fill="${F.schnee[0]}" opacity=".6"/>`;
      const gurke = (x, y) =>
        `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="${F.wiese[4]}"/><ellipse cx="${x}" cy="${y}" rx="5.6" ry="3" fill="${F.wiese[0]}"/><ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.4" fill="${F.wiese[1]}"/>`;
      return (
        // Salatbesteck hinten
        `<path d="M196 118l40-54" stroke="${t.lg([
          [0, F.sand[2]],
          [1, F.erde[1]],
        ])}" stroke-width="4" stroke-linecap="round"/>` +
        `<ellipse cx="238" cy="59" rx="6" ry="9" fill="${F.erde[0]}" transform="rotate(36 238 59)"/>` +
        `<path d="M206 118l20-58" stroke="${F.erde[0]}" stroke-width="4" stroke-linecap="round"/>` +
        `<path d="M222 62l4-12M226 63l4-11M230 64l3-11" stroke="${F.erde[0]}" stroke-width="2.2" stroke-linecap="round"/>` +
        schatten(160, 164, 64, 9) +
        blaetter +
        tomate(130, 112) +
        tomate(174, 106) +
        tomate(198, 116) +
        tomate(150, 104) +
        gurke(154, 110) +
        gurke(188, 113) +
        gurke(118, 118) +
        `<ellipse cx="164" cy="116" rx="7" ry="3" fill="none" stroke="${F.schnee[0]}" stroke-width="1.4" opacity=".9"/>` +
        `<ellipse cx="124" cy="121" rx="6" ry="2.5" fill="none" stroke="${F.schnee[0]}" stroke-width="1.2" opacity=".8"/>` +
        // Schale
        `<path d="M94 122h132q-6 42-66 42t-66-42z" fill="${schale}"/>` +
        `<path d="M102 130q8 24 40 32" fill="none" stroke="${F.schnee[0]}" stroke-width="3" stroke-linecap="round" opacity=".3"/>` +
        `<ellipse cx="160" cy="122" rx="66" ry="7.5" fill="${F.mitte[0]}"/>` +
        `<path d="M95 121.5A66 7.5 0 0 1 200 115" fill="none" stroke="${F.schnee[0]}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>` +
        // Dressing-Fläschchen und Pfefferkörner
        schatten(258, 172, 10, 3) +
        `<path d="M250 146h16v24q0 4-4 4h-8q-4 0-4-4z" fill="${F.sand[0]}" opacity=".9"/>` +
        `<path d="M250 156h16v14q0 4-4 4h-8q-4 0-4-4z" fill="${F.sand[2]}"/>` +
        `<rect x="254" y="138" width="8" height="9" rx="2" fill="${F.nah[0]}"/>` +
        `<rect x="252" y="148" width="2.4" height="22" rx="1.2" fill="${F.schnee[0]}" opacity=".6"/>` +
        `<circle cx="76" cy="176" r="1.2" fill="${F.erde[3]}"/><circle cx="82" cy="179" r="1" fill="${F.erde[3]}"/><circle cx="70" cy="180" r="1.1" fill="${F.erde[3]}"/>`
      );
    },
    jause: (t, z) => {
      const kaese = t.lg([
        [0, F.sand[1]],
        [1, F.sand[2]],
      ]);
      let loecher = "";
      for (const [x, y, rr] of [
        [176, 140, 2.4],
        [186, 146, 1.6],
        [170, 150, 1.8],
        [192, 138, 1.2],
      ])
        loecher += `<ellipse cx="${x}" cy="${y}" rx="${rr}" ry="${r(rr * 0.75)}" fill="${F.glut}" opacity=".45"/>`;
      // Brotscheibe liegt flach auf dem Brett (von schräg oben).
      const scheibe = (x, y, dreh) =>
        `<g transform="rotate(${dreh} ${x} ${y})">` +
        `<ellipse cx="${x + 1}" cy="${y + 2}" rx="17" ry="6.6" fill="${F.nah[1]}" opacity=".3" filter="url(#fein)"/>` +
        `<ellipse cx="${x}" cy="${y + 1}" rx="17" ry="6.6" fill="${F.erde[2]}"/>` +
        `<ellipse cx="${x}" cy="${y}" rx="17" ry="6.6" fill="${F.erde[0]}"/>` +
        `<ellipse cx="${x - 0.5}" cy="${y - 0.2}" rx="14.6" ry="5.2" fill="${t.rg(
          [
            [0, F.sand[0]],
            [1, F.sand[1]],
          ],
        )}"/>` +
        `<ellipse cx="${x - 5}" cy="${y - 1}" rx="1.2" ry=".6" fill="${F.sand[2]}"/><ellipse cx="${x + 4}" cy="${y + 1}" rx="1.4" ry=".7" fill="${F.sand[2]}"/><ellipse cx="${x + 1}" cy="${y - 2}" rx=".9" ry=".5" fill="${F.sand[2]}"/><ellipse cx="${x - 8}" cy="${y + 1.5}" rx=".8" ry=".4" fill="${F.sand[2]}"/>` +
        `</g>`;
      const radieschen = (x, y) =>
        `<circle cx="${x}" cy="${y}" r="4.5" fill="${t.rg(
          [
            [0, F.glut],
            [0.6, F.rot],
            [1, F.erde[3]],
          ],
          0.35,
          0.3,
        )}"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="1.1" fill="${F.schnee[0]}" opacity=".6"/>`;
      let flasche = "";
      flasche +=
        schatten(264, 168, 12, 3.5) +
        `<rect x="254" y="98" width="20" height="70" rx="7" fill="${t.lg(
          [
            [0, F.fern[0]],
            [0.35, F.fern[1]],
            [1, F.mitte[1]],
          ],
          0,
          0,
          1,
          0,
        )}" opacity=".95"/>` +
        `<rect x="254" y="122" width="20" height="46" rx="7" fill="${F.mitte[0]}" opacity=".35"/>` +
        `<rect x="258" y="102" width="3.5" height="62" rx="1.7" fill="${F.schnee[0]}" opacity=".6"/>` +
        `<rect x="256" y="86" width="16" height="13" rx="3" fill="${F.nah[0]}"/><rect x="258" y="88" width="5" height="3" rx="1.5" fill="${F.mitte[1]}"/>`;
      return (
        brett(t, 70, 136, 162, 30, 10) +
        scheibe(104, 152, -6) +
        scheibe(126, 146, 4) +
        // Käse-Keil
        `<path d="M162 156l40-8-6-20-34 8z" fill="${F.glut}" opacity=".35" transform="translate(1.5 2)"/>` +
        `<path d="M160 154l40-8-4-18-36 8z" fill="${kaese}"/>` +
        `<path d="M160 136l36-8 4 18" fill="none" stroke="${F.sand[0]}" stroke-width="1" opacity=".8"/>` +
        loecher +
        // Gurkenscheiben
        `<ellipse cx="214" cy="152" rx="7" ry="3.6" fill="${F.wiese[4]}"/><ellipse cx="214" cy="151.6" rx="5.6" ry="2.7" fill="${F.wiese[0]}"/>` +
        `<ellipse cx="222" cy="146" rx="7" ry="3.6" fill="${F.wiese[4]}"/><ellipse cx="222" cy="145.6" rx="5.6" ry="2.7" fill="${F.wiese[0]}"/>` +
        radieschen(150, 156) +
        radieschen(142, 160) +
        blatt(150, 150, 9, -50, F.wiese[3], F.wiese[1]) +
        apfel(t, 236, 168, 0.85) +
        flasche +
        // Brotkrümel
        `<circle cx="92" cy="174" r="1" fill="${F.erde[0]}"/><circle cx="98" cy="178" r=".8" fill="${F.sand[2]}"/><circle cx="86" cy="180" r=".9" fill="${F.erde[0]}"/>`
      );
    },
  };
  /** Motive mit Beiwerk rechts etwas nach links, damit nichts am Rand klebt. */
  const VERSATZ = { fruehstueck: -12, jause: -10 };
  let seed = 41;
  for (const [art, motiv] of Object.entries(motive)) {
    const defs = [FILTER];
    const t = werkzeug(defs);
    const z = zufall(seed * 7);
    // Motiv etwas größer, Standlinie bleibt (Sichtung 19.12.).
    const inhalt =
      grund(t, seed++) +
      `<g transform="translate(${160 + (VERSATZ[art] ?? 0)} 150) scale(1.2) translate(-160 -150)">${motiv(t, z)}</g>` +
      vignette(t);
    schreiben(`rezepte/${art}.svg`, svg(w, h, defs, inhalt));
  }

  /* ── Elternbriefe (Block F1, 19.12.): Briefpapier-Stillleben je Vorlage ──
   * Gleicher Tisch, gleiches Licht wie die Rezepte. Papier liegt flach
   * (perspektivisch gestaucht, enger Kontaktschatten), Stehendes (Tasse,
   * Wecker, Sparschwein, Kamera, Zapfen) hat einen Schlagschatten nach rechts.
   * Keine Schrift: Zeilen auf dem Papier sind nur angedeutete Striche.
   */
  const PAPIER = [F.schnee[0], F.sand[0]];
  /** Flach auf dem Tisch: verschoben, gestaucht, gedreht; `formen(farbe|null)`. */
  const flach = (x, y, winkel, formen, stauchung = 0.5) => {
    const lage = `translate(${x} ${y}) scale(1 ${stauchung}) rotate(${winkel})`;
    return (
      `<g transform="translate(1.2 2) ${lage}" opacity=".34" filter="url(#fein)">${formen(F.nah[1])}</g>` +
      `<g transform="${lage}">${formen(null)}</g>`
    );
  };
  /** Ein Blatt mit angedeuteten Zeilen, Mitte (0, 0). */
  const blattPapier = (t, b, hh, { zeilen = 6, kopf = true } = {}) => {
    const papier = t.lg(
      [
        [0, PAPIER[0]],
        [1, PAPIER[1]],
      ],
      0,
      0,
      1,
      1,
    );
    return (a) => {
      if (a)
        return `<rect x="${-b / 2}" y="${-hh / 2}" width="${b}" height="${hh}" rx="1.5" fill="${a}"/>`;
      let s = `<rect x="${-b / 2}" y="${-hh / 2}" width="${b}" height="${hh}" rx="1.5" fill="${papier}"/>`;
      const links = -b / 2 + b * 0.12;
      let y = -hh / 2 + hh * 0.14;
      if (kopf) {
        s += `<rect x="${links}" y="${r(y)}" width="${r(b * 0.36)}" height="${r(hh * 0.05)}" rx="1" fill="${F.mitte[1]}" opacity=".75"/>`;
        y += hh * 0.12;
      }
      for (let i = 0; i < zeilen; i++) {
        const breite = b * (i === zeilen - 1 ? 0.45 : 0.76 - (i % 3) * 0.06);
        s += `<rect x="${links}" y="${r(y)}" width="${r(breite)}" height="${r(hh * 0.022 + 0.6)}" rx=".6" fill="${F.mitte[2]}" opacity=".32"/>`;
        y += hh * 0.085;
      }
      return s;
    };
  };
  /** Briefumschlag von oben, Klappe offen oder zu; Mitte (0, 0). */
  const umschlag = (t, b, hh, { offen = false, marke } = {}) => {
    const grund = t.lg(
      [
        [0, F.sand[0]],
        [1, F.sand[1]],
      ],
      0,
      0,
      1,
      1,
    );
    const klappe = t.lg(
      [
        [0, F.sand[1]],
        [1, F.sand[2]],
      ],
      0,
      0,
      0,
      1,
    );
    return (a) => {
      const rahmen = `<rect x="${-b / 2}" y="${-hh / 2}" width="${b}" height="${hh}" rx="2" fill="${a ?? grund}"/>`;
      if (a) return rahmen;
      const l = -b / 2;
      const o = -hh / 2;
      let s = rahmen;
      // Seitenfalze
      s += `<path d="M${l} ${o + hh}L0 ${r(o + hh * 0.42)}L${-l} ${o + hh}" fill="none" stroke="${F.sand[2]}" stroke-width=".9" opacity=".7"/>`;
      s += offen
        ? `<path d="M${l} ${o}L0 ${r(o - hh * 0.55)}L${-l} ${o}Z" fill="${klappe}"/><path d="M${l} ${o}L0 ${r(o - hh * 0.55)}L${-l} ${o}" fill="none" stroke="${F.sand[0]}" stroke-width=".8" opacity=".8"/>`
        : `<path d="M${l} ${o}L0 ${r(o + hh * 0.52)}L${-l} ${o}Z" fill="${klappe}"/><path d="M${l + 1} ${o + 0.8}L0 ${r(o + hh * 0.5)}L${-l - 1} ${o + 0.8}" fill="none" stroke="${F.sand[0]}" stroke-width=".7" opacity=".8"/>`;
      if (marke) s += marke(-l - b * 0.24, o + hh * 0.1, b * 0.18, hh * 0.3);
      return s;
    };
  };
  /** Briefmarke mit gezacktem Rand und kleinem Motiv. */
  const briefmarke = (motiv) => (x, y, b, hh) => {
    let zacken = "";
    for (let i = 0; i <= 6; i++) {
      zacken += `<circle cx="${r(x + (b * i) / 6)}" cy="${r(y)}" r=".9" fill="${F.sand[1]}"/><circle cx="${r(x + (b * i) / 6)}" cy="${r(y + hh)}" r=".9" fill="${F.sand[1]}"/>`;
    }
    return (
      `<rect x="${r(x)}" y="${r(y)}" width="${r(b)}" height="${r(hh)}" fill="${F.schnee[0]}"/>` +
      `<rect x="${r(x + 1.4)}" y="${r(y + 1.4)}" width="${r(b - 2.8)}" height="${r(hh - 2.8)}" fill="${F.fern[0]}"/>` +
      motiv(x + b / 2, y + hh - 2.2, Math.min(b, hh)) +
      zacken
    );
  };
  /** Kleines Zelt für die Briefmarke, (x, y) = Mitte unten. */
  const markenZelt = (x, y, s) =>
    `<path d="M${r(x - s * 0.34)} ${r(y)}L${r(x)} ${r(y - s * 0.5)}L${r(x + s * 0.34)} ${r(y)}Z" fill="${F.rot}"/>` +
    `<path d="M${r(x)} ${r(y - s * 0.5)}L${r(x + s * 0.34)} ${r(y)}H${r(x + s * 0.08)}Z" fill="${F.nah[0]}" opacity=".35"/>` +
    `<path d="M${r(x - s * 0.36)} ${r(y)}H${r(x + s * 0.36)}" stroke="${F.wiese[4]}" stroke-width="1.2"/>`;
  /** Stift, flach liegend; (x, y) = hinteres Ende. */
  const stift = (t, x, y, winkel, farbe = F.mitte[1]) => {
    const lack = t.lg(
      [
        [0, F.schnee[1]],
        [0.25, farbe],
        [1, F.nah[0]],
      ],
      0,
      0,
      0,
      1,
    );
    return `<g transform="rotate(${winkel} ${x} ${y})">${liegt(
      (a) =>
        `<rect x="${x}" y="${y - 2.2}" width="52" height="4.4" rx="2.2" fill="${a ?? lack}"/>` +
        `<path d="M${x + 52} ${y - 2.2}l10 2.2-10 2.2z" fill="${a ?? F.sand[1]}"/>` +
        (a
          ? ""
          : `<path d="M${x + 59} ${y - 0.7}l3 .7-3 .7z" fill="${F.nah[1]}"/>` +
            `<rect x="${x + 4}" y="${y - 3.2}" width="18" height="1.6" rx=".8" fill="${F.schnee[1]}" opacity=".9"/>` +
            `<path d="M${x + 3} ${y - 1.2}h46" stroke="${F.schnee[0]}" stroke-width=".7" stroke-linecap="round" opacity=".6"/>`),
    )}</g>`;
  };
  /** Tannenzweig, flach liegend. */
  const zweig = (x, y, l, winkel) => {
    let nadeln = "";
    for (let i = 1; i < 9; i++) {
      const px = r((l * i) / 9);
      nadeln += `<path d="M${px} 0l${r(5 - i * 0.3)} -4.5M${px} 0l${r(5 - i * 0.3)} 4.5" stroke="${i % 2 ? F.mitte[2] : F.nah[0]}" stroke-width="1.5" stroke-linecap="round"/>`;
    }
    const form = (a) =>
      `<g transform="translate(${x} ${y}) rotate(${winkel})">` +
      (a
        ? `<path d="M0 0H${l}" stroke="${a}" stroke-width="9" stroke-linecap="round"/>`
        : `<path d="M0 0H${l}" stroke="${F.erde[2]}" stroke-width="1.6" stroke-linecap="round"/>${nadeln}`) +
      `</g>`;
    return (
      `<g transform="translate(1 1.6)" opacity=".3" filter="url(#fein)">${form(F.nah[1])}</g>` +
      form(null)
    );
  };
  /** Tannenzapfen, liegend auf der Seite. */
  const zapfen = (t, x, y) => {
    const holz = t.lg([
      [0, F.erde[0]],
      [1, F.erde[3]],
    ]);
    let schuppen = "";
    for (let i = 0; i < 4; i++)
      for (let k = -1; k <= 1; k++)
        schuppen += `<path d="M${r(x - 9 + i * 5.2)} ${r(y - 3 + k * 3)}q2.6 -1.6 3.6 .4" fill="none" stroke="${F.sand[2]}" stroke-width=".8" opacity=".75"/>`;
    return (
      schatten(x, y + 4.5, 13, 3) +
      `<ellipse cx="${x}" cy="${y}" rx="13" ry="6.2" fill="${holz}"/>` +
      schuppen +
      `<path d="M${x + 12} ${y}l4 -.6" stroke="${F.erde[3]}" stroke-width="1.4" stroke-linecap="round"/>`
    );
  };
  /** Herbstblatt, flach liegend. */
  const herbstblatt = (x, y, l, winkel, farbe) =>
    flach(
      x,
      y,
      winkel,
      (a) =>
        a
          ? `<path d="M0 0q${r(l * 0.5)} -${r(l * 0.55)} ${l} 0q-${r(l * 0.5)} ${r(l * 0.55)} -${l} 0z" fill="${a}"/>`
          : `<path d="M0 0q${r(l * 0.5)} -${r(l * 0.55)} ${l} 0q-${r(l * 0.5)} ${r(l * 0.55)} -${l} 0z" fill="${farbe}"/>` +
            `<path d="M-3 0H${r(l * 0.92)}M${r(l * 0.35)} 0l${r(l * 0.18)} -${r(l * 0.2)}M${r(l * 0.35)} 0l${r(l * 0.18)} ${r(l * 0.2)}M${r(l * 0.6)} 0l${r(l * 0.14)} -${r(l * 0.14)}M${r(l * 0.6)} 0l${r(l * 0.14)} ${r(l * 0.14)}" stroke="${F.erde[2]}" stroke-width=".8" stroke-linecap="round" opacity=".55"/>`,
      0.55,
    );
  /** Sofortbild mit kleiner Landschaft, Mitte (0, 0). */
  const sofortbild = (t, b) => {
    const himmel = t.lg([
      [0, F.himmel[0]],
      [1, F.himmel[2]],
    ]);
    return (a) => {
      if (a)
        return `<rect x="${-b / 2}" y="${-b * 0.6}" width="${b}" height="${b * 1.2}" rx="1" fill="${a}"/>`;
      const ib = b * 0.84;
      const ix = -ib / 2;
      const iy = -b * 0.52;
      return (
        `<rect x="${-b / 2}" y="${-b * 0.6}" width="${b}" height="${b * 1.2}" rx="1" fill="${F.schnee[0]}"/>` +
        `<rect x="${r(ix)}" y="${r(iy)}" width="${r(ib)}" height="${r(ib)}" fill="${himmel}"/>` +
        `<path d="M${r(ix)} ${r(iy + ib * 0.62)}q${r(ib * 0.3)} -${r(ib * 0.22)} ${r(ib * 0.55)} -${r(ib * 0.06)}t${r(ib * 0.45)} -${r(ib * 0.08)}V${r(iy + ib)}H${r(ix)}Z" fill="${F.mitte[0]}"/>` +
        `<path d="M${r(ix)} ${r(iy + ib * 0.78)}q${r(ib * 0.4)} -${r(ib * 0.1)} ${r(ib)} 0V${r(iy + ib)}H${r(ix)}Z" fill="${F.wiese[3]}"/>` +
        `<path d="M${r(-ib * 0.12)} ${r(iy + ib * 0.74)}l${r(ib * 0.12)} -${r(ib * 0.2)} ${r(ib * 0.12)} ${r(ib * 0.2)}z" fill="${F.rot}"/>` +
        `<circle cx="${r(ib * 0.28)}" cy="${r(iy + ib * 0.22)}" r="${r(ib * 0.08)}" fill="${F.gelb}"/>`
      );
    };
  };
  /** Becher mit Henkel und Dampf; (x, y) = Mitte des Bodens. */
  const becher = (t, x, y) => {
    const glasur = t.lg(
      [
        [0, F.mitte[0]],
        [0.5, F.mitte[1]],
        [1, F.nah[0]],
      ],
      0,
      0,
      1,
      0,
    );
    return (
      schatten(x, y, 17, 5) +
      `<path d="M${x + 15} ${y - 26}q12 0 12 9t-12 9" fill="none" stroke="${F.mitte[2]}" stroke-width="4.2"/>` +
      `<path d="M${x - 16} ${y - 34}h32v28q0 6 -6 6h-20q-6 0 -6 -6z" fill="${glasur}"/>` +
      `<ellipse cx="${x}" cy="${y - 34}" rx="16" ry="4.6" fill="${F.nah[0]}"/>` +
      `<ellipse cx="${x}" cy="${y - 33.4}" rx="13.6" ry="3.4" fill="${F.erde[2]}"/>` +
      `<ellipse cx="${x - 3}" cy="${y - 34.2}" rx="5" ry="1" fill="${F.sand[1]}" opacity=".45"/>` +
      glanz(`M${x - 12} ${y - 30}h3v20q0 3 -3 3z`, 0.4) +
      dampf([x - 5, x + 5], y - 38, 30)
    );
  };
  /** Wecker auf zwei Füßen; (x, y) = Standfläche. */
  const wecker = (t, x, y) => {
    const gehaeuse = t.rg(
      [
        [0, F.rot],
        [1, "#7c1f1d"],
      ],
      0.35,
      0.3,
      0.75,
    );
    const ziffer = t.rg(
      [
        [0, F.schnee[0]],
        [1, F.schnee[2]],
      ],
      0.4,
      0.35,
      0.7,
    );
    let striche = "";
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      striche += `<path d="M${r(x + Math.sin(a) * 13)} ${r(y - 26 - Math.cos(a) * 13)}L${r(x + Math.sin(a) * 15)} ${r(y - 26 - Math.cos(a) * 15)}" stroke="${F.nah[1]}" stroke-width="${i % 3 ? 0.7 : 1.3}"/>`;
    }
    return (
      schatten(x, y, 20, 4.5) +
      `<path d="M${x - 12} ${y - 9}l-6 9M${x + 12} ${y - 9}l6 9" stroke="${F.nah[1]}" stroke-width="2.6" stroke-linecap="round"/>` +
      `<circle cx="${x - 13}" cy="${y - 45}" r="7" fill="${gehaeuse}"/><circle cx="${x + 13}" cy="${y - 45}" r="7" fill="${gehaeuse}"/>` +
      `<path d="M${x} ${y - 46}v-6" stroke="${F.nah[1]}" stroke-width="2"/>` +
      `<circle cx="${x}" cy="${y - 26}" r="20" fill="${gehaeuse}"/>` +
      `<circle cx="${x}" cy="${y - 26}" r="16.5" fill="${ziffer}"/>` +
      striche +
      `<path d="M${x} ${y - 26}V${y - 37}M${x} ${y - 26}l8 4" stroke="${F.nah[1]}" stroke-width="1.6" stroke-linecap="round"/>` +
      `<circle cx="${x}" cy="${y - 26}" r="1.4" fill="${F.rot}"/>` +
      glanz(`M${x - 14} ${y - 34}a17 17 0 0 1 9 -9l1 2a15 15 0 0 0 -8 8z`, 0.55)
    );
  };
  /** Sparschwein auf vier Beinen; (x, y) = Standfläche. */
  const sparschwein = (t, x, y) => {
    const rosa = t.rg(
      [
        [0, "#f2b8ad"],
        [1, "#c97b6f"],
      ],
      0.35,
      0.3,
      0.8,
    );
    return (
      schatten(x, y, 30, 5.5) +
      `<path d="M${x - 20} ${y - 9}v9M${x - 8} ${y - 7}v7M${x + 10} ${y - 7}v7M${x + 20} ${y - 9}v9" stroke="#b56a5f" stroke-width="5.5" stroke-linecap="round"/>` +
      `<ellipse cx="${x}" cy="${y - 24}" rx="30" ry="20" fill="${rosa}"/>` +
      `<path d="M${x - 6} ${y - 41}l5 -9 6 8z" fill="#c97b6f"/>` +
      `<ellipse cx="${x + 30}" cy="${y - 24}" rx="5.5" ry="7" fill="#e7a397"/>` +
      `<circle cx="${x + 29.5}" cy="${y - 26}" r="1.1" fill="#8a4a41"/><circle cx="${x + 29.5}" cy="${y - 21.5}" r="1.1" fill="#8a4a41"/>` +
      `<circle cx="${x + 16}" cy="${y - 31}" r="1.9" fill="${F.nah[1]}"/>` +
      `<rect x="${x - 9}" y="${y - 44.5}" width="14" height="2.4" rx="1.2" fill="#8a4a41"/>` +
      `<path d="M${x - 30} ${y - 26}q-7 -2 -5 -7" fill="none" stroke="#c97b6f" stroke-width="2" stroke-linecap="round"/>` +
      glanz(`M${x - 18} ${y - 34}q8 -8 20 -8q-12 3 -18 12z`, 0.5)
    );
  };
  /** Münze flach liegend oder ein Stapel; (x, y) = Mitte unten. */
  const muenzen = (t, x, y, anzahl) => {
    const gold = t.lg(
      [
        [0, "#f6d77a"],
        [0.5, F.gelb],
        [1, F.glut],
      ],
      0,
      0,
      1,
      0,
    );
    let s = schatten(x, y, 11, 3.2);
    for (let i = 0; i < anzahl; i++) {
      const yy = y - i * 3.2;
      s += `<path d="M${x - 11} ${yy - 3.2}v3.2a11 4 0 0 0 22 0v-3.2z" fill="${F.glut}"/><ellipse cx="${x}" cy="${yy - 3.2}" rx="11" ry="4" fill="${gold}"/>`;
    }
    const oben = y - anzahl * 3.2;
    return (
      s +
      `<ellipse cx="${x}" cy="${oben}" rx="7.4" ry="2.5" fill="none" stroke="${F.glut}" stroke-width=".8" opacity=".7"/>`
    );
  };
  /** Kamera, stehend; (x, y) = Standfläche. */
  const kamera = (t, x, y) => {
    const koerper = t.lg([
      [0, F.mitte[2]],
      [1, F.nah[1]],
    ]);
    const linse = t.rg(
      [
        [0, F.fern[1]],
        [0.45, F.nah[0]],
        [1, F.nah[1]],
      ],
      0.38,
      0.35,
      0.65,
    );
    return (
      schatten(x, y, 34, 5) +
      `<rect x="${x - 34}" y="${y - 42}" width="68" height="42" rx="7" fill="${koerper}"/>` +
      `<rect x="${x - 34}" y="${y - 30}" width="68" height="16" fill="${F.erde[2]}" opacity=".55"/>` +
      `<path d="M${x - 14} ${y - 42}l4 -7h20l4 7z" fill="${F.nah[0]}"/>` +
      `<rect x="${x + 18}" y="${y - 48}" width="10" height="5" rx="1.6" fill="${F.nah[0]}"/>` +
      `<circle cx="${x}" cy="${y - 21}" r="16" fill="${F.schnee[2]}"/>` +
      `<circle cx="${x}" cy="${y - 21}" r="13" fill="${linse}"/>` +
      `<circle cx="${x - 4}" cy="${y - 25}" r="3.4" fill="${F.schnee[0]}" opacity=".55"/>` +
      `<circle cx="${x + 25}" cy="${y - 35}" r="2.4" fill="${F.gelb}"/>` +
      glanz(`M${x - 31} ${y - 39}h18v2h-18z`, 0.35)
    );
  };
  /** Aufsteller-Karte (geknickt, steht von selbst); (x, y) = Mitte vorne unten. */
  const aufsteller = (t, x, y, muster) => {
    const karte = t.lg(
      [
        [0, PAPIER[0]],
        [1, F.sand[1]],
      ],
      0,
      0,
      0,
      1,
    );
    return (
      `<path d="M${x - 34} ${y}L${x - 24} ${y - 50}H${x + 30}L${x + 40} ${y - 4}Z" fill="${F.nah[1]}" opacity=".22" filter="url(#weich)"/>` +
      `<path d="M${x - 26} ${y - 52}H${x + 28}L${x + 34} ${y - 8}H${x - 20}Z" fill="${F.sand[2]}"/>` +
      `<path d="M${x - 32} ${y}L${x - 26} ${y - 52}H${x + 28}L${x + 34} ${y}Z" fill="${karte}"/>` +
      `<path d="M${x - 32} ${y}H${x + 34}" stroke="${F.nah[1]}" stroke-width="1.2" opacity=".35"/>` +
      muster(x, y - 26)
    );
  };
  /** Abreißkalender auf einem Holzfuß; (x, y) = Standfläche. */
  const tischkalender = (t, x, y, tagFarbe = F.rot) => {
    const fuss = t.lg([
      [0, F.sand[2]],
      [1, F.erde[1]],
    ]);
    const blatt = t.lg([
      [0, F.schnee[0]],
      [1, F.sand[0]],
    ]);
    return (
      schatten(x, y, 28, 5) +
      `<path d="M${x - 28} ${y}h56l-4 -8h-48z" fill="${fuss}"/>` +
      `<rect x="${x - 22}" y="${y - 52}" width="44" height="46" rx="2" fill="${F.sand[1]}"/>` +
      `<rect x="${x - 21}" y="${y - 54}" width="42" height="46" rx="2" fill="${blatt}"/>` +
      `<rect x="${x - 21}" y="${y - 54}" width="42" height="12" rx="2" fill="${tagFarbe}"/>` +
      `<circle cx="${x - 10}" cy="${y - 54}" r="1.8" fill="${F.nah[1]}"/><circle cx="${x + 10}" cy="${y - 54}" r="1.8" fill="${F.nah[1]}"/>` +
      `<rect x="${x - 9}" y="${y - 36}" width="18" height="15" rx="2" fill="${F.mitte[1]}" opacity=".8"/>` +
      `<rect x="${x - 14}" y="${y - 16}" width="28" height="2" rx="1" fill="${F.mitte[2]}" opacity=".3"/>`
    );
  };

  const briefMotive = {
    lager: (t) =>
      zweig(50, 186, 52, -8) +
      flach(118, 150, -14, blattPapier(t, 66, 48, { zeilen: 4 })) +
      flach(
        172,
        158,
        6,
        umschlag(t, 88, 56, { marke: briefmarke(markenZelt) }),
      ) +
      zapfen(t, 244, 174),
    aktion: (t, z) => {
      let konfetti = "";
      const farben = [F.rot, F.gelb, F.mitte[1], F.wiese[3]];
      for (let i = 0; i < 9; i++)
        konfetti += flach(
          r(96 + z() * 140),
          r(160 + z() * 20),
          r(z() * 90),
          (a) =>
            `<rect x="-2.4" y="-1.4" width="4.8" height="2.8" rx=".6" fill="${a ?? farben[i % 4]}"/>`,
          0.55,
        );
      return (
        konfetti +
        aufsteller(
          t,
          160,
          160,
          (x, y) =>
            `<circle cx="${x}" cy="${y}" r="13" fill="${F.mitte[0]}" opacity=".5"/>` +
            `<path d="${stern(x, y, 10, 4.4)}" fill="${F.gelb}"/>` +
            `<rect x="${x - 18}" y="${y + 16}" width="36" height="2" rx="1" fill="${F.mitte[2]}" opacity=".35"/>`,
        ) +
        flach(234, 170, 14, blattPapier(t, 40, 28, { zeilen: 2 }))
      );
    },
    elternabend: (t) => {
      const kreis = (a) => {
        const papier = blattPapier(t, 84, 60, { zeilen: 0, kopf: true })(a);
        if (a) return papier;
        let stuehle = "";
        for (let i = 0; i < 8; i++) {
          const w8 = (i * Math.PI) / 4;
          stuehle += `<rect x="${r(Math.cos(w8) * 16 - 2.6)}" y="${r(4 + Math.sin(w8) * 13 - 2.6)}" width="5.2" height="5.2" rx="1.4" fill="${i % 2 ? F.mitte[1] : F.rot}" opacity=".75"/>`;
        }
        return (
          papier +
          `<circle cx="0" cy="4" r="6" fill="${F.gelb}" opacity=".6"/>` +
          stuehle
        );
      };
      return (
        flach(132, 158, -5, kreis) +
        stift(t, 92, 182, -8, F.rot) +
        becher(t, 226, 168)
      );
    },
    jahr: (t) =>
      herbstblatt(90, 170, 26, -20, F.glut) +
      herbstblatt(108, 182, 22, 35, F.rot) +
      flach(150, 168, 6, blattPapier(t, 64, 44, { zeilen: 3 })) +
      tischkalender(t, 214, 166, F.glut) +
      herbstblatt(252, 182, 20, -60, F.gelb),
    erinnerung: (t) =>
      flach(122, 164, -10, umschlag(t, 82, 52)) +
      stift(t, 70, 188, -4) +
      wecker(t, 214, 174),
    dank: (t) =>
      flach(118, 160, -12, (a) => {
        const karte = blattPapier(t, 70, 52, { zeilen: 0, kopf: false })(a);
        if (a) return karte;
        return (
          karte +
          `<path d="M0 8c-14 -9 -16 -18 -9 -22c4 -2 8 0 9 3c1 -3 5 -5 9 -3c7 4 5 13 -9 22z" fill="${F.rot}"/>` +
          `<path d="M-6 -12c2 -1 4 0 5 2" stroke="${F.schnee[0]}" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/>`
        );
      }) +
      flach(206, 156, 10, sofortbild(t, 46)) +
      herbstblatt(250, 182, 18, -30, F.wiese[4]),
    zahlung: (t) =>
      flach(108, 170, -6, umschlag(t, 70, 44)) +
      sparschwein(t, 186, 172) +
      muenzen(t, 246, 182, 4) +
      flach(
        230,
        190,
        0,
        (a) =>
          `<circle r="9" fill="${a ?? F.gelb}"/>${a ? "" : `<circle r="6" fill="none" stroke="${F.glut}" stroke-width=".8"/>`}`,
        0.45,
      ),
    foto: (t) =>
      flach(112, 168, -9, blattPapier(t, 70, 50, { zeilen: 4 })) +
      flach(150, 182, 14, sofortbild(t, 34)) +
      kamera(t, 222, 170),
    leer: (t) =>
      flach(130, 162, -4, blattPapier(t, 76, 54, { zeilen: 0, kopf: false })) +
      flach(138, 156, 3, blattPapier(t, 76, 54, { zeilen: 0, kopf: false })) +
      stift(t, 92, 190, -6, F.mitte[1]) +
      flach(236, 168, 12, umschlag(t, 56, 36)),
    // Block F2 (20.12.): Protokoll des Elternabends, am Ende, damit die
    // Zufallsfolge der anderen Motive gleich bleibt.
    protokoll: (t) =>
      flach(112, 160, -9, blattPapier(t, 70, 52, { zeilen: 7 })) +
      flach(168, 166, 7, blattPapier(t, 62, 46, { zeilen: 5 })) +
      stift(t, 200, 190, 16, F.rot) +
      becher(t, 250, 166),
  };
  let briefSeed = 71;
  for (const [art, motiv] of Object.entries(briefMotive)) {
    const defs = [FILTER];
    const t = werkzeug(defs);
    const z = zufall(briefSeed * 5);
    const inhalt =
      grund(t, briefSeed++) +
      `<g transform="translate(160 166) scale(1.25) translate(-160 -166)">${motiv(t, z)}</g>` +
      vignette(t);
    schreiben(`briefe/${art}.svg`, svg(w, h, defs, inhalt));
  }
}

console.log("Bilder geschrieben nach", ziel);
