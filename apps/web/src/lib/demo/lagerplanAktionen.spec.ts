import { beforeEach, describe, expect, it } from 'vitest';
import {
	STANDARD_ABLAUF,
	ablaufAm,
	lagerPruefen,
	zeitfenster,
	type Ablauf,
	type LagerPunkt
} from './lagerplan';
import {
	darfLagerPlanen,
	darfLagerSehen,
	lagerAktionen,
	lagerBlockLeeren,
	lagerBlockSetzen,
	lagerRahmen,
	lagerSammlung,
	lagerAblaufSetzen,
	lagerAblaufZuruecksetzen,
	lagerTagTitelSetzen,
	wegfallendeBloecke,
	werName
} from './lagerplanAktionen.svelte';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/*
 * Lagerprogramm ändern (Block E1, 19.12.): nur Jungschar-Leitung mit
 * „planen“, alles mit Rückgängig, Tagesablauf nur gültig (Zeiten der Reihe nach).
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
		expect(plan().tage[4].bloecke.vormittag).toBeUndefined();
	});

	it('lässt ohne Programm keinen Plan B stehen', () => {
		lagerBlockSetzen(LAGER, 4, 'abend', { planB: frei, wer: [] });
		expect(plan().tage[4].bloecke.abend?.planB).toBeUndefined();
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
		expect(plan().tage[4].bloecke.vormittag?.punkt).toBeUndefined();
	});
});

/** Vorlage mit Jause und viertem Block (Spätnachmittag). */
const mitJause = (): Ablauf => {
	const a = structuredClone(STANDARD_ABLAUF);
	const i = a.findIndex((e) => e.id === 'abendessen');
	a.splice(
		i,
		0,
		{ art: 'fix', id: 'jause', text: 'Jause', zeit: '15:30', minuten: 15, icon: 'utensils' },
		{ art: 'block', id: 'spaet', text: 'Spätnachmittag' }
	);
	return a;
};

describe('Tagesablauf', () => {
	it('ändert die Vorlage für alle Tage ohne eigenen Ablauf, Rückgängig holt sie zurück', () => {
		const umkehr = lagerAblaufSetzen(LAGER, mitJause(), null);
		expect(umkehr).toBeTypeOf('function');
		expect(ablaufAm(plan(), plan().tage[1]).map((e) => e.id)).toContain('spaet');
		// Montag (Anreise) hat einen eigenen Ablauf und bleibt, wie er ist.
		expect(ablaufAm(plan(), plan().tage[0]).map((e) => e.id)).not.toContain('spaet');
		expect(zeitfenster(plan().ablauf, 'nachmittag')).toEqual({
			von: '13:00',
			bis: '15:30',
			minuten: 150
		});
		umkehr!();
		expect(plan().ablauf.map((e) => e.id)).not.toContain('spaet');
	});

	it('neue Blöcke kann man gleich belegen', () => {
		lagerAblaufSetzen(LAGER, mitJause(), null);
		lagerBlockSetzen(LAGER, 4, 'spaet', { punkt: frei, wer: ['p-katrin'] });
		expect(plan().tage[4].bloecke.spaet?.punkt).toBeDefined();
		expect(lagerBlockSetzen(LAGER, 0, 'spaet', { punkt: frei, wer: [] })).toBeNull();
	});

	it('nennt belegte Blöcke, die wegfallen, entfernt sie und Rückgängig holt sie wieder', () => {
		const ohneNachmittag = structuredClone(STANDARD_ABLAUF).filter(
			(e) => e.id !== 'nachmittag' && e.id !== 'mittag'
		);
		const weg = wegfallendeBloecke(LAGER, ohneNachmittag, null);
		// Di, Do und So sind am Nachmittag belegt (Mo und Mi haben eigene Abläufe).
		expect(weg.map((w) => w.tag)).toEqual([1, 3, 6]);
		const vorher = JSON.parse(JSON.stringify(plan()));
		const umkehr = lagerAblaufSetzen(LAGER, ohneNachmittag, null);
		expect(plan().tage[1].bloecke.nachmittag).toBeUndefined();
		umkehr!();
		expect(JSON.parse(JSON.stringify(plan()))).toEqual(vorher);
	});

	it('gibt einem Tag einen eigenen Ablauf und setzt ihn wieder auf die Vorlage zurück', () => {
		lagerAblaufSetzen(LAGER, mitJause(), 4);
		expect(plan().tage[4].ablauf?.map((e) => e.id)).toContain('jause');
		expect(plan().ablauf.map((e) => e.id)).not.toContain('jause');
		lagerBlockSetzen(LAGER, 4, 'spaet', { punkt: frei, wer: [] });
		const umkehr = lagerAblaufZuruecksetzen(LAGER, 4);
		expect(plan().tage[4].ablauf).toBeUndefined();
		expect(plan().tage[4].bloecke.spaet).toBeUndefined();
		umkehr!();
		expect(plan().tage[4].bloecke.spaet?.punkt).toBeDefined();
	});

	it('lehnt einen ungültigen Ablauf ab und kürzt Namen', () => {
		const verkehrt = structuredClone(STANDARD_ABLAUF);
		const mittag = verkehrt.find((e) => e.id === 'mittag')!;
		if (mittag.art === 'fix') mittag.zeit = '07:00';
		expect(lagerAblaufSetzen(LAGER, verkehrt, null)).toBeNull();
		const zweiBloecke = structuredClone(STANDARD_ABLAUF).filter((e) => e.id !== 'mittag');
		expect(lagerAblaufSetzen(LAGER, zweiBloecke, 2)).toBeNull();
		const lang = structuredClone(STANDARD_ABLAUF);
		lang[2].text = '  ' + 'x'.repeat(50);
		lagerAblaufSetzen(LAGER, lang, null);
		expect(plan().ablauf[2].text).toHaveLength(30);
	});

	it('ohne Recht „planen“ bleibt der Ablauf', () => {
		demo.personen.find((p) => p.id === demo.ichId)!.eingeschraenkt = ['planen'];
		expect(lagerAblaufSetzen(LAGER, mitJause(), null)).toBeNull();
		expect(lagerAblaufZuruecksetzen(LAGER, 0)).toBeNull();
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
