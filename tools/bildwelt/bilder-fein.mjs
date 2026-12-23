// Feinzeichnung über den Bildern: gleiche Motive, dazu Verläufe, Material und
// kleine Details. Aufruf: node bilder-fein.mjs <quelle static/bilder> <ziel>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { zufall, r1, fichte, laubbaum, lagerfeuer, svg as kitSvg } from './landschaft-kit.mjs';
const [quelle, ziel] = process.argv.slice(2);
const lies = (n) => readFileSync(join(quelle, n), 'utf8');
const schreib = (n, t) => {
	mkdirSync(dirname(join(ziel, n)), { recursive: true });
	writeFileSync(join(ziel, n), t);
};
const strich = (d, f, b, o = 1, x = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"${x}/>`;
const fl = (d, f, o = 1) => `<path d="${d}" fill="${f}" opacity="${o}"/>`;
const lin = (id, st, quer = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${quer ? 1 : 0}" y2="${quer ? 0 : 1}">${st.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const rad = (id, st, x = '') => `<radialGradient id="${id}"${x}>${st.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const mitDefs = (t, defs) => (t.includes('<defs>') ? t.replace('<defs>', `<defs>${defs}`) : t.replace(/(<svg[^>]*>)/, `$1<defs>${defs}</defs>`));
const vor = (t, marke, neu) => {
	if (t.split(marke).length !== 2) throw new Error(`${t.split(marke).length - 1}x ${marke}`);
	return t.replace(marke, () => neu + marke);
};
const nach = (t, marke, neu) => {
	if (t.split(marke).length !== 2) throw new Error(`${t.split(marke).length - 1}x ${marke}`);
	return t.replace(marke, () => marke + neu);
};
const ende = (t, neu) => t.replace('</svg>', () => neu + '</svg>');

/* ── Vignetten ── */
const DEFS =
	lin('hd', [[0, '#9b7442'], [0.35, '#87643a'], [1, '#5e4523']]) +
	lin('hh', [[0, '#b99563'], [1, '#94713f']]) +
	lin('me', [[0, '#b8975c'], [0.28, '#eedaa8'], [0.6, '#cdac70'], [1, '#a98549']]) +
	lin('md', [[0, '#a8844c'], [0.4, '#b58f55'], [1, '#79592b']]) +
	lin('cr', [[0, '#fffaf0'], [1, '#f3e8d0']], false) +
	lin('cd', [[0, '#f1e7d2'], [1, '#e0cfab']], false) +
	lin('pe', [[0, '#176068'], [1, '#083c41']], false) +
	lin('g2', [[0, '#63a59f'], [1, '#3f8079']], false) +
	lin('g3', [[0, '#3b807a'], [1, '#205752']], false) +
	lin('ge', [[0, '#ffd866'], [1, '#f3ae22']], false) +
	rad('in', [[0, '#fbf3e2'], [0.7, '#f1e6cf'], [1, '#e6d7b6']]) +
	rad('ig', [[0, '#c9e2b3'], [0.7, '#b3d39f'], [1, '#97c085']]) +
	rad('sc', [[0, '#4d3a1c', 0.42], [0.6, '#4d3a1c', 0.18], [1, '#4d3a1c', 0]]) +
	rad('sg', [[0, '#1f4a34', 0.45], [0.6, '#1f4a34', 0.2], [1, '#1f4a34', 0]]);
const MAP = { '#7f5f33': 'hd', '#a17d49': 'md', '#cdb07a': 'me', '#fbf3e0': 'cr', '#e3d2ae': 'cd', '#0b4a50': 'pe', '#4f928c': 'g2', '#2f6f6a': 'g3', '#fdc638': 'ge' };
const gruenInsel = (t) => {
	const z = zufall(12);
	let hell = '';
	let dunkel = '';
	for (let i = 0; i < 34; i++) {
		const w = z() * 6.28;
		const b = 0.55 + z() * 0.42;
		const [x, y, g] = [80 + Math.cos(w) * 60 * b, 132 + Math.sin(w) * 10 * b, 2 + z() * 2.4];
		const d = `M${r1(x - g * 0.5)} ${r1(y)}l${r1(-g * 0.2)} ${r1(-g)}M${r1(x)} ${r1(y)}v${r1(-g * 1.3)}M${r1(x + g * 0.5)} ${r1(y)}l${r1(g * 0.3)} ${r1(-g)}`;
		if (z() < 0.5) hell += d;
		else dunkel += d;
	}
	return (
		t
			.replace('<ellipse cx="80" cy="132" rx="62" ry="11" fill="#b9d6a8"/>', `<ellipse cx="80" cy="133.6" rx="61" ry="11" fill="#7fae72"/><ellipse cx="80" cy="132" rx="62" ry="11" fill="url(#ig)"/>${strich(dunkel, '#5f9458', 0.9, 0.7)}${strich(hell, '#e4f3cf', 0.9, 0.9)}`)
			.replace(/<path d="M30 140l3-9[^>]*\/>/, strich('M31 140q0-5-2-8M33 140v-10M35 140q0-5 3-8M113 142q0-6-2-8M115 142v-11M117 142q0-5 3-8M127 139q0-4-1-6M129 139v-8M130 139q1-4 3-6', '#5f9458', 1.5) + '<path d="M41 139h0M121 137.500h0M52 141h0" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><path d="M41 139h0M121 137.500h0M52 141h0" stroke="#fdc638" stroke-width="1" stroke-linecap="round"/>')
	).replace(/<ellipse cx="([\d.]+)" cy="131.5" rx="([\d.]+)" ry="([\d.]+)" fill="#9cc48c"\/>/, (_, x, a, b) => `<ellipse cx="${x}" cy="131.500" rx="${+a + 5}" ry="${+b + 2}" fill="url(#sg)"/>`);
};
const V = {
	altarglocke: (t) =>
		ende(
			t.replace('<path d="M80 68c18 2 20 24 26 44H54c6-20 8-42 26-44z" fill="url(#me)"/>', '<path d="M80 68c18 2 20 24 26 44H54c6-20 8-42 26-44z" fill="url(#me)"/>' ),
			strich('M62.500 92q17 5 35 0M61.500 95q18 5 37.500 0', '#8a6530', 1, 0.75) + strich('M57.500 105q22 7 45 0', '#8a6530', 1.200, 0.6) + strich('M62.700 91q17 5 34 0M57.700 104q22 7 44 0', '#fff3cf', 0.7, 0.8) +
			fl('M80 78l1.200 2.800 3 .3-2.300 2 .7 3-2.600-1.600-2.600 1.600 .7-3-2.300-2 3-.3z', '#8a6530', 0.6) + strich('M96 84c3 8 5 16 6 23', '#f2d9a0', 1.200, 0.55) + strich('M54 113.500q26 8 52 0', '#cfa966', 1, 0.8) +
			strich('M77.500 40v20M81.500 42v16', '#4d3414', 0.6, 0.5) + '<circle cx="78.700" cy="121.700" r="1.300" fill="#c9a26a"/>'
		),
	gewand: (t) =>
		ende(t,
			strich('M60 58c-3 8-6 14-8 32M100 58c3 8 6 14 8 32M66 92c-2 12-4 26-5 37M88 94c1 12 2 25 3 38M95 92c2 12 4 24 5 36M73 60c-2 9-3 16-3 24M88 60c2 9 3 16 2 24', '#c9b48a', 1, 0.6) +
			strich('M64 58c-3 8-5 16-6 26M70 95c-1 10-2 22-3 34M84 96v35M98 93c2 11 3 22 5 34', '#fffdf6', 1.600, 0.9) +
			strich('M41.500 90l11 5.300M118.500 90l-11 5.300M53 130q27 7 54 0', '#c79a3e', 1.600, 0.9) + strich('M42.500 87.500l10.800 5.200M117.500 87.500l-10.800 5.200M53.500 127q26.500 7 53 0', '#c79a3e', 0.7, 0.8) +
			strich('M58 87.200q22 7 44 0', '#d6b57c', 0.9, 0.9, ' stroke-dasharray="1.500 1.500"') + fl('M71.500 105h3.200l.6 6h-4.400zM75.400 111h3.200l.6 6h-4.400z', '#8a6530') + strich('M71 106.500h4M75 112.500h4', '#e3c68e', 0.7) + '<path d="M34 34.500q20 1.400 40 0t52 0" fill="none" stroke="#4d3414" stroke-width=".7" opacity=".5"/><circle cx="80" cy="32.500" r="1" fill="#e9d6aa"/>'
		),
	kalender: (t) =>
		ende(
			t.replace(/<rect x="([\d.]+)" y="([\d.]+)" width="7.8" height="8.6" rx="1.6" fill="url\(#cd\)"\/>/g, (_, x, y) => `<rect x="${x}" y="${+y + 0.5}" width="7.800" height="8.600" rx="1.600" fill="#cdb98d"/><rect x="${x}" y="${y}" width="7.800" height="8.300" rx="1.600" fill="${+x > 100 ? '#d3e6e2' : '#f0e4c8'}"/><path d="M${+x + 1.6} ${+y + 2.2}h2.400" stroke="${+x > 100 ? '#4f928c' : '#9a7a48'}" stroke-width=".9" stroke-linecap="round" opacity=".75"/>`),
			strich('M40.500 48v74M119.500 48v74', '#4d3414', 0.6, 0.5) + '<path d="M43 44h74v4H43z" fill="#1a1208" opacity=".14"/>' + strich('M39 32h82', '#5fa09d', 1.200, 0.8) +
			strich('M50 52h16', '#2f6f6a', 1.800, 0.7) + strich('M96 52h12', '#b8975c', 1.400, 0.6) + '<circle cx="58.500" cy="38.500" r="2.200" fill="#05292d"/><circle cx="101.500" cy="38.500" r="2.200" fill="#05292d"/><path d="M57.200 27v9M100.200 27v9" stroke="#fff3cf" stroke-width="1" stroke-linecap="round" opacity=".8"/>'
		),
	kalenderblatt: (t) =>
		ende(t, strich('M55.500 58v58M104 58v58M81 121v11M81 20v10', '#4d3414', 0.7, 0.5) + '<path d="M59 55h42v3.500H59z" fill="#1a1208" opacity=".14"/>' + strich('M53.500 44h53', '#5fa09d', 1.200, 0.8) + '<rect x="65" y="69" width="26" height="20" rx="3" fill="#cfe6e6"/><circle cx="85.500" cy="74" r="2.600" fill="#fdc638"/><path d="M65 83q6-7 12-2q6-6 14 1v4a3 3 0 0 1-3 3H68a3 3 0 0 1-3-3z" fill="#7fae72"/><path d="M65 86q10-4 26 0q0 3-3 3H68q-3 0-3-3z" fill="#5f9458"/><path d="M70 86l4-6.500 4 6.500z" fill="#fbf3e0"/>' + strich('M66 95h18M66 100h14M66 105h16', '#a08a5c', 1.300, 0.7) + '<path d="M101 97l-13 13v-3z" fill="#7a5a10" opacity=".28"/>'),
	kirche: (t) =>
		ende(t,
			// Dachziegel, Putz, Fenster, Tür
			strich('M80 76l24 23M84 75l24 23.500M91 74l25 23.500M98 73l25 23.500M80 75q14-1 28-4.500M88 82q14-1 28-4M96 89q14-1 28-4.500M104 95q13-1 26-4.500', '#123f3c', 0.7, 0.45) + strich('M77 72.500L106 68.500', '#8cc0b8', 1.200, 0.8) +
			strich('M66 57l6.500-22M70 60l4-29M78 60l-3-27M83 60L75.500 34M64 52h16M66.500 46h12M69 40h8', '#17514d', 0.6, 0.45) +
			fl('M63 61h22v3.500H63zM106 100l28-4v3.500l-28 4zM50 101l26-24 26 24v2L76 80 50 104z', '#1a1208', 0.13) + fl('M63 127h22v5H63zM48 128h15v4H48zM85 128h19v4H85zM104 128l30-4v4l-30 4z', '#a8926a', 0.6) +
			strich('M65 86h20M65 88h20', '#d6c49c', 0.9, 0.9) + '<circle cx="74" cy="93" r="3.800" fill="#fbf3e0" stroke="#b8975c" stroke-width=".9"/><path d="M74 93v-2.400M74 93l1.700 1" stroke="#4d3a1c" stroke-width=".8" stroke-linecap="round"/>' +
			fl('M70.300 132v-11.800a3.700 3.700 0 0 1 7.400 0V132z', '#7f5f33') + strich('M74 116.500V132M71.800 118v14M76.200 118v14', '#4d3414', 0.6, 0.8) + '<circle cx="75.200" cy="125" r=".7" fill="#fdc638"/>' +
			strich('M71.700 72.500h4.600M71.700 75h4.600M71.700 77.500h4.600', '#7fb5ad', 0.7, 0.8) + strich('M118 109v11.500M115 115.500l6-.8', '#a06a10', 0.7, 0.8) + fl('M54 121v-9a2.700 2.700 0 0 1 5.400 0v9zM92 121v-9.500a2.300 2.300 0 0 1 4.600 0v9.500zM125.500 119.500v-9a2.600 2.600 0 0 1 5.200-.7v9.500z', '#fdd368') + strich('M56.700 109.500v11.500M94.300 109.500v11.500M128 108v11', '#a06a10', 0.6, 0.7) +
			'<circle cx="74" cy="13.600" r="1.200" fill="#fdc638"/>' + fl('M42 133q3-7 7-4q4-5 8 0q3-2 5 3zM128 130q3-6 6-3q4-2 6 2q-5 3-12 1z', '#6fa364') + strich('M74 133q-1 4-7 8', '#e9dcbd', 5, 0.9)
		),
	leuchter: (t) =>
		ende(
			t.replace('<circle cx="80" cy="33" r="22" fill="url(#ge)" opacity=".16"/>', '<circle cx="80" cy="33" r="27" fill="url(#fs)"/>').replace(/<path d="M80 21c6[^>]*\/><path d="M80 30c3[^>]*\/>/, '<path d="M80 19c7 9 8 16 0 21-8-5-7-12 0-21z" fill="#f39a2b"/><path d="M80 23c5 7 5.500 12.500 0 16.500-5.500-4-5-9.500 0-16.500z" fill="#fdc638"/><path d="M80 30c3 4 3 7 0 9-3-2-3-5 0-9z" fill="#fffbe6"/>'),
			fl('M72 46q8 3 16 0v5q-1.500 1-2 5t-2-1q-1-5-3-3t-3 4-2.200-3Q74.500 50 72 51z', '#fffdf4') + strich('M74.500 58v20', '#fff', 1.800, 0.8) + strich('M86.500 56v24', '#d9c79c', 1.200, 0.6) +
			strich('M63 81.500q17 4.500 34 0', '#fff3cf', 1, 0.8) + strich('M77.700 88v9M77.700 106v7M66 121.500q14 3 28 0M61 128.500q19 4.500 38 0', '#fff3cf', 1, 0.65) + strich('M82.700 88v9M82.700 106v7', '#5e4320', 0.8, 0.5) + '<ellipse cx="76" cy="99.500" rx="2.600" ry="1.300" fill="#fff6da" opacity=".85"/>'
		),
	lichtung: () => null,
	vortragekreuz: (t) =>
		ende(t, strich('M76.500 17v44M83.500 40v21M61 29q8 1 12 0M88 29q7 1 12 0M61 35h11M89 35h11', '#6b4a1e', 0.6, 0.55) + strich('M74.800 16v9.500M58.800 27h14.500M87 27h14', '#fff3cf', 1, 0.7) + strich('M80 21v7M80 36v7M69 32h6M85 32h6', '#8a6530', 0.9, 0.5) + '<circle cx="80" cy="32" r="5" fill="none" stroke="#a8741a" stroke-width="1"/><circle cx="78.500" cy="30.500" r="1.600" fill="#fff6d0"/>' + strich('M80 24.500v-2.500M80 42v-2.500M72.500 32h-2.500M90 32h-2.500', '#fdc638', 1.200, 0.9) + strich('M81 70v44M69 129h22M73 118.500h14', '#4d3414', 0.7, 0.45) + '<ellipse cx="78" cy="63" rx="2.500" ry="1" fill="#f3dca8" opacity=".8"/>'),
	wegweiser: (t) =>
		ende(t, strich('M78 63v5M81.500 62v6M78.200 92v36M81.500 94v34', '#4d3414', 0.7, 0.5) + strich('M88 44q14 1.500 38-.3M76 52q20-1.600 46 0M100 47.500q5-2 10 0q-5 2-10 0M40 74q18 1.400 44 0M44 81.500q16-1.400 36 0M54 77.800q4-1.800 8 0q-4 1.800-8 0', '#8a6530', 0.7, 0.55) + strich('M73.500 40.500h48.500M43 70.500h43.500', '#fffdf4', 1.200, 0.9) + '<path d="M75.600 60.800h8.800v3h-8.800zM75.600 89.500h8.800v3h-8.800z" fill="#1a1208" opacity=".22"/><circle cx="79.400" cy="49.500" r=".7" fill="#e9d6aa"/><circle cx="79.400" cy="78.900" r=".7" fill="#e9d6aa"/>' + fl('M71 133q3-7 6-3q3-6 6 0q3-4 6 3z', '#6fa364') + '<ellipse cx="58" cy="130.500" rx="4" ry="1.600" fill="#fffaf0" opacity=".85"/><ellipse cx="99.500" cy="132.800" rx="2.800" ry="1.100" fill="#fff3cf" opacity=".7"/><path d="M53 133q3-2 5-.5q3-1.500 6 .6q-5 2-11-.1z" fill="#6fa364"/>'),
	weihrauchfass: (t) =>
		ende(t.replace(/<path d="M66 72c-10-8[^>]*\/>/, strich('M66 72c-10-8-2-18-10-28M94 72c10-8 2-18 10-28', '#a9cfd1', 7, 0.28) + strich('M66 72c-10-8-2-18-10-28M94 72c10-8 2-18 10-28', '#c6e0e1', 3, 0.9) + strich('M61 66c-6-7 0-12-4-19M99 66c6-7 0-12 4-19', '#fff', 1, 0.8)),
			'<path d="M66 77q3-6 7-8M88 77q-2-6-5-9M80 65v7" stroke="#8a6530" stroke-width=".8" fill="none" opacity=".6"/><g fill="none" stroke="#8a5a14" stroke-width=".9"><circle cx="70" cy="80" r="2.700"/><circle cx="80" cy="75" r="2.700"/><circle cx="90" cy="80" r="2.700"/></g><path d="M69.500 79.500h0M79.500 74.500h0M89.500 79.500h0" stroke="#fff6c8" stroke-width="1.400" stroke-linecap="round"/><path d="M74 84.500h2M84 84.500h2M64.500 84.500h1.500M94 84.500h1.500" stroke="#f39a2b" stroke-width="1.400" stroke-linecap="round"/>' +
			strich('M57.500 89.500h44', '#b8915a', 1, 0.8) + strich('M61 97q19 4 38 0M63.500 103q16.500 4 33 0', '#7a5626', 0.9, 0.6) + strich('M61 96q19 4 38 0', '#fff3cf', 0.7, 0.7) + strich('M64 99c1 6 4 11 7 13', '#fff3cf', 1.600, 0.7) + strich('M70 126.500h20', '#4d3414', 0.8, 0.5) + '<g stroke="#7a5626" stroke-width=".8" fill="none"><path d="M80 30L62.500 86" stroke-dasharray="1.800 1.400"/><path d="M80 30l17.700 56" stroke-dasharray="1.800 1.400"/></g><circle cx="78.900" cy="59" r="1.100" fill="#f3dca8"/>'),
	zelt: (t) =>
		ende(t, strich('M66 62l34 67M78 63l33 64M90 65l33 60', '#b39a68', 1, 0.6) + strich('M67.500 62l34 66M79.500 63l33 63', '#fffaf0', 0.9, 0.7) + fl('M92 131L132.900 126.100 129.500 119 88 123zM26 131l3.500-8h16L43.500 131z', '#6b4f22', 0.16) + strich('M59 56.500L91 130', '#fffdf4', 1.600, 0.9) + strich('M56 64l-25 63M53 88l-14 41', '#cbb588', 0.8, 0.6) + strich('M59 57v24', '#b39a68', 0.9, 0.8, ' stroke-dasharray="1.800 1.600"') + fl('M52 131L59 101l7 30z', '#176068', 0.8) + fl('M69 113l6 .8.6 3-6-.6z', '#b8975c') + strich('M59 56L40 104M105 66l29 45', '#cdb07a', 0, 0) + strich('M60 30q7 5 15 5', '#fff0b8', 1, 0.8) + fl('M59 35.500h18.500L59 42.900z', '#d98f14', 0.4) + '<circle cx="59" cy="27.500" r="1.600" fill="#a17d49"/>')
};
const vig = ['altarglocke', 'gewand', 'kalender-dran', 'kalender-erledigt', 'kalender-leer', 'kalenderblatt', 'kirche', 'lagerfeuer', 'leuchter', 'lichtung', 'vortragekreuz', 'wegweiser', 'weihrauchfass', 'zelt'];
for (const n of vig) {
	let t = lies(`vignetten/${n}.svg`);
	const huelle = (inhalt, defs) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160"><defs>${defs}</defs>${inhalt}</svg>`;
	const kern = (s) => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/^<defs>(.*?)<\/defs>/, '');
	const insel = gruenInsel('<ellipse cx="80" cy="132" rx="62" ry="11" fill="#b9d6a8"/><ellipse cx="92" cy="131.5" rx="40" ry="5.5" fill="#9cc48c"/><path d="M30 140l3-9 3 9z"/>');
	if (n === 'lagerfeuer') {
		const k = kitSvg(160, `<g transform="translate(80 128) scale(1.32) translate(-80 -128)">${lagerfeuer(80, 128, 1, ['#a89272', '#eadcbc']).replace(/<circle[^>]*url\(#glut\)"\/>/, '<circle cx="80" cy="114" r="46" fill="url(#glut)"/>')}</g>`);
		schreib(`vignetten/${n}.svg`, huelle(insel + kern(k), DEFS + rad('glut', [[0, '#fdc638', 0.5], [1, '#fdc638', 0]])));
		continue;
	}
	if (n === 'lichtung') {
		const b = fichte(102, 134, 86, '#2f6f6a', '#4f928c') + laubbaum(64, 136, 92, '#4f928c', '#7fb5ad', '#c2dedd', zufall(4));
		const k = kitSvg(160, b);
		const d = k.match(/<defs>(.*?)<\/defs>/s)[1];
		schreib(`vignetten/${n}.svg`, huelle(insel + kern(k), DEFS + d));
		continue;
	}
	for (const [a, b] of Object.entries(MAP)) t = t.replaceAll(`fill="${a}"`, `fill="url(#${b})"`);
	t = gruenInsel(t)
		.replace('<ellipse cx="80" cy="132" rx="56" ry="10" fill="#f1e7d2"/>', '<ellipse cx="80" cy="133.800" rx="55" ry="10" fill="#c9b283"/><ellipse cx="80" cy="132" rx="56" ry="10" fill="url(#in)"/><path d="M34 131q22 2 46 0t46 1M42 136q20 1.600 40 0t34 0M40 127q16-1 30 0" fill="none" stroke="#b99f6c" stroke-width=".7" opacity=".5"/>')
		.replace(/<ellipse cx="([\d.]+)" cy="131.5" rx="([\d.]+)" ry="([\d.]+)" fill="url\(#cd\)"\/>/, (_, x, a, b) => `<ellipse cx="${x}" cy="132" rx="${+a + 6}" ry="${+b + 2}" fill="url(#sc)"/>`);
	t = mitDefs(t, DEFS + rad('fs', [[0, '#fdd66a', 0.62], [0.5, '#fdc638', 0.22], [1, '#fdc638', 0]]));
	schreib(`vignetten/${n}.svg`, (V[n] ?? V.kalender)(t).replace(/(\.\d*?[1-9])0+(?=[^\d])/g, '$1'));
}
export { lies, schreib, strich, fl, lin, rad, mitDefs, vor, nach, ende };
