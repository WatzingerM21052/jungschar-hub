import { defineConfig, devices } from '@playwright/test';

// Jede Seite wird im Handy- und im PC-Format geprüft (Konzept: beide Geräte gleichwertig).
export default defineConfig({
	// Fest auf 127.0.0.1: „localhost“ löst unter Windows teils zuerst IPv6 auf und hängt dann.
	webServer: {
		command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
		url: 'http://127.0.0.1:4173'
	},
	use: { baseURL: 'http://127.0.0.1:4173' },
	testMatch: '**/*.e2e.{ts,js}',
	// Reine Client-App: der erste Aufruf nach dem Start des Vorschau-Servers kann dauern.
	expect: { timeout: 10_000 },
	retries: process.env.CI ? 2 : 0,
	projects: [
		{ name: 'handy', use: { ...devices['Pixel 7'] } },
		{ name: 'pc', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }
	]
});
