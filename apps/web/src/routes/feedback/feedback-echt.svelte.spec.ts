import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import RueckmeldungenAmServer from '#lib/components/verwaltung/RueckmeldungenAmServer.svelte';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { rueckmeldungenSetzen } from '#lib/echt/feedback.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import Seite from './+page.svelte';

/* Feedback & Kontakt im echten Konto (Entscheidung 0026), mit nachgestelltem Server. */
vi.mock('$app/navigation', () => ({ afterNavigate: vi.fn(), goto: vi.fn() }));

const zeile = (mehr: object = {}) => ({
	id: 'r1',
	art: 'fehler',
	betreff: 'Kalender leer',
	nachricht: 'Der Kalender zeigt nichts.',
	seite: '/leitung/gruppe/[kind]',
	geraet: 'Firefox · Windows',
	am: Date.parse('2026-12-20T10:00'),
	erledigt: null as number | null,
	erledigtVon: null as string | null,
	name: 'Eva',
	email: 'eva@example.org',
	...mehr
});
let status = 200;
let liste: ReturnType<typeof zeile>[] = [];
let gesendet: [string, Record<string, unknown>][] = [];
beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	status = 200;
	liste = [];
	gesendet = [];
	meldungen.liste = [];
	rueckmeldungenSetzen(null);
	vi.stubGlobal('fetch', async (url: string, o?: RequestInit) => {
		if (o?.method !== 'POST')
			return new Response(JSON.stringify({ rueckmeldungen: liste }), { status });
		const daten = JSON.parse(o.body as string) as Record<string, unknown>;
		gesendet.push([url.split('/').at(-1)!, daten]);
		if (status === 200 && 'ja' in daten)
			liste = liste.map((r) =>
				r.id === daten.id ? { ...r, erledigt: daten.ja ? Date.now() : null } : r
			);
		return new Response('{}', { status });
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	rueckmeldungenSetzen(null);
	geraet.echt = false;
	meldungen.liste = [];
});

describe('Senden', () => {
	it('schickt die Nachricht mit Seite und Gerät und bedankt sich', async () => {
		await render(Seite);
		await expect.element(page.getByText(/Deine Nachricht geht an das Team/)).toBeVisible();
		expect(document.body.textContent).not.toContain('Noch wird nichts verschickt');
		await page.getByRole('button', { name: /^Fehler melden/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Fehler melden' });
		await dialog.getByLabelText('Nachricht').fill('Geht nicht.');
		await dialog.getByRole('checkbox', { name: /^Gerät/ }).click();
		await dialog.getByRole('button', { name: 'Senden' }).click();
		await expect.element(dialog).not.toBeInTheDocument();
		expect(gesendet).toEqual([
			[
				'senden',
				{
					id: expect.any(String),
					art: 'fehler',
					betreff: 'Fehler im Jungschar-Hub',
					nachricht: 'Geht nicht.',
					seite: '/feedback'
				}
			]
		]);
		expect(meldungen.liste.map((m) => m.text)).toEqual(['Danke, deine Nachricht ist da.']);
	});

	it('klappt es nicht, bleibt der Text da, und der zweite Versuch hat dieselbe Kennung', async () => {
		status = 500;
		await render(Seite);
		await page.getByRole('button', { name: /^Kontaktanfrage/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Kontaktanfrage' });
		await dialog.getByLabelText('Nachricht').fill('Wann ist Lager?');
		await dialog.getByRole('button', { name: 'Senden' }).click();
		await expect.element(dialog.getByText(/Dein Text bleibt hier/)).toBeVisible();
		await expect.element(dialog.getByLabelText('Nachricht')).toHaveValue('Wann ist Lager?');
		expect(meldungen.liste).toEqual([]);
		status = 200;
		await dialog.getByRole('button', { name: 'Senden' }).click();
		await expect.element(dialog).not.toBeInTheDocument();
		expect(gesendet[1][1]).toEqual(gesendet[0][1]);
	});
});

describe('Rückmeldungen in der Verwaltung', () => {
	it('zeigt alles Nötige, antwortet per E-Mail, erledigt mit Rückgängig', async () => {
		liste = [zeile()];
		await render(RueckmeldungenAmServer);
		await expect.element(page.getByRole('heading', { name: 'Kalender leer' })).toBeVisible();
		await expect
			.element(page.getByText('Seite /leitung/gruppe/…, Firefox · Windows'))
			.toBeVisible();
		await expect
			.element(page.getByRole('link', { name: /^Per E-Mail antworten: Eva/ }))
			.toHaveAttribute('href', 'mailto:eva%40example.org?subject=Re%3A%20Kalender%20leer');
		await page.getByRole('button', { name: 'Erledigt: Kalender leer' }).click();
		await expect.element(page.getByText('Keine offenen Rückmeldungen')).toBeVisible();
		await expect.element(page.getByText('Erledigt (1)')).toBeVisible();
		await meldungen.liste[0].rueckgaengig!();
		await expect
			.element(page.getByRole('button', { name: 'Erledigt: Kalender leer' }))
			.toBeVisible();
	});

	it('Server nicht erreichbar: sagt das und nicht „keine“', async () => {
		status = 503;
		await render(RueckmeldungenAmServer);
		await expect.element(page.getByText('Gerade nicht erreichbar')).toBeVisible();
		expect(document.body.textContent).not.toContain('Keine offenen');
	});

	it('viele: höchstens 60 auf einmal', async () => {
		liste = Array.from({ length: 130 }, (_, i) => zeile({ id: `r${i}`, betreff: `Nr. ${i}` }));
		await render(RueckmeldungenAmServer);
		const zeilen = page.getByRole('list', { name: 'Offene Rückmeldungen' }).getByRole('listitem');
		await expect.poll(() => zeilen.elements().length).toBe(60);
		await page.getByRole('button', { name: 'Nächste Seite' }).click();
		await expect.element(page.getByRole('heading', { name: 'Nr. 60' })).toBeVisible();
	});
});
