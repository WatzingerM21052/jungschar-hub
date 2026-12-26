import { describe, expect, it } from 'vitest';
import { einfrieren } from './einfrieren';
import type { Baustein, Elternbrief } from './modell';
import type { BriefKontext } from './platzhalter';

const brief = (bausteine: Baustein[], mehr: Partial<Elternbrief> = {}): Elternbrief => ({
	id: 'b-1',
	vorlage: 'elternabend',
	titel: 'Einladung',
	bezug: { art: 'elternabend', id: 'ea-1' },
	gruppen: ['g'],
	bausteine,
	erstellt: '2026-12-01T10:00',
	von: 'Katrin',
	vonId: 'p-geheim',
	...mehr
});
const kontext = {
	heute: '2026-12-01',
	gruppenNamen: ['Füchse'],
	leitung: ['Katrin'],
	termine: [
		{ start: '2026-12-05T16:00', titel: 'Drin', ort: '' },
		{ start: '2027-02-05T16:00', titel: 'Später', ort: '' }
	],
	elternabend: {
		id: 'ea-1',
		vonId: 'p-geheim',
		titel: 'Elternabend',
		datum: '2027-01-19',
		beginn: '19:30',
		ort: 'Pfarrheim',
		tagesordnung: [{ k: 'a', titel: 'Begrüßung' }],
		notizen: [{ k: 'n', punktK: 'a', text: 'Streit um das Budget' }]
	},
	aktion: { id: 'x', titel: 'Lager', ablauf: [{ wann: '8', was: 'Los' }], intern: 'Notiz' },
	lager: { telefon: '0660', packliste: [{ kategorie: 'A', posten: ['Zahnbürste'] }], tage: [] }
} as unknown as BriefKontext;

describe('einfrieren', () => {
	it('nimmt keine Notizen und keine Kennungen von Personen mit', () => {
		const alles = brief([
			{ k: '1', art: 'tagesordnung' },
			{ k: '2', art: 'ablauf' },
			{ k: '3', art: 'packliste' },
			{ k: '4', art: 'team' }
		]);
		const text = JSON.stringify(einfrieren(alles, kontext));
		for (const geheim of ['Budget', 'p-geheim', 'Notiz']) expect(text).not.toContain(geheim);
		for (const da of ['Begrüßung', 'Zahnbürste', 'Los', 'Katrin']) expect(text).toContain(da);
	});

	it('schickt nur mit, was der Brief zeigt', () => {
		const e = einfrieren(
			brief(
				[
					{ k: '1', art: 'text', text: 'Hallo {Gruppe}' },
					{ k: '2', art: 'termine', von: '2026-12-01', bis: '2026-12-31' }
				],
				{ werte: { Gruppe: 'Füchse', Lagertelefon: '0664' } }
			),
			kontext
		);
		const text = JSON.stringify(e);
		for (const nicht of ['Katrin', '0660', '0664', 'Zahnbürste', 'Begrüßung', 'Später'])
			expect(text).not.toContain(nicht);
		expect(e.brief.werte).toEqual({ Gruppe: 'Füchse' });
		expect(e.kontext.termine).toHaveLength(1);
		// Das Datum braucht der Server: Bis dahin kann man zusagen.
		expect(e.kontext.elternabend?.datum).toBe('2027-01-19');
	});

	it('behält das Telefon, wenn es im Kasten steht', () => {
		const e = einfrieren(brief([{ k: '1', art: 'eckdaten', felder: ['telefon'] }]), kontext);
		expect(e.kontext.lager?.telefon).toBe('0660');
	});
});
