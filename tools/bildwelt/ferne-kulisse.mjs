// Ferne hinter dem Lagerplatz über der Fußzeile (`Wiesenkulisse.svelte`, x 0–1440,
// y 96–272): Bergkette und, je Jahreszeit, Wald, Felder und Weiler auf dem
// fernen Hügel. Die Hügelfläche selbst zeichnet die App (Farbe je Tageszeit).
//
// Aufruf: SAISON=<fruehling|sommer|herbst|winter> node ferne-kulisse.mjs <Zielordner>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hoeheBei } from '../../apps/web/src/lib/landschaft/kit.ts';
import { bergkette, landleben } from './horizont.mjs';
import { SAISON, svg } from './landschaft-kit.mjs';

const ZIEL = process.argv[2];
// Gleiche Punkte wie `FERN` in Wiesenkulisse.svelte.
const FERN = [
	[0, 204],
	[180, 184],
	[360, 190],
	[540, 196],
	[740, 176],
	[940, 182],
	[1120, 166],
	[1300, 178],
	[1440, 172]
];
const f = (x) => hoeheBei(FERN, Math.max(0, Math.min(1440, x)));
const bild = (name, inhalt) =>
	writeFileSync(join(ZIEL, `${name}.svg`), svg(176, inhalt).replace(/<svg[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 96 1440 176" width="1440" height="176">'));

mkdirSync(ZIEL, { recursive: true });
if (SAISON === 'sommer') bild('ferne-berge', bergkette({ saat: 581, oben: 100, unten: 206, berg: '#a9c4cf', licht: '#d3e4e6', abstand: 190, breite: 1440 }));
bild(
	`ferne-${SAISON}`,
	landleben(f, { saat: 583, dicht: 12, g: 8, wald: '#6fa583', waldLicht: '#97c39b', felder: ['#dfe2a4', '#cfe3b0', '#e6d79a'], weiler: 4, tief: 30, dach: '#c0785c', breite: 1440 })
);
