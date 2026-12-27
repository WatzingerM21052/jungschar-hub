import { describe, expect, it } from 'vitest';
import { buendelSatz, protokollSatz } from '../verwaltung/protokoll';
import { SERVER_AKTIONEN } from '../verwaltung/protokollServer';
import { alsEintrag, type ServerEintrag } from './protokoll';

/* Jeder Eintrag vom Server ergibt einen ganzen Satz, auch wenn Namen fehlen (Entscheidung 0027). */
const titel = { aktion: () => undefined, abzeichen: () => undefined };
const leer = (aktion: string, mehr: Partial<ServerEintrag> = {}): ServerEintrag => ({
	id: 'e',
	am: 1,
	wer: 'ID-wer',
	aktion,
	kind: '',
	gruppe: '',
	ziel: '',
	aktionId: '',
	werName: null,
	kindName: null,
	gruppeName: null,
	zielName: null,
	...mehr
});
const satz = (s: ServerEintrag) => protokollSatz(alsEintrag(s, titel), (id) => id);

describe('Sätze für Einträge vom Server', () => {
	const geloescht = {
		kind: 'ID-kind',
		gruppe: 'ID-gruppe',
		ziel: 'ID-ziel',
		aktionId: 'ID-aktion'
	};
	it.each(Object.keys(SERVER_AKTIONEN))('%s', (aktion) => {
		for (const mehr of [{}, geloescht]) {
			const text = satz(leer(aktion, mehr));
			expect(text).toMatch(/^Gelöschtes Konto hat .+\.$/);
			expect(text).not.toMatch(/undefined|null|ID-| {2}|„“| \.|\(\)/);
		}
		expect(buendelSatz(SERVER_AKTIONEN[aktion], 2)).not.toMatch(/undefined/);
	});

	it('mit Namen, auch bei alten Einträgen ohne Gruppe', () => {
		const ida = { werName: 'Eva', kind: 'k', kindName: 'Ida Echt' };
		expect(satz(leer('aus-gruppe-genommen', ida))).toBe(
			'Eva hat Ida Echt aus der Gruppe genommen.'
		);
		expect(satz(leer('in-gruppe-gegeben', ida))).toBe('Eva hat Ida Echt einer Gruppe zugeordnet.');
		expect(
			protokollSatz(
				alsEintrag(leer('abzeichen-vergeben', { ...ida, aktionId: 'lager' }), {
					...titel,
					abzeichen: (id) => (id === 'lager' ? 'Lager' : undefined)
				}),
				(id) => id
			)
		).toBe('Eva hat Ida Echt das Abzeichen „Lager“ vergeben.');
	});
});
