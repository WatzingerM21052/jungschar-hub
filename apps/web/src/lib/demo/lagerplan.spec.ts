import { describe, expect, it } from 'vitest';
import { startGruppenstunden } from './gruppenstunden';
import {
	STANDARD_ABLAUF,
	ablaufAm,
	ablaufFehler,
	herkunft,
	lagerMaterial,
	lagerPruefen,
	leererTag,
	planStand,
	punktInfo,
	startLagerplaene,
	tagKurz,
	tagStand,
	uebersichtZeilen,
	zeitfenster,
	type Ablauf,
	type LagerPunkt,
	type Lagerplan,
	type Sammlung
} from './lagerplan';
import { startRituale } from './rituale';
import { spiele } from './spiele';
import { startSpielgeschichten } from './spielgeschichten';

/*
 * Lagerprogramm (Block E1, 19.12.): Zeitfenster aus dem Tagesablauf,
 * Prüfregeln, Gesamtmaterial mit Herkunft und der mitgelieferte Startplan.
 */
const sammlung: Sammlung = {
	spiele,
	gruppenstunden: startGruppenstunden,
	spielgeschichten: startSpielgeschichten,
	rituale: startRituale
};
const rahmen = { alterVon: 8, alterBis: 13 };
const frei = (
	titel: string,
	minuten: number,
	ort: 'drinnen' | 'draussen' | 'beides' = 'drinnen',
	tempo: 'bewegt' | 'mittel' | 'ruhig' = 'mittel',
	material: string[] = []
): LagerPunkt => ({ frei: { titel, text: '', minuten, ort, tempo, material } });

function planMit(tag = leererTag('2027-07-12')): Lagerplan {
	return { aktionId: 'test', ablauf: structuredClone(STANDARD_ABLAUF), tage: [tag] };
}

const zeitSetzen = (a: Ablauf, id: string, zeit: string) =>
	a.map((e) => (e.id === id && e.art === 'fix' ? { ...e, zeit } : e));

describe('Tagesablauf und Zeitfenster', () => {
	it('rechnet die Blöcke vom Ende des Punkts davor bis zum nächsten', () => {
		const a = STANDARD_ABLAUF;
		expect(zeitfenster(a, 'vormittag')).toEqual({ von: '08:30', bis: '12:00', minuten: 210 });
		expect(zeitfenster(a, 'nachmittag')).toEqual({ von: '13:00', bis: '18:00', minuten: 300 });
		expect(zeitfenster(a, 'abend')).toEqual({ von: '18:30', bis: '21:30', minuten: 180 });
		expect(zeitfenster(a, 'gibt-es-nicht').minuten).toBe(0);
	});

	it('die Vorlage ist gültig, Zeiten außer der Reihe nicht (Fenster nie negativ)', () => {
		expect(ablaufFehler(STANDARD_ABLAUF)).toEqual([]);
		const a = zeitSetzen(STANDARD_ABLAUF, 'mittag', '07:50');
		expect(ablaufFehler(a).join(' ')).toMatch(/Mittagessen.*muss nach/);
		expect(zeitfenster(a, 'vormittag').minuten).toBe(0);
		expect(ablaufFehler(zeitSetzen(STANDARD_ABLAUF, 'wecken', '7:30')).join()).toMatch(
			/fehlt die Uhrzeit/
		);
	});

	it('Punkte dürfen sich nicht überlappen', () => {
		// Frühstück 08:00 dauert 30 Min, ein Punkt um 08:15 überlappt.
		const a = structuredClone(STANDARD_ABLAUF);
		a.splice(2, 0, {
			art: 'fix',
			id: 'lob',
			text: 'Morgenlob',
			zeit: '08:15',
			minuten: 15,
			icon: 'church'
		});
		expect(ablaufFehler(a).join()).toMatch(/Morgenlob.*bis 08:30/);
		a[2] = { ...a[2], zeit: '08:30' } as (typeof a)[2];
		expect(ablaufFehler(a)).toEqual([]);
		expect(zeitfenster(a, 'vormittag').von).toBe('08:45');
	});

	it('verlangt feste Punkte am Rand und zwischen zwei Blöcken, eindeutige Blocknamen', () => {
		expect(ablaufFehler(STANDARD_ABLAUF.slice(1, 3)).join()).toMatch(/Anfang und am Ende/);
		const zwei = STANDARD_ABLAUF.filter((e) => e.id !== 'mittag');
		expect(ablaufFehler(zwei).join()).toMatch(/Zwischen „Vormittag“ und „Nachmittag“/);
		const doppelt = STANDARD_ABLAUF.map((e) =>
			e.id === 'abend' ? { ...e, text: 'vormittag' } : e
		);
		expect(ablaufFehler(doppelt).join()).toMatch(/zweimal/);
		const ohneBlock = STANDARD_ABLAUF.filter((e) => e.art === 'fix');
		expect(ablaufFehler(ohneBlock).join()).toMatch(/mindestens einen Programmblock/);
		const leer = STANDARD_ABLAUF.map((e) => (e.id === 'abend' ? { ...e, text: ' ' } : e));
		expect(ablaufFehler(leer).join()).toMatch(/braucht einen Namen/);
	});

	it('nimmt den eigenen Ablauf des Tages vor der Vorlage', () => {
		const eigen = zeitSetzen(STANDARD_ABLAUF, 'mittag', '13:00');
		expect(ablaufAm(planMit(), { ablauf: eigen })).toBe(eigen);
		expect(ablaufAm(planMit(), {})).toEqual(STANDARD_ABLAUF);
	});
});

describe('Prüfung', () => {
	it('meldet zu lang, niemand übernimmt und draußen ohne Plan B', () => {
		const tag = leererTag('2027-07-12');
		tag.bloecke.vormittag = { punkt: frei('Wanderung', 240, 'draussen', 'bewegt'), wer: [] };
		const arten = lagerPruefen(planMit(tag), rahmen, sammlung).map((h) => h.art);
		expect(arten.sort()).toEqual(['planB', 'wer', 'zeit']);
	});

	it('verlangt Plan B nur bei draußen, nicht bei drinnen & draußen', () => {
		const tag = leererTag('2027-07-12');
		tag.bloecke.vormittag = { punkt: frei('Werkstatt', 60, 'beides'), wer: ['p-katrin'] };
		expect(lagerPruefen(planMit(tag), rahmen, sammlung)).toEqual([]);
	});

	it('meldet einen Plan B, der selbst draußen ist', () => {
		const tag = leererTag('2027-07-12');
		tag.bloecke.vormittag = {
			punkt: frei('Wanderung', 120, 'draussen'),
			planB: frei('Auch draußen', 60, 'draussen'),
			wer: ['p-katrin']
		};
		const h = lagerPruefen(planMit(tag), rahmen, sammlung);
		expect(h).toHaveLength(1);
		expect(h[0]).toMatchObject({ art: 'planB', planB: true });
	});

	it('meldet zwei bewegte Blöcke direkt hintereinander, nicht über eine Lücke', () => {
		const tag = leererTag('2027-07-12');
		tag.bloecke.vormittag = { punkt: frei('A', 60, 'beides', 'bewegt'), wer: ['x'] };
		tag.bloecke.nachmittag = { punkt: frei('B', 60, 'beides', 'bewegt'), wer: ['x'] };
		expect(lagerPruefen(planMit(tag), rahmen, sammlung).map((h) => h.art)).toEqual(['tempo']);
		tag.bloecke.nachmittag = { wer: [] };
		tag.bloecke.abend = { punkt: frei('C', 60, 'beides', 'bewegt'), wer: ['x'] };
		expect(lagerPruefen(planMit(tag), rahmen, sammlung)).toEqual([]);
	});

	it('kennt kein Tempo bei Gruppenstunden, Spielgeschichten und Ritualen', () => {
		for (const p of [
			{ idee: { art: 'gruppenstunde', id: startGruppenstunden[0].id } },
			{ idee: { art: 'spielgeschichte', id: startSpielgeschichten[0].id } },
			{ idee: { art: 'ritual', id: startRituale[0].id } }
		] as LagerPunkt[])
			expect(punktInfo(p, sammlung).tempo).toBeNull();
	});

	it('meldet Alter, Dunkelheit vor dem späten Abend und verschwundene Ideen', () => {
		const klein = spiele.find((s) => s.alterBis <= 10 && !s.abends && s.dauer <= 60)!;
		const dunkel = spiele.find((s) => s.abends && s.alterVon <= 9 && s.alterBis >= 12)!;
		const tag = leererTag('2027-07-12');
		tag.bloecke.vormittag = { punkt: { idee: { art: 'spiel', id: klein.id } }, wer: ['x'] };
		tag.bloecke.nachmittag = { punkt: { idee: { art: 'spiel', id: dunkel.id } }, wer: ['x'] };
		tag.bloecke.abend = { punkt: { idee: { art: 'spiel', id: 'gibt-es-nicht' } }, wer: ['x'] };
		const h = lagerPruefen(planMit(tag), rahmen, sammlung);
		expect(h.find((x) => x.block === 'vormittag')?.art).toBe('alter');
		expect(h.some((x) => x.block === 'nachmittag' && x.art === 'dunkel')).toBe(true);
		expect(h.find((x) => x.block === 'abend')?.art).toBe('fehlt');
		expect(punktInfo({ idee: { art: 'spiel', id: 'gibt-es-nicht' } }, sammlung).fehlt).toBe(true);
	});
});

describe('Gesamtmaterial', () => {
	it('legt gleiche Zeilen zusammen und nennt Tag, Block und Plan B', () => {
		const tag = leererTag('2027-07-12');
		tag.bloecke.vormittag = {
			punkt: frei('A', 60, 'draussen', 'mittel', ['Seile', 'Kreide']),
			planB: frei('B', 60, 'drinnen', 'mittel', ['seile']),
			wer: []
		};
		const liste = lagerMaterial(planMit(tag), sammlung);
		expect(liste.map((m) => m.text)).toEqual(['Seile', 'Kreide']);
		expect(liste[0].spiele).toEqual(['Mo · Vormittag', 'Mo · Vormittag (Plan B)']);
		expect(liste[0].quellen).toEqual([
			{ tag: 0, block: 'vormittag', planB: false },
			{ tag: 0, block: 'vormittag', planB: true }
		]);
		expect(herkunft(planMit(tag), tag, 'abend')).toBe('Mo · Abend');
		expect(tagKurz('2027-07-12')).toBe('Mo 12.');
	});

	it('übernimmt das Material verknüpfter Ideen', () => {
		const g = startGruppenstunden.find((x) => x.material.length > 0)!;
		const tag = leererTag('2027-07-12');
		tag.bloecke.abend = { punkt: { idee: { art: 'gruppenstunde', id: g.id } }, wer: [] };
		const texte = lagerMaterial(planMit(tag), sammlung).map((m) => m.text);
		expect(texte).toContain(g.material[0]);
	});
});

describe('Übersicht und Tagesstand', () => {
	it('Zeilen: Vorlage zuerst, Blöcke einzelner Tage hinten, Name aus der Vorlage', () => {
		const plan = planMit();
		const eigen = structuredClone(STANDARD_ABLAUF);
		eigen.splice(eigen.length - 1, 0, { art: 'block', id: 'nacht', text: 'Nachtwanderung' });
		eigen.splice(eigen.length - 1, 0, {
			art: 'fix',
			id: 'spaet',
			text: 'Nachtruhe spät',
			zeit: '23:30',
			minuten: 0,
			icon: 'moon'
		});
		plan.tage.push({ ...leererTag('2027-07-13'), ablauf: eigen });
		expect(uebersichtZeilen(plan)).toEqual([
			{ id: 'vormittag', text: 'Vormittag' },
			{ id: 'nachmittag', text: 'Nachmittag' },
			{ id: 'abend', text: 'Abend' },
			{ id: 'nacht', text: 'Nachtwanderung' }
		]);
	});

	it('Tagesstand: fertig nur mit allen Blöcken und ohne Hinweis', () => {
		const plan = planMit();
		expect(tagStand(plan, 0, [])).toEqual({ belegt: 0, alle: 3, hinweise: 0, fertig: false });
		for (const id of ['vormittag', 'nachmittag', 'abend'])
			plan.tage[0].bloecke[id] = { punkt: frei('X', 60), wer: ['p-katrin'] };
		expect(tagStand(plan, 0, []).fertig).toBe(true);
		const h = { tag: 0, block: 'abend', art: 'zeit', text: 'x' } as never;
		expect(tagStand(plan, 0, [h])).toMatchObject({ hinweise: 1, fertig: false });
	});

	it('Startplan: sieben Tage, Mo bis Mi mit Hinweisen frei, Fr ganz offen', () => {
		const plan = startLagerplaene['lager-2027'];
		const h = lagerPruefen(plan, rahmen, sammlung);
		expect(tagStand(plan, 4, h)).toMatchObject({ belegt: 0, alle: 3, fertig: false });
		expect(tagStand(plan, 0, h).fertig).toBe(true);
	});
});

describe('Startplan Jungscharlager 2027', () => {
	const plan = startLagerplaene['lager-2027'];

	it('hat sieben Tage am Stück mit gültigem Tagesablauf', () => {
		expect(plan.tage.map((t) => t.datum)).toEqual([
			'2027-07-12',
			'2027-07-13',
			'2027-07-14',
			'2027-07-15',
			'2027-07-16',
			'2027-07-17',
			'2027-07-18'
		]);
		for (const t of plan.tage) expect(ablaufFehler(ablaufAm(plan, t)), t.datum).toEqual([]);
	});

	it('hat für alles Belegte keinen einzigen Hinweis', () => {
		expect(lagerPruefen(plan, rahmen, sammlung)).toEqual([]);
	});

	it('ist teils befüllt, mit Lücken zum Ausprobieren', () => {
		const { belegt, alle } = planStand(plan);
		expect(alle).toBe(21);
		expect(belegt).toBeGreaterThan(8);
		expect(belegt).toBeLessThan(alle);
	});

	it('nennt nur Personen der Jungschar-Leitung', async () => {
		const { startPersonen } = await import('./verwaltung');
		const leitung = startPersonen.filter((p) => p.stufe !== 'minis').map((p) => p.id);
		for (const t of plan.tage)
			for (const b of Object.values(t.bloecke))
				for (const id of b.wer) expect(leitung).toContain(id);
	});
});
