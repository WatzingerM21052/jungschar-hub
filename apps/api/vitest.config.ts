import { defineConfig } from 'vitest/config';

// Jeder Schritt geht an eine echte D1-Datenbank: Lange Abläufe brauchen allein bis zu 15 Sekunden, neben anderen Tests deutlich mehr.
export default defineConfig({ test: { testTimeout: 60_000, hookTimeout: 60_000 } });
