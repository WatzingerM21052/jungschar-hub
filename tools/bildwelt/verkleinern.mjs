// Verkleinert alle SVG-Dateien im fertigen Build mit SVGO (nur Schreibweise,
// das Bild bleibt gleich). Die Quellen unter apps/web/static/ bleiben lesbar.
//
// Läuft am Ende von `npm run build`:  node verkleinern.mjs <build-ordner>
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { optimize } from 'svgo';

const ordner = process.argv[2];
if (!ordner) throw new Error('Aufruf: node verkleinern.mjs <build-ordner>');

let vorher = 0;
let nachher = 0;
const dateien = readdirSync(ordner, { recursive: true, encoding: 'utf-8' }).filter((d) =>
	d.endsWith('.svg')
);
for (const datei of dateien) {
	const pfad = join(ordner, datei);
	const alt = readFileSync(pfad, 'utf-8');
	const { data } = optimize(alt, { path: pfad, plugins: ['preset-default'] });
	const neu = data.length < alt.length ? data : alt;
	vorher += Buffer.byteLength(alt);
	nachher += Buffer.byteLength(neu);
	if (neu !== alt) writeFileSync(pfad, neu);
}
const kb = (b) => `${Math.round(b / 1024)} KB`;
console.log(`SVGO: ${dateien.length} Dateien, ${kb(vorher)} → ${kb(nachher)}`);
