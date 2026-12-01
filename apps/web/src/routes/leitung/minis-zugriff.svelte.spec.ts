import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Layout from './+layout.svelte';

/*
 * Review Block 4 W2: Minis-Verantwortliche (Markus) sehen im Leitungsbereich
 * nur eine feste Liste von Seiten (Raum, Minis-Plan, Verlauf je Mini); eine
 * neue Unterseite unter /leitung/minis geht nicht unbemerkt auf.
 */
const ort = vi.hoisted(() => ({
	page: { url: new URL('http://localhost/leitung'), route: { id: '/leitung' as string | null } }
}));
vi.mock('$app/state', () => ort);

const inhalt = createRawSnippet(() => ({ render: () => '<p>Seiteninhalt</p>' }));
const auf = (pfad: string, routeId: string | null) => {
	ort.page.url = new URL(`http://localhost${pfad}`);
	ort.page.route = { id: routeId };
};

describe('Leitungsbereich: Minis-Verantwortliche nur auf erlaubten Seiten', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-markus';
	});

	it('Verlauf je Mini: sichtbar', async () => {
		auf('/leitung/minis/verlauf/k-elias', '/leitung/minis/verlauf/[kind]');
		await render(Layout, { children: inhalt });
		await expect.element(page.getByText('Seiteninhalt')).toBeVisible();
		expect(document.body.textContent).not.toContain('Kein Zugriff');
	});

	it('Gruppe: „Kein Zugriff“', async () => {
		auf('/leitung/gruppe/k-elias', '/leitung/gruppe/[kind]');
		await render(Layout, { children: inhalt });
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Kein Zugriff' }))
			.toBeVisible();
		expect(document.body.textContent).not.toContain('Seiteninhalt');
	});

	it('eine erfundene Unterseite unter /leitung/minis: „Kein Zugriff“', async () => {
		auf('/leitung/minis/erfunden', '/leitung/minis/erfunden');
		await render(Layout, { children: inhalt });
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Kein Zugriff' }))
			.toBeVisible();
		expect(document.body.textContent).not.toContain('Seiteninhalt');
	});
});
