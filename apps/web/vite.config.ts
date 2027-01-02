import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { nurBildschirm } from './nurBildschirm.ts';
import { schriftGroesse } from './schriftGroesse.ts';

const finden = createRequire(import.meta.url);
const ordnerVon = (paket: string, von = finden) => dirname(von.resolve(paket));

/*
 * Große Bausteine liegen im fertigen Build unverändert unter `_app/<name>/<Version>/`
 * statt in den Paketen der App. So kennt der Service Worker die Dateien nicht und legt
 * sie nicht ins Offline-Paket. Geladen werden sie erst, wenn jemand sie braucht, und
 * immer von unserer Adresse. Die Version steht der App als `konstante` bereit.
 */
function alsDatei(name: string, konstante: string, paket: string, dateien: string[]): Plugin {
	const version = JSON.parse(readFileSync(join(paket, 'package.json'), 'utf8')).version;
	return {
		name: `${name}-als-datei`,
		apply: 'build',
		config: () => ({ define: { [konstante]: JSON.stringify(version) } }),
		generateBundle(optionen) {
			// Nur im Browser-Build, nicht im Server-Build von SvelteKit.
			if (!optionen.dir?.replace(/\\/g, '/').includes('/client')) return;
			for (const datei of dateien)
				this.emitFile({
					type: 'asset',
					fileName: `_app/${name}/${version}/${basename(datei)}`,
					source: readFileSync(datei)
				});
		}
	};
}

/** PDF lesen (`lib/rezepte/pdfLesen.ts`), etwa 1,7 MB. */
function pdfjsAlsDatei(): Plugin {
	const pdfjs = ordnerVon('pdfjs-dist/package.json');
	return alsDatei('pdfjs', '__PDFJS_VERSION__', pdfjs, [
		join(pdfjs, 'build/pdf.min.mjs'),
		join(pdfjs, 'build/pdf.worker.min.mjs')
	]);
}

/** Text aus Fotos (Entscheidung 0043), etwa 5 MB. Das Gerät holt nur den Kern, den es kann. */
function texterkennungAlsDatei(): Plugin {
	const tesseract = ordnerVon('tesseract.js/package.json');
	const kern = ordnerVon(
		'tesseract.js-core/package.json',
		createRequire(join(tesseract, 'package.json'))
	);
	const sprache = ordnerVon('@tesseract.js-data/deu/package.json');
	return alsDatei('texterkennung', '__TEXTERKENNUNG_VERSION__', tesseract, [
		join(tesseract, 'dist/tesseract.esm.min.js'),
		join(tesseract, 'dist/worker.min.js'),
		...['', '-simd', '-relaxedsimd'].map((a) => join(kern, `tesseract-core${a}-lstm.wasm.js`)),
		join(sprache, '4.0.0_best_int/deu.traineddata.gz')
	]);
}

/** Videos verkleinern (Entscheidung 0044), etwa 0,8 MB. */
function mediabunnyAlsDatei(): Plugin {
	// Der Haupteingang zeigt auf `dist/bundles`, `package.json` gibt das Paket nicht frei.
	const buendel = ordnerVon('mediabunny');
	return alsDatei('mediabunny', '__MEDIABUNNY_VERSION__', join(buendel, '../..'), [
		join(buendel, 'mediabunny.min.mjs')
	]);
}

export default defineConfig({
	plugins: [
		pdfjsAlsDatei(),
		texterkennungAlsDatei(),
		mediabunnyAlsDatei(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Statische App (Entscheidung 0006): unbekannte Pfade landen auf 404.html,
			// das die App lädt und clientseitig routet.
			adapter: adapter({ fallback: '404.html' }),
			// Mit BASE_PATH ließe sich die App auch unter einem Unterpfad ausliefern.
			// relative: false, damit Deep-Links über 404.html die Assets finden.
			// Der Service Worker (P9e2) wird von Hand angemeldet (lib/pwa/zustand.svelte.ts),
			// damit die App eine wartende neue Version kennt.
			serviceWorker: { register: false },
			paths: { base: (process.env.BASE_PATH ?? '') as '' | `/${string}`, relative: false }
		})
	],
	css: { postcss: { plugins: [nurBildschirm, schriftGroesse] } },
	// App und API unter einer Adresse, wie im Betrieb: `npm run dev:api` daneben starten.
	server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},

			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
