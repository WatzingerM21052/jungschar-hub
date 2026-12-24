/*
 * Dunkle Farbkleider (Hell/Dunkel-Schalter, 7.12., Issue #41).
 *
 * Aufruf (aus tools/darstellung):
 *   node dunkel.mjs ../../apps/web/src/lib/design/dunkel.css
 *
 * Jedes Theme bekommt eine eigene dunkle Palette aus seinem eigenen Farbton:
 * Grund und Flächen sind sehr dunkel und leicht in der Theme-Farbe getönt,
 * die Schrift ist hell, der Akzent wird aufgehellt (gleicher Farbton), Knöpfe
 * haben dann dunkle Schrift auf hellem Akzent. Gerechnet in OKLCH, damit
 * die Helligkeit über alle Farbtöne gleich wirkt. Ausgegeben werden feste
 * Hex-Werte, damit `themes.spec.ts` die Kontraste prüfen kann.
 *
 * Ruhig (12.12., User: „nicht so kontrastintensiv … angenehm fürs Auge“):
 * Schrift nicht reinweiß, Akzente, Status- und Gruppenfarben in der
 * Sättigung gedämpft (`ruhig`), grelle Gelbtöne der Leiste abgemildert.
 *
 * Der Generator bricht ab, wenn eine Paarung die Kontrastregeln verfehlt:
 * Schrift ≥ 4,5:1, Gruppenfarben und Ränder von Bedienelementen ≥ 3:1.
 */
import { writeFileSync } from 'node:fs';

/* ── Farbrechnung ───────────────────────────────────────────────────── */
const hexZuRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbZuOklch([r, g, b]) {
	[r, g, b] = [r, g, b].map(lin);
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
	const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
	const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
	return [L, Math.hypot(a, bb), ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360];
}

function oklchZuRgb(L, C, H) {
	const a = C * Math.cos((H * Math.PI) / 180);
	const b = C * Math.sin((H * Math.PI) / 180);
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	];
}

/** OKLCH → Hex; zu bunte Farben werden in der Sättigung gekürzt, bis sie passen. */
function hex(L, C, H) {
	let c = C;
	for (let i = 0; i < 60; i++) {
		const rgb = oklchZuRgb(L, c, H);
		if (rgb.every((x) => x >= -0.0005 && x <= 1.0005))
			return (
				'#' +
				rgb
					.map((x) => Math.round(gamma(Math.min(1, Math.max(0, x))) * 255))
					.map((x) => x.toString(16).padStart(2, '0'))
					.join('')
			);
		c *= 0.94;
	}
	throw new Error(`Farbe außerhalb: ${L} ${C} ${H}`);
}

const leuchtdichte = (h) => {
	const [r, g, b] = hexZuRgb(h).map(lin);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const kontrast = (a, b) => {
	const [x, y] = [leuchtdichte(a), leuchtdichte(b)].sort((p, q) => q - p);
	return (x + 0.05) / (y + 0.05);
};
const ton = (h) => rgbZuOklch(hexZuRgb(h));
/** Ruhig: gleiche Helligkeit und Farbton, weniger Sättigung. */
const RUHE = 0.72;
const ruhig = (h, f = RUHE) => {
	const [L, C, H] = ton(h);
	return hex(L, C * f, H);
};
const ruhigAlle = (o) =>
	Object.fromEntries(Object.entries(o).map(([k, v]) => [k, /^#[0-9a-f]{6}$/i.test(v) ? ruhig(v) : v]));

/* ── Eingaben je Theme (helle Werte aus tokens.css/themes.css) ───────── */
/*
 * grund: Farbton für Grund und Flächen (meist die Navigation),
 * akzent: heller Akzent, zweit: Zweitfarbe (Ocker, Almgrün …).
 * leisteHell: Themes mit heller Leiste; im Dunkeln wird sie dunkel.
 */
const THEMES = {
	wald: { grund: '#0b4a50', akzent: '#007883', zweit: '#a17d49' },
	klar: { grund: '#0b4a50', akzent: '#007883', zweit: '#a17d49', leisteHell: true, kuehl: true },
	bento: { grund: '#15282a', akzent: '#007883', zweit: '#a17d49', leisteAktiv: '#fdc638' },
	kirchenjahr: { grund: '#2f6b3a', akzent: '#2f6b3a', zweit: '#a17d49', leisteHell: true },
	abenteuer: { grund: '#2b3a2f', akzent: '#2e5e4e', zweit: '#b4521d', warm: true },
	zelt: { grund: '#23361f', akzent: '#2f5d2a', zweit: '#c0501a', leisteAktiv: '#f2c14e' },
	alm: { grund: '#12304f', akzent: '#1d4e89', zweit: '#3d7a3a' },
	hofkirchen: { grund: '#1f4a2a', akzent: '#a32a26', zweit: '#3b7a3f' },
	wiese: { grund: '#3a1f5c', akzent: '#c0265f', zweit: '#b8620a', leisteAktiv: '#ffd23f' },
	// Von Hand abgestimmt (25.12.): `eigen` gewinnt über die gerechnete Palette.
	schlicht: {
		grund: '#16294a', akzent: '#23457a', zweit: '#7b8592',
		eigen: {
			grund: '#12161d', flaeche: '#1b212b', text: '#e2e6ec', leise: '#a5afbc', linie: '#323b48',
			akzent: '#9db8e4', aufAkzent: '#0d1726', akzentStark: '#c3d5f2', zart: '#26344b', zart2: '#222a36',
			tief: '#2d4a78', zweit: '#2a313c', zweitText: '#c3cad4', hinweis: '#c9d1dd', leiste: '#171c25',
			dazu: { '--hinweis-flaeche': '#2a3342', '--hinweis-text': '#e2e6ec', '--gruppe-minis': '#9aa6b6' }
		}
	},
	kontrast: {
		grund: '#00265e', akzent: '#003c96', zweit: '#7a4a00',
		eigen: {
			grund: '#000000', flaeche: '#0d0d0d', text: '#ffffff', leise: '#dedede', linie: '#a0a0a0',
			akzent: '#ffd400', aufAkzent: '#000000', akzentStark: '#ffe666', zart: '#3a3200', zart2: '#1c1c1c',
			tief: '#262626', zweit: '#2e2e2e', zweitText: '#ffe9b0', hinweis: '#ffd400', leiste: '#000000'
		}
	},
	sternenlager: {
		grund: '#1a2150', akzent: '#3a45a0', zweit: '#b0701a',
		eigen: {
			grund: '#0d1230', flaeche: '#181e44', text: '#e8eafa', leise: '#b0b6d8', linie: '#343c72',
			akzent: '#ffc65c', aufAkzent: '#241600', akzentStark: '#ffdc9a', zart: '#2b3268', zart2: '#212856',
			tief: '#38439a', zweit: '#4a3416', zweitText: '#ffd694', hinweis: '#ffc65c', leiste: '#0f1538'
		}
	}
};
/* Alle Rollen einer von Hand abgestimmten dunklen Fassung. */
const vonHand = (d) => ({
	'--hintergrund': d.grund, '--farbe-grund': d.grund,
	'--flaeche': d.flaeche, '--farbe-flaeche': d.flaeche,
	'--text': d.text, '--farbe-tinte': d.text,
	'--text-leise': d.leise, '--farbe-text-2': d.leise,
	'--farbe-linie': d.linie, '--karte-rand': d.linie,
	'--akzent': d.akzent, '--farbe-petrol-500': d.akzent, '--akzent-text': d.aufAkzent,
	'--akzent-dunkel': d.akzentStark, '--text-stark': d.akzentStark,
	'--akzent-hell': d.zart, '--farbe-petrol-100': d.zart, '--akzent-tief': d.tief,
	'--flaeche-zart': d.zart2,
	'--zweit-flaeche': d.zweit, '--farbe-ocker-hell': d.zweit,
	'--zweit-text': d.zweitText, '--zweit-akzent': d.zweitText,
	'--glas': d.flaeche, '--glas-rand': d.linie,
	'--hinweis': d.hinweis,
	'--navigation': d.leiste, '--leiste': d.leiste,
	'--leiste-text': d.text, '--leiste-leise': d.leise, '--leiste-stark': '#ffffff',
	'--leiste-linie': d.linie, '--leiste-rand': d.linie, '--leiste-hover': 'rgba(255, 255, 255, 0.08)',
	'--leiste-aktiv': d.zart, '--leiste-aktiv-text': d.akzentStark, '--leiste-marke': d.akzent,
	...d.dazu
});
/* Kirchenjahr: Der Akzent folgt der liturgischen Zeit (wie hell). */
const KIRCHENZEITEN = {
	violett: { zeiten: ['advent', 'fastenzeit'], akzent: '#5b3a8a' },
	gold: { zeiten: ['weihnachten', 'ostern'], akzent: '#a07a14' },
	rot: { zeiten: ['pfingsten'], akzent: '#a32a26' }
};

/* Gruppen- und Statusfarben im Dunkeln: gleiche Farbtöne, heller (≥ 3:1 als Punkt). */
const GEMEINSAM = ruhigAlle({
	'--gruppe-fuechse': '#e07a35',
	'--gruppe-wichtel': '#2fb3c2',
	'--gruppe-adler': '#6f9be3',
	'--gruppe-minis': '#c49a5e',
	'--gruppe-pfarre': '#5fa864',
	'--gruppe-aktion': '#a5b332',
	'--gruppe-eltern': '#b77fcf',
	'--gruppe-sonst': '#93a3a5'
});

/* ── Palette aus den Eingaben ───────────────────────────────────────── */
function palette(e, akzentHex = e.akzent) {
	const [, gc, gh] = ton(e.grund);
	const [, ac, ah] = ton(akzentHex);
	const [, zc, zh] = ton(e.zweit);
	// Tönung von Grund und Fläche: Nachtfarben statt Schwarz (Runde 7.12.: „nicht
	// pechschwarz“), deutlich getönt wie die Nachtlandschaften, aber ruhig.
	const tc = Math.min(0.045, Math.max(0.025, gc * 0.6));
	const p = {
		'--hintergrund': hex(0.245, tc, gh),
		'--flaeche': hex(0.295, tc * 0.9, gh),
		'--text': hex(0.91, Math.min(0.014, tc), gh),
		'--text-leise': hex(0.76, Math.min(0.025, tc), gh),
		'--farbe-linie': hex(0.41, tc, gh),
		'--akzent': hex(0.79, Math.min(0.095, Math.max(ac, 0.07)), ah),
		'--akzent-hell': hex(0.37, Math.min(0.06, ac * 0.6), ah),
		'--akzent-dunkel': hex(0.86, Math.min(0.075, ac), ah),
		'--zweit-flaeche': hex(0.36, Math.min(0.04, zc * 0.5), zh),
		'--zweit-text': hex(0.85, Math.min(0.065, zc), zh),
		'--zweit-akzent': hex(0.72, Math.min(0.085, zc), zh),
		'--farbe-petrol-500': hex(0.72, Math.min(0.09, Math.max(ac, 0.07)), ah)
	};
	p['--akzent-text'] = hex(0.2, Math.min(0.03, ac * 0.3), ah);
	// Große Akzentflächen (z. B. „Als Nächstes“): tief und satt statt grellem Pastell.
	p['--akzent-tief'] = hex(0.45, Math.min(0.085, Math.max(ac, 0.06)), ah);
	// Rohfarben, die Komponenten direkt als helle Flächen nutzen, und die Schrift-Rollen.
	// --farbe-petrol-50 bleibt: daraus entsteht die helle Navigationsschrift.
	p['--text-stark'] = p['--akzent-dunkel'];
	p['--farbe-grund'] = p['--hintergrund'];
	p['--farbe-flaeche'] = p['--flaeche'];
	p['--farbe-tinte'] = p['--text'];
	p['--farbe-text-2'] = p['--text-leise'];
	p['--farbe-petrol-100'] = p['--akzent-hell'];
	p['--farbe-ocker-hell'] = p['--zweit-flaeche'];
	p['--flaeche-zart'] = hex(0.335, Math.min(0.045, ac * 0.4), ah);
	p['--karte-rand'] = p['--farbe-linie'];
	p['--glas'] = p['--flaeche'] + 'f0';
	p['--glas-rand'] = p['--farbe-linie'] + 'e6';
	const aktiv = e.leisteAktiv ? ruhig(e.leisteAktiv, 0.65) : undefined;
	p['--leiste-aktiv'] = aktiv ?? p['--akzent'];
	p['--leiste-aktiv-text'] = aktiv ? hex(0.2, tc, gh) : p['--akzent-text'];
	p['--leiste-marke'] = aktiv ?? p['--akzent'];
	if (e.leisteHell) {
		Object.assign(p, {
			'--leiste': p['--flaeche'],
			'--leiste-text': hex(0.88, Math.min(0.015, tc), gh),
			'--leiste-leise': p['--text-leise'],
			'--leiste-stark': p['--text'],
			'--leiste-hover': 'rgba(255, 255, 255, 0.06)',
			'--leiste-linie': p['--farbe-linie'],
			'--leiste-rand': p['--farbe-linie']
		});
	}
	if (e.eigen) Object.assign(p, vonHand(e.eigen));
	// Papier (Stempel, Brief, Ausweis) außerhalb von .hell-bleiben: wie Nachtpapier.
	p['--papier'] = p['--flaeche-zart'];
	p['--papier-tief'] = p['--flaeche'];
	p['--papier-rand'] = p['--farbe-linie'];
	p['--papier-text'] = p['--text'];
	p['--goldbraun'] = hex(0.8, 0.06, 75);
	return p;
}

/* Status: gleich für alle Themes (dunkle Flächen, helle Schrift). */
const STATUS = {
	...ruhigAlle({
	// Feste Farben, die als Schrift dienen (Kontrast-Scan 7.12.): im Dunkeln hell.
	'--farbe-ocker-dunkel': '#e0b878',
	'--farbe-wappen-rot': '#ff8a80',
	'--liturgie-rot': '#ff8f84',
	'--hinweis-flaeche': '#3d3215',
	'--hinweis-text': '#f6d98a',
	'--vorschlag-flaeche': '#3a3016',
	'--vorschlag-rand': '#c99a1a',
	'--vorschlag-text': '#f3d27e',
	'--warnung': '#ff8a7a',
	'--warnung-dunkel': '#ffb3a8',
	'--warnung-flaeche': '#3d1c19',
	'--warnung-rand': '#7a2f28',
	'--erfolg': '#7fcf86',
	'--erfolg-flaeche': '#1b3320',
	'--erfolg-rand': '#2f5e36',
	'--liturgie-violett-hell': '#33284a',
	'--liturgie-violett-hell-text': '#cdb6ef',
	'--liturgie-gruen-hell': '#1f3324',
	'--liturgie-gruen-hell-text': '#9fd3a7',
	'--liturgie-rot-hell': '#3d1f1d',
	'--liturgie-rot-hell-text': '#f1a7a1',
	'--liturgie-weiss-hell': '#3a3216',
	'--liturgie-weiss-text': '#f0d58a'
	}),
	// Hinweis-Gelb (Bänder, Marken): gedämpftes Gold, darauf dunkle Tinte.
	'--hinweis': ruhig('#e2bd55', 0.8),
	'--auf-hinweis': '#1d1808',
	'--schatten-schwebend': '0 2px 6px rgb(0 0 0 / 0.3), 0 12px 28px rgb(0 0 0 / 0.4)',
	'--schatten-ueberlagerung': '0 6px 16px rgb(0 0 0 / 0.35), 0 24px 60px rgb(0 0 0 / 0.55)'
};

/* ── Prüfen ─────────────────────────────────────────────────────────── */
const fehler = [];
function pruefe(name, p) {
	const alle = { ...STATUS, ...GEMEINSAM, ...p };
	const paar = (a, b, min) => {
		const k = kontrast(alle[a], alle[b]);
		if (k < min) fehler.push(`${name}: ${a} auf ${b} ${k.toFixed(2)} < ${min}`);
	};
	for (const f of ['--hintergrund', '--flaeche']) {
		paar('--text', f, 7);
		paar('--text-leise', f, 4.5);
		paar('--akzent', f, 4.5);
		paar('--warnung', f, 4.5);
		paar('--erfolg', f, 4.5);
		for (const x of ['--farbe-ocker-dunkel', '--farbe-wappen-rot', '--liturgie-rot']) paar(x, f, 4.5);
		for (const g of Object.keys(GEMEINSAM)) paar(g, f, 3);
	}
	paar('--akzent-text', '--akzent', 4.5);
	paar('--akzent-text', '--akzent-dunkel', 4.5);
	paar('--text', '--akzent-hell', 4.5);
	paar('--text-stark', '--akzent-hell', 4.5);
	paar('--text-stark', '--flaeche', 4.5);
	paar('--text-stark', '--flaeche-zart', 4.5);
	paar('--text', '--flaeche-zart', 4.5);
	paar('--akzent', '--akzent-hell', 3);
	paar('--text', '--akzent-tief', 4.5);
	paar('--akzent-dunkel', '--akzent-tief', 4.5);
	paar('--zweit-text', '--zweit-flaeche', 4.5);
	paar('--hinweis-text', '--hinweis-flaeche', 4.5);
	paar('--auf-hinweis', '--hinweis', 7);
	paar('--vorschlag-text', '--vorschlag-flaeche', 4.5);
	paar('--warnung', '--warnung-flaeche', 4.5);
	paar('--erfolg', '--erfolg-flaeche', 4.5);
	paar('--leiste-aktiv-text', '--leiste-aktiv', 4.5);
	for (const l of ['violett', 'gruen', 'rot'])
		paar(`--liturgie-${l}-hell-text`, `--liturgie-${l}-hell`, 4.5);
	paar('--liturgie-weiss-text', '--liturgie-weiss-hell', 4.5);
	if (p['--leiste'] && p['--leiste-text']) paar('--leiste-text', '--leiste', 4.5);
}

/* ── Ausgabe ────────────────────────────────────────────────────────── */
const zeilen = (o) =>
	Object.entries(o)
		.map(([k, v]) => `\t${k}: ${v};`)
		.join('\n');
const auswahl = (theme, extra = '') =>
	`:root[data-modus='dunkel']${extra}[data-theme='${theme}'],\n[data-modus='dunkel']${extra} [data-theme='${theme}']`;

let css = `/*
 * Dunkle Farbkleider (Hell/Dunkel-Schalter, 7.12., Issue #41). ERZEUGT von
 * \`tools/darstellung/dunkel.mjs\`, nicht von Hand ändern.
 *
 * Gilt, wenn am <html> \`data-modus="dunkel"\` steht (gesetzt von
 * \`static/theme-start.js\` und \`lib/darstellung/modus.svelte.ts\`; „Wie das
 * Gerät“ wird dort zu hell oder dunkel aufgelöst). Hell bleibt unverändert.
 *
 * Jedes Theme hat einen eigenen Block in derselben Schreibweise wie in
 * \`themes.css\`, eine Stufe genauer: So gewinnt Dunkel über das helle Theme,
 * auch in den Vorschauen des Themes-Editors (eigenes \`data-theme\`).
 * Kontraste prüft \`themes.spec.ts\`.
 */

/* Gemeinsam: Status, Liturgie, Gruppen, Schatten, Seitenhimmel. */
:root[data-modus='dunkel'],
[data-modus='dunkel'] [data-theme] {
${zeilen(STATUS)}
${zeilen(GEMEINSAM)}
	--muster-bild: none;
	color-scheme: dark;
}
`;
for (const [id, e] of Object.entries(THEMES)) {
	const p = palette(e);
	pruefe(id, p);
	css += `\n/* ${id} */\n${auswahl(id)} {\n${zeilen(p)}\n}\n`;
}
for (const [name, k] of Object.entries(KIRCHENZEITEN)) {
	const p = palette(THEMES.kirchenjahr, k.akzent);
	pruefe(`kirchenjahr/${name}`, p);
	const nur = Object.fromEntries(
		Object.entries(p).filter(([n]) => /akzent|petrol|text-stark|zart|leiste-(aktiv|marke)/.test(n))
	);
	const z = k.zeiten.map((x) => `[data-kirchenzeit='${x}']`).join(', ');
	const zs = k.zeiten.length > 1 ? `:is(${z})` : z;
	css += `\n/* kirchenjahr, ${name} */\n${auswahl('kirchenjahr', zs)} {\n${zeilen(nur)}\n}\n`;
}

/*
 * Seitenhimmel und Kartenschatten im Dunkeln. Im Dunkeln ist immer Nacht
 * (`szenenZeit` in tageszeitDokument.ts): Welten, Szenen und Dorf zeigen ihre
 * Nachtfassung, der Seitenhimmel oben nimmt deutlich den Nachtton auf.
 */
css += `
:root[data-modus='dunkel'] {
	--himmel-ton: color-mix(in oklab, var(--szene-ton) 40%, var(--hintergrund));
}
:root[data-modus='dunkel'][data-tageszeit] {
	--himmel-ton: color-mix(in oklab, var(--szene-ton) 40%, var(--hintergrund));
}
:root[data-modus='dunkel'][data-theme='abenteuer'],
[data-modus='dunkel'] [data-theme='abenteuer'] {
	--karte-schatten: 0 2px 0 rgb(0 0 0 / 0.35);
}
:root[data-modus='dunkel'][data-theme='wiese'],
[data-modus='dunkel'] [data-theme='wiese'] {
	--karte-rand: #6b4d8f;
	--karte-schatten: 4px 4px 0 #6b4d8f;
}
`;

/*
 * Nachtpapier (.hell-bleiben, 12.12.): Bis dahin blieb Papier (Info-Brief,
 * Datumsstempel, Zettel, Pass, Ausweis) auch im Dunkeln hell und leuchtete
 * nachts grell (User 12.12.). Jetzt ist es warmes, gedämpftes Papier im
 * Mondlicht: etwas heller und wärmer als die Karten, mit heller Schrift. Die
 * Akzente erbt es vom dunklen Theme (auch die Farbe der Kirchenzeit). Für Papier-Deko in Komponenten gibt
 * es `--papier`, `--papier-tief`, `--papier-rand`, `--papier-text` und
 * `--goldbraun`
 * (hell in tokens.css).
 */
const PAPIER_TON = 75;
/* Goldbraune Schrift auf Papier (Ausweis, Stempel): im Dunkeln hell. */
const GOLDBRAUN = hex(0.8, 0.06, PAPIER_TON);
/*
 * Nachtpapier im Farbton des Themes (User 12.12.: ein warmes Braun passte
 * nicht zu den petrolblauen Karten): eine Stufe heller als die Karte, damit
 * es als Papier erkennbar bleibt, sonst dieselbe Familie.
 */
const papier = (p) => ({
	'--hintergrund': p['--flaeche'],
	'--flaeche': p['--flaeche-zart'],
	'--flaeche-zart': p['--akzent-hell'],
	'--farbe-linie': p['--farbe-linie'],
	'--karte-rand': p['--farbe-linie'],
	'--farbe-grund': p['--flaeche'],
	'--farbe-flaeche': p['--flaeche-zart'],
	'--papier': p['--flaeche-zart'],
	'--papier-tief': p['--flaeche'],
	'--papier-rand': p['--farbe-linie'],
	'--papier-text': p['--text'],
	'--goldbraun': GOLDBRAUN
});
css += `
:root[data-modus='dunkel'] .hell-bleiben {
	color: var(--text);
}
`;
for (const [id, e] of Object.entries(THEMES)) {
	const dunkel = palette(e);
	const p = papier(dunkel);
	const pruef = { ...dunkel, ...p };
	for (const [a, b, min] of [
		['--text', '--flaeche', 7],
		['--text', '--flaeche-zart', 4.5],
		['--text-leise', '--flaeche', 4.5],
		['--text-leise', '--hintergrund', 4.5],
		['--akzent', '--flaeche', 4.5],
		['--text-stark', '--flaeche', 4.5],
		['--goldbraun', '--flaeche', 4.5],
		['--goldbraun', '--hintergrund', 4.5]
	]) {
		const k = kontrast(pruef[a], pruef[b]);
		if (k < min) fehler.push(`${id} (Nachtpapier): ${a} auf ${b} ${k.toFixed(2)} < ${min}`);
	}
	css += `:root[data-modus='dunkel'][data-theme='${id}'] .hell-bleiben {\n${zeilen(p)}\n}\n`;
}

/*
 * Leerer Abzeichen-Platz („noch frei“, 13.12.): Das Bild ist eine helle
 * Scheibe; nachts wird es zur dunklen Scheibe mit hellem Strichrand, in
 * allen Pass-Stilen und auch dort, wo ein unbekanntes Motiv darauf zurückfällt.
 * (Ersetzt die hellen Papier-Inseln `.papier-hell`, seit der Pass eigene
 * Nachtfassungen hat.)
 */
css += `
:root[data-modus='dunkel'] img[src$='abzeichen/frei.svg'] {
	filter: invert(0.86) hue-rotate(180deg) saturate(0.7) !important;
}
`;

if (fehler.length) {
	console.error(fehler.join('\n'));
	process.exit(1);
}
writeFileSync(process.argv[2], css);
console.log('ok', Object.keys(THEMES).length, 'Themes');
