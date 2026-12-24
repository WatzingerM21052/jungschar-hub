import { defineConfig } from 'vitest/config';

// Jeder Schritt geht an eine echte D1-Datenbank: Lange Abläufe brauchen auf langsamen PCs mehr als 5 Sekunden.
export default defineConfig({ test: { testTimeout: 20_000 } });
