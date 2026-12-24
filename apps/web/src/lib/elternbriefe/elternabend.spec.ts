import { describe, expect, it } from 'vitest';
import {
	abendFehler,
	abendVorbei,
	abendWann,
	dauerText,
	protokollBausteine,
	punktFehler,
	uhrzeitPlus,
	zeitleiste,
	zusagenStand,
	type Elternabend
} from './elternabend';
import { bausteinPasst } from './modell';
import { briefFehler } from './pruefung';
import { briefWerte, offenePlatzhalter, platzhalterWerte } from './platzhalter';
import { briefAusVorlage } from './vorlagen';

const abend: Elternabend = {
	id: 'ea-1',
	titel: 'Elternabend Füchse',
	datum: '2027-01-19',
	beginn: '19:30',
	ende: '21:00',
	ort: 'Pfarrheim, großer Saal',
	gruppen: ['fuechse'],
	tagesordnung: [
		{ k: 'a', titel: 'Begrüßung', dauer: 10, wer: 'Katrin' },
		{ k: 'b', titel: 'Rückblick', dauer: 20 },
		{ k: 'c', titel: 'Pause' },
		{ k: 'd', titel: 'Lager im Sommer', dauer: 30 }
	],
	notizen: [],
	erstellt: '2026-12-20T10:00:00',
	vonId: 'p-katrin'
};

describe('Zeitleiste', () => {
	it('reiht die Punkte aneinander, ohne Dauer verschiebt nichts', () => {
		const z = zeitleiste(abend);
		expect(z.zeilen).toEqual([
			{ k: 'a', von: '19:30', bis: '19:40' },
			{ k: 'b', von: '19:40', bis: '20:00' },
			{ k: 'c', von: '20:00' },
			{ k: 'd', von: '20:00', bis: '20:30' }
		]);
		expect(z.ende).toBe('20:30');
		expect(z.minuten).toBe(60);
		expect(z.ueberzogen).toBe(false);
	});

	it('meldet, wenn die Punkte über das geplante Ende gehen', () => {
		const z = zeitleiste({ ...abend, tagesordnung: [{ k: 'x', titel: 'Lang', dauer: 100 }] });
		expect(z.ende).toBe('21:10');
		expect(z.ueberzogen).toBe(true);
	});

	it('leere Tagesordnung: Ende = Beginn, nicht überzogen', () => {
		const z = zeitleiste({ ...abend, tagesordnung: [] });
		expect(z).toEqual({ zeilen: [], ende: '19:30', minuten: 0, ueberzogen: false });
	});

	it('kappt bei 23:59 statt über Mitternacht zu springen', () => {
		expect(uhrzeitPlus('23:00', 120)).toBe('23:59');
	});

	it('Dauer als Text', () => {
		expect(dauerText(45)).toBe('45 Min.');
		expect(dauerText(60)).toBe('1 Std.');
		expect(dauerText(85)).toBe('1 Std. 25 Min.');
	});
});

describe('Termin', () => {
	it('mit und ohne Ende', () => {
		expect(abendWann(abend)).toBe('Dienstag, 19. Jänner 2027, 19:30–21:00 Uhr');
		expect(abendWann({ ...abend, ende: undefined })).toBe('Dienstag, 19. Jänner 2027, 19:30 Uhr');
	});

	it('am Tag selbst noch nicht vorbei', () => {
		expect(abendVorbei(abend, '2027-01-19')).toBe(false);
		expect(abendVorbei(abend, '2027-01-20')).toBe(true);
	});
});

describe('Zusagen', () => {
	it('zählt nur eingeladene Familien', () => {
		const am = '2026-12-20T10:00:00';
		expect(
			zusagenStand(['k1', 'k2', 'k3'], {
				k1: { antwort: 'ja', am, herkunft: 'app' },
				k2: { antwort: 'nein', am, herkunft: 'papier' },
				fremd: { antwort: 'ja', am, herkunft: 'app' }
			})
		).toEqual({ ja: 1, nein: 1, offen: 1, gesamt: 3 });
	});
});

describe('Prüfung', () => {
	it('Eckdaten in Ordnung', () => {
		expect(abendFehler(abend)).toEqual({});
	});

	it('nennt jedes fehlende Feld', () => {
		const f = abendFehler({ titel: 'x', datum: '', beginn: '7 Uhr', ort: ' ', gruppen: [] });
		expect(Object.keys(f).sort()).toEqual(['beginn', 'datum', 'gruppen', 'ort', 'titel']);
	});

	it('Ende vor Beginn', () => {
		expect(abendFehler({ ...abend, ende: '19:00' }).ende).toBe('Das Ende liegt vor dem Beginn.');
	});

	it('Punkte: Titel Pflicht, Dauer ganze Minuten', () => {
		expect(punktFehler({ titel: ' ' })).toBe('Bitte einen Titel eintragen.');
		expect(punktFehler({ titel: 'A', dauer: 0 })).toBe('Die Dauer bitte in ganzen Minuten.');
		expect(punktFehler({ titel: 'A', dauer: 2.5 })).toBe('Die Dauer bitte in ganzen Minuten.');
		expect(punktFehler({ titel: 'A', dauer: 300 })).toMatch(/Höchstens/);
		expect(punktFehler({ titel: 'A', dauer: 15, wer: 'Katrin' })).toBeUndefined();
	});
});

describe('Protokoll aus den Notizen', () => {
	it('je Punkt mit Notizen ein Zwischentitel, Punkte ohne Notizen fehlen', () => {
		const b = protokollBausteine({
			...abend,
			notizen: [
				{ k: 'n1', punktK: 'd', text: 'Lager vom 12. bis 18. Juli' },
				{ k: 'n2', punktK: 'a', text: 'Neun Familien da' },
				{ k: 'n3', punktK: 'd', text: 'Busfahrt\nwird geteilt' },
				{ k: 'n4', punktK: 'b', text: '   ' }
			]
		});
		expect(b.map((x) => x.art)).toEqual(['text', 'text', 'text', 'gruss']);
		expect(b[1]).toEqual({ art: 'text', text: '**Begrüßung**\n- Neun Familien da' });
		expect(b[2]).toEqual({
			art: 'text',
			text: '**Lager im Sommer**\n- Lager vom 12. bis 18. Juli\n- Busfahrt wird geteilt'
		});
	});
});

describe('Brief mit Elternabend als Bezug', () => {
	let n = 0;
	const mit = (bezug: Parameters<typeof briefAusVorlage>[1]) =>
		briefAusVorlage('elternabend', bezug, {
			id: 'b1',
			heute: '2026-12-20',
			zeit: '2026-12-20T10:00:00',
			von: 'Katrin',
			vonId: 'p-katrin',
			gruppen: ['fuechse'],
			schluessel: () => `k${++n}`
		});

	it('Einladung hat Eckdaten, Tagesordnung und Zusage', () => {
		const b = mit({ art: 'elternabend', id: 'ea-1' });
		expect(b.bausteine.map((x) => x.art)).toEqual([
			'text',
			'eckdaten',
			'text',
			'tagesordnung',
			'text',
			'gruss',
			'zusage'
		]);
		expect(briefFehler(b)).toEqual({});
	});

	it('ohne Elternabend fallen die Bausteine weg, die einen brauchen', () => {
		const b = mit({ art: 'keiner' });
		expect(b.bausteine.map((x) => x.art)).not.toContain('zusage');
		expect(b.bausteine.map((x) => x.art)).not.toContain('eckdaten');
	});

	it('Zusage an einer Aktion ist ein Fehler, Eckdaten nicht', () => {
		expect(bausteinPasst('zusage', 'aktion')).toBe(false);
		expect(bausteinPasst('eckdaten', 'elternabend')).toBe(true);
		expect(bausteinPasst('packliste', 'elternabend')).toBe(false);
		const b = mit({ art: 'elternabend', id: 'ea-1' });
		b.bezug = { art: 'aktion', id: 'lager-2027' };
		const f = briefFehler(b);
		const zusage = b.bausteine.find((x) => x.art === 'zusage')!;
		expect(f[`baustein:${zusage.k}`]).toBe('Braucht einen Elternabend, zu dem der Brief gehört.');
	});

	it('Datum und Ort kommen aus dem Elternabend', () => {
		const werte = platzhalterWerte({
			heute: '2026-12-20',
			elternabend: abend,
			gruppenNamen: ['Füchse'],
			leitung: ['Katrin']
		});
		expect(werte.Datum).toBe('Dienstag, 19. Jänner 2027, 19:30–21:00 Uhr');
		expect(werte.Ort).toBe('Pfarrheim, großer Saal');
		const b = mit({ art: 'elternabend', id: 'ea-1' });
		expect(
			offenePlatzhalter(
				b,
				briefWerte(b, {
					heute: '2026-12-20',
					elternabend: abend,
					gruppenNamen: ['Füchse'],
					leitung: ['Katrin']
				})
			)
		).toEqual([]);
	});
});
