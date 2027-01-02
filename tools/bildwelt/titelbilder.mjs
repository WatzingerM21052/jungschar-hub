// Titelbilder, Album-Cover, Abzeichen und der Hausschuh der Bildwelt
// (Grafik-Durchsicht 23.12.2026): Himmel mit Licht, gestaffelte Tiefe,
// Bäume mit Licht- und Schattenseite, Abzeichen wie gestickte Aufnäher.
//
// Aufruf aus dem Repo-Wurzelordner:  node tools/bildwelt/titelbilder.mjs
// Die Dateien landen unter apps/web/static/bilder/. Alles ist eigene Grafik,
// ohne Personen, Schrift oder fremde Vorlagen. Gleicher Aufruf, gleiche Bilder.
//
// Aktionsbilder werden auf der Detailseite bis 3:1 beschnitten: Wichtiges
// gehört bei 1200 × 800 zwischen y 230 und 575.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ziel = new URL("../../apps/web/static/bilder/", import.meta.url);

const r = (n) => Math.round(n * 10) / 10;
const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const T = Math.PI * 2;
class Bild {
  constructor(w, h, seed) {
    this.w = w;
    this.h = h;
    this.z = rng(seed);
    this.d = [];
    this.k = [];
    this.n = 0;
  }
  id() {
    return "a" + this.n++;
  }
  lin(...s) {
    const i = this.id();
    this.d.push(
      `<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1">${this.st(s)}</linearGradient>`,
    );
    return `url(#${i})`;
  }
  quer(...s) {
    const i = this.id();
    this.d.push(`<linearGradient id="${i}">${this.st(s)}</linearGradient>`);
    return `url(#${i})`;
  }
  rad(farbe, a = 0.6) {
    const i = this.id();
    this.d.push(
      `<radialGradient id="${i}"><stop offset="0" stop-color="${farbe}" stop-opacity="${a}"/><stop offset=".45" stop-color="${farbe}" stop-opacity="${a * 0.35}"/><stop offset="1" stop-color="${farbe}" stop-opacity="0"/></radialGradient>`,
    );
    return `url(#${i})`;
  }
  st(s) {
    return s
      .map(
        (f, i) =>
          `<stop offset="${r((i / (s.length - 1)) * 100) / 100}" stop-color="${f}"/>`,
      )
      .join("");
  }
  weich(std) {
    this.w_ ??= {};
    if (!this.w_[std]) {
      const i = this.id();
      this.d.push(
        `<filter id="${i}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${std}"/></filter>`,
      );
      this.w_[std] = `url(#${i})`;
    }
    return this.w_[std];
  }
  add(...x) {
    this.k.push(...x);
    return this;
  }
  linie(basis, wellen) {
    return (x) =>
      basis +
      wellen.reduce(
        (s, [a, k, p]) => s + a * Math.sin((T * k * x) / this.w + p),
        0,
      );
  }
  flaeche(f, fill, extra = "") {
    let d = `M-4 ${this.h + 4}L-4 ${r(f(0))}`;
    for (let x = 0; x <= this.w; x += 10) d += `L${x} ${r(f(x))}`;
    return `<path d="${d}L${this.w + 4} ${r(f(this.w))}V${this.h + 4}Z" fill="${fill}" ${extra}/>`;
  }
  himmel(farben, sonne) {
    const { w, h } = this;
    this.add(
      `<rect width="${w}" height="${h}" fill="${this.lin(...farben)}"/>`,
    );
    if (sonne) {
      const [x, y, R, f, a, kern] = sonne;
      this.add(
        `<circle cx="${x}" cy="${y}" r="${R}" fill="${this.rad(f, a)}"/>`,
      );
      if (kern)
        this.add(`<circle cx="${x}" cy="${y}" r="${kern}" fill="${f}"/>`);
    }
  }
  wolke(x, y, s, farbe = "#fff", deck = 0.85, schatten = "#dbe9ea") {
    const i = this.id();
    this.d.push(
      `<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="${farbe}"/><stop offset="1" stop-color="${schatten}"/></linearGradient>`,
    );
    this.add(
      `<path transform="translate(${x} ${y}) scale(${s})" d="M-92 20c-22 0-24-28-2-30 0-22 28-30 42-16 10-26 52-30 64-4 20-12 44 0 42 20 26-2 30 30 4 30z" fill="url(#${i})" opacity="${deck}"/>`,
    );
  }
  voegel(x, y, s, f = "#4f7f7c") {
    this.add(
      `<path d="M${x - 10 * s} ${y}q${5 * s} ${-6 * s} ${10 * s} 0q${5 * s} ${-6 * s} ${10 * s} 0" fill="none" stroke="${f}" stroke-width="${1.8 * s}" stroke-linecap="round"/>`,
    );
  }
  // Fichte: gezackte Etagen, links Licht, rechts Schatten
  fichte(x, y, h, dunkel, licht, schnee) {
    const n = 5,
      w = h * 0.23;
    let l = `M${r(x)} ${r(y - h)}`,
      re = l,
      sn = "";
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n,
        yb = y - h + h * 0.93 * t,
        b = w * (0.3 + 0.7 * t),
        yo = yb - h * 0.055,
        in_ = b * 0.52;
      l += `L${r(x - b)} ${r(yb)}Q${r(x - b * 0.7)} ${r(yb - h * 0.012)} ${r(x - in_)} ${r(yo)}`;
      re += `L${r(x + b)} ${r(yb)}Q${r(x + b * 0.7)} ${r(yb - h * 0.012)} ${r(x + in_)} ${r(yo)}`;
      if (schnee)
        sn += `M${r(x - b)} ${r(yb)}Q${r(x - b * 0.55)} ${r(yb - h * 0.1)} ${r(x - b * 0.1)} ${r(yb - h * 0.15)}L${r(x + b * 0.2)} ${r(yb - h * 0.12)}Q${r(x - b * 0.2)} ${r(yb - h * 0.05)} ${r(x - b)} ${r(yb)}Z`;
    }
    return `<rect x="${r(x - h * 0.02)}" y="${r(y - h * 0.1)}" width="${r(h * 0.04)}" height="${r(h * 0.11)}" fill="#5d4526"/><path d="${l}L${r(x)} ${r(y - h * 0.08)}Z" fill="${licht}"/><path d="${re}L${r(x)} ${r(y - h * 0.08)}Z" fill="${dunkel}"/>${schnee ? `<path d="${sn}" fill="${schnee}"/>` : ""}`;
  }
  // Laubbaum: Krone aus Kuppen mit Lichtseite
  baum(x, y, h, dunkel, mittel, hell, stamm = "#6e5226") {
    const c = (dx, dy, R) =>
      `M${r(x + (dx - R) * h)} ${r(y + dy * h)}a${r(R * h)} ${r(R * h)} 0 1 0 ${r(2 * R * h)} 0a${r(R * h)} ${r(R * h)} 0 1 0 ${r(-2 * R * h)} 0`;
    return (
      `<path d="M${r(x - 0.035 * h)} ${r(y)}Q${r(x - 0.015 * h)} ${r(y - 0.2 * h)} ${r(x - 0.03 * h)} ${r(y - 0.45 * h)}h${r(0.06 * h)}Q${r(x + 0.02 * h)} ${r(y - 0.2 * h)} ${r(x + 0.045 * h)} ${r(y)}Z" fill="${stamm}"/><path d="M${r(x)} ${r(y - 0.3 * h)}L${r(x + 0.12 * h)} ${r(y - 0.48 * h)}" stroke="${stamm}" stroke-width="${r(0.02 * h)}"/>` +
      `<path d="${c(-0.2, -0.5, 0.15)}${c(0.2, -0.5, 0.16)}${c(0, -0.44, 0.17)}${c(-0.12, -0.7, 0.18)}${c(0.13, -0.7, 0.18)}${c(0, -0.82, 0.16)}" fill="${dunkel}"/><path d="${c(-0.2, -0.53, 0.12)}${c(0.05, -0.53, 0.14)}${c(-0.12, -0.72, 0.155)}${c(0.09, -0.74, 0.14)}${c(-0.02, -0.84, 0.13)}" fill="${mittel}"/><path d="${c(-0.23, -0.57, 0.065)}${c(-0.17, -0.77, 0.08)}${c(-0.05, -0.89, 0.065)}${c(-0.02, -0.6, 0.055)}" fill="${hell}" opacity=".8"/>`
    );
  }
  wald(
    f,
    n,
    hMin,
    hMax,
    dunkel,
    licht,
    { von = 0, bis = this.w, laub = [], schnee, luecke } = {},
  ) {
    const b = [];
    for (let i = 0; i < n; i++) {
      const x = von + ((i + 0.5 + (this.z() - 0.5) * 0.9) / n) * (bis - von);
      if (luecke && x > luecke[0] && x < luecke[1]) continue;
      b.push([
        x,
        f(x) + 3 + this.z() * 5,
        hMin + this.z() * (hMax - hMin),
        this.z(),
      ]);
    }
    b.sort((p, q) => p[1] - q[1]);
    return b
      .map(([x, y, h, q]) =>
        laub.length && q < 0.42
          ? this.baum(x, y, h * 0.85, ...laub[Math.floor(q * 97) % laub.length])
          : this.fichte(x, y, h, dunkel, licht, schnee),
      )
      .join("");
  }
  schatten(x, y, rx, ry, f = "#2f5a3c", a = 0.35) {
    return `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(rx)}" ry="${r(ry)}" fill="${f}" opacity="${a}" filter="${this.weich(3)}"/>`;
  }
  halme(f, farbe, n, { von = 0, bis = this.w, gr = 13, dicke = 2 } = {}) {
    let d = "";
    for (let i = 0; i < n; i++) {
      const x = von + this.z() * (bis - von),
        y = f(x) + 4 + this.z() * 8,
        g = gr * (0.6 + this.z() * 0.7);
      d += `M${r(x)} ${r(y)}q${r(-g * 0.1)} ${r(-g * 0.6)} ${r(-g * 0.45)} ${r(-g)}M${r(x + 2)} ${r(y)}v${r(-g * 1.2)}M${r(x + 4)} ${r(y)}q${r(g * 0.1)} ${r(-g * 0.6)} ${r(g * 0.45)} ${r(-g * 0.9)}`;
    }
    return `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${dicke}" stroke-linecap="round"/>`;
  }
  blumen(f, n, farben, tief = 60, { von = 0, bis = this.w } = {}) {
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = von + this.z() * (bis - von),
        t = this.z(),
        y = f(x) + 12 + t * tief,
        R = 1.5 + t * 2;
      s += `<circle cx="${r(x)}" cy="${r(y)}" r="${r(R)}" fill="${farben[i % farben.length]}"/>`;
    }
    return s;
  }
  zelt(
    x,
    y,
    s,
    {
      stoff = ["#fbf1dc", "#ecdcb9"],
      seite = ["#dcc596", "#c4a873"],
      innen = "#0b4a50",
      wimpel = "#fdc638",
      licht = false,
      boden = "#2f5a3c",
    } = {},
  ) {
    const p = (a, b) => `${r(x + a * s)} ${r(y + b * s)}`;
    const v = this.lin(...stoff),
      q = this.quer(...seite);
    return (
      this.schatten(x + 60 * s, y + 3 * s, 98 * s, 9 * s, boden, 0.4) +
      `<path d="M${p(0, -76)}L${p(-74, 5)}M${p(82, -68)}L${p(150, 2)}M${p(112, -6)}L${p(134, 3)}" stroke="#cdb07a" stroke-width="${r(1.4 * s)}"/><path d="M${p(-74, 1)}v${r(8 * s)}M${p(150, -2)}v${r(8 * s)}" stroke="#7f5f33" stroke-width="${r(3 * s)}" stroke-linecap="round"/>` +
      `<path d="M${p(0, -76)}Q${p(41, -68)} ${p(82, -68)}L${p(116, -6)}L${p(52, 0)}Z" fill="${q}"/><path d="M${p(41, -70)}L${p(84, -3)}" stroke="#a98d58" stroke-width="${r(1.2 * s)}" opacity=".6"/><path d="M${p(0, -76)}Q${p(41, -68)} ${p(82, -68)}L${p(86, -61)}Q${p(44, -61)} ${p(5, -67)}Z" fill="#fff6df" opacity=".45"/>` +
      `<path d="M${p(-52, 0)}Q${p(-22, -34)} ${p(0, -76)}Q${p(22, -34)} ${p(52, 0)}Z" fill="${v}"/><path d="M${p(-22, 0)}Q${p(-7, -26)} ${p(0, -56)}Q${p(7, -26)} ${p(22, 0)}Z" fill="${licht ? this.lin("#ffd874", "#e59a35") : innen}"/>` +
      `<path d="M${p(0, -56)}Q${p(7, -26)} ${p(22, 0)}L${p(33, 0)}Q${p(20, -14)} ${p(19, -24)}Q${p(8, -36)} ${p(0, -56)}Z" fill="#e3cfa2"/><path d="M${p(0, -56)}Q${p(-7, -26)} ${p(-22, 0)}L${p(-33, 0)}Q${p(-20, -14)} ${p(-19, -24)}Q${p(-8, -36)} ${p(0, -56)}Z" fill="#fffaec"/><path d="M${p(-20, -24)}l${r(9 * s)} ${r(-1 * s)}M${p(20, -24)}l${r(-9 * s)} ${r(-1 * s)}" stroke="#b8312f" stroke-width="${r(2.2 * s)}" stroke-linecap="round"/>` +
      (wimpel
        ? `<path d="M${p(0, -74)}V${r(y - 108 * s)}" stroke="#7f5f33" stroke-width="${r(2.6 * s)}" stroke-linecap="round"/><path d="M${p(1, -108)}q${r(10 * s)} ${r(-4 * s)} ${r(17 * s)} ${r(3 * s)}t${r(15 * s)} ${r(3 * s)}q${r(-14 * s)} ${r(3 * s)} ${r(-32 * s)} ${r(12 * s)}z" fill="${wimpel}"/>`
        : "")
    );
  }
  feuer(x, y, s, glut = 130) {
    const p = (a, b) => `${r(x + a * s)} ${r(y + b * s)}`;
    let st = "";
    for (let i = 0; i < 11; i++) {
      const w = (i / 11) * T;
      st += `<ellipse cx="${r(x + Math.cos(w) * 27 * s)}" cy="${r(y + 3 * s + Math.sin(w) * 9 * s)}" rx="${r(6.5 * s)}" ry="${r(4.6 * s)}" fill="${Math.sin(w) > 0 ? "#c9bda6" : "#9d927e"}"/>`;
    }
    return (
      `<circle cx="${x}" cy="${r(y - 14 * s)}" r="${glut * s}" fill="${this.rad("#ffc04a", 0.7)}"/>${st}<g stroke-linecap="round" stroke-width="${r(7 * s)}"><path d="M${p(-20, 2)}L${p(14, -10)}" stroke="#6e5226"/><path d="M${p(20, 2)}L${p(-14, -10)}" stroke="#573f1d"/></g><path d="M${p(-2, -56)}C${p(20, -34)} ${p(26, -14)} ${p(12, -3)}C${p(4, 2)} ${p(-10, 2)} ${p(-16, -5)}C${p(-25, -18)} ${p(-14, -28)} ${p(-12, -38)}C${p(-7, -34)} ${p(-6, -30)} ${p(-5, -27)}C${p(1, -36)} ${p(1, -46)} ${p(-2, -56)}Z" fill="${this.lin("#fdb52e", "#e2702a")}"/><path d="M${p(1, -34)}C${p(13, -20)} ${p(12, -7)} ${p(3, -3)}C${p(-6, -2)} ${p(-11, -8)} ${p(-8, -16)}C${p(-4, -19)} ${p(1, -25)} ${p(1, -34)}Z" fill="#ffe69a"/>` +
      `<path d="M${p(4, -62)}c${r(-10 * s)} ${r(-14 * s)} ${r(9 * s)} ${r(-22 * s)} ${r(1 * s)} ${r(-40 * s)}" fill="none" stroke="#f3f7f6" stroke-width="${r(5 * s)}" stroke-linecap="round" opacity=".45" filter="${this.weich(2)}"/>`
    );
  }
  stamm(x, y, b, s = 1) {
    return (
      this.schatten(x, y + 8 * s, b * 0.56, 5 * s) +
      `<rect x="${r(x - b / 2)}" y="${r(y - 8 * s)}" width="${b}" height="${r(17 * s)}" rx="${r(8 * s)}" fill="${this.lin("#a9834c", "#6b4d25")}"/><ellipse cx="${r(x + b / 2 - 5 * s)}" cy="${r(y + 0.5 * s)}" rx="${r(5.5 * s)}" ry="${r(8 * s)}" fill="#e3cfa2"/><ellipse cx="${r(x + b / 2 - 5 * s)}" cy="${r(y + 0.5 * s)}" rx="${r(2.6 * s)}" ry="${r(4.2 * s)}" fill="none" stroke="#a9834c" stroke-width="1.2"/>`
    );
  }
  wimpel(x1, y1, x2, y2, durch, n, g, licht) {
    const F = ["#fdc638", "#00737d", "#b8312f", "#fbf1dc", "#4d8a4a"];
    const P = (t) => [
      (1 - t) ** 2 * x1 + 2 * t * (1 - t) * ((x1 + x2) / 2) + t * t * x2,
      (1 - t) ** 2 * y1 +
        2 * t * (1 - t) * ((y1 + y2) / 2 + durch * 2) +
        t * t * y2,
    ];
    let s = `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + durch * 2} ${x2} ${y2}" fill="none" stroke="#7f5f33" stroke-width="2"/>`;
    for (let i = 0; i < n; i++) {
      const [a, b] = P((i + 0.62) / (n + 0.24)),
        [c, e] = P((i + 0.62) / (n + 0.24) + 0.004),
        w = (Math.atan2(e - b, c - a) * 180) / Math.PI;
      s += `<g transform="translate(${r(a)} ${r(b)}) rotate(${r(w + (this.z() - 0.5) * 8)})"><path d="M${-g * 0.5} 0h${g}L0 ${g * 1.25}z" fill="${F[i % 5]}"/><path d="M0 0h${g * 0.5}L0 ${g * 1.25}z" fill="#000" opacity=".1"/></g>`;
    }
    return s;
  }
  weg(d, farbe = ["#f3e6c8", "#dcc497"]) {
    return `<path d="${d}" fill="${this.lin(...farbe)}"/>`;
  }
  schreib(name) {
    const datei = fileURLToPath(new URL(name + ".svg", ziel));
    mkdirSync(dirname(datei), { recursive: true });
    writeFileSync(
      datei,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="${this.w}" height="${this.h}"><defs>${this.d.join("")}</defs>${this.k.join("")}</svg>\n`,
    );
  }
}
const TAG = ["#bfe0ea", "#e3f1f1", "#fdf1d4"];
const FI = ["#1f5552", "#3c7f73"],
  FIW = ["#5f9d94", "#77aea4"];
const LB = [
  ["#3f7a52", "#5f9a62", "#9cc67c"],
  ["#2f6f5d", "#4d8e70", "#86b98a"],
];
const HB = [
  ["#a85a1f", "#d1842e", "#f2b44f"],
  ["#8f3a22", "#bd5630", "#e08a4b"],
  ["#b98a22", "#dfb13a", "#f8d873"],
];
/** Gemeinsame Tiefe: ferne Berge im Dunst, Hügel, Waldrand, Wiese. Gibt die Wiesenlinie zurück. */
function grund(
  b,
  {
    himmel = TAG,
    sonne,
    berg = ["#c2dcdf", "#dcebe8"],
    huegel = ["#93bfb9", "#b9d6bd"],
    wiese = ["#b9d694", "#8dbb6f"],
    vorn = ["#7dae60", "#5a9050"],
    hz = 0.45,
    waldF = FIW,
    laubF,
    schnee,
  } = {},
) {
  const { w, h } = b;
  b.himmel(himmel, sonne);
  const f1 = b.linie(h * (hz - 0.12), [
    [h * 0.035, 1.3, b.z() * 6],
    [h * 0.02, 2.9, b.z() * 6],
    [h * 0.008, 6.1, 1],
  ]);
  const f2 = b.linie(h * (hz - 0.03), [
    [h * 0.03, 1.1, b.z() * 6],
    [h * 0.012, 3.3, 2],
  ]);
  const f3 = b.linie(h * (hz + 0.08), [
    [h * 0.018, 1.2, b.z() * 6],
    [h * 0.007, 2.7, 1],
  ]);
  const f4 = b.linie(h * 0.9, [
    [h * 0.015, 1.4, b.z() * 6],
    [h * 0.006, 3.6, 0],
  ]);
  return {
    f1,
    f2,
    f3,
    f4,
    hinten: (n = 46) =>
      b.add(
        b.flaeche(f1, b.lin(...berg), `filter="${b.weich(1.5)}"`),
        b.flaeche(f2, b.lin(...huegel)),
        b.wald(f2, n, h * 0.05, h * 0.085, ...waldF, {
          laub: laubF ?? [],
          schnee,
        }),
        `<rect y="${h * (hz - 0.05)}" width="${w}" height="${h * 0.17}" fill="${b.lin("#ffffff", "#ffffff")}" opacity=".12" filter="${b.weich(12)}"/>`,
      ),
    wiese: () =>
      b.add(
        b.flaeche(f3, b.lin(...wiese)),
        `<ellipse cx="${w * 0.3}" cy="${h * (hz + 0.24)}" rx="${w * 0.34}" ry="${h * 0.07}" fill="#fff8d2" opacity=".22" filter="${b.weich(14)}"/>`,
      ),
    vorne: (halm = "#4a7f45", n = 70) =>
      b.add(
        b.flaeche(f4, b.lin(...vorn)),
        b.halme(f4, halm, n, { gr: h * 0.03 }),
        b.halme((x) => f4(x) + h * 0.05, "#9cc67c", n * 0.4, { gr: h * 0.026 }),
      ),
  };
}
/* ── Aktionen 1200 × 800 ─────────────────── */
{
  const b = new Bild(1200, 800, 11);
  const g = grund(b, { sonne: [250, 150, 330, "#fff0b8", 0.95, 40] });
  b.wolke(560, 120, 1.05);
  b.wolke(990, 200, 0.75, "#fff", 0.7);
  b.voegel(720, 200, 1.5);
  b.voegel(760, 225, 1.1);
  g.hinten();
  g.wiese();
  b.add(
    b.wald((x) => g.f3(x) + 14, 11, 130, 230, ...FI, { bis: 330, laub: LB }),
    b.wald((x) => g.f3(x) + 14, 11, 120, 235, ...FI, { von: 880, laub: LB }),
  );
  b.add(
    b.zelt(300, 478, 0.85),
    b.zelt(850, 482, 0.9, { wimpel: "#b8312f" }),
    b.wimpel(230, 330, 990, 326, 34, 16, 22),
    `<path d="M230 328V486M990 324V490" stroke="#7f5f33" stroke-width="7" stroke-linecap="round"/>`,
  );
  b.add(
    b.weg("M560 800Q640 690 570 546L632 546Q700 690 720 800Z"),
    b.zelt(600, 545, 1.45),
    b.blumen((x) => g.f3(x) + 80, 70, ["#fffaf0", "#fdc638", "#e58a7a"], 150),
    b.stamm(318, 560, 92),
    b.stamm(500, 572, 84),
    b.feuer(410, 562, 1.05),
  );
  g.vorne();
  b.schreib("aktionen/lager-2027");
}
{
  const b = new Bild(1200, 800, 27);
  const g = grund(b, {
    himmel: ["#c9e2e6", "#f3ecd6", "#fbdfae"],
    sonne: [900, 170, 380, "#ffe2a0", 0.95, 38],
    huegel: ["#b9b98f", "#d9c78d"],
    wiese: ["#d9cf83", "#b5b461"],
    vorn: ["#a9a354", "#7f8a45"],
    waldF: ["#8aa07a", "#a3b388"],
    laubF: HB,
  });
  b.wolke(300, 140, 1, "#fffdf6", 0.8, "#efe3cb");
  b.wolke(640, 90, 0.7, "#fffdf6", 0.7, "#efe3cb");
  b.add(
    `<path d="M430 210l26-14 30 4 28-16 30 6" fill="none" stroke="#6d7a63" stroke-width="3" stroke-linecap="round" stroke-dasharray="9 13" opacity=".7"/>`,
  );
  g.hinten();
  g.wiese();
  b.add(
    b.wald((x) => g.f3(x) + 16, 11, 170, 300, ...FI, { bis: 370, laub: HB }),
    b.wald((x) => g.f3(x) + 16, 12, 170, 310, ...FI, { von: 830, laub: HB }),
    b.weg(
      "M470 800Q560 690 640 640Q720 590 610 500L632 498Q775 585 720 650Q660 720 690 800Z",
      ["#f0dfba", "#cfae78"],
    ),
  );
  // Reh
  b.add(
    b.schatten(455, 566, 60, 7, "#5d5a28"),
    `<g transform="translate(400 458)"><path d="M22 52L18 106M36 56L38 106M80 56L78 106M92 50L98 106" stroke="#7a4d25" stroke-width="7" stroke-linecap="round"/><path d="M12 40Q14 26 40 28Q72 32 88 24Q100 8 104 -14L118 -26Q134 -22 138 -10Q130 -2 120 0Q118 28 102 50Q84 66 40 62Q14 62 12 40Z" fill="${b.lin("#b97a41", "#935a2b")}"/><path d="M12 40Q4 34 8 26Q18 28 20 38Z" fill="#fbf1dc"/><path d="M104 -16Q90 -26 88 -38Q104 -36 112 -22ZM118 -26Q122 -40 134 -44Q134 -30 126 -20Z" fill="#a4682f"/><path d="M108 -24Q100 -46 108 -62M106 -46l-10 -10M118 -26Q120 -48 132 -60M121 -44l-6 -12" fill="none" stroke="#6e5226" stroke-width="4" stroke-linecap="round"/><circle cx="123" cy="-14" r="2.6" fill="#2b1c0e"/><circle cx="137" cy="-9" r="3" fill="#2b1c0e"/><path d="M40 36h.1M54 42h.1M66 36h.1M46 50h.1" stroke="#ecd2a4" stroke-width="5" stroke-linecap="round"/></g>`,
  );
  // Wegweiser + Zaun
  const p = "#8a6535";
  let z = "";
  for (let i = 0; i < 6; i++)
    z += `<rect x="${800 + i * 62}" y="${590 + i * 4}" width="11" height="66" rx="3" fill="${i % 2 ? "#8a6535" : "#97713d"}"/>`;
  b.add(
    b.schatten(960, 668, 180, 7, "#5d5a28", 0.3),
    z,
    `<path d="M792 610L1126 632M792 634L1126 656" stroke="#a9834c" stroke-width="9" stroke-linecap="round"/>`,
  );
  b.add(
    b.schatten(772, 688, 46, 7, "#5d5a28"),
    `<rect x="752" y="452" width="15" height="236" rx="4" fill="${b.quer("#a9834c", "#6e5226")}"/><path d="M736 476h112l30 24-30 24H736z" fill="${b.lin("#f0d9a8", "#d2af70")}"/><path d="M786 540H674l-28 23 28 23h112z" fill="${b.lin("#e6c88f", "#c39c5b")}"/><path d="M754 500h70M766 563H692" stroke="#a9834c" stroke-width="3" stroke-linecap="round" opacity=".6"/>`,
  );
  let bl = "";
  for (let i = 0; i < 46; i++) {
    const x = b.z() * 1200,
      y = 300 + b.z() * 470,
      s = 5 + b.z() * 7;
    bl += `<path transform="translate(${r(x)} ${r(y)}) rotate(${r(b.z() * 360)})" d="M0 0Q${r(s * 0.6)} ${r(-s * 0.7)} ${r(s * 1.5)} 0Q${r(s * 0.6)} ${r(s * 0.7)} 0 0Z" fill="${["#d1842e", "#bd5630", "#dfb13a"][i % 3]}"/>`;
  }
  g.vorne("#77803c");
  b.add(bl);
  b.schreib("aktionen/herbstausflug");
}
{
  const b = new Bild(1200, 800, 5);
  const g = grund(b, {
    himmel: ["#21406b", "#6d85a8", "#f0c7a0"],
    sonne: [880, 170, 300, "#ffe08a", 0.75],
    berg: ["#8ea6c2", "#c3cbd8"],
    huegel: ["#a9bdd3", "#d9dfe8"],
    wiese: ["#eef3f8", "#c9d8e8"],
    vorn: ["#ffffff", "#d5e1ee"],
    waldF: ["#4c6b80", "#6f8ea0"],
    schnee: "#e9f0f6",
  });
  let st = "";
  for (let i = 0; i < 60; i++)
    st += `<circle cx="${r(b.z() * 1200)}" cy="${r(b.z() * 250)}" r="${r(0.9 + b.z() * 1.6)}" fill="#fff" opacity="${r(0.4 + b.z() * 0.6)}"/>`;
  b.add(
    st,
    `<path d="M880 92l9 58 40-32-32 40 58 12-58 9 32 40-40-32-9 58-9-58-40 32 32-40-58-9 58-12-32-40 40 32z" fill="#fff3c4"/>`,
  );
  g.hinten();
  g.wiese();
  const haus = (x, y, s, dach = "#7c4a3c") => {
    const q = (a, c) => `${r(x + a * s)} ${r(y + c * s)}`;
    return (
      `<path d="M${q(-50, 0)}V${r(y - 50 * s)}L${q(0, -92)}L${q(50, -50)}V${r(y)}Z" fill="#f4e6cd"/><path d="M${q(50, 0)}V${r(y - 50 * s)}L${q(0, -92)}L${q(74, -92)}L${q(124, -50)}V${r(y)}Z" fill="#d6bf9d"/><path d="M${q(0, -92)}L${q(74, -92)}L${q(130, -44)}L${q(56, -44)}Z" fill="${dach}"/><path d="M${q(-60, -44)}L${q(0, -96)}L${q(74, -96)}L${q(132, -46)}L${q(120, -48)}L${q(72, -82)}L${q(6, -84)}L${q(-52, -38)}Z" fill="#fff"/><path d="M${q(-12, 0)}v${r(-30 * s)}h${r(24 * s)}v${r(30 * s)}z" fill="#6e4322"/>` +
      [
        [-38, -44],
        [18, -44],
        [70, -34],
        [98, -34],
      ]
        .map(
          ([a, c]) =>
            `<rect x="${r(x + a * s)}" y="${r(y + c * s)}" width="${r(18 * s)}" height="${r(18 * s)}" rx="2" fill="#ffcf62"/><circle cx="${r(x + (a + 9) * s)}" cy="${r(y + (c + 9) * s)}" r="${r(26 * s)}" fill="${glanz}"/>`,
        )
        .join("")
    );
  };
  const glanz = b.rad("#ffc85c", 0.45);
  b.add(
    haus(470, 488, 0.72, "#5c4a4a"),
    haus(900, 494, 0.85),
    haus(1035, 506, 0.7, "#5c4a4a"),
    b.schatten(700, 480, 80, 6, "#7f95b0", 0.4),
  );
  b.add(
    `<path d="M660 484V360L686 262L712 360V484Z" fill="#f4e6cd"/><path d="M686 262L712 360V484H700V360Z" fill="#d6bf9d"/><path d="M654 366L686 246L718 366Z" fill="#4f6d6a"/><path d="M654 366L686 246L690 262L668 366Z" fill="#fff"/><path d="M686 246v-34M676 224h20" stroke="#e9c15a" stroke-width="4" stroke-linecap="round"/><path d="M712 484V400H800V484Z" fill="#e6d5b6"/><path d="M706 404L730 366H790L812 404Z" fill="#fff"/><path d="M728 456v-22a9 9 0 0 1 18 0v22zM764 456v-22a9 9 0 0 1 18 0v22zM678 420v-20a8 8 0 0 1 16 0v20z" fill="#ffcf62"/><circle cx="755" cy="440" r="60" fill="${glanz}"/>`,
  );
  b.add(
    b.wald((x) => g.f3(x) + 20, 5, 170, 250, "#2c4f5e", "#477083", {
      bis: 110,
      schnee: "#f5f9fc",
    }),
    b.wald((x) => g.f3(x) + 20, 5, 170, 260, "#2c4f5e", "#477083", {
      von: 1110,
      schnee: "#f5f9fc",
    }),
    b.weg(
      "M430 800Q560 690 640 640Q720 590 690 486L720 486Q790 590 740 650Q690 720 760 800Z",
      ["#dbe5ef", "#bccde0"],
    ),
  );
  let sp = "";
  for (let i = 0; i < 14; i++) {
    const t = i / 13,
      x = 600 + 105 * Math.sin(t * 2.4) + (i % 2 ? 9 : -9),
      y = 780 - t * 250,
      s = 1 - t * 0.65;
    sp += `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(6 * s)}" ry="${r(9 * s)}" fill="#8fa6c0"/>`;
  }
  b.add(sp);
  // Sternsinger-Stern
  b.add(
    `<g transform="translate(-48 34) scale(.94)">`,
    b.schatten(330, 742, 60, 8, "#7f95b0", 0.5),
    `<circle cx="318" cy="400" r="250" fill="${b.rad("#ffd45e", 0.75)}"/><path d="M322 470L332 742" stroke="#6e5226" stroke-width="13" stroke-linecap="round"/><path d="M320 470L329 742" stroke="#a9834c" stroke-width="4"/>`,
  );
  let za = "";
  for (let i = 0; i < 8; i++) {
    const L = i % 2 ? 84 : 124;
    za += `<g transform="translate(318 400) rotate(${i * 45})"><path d="M0 ${-L}L-24 -34L0 0Z" fill="#ffe07a"/><path d="M0 ${-L}L24 -34L0 0Z" fill="#eda52d"/></g>`;
  }
  b.add(
    za,
    `<circle cx="318" cy="400" r="30" fill="#b8312f"/><circle cx="318" cy="400" r="22" fill="#fff3c4"/><path d="M318 384v32M302 400h32" stroke="#b8312f" stroke-width="5" stroke-linecap="round"/><path d="M322 486q-34 30-24 76M326 486q38 26 30 70" fill="none" stroke="#b8312f" stroke-width="8" stroke-linecap="round"/></g>`,
  );
  b.add(b.flaeche(g.f4, b.lin("#ffffff", "#d5e1ee")));
  let sn = "";
  for (let i = 0; i < 90; i++)
    sn += `<circle cx="${r(b.z() * 1200)}" cy="${r(b.z() * 780)}" r="${r(1.4 + b.z() * 3)}" fill="#fff" opacity="${r(0.45 + b.z() * 0.5)}"/>`;
  b.add(sn);
  b.schreib("aktionen/sternsingen-2027");
}
{
  const b = new Bild(1200, 800, 41);
  const g = grund(b, { sonne: [930, 150, 330, "#fff0b8", 0.95, 40] });
  b.wolke(330, 150, 1.1);
  b.wolke(690, 95, 0.7, "#fff", 0.7);
  g.hinten();
  g.wiese();
  b.add(
    b.wald((x) => g.f3(x) + 14, 9, 150, 250, ...FI, { bis: 300, laub: LB }),
    b.wald((x) => g.f3(x) + 14, 9, 140, 240, ...FI, { von: 930, laub: LB }),
    b.weg(
      "M420 800Q540 680 610 630Q680 580 590 490L616 488Q745 580 690 645Q620 720 650 800Z",
    ),
  );
  // Drachen, Rucksack, Ball
  b.add('<g transform="translate(0 -138)">');
  b.add(
    `<path d="M500 670C480 610 640 560 690 470" fill="none" stroke="#7f5f33" stroke-width="2.4"/><g transform="translate(716 440) rotate(32) scale(.72)"><path d="M0 -84L-54 0H0Z" fill="#fdc638"/><path d="M0 -84L54 0H0Z" fill="#e8a52c"/><path d="M-54 0L0 104V0Z" fill="#b8312f"/><path d="M54 0L0 104V0Z" fill="#8f2522"/><path d="M0 104q18 22 0 44t0 44" fill="none" stroke="#7f5f33" stroke-width="3"/><path d="M-15 128l28 14-2-18zM-13 172l28 14-2-18z" fill="#00737d"/></g>`,
  );
  b.add(
    b.schatten(470, 716, 92, 12),
    `<path d="M400 710Q384 560 430 536Q470 516 512 536Q556 560 542 710Q470 726 400 710Z" fill="${b.quer("#0a8089", "#075059")}"/><path d="M412 594Q470 566 530 594L528 556Q470 520 414 556Z" fill="#0d929b"/><path d="M446 530q24-32 48 0" fill="none" stroke="#073f46" stroke-width="8"/><rect x="424" y="636" width="94" height="58" rx="12" fill="#0b6b73" stroke="#073f46" stroke-width="2"/><path d="M432 652h78" stroke="#fdc638" stroke-width="4" stroke-dasharray="7 6"/><path d="M458 570h26v34h-26z" fill="#fdc638"/><rect x="406" y="514" width="130" height="28" rx="14" fill="${b.lin("#cf4a3f", "#96281f")}"/><path d="M434 514v28M508 514v28" stroke="#f3e6c8" stroke-width="6"/>`,
  );
  b.add(
    b.schatten(620, 728, 40, 7),
    `<circle cx="618" cy="694" r="36" fill="#fbf1dc"/><path d="M618 658a36 36 0 0 1 33 22Q632 690 618 694ZM651 709a36 36 0 0 1-40 20Q612 710 618 694ZM585 709a36 36 0 0 1 4-37Q606 678 618 694Z" fill="#b8312f"/><circle cx="606" cy="678" r="9" fill="#fff" opacity=".6"/></g>`,
  );
  b.add(
    b.blumen((x) => g.f3(x) + 80, 80, ["#fffaf0", "#fdc638", "#e58a7a"], 160),
  );
  g.vorne();
  b.schreib("aktionen/aktion");
}
/* ── Alben 800 × 500 ─────────────────── */
{
  const b = new Bild(800, 500, 8);
  const g = grund(b, {
    himmel: ["#14264f", "#3d4f80", "#c98a7c"],
    berg: ["#4a5c8a", "#8a83a0"],
    huegel: ["#3a5270", "#4c6a78"],
    wiese: ["#4b7566", "#2f5550"],
    vorn: ["#27494a", "#173537"],
    waldF: ["#223f56", "#305270"],
  });
  let st = "";
  for (let i = 0; i < 60; i++)
    st += `<circle cx="${r(b.z() * 800)}" cy="${r(b.z() * 170)}" r="${r(0.7 + b.z() * 1.3)}" fill="#fff" opacity="${r(0.4 + b.z() * 0.6)}"/>`;
  b.add(
    st,
    `<circle cx="640" cy="76" r="80" fill="${b.rad("#f7efd0", 0.5)}"/><circle cx="640" cy="76" r="24" fill="#f7efd0"/>`,
  );
  g.hinten(34);
  g.wiese();
  b.add(
    b.wald((x) => g.f3(x) + 12, 8, 110, 190, "#142f3d", "#23485a", {
      bis: 200,
    }),
    b.wald((x) => g.f3(x) + 12, 8, 110, 190, "#142f3d", "#23485a", {
      von: 610,
    }),
    b.zelt(215, 362, 0.95, {
      licht: true,
      stoff: ["#e9cf9e", "#d8a964"],
      seite: ["#b08f68", "#7d6a5c"],
      boden: "#0f2a2c",
    }),
    b.zelt(560, 356, 0.85, {
      licht: true,
      stoff: ["#e9cf9e", "#d8a964"],
      seite: ["#b08f68", "#7d6a5c"],
      wimpel: "#cf4a3f",
      boden: "#0f2a2c",
    }),
    b.stamm(332, 424, 74, 0.9),
    b.stamm(500, 428, 74, 0.9),
    b.feuer(416, 424, 1.15, 170),
  );
  let fu = "";
  for (let i = 0; i < 16; i++)
    fu += `<circle cx="${r(400 + b.z() * 40)}" cy="${r(350 - b.z() * 170)}" r="${r(1 + b.z() * 1.6)}" fill="#ffc85c" opacity="${r(0.5 + b.z() * 0.5)}"/>`;
  b.add(fu);
  g.vorne("#2f5a55", 50);
  b.schreib("alben/lager-2026");
}
{
  const b = new Bild(800, 500, 19);
  const g = grund(b, {
    himmel: ["#c9e2e6", "#f6ecd2", "#fde2ae"],
    sonne: [150, 100, 230, "#ffe2a0", 0.9, 24],
    huegel: ["#a9b98f", "#d3c98d"],
    wiese: ["#e6cf7e", "#c7ac52"],
    vorn: ["#a9a354", "#7f8a45"],
    waldF: ["#8aa07a", "#a3b388"],
    laubF: HB,
  });
  b.wolke(520, 80, 0.7, "#fffdf6", 0.8, "#efe3cb");
  g.hinten(34);
  g.wiese();
  let ae = "";
  for (let i = 0; i < 9; i++)
    ae += `<path d="M${-60 + i * 110} 500Q${180 + i * 50} 340 ${290 + i * 26} 262" fill="none" stroke="#b1963f" stroke-width="3" opacity=".35"/>`;
  b.add(
    ae,
    b.wald((x) => g.f3(x) + 12, 5, 120, 180, ...FI, { bis: 150, laub: HB }),
    b.wald((x) => g.f3(x) + 12, 5, 120, 180, ...FI, { von: 670, laub: HB }),
  );
  const kuerbis = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="48" ry="36" fill="${b.lin("#f09a35", "#bf5f1c")}"/><ellipse cx="-22" cy="0" rx="22" ry="34" fill="#e88a2a"/><ellipse cx="22" cy="1" rx="22" ry="34" fill="#cc6c1f"/><ellipse cx="0" cy="0" rx="17" ry="36" fill="#f3a344"/><path d="M-3-32q-2-14 9-20l6 5q-8 6-5 16z" fill="#5f7a35"/></g>`;
  const apfel = (x, y, f = "#c23a30") =>
    `<circle cx="${x}" cy="${y}" r="17" fill="${f}"/><circle cx="${x - 5}" cy="${y - 6}" r="5" fill="#fff" opacity=".35"/><path d="M${x} ${y - 15}q1-8 6-10" stroke="#6e5226" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  let ah = "";
  for (let i = 0; i < 9; i++) {
    const w = -30 + i * 7.5;
    ah += `<g transform="translate(560 408) rotate(${w})"><path d="M0 0V-150" stroke="#d3a437" stroke-width="3"/>${[0, 1, 2, 3, 4].map((k) => `<ellipse cx="-5" cy="${-134 - k * 11}" rx="4.6" ry="8" transform="rotate(-24 -5 ${-134 - k * 11})" fill="#e9bd4f"/><ellipse cx="5" cy="${-134 - k * 11}" rx="4.6" ry="8" transform="rotate(24 5 ${-134 - k * 11})" fill="#c9962f"/>`).join("")}</g>`;
  }
  b.add(
    b.schatten(400, 428, 210, 13, "#5d5a28"),
    ah,
    `<path d="M536 372q24 10 50 0l4 14q-28 12-58 0z" fill="#b8312f"/><path d="M546 384q-12 24-6 44h46q6-20-8-44z" fill="#d3a437"/>`,
    kuerbis(330, 322, 1.15),
    kuerbis(430, 326, 0.95),
    apfel(384, 318),
    apfel(478, 330, "#7fa045"),
    apfel(278, 334),
    `<path d="M296 316q-10-34-38-40 0 34 24 46z" fill="#6f9447"/>`,
  );
  let ge = "";
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 13; x++)
      ge += `<rect x="${238 + x * 21 + y * 2.4}" y="${352 + y * 17}" width="${20 - y * 0.4}" height="15" rx="5" fill="${(x + y) % 2 ? "#b98548" : "#95652f"}"/>`;
  b.add(
    `<path d="M232 344H516L498 424H252Z" fill="#7a5126"/>`,
    `<clipPath id="k1"><path d="M232 344H516L498 424H252Z"/></clipPath><g clip-path="url(#k1)">${ge}</g><rect x="224" y="336" width="300" height="17" rx="8.5" fill="${b.lin("#d3a05c", "#95652f")}"/>`,
    kuerbis(652, 398, 0.85),
    apfel(214, 414),
    apfel(196, 424, "#d9952f"),
  );
  g.vorne("#77803c", 50);
  b.schreib("alben/erntedank");
}
{
  const b = new Bild(800, 500, 33);
  const g = grund(b, { sonne: [180, 90, 230, "#fff0b8", 0.95, 25] });
  b.wolke(600, 80, 0.75);
  b.voegel(420, 84, 1.1);
  g.hinten(34);
  g.wiese();
  b.add(
    b.schatten(120, 392, 90, 9),
    b.baum(120, 392, 330, ...LB[0]),
    b.schatten(690, 398, 90, 9),
    b.baum(690, 398, 340, ...LB[1]),
    b.zelt(255, 352, 0.62),
    b.zelt(500, 350, 0.62, { wimpel: "#b8312f" }),
    b.weg(
      "M300 500Q370 440 400 410Q440 370 392 312L408 311Q492 372 450 420Q420 450 450 500Z",
    ),
    b.wimpel(140, 190, 670, 186, 50, 17, 22),
  );
  b.add(
    b.schatten(400, 418, 90, 8),
    `<path d="M320 366L306 420M480 366L494 420M330 366L346 420M470 366L454 420" stroke="#7f5f33" stroke-width="6" stroke-linecap="round"/><path d="M296 352H504L510 370H290Z" fill="${b.lin("#e7c48a", "#b98a4c")}"/><path d="M340 352q0-28 22-28t22 28z" fill="#b8312f"/><path d="M346 336h32" stroke="#fbf1dc" stroke-width="4"/><rect x="404" y="322" width="18" height="30" rx="3" fill="#00737d"/><rect x="428" y="328" width="16" height="24" rx="3" fill="#fdc638"/><circle cx="466" cy="342" r="10" fill="#c23a30"/>`,
    b.blumen((x) => g.f3(x) + 60, 60, ["#fffaf0", "#fdc638", "#e58a7a"], 80),
  );
  g.vorne("#4a7f45", 50);
  b.schreib("alben/start");
}
{
  const b = new Bild(800, 500, 52);
  const g = grund(b, { sonne: [560, 110, 240, "#fff0b8", 0.95, 25], hz: 0.42 });
  b.wolke(210, 90, 0.8);
  b.voegel(400, 90, 1.1);
  b.voegel(424, 104, 0.8);
  g.hinten(34);
  g.wiese();
  b.add(
    `<path d="M250 312Q400 284 560 308Q640 330 540 344Q400 362 268 344Q190 330 250 312Z" fill="${b.lin("#cfe8ee", "#7fb9c6")}"/><path d="M300 322h70M420 334h84M340 342h50" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`,
    b.wald((x) => g.f3(x) + 12, 8, 120, 210, ...FI, { bis: 230, laub: LB }),
    b.wald((x) => g.f3(x) + 12, 8, 120, 210, ...FI, { von: 590, laub: LB }),
    b.weg(
      "M280 500Q340 450 390 424Q440 398 400 352L418 351Q496 400 446 432Q410 456 430 500Z",
    ),
    `<path d="M392 356h40v-6h-40z" fill="#a9834c"/>`,
    b.blumen((x) => g.f3(x) + 70, 60, ["#fffaf0", "#fdc638", "#e58a7a"], 80),
  );
  g.vorne("#4a7f45", 50);
  b.schreib("alben/album");
}
/* ── Abzeichen 200 × 200: gestickt ─────────────────── */
function abzeichen(name, rand, grundF, motiv, seed = 3) {
  const b = new Bild(200, 200, seed);
  let zahn = "";
  for (let i = 0; i < 120; i++) {
    const w = (i / 120) * T;
    zahn += `M${r(100 + Math.cos(w) * 83)} ${r(100 + Math.sin(w) * 83)}L${r(100 + Math.cos(w + 0.035) * 95)} ${r(100 + Math.sin(w + 0.035) * 95)}`;
  }
  const s = b.id();
  b.d.push(
    `<pattern id="${s}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 1.2H5M0 3.7H5" stroke="#fff" stroke-width=".8" opacity=".11"/><path d="M0 2.4H5" stroke="#000" stroke-width=".7" opacity=".08"/></pattern><clipPath id="c"><circle cx="100" cy="100" r="82"/></clipPath>`,
  );
  b.add(
    `<circle cx="100" cy="103" r="95" fill="#0b2a2c" opacity=".22"/><circle cx="100" cy="100" r="95" fill="${rand[0]}"/><path d="${zahn}" stroke="${rand[1]}" stroke-width="3" stroke-linecap="round"/><circle cx="100" cy="100" r="82" fill="${b.lin(...grundF)}"/><g clip-path="url(#c)">${motiv(b)}<circle cx="100" cy="100" r="82" fill="url(#${s})"/></g><circle cx="100" cy="100" r="82" fill="none" stroke="#000" stroke-width="2.4" opacity=".2"/><path d="M29 66A79 79 0 0 1 70 27" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".28"/>`,
  );
  b.schreib("abzeichen/" + name);
}
const PET = [
    ["#0b4a50", "#1b6b70"],
    ["#178089", "#0c5a61"],
  ],
  GEL = [
    ["#8a5f1c", "#b98a3a"],
    ["#ffd45e", "#f0a92c"],
  ],
  ROT = [
    ["#7a1c1b", "#a8403a"],
    ["#cf4a3f", "#96281f"],
  ];
abzeichen(
  "lager-1",
  PET[0],
  ["#7cc3cf", "#cfe8dc"],
  (b) =>
    `<circle cx="146" cy="58" r="15" fill="#ffe9a0"/><path d="M10 112L52 66L78 96L112 54L150 100L190 76V200H10Z" fill="#5a9aa0"/><path d="M52 66L64 80L54 84L44 75ZM112 54L126 71L113 78L100 69Z" fill="#fff"/><path d="M0 122Q60 108 110 120T200 116V200H0Z" fill="#5f9a62"/>${b.fichte(38, 136, 50, "#174a48", "#2f6f66")}${b.fichte(168, 134, 56, "#174a48", "#2f6f66")}<path d="M0 146Q90 132 200 146V200H0Z" fill="#7fb56a"/>${b.zelt(84, 150, 0.8)}`,
);
abzeichen(
  "sternsingen",
  GEL[0],
  ["#24457a", "#13294f"],
  (b) => {
    let s = "";
    for (let i = 0; i < 26; i++)
      s += `<circle cx="${r(b.z() * 200)}" cy="${r(b.z() * 130)}" r="${r(0.8 + b.z() * 1.3)}" fill="#fff" opacity=".8"/>`;
    let z = "";
    for (let i = 0; i < 8; i++) {
      const L = i % 2 ? 38 : 58;
      z += `<g transform="translate(100 84) rotate(${i * 45})"><path d="M0 ${-L}L-11 -15L0 0Z" fill="#ffe588"/><path d="M0 ${-L}L11 -15L0 0Z" fill="#f0a92c"/></g>`;
    }
    return `${s}<circle cx="100" cy="84" r="80" fill="${b.rad("#ffd45e", 0.7)}"/><path d="M0 158Q60 142 110 152T200 148V200H0Z" fill="#eef4fa"/><path d="M100 96V174" stroke="#a9763a" stroke-width="7" stroke-linecap="round"/>${z}<circle cx="100" cy="84" r="12" fill="#b8312f"/><circle cx="100" cy="84" r="7.5" fill="#fff3c4"/>`;
  },
  9,
);
abzeichen(
  "rallye",
  ROT[0],
  ["#f0d9a8", "#dcb878"],
  (b) =>
    `<path d="M0 60Q50 46 90 66T200 54M0 96Q60 84 110 100T200 92M0 138Q70 124 120 140T200 130" fill="none" stroke="#c49a56" stroke-width="2.4" opacity=".7"/><path d="M34 146C60 100 88 162 106 122S132 70 156 62" fill="none" stroke="#b8312f" stroke-width="5" stroke-dasharray="10 9" stroke-linecap="round"/><path d="M26 138l16 16M42 138l-16 16" stroke="#7a1c1b" stroke-width="6" stroke-linecap="round"/><g transform="translate(98 100)"><circle r="38" fill="#7f5f33" opacity=".3" cy="4"/><circle r="37" fill="${b.lin("#e9c36a", "#a9762a")}"/><circle r="29" fill="#fffaf0"/><path d="M0-25v7M0 25v-7M-25 0h7M25 0h-7" stroke="#0b4a50" stroke-width="3.4" stroke-linecap="round"/><g transform="rotate(36)"><path d="M0-23L7 0H-7Z" fill="#c23a30"/><path d="M0 23L7 0H-7Z" fill="#0b4a50"/></g><circle r="4" fill="#e9c36a"/><path d="M0-37v-7" stroke="#a9762a" stroke-width="6"/><circle cy="-48" r="6" fill="none" stroke="#a9762a" stroke-width="4"/></g><path d="M156 62V30" stroke="#6e5226" stroke-width="4.5" stroke-linecap="round"/><path d="M157 30q12-4 24 4-10 4-24 15z" fill="#b8312f"/>`,
);
abzeichen("herbstwerkstatt", PET[0], PET[1], (b) => {
  const blatt = (x, y, s, w, f1, f2, a) =>
    `<g transform="translate(${x} ${y}) rotate(${w}) scale(${s})"><path d="M0 52C-34 40-44 8-34-12-28-34-10-48 0-66V52Z" fill="${f1}"/><path d="M0 52C34 40 44 8 34-12 28-34 10-48 0-66V52Z" fill="${f2}"/><path d="M0 74V-50M0 30L-22 12M0 30L22 12M0 4L-22-14M0 4L22-14M0-20L-13-32M0-20L13-32" stroke="${a}" stroke-width="3.4" stroke-linecap="round" fill="none"/></g>`;
  return (
    blatt(64, 112, 0.72, -34, "#d9693a", "#b8472a", "#7a2a18") +
    blatt(138, 112, 0.72, 34, "#8fae4e", "#6f9140", "#3f5a22") +
    blatt(100, 96, 0.98, 0, "#f8cf62", "#e8a63a", "#94601d") +
    `<circle cx="52" cy="50" r="5" fill="#c23a30"/><circle cx="64" cy="42" r="5" fill="#c23a30"/><path d="M52 50q10 12 20 14M64 42l6 18" stroke="#94601d" stroke-width="2" fill="none"/>`
  );
});
abzeichen(
  "martinsfest",
  GEL[0],
  ["#3a3f78", "#1b2450"],
  (b) =>
    `<circle cx="150" cy="48" r="13" fill="#f7efd0"/><circle cx="156" cy="44" r="12" fill="#343a70"/><circle cx="60" cy="42" r="1.6" fill="#fff"/><circle cx="110" cy="32" r="1.4" fill="#fff"/><circle cx="36" cy="80" r="1.6" fill="#fff"/><circle cx="172" cy="92" r="1.5" fill="#fff"/><path d="M0 164Q70 148 200 160V200H0Z" fill="#26306a"/><circle cx="112" cy="110" r="78" fill="${b.rad("#ffc04a", 0.8)}"/><path d="M40 172L112 44" stroke="#8a5f2c" stroke-width="7" stroke-linecap="round"/><path d="M112 46V70" stroke="#e3cfa2" stroke-width="2.6"/><path d="M84 82Q112 60 140 82Z" fill="#8f2522"/><rect x="82" y="80" width="60" height="60" rx="12" fill="${b.quer("#e4583e", "#ffb648", "#d14a35")}"/><path d="M97 80V140M112 80V140M127 80V140" stroke="#8f2522" stroke-width="2.4" opacity=".55"/><path d="M112 94l4.6 9.6 10.4 1.4-7.600 7.200 1.900 10.400-9.300-5-9.300 5 1.900-10.400-7.600-7.200 10.400-1.400z" fill="#fff3c4"/><rect x="80" y="76" width="64" height="8" rx="4" fill="#7a1c1b"/><rect x="80" y="137" width="64" height="8" rx="4" fill="#7a1c1b"/><path d="M98 146v12M112 146v16M126 146v12" stroke="#fdc638" stroke-width="3.6" stroke-linecap="round"/>`,
);
abzeichen(
  "tierpark",
  ROT[0],
  ["#a8cf8a", "#5f9a55"],
  (b) =>
    `<path d="M0 74Q50 50 100 66T200 58V200H0Z" fill="#4f8a50"/>${b.fichte(30, 98, 52, "#1f5552", "#3c7f73")}${b.fichte(172, 94, 50, "#1f5552", "#3c7f73")}<path d="M60 74L54 36L84 56ZM140 74L146 36L116 56Z" fill="#c9702f"/><path d="M63 66L60 46L76 57ZM137 66L140 46L124 57Z" fill="#5a2d14"/><path d="M52 96Q52 52 100 52T148 96Q146 122 122 134L100 156L78 134Q54 122 52 96Z" fill="${b.lin("#e8934a", "#c9662a")}"/><path d="M52 98Q74 96 86 112Q94 124 100 124T114 112Q126 96 148 98Q146 122 122 134L100 156L78 134Q54 122 52 98Z" fill="#fff6e6"/><circle cx="80" cy="94" r="6.4" fill="#2b1c0e"/><circle cx="120" cy="94" r="6.400" fill="#2b1c0e"/><circle cx="82" cy="91.500" r="2.200" fill="#fff"/><circle cx="122" cy="91.500" r="2.200" fill="#fff"/><ellipse cx="100" cy="140" rx="9" ry="7" fill="#2b1c0e"/><ellipse cx="97" cy="137.500" rx="3" ry="1.800" fill="#fff" opacity=".5"/>`,
);
/* Weitere Aufnäher für eigene Abzeichen und Gruppen (1.1.2027). */
abzeichen(
  "lagerfeuer",
  GEL[0],
  ["#2f4a7a", "#16264c"],
  (b) =>
    `<circle cx="44" cy="52" r="1.8" fill="#fff"/><circle cx="76" cy="34" r="1.5" fill="#fff"/><circle cx="150" cy="44" r="1.8" fill="#fff"/><circle cx="168" cy="78" r="1.5" fill="#fff"/><path d="M0 150Q60 138 110 146T200 142V200H0Z" fill="#26505a"/><circle cx="100" cy="112" r="84" fill="${b.rad("#ffb13c", 0.85)}"/><path d="M100 36C112 62 142 78 140 112C139 138 122 150 100 150C78 150 61 138 60 112C59 92 74 84 78 64C88 70 92 78 93 86C100 72 102 54 100 36Z" fill="${b.lin("#f7a234", "#d9482c")}"/><path d="M101 82C106 98 122 104 121 122C120 138 112 146 100 146C88 146 80 138 80 124C80 112 90 108 92 98C98 102 100 92 101 82Z" fill="#ffd45e"/><path d="M101 112C104 120 111 124 110 133C109 141 106 145 100 145C94 145 90 141 90 134C90 126 99 124 101 112Z" fill="#fff3c4"/><g stroke-linecap="round"><path d="M58 164L142 142" stroke="#5b3517" stroke-width="15"/><path d="M58 142L142 164" stroke="#7d4c22" stroke-width="15"/><path d="M62 141L138 161" stroke="#a46a35" stroke-width="3"/></g><circle cx="142" cy="164" r="6" fill="#d9a866"/><circle cx="58" cy="164" r="6" fill="#c4904f"/>`,
);
abzeichen(
  "ball",
  PET[0],
  ["#a5d6e0", "#dff0e4"],
  (b) =>
    `<path d="M0 140Q60 126 120 134T200 128V200H0Z" fill="#6fa95c"/><path d="M0 158Q70 146 200 154V200H0Z" fill="#5a9450"/><ellipse cx="104" cy="156" rx="42" ry="8" fill="#1f4a2a" opacity=".3"/><circle cx="100" cy="106" r="47" fill="#fff"/><path d="M100 59A47 47 0 0 1 147 106Q124 98 100 106Q106 80 100 59Z" fill="#d9483c"/><path d="M147 106A47 47 0 0 1 100 153Q110 130 100 106Q124 98 147 106Z" fill="#fdc638"/><path d="M100 153A47 47 0 0 1 53 106Q76 116 100 106Q110 130 100 153Z" fill="#178089"/><circle cx="100" cy="106" r="8" fill="#fffaf0"/><path d="M66 84Q74 68 90 66" fill="none" stroke="#cfe3e3" stroke-width="5" stroke-linecap="round"/><path d="M138 130A46 46 0 0 1 100 152" fill="none" stroke="#000" stroke-width="5" opacity=".12"/>`,
);
abzeichen(
  "buch",
  ROT[0],
  ["#f6e3b8", "#e6c98e"],
  (b) =>
    `<g fill="#f0a92c"><path d="M100 34l5 11 12 1.500-9 8 2.500 12-10.500-6-10.500 6 2.500-12-9-8 12-1.500z"/><circle cx="58" cy="54" r="4"/><circle cx="144" cy="50" r="4"/></g><path d="M100 150Q66 130 30 142V82Q66 70 100 92Q134 70 170 82V142Q134 130 100 150Z" fill="#7a1c1b"/><path d="M100 142Q68 122 38 132V78Q68 68 100 88Z" fill="#fffaf0"/><path d="M100 142Q132 122 162 132V78Q132 68 100 88Z" fill="#f3e9d4"/><path d="M50 90Q70 84 90 95M50 103Q70 97 90 108M50 116Q70 110 90 121M110 95Q130 84 150 90M110 108Q130 97 150 103" fill="none" stroke="#b99a62" stroke-width="3.400" stroke-linecap="round"/><path d="M128 72V116L135 109L142 117V73Z" fill="#178089"/><path d="M100 88V142" stroke="#c9b184" stroke-width="2.400"/>`,
);
abzeichen(
  "herz",
  ROT[0],
  ["#fbe3d4", "#f2b9a4"],
  (b) =>
    `<circle cx="100" cy="98" r="74" fill="${b.rad("#fff", 0.8)}"/><path d="M100 158C60 128 42 106 44 82C46 58 78 48 100 74C122 48 154 58 156 82C158 106 140 128 100 158Z" fill="${b.lin("#e4583e", "#a8312a")}"/><path d="M58 84C58 70 70 62 82 66" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/><path d="M100 149C66 123 51 104 52 83M100 149C134 123 149 104 148 83" fill="none" stroke="#fff3c4" stroke-width="2.400" stroke-dasharray="6 6" opacity=".8"/>`,
);
abzeichen(
  "gipfel",
  PET[0],
  ["#8fcbd8", "#e6f1df"],
  (b) =>
    `<circle cx="52" cy="56" r="14" fill="#ffe08a"/><path d="M4 156L66 82L104 124L144 84L198 150V200H4Z" fill="#6fa8ac"/><path d="M36 168L106 56L176 168Z" fill="${b.lin("#4f8f93", "#2c6468")}"/><path d="M106 56L176 168H120L98 120Z" fill="#1f5257" opacity=".45"/><path d="M106 56L128 92L116 88L107 98L95 87L84 92Z" fill="#fff"/><path d="M0 156Q60 142 110 154T200 148V200H0Z" fill="#6fa95c"/>${b.fichte(40, 166, 40, "#174a48", "#2f6f66")}${b.fichte(160, 164, 44, "#174a48", "#2f6f66")}<path d="M106 58V30M97 40H115" stroke="#6e4a22" stroke-width="5" stroke-linecap="round"/>`,
);
abzeichen(
  "fisch",
  PET[0],
  ["#7fd0dc", "#1f8b9c"],
  (b) =>
    `<path d="M0 52Q16 42 33 52T66 52T100 52T133 52T166 52T200 52V0H0Z" fill="#dff3f2"/><path d="M0 52Q16 42 33 52T66 52T100 52T133 52T166 52T200 52" fill="none" stroke="#fff" stroke-width="4"/><path d="M34 190Q28 160 40 142M46 190Q54 166 46 150M160 190Q154 168 164 152" fill="none" stroke="#2f7f5a" stroke-width="7" stroke-linecap="round"/><path d="M128 108L166 78Q160 108 168 138Z" fill="#e07a2c"/><path d="M42 108Q74 62 134 104Q138 108 134 112Q74 154 42 108Z" fill="${b.lin("#ffc04a", "#e8802c")}"/><path d="M84 80Q96 60 116 72L108 90ZM88 136Q100 150 112 142L106 126Z" fill="#e07a2c"/><path d="M78 84Q92 108 78 132" fill="none" stroke="#fff6e0" stroke-width="7"/><path d="M104 84Q116 108 104 132" fill="none" stroke="#fff6e0" stroke-width="6"/><circle cx="62" cy="102" r="6" fill="#fff"/><circle cx="60.500" cy="102" r="3.400" fill="#2b1c0e"/><g fill="none" stroke="#fff" stroke-width="2.600"><circle cx="34" cy="86" r="5"/><circle cx="42" cy="70" r="3.400"/></g>`,
);
abzeichen(
  "gitarre",
  GEL[0],
  ["#f9e2a4", "#eebf63"],
  (b) =>
    `<g fill="#178089"><path d="M44 62V94" stroke="#178089" stroke-width="5"/><ellipse cx="37" cy="95" rx="9" ry="7"/><path d="M44 62q14 2 15 16" fill="none" stroke="#178089" stroke-width="5" stroke-linecap="round"/><path d="M150 112V138" stroke="#178089" stroke-width="4.500"/><ellipse cx="144" cy="139" rx="8" ry="6"/></g><g transform="rotate(38 100 104)"><rect x="93" y="22" width="14" height="74" rx="3" fill="#5b3517"/><path d="M90 12h20l-2 20h-16z" fill="#7d4c22"/><circle cx="87" cy="18" r="3.400" fill="#e9dcc0"/><circle cx="87" cy="27" r="3.400" fill="#e9dcc0"/><circle cx="113" cy="18" r="3.400" fill="#e9dcc0"/><circle cx="113" cy="27" r="3.400" fill="#e9dcc0"/><path d="M100 82C122 82 128 94 122 106C118 114 138 122 138 144C138 166 120 176 100 176C80 176 62 166 62 144C62 122 82 114 78 106C72 94 78 82 100 82Z" fill="${b.lin("#d98a3c", "#a8561f")}"/><path d="M100 88C118 88 122 97 117 106C111 117 131 124 131 144C131 161 117 169 100 169C83 169 69 161 69 144C69 124 89 117 83 106C78 97 82 88 100 88Z" fill="none" stroke="#ffe3ac" stroke-width="2"/><circle cx="100" cy="124" r="14" fill="#3d2210"/><rect x="84" y="150" width="32" height="7" rx="3" fill="#3d2210"/><path d="M96 30V153M100 30V153M104 30V153" stroke="#fff6e0" stroke-width="1.300"/></g>`,
);
abzeichen(
  "kochtopf",
  PET[0],
  ["#fbe7c0", "#f0c988"],
  (b) =>
    `<g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"><path d="M78 66q-8-10 0-20t0-18M102 62q-8-10 0-20t0-18M126 66q-8-10 0-20t0-18"/></g><path d="M130 84L158 44" stroke="#9a6a34" stroke-width="8" stroke-linecap="round"/><path d="M38 104H162" stroke="#0b4a50" stroke-width="11" stroke-linecap="round"/><path d="M50 92H150V136Q150 158 128 158H72Q50 158 50 136Z" fill="${b.quer("#1b7f88", "#3aa3a8", "#0c5a61")}"/><ellipse cx="100" cy="92" rx="52" ry="13" fill="#0b4a50"/><ellipse cx="100" cy="93" rx="45" ry="9" fill="#d9583c"/><circle cx="84" cy="92" r="5" fill="#ffd45e"/><circle cx="106" cy="96" r="5" fill="#7fae48"/><circle cx="122" cy="91" r="4.400" fill="#ffd45e"/><path d="M62 112V136" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/><path d="M70 166q8-12 14 0t14 0t14 0t16 0" fill="none" stroke="#e8802c" stroke-width="7" stroke-linecap="round"/>`,
);
abzeichen(
  "kerze",
  ROT[0],
  ["#3c5a55", "#1c3532"],
  (b) =>
    `<circle cx="100" cy="66" r="72" fill="${b.rad("#ffd45e", 0.95)}"/><path d="M100 32C110 48 116 56 114 67C113 76 107 80 100 80C93 80 87 76 86 67C85 56 94 48 100 32Z" fill="#f7a234"/><path d="M100 50C105 58 108 63 107 69C106 74 104 76 100 76C96 76 94 74 93 69C93 63 97 58 100 50Z" fill="#fff3c4"/><path d="M100 76V90" stroke="#2b1c0e" stroke-width="3.400"/><path d="M80 92Q100 84 120 92V150H80Z" fill="${b.quer("#c23a30", "#e4583e", "#96281f")}"/><path d="M80 92Q100 84 120 92Q118 100 112 98Q110 112 104 99Q92 102 88 99Q82 100 80 92Z" fill="#f0826a"/><g fill="#2f6f4a"><path d="M40 152Q52 130 74 142Q64 162 40 152ZM160 152Q148 130 126 142Q136 162 160 152Z"/></g><path d="M56 166Q66 142 92 150Q84 172 56 166ZM144 166Q134 142 108 150Q116 172 144 166Z" fill="#4f9460"/><circle cx="92" cy="156" r="7.500" fill="#e0443a"/><circle cx="108" cy="157" r="7.500" fill="#c23a30"/><circle cx="100" cy="147" r="7" fill="#ef6a52"/>`,
);
abzeichen("schneeflocke", PET[0], ["#3f7fae", "#1f4a7c"], (b) => {
  let punkte = "";
  for (let i = 0; i < 22; i++)
    punkte += `<circle cx="${r(b.z() * 200)}" cy="${r(b.z() * 200)}" r="${r(1.4 + b.z() * 2.4)}" fill="#fff" opacity=".6"/>`;
  let arme = "";
  for (let i = 0; i < 6; i++)
    arme += `<path transform="rotate(${i * 60})" d="M0 0V-62M0-26L-15-39M0-26L15-39M0-44L-11-54M0-44L11-54"/>`;
  return `${punkte}<circle cx="100" cy="100" r="76" fill="${b.rad("#dff3ff", 0.55)}"/><g transform="translate(100 102)" fill="none" stroke="#173a62" stroke-width="10" stroke-linecap="round" opacity=".35">${arme}</g><g transform="translate(100 99)" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round">${arme}</g><circle cx="100" cy="99" r="8" fill="#cfe8f6"/>`;
});
/* ── Hausschuh 200 × 200, Paar von schräg oben ─────────────────── */
{
  const b = new Bild(200, 200, 2);
  const schuh = (dx, dy, w) =>
    `<g transform="translate(${dx} ${dy}) rotate(${w})"><path d="M-27 74Q-38 20-33-22Q-28-66 0-68Q28-66 33-22Q38 20 27 74Q0 92-27 74Z" fill="#6b4d25"/><path d="M-25 70Q-35 20-30-22Q-26-62 0-64Q26-62 30-22Q35 20 25 70Q0 86-25 70Z" fill="${b.lin("#f3e6c8", "#d9c090")}"/><path d="M-33-6Q-36-62 0-68Q36-62 33-6Q34 10 32 16Q0-6-32 16Q-34 10-33-6Z" fill="${b.quer("#d4574a", "#a8312a")}"/><path d="M-32 16Q0-6 32 16" fill="none" stroke="#fbf1dc" stroke-width="7" stroke-linecap="round"/><path d="M-27-18Q-24-54 0-60Q24-54 27-18" fill="none" stroke="#fbf1dc" stroke-width="1.8" stroke-dasharray="4 4" opacity=".7"/><path d="M0-20c-5-9-17-6-15 3 1 7 9 11 15 16 6-5 14-9 15-16 2-9-10-12-15-3z" fill="#fdc638"/><path d="M-17 40Q0 50 17 40M-15 54Q0 63 15 54" fill="none" stroke="#b99a62" stroke-width="2" opacity=".6"/></g>`;
  b.add(
    b.schatten(96, 184, 46, 8, "#0b2a2c", 0.3),
    `<g transform="translate(100 98) scale(1.12) translate(-100 -98)">${schuh(100, 96, 12)}</g>`,
  );
  b.schreib("fundstuecke/schuh");
}
console.log("Titelbilder, Alben, Abzeichen und Hausschuh geschrieben");
