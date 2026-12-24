import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { nurBildschirm } from './nurBildschirm.ts';
import { schriftGroesse } from './schriftGroesse.ts';

/*
 * Block E2b: pdf.js (etwa 1,7 MB) liegt im fertigen Build unverändert unter
 * `_app/pdfjs/<Version>/` statt in den Paketen der App. So kennt der Service
 * Worker die Dateien nicht und legt sie nicht ins Offline-Paket; geladen
 * werden sie erst beim ersten PDF-Import (`lib/rezepte/pdfLesen.ts`).
 */
function pdfjsAlsDatei(): Plugin {
	const wurzel = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
	const version = JSON.parse(readFileSync(join(wurzel, 'package.json'), 'utf8')).version;
	return {
		name: 'pdfjs-als-datei',
		apply: 'build',
		config: () => ({ define: { __PDFJS_VERSION__: JSON.stringify(version) } }),
		generateBundle(optionen) {
			// Nur im Browser-Build, nicht im Server-Build von SvelteKit.
			if (!optionen.dir?.replace(/\\/g, '/').includes('/client')) return;
			for (const datei of ['pdf.min.mjs', 'pdf.worker.min.mjs'])
				this.emitFile({
					type: 'asset',
					fileName: `_app/pdfjs/${version}/${datei}`,
					source: readFileSync(join(wurzel, 'build', datei))
				});
		}
	};
}

export default defineConfig({
	plugins: [
		pdfjsAlsDatei(),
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
