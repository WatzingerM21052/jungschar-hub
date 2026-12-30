import { describe, expect, it } from 'vitest';
import { SchrittLauf } from './schritte.svelte';

type Form = { name: string; tag: string; notiz: string };
function lauf(werte: Form, frei = false) {
	const l = new SchrittLauf<Form>({
		teile: () => [
			{ id: 'was', titel: 'Was', felder: ['name'] },
			{ id: 'wann', titel: 'Wann', felder: ['tag'] },
			{ id: 'mehr', titel: 'Mehr', felder: ['notiz'], freiwillig: true }
		],
		pruefe: () => ({
			...(werte.name ? {} : { name: 'fehlt' }),
			...(werte.tag ? {} : { tag: 'fehlt' })
		}),
		frei: () => frei
	});
	l.beginne();
	return l;
}

describe('SchrittLauf', () => {
	it('„Weiter“ prüft nur den offenen Teil und zeigt keine Fehler von später', () => {
		const w = { name: '', tag: '', notiz: '' };
		const l = lauf(w);
		expect(l.fehler).toEqual({});
		expect(l.weiter()).toBe(false);
		expect(l.fehler).toEqual({ name: 'fehlt' });
		w.name = 'Badetag';
		expect(l.weiter()).toBe(true);
		expect(l.aktiv.id).toBe('wann');
		expect(l.stand(0)).toBe('erledigt');
		expect(l.stand(1)).toBe('aktiv');
		expect(l.stand(2)).toBe('gesperrt');
	});

	it('beim Anlegen geht es nur zurück, danach wieder bis zum weitesten Teil', () => {
		const l = lauf({ name: 'a', tag: 'b', notiz: '' });
		l.gehe(2);
		expect(l.nr).toBe(0);
		l.weiter();
		l.gehe(0);
		l.gehe(1);
		expect(l.aktiv.id).toBe('wann');
	});

	it('beim Speichern springt es zum ersten Teil, in dem etwas fehlt', () => {
		const l = lauf({ name: 'a', tag: '', notiz: '' }, true);
		l.gehe(2);
		expect(l.allesDa()).toBe(false);
		expect(l.aktiv.id).toBe('wann');
		expect(l.stand(1)).toBe('fehlt');
	});

	it('macht beim gemerkten Teil weiter, ein unbekannter beginnt vorne', () => {
		const l = lauf({ name: 'a', tag: '', notiz: '' });
		l.beginne('wann');
		expect(l.nr).toBe(1);
		expect(l.stand(0)).toBe('erledigt');
		l.beginne('gibt-es-nicht');
		expect(l.nr).toBe(0);
	});
});
