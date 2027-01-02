import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { abendAendern, abendLoeschen } from '#lib/demo/elternabendAktionen.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { postLaden, serverPostSetzen } from '#lib/echt/post.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { geraet } from '#lib/testraum/art.ts';
import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';
import { istVerwaltung } from '#lib/verwaltung/rechte.ts';
import Seite from './+page.svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(async () => {}),
	afterNavigate: vi.fn(),
	beforeNavigate: vi.fn()
}));

/* Elternabend im echten Konto (Entscheidung 0019): „nicht erreichbar“ ist nie „nicht eingeladen“. */
const json = (d: unknown) => new Response(JSON.stringify(d));
const TAG = tagSchluessel(new Date(Date.now() + 20 * 86_400_000));
const termin = { id: 'ea-termin-ea', titel: 'Abend', elternabendId: 'ea', gruppe: 'eltern' };
let postDa: boolean;
let standDa: boolean;
beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	kontoStand.wert = {
		...{ id: 'ich', name: 'Hanna', email: 'h@example.org', stark: true },
		rollen: [{ art: 'admin', gruppe: '' }]
	} as unknown as typeof kontoStand.wert;
	const person = { ...demo.personen.find(istVerwaltung)!, id: 'ich', name: 'Hanna' };
	const abend = {
		...{ id: 'ea', titel: 'Abend', datum: TAG, beginn: '19:30', ort: 'Heim', gruppen: ['g-1'] },
		...{ tagesordnung: [], notizen: [], erstellt: '2026-01-01T10:00:00', vonId: 'ich' }
	};
	Object.assign(demo, {
		...{ rolle: 'leitung', hauptrolle: 'admin', ichId: 'ich', personen: [person] },
		...{ konten: [], kinder: [], elternbriefe: [], elternabende: [abend] },
		termine: [{ ...termin, start: `${TAG}T19:30:00`, ort: 'Heim' }],
		gruppen: [{ ...demo.gruppen[0], id: 'g-1', name: 'Adler', leitung: [] }]
	});
	[postDa, standDa] = [true, true];
	const brief = {
		...{ id: 'b', art: 'brief', titel: 'Einladung', von: 'Hanna', am: Date.now() },
		...{ zurueck: null, zurueckVon: null, gruppen: ['g-1'], gruppenNamen: ['Adler'] },
		...{ eigene: true, bekommt: false, leitung: true, gelesen: false },
		...{ familien: 1, gelesenVon: 0, ohneKonto: 0, vorlage: 'elternabend' },
		bezug: { art: 'elternabend', id: 'ea' }
	};
	vi.stubGlobal('fetch', async (url: string) => {
		if (url.endsWith('/post') && postDa) return json({ post: [brief] });
		if (url.endsWith('/stand') && standDa)
			return json({ familien: [{ id: 'z', name: 'Eva', antwort: 'ja', herkunft: 'app' }] });
		if (url.endsWith('/zusagen')) return json({ zusagen: [], stand: [] });
		throw new Error('offline');
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	serverPostSetzen(null);
	geraet.echt = false;
	kontoStand.wert = null;
	demoZuruecksetzen();
});

it('ohne Post: nichts behaupten, nichts löschen, der Termin bleibt', async () => {
	postDa = false;
	await postLaden();
	render(Seite, { data: { id: 'ea' } } as never);
	await expect
		.element(page.getByText('Gerade nicht abrufbar, ob schon eingeladen ist.'))
		.toBeVisible();
	await expect
		.element(page.getByRole('button', { name: 'Einladung schreiben' }))
		.not.toBeInTheDocument();
	expect(abendAendern('ea', (a) => (a.ort = 'Pfarrsaal'))).toBe(true);
	expect(abendLoeschen('ea')).toBeNull();
	expect(demo.termine.map((t) => t.id)).toEqual([termin.id]);
	postDa = true;
	await page.getByRole('button', { name: 'Noch einmal versuchen' }).click();
	await expect.element(page.getByText('1 Familie eingeladen')).toBeVisible();
	await expect.poll(() => demo.termine[0].ort).toBe('Pfarrsaal');
});

it('ohne Rückmeldungen steht nicht „noch keine Familie“', async () => {
	standDa = false;
	await postLaden();
	render(Seite, { data: { id: 'ea' } } as never);
	await expect
		.element(page.getByText('Die Rückmeldungen sind gerade nicht erreichbar.'))
		.toBeVisible();
	await expect.element(page.getByText(/noch keine Familie/)).not.toBeInTheDocument();
	standDa = true;
	await page.getByRole('button', { name: 'Noch einmal versuchen' }).click();
	await expect.element(page.getByText('1 Familie eingeladen')).toBeVisible();
});
