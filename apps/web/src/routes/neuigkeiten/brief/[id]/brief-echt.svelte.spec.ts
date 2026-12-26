import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { serverPostSetzen } from '#lib/echt/post.svelte.ts';
import { serverZusagenSetzen } from '#lib/echt/zusagen.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { geraet } from '#lib/testraum/art.ts';
import Seite from './+page.svelte';

/* Ein Brief im echten Konto (Entscheidung 0019): alles darin kommt eingefroren vom Server. */
const inTagen = (n: number) => tagSchluessel(new Date(Date.now() + n * 86_400_000));
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
let kopf: Record<string, unknown>;
let inhalt: { brief: Record<string, unknown>; kontext: Record<string, unknown> };
let zusage: string | null;
let erreichbar: boolean;
const gesendet: unknown[] = [];

beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	Object.assign(demo, { rolle: 'eltern', hauptrolle: 'eltern', kontoId: null, ichId: '' });
	Object.assign(demo, { gruppen: [], elternbriefe: [], elternabende: [] });
	erreichbar = true;
	zusage = null;
	gesendet.length = 0;
	kopf = {
		...{ id: 'b-1', art: 'brief', titel: 'Einladung', von: 'Katrin', am: Date.now() },
		...{ zurueck: null, zurueckVon: null, gruppen: ['g-1'], gruppenNamen: ['Adler'] },
		...{ eigene: false, bekommt: true, leitung: false, gelesen: false },
		vorlage: 'elternabend',
		bezug: { art: 'elternabend', id: 'ea' }
	};
	inhalt = {
		brief: {
			vorlage: 'elternabend',
			titel: 'Einladung der {Gruppe}',
			bezug: { art: 'elternabend', id: 'ea' },
			bausteine: [
				{ k: '1', art: 'text', text: 'Wir treffen uns im {Ort}.' },
				{ k: '2', art: 'zusage' }
			]
		},
		kontext: {
			heute: inTagen(0),
			gruppenNamen: ['Adler'],
			leitung: [],
			elternabend: {
				...{ titel: 'Elternabend', datum: inTagen(3), beginn: '19:30', ort: 'Turnsaal' },
				tagesordnung: []
			}
		}
	};
	vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
		if (!erreichbar) throw new Error('offline');
		if (init?.method !== 'POST')
			return json(
				url.endsWith('/zusagen')
					? {
							stand: [],
							zusagen: zusage ? [{ abend: 'ea', antwort: zusage, herkunft: 'app', am: 1 }] : []
						}
					: { post: [kopf] }
			);
		const d = JSON.parse(init.body as string) as Record<string, unknown>;
		if (url.endsWith('/lesen')) return json({ inhalt });
		gesendet.push(d);
		if (url.endsWith('/antworten')) zusage = d.antwort as string | null;
		return json({ ok: true });
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	serverPostSetzen(null);
	serverZusagenSetzen(null);
	geraet.echt = false;
	demoZuruecksetzen();
});
const oeffnen = () => render(Seite, { data: { id: 'b-1' } } as never);

describe('Elternbrief im echten Konto', () => {
	it('zeigt den eingefrorenen Brief und nimmt die Zusage an', async () => {
		oeffnen();
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Einladung der Adler');
		await expect.element(page.getByText('Wir treffen uns im Turnsaal.').first()).toBeVisible();
		const ja = page.getByRole('button', { name: 'Wir kommen', exact: true });
		await ja.click();
		await expect.element(ja).toHaveAttribute('aria-pressed', 'true');
		await page.getByRole('button', { name: 'Gelesen', exact: true }).click();
		await expect.element(page.getByText('Du hast den Brief als gelesen markiert.')).toBeVisible();
		expect(gesendet).toEqual([
			{ abend: 'ea', antwort: 'ja' },
			{ post: 'b-1', ja: true }
		]);
	});

	it('nach dem Abend gibt es keine Knöpfe mehr', async () => {
		(inhalt.kontext.elternabend as Record<string, unknown>).datum = inTagen(-1);
		oeffnen();
		await expect.element(page.getByText('Der Elternabend ist vorbei.')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Wir kommen nicht' }))
			.not.toBeInTheDocument();
	});

	it('wer als Leitung mitliest, bestätigt nichts', async () => {
		kopf = { ...kopf, bekommt: false, leitung: true };
		oeffnen();
		await expect.element(page.getByText(/Die Familien antworten hier/)).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Gelesen', exact: true }))
			.not.toBeInTheDocument();
	});

	it('ohne Verbindung heißt es nicht, dass es den Brief nicht gibt', async () => {
		erreichbar = false;
		oeffnen();
		await expect.element(page.getByText('Der Brief ist gerade nicht erreichbar')).toBeVisible();
		erreichbar = true;
		await page.getByRole('button', { name: 'Noch einmal versuchen' }).click();
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Einladung der Adler');
	});
});
