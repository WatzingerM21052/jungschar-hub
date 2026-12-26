import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { briefAnlegen } from '#lib/demo/elternbriefeAktionen.svelte.ts';
import { postLaden, serverPostSetzen } from '#lib/echt/post.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import { istVerwaltung } from '#lib/verwaltung/rechte.ts';
import Seite from './+page.svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(async () => {}),
	afterNavigate: vi.fn(),
	beforeNavigate: vi.fn(),
	onNavigate: vi.fn(),
	replaceState: vi.fn(),
	pushState: vi.fn(),
	invalidateAll: vi.fn()
}));

/* Der Brief-Editor im echten Konto (Entscheidung 0019): Entwurf hier, Verschicktes am Server. */
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
type Gesendet = { id: string; titel: string; gruppen: string[]; inhalt: unknown };
let post: Record<string, unknown>[];
let inhalte: Record<string, unknown>;
let ablehnen: boolean;
let gesendet: Gesendet[];

beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	const person = { ...demo.personen.find(istVerwaltung)!, id: 'ich', name: 'Hanna' };
	Object.assign(demo, {
		...{ rolle: 'leitung', hauptrolle: 'admin', ichId: 'ich', personen: [person] },
		...{ konten: [], kinder: [], elternbriefe: [], elternabende: [], termine: [] },
		gruppen: [{ ...demo.gruppen[0], id: 'g-1', name: 'Adler', leitung: [] }]
	});
	[post, inhalte, gesendet, ablehnen] = [[], {}, [], false];
	vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
		if (init?.method !== 'POST') return json({ post, zusagen: [], stand: [] });
		const d = JSON.parse(init.body as string) as Gesendet & { post: string };
		if (url.endsWith('/empfaenger')) return json({ familien: 2, ohneKonto: 1 });
		if (url.endsWith('/lesen')) return json({ inhalt: inhalte[d.post] });
		if (url.endsWith('/lesestand'))
			return json({
				familien: [
					{ id: 'z-1', name: 'Familie Offen', gelesen: null },
					{ id: 'z-2', name: 'Familie Fertig', gelesen: 5 }
				],
				ohneKonto: [{ id: 'k-1', vorname: 'Ida', nachname: 'Papier' }]
			});
		if (url.endsWith('/zurueckziehen')) {
			post = [];
			return json({ ok: true });
		}
		if (!url.endsWith('/schicken')) return json({ ok: true });
		gesendet.push(d);
		if (ablehnen) return json({ fehler: 'zu-viel' }, 500);
		inhalte[d.id] = d.inhalt;
		post = [
			{
				...{ id: d.id, art: 'brief', titel: d.titel, von: 'Hanna', am: Date.now() },
				...{ zurueck: null, zurueckVon: null, gruppen: d.gruppen, gruppenNamen: ['Adler'] },
				...{ eigene: true, bekommt: false, leitung: true, gelesen: false },
				...{ familien: 2, gelesenVon: 1, ohneKonto: 1 },
				...{ vorlage: 'jahr', bezug: { art: 'keiner' } }
			}
		];
		return json({ am: Date.now() });
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	serverPostSetzen(null);
	geraet.echt = false;
	demoZuruecksetzen();
});
function entwurf(): string {
	const id = briefAnlegen('jahr', { art: 'keiner' }, ['g-1'])!;
	const b = demo.elternbriefe[0];
	b.titel = 'Liebe {Gruppe}';
	b.bausteine = [{ k: 'x', art: 'text', text: 'Bitte Turnschuhe mitgeben. {Leitung}' }] as never;
	return id;
}
async function verschicken() {
	await page.getByRole('button', { name: 'Verschicken', exact: true }).click();
	await page.getByRole('button', { name: 'Jetzt verschicken' }).click();
}

describe('Brief-Editor im echten Konto', () => {
	it('verschickt gefüllt an den Server und zeigt danach den Lesestand', async () => {
		const id = entwurf();
		await postLaden();
		render(Seite, { data: { id } } as never);
		await expect.element(page.getByText('2 Familien bekommen den Brief in der App.')).toBeVisible();
		await expect.element(page.getByText(/1 Kind hat noch kein Elternkonto/)).toBeVisible();
		await verschicken();
		await expect.element(page.getByText('1 noch nicht gelesen · 1 ohne Elternkonto')).toBeVisible();
		expect(gesendet).toMatchObject([{ id, titel: 'Liebe Adler', gruppen: ['g-1'] }]);
		// Ohne zugeordnete Leitung steht der eigene Name im Gruß.
		expect(gesendet[0].inhalt).toMatchObject({ kontext: { leitung: ['Hanna'] } });
		expect(demo.elternbriefe).toEqual([]);
		await page.getByRole('button', { name: /noch nicht gelesen/ }).click();
		await expect.element(page.getByText('Familie Offen')).toBeVisible();
		await expect.element(page.getByText('Ida Papier')).toBeVisible();
		await expect.element(page.getByText('Familie Fertig')).not.toBeInTheDocument();
	});

	it('keine Vorlage bringt die Foto-Zustimmung mit, die der Server noch nicht speichert', () => {
		const arten = () => {
			briefAnlegen('jahr', { art: 'keiner' }, ['g-1']);
			return demo.elternbriefe[0].bausteine.map((b) => b.art);
		};
		expect(arten()).not.toContain('foto');
		geraet.echt = false;
		expect(arten()).toContain('foto');
	});

	it('klappt das Verschicken nicht, bleibt der Entwurf', async () => {
		ablehnen = true;
		const id = entwurf();
		await postLaden();
		render(Seite, { data: { id } } as never);
		await verschicken();
		await expect.poll(() => gesendet.length).toBe(1);
		await expect
			.element(page.getByRole('button', { name: 'Verschicken', exact: true }))
			.toBeEnabled();
		expect(demo.elternbriefe.map((b) => b.id)).toEqual([id]);
	});

	it('ist der Server weg, heißt es nicht, dass es den Brief nicht gibt', async () => {
		vi.stubGlobal('fetch', async () => {
			throw new Error('offline');
		});
		await postLaden();
		render(Seite, { data: { id: 'b-fremd' } } as never);
		await expect.element(page.getByText('Der Brief ist gerade nicht erreichbar')).toBeVisible();
	});
});
