// Kontrast-Scan für Dunkel (7.12.2026, PR #187).
//
// Misst im dunklen Modus jede sichtbare Schrift (4,5:1, groß 3:1) und jedes
// Icon (3:1) gegen den echten Hintergrund: Vorfahren mit Farbe, halbtransparent
// gemischt. Elemente auf Bildern oder Verläufen werden übersprungen.
//
// Aufruf (Dev-Server läuft auf Port 5180, aus code/main):
//   node tools/darstellung/kontrast-scan.mjs <Rolle> <Seiten> <Themes> [Breite] [Ausgabe.json]
// Beispiel:
//   MSYS_NO_PATHCONV=1 node tools/darstellung/kontrast-scan.mjs Elternteil /,/kalender wald,alm 390
// Rolle wie auf /einloggen („Elternteil“, „Admin“ …). Andere Adresse: JH_URL=…
// Modus: JH_MODUS=hell prüft den hellen Modus (Standard dunkel, 14.12.2026).
// JH_SITZUNG=leitung meldet direkt über die Sitzung an (Build-Vorschau ohne /einloggen).
// JH_DESIGN=leitungsraum:tafel stellt eine Ansicht der Design-Werkstatt ein.
// Ausgabe: Liste der Stellen unter dem Mindestwert, gleiche Stelle über Themes zusammengefasst.
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";
const [
  rolle,
  seitenArg,
  themenArg,
  breite = "1440",
  aus = "kontrast-scan.json",
] = process.argv.slice(2);
const B = process.env.JH_URL ?? "http://localhost:5180";
const MODUS = process.env.JH_MODUS ?? "dunkel";
const br = await chromium.launch();
const ctx = await br.newContext({
  serviceWorkers: "block",
  viewport: { width: +breite, height: 900 },
  reducedMotion: "reduce",
});
const p = await ctx.newPage();
if (process.env.JH_SITZUNG) {
  await p.goto(B + "/");
  await p.evaluate(
    (r) => sessionStorage.setItem("jungschar-hub:anmeldung", JSON.stringify(r)),
    process.env.JH_SITZUNG,
  );
} else {
  await p.goto(B + "/einloggen");
  await p.waitForTimeout(1500);
  await p.getByText(`Als ${rolle} einloggen`).first().click();
  await p.waitForTimeout(2000);
}
const funde = [];
for (const theme of themenArg.split(",")) {
  await p.evaluate(
    ([t, m, d]) => {
      localStorage.setItem("jh.theme", t);
      localStorage.setItem("jh.modus", m);
      if (d)
        localStorage.setItem(`jh.design.${d.split(":")[0]}`, d.split(":")[1]);
    },
    [theme, MODUS, process.env.JH_DESIGN],
  );
  for (const s of seitenArg.split(",")) {
    try {
      await p.goto(B + s, { waitUntil: "networkidle", timeout: 20000 });
    } catch {
      /* weiter */
    }
    await p.waitForTimeout(700);
    // Leere Seite (z. B. veraltete Vorschau) nicht als „0 Funde“ durchgehen lassen.
    if ((await p.locator("h1").count()) === 0)
      console.warn(`LEER: ${s} (${theme})`);
    const r = await p.evaluate(() => {
      const parse = (c) => {
        const m = c.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const v = m[1]
          .split(/[ ,/]+/)
          .filter(Boolean)
          .map(Number);
        return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
      };
      const lum = ([r, g, b]) => {
        const f = (c) => {
          c /= 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const k = (a, b) => {
        const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
        return (x + 0.05) / (y + 0.05);
      };
      const mix = (top, bot) => {
        const a = top[3];
        return [0, 1, 2].map((i) => top[i] * a + bot[i] * (1 - a)).concat(1);
      };
      // Hintergrund: Schichten von innen nach außen sammeln.
      function grund(el) {
        const schichten = [];
        let bild = false;
        for (let e = el; e; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (
            cs.backgroundImage &&
            cs.backgroundImage !== "none" &&
            e !== document.documentElement &&
            e !== document.body
          ) {
            bild = true;
            break;
          }
          const c = parse(cs.backgroundColor);
          if (c && c[3] > 0) {
            schichten.push(c);
            if (c[3] >= 0.999) break;
          }
        }
        if (bild) return { bild: true };
        let farbe = parse(getComputedStyle(document.body).backgroundColor) || [
          0, 0, 0, 1,
        ];
        if (farbe[3] < 1) farbe = [0, 0, 0, 1];
        for (let i = schichten.length - 1; i >= 0; i--)
          farbe = mix(schichten[i], farbe);
        return { farbe };
      }
      // Liegt das Element über einem Bild (Welt/Szene), das nicht Vorfahr ist?
      function ueberBild(el) {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2,
          y = r.top + r.height / 2;
        if (y < 0 || y > innerHeight) return false;
        for (const u of document.elementsFromPoint(x, y)) {
          if (u === el || u.contains(el) || el.contains(u)) continue;
          const cs = getComputedStyle(u);
          if (
            u.tagName === "IMG" ||
            u.tagName === "svg" ||
            (cs.backgroundImage !== "none" &&
              u !== document.body &&
              u !== document.documentElement)
          )
            return true;
          const c = parse(cs.backgroundColor);
          if (c && c[3] > 0.9) return false;
        }
        return false;
      }
      const sichtbar = (el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return false;
        for (let e = el; e; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (
            cs.visibility === "hidden" ||
            cs.display === "none" ||
            +cs.opacity < 0.05
          )
            return false;
        }
        return true;
      };
      const name = (el) => {
        const t = (el.textContent || "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 40);
        const klasse =
          typeof el.className === "string"
            ? el.className
                .split(" ")
                .filter((c) => !c.startsWith("svelte-"))
                .join(".")
            : "";
        let pfad = "";
        let e = el.parentElement,
          n = 0;
        while (e && n < 2) {
          const kl =
            typeof e.className === "string"
              ? e.className
                  .split(" ")
                  .filter((c) => !c.startsWith("svelte-"))[0]
              : "";
          pfad = (kl ? "." + kl : e.tagName.toLowerCase()) + " > " + pfad;
          e = e.parentElement;
          n++;
        }
        return `${pfad}${el.tagName.toLowerCase()}${klasse ? "." + klasse : ""} „${t}“`;
      };
      const aus = [];
      const ziele = [];
      for (const el of document.querySelectorAll("body *")) {
        if (el.closest("svg") && el.tagName !== "svg") continue;
        if (el.tagName === "svg") {
          // Nur Icons (klein, currentColor-artig).
          const r = el.getBoundingClientRect();
          if (r.width <= 40 && r.height <= 40) ziele.push([el, "icon"]);
          continue;
        }
        const hatText = [...el.childNodes].some(
          (n) => n.nodeType === 3 && n.textContent.trim(),
        );
        if (hatText) ziele.push([el, "text"]);
      }
      for (const [el, art] of ziele) {
        if (!sichtbar(el)) continue;
        const cs = getComputedStyle(el);
        let farbe;
        if (art === "icon") {
          const kind =
            el.querySelector(
              "path,circle,rect,line,polyline,polygon,ellipse",
            ) || el;
          const ks = getComputedStyle(kind);
          farbe =
            parse(ks.stroke !== "none" ? ks.stroke : ks.fill) ||
            parse(cs.color);
          if (!farbe) continue;
        } else farbe = parse(cs.color);
        if (!farbe) continue;
        let deck = 1;
        for (let e = el; e; e = e.parentElement)
          deck *= +getComputedStyle(e).opacity;
        const g = grund(el);
        if (g.bild || ueberBild(el)) continue;
        const f = mix([farbe[0], farbe[1], farbe[2], farbe[3] * deck], g.farbe);
        const kontrast = k(f, g.farbe);
        const gross =
          parseFloat(cs.fontSize) >= 24 ||
          (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700);
        const min = art === "icon" || gross ? 3 : 4.5;
        // Deaktiviertes darf leiser sein.
        if (el.closest('[disabled],[aria-disabled="true"]')) continue;
        if (kontrast < min)
          aus.push({
            art,
            kontrast: +kontrast.toFixed(2),
            min,
            el: name(el),
            farbe: f.slice(0, 3).map(Math.round).join(","),
            grund: g.farbe.slice(0, 3).map(Math.round).join(","),
          });
      }
      return aus;
    });
    for (const x of r) funde.push({ theme, seite: s, ...x });
  }
}
writeFileSync(aus, JSON.stringify(funde, null, 1));
// Zusammenfassen: gleiches Element über Themes hinweg.
const gruppen = new Map();
for (const f of funde) {
  const key = f.seite + " | " + f.el;
  const g = gruppen.get(key) ?? { ...f, themes: [] };
  g.themes.push(`${f.theme}:${f.kontrast}`);
  gruppen.set(key, g);
}
console.log(`Funde: ${funde.length}, Stellen: ${gruppen.size}`);
for (const [key, g] of gruppen)
  console.log(
    `${g.art} ${key}  [${g.themes.join(" ")}]  ${g.farbe} auf ${g.grund}`,
  );
await br.close();
