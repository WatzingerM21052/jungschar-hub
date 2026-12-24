// Gemeinsamer Horizont (Grafik-Runde 24.12.2026): gestaffelte Ferne für alle
// gezeichneten Orte. Von hinten nach vorn: Bergkette mit Licht- und
// Schattenseite, bewaldete Kuppen, Hügel mit Feldern, Weg, Dorf oder Hof und
// ein unregelmäßiger Waldrand. Je weiter weg, desto blasser.
//
//   horizont({ b: 320, oben: 52, unten: 100, saat: 3, motiv: 'dorf' })
//
// `oben`: höchster Gipfel, `unten`: dort beginnt die Wiese im Vordergrund.
import { B, SAISON, mische, r1, zufall } from './landschaft-kit.mjs';

export const FARBEN = {
	tag: {
		berg: '#a9c6d6',
		bergLicht: '#c9dde4',
		schnee: '#f5fafb',
		kuppe: '#9fc3b4',
		kuppeWald: '#83ae9d',
		huegel: '#a9cf8f',
		huegel2: '#93c077',
		feld: ['#e3d38a', '#c4d987', '#8dbb6b', '#d9c077'],
		furche: '#7a9a50',
		wald: '#5f9670',
		waldLicht: '#86b483',
		weg: '#ecdcb0',
		wand: '#fbf3df',
		dach: '#bf5b40',
		dunst: '#eef7f3'
	},
	abend: {
		berg: '#b79a9c',
		bergLicht: '#dcb79f',
		schnee: '#fbe3c8',
		kuppe: '#b3a184',
		kuppeWald: '#93886f',
		huegel: '#b4b878',
		huegel2: '#9cab66',
		feld: ['#e6c477', '#c9bd6d', '#92a35c', '#dba862'],
		furche: '#8a7f45',
		wald: '#67805a',
		waldLicht: '#94a069',
		weg: '#f0d6a2',
		wand: '#fdeccb',
		dach: '#a94f38',
		dunst: '#fde6bf'
	},
	nacht: {
		berg: '#3f4d78',
		bergLicht: '#5a6890',
		schnee: '#97a5c4',
		kuppe: '#34486a',
		kuppeWald: '#2b3f5d',
		huegel: '#35565a',
		huegel2: '#2d4c50',
		feld: ['#45665f', '#3b5f58', '#31544f', '#4a6a5c'],
		furche: '#26433f',
		wald: '#1f3b44',
		waldLicht: '#2f5257',
		weg: '#5f7678',
		wand: '#8d8a8c',
		dach: '#5d3f4a',
		dunst: '#6d6a92',
		licht: '#ffd27a'
	},
	herbst: {
		berg: '#aebfca',
		bergLicht: '#cfdade',
		schnee: '#f5fafb',
		kuppe: '#b9b48e',
		kuppeWald: '#b1905e',
		huegel: '#c3c07c',
		huegel2: '#aeb068',
		feld: ['#d9b56a', '#c79a58', '#a9b066', '#b98a58'],
		furche: '#8c7440',
		wald: '#b5713a',
		waldLicht: '#d9a04c',
		weg: '#ecdcb0',
		wand: '#fbf3df',
		dach: '#a94f38',
		dunst: '#f8efdc'
	},
	winter: {
		berg: '#a5b9cd',
		bergLicht: '#d3e0ea',
		schnee: '#ffffff',
		kuppe: '#b4c7d4',
		kuppeWald: '#7f9aa6',
		huegel: '#dce8ef',
		huegel2: '#cddde7',
		feld: ['#e9f1f5', '#d3e1ea', '#dfeaf0', '#c8d9e4'],
		furche: '#a9bfcd',
		wald: '#56757a',
		waldLicht: '#c3d5dc',
		weg: '#eef4f7',
		wand: '#f3ead6',
		dach: '#f4f8fa',
		dunst: '#eef4f8'
	}
};

/** Horizont als SVG-Text. `b`: Breite, Maße in Bildeinheiten. */
export function horizont({ b, oben, unten, saat = 1, motiv = 'dorf', bei = 0.62, ton = 'tag', berge = true, schnee = true, farben = {} }) {
	const F = { ...FARBEN[ton], ...farben };
	const z = zufall(saat * 97 + 13);
	const h = unten - oben;
	const u = h / 48;
	const w = z() * 6.28;
	const P = (l) => l.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join('');
	let d = '';

	// Bergkette: Gipfel mit Sätteln, links im Licht, rechts im Schatten.
	if (berge) {
		const n = Math.max(4, Math.round(b / (58 * u)));
		const gipfel = Array.from({ length: n + 2 }, (_, i) => [((i - 0.5 + (z() - 0.5) * 0.5) / n) * b, oben + h * (0.03 + 0.3 * z() * (i % 2 ? 0.5 : 1.15))]);
		const kette = [];
		let licht = '';
		let kappe = '';
		let sattel = [-b * 0.2, oben + h * 0.5];
		gipfel.forEach(([x, y], i) => {
			const vor = gipfel[i + 1];
			kette.push([x, y]);
			const t = oben + h * 0.62 - y;
			licht += `${P([[x, y], sattel, [sattel[0] + t * 0.1, sattel[1] + t * 0.22], [sattel[0] + t * 0.02, sattel[1] + t * 0.42], [sattel[0] + t * 0.2, unten], [x - t * 0.1, unten], [x - t * 0.02, y + t * 1.05], [x + t * 0.13, y + t * 0.78], [x - t * 0.04, y + t * 0.52], [x + t * 0.06, y + t * 0.3]])}z`;
			if (schnee && t > h * 0.42)
				kappe += `${P([
					[x, y],
					[x - t * 0.27, y + t * 0.2],
					[x - t * 0.15, y + t * 0.19],
					[x - t * 0.1, y + t * 0.29],
					[x - t * 0.01, y + t * 0.19],
					[x + t * 0.08, y + t * 0.27],
					[x + t * 0.21, y + t * 0.2]
				])}z`;
			if (vor) {
				sattel = [x + (vor[0] - x) * (0.42 + z() * 0.16), Math.max(y, vor[1]) + h * (0.1 + z() * 0.1)];
				kette.push(sattel);
			}
		});
		const linie = P(kette);
		const id = `hk${saat}${Math.round(b)}`;
		d += `<clipPath id="${id}"><path d="${linie}V${r1(unten)}H0z"/></clipPath><g clip-path="url(#${id})"><path d="M${r1(-b * 0.2)} ${r1(oben)}h${r1(b * 1.4)}V${r1(unten)}H${r1(-b * 0.2)}z" fill="${F.berg}"/><linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${r1(oben)}" y2="${r1(oben + h * 0.62)}"><stop offset=".3" stop-color="${F.bergLicht}"/><stop offset="1" stop-color="${F.bergLicht}" stop-opacity=".1"/></linearGradient><path d="${licht}" fill="url(#${id}l)"/>${kappe ? `<path d="${kappe}" fill="${F.schnee}"/>` : ''}</g>`;
		d += `<linearGradient id="${id}d" x2="0" y2="1"><stop offset="0" stop-color="${F.dunst}" stop-opacity="0"/><stop offset="1" stop-color="${F.dunst}" stop-opacity=".7"/></linearGradient><path d="M0 ${r1(oben + h * 0.2)}h${b}v${r1(h * 0.5)}H0z" fill="url(#${id}d)"/>`;
	}

	const welle = (y, a, l, p) => (x) => y - Math.sin((x / b) * l + p) * a - Math.sin((x / b) * l * 2.7 + p * 1.7) * a * 0.35;
	const flaeche = (f, farbe) => {
		const pkt = [];
		for (let i = 0; i <= 24; i++) pkt.push([(i / 24) * b, f((i / 24) * b)]);
		return `<path d="${P(pkt)}V${r1(unten + 6 * u)}H0z" fill="${farbe}"/>`;
	};
	// Kleine Baumgruppen: Tannen als Zacken, Laub als Kuppeln, in einem Pfad.
	const tannen = (f, von, bis, g, dicht) => {
		let p = '';
		let l = '';
		for (let x = von; x < bis; x += g * (dicht * 0.7 + z() * dicht * 0.7)) {
			const k = g * (0.75 + z() * 0.75);
			const y = f(x) + g * 0.25;
			if (z() < 0.6) {
				p += `M${r1(x - k * 0.42)} ${r1(y)}L${r1(x)} ${r1(y - k * 1.65)}L${r1(x + k * 0.42)} ${r1(y)}z`;
				l += `M${r1(x - k * 0.34)} ${r1(y - k * 0.3)}L${r1(x)} ${r1(y - k * 1.6)}L${r1(x + k * 0.02)} ${r1(y - k * 0.4)}z`;
			} else {
				p += `M${r1(x - k * 0.6)} ${r1(y)}q${r1(-k * 0.25)} ${r1(-k * 0.8)} ${r1(k * 0.35)} ${r1(-k * 0.85)}q${r1(k * 0.3)} ${r1(-k * 0.45)} ${r1(k * 0.6)} ${r1(0.05 * k)}q${r1(k * 0.55)} ${r1(k * 0.1)} ${r1(k * 0.25)} ${r1(k * 0.8)}z`;
				l += `M${r1(x - k * 0.5)} ${r1(y - k * 0.35)}q${r1(0.05 * k)} ${r1(-k * 0.55)} ${r1(k * 0.6)} ${r1(-k * 0.6)}q${r1(-k * 0.35)} ${r1(k * 0.3)} ${r1(-k * 0.3)} ${r1(k * 0.65)}z`;
			}
		}
		return [p, l];
	};
	const gruppe = ([p, l], a, c) => (p ? `<path d="${p}" fill="${a}"/><path d="${l}" fill="${c}" opacity=".85"/>` : '');

	// Bewaldete Kuppen
	const k = welle(oben + h * 0.56, h * 0.1, 7.5, w);
	d += flaeche(k, F.kuppe);
	for (let i = 0; i < 3; i++) {
		const x = b * (0.02 + i * 0.34 + z() * 0.12);
		d += gruppe(
			tannen((q) => k(q) + h * 0.04, x, x + b * (0.1 + z() * 0.12), 2.6 * u, 0.8),
			F.kuppeWald,
			F.kuppe
		);
	}

	// Hügel mit Feldern: Streifen, die dem Hang folgen
	const hg = welle(oben + h * 0.74, h * 0.09, 5.2, w + 2);
	d += flaeche(hg, F.huegel);
	const feld = (f, x, br, o, t, farbe, s) => {
		const e = [
			[x, f(x) + o],
			[x + br * 0.5, f(x + br * 0.5) + o],
			[x + br, f(x + br) + o],
			[x + br + s, f(x + br) + o + t],
			[x + br * 0.5 + s, f(x + br * 0.5) + o + t],
			[x + s * 1.4, f(x) + o + t]
		];
		let r = '';
		for (let i = 1; i < 6; i++) {
			const q = i / 6;
			r += `M${r1(x + br * q)} ${r1(f(x + br * q) + o + 0.3 * u)}L${r1(x + br * q + s * 1.1)} ${r1(f(x + br * q) + o + t - 0.3 * u)}`;
		}
		return `<path d="${P(e)}z" fill="${farbe}"/><path d="${r}" stroke="${F.furche}" stroke-width="${r1(0.5 * u)}" opacity=".35"/>`;
	};
	for (let i = 0; i < Math.round(b / (62 * u)); i++)
		d += feld(hg, i * 62 * u + z() * 20 * u, (22 + z() * 20) * u, (2.2 + z() * 1.5) * u, (4 + z() * 3) * u, F.feld[(i + saat) % 4], (z() - 0.3) * 9 * u);

	// Dorf, Hof, Kapelle oder Burg auf dem Hügel
	const mx = b * bei;
	const my = hg(mx) + 2.6 * u;
	const fenster = F.licht ?? '#7f9fae';
	const haus = (x, y, g) =>
		`<path d="M${r1(x)} ${r1(y)}v${r1(-4 * g)}h${r1(7 * g)}v${r1(4 * g)}z" fill="${F.wand}"/><path d="M${r1(x - 0.8 * g)} ${r1(y - 3.8 * g)}l${r1(2 * g)} ${r1(-3.2 * g)}h${r1(4.6 * g)}l${r1(2 * g)} ${r1(3.2 * g)}z" fill="${F.dach}"/><path d="M${r1(x + 1.6 * g)} ${r1(y - 2.8 * g)}h${r1(1.1 * g)}v${r1(1.2 * g)}h${r1(-1.1 * g)}zM${r1(x + 4.4 * g)} ${r1(y - 2.8 * g)}h${r1(1.1 * g)}v${r1(1.2 * g)}h${r1(-1.1 * g)}z" fill="${fenster}"/>`;
	const turm = (x, y, g) =>
		haus(x + 2.4 * g, y, g * 1.15) +
		`<path d="M${r1(x - 1.6 * g)} ${r1(y)}v${r1(-9 * g)}h${r1(3.6 * g)}v${r1(9 * g)}z" fill="${F.wand}"/><path d="M${r1(x - 2.1 * g)} ${r1(y - 8.8 * g)}l${r1(2.3 * g)} ${r1(-6.4 * g)}l${r1(2.3 * g)} ${r1(6.4 * g)}z" fill="${F.dach}"/><path d="M${r1(x - 0.4 * g)} ${r1(y - 7 * g)}h${r1(1.2 * g)}v${r1(1.6 * g)}h${r1(-1.2 * g)}z" fill="${fenster}"/>`;
	const burg = (x, y, g) =>
		`<path d="M${r1(x - 8 * g)} ${r1(y + g)}v${r1(-6 * g)}h${r1(2 * g)}v${r1(1 * g)}h${r1(2 * g)}v${r1(-1 * g)}h${r1(2 * g)}v${r1(1 * g)}h${r1(2 * g)}v${r1(-8 * g)}h${r1(1.2 * g)}v${r1(1 * g)}h${r1(1.2 * g)}v${r1(-1 * g)}h${r1(1.2 * g)}v${r1(1 * g)}h${r1(1.2 * g)}v${r1(-1 * g)}h${r1(1.2 * g)}v${r1(9 * g)}h${r1(3 * g)}v${r1(4 * g)}z" fill="${ton === 'nacht' ? '#5b6280' : '#cfc7b8'}"/><path d="M${r1(x + 1.8 * g)} ${r1(y - 8.6 * g)}v${r1(1.6 * g)}M${r1(x - 4 * g)} ${r1(y - 1.8 * g)}v${r1(1.2 * g)}" stroke="${F.licht ?? '#6f6a62'}" stroke-width="${r1(0.8 * g)}"/><path d="M${r1(x + 3 * g)} ${r1(y - 12 * g)}v${r1(-3.6 * g)}l${r1(3 * g)} ${r1(1.1 * g)}l${r1(-3 * g)} ${r1(1.1 * g)}" fill="#d5483c" stroke="#8a6535" stroke-width="${r1(0.4 * g)}"/>`;
	const g = 1.25 * u;
	if (motiv === 'dorf')
		d +=
			haus(mx - 22 * u, hg(mx - 22 * u) + 3 * u, g) +
			haus(mx - 10 * u, hg(mx - 10 * u) + 2.4 * u, g * 0.9) +
			turm(mx, my, g) +
			haus(mx + 15 * u, hg(mx + 15 * u) + 3 * u, g) +
			haus(mx + 27 * u, hg(mx + 27 * u) + 3.6 * u, g * 0.85);
	else if (motiv === 'hof')
		d +=
			haus(mx, my, g * 1.35) +
			haus(mx + 13 * u, hg(mx + 13 * u) + 3 * u, g) +
			gruppe(
				tannen((q) => hg(q) + 3 * u, mx - 11 * u, mx - 2 * u, 4 * u, 0.7),
				F.wald,
				F.waldLicht
			);
	else if (motiv === 'kapelle')
		d +=
			turm(mx, my, g * 0.9) +
			gruppe(
				tannen((q) => hg(q) + 3 * u, mx + 12 * u, mx + 22 * u, 4 * u, 0.7),
				F.wald,
				F.waldLicht
			);
	else if (motiv === 'burg') d += burg(mx, k(mx) + 1.5 * u, g);

	// Vorderer Hügel mit Weg und lockerem Waldrand
	const v = welle(oben + h * 0.9, h * 0.05, 4.4, w + 4);
	d += flaeche(v, F.huegel2);
	const wx = mx - 6 * u;
	d += `<path d="M${r1(wx)} ${r1(hg(wx) + 4 * u)}q${r1(-9 * u)} ${r1(3 * u)} ${r1(-3 * u)} ${r1(6 * u)}t${r1(-12 * u)} ${r1(9 * u)}" fill="none" stroke="${F.weg}" stroke-width="${r1(1.5 * u)}" stroke-linecap="round" opacity=".9"/>`;
	let x = -4 * u;
	while (x < b) {
		const br = (14 + z() * 34) * u;
		if (Math.abs(x + br / 2 - mx) > 24 * u)
			d += gruppe(
				tannen((q) => v(q) + 1.4 * u, x, Math.min(b, x + br), (4.4 + z() * 2.6) * u, 0.78),
				F.wald,
				F.waldLicht
			);
		x += br + (10 + z() * 30) * u;
	}
	return d;
}

const zug = (l) => l.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join('');

/** Kachelbare Bergkette der Startlandschaften (Breite B): Lichtseite links, Schneekappen. */
export function bergkette({ saat, oben, unten, berg, licht, schnee = '#f6fafc', abstand = 210, breite = B }) {
	const z = zufall(saat);
	const n = Math.round(breite / abstand);
	const h = unten - oben;
	const spitzen = Array.from({ length: n }, (_, i) => [((i + 0.2 + z() * 0.6) / n) * breite, oben + h * (0.04 + z() * 0.36)]);
	const alle = [spitzen.at(-1), ...spitzen, spitzen[0]].map(([x, y], i) => [i === 0 ? x - breite : i === n + 1 ? x + breite : x, y]);
	const linie = [];
	const saettel = alle.slice(0, -1).map(([x, y], i) => {
		const q = zufall(saat * 3 + (i % n));
		const [x2, y2] = alle[i + 1];
		return [x + (x2 - x) * (0.4 + q() * 0.2), Math.max(y, y2) + h * (0.16 + q() * 0.14)];
	});
	let hell = '';
	let kappe = '';
	let kappeS = '';
	let falten = '';
	alle.forEach(([x, y], i) => {
		const t = unten - y;
		const v = saettel[i - 1];
		const w = saettel[i];
		const q = zufall(saat * 5 + (i % n));
		const schulter = v && [x - (x - v[0]) * 0.45, y + (v[1] - y) * (0.52 + q() * 0.14)];
		if (v) linie.push(schulter, [x, y]);
		else linie.push([x, y]);
		if (w) linie.push([x + (w[0] - x) * 0.4, y + (w[1] - y) * (0.34 + q() * 0.2)], w);
		// Lichtflanke: läuft vom Sattel schräg vor den Nachbarberg, der Grat zackt nach unten.
		const zack = [x + t * (0.1 + q() * 0.1), x - t * (0.06 + q() * 0.14), x + t * (0.12 + q() * 0.14), x + t * q() * 0.1];
		if (v)
			hell += `${zug([[x, y], schulter, v, [v[0] - (unten - v[1]) * 0.35, v[1] + (unten - v[1]) * 0.42], [v[0] - (unten - v[1]) * 0.6, unten], [x + t * 0.2, unten], [zack[3], y + t * 0.78], [zack[2], y + t * 0.56], [zack[1], y + t * 0.36], [zack[0], y + t * 0.2]])}z`;
		// Rippen und Rinnen auf beiden Seiten
		if (w)
			for (let k = 0; k < 3; k++) {
				const f = 0.2 + k * 0.24 + q() * 0.08;
				const px = x + (w[0] - x) * f;
				const py = y + (w[1] - y) * f + t * 0.1;
				const l = t * (0.2 + q() * 0.2);
				falten += `M${r1(px)} ${r1(py)}l${r1(l * 0.5)} ${r1(l)}l${r1(-l * 0.42)} ${r1(-l * 0.35)}z`;
			}
		if (v)
			for (let k = 0; k < 2; k++) {
				const f = 0.25 + k * 0.3 + q() * 0.1;
				const px = x - (x - v[0]) * f;
				const py = y + (v[1] - y) * f + t * 0.14;
				const l = t * (0.18 + q() * 0.2);
				falten += `M${r1(px)} ${r1(py)}l${r1(-l * 0.3)} ${r1(l)}l${r1(l * 0.45)} ${r1(-l * 0.3)}z`;
			}
		if (t > h * 0.7) {
			// Schnee: jeder Gipfel eigene Zungen, die Schattenseite bläulich
			const g = t * (0.2 + q() * 0.2);
			const zungen = (s, k) => Array.from({ length: k * 2 }, (_, m) => [x + s * g * 1.7 * (1 - (m + 0.5) / (k * 2)), y + g * (m % 2 ? 0.62 + q() * 0.25 : 1.05 + q() * 0.6)]);
			const mitte = [x + g * 0.12, y + g * (0.8 + q() * 0.4)];
			kappe += `${zug([[x, y - 3], [x - g * 2.2, y + g * 1.1], ...zungen(-1, 2 + Math.floor(q() * 2)), mitte])}z`;
			kappeS += `${zug([[x, y - 3], [x + g * 2.2, y + g * 1.1], ...zungen(1, 2), mitte])}z`;
		}
	});
	const d = `${zug(linie)}V${r1(unten)}H${r1(linie[0][0])}z`;
	return (
		`<clipPath id="bk"><path d="${d}"/></clipPath><linearGradient id="bl" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${r1(oben)}" y2="${r1(unten)}"><stop offset=".2" stop-color="${licht}"/><stop offset="1" stop-color="${licht}" stop-opacity=".15"/></linearGradient>` +
		`<g clip-path="url(#bk)"><path d="M0 0H${breite}V${unten}H0z" fill="${berg}"/><path d="${hell}" fill="url(#bl)"/><path d="${falten}" fill="${mische(berg, '#31506a', 0.45)}" opacity=".24"/><path d="${kappe}" fill="${schnee}"/><path d="${kappeS}" fill="${mische(schnee, berg, 0.34)}"/><path d="M0 ${r1(oben + h * 0.72)}H${breite}V${unten}H0z" fill="${mische(licht, '#ffffff', 0.4)}" opacity=".35"/></g>`
	);
}

/**
 * Leben auf einem kachelbaren Hügel `f`: Waldstücke mit Licht- und
 * Schattenseite, Felder mit Furchen, Wege und Weiler. `dicht`: Zahl der Gruppen.
 */
export function landleben(
	f,
	{ saat, dicht = 12, g = 7, wald, waldLicht, felder = [], furche = '#6d7f4a', weg = '#efe2bd', wand = '#fbf4e2', dach = '#b9624a', weiler = 3, tief = 46, frei = [], breite = B }
) {
	const z = zufall(saat);
	if (SAISON === 'winter') {
		// Nadelwald bleibt dunkel, trägt aber Schnee.
		[wald, waldLicht] = [mische(wald, '#48707f', 0.5), mische(waldLicht, '#f1f6fa', 0.78)].map((f) => f.toUpperCase());
		weg = '#C9D3DC';
	}
	const bunt = { herbst: ['#C9702C', '#D9A436', '#A9482C'], fruehling: ['#F0C4D2', '#F4F2DE', '#A9D46C'] }[SAISON]?.map((f) =>
		mische(f, waldLicht, waldLicht > '#a0' ? 0.45 : 0.12).toUpperCase()
	);
	const laub = ['', '', ''];
	const steil = (x) => (f(x + 6) - f(x - 6)) / 12;
	let d = '';
	const belegt = (x, b) => frei.some(([a, c]) => x + b > a && x < c);
	for (let i = 0; i < (felder.length ? dicht * 1.5 : 0); i++) {
		const x = 30 + z() * (breite - 190);
		const b = 48 + z() * 60;
		const t = 9 + z() * 10;
		const o = 9 + z() * tief;
		const s = (z() - 0.4) * 20;
		if (belegt(x, b)) continue;
		const y = (q, u) => f(q) + o + u;
		const e = [
			[x, y(x, 0)],
			[x + b / 2, y(x + b / 2, 0)],
			[x + b, y(x + b, 0)],
			[x + b + s, y(x + b, t)],
			[x + b / 2 + s, y(x + b / 2, t)],
			[x + s, y(x, t)]
		];
		let r = '';
		const n = 5 + Math.floor(z() * 4);
		for (let k = 1; k < n; k++) r += `M${r1(x + (b * k) / n)} ${r1(y(x + (b * k) / n, 0.6))}l${r1(s)} ${r1(t - 1.2)}`;
		d += `<path d="${zug(e)}z" fill="${felder[i % felder.length]}" opacity=".85"/><path d="${r}" stroke="${furche}" stroke-width=".9" opacity=".32"/>`;
	}
	for (let i = 0; i < weiler; i++) {
		const x = ((i + 0.3 + z() * 0.4) / weiler) * breite;
		if (belegt(x - 20, 90)) continue;
		const y0 = f(x) + 12;
		d += `<path d="M${r1(x + 12)} ${r1(y0)}q${r1(-16)} 7 -4 15t-26 20" fill="none" stroke="${weg}" stroke-width="2.200" stroke-linecap="round" opacity=".8"/>`;
		const n = 3 + Math.floor(z() * 3);
		for (let k = 0; k < n; k++) {
			const hx = x + k * 15 + z() * 5;
			const hy = f(hx) + 8 + (k % 2) * 3;
			const w = 9 + z() * 3;
			d += `<path d="M${r1(hx)} ${r1(hy)}v-5.500h${r1(w)}v5.500z" fill="${wand}"/><path d="M${r1(hx - 1.4)} ${r1(hy - 5.2)}l3-4.600h${r1(w - 3.2)}l3 4.600z" fill="${dach}"/><path d="M${r1(hx + 2)} ${r1(hy - 3.8)}h1.500v1.700h-1.500zM${r1(hx + w - 3.6)} ${r1(hy - 3.8)}h1.500v1.700h-1.500z" fill="#6f8794"/>`;
		}
	}
	let dunkel = '';
	let hell = '';
	for (let i = 0; i < dicht; i++) {
		const von = 20 + z() * (breite - 220);
		const b = 40 + z() * 130;
		const o = z() < 0.55 ? 3 : 8 + z() * tief * 0.8;
		if (belegt(von, b)) continue;
		for (let x = von; x < von + b; x += g * (0.4 + z() * 0.55)) {
			const rand = Math.min(1, Math.min(x - von, von + b - x) / 18 + 0.45);
			const k = g * rand * (0.8 + z() * 0.7) * (1 + o / 120);
			const y = f(x) + o + z() * 4;
			if (Math.abs(steil(x)) > 0.6) continue;
			if (z() < 0.62) {
				dunkel += `M${r1(x - k * 0.42)} ${r1(y)}L${r1(x)} ${r1(y - k * 1.75)}L${r1(x + k * 0.42)} ${r1(y)}z`;
				hell += `M${r1(x - k * 0.36)} ${r1(y - k * 0.2)}L${r1(x)} ${r1(y - k * 1.7)}L${r1(x + k * 0.03)} ${r1(y - k * 0.35)}z`;
			} else {
				const rund = `M${r1(x - k * 0.55)} ${r1(y)}q${r1(-k * 0.25)} ${r1(-k * 0.75)} ${r1(k * 0.35)} ${r1(-k * 0.85)}q${r1(k * 0.25)} ${r1(-k * 0.4)} ${r1(k * 0.55)} 0q${r1(k * 0.5)} ${r1(k * 0.15)} ${r1(k * 0.25)} ${r1(k * 0.85)}z`;
				if (bunt) laub[Math.floor(x) % 3] += rund;
				else dunkel += rund;
				hell += `M${r1(x - k * 0.48)} ${r1(y - k * 0.35)}q0 ${r1(-k * 0.55)} ${r1(k * 0.55)} ${r1(-k * 0.6)}q${r1(-k * 0.3)} ${r1(k * 0.3)} ${r1(-k * 0.28)} ${r1(k * 0.65)}z`;
			}
		}
	}
	return `${d}<path d="${dunkel}" fill="${wald}"/>${bunt ? laub.map((l, i) => `<path d="${l}" fill="${bunt[i]}"/>`).join('') : ''}<path d="${hell}" fill="${waldLicht}" opacity=".9"/>`;
}
