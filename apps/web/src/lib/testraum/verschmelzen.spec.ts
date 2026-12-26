import { describe, expect, it } from 'vitest';
import { verschmelzen, zuruecknehmen } from './verschmelzen';

const lager = {
	leitung: 6,
	gepackt: ['a'],
	todos: [
		{ id: 't1', text: 'Haus buchen', erledigt: false },
		{ id: 't2', text: 'Brief', erledigt: false }
	],
	buchungen: [{ nr: 1, cent: 100 }],
	essen: { 'mo|mittag': { gericht: 'g1' } } as Record<string, { gericht: string }>
};
type Lager = typeof lager;
const mit = (fn: (l: Lager) => void): Lager => {
	const l = structuredClone(lager);
	fn(l);
	return l;
};
const beide = (a: (l: Lager) => void, b: (l: Lager) => void) =>
	verschmelzen(lager, mit(a), mit(b)) as { wert: Lager; verloren: boolean };

describe('verschmelzen', () => {
	it('verschiedene Stellen: Beides gilt', () => {
		const e = beide(
			(l) => {
				l.gepackt.push('b');
				l.todos[0].erledigt = true;
				l.essen['di|mittag'] = { gericht: 'g2' };
			},
			(l) => {
				l.gepackt.push('c');
				l.todos[1].text = 'Elternbrief';
				l.leitung = 8;
			}
		);
		expect(e.verloren).toBe(false);
		expect(e.wert).toMatchObject({ leitung: 8, gepackt: ['a', 'c', 'b'] });
		expect(e.wert.todos).toEqual([
			{ id: 't1', text: 'Haus buchen', erledigt: true },
			{ id: 't2', text: 'Elternbrief', erledigt: false }
		]);
		expect(Object.keys(e.wert.essen)).toEqual(['mo|mittag', 'di|mittag']);
	});

	it('dieselbe Stelle verschieden: Der Server gewinnt, der Rest bleibt', () => {
		const e = beide(
			(l) => {
				l.leitung = 7;
				l.gepackt.push('b');
			},
			(l) => (l.leitung = 9)
		);
		expect(e).toMatchObject({ verloren: true, wert: { leitung: 9, gepackt: ['a', 'b'] } });
	});

	it('dieselbe Änderung auf beiden Seiten ist kein Verlust', () => {
		const e = beide(
			(l) => l.gepackt.push('b'),
			(l) => l.gepackt.push('b')
		);
		expect(e).toMatchObject({ verloren: false, wert: { gepackt: ['a', 'b'] } });
	});

	it('Entfernen gilt, außer die andere Seite hat den Eintrag gerade geändert', () => {
		const weg = (l: Lager) => void l.todos.shift();
		expect(beide(weg, (l) => (l.leitung = 8)).wert.todos.map((t) => t.id)).toEqual(['t2']);
		expect(beide((l) => (l.leitung = 8), weg).wert.todos.map((t) => t.id)).toEqual(['t2']);
		const e = beide(weg, (l) => (l.todos[0].erledigt = true));
		expect(e.verloren).toBe(true);
		expect(e.wert.todos).toHaveLength(2);
	});

	it('zwei Buchungen mit derselben Belegnummer: Keine wird vermischt, der Verlust ist bekannt', () => {
		const e = beide(
			(l) => l.buchungen.push({ nr: 2, cent: -500 }),
			(l) => l.buchungen.push({ nr: 2, cent: 900 })
		);
		expect(e.verloren).toBe(true);
		expect(e.wert.buchungen).toEqual([
			{ nr: 1, cent: 100 },
			{ nr: 2, cent: 900 }
		]);
	});

	it('ein Storno zeigt nie auf eine fremde Buchung', () => {
		const fremd = { nr: 2, cent: 900 };
		const e = beide(
			(l) => {
				(l.buchungen[0] as Record<string, number>).storniertDurch = 2;
				l.buchungen.push({ nr: 2, cent: -100 });
			},
			(l) => l.buchungen.push(fremd)
		);
		expect(e.verloren).toBe(true);
		expect(e.wert.buchungen).toEqual([{ nr: 1, cent: 100 }, fremd]);
	});

	it('Lagertage: zwei Leute planen verschiedene Tage und Blöcke', () => {
		const plan = {
			tage: ['2027-07-12', '2027-07-13'].map((datum) => ({ datum, bloecke: {} as object }))
		};
		const mein = structuredClone(plan);
		mein.tage[0].bloecke = { vormittag: { wer: ['a'] } };
		const server = structuredClone(plan);
		server.tage[0].bloecke = { abend: { wer: ['b'] } };
		server.tage[1].bloecke = { abend: { wer: ['c'] } };
		expect(verschmelzen(plan, mein, server)).toEqual({
			verloren: false,
			wert: {
				tage: [
					{ datum: '2027-07-12', bloecke: { abend: { wer: ['b'] }, vormittag: { wer: ['a'] } } },
					{ datum: '2027-07-13', bloecke: { abend: { wer: ['c'] } } }
				]
			}
		});
	});

	it('Rückgängig nimmt nur die eigene Änderung zurück', () => {
		const nachher = mit((l) => (l.leitung = 9));
		const jetzt = mit((l) => {
			l.leitung = 9;
			l.gepackt.push('von anderen');
		});
		expect(zuruecknehmen(lager, nachher, jetzt)).toMatchObject({
			leitung: 6,
			gepackt: ['a', 'von anderen']
		});
	});

	it('Umordnen bleibt erhalten, auch wenn die andere Seite etwas anhängt', () => {
		const e = beide(
			(l) => l.todos.reverse(),
			(l) => l.todos.push({ id: 't3', text: 'Fahrt', erledigt: false })
		);
		expect(e.verloren).toBe(false);
		expect(e.wert.todos.map((t) => t.id)).toEqual(['t2', 't1', 't3']);
	});

	it('Listen ohne erkennbare Einträge gelten als Ganzes', () => {
		expect(verschmelzen([1], [1, 2], [1, 3])).toEqual({ wert: [1, 3], verloren: true });
		expect(verschmelzen(['a', 'a'], ['a'], ['a', 'a'])).toEqual({ wert: ['a'], verloren: false });
	});
});
