import { describe, expect, it } from 'vitest';
import {
	ANLAESSE,
	achtungListe,
	filterGruppenstunden,
	gruppenstundenMitSpiel,
	materialListe,
	phasenMinuten,
	spielePruefen,
	spielPasst,
	sortiereGruppenstunden,
	startGruppenstunden as alle,
	zeitraumVon
} from './gruppenstunden';
import { spiele } from './spiele';

const ids = (liste: { id: string }[]) => liste.map((g) => g.id);

describe('Gruppenstunden und Basteln (Ausbau 13.12.)', () => {
	it('eindeutige IDs und Titel, kurze Sätze, beide Arten vorhanden', () => {
		expect(new Set(ids(alle)).size).toBe(alle.length);
		expect(new Set(alle.map((g) => g.titel)).size).toBe(alle.length);
		expect(alle.filter((g) => g.art === 'gruppenstunde').length).toBeGreaterThanOrEqual(30);
		expect(alle.filter((g) => g.art === 'basteln').length).toBeGreaterThanOrEqual(10);
		expect(alle.filter((g) => g.art === 'spielestunde').length).toBeGreaterThanOrEqual(12);
		for (const g of alle) {
			expect(g.kurz.length).toBeLessThanOrEqual(70);
			expect(g.titel.length).toBeLessThanOrEqual(40);
			expect(g.alterVon).toBeLessThanOrEqual(g.alterBis);
			expect(g.phasen.length).toBeGreaterThan(0);
		}
	});

	it('jedes verlinkte Spiel gibt es in der Spielesammlung', () => {
		const vorhanden = new Set(ids(spiele));
		for (const g of alle)
			for (const p of g.phasen)
				for (const s of p.spiele ?? []) expect(vorhanden.has(s), `${g.id} → ${s}`).toBe(true);
	});

	it('die Phasen ergeben die angegebene Dauer', () => {
		for (const g of alle) expect(phasenMinuten(g), g.id).toBe(g.dauer);
	});

	it('jedes verknüpfte Spiel passt wirklich: Alter, Ort, Dunkelheit, Minuten, nie doppelt', () => {
		const fehler = alle.flatMap((g) =>
			spielePruefen(g, spiele).map(
				(h) => `${g.id} Phase ${h.phase + 1} ${h.spielId ?? ''}: ${h.text}`
			)
		);
		expect(fehler).toEqual([]);
	});

	it('eigenes Material und eigene Hinweise wiederholen nichts, was schon ein verknüpftes Spiel mitbringt', () => {
		const doppelt = alle.flatMap((g) =>
			materialListe(g, spiele)
				.filter((p) => p.eigen && p.spiele.length > 0)
				.map((p) => `${g.id}: ${p.text}`)
		);
		expect(doppelt).toEqual([]);
		const doppelteHinweise = alle.flatMap((g) =>
			achtungListe(g, spiele)
				.filter((p) => p.eigen && p.spiele.length > 0)
				.map((p) => `${g.id}: ${p.text}`)
		);
		expect(doppelteHinweise).toEqual([]);
	});

	it('jeder Anlass hat einen Zeitraum, jede Idee einen bekannten Anlass', () => {
		const anlaesse = new Set<string>(ANLAESSE.map((a) => a.id));
		expect(anlaesse.size).toBe(ANLAESSE.length);
		for (const g of alle) expect(anlaesse.has(g.anlass), g.id).toBe(true);
	});

	it('jeder Anlass im Jahr hat mindestens eine Gruppenstunde, die vier Adventwochen eine eigene (User 13.12.)', () => {
		for (const a of ANLAESSE) {
			expect(
				alle.some((g) => g.anlass === a.id && g.art === 'gruppenstunde'),
				a.id
			).toBe(true);
		}
	});

	it('Spielestunden für drinnen, draußen und den Lagerabend', () => {
		const sp = alle.filter((g) => g.art === 'spielestunde');
		expect(sp.some((g) => g.ort === 'drinnen')).toBe(true);
		expect(sp.some((g) => g.ort === 'draussen')).toBe(true);
		expect(sp.some((g) => g.abends)).toBe(true);
		expect(sp.some((g) => g.anlass === 'jungscharstart')).toBe(true);
	});

	it('filtert nach Suche, Art, Zeitraum, Anlass, Ort und Alter', () => {
		expect(ids(filterGruppenstunden(alle, { suche: 'KRIPPE' }))).toContain('gs-krippe');
		expect(ids(filterGruppenstunden(alle, { suche: 'nikolaus' }))).toContain('gs-nikolaus');
		expect(filterGruppenstunden(alle, { art: 'basteln' }).every((g) => g.art === 'basteln')).toBe(
			true
		);
		const advent = filterGruppenstunden(alle, { wann: 'zeit:advent' });
		expect(advent.length).toBeGreaterThan(0);
		expect(advent.every((g) => zeitraumVon(g.anlass) === 'advent')).toBe(true);
		expect(ids(filterGruppenstunden(alle, { wann: 'anlass:nikolaus' }))).toEqual([
			'gs-nikolaus',
			'gs-nikolaus-heimlich',
			'ba-nikolaussack'
		]);
		// „Draußen“ zeigt auch Stunden, die drinnen wie draußen gehen.
		const draussen = filterGruppenstunden(alle, { ort: 'draussen' });
		expect(draussen.every((g) => g.ort !== 'drinnen')).toBe(true);
		expect(ids(draussen)).toContain('gs-ostern');
		// „Auch daheim“: neue Ideen mit Merkmal, frühere über ihre Kennung.
		const daheim = ids(filterGruppenstunden(alle, { art: 'basteln', ort: 'daheim' }));
		expect(daheim).toEqual(expect.arrayContaining(['ba-kastanien', 'ba-sterne']));
		expect(daheim).not.toContain('ba-holzschild');
		for (const g of filterGruppenstunden(alle, { alter: 13 }))
			expect(g.alterVon <= 13 && g.alterBis >= 13).toBe(true);
	});

	it('findet die Gruppenstunden, in denen ein Spiel vorkommt', () => {
		expect(ids(gruppenstundenMitSpiel(alle, 'licht-weitergeben'))).toEqual(
			expect.arrayContaining(['gs-advent-warten', 'gs-ostern'])
		);
		expect(gruppenstundenMitSpiel(alle, 'gibt-es-nicht')).toEqual([]);
	});
});

describe('Sortieren (User 13.12.)', () => {
	const titel = (l: { titel: string }[]) => l.map((g) => g.titel);
	it('Name auf und ab, Dauer und Alter mit Name bei Gleichstand', () => {
		const az = titel(sortiereGruppenstunden(alle, 'name'));
		expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b, 'de')));
		expect(titel(sortiereGruppenstunden(alle, 'name', true))).toEqual([...az].reverse());
		const d = sortiereGruppenstunden(alle, 'dauer').map((g) => g.dauer);
		expect(d).toEqual([...d].sort((a, b) => a - b));
		const a = sortiereGruppenstunden(alle, 'alter').map((g) => g.alterVon);
		expect(a).toEqual([...a].sort((x, y) => x - y));
	});
	it('im Jahreslauf: Anlässe von Herbst bis Sommer, Jederzeit am Ende', () => {
		const stelle = (id: string) => ANLAESSE.findIndex((x) => x.id === id);
		const s = sortiereGruppenstunden(alle, 'jahr').map((g) => stelle(g.anlass));
		expect(s).toEqual([...s].sort((x, y) => x - y));
		expect(sortiereGruppenstunden(alle, 'jahr').at(-1)!.anlass).toBe('ganzjaehrig');
	});
	it('zuletzt hinzugefügt: selbst angelegte nach Datum zuerst, sonst Reihenfolge', () => {
		const neu = [
			{ ...alle[3], id: 'a', angelegt: '2026-12-01' },
			{ ...alle[4], id: 'b', angelegt: '2026-12-10' }
		];
		const l = sortiereGruppenstunden([...alle.slice(0, 3), ...neu], 'neu');
		expect(l.map((g) => g.id)).toEqual(['b', 'a', alle[0].id, alle[1].id, alle[2].id]);
		expect(sortiereGruppenstunden(alle, 'neu', true).at(-1)!.id).toBe(alle[0].id);
	});
});

describe('Passt das Spiel? (User 13.12.)', () => {
	const spiel = (id: string) => spiele.find((s) => s.id === id)!;
	const stunde = { alterVon: 6, alterBis: 10, ort: 'drinnen' as const };

	it('ein Jahr Spielraum beim Alter, mehr nicht', () => {
		const s = { ...spiel('namensball'), alterVon: 7, alterBis: 9 };
		expect(spielPasst(s, stunde)).toEqual([]);
		expect(spielPasst({ ...s, alterVon: 8 }, stunde).map((p) => p.art)).toEqual(['alter']);
		expect(spielPasst({ ...s, alterBis: 8 }, stunde).map((p) => p.art)).toEqual(['alter']);
	});

	it('Ort und Dunkelheit', () => {
		const s = spiel('namensball');
		expect(spielPasst({ ...s, ort: 'draussen' }, stunde).map((p) => p.art)).toEqual(['ort']);
		expect(spielPasst({ ...s, ort: 'drinnen' }, { ...stunde, ort: 'draussen' })[0].art).toBe('ort');
		expect(spielPasst({ ...s, ort: 'beides' }, { ...stunde, ort: 'draussen' })).toEqual([]);
		expect(spielPasst({ ...s, abends: true }, stunde).map((p) => p.art)).toEqual(['abends']);
		expect(spielPasst({ ...s, abends: true }, { ...stunde, abends: true })).toEqual([]);
	});

	it('Minuten der Phase, doppelte und verschwundene Spiele', () => {
		const s = spiel('namensball');
		const h = spielePruefen(
			{
				...stunde,
				phasen: [
					{ titel: 'A', minuten: s.dauer - 1, text: '', spiele: [s.id] },
					{ titel: 'B', minuten: 99, text: '', spiele: [s.id, s.id, 'weg'] }
				]
			},
			spiele
		);
		expect(h.map((x) => [x.phase, x.art])).toEqual([
			[0, 'zeit'],
			[1, 'doppelt'],
			[1, 'fehlt']
		]);
	});

	it('Material und Hinweise kommen aus den Spielen, gleiche Dinge nur einmal', () => {
		const a = spiel('eierpecken');
		const g = {
			material: ['Kerze', a.material[0].toUpperCase()],
			achtung: [],
			phasen: [{ titel: 'A', minuten: 30, text: '', spiele: [a.id] }]
		};
		const m = materialListe(g, spiele);
		expect(m[0]).toEqual({ text: 'Kerze', spiele: [], eigen: true });
		// Schon selbst genannt: einmal, aber mit Herkunft.
		expect(m[1]).toMatchObject({ eigen: true, spiele: [a.titel] });
		expect(m.slice(2).every((p) => !p.eigen && p.spiele[0] === a.titel)).toBe(true);
		expect(m).toHaveLength(1 + a.material.length);
		expect(achtungListe(g, spiele).map((p) => p.text)).toEqual(a.achtung ?? []);
		// Spiel entfernt: sein Material ist weg.
		expect(materialListe({ ...g, phasen: [{ ...g.phasen[0], spiele: [] }] }, spiele)).toHaveLength(
			2
		);
	});
});

describe('Gruppenstunde speichern (Ausbau 13.12.)', () => {
	it('doppelte Materialzeilen fallen weg, Dauer ist die Summe der Phasen', async () => {
		const { demo, demoZuruecksetzen, gruppenstundeSpeichern } = await import('./zustand.svelte');
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		const id = gruppenstundeSpeichern({
			titel: ' Test ',
			kurz: '',
			art: 'basteln',
			anlass: 'ganzjaehrig',
			ort: 'drinnen',
			alterVon: 9,
			alterBis: 6,
			ziel: '',
			material: ['Schere', ' Schere', ''],
			phasen: [
				{ titel: 'A', minuten: 10, text: '' },
				{ titel: '', minuten: 5, text: '' }
			],
			dauer: 0
		})!;
		const g = demo.gruppenstunden.find((x) => x.id === id)!;
		expect(g.material).toEqual(['Schere']);
		expect(g.phasen).toHaveLength(1);
		expect(g.dauer).toBe(10);
		expect([g.alterVon, g.alterBis]).toEqual([6, 9]);
	});

	it('Spiele je Phase: doppelte fallen weg, eine Phase nur mit Spiel bleibt', async () => {
		const { demo, demoZuruecksetzen, gruppenstundeSpeichern } = await import('./zustand.svelte');
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		const id = gruppenstundeSpeichern({
			titel: 'Spiele',
			kurz: '',
			art: 'spielestunde',
			anlass: 'ganzjaehrig',
			ort: 'drinnen',
			abends: false,
			alterVon: 6,
			alterBis: 10,
			ziel: '',
			material: [],
			phasen: [
				{ titel: '', minuten: 15, text: '', spiele: ['namensball', 'namensball'] },
				{ titel: 'Leer', minuten: 5, text: '', spiele: [] }
			],
			dauer: 0
		})!;
		const g = demo.gruppenstunden.find((x) => x.id === id)!;
		expect(g.phasen.map((p) => p.spiele)).toEqual([['namensball'], undefined]);
		expect(g.abends).toBeUndefined();
	});
});
