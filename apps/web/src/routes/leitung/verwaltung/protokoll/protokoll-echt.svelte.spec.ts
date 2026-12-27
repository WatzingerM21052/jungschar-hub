import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import type { ServerEintrag } from '#lib/testraum/protokoll.ts';
import Seite from './+page.svelte';

/* Protokoll im echten Konto (Entscheidung 0027), mit nachgestelltem Server. */
vi.mock('$app/navigation', () => ({ afterNavigate: vi.fn(), goto: vi.fn(async () => {}) }));

const { url } = vi.hoisted(() => ({
	url: new URL('http://localhost/leitung/verwaltung/protokoll')
}));
vi.mock('$app/state', () => ({ page: { url } }));

const zeile = (id: string, mehr: Partial<ServerEintrag> = {}): ServerEintrag => ({
	id,
	am: Date.now() - 60_000,
	wer: 'z1',
	aktion: 'notfallkarte-geoeffnet',
	kind: 'k1',
	gruppe: '',
	ziel: '',
	aktionId: '',
	werName: 'Eva',
	kindName: 'Ida Echt',
	gruppeName: null,
	zielName: null,
	...mehr
});
type Seitendaten = { eintraege: ServerEintrag[]; weiter: { am: number; id: string } | null };
let antwort: (wahl: Record<string, unknown>) => Seitendaten | number;
let gefragt: Record<string, unknown>[] = [];
beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	gefragt = [];
	url.search = '';
	vi.stubGlobal('fetch', async (url: string, o?: RequestInit) => {
		if (!url.endsWith('/protokoll/liste')) return new Response('{}', { status: 503 });
		const wahl = JSON.parse(o!.body as string) as Record<string, unknown>;
		gefragt.push(wahl);
		const a = antwort(wahl);
		if (typeof a === 'number')
			return new Response(JSON.stringify(a === 404 ? { fehler: 'nicht-gefunden' } : {}), {
				status: a
			});
		return new Response(JSON.stringify({ ...a, personen: [{ id: 'z1', name: 'Eva' }] }));
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	geraet.echt = false;
});

describe('Protokoll im echten Konto', () => {
	it('zeigt Sätze, auch für Gelöschtes und Unbekanntes, ohne Archiv und PDF', async () => {
		antwort = () => ({
			eintraege: [
				zeile('a'),
				zeile('b', { wer: 'z9', werName: null, aktion: 'gibt-es-noch-nicht', kind: '' }),
				zeile('c', {
					aktion: 'rollen-geaendert',
					kind: '',
					kindName: null,
					ziel: 'z2',
					zielName: 'Karl'
				})
			],
			weiter: null
		});
		await render(Seite);
		await expect
			.element(page.getByText('Eva hat die Notfallkarte von Ida Echt geöffnet.'))
			.toBeVisible();
		await expect.element(page.getByText('Gelöschtes Konto hat etwas geändert.')).toBeVisible();
		await expect.element(page.getByText(/Eva hat die Rollen von Karl geändert\./)).toBeVisible();
		await expect.element(page.getByText('Heikel', { exact: true })).toBeVisible();
		expect(document.getElementById('archiv')).toBeNull();
		expect(document.body.textContent).not.toContain('PDF');
		expect(gefragt).toHaveLength(1);
	});

	it('lädt Älteres dazu und bündelt über die Grenze hinweg', async () => {
		const marke = { am: 5, id: 'b' };
		antwort = (w) =>
			w.nach
				? { eintraege: [zeile('c')], weiter: null }
				: { eintraege: [zeile('a'), zeile('b')], weiter: marke };
		await render(Seite);
		await expect.element(page.getByText('Eva hat 2× eine Notfallkarte geöffnet')).toBeVisible();
		await page.getByRole('button', { name: 'Ältere Einträge zeigen' }).click();
		await expect.element(page.getByText('Eva hat 3× eine Notfallkarte geöffnet')).toBeVisible();
		expect(gefragt[1].nach).toEqual(marke);
		await expect
			.element(page.getByRole('button', { name: 'Ältere Einträge zeigen' }))
			.not.toBeInTheDocument();
	});

	it('Filter fragen den Server neu', async () => {
		antwort = () => ({ eintraege: [], weiter: null });
		await render(Seite);
		await expect.element(page.getByText('Keine Einträge in diesem Zeitraum.')).toBeVisible();
		await page.getByText('7 Tage').click();
		await expect.poll(() => gefragt.at(-1)).toMatchObject({ zeitraum: 'woche', heikel: false });
	});

	it('klappt ein Filterwechsel nicht, bleiben keine Zeilen des alten Filters stehen', async () => {
		const marke = { am: 5, id: 'a' };
		antwort = (w) => (w.zeitraum === 'jahr' ? { eintraege: [zeile('a')], weiter: marke } : 503);
		await render(Seite);
		const satz = page.getByText('Eva hat die Notfallkarte von Ida Echt geöffnet.');
		await expect.element(satz).toBeVisible();
		await page.getByText('7 Tage').click();
		await expect.element(page.getByText('Gerade nicht erreichbar')).toBeVisible();
		await expect.element(satz).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Ältere Einträge zeigen' }))
			.not.toBeInTheDocument();
	});

	it('ein unbekanntes Kind im Link wird ignoriert und sperrt niemanden aus', async () => {
		url.searchParams.set('kind', 'gibtsnicht');
		antwort = (w) => (w.kind ? 404 : { eintraege: [zeile('a')], weiter: null });
		await render(Seite);
		await expect
			.element(page.getByText('Eva hat die Notfallkarte von Ida Echt geöffnet.'))
			.toBeVisible();
		expect(document.body.textContent).not.toContain('Kein Zugriff');
		expect(gefragt.map((g) => g.kind)).toEqual(['gibtsnicht', '']);
	});

	it('kein Zugriff und nicht erreichbar sind nie eine leere Liste', async () => {
		antwort = () => 404;
		const erste = await render(Seite);
		await expect.element(page.getByText('Kein Zugriff')).toBeVisible();
		await erste.unmount();
		antwort = () => 503;
		await render(Seite);
		await expect.element(page.getByText('Gerade nicht erreichbar')).toBeVisible();
		expect(document.body.textContent).not.toContain('Keine Einträge');
		antwort = () => ({ eintraege: [zeile('a')], weiter: null });
		await page.getByRole('button', { name: 'Noch einmal versuchen' }).click();
		await expect
			.element(page.getByText('Eva hat die Notfallkarte von Ida Echt geöffnet.'))
			.toBeVisible();
	});
});
