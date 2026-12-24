// Alle Landschaften samt Jahreszeiten neu zeichnen (24.12.):
//   node tools/bildwelt/jahreszeiten.mjs [Zielordner static/]
// Der Sommer liegt in `landschaft/`, die anderen in `landschaft/<saison>/`.
import { execFile } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const HIER = fileURLToPath(new URL('.', import.meta.url));
const ZIEL = process.argv[2] ?? join(HIER, '../../apps/web/static');
const lauf = promisify(execFile);
const tmp = mkdtempSync(join(tmpdir(), 'landschaft-'));

await Promise.all(
	['sommer', 'fruehling', 'herbst', 'winter'].map(async (saison) => {
		const env = { ...process.env, SAISON: saison };
		const q = join(tmp, saison);
		for (const [skript, ...arg] of [
			['landschaft.mjs', join(q, 'landschaft')],
			['landschaft-themes.mjs', join(q, 'landschaft')],
			['fuellen.mjs', '-', q],
			['ferne-kulisse.mjs', join(q, 'bilder/szenen')]
		])
			await lauf(process.execPath, [join(HIER, skript), ...arg], { env });
		cpSync(join(q, 'bilder'), join(ZIEL, 'bilder'), { recursive: true });
		// Wolken und Fensterlicht sind immer gleich: nur einmal.
		cpSync(join(q, 'landschaft'), join(ZIEL, 'landschaft', saison === 'sommer' ? '' : saison), {
			recursive: true,
			filter: (p) => saison === 'sommer' || !/ebene-(licht|wolken)\.svg$/.test(p)
		});
	})
);
rmSync(tmp, { recursive: true });
console.log('fertig');
