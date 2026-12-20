import { describe, expect, it } from 'vitest';
import type { Elternbrief } from './modell';
import {
	BRIEF_GRENZEN,
	briefFehler,
	briefGehtAn,
	briefeFuerGruppen,
	hatBriefFehler,
	luecken
} from './pruefung';

/* Block F1: Prüfung vor dem Verschicken und wer welchen Brief sieht. */
const brief = (o: Partial<Elternbrief> = {}): Elternbrief => ({
	id: 'b1',
	vorlage: 'aktion',
	titel: 'Einladung',
	bezug: { art: 'aktion', id: 'herbstausflug' },
	gruppen: ['fuechse'],
	bausteine: [{ k: 'a', art: 'text', text: 'Liebe Eltern' }],
	erstellt: '2026-12-01T10:00',
	von: 'Katrin',
	vonId: 'p-katrin',
	...o
});
const weg = (zeit: string) => ({ zeit, von: 'Katrin', vonId: 'p-katrin' });

describe('briefFehler', () => {
	it('ein guter Brief hat keine Fehler', () => {
		expect(briefFehler(brief())).toEqual({});
		expect(hatBriefFehler(brief())).toBe(false);
	});

	it('Titel zu kurz, zu lang, nur Leerzeichen', () => {
		expect(briefFehler(brief({ titel: 'Hi' })).titel).toBeDefined();
		expect(briefFehler(brief({ titel: '   x   ' })).titel).toBeDefined();
		expect(
			briefFehler(brief({ titel: 'x'.repeat(BRIEF_GRENZEN.titelMax + 1) })).titel
		).toBeDefined();
	});

	it('keine Bausteine, keine Empfänger', () => {
		expect(briefFehler(brief({ bausteine: [] })).bausteine).toBeDefined();
		expect(briefFehler(brief({ gruppen: [] })).gruppen).toBeDefined();
		expect(briefFehler(brief({ gruppen: 'alle' })).gruppen).toBeUndefined();
	});

	it('zu langer oder leerer Text je Baustein', () => {
		const f = briefFehler(
			brief({
				bausteine: [
					{ k: 'a', art: 'text', text: 'x'.repeat(BRIEF_GRENZEN.textMax + 1) },
					{ k: 'b', art: 'text', text: '  ' },
					{ k: 'c', art: 'gruss', text: 'Bis bald' }
				]
			})
		);
		expect(f['baustein:a']).toMatch(/lang/);
		expect(f['baustein:b']).toMatch(/leer/);
		expect(f['baustein:c']).toBeUndefined();
	});

	it('Bausteine mit Aktionsdaten brauchen eine Aktion', () => {
		const f = briefFehler(
			brief({
				bezug: { art: 'keiner' },
				bausteine: [
					{ k: 'a', art: 'text', text: 'Hallo' },
					{ k: 'r', art: 'rueckmeldung', frage: 'Dabei?' },
					{ k: 'e', art: 'eckdaten', felder: ['wann'] }
				]
			})
		);
		expect(f['baustein:r']).toMatch(/Aktion/);
		expect(f['baustein:e']).toMatch(/Aktion/);
	});

	it('Eckdaten ohne Feld und Termine mit verdrehtem Zeitraum', () => {
		const f = briefFehler(
			brief({
				bausteine: [
					{ k: 'e', art: 'eckdaten', felder: [] },
					{ k: 't', art: 'termine', von: '2027-02-01', bis: '2027-01-01' }
				]
			})
		);
		expect(f['baustein:e']).toBeDefined();
		expect(f['baustein:t']).toBeDefined();
	});
});

describe('Wer sieht welchen Brief', () => {
	const alle = [
		brief({ id: 'entwurf' }),
		brief({ id: 'alt', verschickt: weg('2026-11-01T10:00') }),
		brief({ id: 'neu', verschickt: weg('2026-12-10T10:00') }),
		brief({ id: 'adler', gruppen: ['adler'], verschickt: weg('2026-12-11T10:00') }),
		brief({ id: 'alle', gruppen: 'alle', verschickt: weg('2026-12-05T10:00') })
	];

	it('nur verschickte an eigene Gruppen oder alle, neueste zuerst', () => {
		expect(briefeFuerGruppen(alle, ['fuechse']).map((b) => b.id)).toEqual(['neu', 'alle', 'alt']);
		expect(briefeFuerGruppen(alle, ['adler', 'fuechse']).map((b) => b.id)).toEqual([
			'adler',
			'neu',
			'alle',
			'alt'
		]);
		expect(briefeFuerGruppen(alle, []).map((b) => b.id)).toEqual([]);
	});

	it('briefGehtAn', () => {
		expect(briefGehtAn(brief({ gruppen: 'alle' }), 'x')).toBe(true);
		expect(briefGehtAn(brief(), 'fuechse')).toBe(true);
		expect(briefGehtAn(brief(), 'adler')).toBe(false);
	});
});

describe('Lücken', () => {
	it('findet „…“ in Text und Gruß, nicht anderswo', () => {
		expect(
			luecken(
				brief({
					bausteine: [
						{ k: 'a', art: 'text', text: 'Am … um … Uhr' },
						{ k: 'b', art: 'text', text: 'fertig' },
						{ k: 'c', art: 'gruss', text: '…' },
						{ k: 'd', art: 'rueckmeldung', frage: '…' }
					]
				})
			)
		).toEqual(['a', 'c']);
	});
});
