// Ferne hinter den Spiel- und Ideenbildern: `SpielBild.svelte` legt sie hinter
// die Wiese. Breiter als das Bild, damit jedes Spiel einen anderen Ausschnitt zeigt.
//
// Aufruf aus dem Repo-Wurzelordner:
//   node tools/bildwelt/spielhorizont.mjs [Zielordner]
//   SAISON=winter node tools/bildwelt/spielhorizont.mjs [Zielordner]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { optimize } from 'svgo';
import { horizont } from './horizont.mjs';
import { SAISON } from './landschaft-kit.mjs';

const ZIEL = process.argv[2] ?? fileURLToPath(new URL('../../apps/web/static/bilder/spiele/', import.meta.url));
const winter = SAISON === 'winter';
const farben = winter
	? {
			kuppe: '#c3d3da',
			kuppeWald: '#7f9c9c',
			huegel: '#eaf1f3',
			huegel2: '#dde8ec',
			feld: ['#f3f7f8', '#e6eef1', '#dbe6ea', '#eef3f5'],
			furche: '#c2d0d6',
			wald: '#5f8078',
			waldLicht: '#dfe9ec',
			weg: '#f6f3ea'
		}
	: {};
const roh = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 80" width="1120" height="80">${horizont({ b: 1120, oben: 4, unten: 62, saat: 7, motiv: 'dorf', farben })}<path d="M0 60h1120v20H0z" fill="${winter ? '#dde8ec' : '#93c077'}"/></svg>`;
const { data } = optimize(roh, { multipass: true, plugins: ['preset-default'] });
mkdirSync(ZIEL, { recursive: true });
writeFileSync(join(ZIEL, `ferne${winter ? '-winter' : ''}.svg`), `${data}\n`);
