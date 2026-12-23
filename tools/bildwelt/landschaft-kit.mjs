// Gemeinsame Zeichen-Helfer der Landschafts-Ebenen (Wald: landschaft.mjs,
// Themes: landschaft-themes.mjs). Deterministisch: gleiche Saat, gleiche Form.
export const B = 2400;

export function zufall(seed) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
export const r1 = (n) => Math.round(n * 10) / 10;
export const wel = (amp, k, phase, x) => amp * Math.sin((2 * Math.PI * k * x) / B + phase);

export function linie(basis, wellen) {
	return (x) => basis + wellen.reduce((s, [amp, k, phase]) => s + wel(amp, k, phase, x), 0);
}
export function punkte(f, schritt = 16) {
	let d = `M0 ${r1(f(0))}`;
	for (let x = schritt; x <= B; x += schritt) d += `L${x} ${r1(f(x))}`;
	return d;
}
export function flaeche(f, h, farbe, extra = '') {
	return `<path d="M0 ${h}L${punkte(f).slice(1)}L${B} ${h}Z" fill="${farbe}"${extra}/>`;
}
/** Lichtkante auf einem Kamm: heller Strich, leicht unter der Kante. */
export function kante(f, farbe, breite = 2, deck = 0.7) {
	return `<path d="${punkte((x) => f(x) + breite * 0.5)}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round" opacity="${deck}"/>`;
}

/** Fichte in drei Stufen, links im Licht, rechts im Schatten. */
export function fichte(x, y, h, dunkel, hell, sammel) {
	const w = h * 0.42;
	let l = '';
	let r = '';
	for (const [f, b] of [
		[1, 0.55],
		[0.74, 0.78],
		[0.46, 1]
	]) {
		const top = y - h * f;
		const bot = y - h * (f - 0.42);
		const hw = w * b;
		const mitte = x + hw * 0.12;
		l += `M${r1(x)} ${r1(top)}L${r1(x - hw)} ${r1(bot)}Q${r1(x - hw * 0.5)} ${r1(bot + h * 0.03)} ${r1(mitte)} ${r1(bot + h * 0.02)}Z`;
		r += `M${r1(x)} ${r1(top)}L${r1(mitte)} ${r1(bot + h * 0.02)}Q${r1(x + hw * 0.55)} ${r1(bot + h * 0.03)} ${r1(x + hw)} ${r1(bot)}Z`;
	}
	const stamm = `M${r1(x - h * 0.035)} ${r1(y - h * 0.06)}h${r1(h * 0.07)}v${r1(h * 0.08)}h${r1(-h * 0.07)}z`;
	if (sammel) {
		sammel[dunkel] = (sammel[dunkel] ?? '') + r + stamm;
		sammel[hell] = (sammel[hell] ?? '') + l;
		return '';
	}
	return `<path d="${r}${stamm}" fill="${dunkel}"/><path d="${l}" fill="${hell}"/>`;
}
/** Gesammelte Pfade je Farbe ausgeben: kleinere Datei, gleiche Zeichnung. */
export const ausgabe = (sammel) =>
	Object.entries(sammel)
		.map(([f, d]) => `<path d="${d}" fill="${f}"/>`)
		.join('');
/** Laubbaum aus Kugeln: Schattenmasse, Mittelton oben links, Lichtflecken. */
export function laubbaum(x, y, h, dunkel, mittel, hell, z) {
	const r = h * 0.3;
	const cy = y - h * 0.62;
	const k = (dx, dy, s) =>
		`M${r1(x + dx * r - s * r)} ${r1(cy + dy * r)}a${r1(s * r)} ${r1(s * r)} 0 1 0 ${r1(2 * s * r)} 0a${r1(s * r)} ${r1(s * r)} 0 1 0 ${r1(-2 * s * r)} 0`;
	const j = () => (z() - 0.5) * 0.16;
	const schatten =
		k(0, 0.15, 1) + k(-0.62 + j(), 0.35, 0.68) + k(0.66 + j(), 0.3, 0.7) + k(0.05, -0.62, 0.72);
	const mitte = k(-0.3 + j(), -0.25, 0.68) + k(0.2, -0.6, 0.5) + k(-0.7, 0.15, 0.46);
	const licht = k(-0.42, -0.52, 0.34) + k(-0.06, -0.86, 0.26);
	return (
		`<path d="M${r1(x - h * 0.04)} ${r1(y)}L${r1(x - h * 0.025)} ${r1(cy)}h${r1(h * 0.05)}L${r1(x + h * 0.04)} ${r1(y)}z" fill="#6e5226"/>` +
		`<path d="${schatten}" fill="${dunkel}"/><path d="${mitte}" fill="${mittel}"/><path d="${licht}" fill="${hell}" opacity=".75"/>`
	);
}
/** Haufenwolke: ein einziger Umriss mit flachem Boden, damit nachts keine Kanten durchscheinen. */
export function wolke(x, y, s, deck = 1) {
	return `<path transform="translate(${x} ${y}) scale(${s})" d="M-92 24c-24 0-26-30-2-32 0-24 30-32 44-17 11-28 55-32 67-4 21-13 47 0 45 21 28-2 32 32 4 32z" fill="url(#wolke)" opacity="${deck}"/>`;
}
export const svg = (h, inhalt, defs = '') =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${h}" width="${B}" height="${h}">${defs ? `<defs>${defs}</defs>` : ''}${inhalt}</svg>\n`;

export function pfadBand(oben, unten) {
	let d = `M0 ${r1(oben(0))}`;
	for (let x = 16; x <= B; x += 16) d += `L${x} ${r1(oben(x))}`;
	for (let x = B; x >= 0; x -= 16) d += `L${x} ${r1(unten(x) + 0.6)}`;
	return d + 'Z';
}
