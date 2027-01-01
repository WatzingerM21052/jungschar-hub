import { describe, expect, it } from 'vitest';
import { AKTION_GRENZEN, aktionAlsVorlage, aktionAusEingabe, pruefeAktion } from './aktionEingabe';
import { aufteilen, saisonVorlagen, teamAusEingabe, teamText } from './aktionTeams';

const ids = (heute: string) => saisonVorlagen(heute).map((v) => v.titel);

describe('Gruppen bei einer Aktion', () => {
	it('teilt nur die ohne Gruppe auf, die kleinste bekommt zuerst', () => {
		const kinder = [
			{ id: 'a', team: 't1' },
			{ id: 'b', team: 't1' },
			{ id: 'c', team: '' },
			{ id: 'd', team: 'gibtsnichtmehr' },
			{ id: 'e', team: '' }
		];
		const neu = aufteilen(kinder, [{ id: 't1' }, { id: 't2' }]);
		expect([...neu]).toEqual([
			['t2', ['c', 'd']],
			['t1', ['e']]
		]);
		expect(aufteilen(kinder, []).size).toBe(0);
	});

	it('lässt leere Felder weg', () => {
		const t = teamAusEingabe('t1', {
			name: ' Caspar ',
			gebiet: '',
			wann: ' 9 Uhr',
			begleitung: 'Eva'
		});
		expect(t).toEqual({ id: 't1', name: 'Caspar', wann: '9 Uhr', begleitung: 'Eva' });
		expect(teamText(t)).toBe('9 Uhr · mit Eva');
	});

	it('Vorlagen nur in ihrer Zeit und immer gültig', () => {
		expect(ids('2027-09-30')).toEqual([]);
		expect(ids('2027-10-01')).toEqual(['Sternsingen 2028']);
		expect(ids('2027-01-01')).toEqual(['Sternsingen 2027']);
		expect(ids('2027-01-07')).toEqual(['Ratschen 2027']);
		// Karfreitag 2027 ist der 26. März.
		expect(saisonVorlagen('2027-03-26')[0].werte).toMatchObject({
			vonTag: '2027-03-26',
			bisTag: '2027-03-27',
			anmeldeschluss: '2027-03-26'
		});
		expect(ids('2027-03-27')).toEqual([]);
		for (const tag of ['2027-01-01', '2027-02-01', '2027-03-26', '2027-12-31'])
			for (const { werte } of saisonVorlagen(tag)) {
				expect(pruefeAktion(werte, tag)).toEqual({});
				expect(werte.kurz.length).toBeLessThanOrEqual(AKTION_GRENZEN.kurz);
			}
	});

	it('eine frühere Aktion gibt Gruppen und Gebiete weiter, aber keine alten Zeiten', () => {
		const werte = saisonVorlagen('2027-10-01')[0].werte;
		const teams = [{ id: 't1', name: 'Caspar', gebiet: 'Nord', wann: '9 Uhr', begleitung: 'Eva' }];
		const alt = {
			...aktionAusEingabe({ ...werte, teams }),
			id: 'x',
			angemeldet: 3,
			ausgeschrieben: ''
		};
		expect(alt).toMatchObject({ art: 'gruppen', teams });
		expect(aktionAlsVorlage(alt).eingabe.teams).toEqual([
			{ id: 't1', name: 'Caspar', gebiet: 'Nord' }
		]);
		expect(aktionAusEingabe({ ...werte, teams, art: 'aktion' }).teams).toBeUndefined();
	});
});
