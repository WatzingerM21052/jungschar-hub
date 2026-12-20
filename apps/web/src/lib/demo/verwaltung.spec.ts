import { describe, expect, it } from 'vitest';
import { fotoSeiteUebernehmen } from '../verwaltung/fotos';

/**
 * Foto-Seite der Eltern nach der Übernahme (Design-Runde D2): „Fotos ja“ wird
 * eine Zustimmung; Ben und Max hatten die Erlaubnis „Fotos: nein“ und haben keine Fotos.
 */
/** Übernahme „Fotos ja“; die Testdaten-Anmerkung (falls eine) kommt vom Kind selbst. */
const startFotos = (id: string) =>
	fotoSeiteUebernehmen(
		{ am: '2026-09-01' },
		{
			erlaubnisNein: id === 'k-ben' || id === 'k-max',
			anmerkung: startKinder.find((k) => k.id === id)?.einwilligung.fotoSeiten?.eltern?.anmerkung
		}
	);
import { jahreswechselVorschlaege, wechselUeberfaellig } from '../verwaltung/gruppen';
import { loeschFrist, loeschanfrageUeberfaellig } from '../verwaltung/loeschen';
import {
	startKinder,
	startKonten,
	startLoeschanfragen,
	startPersonen,
	startVerwaltungsgruppen,
	startWartend,
	startWechsel
} from './verwaltung';

describe('Startdaten der Verwaltung', () => {
	it('hat für jede Stufe eine Person, Johanna ist Ursprungs-Admin', () => {
		const person = (id: string) => startPersonen.find((p) => p.id === id)!;
		expect(person('p-katrin')).toMatchObject({ name: 'Katrin', stufe: 'gl' });
		expect(person('p-maria')).toMatchObject({ name: 'Maria', stufe: 'gl' });
		expect(person('p-theresa')).toMatchObject({
			name: 'Theresa',
			stufe: 'verantwortlich'
		});
		expect(person('p-johanna')).toMatchObject({ name: 'Johanna', stufe: 'admin', ursprung: true });
	});

	it('übernimmt Füchse, Wichtel und Adler mit Leitung, Adler ohne Kinder', () => {
		expect(startVerwaltungsgruppen.map((g) => [g.id, g.name, g.leitung])).toEqual([
			['fuechse', 'Füchse', ['p-katrin', 'p-michael']],
			['wichtel', 'Wichtel', ['p-sarah', 'p-lukas']],
			['adler', 'Adler', ['p-maria']]
		]);
		expect(startKinder.some((k) => k.gruppen.includes('adler'))).toBe(false);
	});

	it('Felix Moser ist am 2026-10-18 elf und damit Jahreswechsel-Kandidat für Adler', () => {
		const felix = startKinder.find((k) => k.id === 'k-felix')!;
		expect(felix.geburtsdatum).toBe('2015-05-20');
		const vorschlaege = jahreswechselVorschlaege(
			startKinder,
			startVerwaltungsgruppen,
			'fuechse',
			'2026-10-18'
		);
		expect(vorschlaege).toHaveLength(1);
		expect(vorschlaege[0].kind.id).toBe('k-felix');
		expect(vorschlaege[0].alter).toBe(11);
		expect(vorschlaege[0].ziel?.id).toBe('adler');
	});

	it('die Wechselanfrage für Ida ist am 2026-10-18 überfällig', () => {
		expect(wechselUeberfaellig(startWechsel[0], '2026-10-18')).toBe(true);
	});

	it('Mia Hofer wartet auf die GL der Füchse', () => {
		expect(startWartend).toEqual([
			{
				id: 'w-mia',
				gruppeId: 'fuechse',
				vorname: 'Mia',
				nachname: 'Hofer',
				geburtsdatum: '2017-06-02',
				elternName: 'Karin Hofer',
				elternKontoId: 'k-familie-hofer',
				datum: '2026-10-10'
			}
		]);
	});

	/**
	 * `demoStichtag` liefert zwischen Oktober und Dezember 2026 das echte Datum,
	 * danach einen Tag im Kreis ab `'2026-10-13'` (nie davor). Diese Seeds
	 * müssen für jeden dieser Stichtage stimmen, nicht nur für das heutige
	 * Datum der Session; der früheste ist der strengste.
	 */
	it('die Seeds stimmen auch am Rückfall-Stichtag 2026-10-13', () => {
		const stichtag = '2026-10-13';
		expect(wechselUeberfaellig(startWechsel[0], stichtag)).toBe(true);
		expect(startWartend[0].datum <= stichtag).toBe(true);
		const felix = startKinder.find((k) => k.id === 'k-felix')!;
		const vorschlaege = jahreswechselVorschlaege(
			startKinder,
			startVerwaltungsgruppen,
			'fuechse',
			stichtag
		);
		expect(vorschlaege).toHaveLength(1);
		expect(vorschlaege[0].kind.id).toBe(felix.id);
		expect(vorschlaege[0].alter).toBe(11);
		expect(vorschlaege[0].ziel?.id).toBe('adler');
	});

	it('übernimmt alle 15 Kinder mit ihrer Gruppe, dazu Sophie und Elias, alle aktiv', () => {
		// Paket 5b Task 1: Noah (Wichtel, ohne Eltern-Konto) kommt dazu: 16 → 17,
		// die Jungschar-Gruppen (Füchse/Wichtel) 14 → 15. Paket 5b Task 4: Paul
		// (ohne Gruppe) und Hannah (Mini) kommen dazu: 17 → 19; keiner von
		// beiden gehört zu Füchse/Wichtel, die 15 bleibt unverändert. P9a: 13
		// neue Minis (nur Gruppe Minis) kommen dazu: 19 → 32, die 15 bleibt.
		expect(startKinder).toHaveLength(32);
		expect(
			startKinder.filter((k) => k.gruppen.includes('fuechse') || k.gruppen.includes('wichtel'))
		).toHaveLength(15);
		expect(startKinder.find((k) => k.id === 'k-anna-k')).toMatchObject({
			vorname: 'Anna',
			nachname: 'Kraml',
			gruppen: ['fuechse'],
			status: 'aktiv'
		});
		expect(startKinder.find((k) => k.id === 'k-ida')?.gruppen).toEqual(['wichtel']);
		expect(startKinder.every((k) => k.status === 'aktiv')).toBe(true);
	});

	it('Konten der Familien, Jugendlichen und Mitglieder', () => {
		expect(startKonten).toEqual([
			{ id: 'k-familie-berger', name: 'Familie Berger', art: 'eltern' },
			{ id: 'k-sophie', name: 'Sophie', art: 'jugend' },
			{ id: 'k-familie-mayr', name: 'Familie Mayr', art: 'eltern' },
			{ id: 'k-elias', name: 'Elias', art: 'mitglied' },
			{ id: 'k-familie-hofer', name: 'Familie Hofer', art: 'eltern' },
			{ id: 'k-familie-eder', name: 'Familie Eder', art: 'eltern' },
			// Paket 5b Task 4: Eltern von Paul und Hannah.
			{ id: 'k-familie-wagner', name: 'Familie Wagner', art: 'eltern' },
			{ id: 'k-familie-leitner', name: 'Familie Leitner', art: 'eltern' },
			// Paket 5c: mehr Kinder mit Eltern-Konto (ohne Knopf in der Test-Anmeldung).
			// GL zugleich Elternteil: Familie Huber ist dasselbe Benutzerkonto wie Katrin.
			{ id: 'k-familie-huber', name: 'Familie Huber', art: 'eltern', personId: 'p-katrin' },
			{ id: 'k-familie-pichler', name: 'Familie Pichler', art: 'eltern' },
			{ id: 'k-familie-moser', name: 'Familie Moser', art: 'eltern' },
			{ id: 'k-familie-gruber', name: 'Familie Gruber', art: 'eltern' },
			{ id: 'k-familie-lang', name: 'Familie Lang', art: 'eltern' },
			// P9a: Eltern-Konten der neuen Minis, Familie Kofler hat zwei Minis.
			...[
				'Kofler',
				'Ebner',
				'Holzer',
				'Wallner',
				'Haas',
				'Auer',
				'Riedl',
				'Seidl',
				'Wimmer',
				'Lechner',
				'Strasser',
				'Brandl'
			].map((n) => ({ id: `k-familie-${n.toLowerCase()}`, name: `Familie ${n}`, art: 'eltern' }))
		]);
	});

	it('Paket 5c: mindestens die Hälfte der aktiven Kinder je Gruppe hat ein Eltern-Konto', () => {
		const kontoIds = new Set(startKonten.map((k) => k.id));
		for (const g of startVerwaltungsgruppen) {
			const aktiv = startKinder.filter((k) => k.gruppen.includes(g.id) && k.status === 'aktiv');
			const mitKonto = aktiv.filter((k) => k.eltern.length > 0);
			expect(mitKonto.length * 2, g.id).toBeGreaterThanOrEqual(aktiv.length);
			// Jedes verbundene Konto gibt es wirklich und ist ein Eltern-Konto.
			for (const k of mitKonto)
				for (const id of k.eltern) {
					expect(kontoIds.has(id), id).toBe(true);
					expect(startKonten.find((x) => x.id === id)?.art).toBe('eltern');
				}
		}
		// Noah bleibt ohne Eltern-Konto, Anna (Papier-Tests) ebenso.
		const kind = (id: string) => startKinder.find((k) => k.id === id)!;
		expect(kind('k-noah').eltern).toEqual([]);
		expect(kind('k-noah').ohneElternKonto).toBeDefined();
		expect(kind('k-anna').eltern).toEqual([]);
		// Die neuen Kinder bringen eine Einwilligung vor dem 13.10. mit.
		for (const id of ['k-ben', 'k-emma', 'k-felix', 'k-ida', 'k-nora']) {
			expect(kind(id).eltern).toHaveLength(1);
			expect(kind(id).einwilligung.datenschutz! < '2026-10-13').toBe(true);
		}
	});

	it('Lena und Jonas gehören zur Familie Berger, Jonas ist auch Mini', () => {
		const kind = (id: string) => startKinder.find((k) => k.id === id)!;
		expect(kind('k-lena')).toMatchObject({ eltern: ['k-familie-berger'], gruppen: ['fuechse'] });
		expect(kind('k-lena').einwilligung).toEqual({
			datenschutz: '2026-09-10',
			gesundheit: { am: '2026-09-10' },
			fotoSeiten: { eltern: fotoSeiteUebernehmen({ am: '2026-09-10' }) }
		});
		expect(kind('k-jonas')).toMatchObject({
			eltern: ['k-familie-berger'],
			gruppen: ['fuechse', 'minis']
		});
		// Nur die Datenschutzinfo: Notfallkarte „nicht ausgefüllt“.
		expect(kind('k-jonas').einwilligung).toEqual({ datenschutz: '2026-09-10' });
		// Follow-up B: ohne Einwilligung in Gesundheitsdaten bleibt die Notfallkarte leer,
		// nicht nur unsichtbar.
		expect(kind('k-jonas').notfall).toEqual({ kontakte: [], allergene: [] });
	});

	it('Sophie (15) und Elias (19) haben ein eigenes Konto und sind Minis', () => {
		const sophie = startKinder.find((k) => k.id === 'k-sophie')!;
		expect(sophie).toMatchObject({
			vorname: 'Sophie',
			nachname: 'Mayr',
			gruppen: ['minis'],
			geburtsdatum: '2011-04-02',
			eltern: ['k-familie-mayr'],
			selbst: 'k-sophie',
			sichtbarFuerEltern: 'alles'
		});
		expect(sophie.einwilligung).toMatchObject({
			datenschutz: expect.any(String),
			gesundheit: { am: expect.any(String) },
			fotoSeiten: {
				eltern: { herkunft: 'app', zugestimmt: true },
				selbst: { herkunft: 'app', zugestimmt: true }
			}
		});
		const elias = startKinder.find((k) => k.id === 'k-elias')!;
		expect(elias).toMatchObject({
			vorname: 'Elias',
			nachname: 'Pichler',
			gruppen: ['minis'],
			geburtsdatum: '2007-02-11',
			eltern: [],
			selbst: 'k-elias'
		});
		// Follow-up B: Elias entscheidet ab 18 allein, auch über Fotos von sich selbst.
		expect(elias.einwilligung).toMatchObject({
			datenschutz: expect.any(String),
			gesundheit: { am: expect.any(String) },
			fotoSeiten: {
				eltern: { herkunft: 'app', zugestimmt: true },
				selbst: { herkunft: 'app', zugestimmt: true }
			}
		});
	});

	// Paket 5d: Elias (volljähriges Mitglied) hält seine Eltern freiwillig
	// informiert. Dasselbe Konto wie Emmas Eltern (Familie Pichler, Geschwister,
	// Paket 5c) — ein zweites Konto mit demselben Namen würde `startKonten`
	// duplizieren, darum keine neue Zeile dort und kein geänderter Zähler.
	it('Elias hält Familie Pichler freiwillig informiert (Paket 5d)', () => {
		const elias = startKinder.find((k) => k.id === 'k-elias')!;
		expect(elias.infoEltern).toEqual([
			{
				kontoId: 'k-familie-pichler',
				seit: '2026-09-01',
				sicht: { pass: true, notfallkarte: false },
				anmerkenErlaubt: true,
				anmerkung: { text: 'Bitte bei Ausflügen an die Sonnencreme denken.', am: '2026-09-15' }
			}
		]);
		// Die Kopplung gibt keine Eltern-Rechte: Elias bleibt ohne Eltern.
		expect(elias.eltern).toEqual([]);
		// Familie Pichler bleibt wie bisher Emmas echtes Elternkonto, unverändert.
		expect(startKonten.find((k) => k.id === 'k-familie-pichler')).toEqual({
			id: 'k-familie-pichler',
			name: 'Familie Pichler',
			art: 'eltern'
		});
	});

	it('andere Kinder haben kein Elternkonto, ihre Notfalldaten bleiben gültig', () => {
		// Max (Paket 5a, Task 2: Löschantrag von Familie Eder) hat jetzt auch ein
		// Elternkonto. Noah (Paket 5b Task 1) hat zwar auch kein Elternkonto, aber
		// `einwilligung: {}` (ohne Eltern-Konto, noch nichts bestätigt) statt der
		// sonst schon gültigen Notfalldaten — darum hier ausgenommen. Paul und
		// Hannah (Paket 5b Task 4) haben ebenfalls ein Elternkonto und ebenfalls
		// `einwilligung: {}` — macht zusammen 2 weitere Ausnahmen, Zahl bleibt bei
		// 17 - 6 = 11 (19 Kinder gesamt, 8 Ausnahmen). Paket 5c: Ben, Emma, Felix,
		// Ida und Nora haben jetzt ein Eltern-Konto (gleiche Einwilligung), also
		// 11 - 5 = 6. P9a: Die neuen Minis haben alle ein Eltern-Konto und zählen
		// hier nicht (eigener Test in minis.spec.ts), die 6 bleibt.
		const neu = ['k-ben', 'k-emma', 'k-felix', 'k-ida', 'k-nora'];
		const neueMinis = [
			'k-valentin',
			'k-magdalena',
			'k-theo',
			'k-marie',
			'k-simon',
			'k-katharina',
			'k-moritz',
			'k-julia',
			'k-tobias',
			'k-laura-w',
			'k-laura-l',
			'k-amelie',
			'k-rafael'
		];
		const andere = startKinder.filter(
			(k) =>
				!neueMinis.includes(k.id) &&
				![
					'k-lena',
					'k-jonas',
					'k-sophie',
					'k-elias',
					'k-max',
					'k-noah',
					'k-paul',
					'k-hannah',
					...neu
				].includes(k.id)
		);
		expect(andere).toHaveLength(6);
		for (const k of andere) {
			expect(k.eltern).toEqual([]);
			expect(k.einwilligung).toEqual({
				datenschutz: '2026-09-01',
				gesundheit: { am: '2026-09-01' },
				fotoSeiten: { eltern: startFotos(k.id) }
			});
		}
		for (const id of neu) {
			const k = startKinder.find((x) => x.id === id)!;
			expect(k.eltern).toHaveLength(1);
			expect(k.einwilligung).toEqual({
				datenschutz: '2026-09-01',
				gesundheit: { am: '2026-09-01' },
				fotoSeiten: { eltern: startFotos(k.id) }
			});
		}
	});

	// Paket 5b, Task 1: Noah (Wichtel) ist ohne Eltern-Konto; der Admin (Johanna)
	// hat das eingeschaltet. Noch keine Einwilligung, Erlaubnis oder Abholung.
	it('Noah ist ohne Eltern-Konto, der Admin hat das eingeschaltet', () => {
		const noah = startKinder.find((k) => k.id === 'k-noah')!;
		expect(noah).toMatchObject({
			vorname: 'Noah',
			nachname: 'Steiner',
			geburtsdatum: '2019-05-04',
			gruppen: ['wichtel'],
			status: 'aktiv',
			eltern: [],
			ohneElternKonto: { am: '2026-09-15', vonName: 'Johanna' }
		});
		expect(noah.einwilligung).toEqual({});
		expect(noah.erlaubnisse).toEqual({});
		expect(noah.abholung).toEqual([]);
	});

	it('jede Leitungsperson gibt es auch als Person', () => {
		const ids = startPersonen.map((p) => p.id);
		for (const g of startVerwaltungsgruppen) for (const l of g.leitung) expect(ids).toContain(l);
	});

	it('Anna Kraml hat Stammblatt-Daten wie im Entwurf', () => {
		const anna = startKinder.find((k) => k.id === 'k-anna-k')!;
		expect(anna).toMatchObject({ rufname: 'Anni', geburtsdatum: '2017-03-14', tshirt: '140' });
		expect(anna.erlaubnisse).toMatchObject({ alleinHeim: false, rad: false, privatauto: true });
		expect(anna.notfall.kontakte.map((k) => k.name)).toEqual(['Martin Kraml', 'Eva Kraml']);
		expect(anna.abholung).toHaveLength(2);
		expect(anna.vorschlaege).toHaveLength(1);
	});

	// Jonas hat keine Einwilligung in Gesundheitsdaten: seine Notfallkarte bleibt
	// absichtlich leer (Follow-up B), darum bei den folgenden Prüfungen
	// ausgenommen. Noah (Paket 5b Task 1) hat noch gar keine Notfallkontakte
	// (ohne Eltern-Konto, noch nichts gepflegt), ebenfalls ausgenommen. Paul
	// und Hannah (Paket 5b Task 4) sind eigene Testfälle für Hinweise, noch
	// ohne gepflegte Notfallkontakte, ebenfalls ausgenommen.
	const ohneNotfallkontakte = ['k-jonas', 'k-noah', 'k-paul', 'k-hannah'];

	it('zweiter Notfallkontakt hat einen echten Vornamen, Geschwister denselben', () => {
		for (const k of startKinder.filter((k) => !ohneNotfallkontakte.includes(k.id))) {
			const [vorname] = k.notfall.kontakte[1].name.split(' ');
			expect(vorname).not.toBe(k.notfall.kontakte[1].beziehung);
		}
		const lena = startKinder.find((k) => k.id === 'k-lena')!;
		expect(lena.notfall.kontakte[1].name).toMatch(/^(Thomas|Michael|Andreas|Stefan) Berger$/);
		// Verschiedene Familien haben verschiedene Nummern.
		const nummer = new Map<string, string>();
		for (const k of startKinder.filter((k) => !ohneNotfallkontakte.includes(k.id))) {
			const t = k.notfall.kontakte[1].telefon;
			expect(nummer.get(t) ?? k.nachname).toBe(k.nachname);
			nummer.set(t, k.nachname);
		}
	});

	it('jedes Kind hat zwei Notfallkontakte, Geburtsdatum und Erlaubnisse (außer Jonas: keine Einwilligung, Noah/Paul/Hannah: noch nichts gepflegt)', () => {
		const jonas = startKinder.find((k) => k.id === 'k-jonas')!;
		expect(jonas.notfall.kontakte).toHaveLength(0);
		for (const k of startKinder.filter((k) => !ohneNotfallkontakte.includes(k.id))) {
			expect(k.notfall.kontakte).toHaveLength(2);
			expect(k.geburtsdatum).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(Object.keys(k.erlaubnisse).length).toBeGreaterThan(0);
		}
	});

	// Paket 5a, Task 2: Max (Wichtel) ist mit Familie Eder verbunden, die seit
	// 2026-09-10 eine Löschung beantragt hat.
	it('Max gehört zur Familie Eder, die seine Löschung beantragt hat', () => {
		const max = startKinder.find((k) => k.id === 'k-max')!;
		expect(max).toMatchObject({ vorname: 'Max', nachname: 'Eder', eltern: ['k-familie-eder'] });
		expect(startLoeschanfragen).toEqual([
			{
				id: 'l-max',
				kindId: 'k-max',
				grund: 'eltern',
				vonId: 'k-familie-eder',
				vonName: 'Familie Eder',
				datum: '2026-09-10'
			}
		]);
	});

	it('die Löschanfrage von Max ist an jedem Demo-Stichtag überfällig (ab 13.10. bis 12.12.)', () => {
		expect(loeschanfrageUeberfaellig(startLoeschanfragen[0], '2026-10-13')).toBe(true);
		expect(loeschanfrageUeberfaellig(startLoeschanfragen[0], '2026-12-12')).toBe(true);
		// Gesamt-Review F5: Die Frist liegt vor dem Prüffenster (13.10.–12.12.),
		// „Frist war am 10.10.2026“ gilt also an jedem Demo-Stichtag.
		expect(loeschFrist(startLoeschanfragen[0])).toBe('2026-10-10');
		expect(loeschFrist(startLoeschanfragen[0]) < '2026-10-13').toBe(true);
	});
});
