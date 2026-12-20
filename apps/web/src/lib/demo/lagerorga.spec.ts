import { describe, expect, it } from 'vitest';
import {
	istDaheimKategorie,
	kassaKategorienFehler,
	kassaName,
	kassaWaehlbar,
	kategorieId,
	kategorieNameFehler,
	packGruppen,
	packKategorienFehler,
	ABTEILUNGEN,
	alternativBedarf,
	belastung,
	centAus,
	datumPlus,
	dienstZaehlung,
	einkaufsliste,
	essensHinweise,
	euro,
	kassaJeKategorie,
	kassaStand,
	kinderdienstPlan,
	leitungHinweise,
	mahlzeiten,
	mengeText,
	naechsteBelegNr,
	startLagerorga,
	todoGruppe,
	verwaistesEssen,
	type Gericht,
	type KuecheZahlen,
	type Lagerorga
} from './lagerorga';
import { START_REZEPTE } from './rezepte';
import { STANDARD_ABLAUF, leererTag, startLagerplaene, type Lagerplan } from './lagerplan';

/* Lager-Organisation (Block E2, 19.12.): Essen, Einkauf, To-dos, Dienste, Kassa. */
const orga = (): Lagerorga => structuredClone(startLagerorga['lager-2027']);
const plan = (): Lagerplan => structuredClone(startLagerplaene['lager-2027']);
const keine: KuecheZahlen = { allergene: {}, vegetarisch: 0, vegan: 0 };
const R = START_REZEPTE;
const gericht = (id: string) => R.find((g) => g.id === id)!;

function einTag(): Lagerplan {
	return {
		aktionId: 't',
		ablauf: structuredClone(STANDARD_ABLAUF),
		tage: [leererTag('2027-07-12')]
	};
}

describe('Mahlzeiten aus dem Tagesablauf', () => {
	it('drei Mahlzeiten je Tag, auch an Tagen mit eigenem Ablauf', () => {
		const m = mahlzeiten(plan());
		expect(m.length).toBe(21);
		expect(m.slice(0, 3).map((x) => [x.text, x.zeit])).toEqual([
			['Frühstück', '08:30'],
			['Mittagessen', '13:00'],
			['Abendessen', '18:00']
		]);
	});

	it('eine Jause im Ablauf wird eine Mahlzeit; fällt eine weg, bleibt das Essen sichtbar', () => {
		const p = einTag();
		p.ablauf.splice(5, 0, {
			art: 'fix',
			id: 'jause',
			text: 'Jause',
			zeit: '15:30',
			minuten: 15,
			icon: 'chef-hat'
		});
		expect(mahlzeiten(p).map((m) => m.id)).toEqual([
			'fruehstueck',
			'mittag',
			'jause',
			'abendessen'
		]);
		const o = orga();
		o.essen = { '2027-07-12|mittag': { gericht: 'curry' } };
		p.ablauf = p.ablauf.filter((e) => e.id !== 'mittag');
		expect(verwaistesEssen(o, p)).toEqual(['2027-07-12|mittag']);
	});
});

describe('Hinweise und Alternativen', () => {
	const k: KuecheZahlen = { allergene: { A: 2, G: 1 }, vegetarisch: 3, vegan: 1 };

	it('Bedarf der Alternative: vegetarisch/vegan plus Allergene, höchstens alle', () => {
		expect(alternativBedarf(gericht('bolognese'), k, 29)).toBe(4 + 2 + 1);
		expect(alternativBedarf(gericht('kaiserschmarrn'), k, 29)).toBe(1 + 2 + 1);
		expect(alternativBedarf(gericht('curry'), k, 29)).toBe(0);
		expect(alternativBedarf(gericht('bolognese'), k, 5)).toBe(5);
	});

	it('Allergen ohne passende Alternative und fehlendes vegetarisches Essen werden gemeldet', () => {
		const o = orga();
		const p = einTag();
		o.essen = {
			'2027-07-12|fruehstueck': { gericht: 'curry' },
			'2027-07-12|mittag': { gericht: 'bolognese', alternative: 'tomatensosse' },
			'2027-07-12|abendessen': { gericht: 'grillabend' }
		};
		const h = essensHinweise(o, R, p, k).map((x) => `${x.schluessel.split('|')[1]}: ${x.text}`);
		// Bolognese: Gluten auch in der Alternative; Milch nicht. Grillabend: nicht vegetarisch.
		expect(h).toEqual([
			'mittag: „Spaghetti Bolognese“ braucht eine Alternative: ohne Gluten (2).',
			'abendessen: „Grillabend mit Kartoffelsalat“ braucht eine Alternative: vegetarisch (4).'
		]);
		expect(essensHinweise(o, R, p, keine)).toEqual([]);
	});
});

describe('Einkaufsliste', () => {
	it('rechnet Portionen hoch, fasst gleiche Zutaten zusammen und ordnet nach Abteilung', () => {
		const o = orga();
		const p = einTag();
		p.tage.push(leererTag('2027-07-13'));
		o.essen = {
			'2027-07-12|abendessen': { gericht: 'bolognese', alternative: 'tomatensosse' },
			'2027-07-13|abendessen': { gericht: 'tomatensosse' }
		};
		const k: KuecheZahlen = { allergene: {}, vegetarisch: 2, vegan: 0 };
		const liste = einkaufsliste(o, R, p, k, 20);
		const spaghetti = liste.find((z) => z.name === 'Spaghetti')!;
		// 18 × 100 + 2 × 100 + 20 × 100
		expect(spaghetti.menge).toBe(4000);
		expect(spaghetti.gerichte).toEqual(['Spaghetti Bolognese', 'Spaghetti mit Tomatensoße']);
		const tomaten = liste.find((z) => z.name === 'Passierte Tomaten')!;
		expect(tomaten.menge).toBe(18 * 120 + 2 * 150 + 20 * 150);
		expect(liste[0].abteilung).toBe('Obst & Gemüse');
		const rang = liste.map((z) => (ABTEILUNGEN as readonly string[]).indexOf(z.abteilung));
		expect(rang).toEqual([...rang].sort((x, y) => x - y));
		// Nur der zweite Tag.
		expect(einkaufsliste(o, R, p, k, 20, 1, 1).find((z) => z.name === 'Spaghetti')!.menge).toBe(
			2000
		);
	});

	it('gleicher Name in anderer Schreibweise wird zusammengefasst, andere Einheit nicht', () => {
		const o = orga();
		const eigen: Gericht = {
			id: 'x',
			name: 'Probe',
			vegetarisch: true,
			vegan: true,
			allergene: [],
			zutaten: [
				{ name: 'spaghetti ', menge: 50, einheit: 'g', abteilung: 'Trockenware' },
				{ name: 'Spaghetti', menge: 1, einheit: 'Stk', abteilung: 'Trockenware' }
			]
		};
		const rezepte = [...R, eigen];
		o.essen = {
			'2027-07-12|mittag': { gericht: 'tomatensosse' },
			'2027-07-12|abendessen': { gericht: 'x' }
		};
		const s = einkaufsliste(o, rezepte, einTag(), keine, 10).filter((z) =>
			/spaghetti/i.test(z.name)
		);
		expect(s.map((z) => [z.menge, z.einheit])).toEqual([
			[1500, 'g'],
			[10, 'Stk']
		]);
	});

	it('Mengen lesbar und aufgerundet', () => {
		expect(mengeText(745, 'g')).toBe('750 g');
		expect(mengeText(1000, 'g')).toBe('1 kg');
		expect(mengeText(1449, 'g')).toBe('1,5 kg');
		expect(mengeText(2300, 'ml')).toBe('2,3 l');
		expect(mengeText(4.2, 'Stk')).toBe('5 Stück');
		expect(mengeText(5, 'Stk')).toBe('5 Stück');
	});
});

describe('To-dos', () => {
	it('Fälligkeit aus Wochen vor Lagerbeginn, Gruppen nach dem Stichtag', () => {
		const o = orga();
		expect(o.todos[0].faellig).toBe(datumPlus('2027-07-12', -210));
		expect(datumPlus('2027-07-12', -7)).toBe('2027-07-05');
		const t = { id: 'a', text: 'x', faellig: '2026-12-20', erledigt: false };
		expect(todoGruppe(t, '2026-12-21')).toBe('ueberfaellig');
		expect(todoGruppe(t, '2026-12-20')).toBe('bald');
		expect(todoGruppe(t, '2026-12-06')).toBe('bald');
		expect(todoGruppe(t, '2026-12-05')).toBe('spaeter');
		expect(todoGruppe({ ...t, erledigt: true }, '2027-01-01')).toBe('erledigt');
	});
});

describe('Dienste', () => {
	it('14 Tage reihum: jede Kleingruppe gleich oft, je Tag höchstens ein Dienst', () => {
		const o = orga();
		const p = kinderdienstPlan(o, 14);
		expect(Object.keys(p).length).toBe(14 * 4);
		const z = dienstZaehlung(p);
		expect(Math.max(...Object.values(z)) - Math.min(...Object.values(z))).toBeLessThanOrEqual(1);
		for (let t = 0; t < 14; t++) {
			const heute = o.kinderdienste.map((d) => p[`${t}|${d.id}`]);
			expect(new Set(heute).size).toBe(4);
		}
		// Jeder Dienst wechselt täglich die Gruppe.
		expect(p['0|tisch']).not.toBe(p['1|tisch']);
	});

	it('drei Gruppen, vier Dienste, 7 Tage: Unterschied höchstens 1', () => {
		const o = orga();
		o.kleingruppen = o.kleingruppen.slice(0, 3);
		const z = Object.values(dienstZaehlung(kinderdienstPlan(o, 7)));
		expect(Math.max(...z) - Math.min(...z)).toBeLessThanOrEqual(1);
	});

	it('Getauschtes bleibt, auch wenn neu gerechnet wird; gelöschte Gruppe fällt zurück', () => {
		const o = orga();
		o.kinderTausch = { '2|abwasch': 'kg1' };
		expect(kinderdienstPlan(o, 7)['2|abwasch']).toBe('kg1');
		o.kinderdienste.push({ id: 'post', name: 'Post', icon: 'mail' });
		expect(kinderdienstPlan(o, 7)['2|abwasch']).toBe('kg1');
		o.kleingruppen = o.kleingruppen.filter((g) => g.id !== 'kg1');
		expect(kinderdienstPlan(o, 7)['2|abwasch']).not.toBe('kg1');
		expect(kinderdienstPlan({ ...o, kleingruppen: [] }, 7)).toEqual({});
	});

	it('Leitung: Nachtwache und dann Wecken, zu viele Dienste, Belastung mit Programm', () => {
		const o = orga();
		const name = (id: string) => id.slice(2);
		const h = leitungHinweise(o, 7, name);
		expect(h.map((x) => x.text)).toEqual([
			'lukas hat in der Nacht davor Nachtwache und gleich in der Früh Wecken.'
		]);
		for (let t = 2; t < 7; t++) o.leitungEinteilung[`${t}|kueche`] = ['p-maria'];
		expect(leitungHinweise(o, 7, name).some((x) => x.text.startsWith('maria hat 6 Dienste'))).toBe(
			true
		);
		const b = belastung(o, plan());
		const theresa = b.find((x) => x.id === 'p-theresa')!;
		expect(theresa.dienste).toBe(2);
		expect(theresa.bloecke).toBeGreaterThan(0);
	});
});

describe('Kassa', () => {
	it('Beträge lesen und schreiben', () => {
		expect(centAus('12,50')).toBe(1250);
		expect(centAus('12.5')).toBe(1250);
		expect(centAus('1.234,56')).toBe(123456);
		expect(centAus('€ 3')).toBe(300);
		expect(centAus('0')).toBeNull();
		expect(centAus('-5')).toBeNull();
		expect(centAus('abc')).toBeNull();
		expect(centAus('1,234')).toBeNull();
		expect(euro(123456).replace(/\s/g, ' ')).toBe('€ 1.234,56');
		expect(euro(-8640).replace(/\s/g, ' ')).toMatch(/^-€ 86,40$|^€ -86,40$/);
	});

	it('Stand, Ist je Kategorie und fortlaufende Belegnummer', () => {
		const b = orga().buchungen;
		expect(kassaStand(b)).toBe(437000 + 50000 - 100000 - 8640);
		expect(kassaJeKategorie(b, orga().kassaKategorien).haus).toBe(-100000);
		expect(kassaJeKategorie([...b, { ...b[0], nr: 9, kategorie: 'alt' }], []).alt).toBe(437000);
		expect(naechsteBelegNr(b)).toBe(5);
		expect(naechsteBelegNr([])).toBe(1);
	});
});

describe('Kategorien je Lager (20.12.)', () => {
	it('Namen: Pflicht, höchstens 30 Zeichen, eindeutig ohne Groß/Klein', () => {
		expect(kategorieNameFehler('  ', [])).toBe('Bitte einen Namen eintragen.');
		expect(kategorieNameFehler('x'.repeat(31), [])).toBe('Höchstens 30 Zeichen.');
		expect(kategorieNameFehler(' essen ', ['Essen'])).toBe('Diese Kategorie gibt es schon.');
		expect(kategorieNameFehler('Getränke', ['Essen'])).toBeUndefined();
	});

	it('IDs aus dem Namen, frei und lesbar', () => {
		expect(kategorieId('Getränke & Süßes', [])).toBe('getraenke-suesses');
		expect(kategorieId('Essen', ['essen'])).toBe('essen-2');
		expect(kategorieId('!!!', [])).toBe('kategorie');
	});

	it('Wählbar: Ausgabe nur Ausgaben, Einnahme alle, ausgeblendete nie', () => {
		const k = orga().kassaKategorien.map((x) =>
			x.id === 'haus' ? { ...x, aus: true as const } : x
		);
		expect(kassaWaehlbar(k, 'ausgabe').map((x) => x.id)).toEqual([
			'essen',
			'programm',
			'fahrt',
			'sonstiges'
		]);
		expect(kassaWaehlbar(k, 'einnahme').map((x) => x.id)).toContain('beitraege');
		expect(kassaWaehlbar(k, 'einnahme').map((x) => x.id)).not.toContain('haus');
		expect(kassaName(k, 'haus')).toBe('Haus');
	});

	it('Listen prüfen: je Art eine aktive, Benutzte nicht löschen, höchstens 20', () => {
		const o = orga();
		expect(kassaKategorienFehler(o.kassaKategorien, o.buchungen)).toBeUndefined();
		expect(
			kassaKategorienFehler(
				o.kassaKategorien.filter((k) => k.id !== 'programm'),
				o.buchungen
			)
		).toMatch(/ausgeblendet, nicht gelöscht/);
		expect(
			kassaKategorienFehler(
				o.kassaKategorien.filter((k) => k.art === 'ausgabe'),
				[]
			)
		).toMatch(/Einnahmen/);
		const viele = Array.from({ length: 21 }, (_, i) => ({
			id: `k${i}`,
			name: `K ${i}`,
			art: i ? ('ausgabe' as const) : ('einnahme' as const)
		}));
		expect(kassaKategorienFehler(viele, [])).toBe('Höchstens 20 Kategorien.');
		expect(packKategorienFehler([])).toMatch(/Mindestens/);
		expect(packKategorienFehler(['A', 'a'])).toMatch(/gibt es schon/);
	});

	it('Packliste gruppieren: Reihenfolge der Kategorien, Unbekanntes unter Sonstiges', () => {
		const p = [
			{ id: '1', text: 'Hut', kategorie: 'Kleidung' },
			{ id: '2', text: 'Kompass', kategorie: 'Weg' },
			{ id: '3', text: 'Seife', kategorie: 'Waschen' }
		];
		expect(packGruppen(p, ['Waschen', 'Kleidung']).map((g) => g.k)).toEqual([
			'Waschen',
			'Kleidung',
			'Sonstiges'
		]);
		expect(packGruppen(p, ['Sonstiges', 'Kleidung'])[0].p.map((x) => x.text)).toEqual([
			'Kompass',
			'Seife'
		]);
		expect(istDaheimKategorie('Bitte zu Hause lassen')).toBe(true);
		expect(istDaheimKategorie('Bleibt daheim')).toBe(true);
		expect(istDaheimKategorie('Kleidung')).toBe(false);
	});
});
