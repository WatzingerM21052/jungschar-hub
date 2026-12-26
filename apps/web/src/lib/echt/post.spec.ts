import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ServerPost } from '../testraum/post';
import {
	briefInhalt,
	gelesenSetzen,
	postErreichbar,
	postLaden,
	schicken,
	serverBriefe,
	serverInfos,
	serverPost,
	serverPostSetzen,
	serverUngelesen,
	serverZurueckgezogen
} from './post.svelte';

const eintrag = (id: string, mehr: Partial<ServerPost> = {}) =>
	({
		id,
		art: 'info',
		titel: id,
		von: 'Katrin',
		am: 1,
		zurueck: null,
		bekommt: true,
		leitung: false,
		gelesen: false,
		inhalt: { text: '' },
		gruppen: ['g'],
		gruppenNamen: ['Füchse'],
		...mehr
	}) as ServerPost;
const antwort = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
const netz = vi.fn<(url: string) => Promise<Response>>();
beforeEach(() => vi.stubGlobal('fetch', netz));
afterEach(() => {
	vi.unstubAllGlobals();
	netz.mockReset();
	serverPostSetzen(null);
});

it('teilt nach Art und lässt Zurückgezogenes weg', async () => {
	netz.mockResolvedValue(
		antwort({
			post: [
				eintrag('i'),
				eintrag('b', { art: 'brief', gelesen: true }),
				eintrag('weg', { zurueck: 5 }),
				eintrag('fremd', { bekommt: false, leitung: true })
			]
		})
	);
	expect(serverPost()).toBeNull();
	expect(await postLaden()).toBe(true);
	expect(serverInfos().map((p) => p.id)).toEqual(['i', 'fremd']);
	expect(serverBriefe().map((p) => p.id)).toEqual(['b']);
	expect(serverZurueckgezogen().map((p) => p.id)).toEqual(['weg']);
	expect(serverUngelesen().map((p) => p.id)).toEqual(['i']);
});

it('ohne Verbindung bleibt die alte Liste, und man merkt es', async () => {
	serverPostSetzen([eintrag('i')]);
	netz.mockRejectedValue(new Error('offline'));
	expect(await postLaden()).toBe(false);
	expect(serverInfos()).toHaveLength(1);
	expect(postErreichbar()).toBe(false);
});

it('„Gelesen“ gilt sofort und geht zurück, wenn der Server ablehnt', async () => {
	serverPostSetzen([eintrag('i')]);
	netz.mockResolvedValueOnce(antwort({ ok: true }));
	const laeuft = gelesenSetzen('i', true);
	expect(serverUngelesen()).toHaveLength(0);
	await laeuft;
	expect(serverUngelesen()).toHaveLength(0);
	netz.mockResolvedValueOnce(antwort({ fehler: 'nicht-gefunden' }, 404));
	expect((await gelesenSetzen('i', false)).art).toBe('nicht-gefunden');
	expect(serverUngelesen()).toHaveLength(0);
});

it('eine Liste von vor dem Tippen macht „Gelesen“ nicht rückgängig', async () => {
	serverPostSetzen([eintrag('i')]);
	let fertig!: (r: Response) => void;
	netz.mockReturnValueOnce(new Promise((ja) => (fertig = ja)));
	const alt = postLaden();
	netz.mockResolvedValueOnce(antwort({ ok: true }));
	await gelesenSetzen('i', true);
	fertig(antwort({ post: [eintrag('i')] }));
	await alt;
	expect(serverUngelesen()).toHaveLength(0);
});

it('holt nach dem Schicken immer den Stand vom Server, auch nach einem Fehler', async () => {
	netz.mockResolvedValueOnce(antwort({ fehler: 'schon-geschickt' }, 409));
	netz.mockResolvedValueOnce(antwort({ post: [eintrag('i', { titel: 'Alte Fassung' })] }));
	const e = await schicken({
		id: 'i',
		art: 'info',
		titel: 'Neu',
		gruppen: ['g'],
		inhalt: { text: 'x' }
	});
	expect(e.art).toBe('schon-geschickt');
	expect(serverInfos()[0].titel).toBe('Alte Fassung');
});

it('holt den Text eines Briefs nur einmal, einen Fehler aber neu', async () => {
	netz.mockResolvedValueOnce(antwort({}, 500));
	expect((await briefInhalt('b')).art).toBe('netz');
	netz.mockResolvedValueOnce(antwort({ inhalt: { brief: { titel: 'Hallo' } } }));
	for (let i = 0; i < 2; i++)
		expect(await briefInhalt('b')).toMatchObject({ daten: { brief: { titel: 'Hallo' } } });
	expect(netz).toHaveBeenCalledTimes(2);
});
