import { describe, expect, it } from 'vitest';
import { blockText, satz, zeile } from './satz';
import { briefTermine, termineImZeitraum } from './termine';
import { termine } from '../demo/termine';

/* Block F1: Satz der Bausteintexte und Auswahl der Termine. */
describe('Satz', () => {
	it('Absätze, Zwischentitel und Liste', () => {
		const b = satz('Hallo {Gruppe},\nzweite Zeile\n\n**Gut zu wissen**\n- eins\n- zwei', {
			Gruppe: 'Füchse'
		});
		expect(b.map((x) => x.art)).toEqual(['absatz', 'titel', 'liste']);
		expect(blockText(b[0])).toBe('Hallo Füchse,\nzweite Zeile');
		expect(blockText(b[1])).toBe('Gut zu wissen');
		expect(blockText(b[2])).toBe('- eins\n- zwei');
	});

	it('Titel direkt vor Text im selben Absatz', () => {
		const b = satz('**So schaut die Woche aus**\nJeder Tag …', {});
		expect(b.map((x) => x.art)).toEqual(['titel', 'absatz']);
	});

	it('fett mitten im Satz, offener Platzhalter bleibt erkennbar', () => {
		const z = zeile('Am **{Datum}** in {Ort}', { Ort: 'Wels' });
		expect(z).toEqual([
			{ text: 'Am ' },
			{ platzhalter: 'Datum', wert: undefined, fett: true },
			{ text: ' in ' },
			{ platzhalter: 'Ort', wert: 'Wels' }
		]);
	});

	it('leerer Text ergibt keine Blöcke, Windows-Zeilenenden stören nicht', () => {
		expect(satz('', {})).toEqual([]);
		expect(satz('a\r\n\r\nb', {}).length).toBe(2);
	});
});

describe('Termine im Brief', () => {
	it('ohne Gruppenstunden, Minis-Dienste und Proben; mit Aktionen und Pfarre', () => {
		const t = briefTermine(termine, ['fuechse']);
		expect(t.some((x) => x.titel.startsWith('Gruppenstunde'))).toBe(false);
		expect(t.some((x) => x.titel === 'Pfarrgottesdienst')).toBe(false);
		expect(t.some((x) => x.titel === 'Herbstwerkstatt')).toBe(true);
		expect(t.some((x) => x.titel === 'Martinsfest mit Laternenumzug')).toBe(true);
		expect([...t].sort((a, b) => a.start.localeCompare(b.start))).toEqual(t);
	});

	it('fremde Gruppen bleiben draußen, Zeitraum schließt beide Tage ein', () => {
		const wichtel = briefTermine(termine, ['wichtel']);
		expect(wichtel.some((x) => x.titel === 'Herbstwerkstatt')).toBe(false);
		const tag = wichtel[0].start.slice(0, 10);
		expect(termineImZeitraum(wichtel, tag, tag)[0]).toBe(wichtel[0]);
		expect(termineImZeitraum(wichtel, '1999-01-01', '1999-12-31')).toEqual([]);
	});
});
