import { describe, expect, it } from 'vitest';
import { aehnlicheSpiele, filterSpiele, schritte, sortiereSpiele, spiele } from './spiele';

const ids = (liste: { id: string }[]) => liste.map((s) => s.id);

describe('filterSpiele', () => {
	it('lässt ohne Filter alles durch', () => {
		expect(filterSpiele(spiele, {})).toHaveLength(spiele.length);
	});

	it('sucht in Titel und Kurzbeschreibung, ohne Groß-/Kleinschreibung', () => {
		expect(ids(filterSpiele(spiele, { suche: 'LATERNEN' }))).toEqual(['laternen-staffel']);
		expect(ids(filterSpiele(spiele, { suche: 'sesselkreis' }))).toContain('obstsalat');
	});

	it('filtert nach passendem Alter', () => {
		const treffer = filterSpiele(spiele, { alter: 13 });
		expect(ids(treffer)).toEqual(
			expect.arrayContaining(['zeichen-post', 'montagsmaler', 'uno-rummikarten'])
		);
		expect(ids(treffer)).not.toContain('obstsalat');
		for (const s of treffer) expect(s.alterVon <= 13 && s.alterBis >= 13).toBe(true);
	});

	it('zeigt „beides“ bei drinnen und draußen', () => {
		expect(ids(filterSpiele(spiele, { ort: 'drinnen' }))).toContain('montagsmaler');
		expect(ids(filterSpiele(spiele, { ort: 'draussen' }))).toContain('montagsmaler');
	});

	it('Sammlung (User 30.11.): eindeutige IDs, Titel und Beschreibungen in eigenen Worten', () => {
		const idsAlle = ids(spiele);
		expect(new Set(idsAlle).size).toBe(idsAlle.length);
		expect(new Set(spiele.map((s) => s.titel)).size).toBe(spiele.length);
		expect(spiele.length).toBeGreaterThanOrEqual(60);
		for (const s of spiele) {
			expect(s.alterVon).toBeLessThanOrEqual(s.alterBis);
			expect(s.kurz.length).toBeLessThanOrEqual(70);
			expect(s.titel.length).toBeLessThanOrEqual(40);
		}
	});

	it('UNO mit Rummikarten hat seine Sonderregeln', () => {
		const uno = spiele.find((s) => s.id === 'uno-rummikarten');
		expect(uno?.regeln?.map((r) => r.titel)).toContain('Ass: Symbol wählen');
	});

	it('begrenzt die Dauer', () => {
		expect(filterSpiele(spiele, { maxDauer: 10 }).every((s) => s.dauer <= 10)).toBe(true);
	});
});

describe('schritte', () => {
	it('teilt den Ablauf in Sätze, aber nicht nach „z. B.“', () => {
		expect(
			schritte({
				ablauf:
					'Alle sitzen im Kreis. Jede Person nimmt z. B. Obst oder Sticker mit. Bei „Obstsalat“ tauschen alle! Fertig?'
			})
		).toEqual([
			'Alle sitzen im Kreis.',
			'Jede Person nimmt z. B. Obst oder Sticker mit.',
			'Bei „Obstsalat“ tauschen alle!',
			'Fertig?'
		]);
	});

	it('jedes Spiel hat mindestens einen Schritt', () => {
		for (const s of spiele) expect(schritte(s).length).toBeGreaterThan(0);
	});
});

describe('sortiereSpiele (User 30.11.)', () => {
	it('sortiert nach Name auf- und absteigend', () => {
		const auf = sortiereSpiele(spiele, 'name').map((s) => s.titel);
		expect(auf).toEqual([...auf].sort((a, b) => a.localeCompare(b, 'de')));
		expect(sortiereSpiele(spiele, 'name', true).map((s) => s.titel)).toEqual([...auf].reverse());
	});
	it('sortiert nach Dauer und Alter', () => {
		const dauer = sortiereSpiele(spiele, 'dauer').map((s) => s.dauer);
		expect(dauer).toEqual([...dauer].sort((a, b) => a - b));
		const alter = sortiereSpiele(spiele, 'alter', true).map((s) => s.alterVon);
		expect(alter).toEqual([...alter].sort((a, b) => b - a));
	});
	it('lässt die Sammlung unverändert', () => {
		const vorher = spiele.map((s) => s.id);
		expect(sortiereSpiele(spiele, 'sammlung').map((s) => s.id)).toEqual(vorher);
		expect(spiele.map((s) => s.id)).toEqual(vorher);
	});
});

describe('Eigene Spielideen (User 30.11.)', () => {
	it('enthält Stress und Chef-Patron mit Regeln', () => {
		for (const id of ['stress', 'chef-patron']) {
			const s = spiele.find((x) => x.id === id);
			expect(s?.regeln?.length).toBeGreaterThan(2);
		}
	});
});

describe('aehnlicheSpiele (Ausbau 13.12.)', () => {
	it('drei andere Spiele mit gemeinsamem Alter, stabil und je Spiel verschieden', () => {
		const kim = spiele.find((s) => s.id === 'schmeck-kim')!;
		const passt = aehnlicheSpiele(kim, spiele);
		expect(passt).toHaveLength(3);
		expect(ids(passt)).not.toContain(kim.id);
		for (const s of passt)
			expect(s.alterVon <= kim.alterBis && s.alterBis >= kim.alterVon).toBe(true);
		expect(ids(aehnlicheSpiele(kim, spiele))).toEqual(ids(passt));
		const andere = aehnlicheSpiele(
			spiele.find((s) => s.id === 'namensball')!,
			spiele
		);
		expect(ids(andere)).not.toEqual(ids(passt));
	});

	it('Hinweise „Darauf achten“ sind kurze Sätze', () => {
		const mit = spiele.filter((s) => s.achtung?.length);
		expect(mit.length).toBeGreaterThanOrEqual(20);
		for (const s of mit) for (const a of s.achtung!) expect(a.length).toBeLessThanOrEqual(110);
	});
});
