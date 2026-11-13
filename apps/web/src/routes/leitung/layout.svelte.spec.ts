import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import { ich } from '#lib/demo/auswahl.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { rolleNehmen } from '#lib/demo/verwaltungAktionen.svelte.ts';
import Layout from './+layout.svelte';

/*
 * Gesamt-Review F1: Wem die Leitungsrolle genommen wurde, der darf beim
 * nächsten Kontowechsel nicht in einen Absturz laufen (`ich()` ergäbe
 * `undefined`) und sieht auch keine Leitungsseiten mehr, nur „Kein Zugriff“.
 */
const inhalt = createRawSnippet(() => ({
	render: () => `<p>Leitungsinhalt für ${ich().name}</p>`
}));

describe('Leitungsbereich: Zugriff', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('nach „Rolle nehmen…“ sieht Katrin „Kein Zugriff“, kein Absturz, kein Inhalt', async () => {
		demo.ichId = 'p-theresa';
		expect(rolleNehmen('p-katrin')).toBe(true);
		demo.ichId = 'p-katrin'; // wie anmelden('leitung') beim Kontowechsel

		await render(Layout, { children: inhalt });

		// Gesamt-Review B5: „Kein Zugriff“ ist die Hauptüberschrift, dazu der Wegweiser.
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Kein Zugriff' }))
			.toBeVisible();
		await expect.element(page.getByText('Du hast keine Leitungsrolle mehr.')).toBeVisible();
		expect(document.querySelector('.leer img')?.getAttribute('src')).toMatch(/wegweiser/);
		expect(document.body.textContent).not.toContain('Leitungsinhalt');
		expect(page.getByRole('link', { name: 'Zurück zum Leitungsraum' }).elements()).toHaveLength(0);
	});

	it('mit Leitungsrolle wird der Inhalt gezeigt', async () => {
		demo.ichId = 'p-katrin';

		await render(Layout, { children: inhalt });

		await expect.element(page.getByText('Leitungsinhalt für Katrin')).toBeVisible();
		expect(document.body.textContent).not.toContain('Kein Zugriff');
	});
});
