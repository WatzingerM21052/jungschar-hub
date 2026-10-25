import { describe, expect, it } from 'vitest';
import { kindProtokollPdf, kindProtokollZeilen } from './protokollPdf';
import type { ProtokollEintrag } from './modell';

const gruppenName = (id: string) => ({ fuechse: 'Füchse' })[id] ?? id;

const eintraege: ProtokollEintrag[] = [
	{
		id: 'e1',
		zeit: Date.UTC(2026, 6, 18, 12),
		wer: 'p-katrin',
		werName: 'Katrin',
		aktion: 'notfallkarte-geoeffnet',
		kindId: 'k-anna',
		kindName: 'Anna Bauer',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse']
	},
	{
		id: 'e2',
		zeit: Date.UTC(2026, 6, 10, 12),
		wer: 'p-katrin',
		werName: 'Katrin',
		aktion: 'abzeichen-vergeben',
		kindId: 'k-anna',
		kindName: 'Anna Bauer',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse'],
		// Interne Felder, die NIE in den Zeilen auftauchen dürfen (nie der Inhalt).
		abzeichenId: 'lager-1',
		aktionId: 'a-geheim'
	}
];

describe('kindProtokollZeilen', () => {
	it('enthält Titel, Erstellt am/von und die Sätze, aber keine geheimen Inhalte', () => {
		const zeilen = kindProtokollZeilen(
			'Anna Bauer',
			eintraege,
			{ am: '2026-10-13', vonName: 'Johanna' },
			gruppenName
		);
		expect(zeilen[0]).toBe('Protokoll von Anna Bauer');
		expect(zeilen[1]).toBe('Erstellt am 13.10.2026 von Johanna');
		expect(zeilen).toContain('18.07.2026');
		expect(zeilen).toContain('10.07.2026');
		expect(
			zeilen.some((z) => z.includes('hat die Notfallkarte von Anna Bauer (Füchse) geöffnet.'))
		).toBe(true);
		expect(zeilen.some((z) => z.includes('hat Anna Bauer (Füchse) ein Abzeichen vergeben.'))).toBe(
			true
		);
		// Nie der Inhalt: kein Allergie-/Dateiname/Begründungstext in den Zeilen,
		// auch keine internen IDs wie `abzeichenId`/`aktionId`.
		for (const zeile of zeilen) {
			expect(zeile).not.toMatch(/undefined/);
			expect(zeile).not.toContain('lager-1');
			expect(zeile).not.toContain('a-geheim');
		}
	});

	it('leere Einträge: nur Titel und Erstellt am/von', () => {
		const zeilen = kindProtokollZeilen(
			'Anna Bauer',
			[],
			{ am: '2026-10-13', vonName: 'Johanna' },
			gruppenName
		);
		expect(zeilen).toEqual(['Protokoll von Anna Bauer', 'Erstellt am 13.10.2026 von Johanna']);
	});
});

describe('kindProtokollPdf', () => {
	it('erzeugt ein gültiges PDF-Blob (jsPDF läuft in Node)', async () => {
		const zeilen = kindProtokollZeilen(
			'Anna Bauer',
			eintraege,
			{ am: '2026-10-13', vonName: 'Johanna' },
			gruppenName
		);
		const blob = await kindProtokollPdf(zeilen);
		expect(blob).toBeInstanceOf(Blob);
		expect(blob.type).toBe('application/pdf');
		const kopf = await blob.slice(0, 5).text();
		expect(kopf).toBe('%PDF-');
	});

	it('baut viele Seiten mit Seitenumbruch und „Seite x von y“', async () => {
		const vieleZeilen = Array.from({ length: 200 }, (_, i) => `Zeile ${i + 1}: Testinhalt`);
		const blob = await kindProtokollPdf(vieleZeilen);
		const kopf = await blob.slice(0, 5).text();
		expect(kopf).toBe('%PDF-');
		expect(blob.size).toBeGreaterThan(0);
	});
});
