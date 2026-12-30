import { afterEach, describe, expect, it } from 'vitest';
import { eigeneGruppen } from '../demo/auswahl.svelte';
import { demoZuruecksetzen } from '../demo/zustand.svelte';
import { kontoStand } from '../testraum/kontoStand.svelte';
import type { KontoStand } from '../testraum/konto';
import { alsKontoAnmelden, bestandMerken } from './anmelden.svelte';

afterEach(() => {
	kontoStand.wert = undefined;
	demoZuruecksetzen();
});

describe('Gruppen eines echten Kontos', () => {
	it('gehören ihm, wenn es sie leitet, auch beim Admin', () => {
		const konto = {
			id: 'z1',
			name: 'Chef',
			email: 'chef@example.org',
			stark: true,
			kinder: [],
			rollen: [
				{ art: 'admin', gruppe: '', gruppenname: '' },
				{ art: 'gl', gruppe: 'b', gruppenname: 'Bären' }
			]
		} as unknown as KontoStand;
		kontoStand.wert = konto;
		bestandMerken({
			gruppen: [
				{ id: 'a', name: 'Adler' },
				{ id: 'b', name: 'Bären' }
			],
			kinder: []
		} as unknown as Parameters<typeof bestandMerken>[0]);
		alsKontoAnmelden(konto);
		expect(eigeneGruppen().map((g) => g.name)).toEqual(['Bären']);
	});
});
