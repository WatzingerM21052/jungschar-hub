import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { serverTermineSetzen } from '#lib/echt/termine.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import type { TermineStand } from '#lib/testraum/termine.ts';
import Seite from './+page.svelte';

/* Kalender einer Familie im echten Konto (Entscheidung 0036), mit nachgestelltem Server. */
const tag = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const STAND: TermineStand = {
	termine: [
		{ id: 't1', start: `${tag}T16:00`, titel: 'Sternenstunde', ort: 'Heim', gruppe: 'g1' },
		{
			...{ id: 't2', start: `${tag}T18:00`, titel: 'Probe', ort: 'Heim', gruppe: 'g2' },
			abgesagt: true
		}
	],
	kinder: [
		{ id: 'ida', vorname: 'Ida', gruppen: ['g1'] },
		{ id: 'max', vorname: 'Max', gruppen: ['g2'] }
	],
	gruppen: [
		{ id: 'g1', name: 'Seesterne' },
		{ id: 'g2', name: 'Krebse' }
	]
};
let antwort: () => Response;
beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	demo.rolle = 'eltern';
	demo.termine = [];
	antwort = () => Response.json(STAND);
	vi.stubGlobal(
		'fetch',
		vi.fn(async () => antwort())
	);
});
afterEach(() => {
	vi.unstubAllGlobals();
	geraet.echt = false;
	serverTermineSetzen(null);
	demoZuruecksetzen();
});

it('zeigt Termine mit Kind, Gruppe und Absage', async () => {
	render(Seite);
	await expect.element(page.getByText('Ida · Gruppe Seesterne')).toBeInTheDocument();
	await expect.element(page.getByText('Abgesagt').first()).toBeInTheDocument();
});

it('sagt „nicht erreichbar“ statt „Keine Termine“ und versucht es noch einmal', async () => {
	antwort = () => new Response('', { status: 500 });
	render(Seite);
	await expect.element(page.getByText('Kalender gerade nicht erreichbar')).toBeVisible();
	await expect.element(page.getByText('Keine Termine')).not.toBeInTheDocument();
	antwort = () => Response.json(STAND);
	await page.getByRole('button', { name: 'Noch einmal versuchen' }).click();
	await expect.element(page.getByText('Sternenstunde')).toBeVisible();
});
