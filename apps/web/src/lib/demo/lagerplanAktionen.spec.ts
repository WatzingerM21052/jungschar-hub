import { beforeEach, describe, expect, it } from 'vitest';
import { lagerPruefen, zeitenAm, type LagerPunkt } from './lagerplan';
import {
	darfLagerPlanen,
	darfLagerSehen,
	lagerAktionen,
	lagerBlockLeeren,
	lagerBlockSetzen,
	lagerRahmen,
	lagerSammlung,
	lagerTagTitelSetzen,
	lagerZeitenSetzen,
	werName
} from './lagerplanAktionen.svelte';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/*
 * Lagerprogramm ändern (Block E1, 19.12.): nur Jungschar-Leitung mit
 * „planen“, alles mit Rückgängig, Zeiten nur in der richtigen Reihenfolge.
 */
const LAGER = 'lager-2027';
const plan = () => demo.lagerplaene[LAGER];
const frei: LagerPunkt = {
	frei: {
		titel: '  Schnitzeljagd ',
		text: '',
		minuten: 90,
		ort: 'draussen',
		tempo: 'bewegt',
		material: ['Kreide', 'kreide ', 'Kreide', '']
	}
};

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
});

describe('Rechte', () => {
	it('Leitung darf planen, Familien und Jugendliche nicht', () => {
		expect(darfLagerPlanen()).toBe(true);
		anmelden('eltern');
		expect(darfLagerSehen()).toBe(false);
		expect(lagerBlockSetzen(LAGER, 4, 'vormittag', { punkt: frei, wer: [] })).toBeNull();
		anmelden('jugend');
		expect(lagerTagTitelSetzen(LAGER, 0, 'X')).toBeNull();
	});

	it('Leitung ohne Recht „planen“ sieht, ändert aber nichts', () => {
		demo.personen.find((p) => p.id === demo.ichId)!.eingeschraenkt = ['planen'];
		expect(darfLagerSehen()).toBe(true);
		expect(darfLagerPlanen()).toBe(false);
		expect(lagerBlockLeeren(LAGER, 0, 'vormittag')).toBeNull();
		expect(plan().tage[0].bloecke.vormittag.punkt).toBeDefined();
	});

	it('die reine Minis-Leitung sieht kein Lagerprogramm', () => {
		demo.ichId = 'p-markus';
		expect(darfLagerSehen()).toBe(false);
		expect(darfLagerPlanen()).toBe(false);
	});
});

describe('Blöcke', () => {
	it('setzt einen eigenen Punkt sauber und holt mit Rückgängig den alten Stand', () => {
		const umkehr = lagerBlockSetzen(LAGER, 4, 'vormittag', {
			punkt: frei,
			wer: ['p-katrin', 'p-katrin']
		});
		expect(umkehr).toBeTypeOf('function');
		const b = plan().tage[4].bloecke.vormittag;
		expect(b.punkt).toEqual({
			frei: {
				titel: 'Schnitzeljagd',
				text: '',
				minuten: 90,
				ort: 'draussen',
				tempo: 'bewegt',
				material: ['Kreide', 'kreide']
			}
		});
		expect(b.wer).toEqual(['p-katrin']);
		umkehr!();
		expect(plan().tage[4].bloecke.vormittag).toEqual({ wer: [] });
	});

	it('lässt ohne Programm keinen Plan B stehen', () => {
		lagerBlockSetzen(LAGER, 4, 'abend', { planB: frei, wer: [] });
		expect(plan().tage[4].bloecke.abend.planB).toBeUndefined();
	});

	it('leert einen Block samt Plan B, Rückgängig stellt ihn wieder her', () => {
		const vorher = JSON.parse(JSON.stringify(plan().tage[0].bloecke.abend));
		const umkehr = lagerBlockLeeren(LAGER, 0, 'abend');
		expect(plan().tage[0].bloecke.abend).toEqual({ wer: [] });
		umkehr!();
		expect(plan().tage[0].bloecke.abend).toEqual(vorher);
	});

	it('lehnt einen eigenen Punkt ohne Titel ab (Block bleibt leer)', () => {
		lagerBlockSetzen(LAGER, 4, 'vormittag', {
			punkt: { frei: { ...('frei' in frei ? frei.frei : ({} as never)), titel: '  ' } },
			wer: []
		});
		expect(plan().tage[4].bloecke.vormittag.punkt).toBeUndefined();
	});
});

describe('Zeiten', () => {
	it('ändert das Gerüst für alle Tage, Abweichungen bleiben', () => {
		const neu = { ...plan().geruest, wecken: '07:00' };
		const umkehr = lagerZeitenSetzen(LAGER, neu, null);
		expect(plan().geruest.wecken).toBe('07:00');
		expect(zeitenAm(plan(), plan().tage[0]).wecken).toBe('08:00');
		umkehr!();
		expect(plan().geruest.wecken).toBe('07:30');
	});

	it('weicht für einen Tag ab und fällt zurück, wenn es dem Gerüst gleicht', () => {
		lagerZeitenSetzen(LAGER, { ...plan().geruest, nachtruhe: '22:00' }, 4);
		expect(plan().tage[4].zeiten).toEqual({ nachtruhe: '22:00' });
		lagerZeitenSetzen(LAGER, { ...plan().geruest }, 4);
		expect(plan().tage[4].zeiten).toBeUndefined();
	});

	it('lehnt Zeiten außer der Reihe ab', () => {
		expect(lagerZeitenSetzen(LAGER, { ...plan().geruest, mittag: '07:00' }, null)).toBeNull();
		expect(lagerZeitenSetzen(LAGER, { ...plan().geruest, mittag: '25:00' }, 2)).toBeNull();
	});

	it('setzt und entfernt einen Tagestitel', () => {
		const umkehr = lagerTagTitelSetzen(LAGER, 4, ' Spieletag ');
		expect(plan().tage[4].titel).toBe('Spieletag');
		umkehr!();
		expect(plan().tage[4].titel).toBeUndefined();
	});
});

describe('Rund um den Plan', () => {
	it('kennt das Lager mit Alter und prüft den Startplan ohne Hinweise', () => {
		expect(lagerAktionen().map((a) => a.id)).toEqual([LAGER]);
		expect(lagerRahmen(LAGER)).toEqual({ alterVon: 8, alterBis: 13 });
		expect(lagerPruefen(plan(), lagerRahmen(LAGER), lagerSammlung())).toEqual([]);
	});

	it('zeigt entfernte Personen ohne Absturz', () => {
		expect(werName('p-katrin')).toBe('Katrin');
		expect(werName('p-weg')).toBe('nicht mehr im Team');
	});

	it('meldet eine gelöschte Idee aus der Ideenkiste als fehlend', () => {
		const p = plan().tage[0].bloecke.abend.punkt!;
		const id = 'idee' in p ? p.idee.id : '';
		demo.gruppenstunden = demo.gruppenstunden.filter((g) => g.id !== id);
		const h = lagerPruefen(plan(), lagerRahmen(LAGER), lagerSammlung());
		expect(h.some((x) => x.art === 'fehlt' && x.tag === 0 && x.block === 'abend')).toBe(true);
	});
});
