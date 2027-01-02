import { defineConfig, devices } from '@playwright/test';

// Jede Seite wird im Handy- und im PC-Format geprüft (Konzept: beide Geräte gleichwertig).
export default defineConfig({
	// Fest auf 127.0.0.1: „localhost“ löst unter Windows teils zuerst IPv6 auf und hängt dann.
	webServer: {
		command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
		url: 'http://127.0.0.1:4173',
		// Der Bau dauert auf einem ausgelasteten PC länger als die üblichen 60 Sekunden.
		timeout: 240_000,
		// Dieselbe Adresse wie im Betrieb: `/api` beantwortet server.e2e.ts selbst, sonst fragt niemand an.
		env: { VITE_API_URL: '/' }
	},
	// Der Service Worker (P9e2) ist nur in offline.e2e.ts erlaubt: Sonst käme die App
	// aus dem Speicher und die Tests beeinflussten einander.
	use: { baseURL: 'http://127.0.0.1:4173', serviceWorkers: 'block' },
	testMatch: '**/*.e2e.{ts,js}',
	expect: {
		timeout: 10_000,
		// Bildvergleich (bildvergleich.e2e.ts): kleine Unterschiede beim Kantenglätten sind egal.
		// Farbtoleranz strenger als der Standard (0,2): Der ließ neue Grafiken als „gleich“ durch.
		toHaveScreenshot: { maxDiffPixelRatio: 0.002, threshold: 0.05 }
	},
	snapshotPathTemplate: 'bildvergleich/{projectName}/{arg}{ext}',
	retries: process.env.CI ? 2 : 0,
	// Lokal nur ein Browser gleichzeitig: Mehrere parallele Chromium-Instanzen
	// brachten Seitenaufrufe bei wenig freiem Arbeitsspeicher zum Hängen.
	// In der CI zwei: Der Standard (halbe Kernzahl) ergab auf den 2-Kern-Rechnern
	// nur einen, die E2E-Tests brauchten so 27 von 32 Minuten (Actions sparen, 6.12.).
	workers: process.env.CI ? 2 : 1,
	projects: [
		{ name: 'handy', use: { ...devices['Pixel 7'] } },
		{ name: 'pc', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }
	]
});
