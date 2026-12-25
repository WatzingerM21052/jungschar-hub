import { describe, expect, it } from 'vitest';
import { startAktionen } from '../demo/aktionen';
import { VORLAGEN_REIHENFOLGE, type Baustein, type Bezug, type BriefVorlageId } from './modell';
import { briefAusVorlage, datumPlusMonate } from './vorlagen';

/* Block F1: Jede Vorlage liefert einen fertigen, guten Entwurf. */
const lager = startAktionen.find((a) => a.id === 'lager-2027')!;
const ausflug = startAktionen.find((a) => a.id === 'herbstausflug')!;
let n = 0;
const neu = (
	v: BriefVorlageId,
	bezug: Bezug,
	aktion = bezug.art === 'aktion' ? lager : undefined
) =>
	briefAusVorlage(v, bezug, {
		id: 'b-neu',
		heute: '2026-12-19',
		zeit: '2026-12-19T10:00',
		von: 'Katrin',
		vonId: 'p-katrin',
		gruppen: ['fuechse'],
		aktion,
		schluessel: () => `k${++n}`
	});
const arten = (b: Baustein[]) => b.map((x) => x.art);
const texte = (b: Baustein[]) =>
	b.map((x) => ('text' in x ? x.text : 'frage' in x ? x.frage : '')).join('\n');
const MIT_LAGER: Bezug = { art: 'aktion', id: 'lager-2027' };

describe('Vorlagen', () => {
	it.each(VORLAGEN_REIHENFOLGE)('%s: Titel, Bausteine, eindeutige Schlüssel, Kopf', (v) => {
		const b = neu(
			v,
			v === 'elternabend' || v === 'jahr' || v === 'foto' ? { art: 'keiner' } : MIT_LAGER
		);
		expect(b.titel.length).toBeGreaterThanOrEqual(3);
		expect(b.titel.length).toBeLessThanOrEqual(80);
		expect(b.bausteine.length).toBeGreaterThanOrEqual(2);
		expect(new Set(b.bausteine.map((x) => x.k)).size).toBe(b.bausteine.length);
		expect(b).toMatchObject({ id: 'b-neu', vorlage: v, von: 'Katrin', gruppen: ['fuechse'] });
		expect(b.verschickt).toBeUndefined();
		// Jeder Brief beginnt mit einer Anrede und endet mit dem Gruß; danach kommt
		// höchstens der Abschnitt zum Abtrennen.
		expect(b.bausteine[0]).toMatchObject({ art: 'text' });
		expect((b.bausteine[0] as { text: string }).text).toMatch(/^Liebe Eltern/);
		const nachGruss = arten(b.bausteine).slice(arten(b.bausteine).indexOf('gruss') + 1);
		expect(arten(b.bausteine)).toContain('gruss');
		expect(nachGruss.filter((x) => !['rueckmeldung', 'zusage', 'foto'].includes(x))).toEqual([]);
		expect(nachGruss.length).toBeLessThanOrEqual(1);
	});

	it('Lagerbrief: Eckdaten mit Telefon, Ablauf, Packliste, Anmeldung', () => {
		const b = neu('lager', MIT_LAGER);
		expect(arten(b.bausteine)).toEqual(
			expect.arrayContaining(['eckdaten', 'ablauf', 'packliste', 'rueckmeldung'])
		);
		const eck = b.bausteine.find((x) => x.art === 'eckdaten');
		expect(eck && 'felder' in eck && eck.felder).toContain('telefon');
		expect(b.titel).toContain('{Aktion}');
	});

	it('Einladung zur Aktion: kein Lagertelefon, aber „Für wen“', () => {
		const b = neu('aktion', { art: 'aktion', id: 'herbstausflug' }, ausflug);
		const eck = b.bausteine.find((x) => x.art === 'eckdaten');
		expect(eck && 'felder' in eck && eck.felder).toEqual(
			expect.arrayContaining(['wann', 'wo', 'kosten', 'fuer'])
		);
		expect(eck && 'felder' in eck && eck.felder).not.toContain('telefon');
	});

	it('ohne Aktion: keine Bausteine, die eine Aktion brauchen, kein {Aktion}', () => {
		for (const v of VORLAGEN_REIHENFOLGE) {
			const b = neu(v, { art: 'keiner' });
			expect(arten(b.bausteine)).not.toEqual(expect.arrayContaining(['rueckmeldung']));
			for (const a of ['eckdaten', 'packliste', 'ablauf', 'rueckmeldung'])
				expect(arten(b.bausteine)).not.toContain(a);
			if (v === 'dank' || v === 'jahr' || v === 'foto' || v === 'elternabend') {
				expect(texte(b.bausteine) + b.titel).not.toContain('{Aktion}');
			}
		}
	});

	it('Jahresbrief: Termine für die nächsten vier Monate, Team und Foto', () => {
		const b = neu('jahr', { art: 'keiner' });
		expect(arten(b.bausteine)).toEqual(expect.arrayContaining(['team', 'termine', 'foto']));
		expect(b.bausteine.find((x) => x.art === 'termine')).toMatchObject({
			von: '2026-12-19',
			bis: '2027-04-19'
		});
	});

	it('Zahlungserinnerung: keine Kontodaten, keine Ziffernfolgen, keine Namen', () => {
		const t = texte(neu('zahlung', MIT_LAGER).bausteine);
		expect(t).not.toMatch(/IBAN|BIC|AT\d{2}/);
		expect(t).not.toMatch(/\d{4,}/);
		expect(t).toContain('Anmeldung');
	});

	it('keine verbotenen Zeichen und keine Telefonnummer in allen Texten', () => {
		for (const v of VORLAGEN_REIHENFOLGE) {
			const b = neu(v, MIT_LAGER);
			const t = texte(b.bausteine) + b.titel;
			expect(t).not.toMatch(/[→›‹←✓⋯×✕]/u);
			expect(t).not.toMatch(/\d{3,}[ /-]?\d{3,}/);
		}
	});

	it('Datum plus Monate', () => {
		expect(datumPlusMonate('2026-12-19', 4)).toBe('2027-04-19');
		expect(datumPlusMonate('2026-10-31', 4)).toBe('2027-02-28');
	});
});
