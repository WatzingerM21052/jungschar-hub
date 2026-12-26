import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bestandMerken } from '../echt/anmelden.svelte';
import { serverListenSetzen } from '../echt/listen.svelte';
import { geraet } from '../testraum/art';
import type { EchtesKind } from '../testraum/kinder';
import { anwesendZahl, kinderZahl, offeneStunden, vonDerGruppeDa } from './listenJetzt.svelte';
import { anwesenheitVierWochen } from './leitungsraum.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

const heute = '2026-10-14';
const offen = () => offeneStunden(['fuechse'], heute).map((t) => t.id);

beforeEach(demoZuruecksetzen);
afterEach(() => {
	geraet.echt = false;
	serverListenSetzen(null);
	demoZuruecksetzen();
});

describe('Anwesenheitslisten in Zahlen', () => {
	it('findet Gruppenstunden ohne Anwesenheit, eine leere Liste gilt als eingetragen', () => {
		demo.anwesenheit = {};
		expect(offen()).toContain('f-1009');
		demo.anwesenheit = { 'f-1009': [] };
		expect(offen()).not.toContain('f-1009');
		expect(vonDerGruppeDa(demo.termine.find((t) => t.id === 'f-1009')!)).toBeNull();
	});

	it('nimmt bei echten Konten nur den Stand vom Server', () => {
		geraet.echt = true;
		// Noch nicht geladen: nichts behaupten.
		expect(offen()).toEqual([]);
		expect(anwesendZahl('f-1009')).toBeNull();
		serverListenSetzen({});
		expect(offen()).toContain('f-1009');
		const kind = (id: string, status = 'aktiv') =>
			({ id, status, leitung: true, gruppen: ['fuechse'] }) as unknown as EchtesKind;
		bestandMerken({
			gruppen: [{ id: 'fuechse', name: 'Füchse' }],
			kinder: [kind('a'), kind('b'), kind('c', 'gesperrt')]
		} as unknown as Parameters<typeof bestandMerken>[0]);
		serverListenSetzen({ 'f-1009': 1 });
		expect(offen()).not.toContain('f-1009');
		expect(kinderZahl('fuechse')).toBe(2);
		expect(anwesenheitVierWochen(['fuechse'], heute)?.prozent).toBe(50);
	});
});
