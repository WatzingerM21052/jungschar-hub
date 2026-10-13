import { defineConfig, devices } from '@playwright/test';

// Jede Seite wird im Handy- und im PC-Format geprüft (Konzept: beide Geräte gleichwertig).
export default defineConfig({
	webServer: { command: 'npm run build && npm run preview', port: 4173 },
	testMatch: '**/*.e2e.{ts,js}',
	projects: [
		{ name: 'handy', use: { ...devices['Pixel 7'] } },
		{ name: 'pc', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }
	]
});
