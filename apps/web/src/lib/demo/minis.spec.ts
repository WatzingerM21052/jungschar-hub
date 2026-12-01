import { describe, expect, it } from 'vitest';
import {
	darfUebernehmen,
	dientBei,
	gottesdiensteDerWoche,
	tagPlus,
	wochenEnde,
	type Dienstwoche
} from '../minis/dienstwochen';
import {
	gottesdiensteAus,
	lokalIso,
	minisAus,
	naechsteDienstwoche,
	naechsterDienst,
	PLAN_AB,
	startDienstwochen,
	startMinisMerkmale,
	startVertretungen,
	startZeitraeume,
	vertretungKommend,
	wocheOffen,
	wochenDerMinis,
	wochenZeitraum
} from './minis';
import { termine } from './termine';
import { startKinder, startKonten } from './verwaltung';

// Rework P9a (Spez. §2): Minis sind Kinder, der Plan kommt aus `vorschlag()`.

const minis = minisAus(startKinder, startMinisMerkmale);
const gottesdienste = gottesdiensteAus(termine);
const fix = minis.filter((m) => !m.inVorbereitung);
const name = (id: string) => minis.find((m) => m.id === id)?.name;

/** Alle Demo-Stichtage des Prüffensters, 13.10. bis 12.12.2026. */
const stichtage: string[] = [];
for (let tag = '2026-10-13'; tag <= '2026-12-12'; tag = tagPlus(tag, 1)) stichtage.push(tag);

/**
 * Hat der Mini eine kommende Dienstwoche: eine veröffentlichte Woche (nicht
 * für alle), in der er eingeteilt ist und die einen Gottesdienst nach dem
 * Stichtag hat. Nach dem Stichtag (nicht am Stichtag), weil die E2E-Tests mit
 * der echten Uhrzeit laufen und ein Gottesdienst am Vormittag schon vorbei
 * sein kann.
 */
const kommendeWoche = (id: string, heute: string) =>
	startDienstwochen.some(
		(w) =>
			w.veroeffentlicht &&
			!w.alle &&
			w.minis.includes(id) &&
			gottesdiensteDerWoche(gottesdienste, w.beginn).some((g) => g.start.slice(0, 10) > heute)
	);

describe('Minis als Kinder (E-P9a-3)', () => {
	it('15 fixe Minis, 2 in Vorbereitung, mindestens 3 Oberminis', () => {
		expect(minis).toHaveLength(17);
		expect(fix).toHaveLength(15);
		expect(minis.filter((m) => m.inVorbereitung).map((m) => m.id)).toEqual([
			'k-amelie',
			'k-rafael'
		]);
		expect(minis.filter((m) => m.obermini).length).toBeGreaterThanOrEqual(3);
		// Die bisherigen Minis sind dabei, mit ihrer Kind-ID.
		for (const id of ['k-jonas', 'k-sophie', 'k-elias', 'k-hannah'])
			expect(minis.some((m) => m.id === id)).toBe(true);
	});

	it('Geschwister über das gemeinsame Eltern-Konto, Elias ohne Familie', () => {
		const koller = minis.filter((m) => m.familie === 'k-familie-kofler').map((m) => m.id);
		expect(koller).toEqual(['k-valentin', 'k-magdalena']);
		expect(minis.find((m) => m.id === 'k-elias')?.familie).toBeUndefined();
		// Außer den Koflers teilt sich kein Mini eine Familie.
		const familien = minis.flatMap((m) => (m.familie ? [m.familie] : []));
		expect(familien.length - new Set(familien).size).toBe(1);
	});

	it('gleiche Vornamen mit Nachnamen-Initial', () => {
		expect(name('k-laura-w')).toBe('Laura W.');
		expect(name('k-laura-l')).toBe('Laura L.');
		expect(name('k-jonas')).toBe('Jonas');
	});

	it('jedes neue Mini-Kind hat ein Eltern-Konto, ist minderjährig und hat alles bestätigt', () => {
		const kontoIds = new Set(startKonten.map((k) => k.id));
		for (const m of minis) {
			const kind = startKinder.find((k) => k.id === m.id)!;
			if (['k-jonas', 'k-sophie', 'k-elias', 'k-hannah'].includes(kind.id)) continue;
			expect(
				kind.eltern.every((id) => kontoIds.has(id)),
				kind.id
			).toBe(true);
			expect(kind.eltern).toHaveLength(1);
			expect(kind.geburtsdatum! > '2008-12-12', kind.id).toBe(true);
			expect(kind.einwilligung.gesundheit?.am, kind.id).toBe('2026-09-01');
		}
	});

	it('nur aktive Kinder der Gruppe Minis', () => {
		const kinder = structuredClone(startKinder);
		kinder.find((k) => k.id === 'k-theo')!.status = 'gesperrt';
		expect(minisAus(kinder, startMinisMerkmale).some((m) => m.id === 'k-theo')).toBe(false);
	});

	it('P9f2b §3.3: mit `heute` ohne Ausgeschiedene ab ihrem Tag, Namen bleiben gleich', () => {
		const merkmale = {
			...startMinisMerkmale,
			'k-elias': { ausgeschieden: { am: '2026-03-01', gemeldetVon: 'familie' as const } }
		};
		const ids = (heute?: string) => minisAus(startKinder, merkmale, {}, heute).map((m) => m.id);
		expect(ids('2026-03-01')).not.toContain('k-elias');
		expect(ids('2026-02-28')).toContain('k-elias');
		expect(ids()).toContain('k-elias');
		// Namen über alle Minis berechnet: Wer aufhört, ändert die Namen der anderen nicht.
		const name = (heute?: string) =>
			new Map(minisAus(startKinder, merkmale, {}, heute).map((m) => [m.id, m.name]));
		for (const [id, n] of name('2026-03-01')) expect(name().get(id)).toBe(n);
	});
});

describe('Gottesdienste aus dem Kalender (E-P9a-4)', () => {
	it('nur Termine mit Merkmal, geordnet, Feiertage markiert', () => {
		expect(gottesdienste.every((g) => termine.find((t) => t.id === g.id)?.gottesdienst)).toBe(true);
		expect(gottesdienste.map((g) => g.start)).toEqual(
			[...gottesdienste.map((g) => g.start)].sort()
		);
		const feiertage = gottesdienste.filter((g) => g.feiertag).map((g) => g.id);
		for (const id of ['m-1101', 'm-1102', 'm-1208', 'm-1224', 'm-1225', 'm-1226'])
			expect(feiertage).toContain(id);
		// Kein Titelvergleich: Die Mini-Probe ist kein Gottesdienst.
		expect(gottesdienste.some((g) => g.id === 'm-1017')).toBe(false);
	});

	it('abgesagte fallen weg', () => {
		expect(gottesdiensteAus(termine, ['m-1115']).some((g) => g.id === 'm-1115')).toBe(false);
	});

	it('jede Woche des Plans hat Gottesdienste, bis in den Jänner', () => {
		// Die vergangenen Ausgaben (P9c) liegen vor dem Kalender der Testversion.
		for (const w of startDienstwochen.filter((x) => x.beginn >= PLAN_AB))
			expect(gottesdiensteDerWoche(gottesdienste, w.beginn).length, w.beginn).toBeGreaterThan(0);
		expect(gottesdienste.at(-1)!.start > '2027-01-09').toBe(true);
	});
});

describe('Start-Plan', () => {
	// P9c: Davor liegen 27 Wochen der vergangenen Ausgaben (April bis Oktober).
	const aktuell = startDienstwochen.filter((w) => w.beginn >= PLAN_AB);

	it('13 veröffentlichte Wochen ab dem 11.10.2026, Weihnachten für alle', () => {
		expect(startDienstwochen).toHaveLength(13 + 27);
		expect(aktuell).toHaveLength(13);
		expect(aktuell[0].beginn).toBe(PLAN_AB);
		expect(startDienstwochen[0].beginn).toBe('2026-04-05');
		expect(startDienstwochen.every((w) => w.veroeffentlicht)).toBe(true);
		const alle = startDienstwochen.filter((w) => w.alle);
		expect(alle.map((w) => w.beginn)).toEqual(['2026-12-20']);
		expect(alle[0].minis).toEqual([]);
	});

	it('drei feste Teams wechseln sich ab, jedes mit Obermini, Geschwister zusammen', () => {
		const wochen = aktuell.filter((w) => !w.alle);
		const teams = wochen.slice(0, 3).map((w) => w.minis.join());
		expect(new Set(teams).size).toBe(3);
		wochen.forEach((w, n) => expect(w.minis.join(), w.beginn).toBe(teams[n % 3]));
		for (const w of wochen) {
			const fixe = w.minis.filter((id) => fix.some((m) => m.id === id));
			expect(fixe, w.beginn).toHaveLength(5);
			expect(
				w.minis.some((id) => minis.find((m) => m.id === id)?.obermini),
				w.beginn
			).toBe(true);
			expect(w.minis.includes('k-valentin')).toBe(w.minis.includes('k-magdalena'));
		}
		// Die beiden in Vorbereitung laufen in verschiedenen Teams mit.
		const mitNeuen = wochen
			.slice(0, 3)
			.filter((w) => w.minis.some((id) => ['k-amelie', 'k-rafael'].includes(id)));
		expect(mitNeuen).toHaveLength(2);
	});
});

describe('Invariante für jeden Stichtag 13.10.–12.12. (Spez. §2)', () => {
	const woche = (id: string) => startDienstwochen.find((w) => w.id === id)!;
	const gd = (id: string) => gottesdienste.find((g) => g.id === id)!;
	const offen = startVertretungen.filter((v) => !v.uebernimmt);
	const wartet = startVertretungen.filter((v) => v.uebernimmt && !v.bestaetigt);

	it.each(stichtage)('%s: Jonas und Sophie haben eine kommende Dienstwoche', (heute) => {
		expect(kommendeWoche('k-jonas', heute)).toBe(true);
		expect(kommendeWoche('k-sophie', heute)).toBe(true);
		// Spätester Zeitpunkt des Tages: Auch dann gibt es noch etwas Kommendes.
		const jetzt = `${heute}T23:59`;
		expect(naechsteDienstwoche(startDienstwochen, ['k-jonas'], gottesdienste, jetzt)).toBeDefined();
		expect(
			naechsterDienst({
				wochen: startDienstwochen,
				gottesdienste,
				vertretungen: startVertretungen,
				miniIds: ['k-sophie'],
				jetzt
			})
		).toBeDefined();
	});

	it.each(stichtage)('%s: offene Vertretung, die Jonas übernehmen darf', (heute) => {
		const passend = offen.filter((v) => {
			const g = gd(v.gottesdienstId);
			return (
				g.start.slice(0, 10) > heute &&
				v.von !== 'k-jonas' &&
				v.von !== 'k-sophie' &&
				darfUebernehmen({
					vertretung: v,
					miniId: 'k-jonas',
					woche: woche(v.dienstwocheId),
					gottesdienst: g,
					vertretungen: startVertretungen,
					zeitraeume: startZeitraeume
				})
			);
		});
		expect(passend.length).toBeGreaterThan(0);
	});

	it.each(stichtage)('%s: eine Vertretung wartet auf Bestätigung', (heute) => {
		expect(wartet.some((v) => gd(v.gottesdienstId).start.slice(0, 10) > heute)).toBe(true);
	});

	it('Zeitraum für Jonas nach dem 12.12.', () => {
		expect(startZeitraeume.some((z) => z.miniId === 'k-jonas' && z.von > '2026-12-12')).toBe(true);
	});
});

describe('Start-Vertretungen sind stimmig', () => {
	it('wer nicht kann, ist in der Woche eingeteilt; wer übernimmt, nicht', () => {
		for (const v of startVertretungen) {
			const w = startDienstwochen.find((x) => x.id === v.dienstwocheId)!;
			expect(w.minis).toContain(v.von);
			expect(gottesdiensteDerWoche(gottesdienste, w.beginn).map((g) => g.id)).toContain(
				v.gottesdienstId
			);
			if (v.uebernimmt) expect(w.minis).not.toContain(v.uebernimmt);
		}
	});

	it('noch nichts bestätigt: dientBei zeigt die Woche unverändert', () => {
		for (const v of startVertretungen) {
			const w = startDienstwochen.find((x) => x.id === v.dienstwocheId)!;
			expect(dientBei(w, v.gottesdienstId, startVertretungen)).toEqual(w.minis);
		}
	});

	it('der Zeitraum von Jonas trifft keine eigene Woche (keine Ersatz-Meldung)', () => {
		const z = startZeitraeume[0];
		const eigene = startDienstwochen.filter((w) => w.minis.includes('k-jonas'));
		for (const w of eigene) expect(z.bis < w.beginn || z.von > wochenEnde(w.beginn)).toBe(true);
	});
});

describe('Hilfen für die Ansicht', () => {
	const w = (beginn: string, ids: string[], extra: Partial<Dienstwoche> = {}): Dienstwoche => ({
		id: `dw-${beginn}`,
		beginn,
		minis: ids,
		veroeffentlicht: true,
		...extra
	});
	const wochen = [
		w('2026-11-15', ['k-jonas']),
		w('2026-11-01', ['k-jonas']),
		w('2026-11-08', ['k-sophie']),
		w('2026-11-22', ['k-jonas'], { veroeffentlicht: false }),
		w('2026-12-20', [], { alle: true })
	];

	it('wochenDerMinis: eigene veröffentlichte und Wochen für alle, geordnet', () => {
		expect(wochenDerMinis(wochen, ['k-jonas']).map((x) => x.beginn)).toEqual([
			'2026-11-01',
			'2026-11-15',
			'2026-12-20'
		]);
	});

	it('wocheOffen / naechsteDienstwoche: eine Regel, solange ein Gottesdienst noch nicht begonnen hat', () => {
		const gds = gottesdiensteAus(termine);
		const n = (jetzt: string) => naechsteDienstwoche(wochen, ['k-jonas'], gds, jetzt)?.beginn;
		// Woche 1.11.: Allerheiligen 1.11. 14:00 und Allerseelen 2.11. 18:30.
		expect(n('2026-11-02T18:00')).toBe('2026-11-01');
		expect(n('2026-11-02T18:30')).toBe('2026-11-15');
		expect(wocheOffen(wochen[1], gds, '2026-11-03T08:00')).toBe(false);
		// Abgesagte fehlen in den Gottesdiensten: Die Woche ist dann früher vorbei.
		const ohneAllerseelen = gottesdiensteAus(termine, ['m-1102']);
		expect(wocheOffen(wochen[1], ohneAllerseelen, '2026-11-01T15:00')).toBe(false);
		expect(n('2026-11-22T08:00')).toBeUndefined();
		expect(vertretungKommend({ gottesdienstId: 'm-1115' }, gds, '2026-11-15T09:29')).toBe(true);
		expect(vertretungKommend({ gottesdienstId: 'm-1115' }, gds, '2026-11-15T09:30')).toBe(false);
		expect(vertretungKommend({ gottesdienstId: 'weg' }, gds, '2026-11-01T00:00')).toBe(false);
	});

	it('naechsterDienst: bis zum Beginn, bestätigte Vertretungen zählen mit', () => {
		const gds = gottesdiensteAus(termine);
		const basis = { wochen, gottesdienste: gds, vertretungen: [], jetzt: '2026-11-15T08:00' };
		expect(naechsterDienst({ ...basis, miniIds: ['k-jonas'] })?.gottesdienst.id).toBe('m-1115');
		const vertretung = {
			id: 'v',
			dienstwocheId: 'dw-2026-11-15',
			gottesdienstId: 'm-1115',
			von: 'k-jonas',
			uebernimmt: 'k-sophie',
			bestaetigt: true
		};
		const mit = { ...basis, vertretungen: [vertretung] };
		expect(naechsterDienst({ ...mit, miniIds: ['k-jonas'] })?.gottesdienst.id).toBe('m-1118');
		expect(naechsterDienst({ ...mit, miniIds: ['k-sophie'] })).toMatchObject({
			mini: 'k-sophie',
			gottesdienst: { id: 'm-1115' }
		});
	});

	it('wochenZeitraum: Sonntag bis Samstag wie am Papierplan', () => {
		expect(wochenZeitraum('2026-11-29')).toBe('29.11. – 5.12.');
	});

	it('lokalIso: lokale Zeit ohne Zeitzone, vergleichbar mit Kalenderzeiten', () => {
		expect(lokalIso(new Date(2026, 10, 15, 9, 5))).toBe('2026-11-15T09:05');
	});
});
