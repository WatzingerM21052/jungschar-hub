import { beforeEach, describe, expect, it } from 'vitest';
import {
	codeEinloesen,
	demo,
	demoZuruecksetzen,
	einwilligen,
	fotosSetzen,
	elternteilEinladen,
	kindBearbeiten,
	loeschungBeantragen,
	widerrufen
} from './zustand.svelte';
import { meineKinder } from './familie.svelte';
import { trennenEinladen } from './hinweisAktionen.svelte';
import { kindLoeschen, wiederherstellen } from './verwaltungAktionen.svelte';
import { istEigenesKind } from '../verwaltung/rechte';
import {
	anmerkungLoeschen,
	anmerkungSetzen,
	infoAendern,
	infoEinladen,
	infoLoesen,
	meineInfoKinder
} from './infoElternAktionen.svelte';
import type { ProtokollEintrag } from '../verwaltung/modell';

const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

const sicht = { pass: true, notfallkarte: false };

beforeEach(() => {
	demoZuruecksetzen();
	// Saubere Ausgangslage, unabhängig von der Startdaten-Kopplung Elias/Pichler.
	kind('k-elias').infoEltern = undefined;
	demo.einladungen = demo.einladungen.filter((e) => e.art !== 'info');
	// Ein zweites Mitglieds-Konto für „fremdes Mitglied“-Tests (wie hinweisAktionen.spec.ts).
	demo.konten.push({ id: 'k-test-mitglied', name: 'Testmitglied', art: 'mitglied' });
});

function alsMitglied() {
	demo.rolle = 'jugend';
	demo.kontoId = 'k-elias';
}

function alsEltern(kontoId = 'k-familie-berger') {
	demo.rolle = 'eltern';
	demo.kontoId = kontoId;
}

function alsLeitung() {
	demo.rolle = 'leitung';
	demo.ichId = 'p-johanna';
}

function alsSophie() {
	demo.rolle = 'jugend';
	demo.kontoId = 'k-sophie'; // unter 18, eigenes Konto
}

function alsFremdesMitglied() {
	demo.rolle = 'jugend';
	demo.kontoId = 'k-test-mitglied';
}

describe('infoEinladen', () => {
	it('Mitglied erzeugt eine Einladung mit der gewählten Sicht', () => {
		alsMitglied();
		const code = infoEinladen('k-elias', sicht, true, '2026-10-20');
		expect(code).not.toBeNull();
		const einladung = demo.einladungen.find((e) => e.code === code)!;
		expect(einladung).toMatchObject({
			kindId: 'k-elias',
			art: 'info',
			eingeloest: false,
			info: { sicht: { pass: true, notfallkarte: false }, anmerkenErlaubt: true }
		});
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'info-eingeladen', kindId: 'k-elias' });
	});

	it('ersetzt eine noch offene info-Einladung desselben Kindes', () => {
		alsMitglied();
		const erste = infoEinladen('k-elias', sicht, true, '2026-10-01')!;
		const zweite = infoEinladen('k-elias', sicht, false, '2026-10-02')!;
		const offene = demo.einladungen.filter((e) => e.kindId === 'k-elias' && e.art === 'info');
		expect(offene).toHaveLength(1);
		expect(offene[0].code).toBe(zweite);
		expect(erste).not.toBe(zweite);
	});

	it('protokolliert, bevor die alte offene Einladung verschwindet (wie Gesamt-Review F6 bei trennenEinladen)', () => {
		alsMitglied();
		const alt = infoEinladen('k-elias', sicht, true, '2026-10-01')!;
		const stand: boolean[] = [];
		class Mitschnitt extends Array<ProtokollEintrag> {
			override push(...eintraege: ProtokollEintrag[]): number {
				stand.push(demo.einladungen.some((e) => e.code === alt));
				return super.push(...eintraege);
			}
		}
		demo.protokoll = new Mitschnitt();
		const neu = infoEinladen('k-elias', sicht, true, '2026-10-02')!;
		expect(stand).toEqual([true]);
		expect(demo.einladungen.some((e) => e.code === alt)).toBe(false);
		expect(demo.einladungen.some((e) => e.code === neu)).toBe(true);
	});

	it('falsche Rolle: Eltern statt Mitglied', () => {
		alsEltern();
		const vorher = demo.protokoll.length;
		expect(infoEinladen('k-elias', sicht, true, '2026-10-20')).toBeNull();
		expect(demo.einladungen.filter((e) => e.art === 'info')).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: Jugendliche*r unter 18 mit eigenem Konto', () => {
		alsSophie();
		const vorher = demo.protokoll.length;
		expect(infoEinladen('k-sophie', sicht, true, '2026-10-20')).toBeNull();
		expect(demo.einladungen.filter((e) => e.art === 'info')).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: die Leitung', () => {
		alsLeitung();
		const vorher = demo.protokoll.length;
		expect(infoEinladen('k-elias', sicht, true, '2026-10-20')).toBeNull();
		expect(demo.einladungen.filter((e) => e.art === 'info')).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: ein fremdes Mitglied', () => {
		alsFremdesMitglied();
		const vorher = demo.protokoll.length;
		expect(infoEinladen('k-elias', sicht, true, '2026-10-20')).toBeNull();
		expect(demo.einladungen.filter((e) => e.art === 'info')).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('I2(b): ein Konto mit Kontoart "mitglied" unter 18 greift trotzdem nicht (die Altersprüfung wirkt wirklich)', () => {
		// Die Kontoart allein reicht nicht: `k-test-mitglied` ist `art: 'mitglied'`
		// und wird hier zum eigenen Konto von Sophie (14, aus den Startdaten
		// unter 18) gemacht, um zu zeigen, dass `infoKopplungErlaubt` greift,
		// nicht nur `istMitglied`.
		kind('k-sophie').selbst = 'k-test-mitglied';
		demo.rolle = 'jugend';
		demo.kontoId = 'k-test-mitglied';
		const vorher = demo.protokoll.length;
		expect(infoEinladen('k-sophie', sicht, true, '2026-10-20')).toBeNull();
		expect(demo.einladungen.filter((e) => e.art === 'info')).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(vorher);
	});
});

describe('infoAendern', () => {
	beforeEach(() => {
		kind('k-elias').infoEltern = [
			{
				kontoId: 'k-familie-pichler',
				seit: '2026-09-01',
				sicht: { pass: true, notfallkarte: false },
				anmerkenErlaubt: true,
				anmerkung: { text: 'Bitte an Sonnencreme denken.', am: '2026-09-15' }
			}
		];
	});

	it('ändert Sicht und Anmerkung-erlaubt', () => {
		alsMitglied();
		const neueSicht = { pass: false, notfallkarte: true };
		expect(infoAendern('k-elias', 'k-familie-pichler', neueSicht, true)).toBe(true);
		const kopplung = kind('k-elias').infoEltern!.find((k) => k.kontoId === 'k-familie-pichler')!;
		expect(kopplung.sicht).toEqual(neueSicht);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'info-geaendert', kindId: 'k-elias' });
	});

	it('nimmt anmerkenErlaubt weg: entfernt eine vorhandene Anmerkung, protokolliert vorher, nie der Text', () => {
		alsMitglied();
		expect(
			infoAendern('k-elias', 'k-familie-pichler', { pass: true, notfallkarte: false }, false)
		).toBe(true);
		const kopplung = kind('k-elias').infoEltern!.find((k) => k.kontoId === 'k-familie-pichler')!;
		expect(kopplung.anmerkung).toBeUndefined();
		const aktionen = demo.protokoll.slice(-2).map((p) => p.aktion);
		expect(aktionen).toEqual(['info-anmerkung-geloescht', 'info-geaendert']);
		expect(JSON.stringify(demo.protokoll)).not.toContain('Sonnencreme');
	});

	it('ändert sich nichts: false ohne Protokoll', () => {
		alsMitglied();
		const vorher = demo.protokoll.length;
		expect(
			infoAendern('k-elias', 'k-familie-pichler', { pass: true, notfallkarte: false }, true)
		).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: Eltern statt Mitglied', () => {
		alsEltern('k-familie-pichler');
		const vorher = demo.protokoll.length;
		expect(
			infoAendern('k-elias', 'k-familie-pichler', { pass: false, notfallkarte: true }, true)
		).toBe(false);
		expect(kind('k-elias').infoEltern![0].sicht).toEqual({ pass: true, notfallkarte: false });
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: Jugendliche*r unter 18 mit eigenem Konto', () => {
		alsSophie();
		const vorher = demo.protokoll.length;
		expect(
			infoAendern('k-elias', 'k-familie-pichler', { pass: false, notfallkarte: true }, true)
		).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: die Leitung', () => {
		alsLeitung();
		const vorher = demo.protokoll.length;
		expect(
			infoAendern('k-elias', 'k-familie-pichler', { pass: false, notfallkarte: true }, true)
		).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: ein fremdes Mitglied', () => {
		alsFremdesMitglied();
		const vorher = demo.protokoll.length;
		expect(
			infoAendern('k-elias', 'k-familie-pichler', { pass: false, notfallkarte: true }, true)
		).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});
});

describe('infoLoesen', () => {
	beforeEach(() => {
		kind('k-elias').infoEltern = [
			{
				kontoId: 'k-familie-pichler',
				seit: '2026-09-01',
				sicht: { pass: true, notfallkarte: false },
				anmerkenErlaubt: true
			}
		];
	});

	it('protokolliert vor dem Entfernen, danach ist die Kopplung weg', () => {
		alsMitglied();
		expect(infoLoesen('k-elias', 'k-familie-pichler')).toBe(true);
		expect(kind('k-elias').infoEltern).toEqual([]);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'info-geloest', kindId: 'k-elias' });
	});

	it('unbekannte Kopplung ergibt false', () => {
		alsMitglied();
		expect(infoLoesen('k-elias', 'k-familie-unbekannt')).toBe(false);
	});

	it('falsche Rolle: Eltern statt Mitglied', () => {
		alsEltern('k-familie-pichler');
		const vorher = demo.protokoll.length;
		expect(infoLoesen('k-elias', 'k-familie-pichler')).toBe(false);
		expect(kind('k-elias').infoEltern).toHaveLength(1);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: Jugendliche*r unter 18 mit eigenem Konto', () => {
		alsSophie();
		const vorher = demo.protokoll.length;
		expect(infoLoesen('k-elias', 'k-familie-pichler')).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: die Leitung', () => {
		alsLeitung();
		const vorher = demo.protokoll.length;
		expect(infoLoesen('k-elias', 'k-familie-pichler')).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: ein fremdes Mitglied', () => {
		alsFremdesMitglied();
		const vorher = demo.protokoll.length;
		expect(infoLoesen('k-elias', 'k-familie-pichler')).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});
});

describe('anmerkungSetzen', () => {
	beforeEach(() => {
		kind('k-elias').infoEltern = [
			{
				kontoId: 'k-familie-pichler',
				seit: '2026-09-01',
				sicht: { pass: true, notfallkarte: false },
				anmerkenErlaubt: true
			}
		];
	});

	it('gekoppeltes Konto mit anmerkenErlaubt setzt die Anmerkung', () => {
		alsEltern('k-familie-pichler');
		expect(anmerkungSetzen('k-elias', 'Alles gut, danke.', '2026-10-20')).toBe(true);
		const kopplung = kind('k-elias').infoEltern!.find((k) => k.kontoId === 'k-familie-pichler')!;
		expect(kopplung.anmerkung).toEqual({ text: 'Alles gut, danke.', am: '2026-10-20' });
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'info-anmerkung', kindId: 'k-elias' });
		expect(JSON.stringify(demo.protokoll)).not.toContain('Alles gut');
	});

	it('leere Anmerkung ergibt false', () => {
		alsEltern('k-familie-pichler');
		expect(anmerkungSetzen('k-elias', '   ', '2026-10-20')).toBe(false);
	});

	it('ohne anmerkenErlaubt ergibt false', () => {
		kind('k-elias').infoEltern![0].anmerkenErlaubt = false;
		alsEltern('k-familie-pichler');
		expect(anmerkungSetzen('k-elias', 'Text', '2026-10-20')).toBe(false);
	});

	it('M2: nicht (mehr) infoKopplungErlaubt (Testfall, Kopplung bleibt bestehen)', () => {
		kind('k-elias').geburtsdatum = '2015-01-01'; // testweise minderjährig
		alsEltern('k-familie-pichler');
		const vorher = demo.protokoll.length;
		expect(anmerkungSetzen('k-elias', 'Text', '2026-10-20')).toBe(false);
		expect(kind('k-elias').infoEltern![0].anmerkung).toBeUndefined();
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('M2: ein gesperrtes Kind ergibt false', () => {
		kind('k-elias').status = 'gesperrt';
		alsEltern('k-familie-pichler');
		const vorher = demo.protokoll.length;
		expect(anmerkungSetzen('k-elias', 'Text', '2026-10-20')).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: ohne Kopplung (fremdes Eltern-Konto)', () => {
		alsEltern('k-familie-berger');
		const vorher = demo.protokoll.length;
		expect(anmerkungSetzen('k-elias', 'Text', '2026-10-20')).toBe(false);
		expect(kind('k-elias').infoEltern![0].anmerkung).toBeUndefined();
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: das Mitglied selbst darf keine Anmerkung setzen', () => {
		alsMitglied();
		const vorher = demo.protokoll.length;
		expect(anmerkungSetzen('k-elias', 'Text', '2026-10-20')).toBe(false);
		expect(kind('k-elias').infoEltern![0].anmerkung).toBeUndefined();
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: Jugendliche*r unter 18 mit eigenem Konto', () => {
		alsSophie();
		const vorher = demo.protokoll.length;
		expect(anmerkungSetzen('k-elias', 'Text', '2026-10-20')).toBe(false);
		expect(kind('k-elias').infoEltern![0].anmerkung).toBeUndefined();
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: ein fremdes Mitglied', () => {
		alsFremdesMitglied();
		const vorher = demo.protokoll.length;
		expect(anmerkungSetzen('k-elias', 'Text', '2026-10-20')).toBe(false);
		expect(kind('k-elias').infoEltern![0].anmerkung).toBeUndefined();
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: die Leitung', () => {
		alsLeitung();
		const vorher = demo.protokoll.length;
		expect(anmerkungSetzen('k-elias', 'Text', '2026-10-20')).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});
});

describe('anmerkungLoeschen', () => {
	beforeEach(() => {
		kind('k-elias').infoEltern = [
			{
				kontoId: 'k-familie-pichler',
				seit: '2026-09-01',
				sicht: { pass: true, notfallkarte: false },
				anmerkenErlaubt: true,
				anmerkung: { text: 'Bitte an Sonnencreme denken.', am: '2026-09-15' }
			}
		];
	});

	it('das Mitglied darf die Anmerkung der Eltern löschen, protokolliert vorher', () => {
		alsMitglied();
		expect(anmerkungLoeschen('k-elias', 'k-familie-pichler')).toBe(true);
		expect(kind('k-elias').infoEltern![0].anmerkung).toBeUndefined();
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'info-anmerkung-geloescht',
			kindId: 'k-elias'
		});
		expect(JSON.stringify(demo.protokoll)).not.toContain('Sonnencreme');
	});

	it('das gekoppelte Konto darf die eigene Anmerkung löschen', () => {
		alsEltern('k-familie-pichler');
		expect(anmerkungLoeschen('k-elias', 'k-familie-pichler')).toBe(true);
		expect(kind('k-elias').infoEltern![0].anmerkung).toBeUndefined();
	});

	it('falsche Rolle: ein fremdes Eltern-Konto darf nicht', () => {
		alsEltern('k-familie-berger');
		const vorher = demo.protokoll.length;
		expect(anmerkungLoeschen('k-elias', 'k-familie-pichler')).toBe(false);
		expect(kind('k-elias').infoEltern![0].anmerkung).toBeDefined();
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: Jugendliche*r unter 18 mit eigenem Konto', () => {
		alsSophie();
		const vorher = demo.protokoll.length;
		expect(anmerkungLoeschen('k-elias', 'k-familie-pichler')).toBe(false);
		expect(kind('k-elias').infoEltern![0].anmerkung).toBeDefined();
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: ein fremdes Mitglied', () => {
		alsFremdesMitglied();
		const vorher = demo.protokoll.length;
		expect(anmerkungLoeschen('k-elias', 'k-familie-pichler')).toBe(false);
		expect(kind('k-elias').infoEltern![0].anmerkung).toBeDefined();
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('falsche Rolle: die Leitung', () => {
		alsLeitung();
		const vorher = demo.protokoll.length;
		expect(anmerkungLoeschen('k-elias', 'k-familie-pichler')).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	it('ohne vorhandene Anmerkung ergibt false', () => {
		kind('k-elias').infoEltern![0].anmerkung = undefined;
		alsMitglied();
		expect(anmerkungLoeschen('k-elias', 'k-familie-pichler')).toBe(false);
	});
});

describe('meineInfoKinder', () => {
	beforeEach(() => {
		kind('k-elias').infoEltern = [
			{
				kontoId: 'k-familie-pichler',
				seit: '2026-09-01',
				sicht: { pass: true, notfallkarte: false },
				anmerkenErlaubt: true
			}
		];
	});

	it('zeigt die gekoppelten Kinder des angemeldeten Eltern-Kontos', () => {
		alsEltern('k-familie-pichler');
		const ergebnis = meineInfoKinder('2026-10-20');
		expect(ergebnis).toHaveLength(1);
		expect(ergebnis[0].kind.id).toBe('k-elias');
		expect(ergebnis[0].kopplung.kontoId).toBe('k-familie-pichler');
	});

	it('ein fremdes Eltern-Konto sieht nichts', () => {
		alsEltern('k-familie-berger');
		expect(meineInfoKinder('2026-10-20')).toEqual([]);
	});

	it('die Leitung sieht nichts', () => {
		alsLeitung();
		expect(meineInfoKinder('2026-10-20')).toEqual([]);
	});

	it('ein gesperrtes Kind erscheint nicht', () => {
		kind('k-elias').status = 'gesperrt';
		alsEltern('k-familie-pichler');
		expect(meineInfoKinder('2026-10-20')).toEqual([]);
	});

	it('nicht mehr volljährig (Testfall): erscheint nicht, obwohl die Kopplung noch da ist', () => {
		kind('k-elias').geburtsdatum = '2015-01-01';
		alsEltern('k-familie-pichler');
		expect(meineInfoKinder('2026-10-20')).toEqual([]);
	});
});

describe('codeEinloesen: art "info" (Paket 5d, nur per Unit-Test prüfbar)', () => {
	it('ein Eltern-Konto löst den Code ein: Kopplung angelegt, kind.eltern unverändert', () => {
		alsMitglied();
		const code = infoEinladen('k-elias', sicht, true, '2026-10-13')!;
		alsEltern('k-familie-mayr'); // noch nicht gekoppelt
		const ergebnis = codeEinloesen(code, '2026-10-14');
		expect(ergebnis).toEqual({ art: 'info', kindId: 'k-elias' });
		const kopplung = kind('k-elias').infoEltern!.find((k) => k.kontoId === 'k-familie-mayr')!;
		expect(kopplung).toMatchObject({ seit: '2026-10-14', sicht, anmerkenErlaubt: true });
		expect(kind('k-elias').eltern).toEqual([]);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'info-gekoppelt', kindId: 'k-elias' });
	});

	it('ein Mitglieds-Konto bekommt ungueltig', () => {
		alsMitglied();
		const code = infoEinladen('k-elias', sicht, true, '2026-10-13')!;
		alsFremdesMitglied();
		expect(codeEinloesen(code, '2026-10-14')).toEqual({ fehler: 'ungueltig' });
	});

	it('ein Konto, das schon in kind.eltern steht, bekommt ungueltig (Reihenfolge vor eingelöst/abgelaufen)', () => {
		const sophie = kind('k-sophie');
		sophie.geburtsdatum = '2000-01-01'; // testweise volljährig
		demo.einladungen.push({
			code: 'INFO-TEST',
			kindId: 'k-sophie',
			erstellt: '2026-09-01', // längst abgelaufen
			eingeloest: false,
			art: 'info',
			info: { sicht, anmerkenErlaubt: false }
		});
		alsEltern('k-familie-mayr'); // schon in sophie.eltern
		expect(codeEinloesen('INFO-TEST', '2026-10-14')).toEqual({ fehler: 'ungueltig' });
		expect(sophie.infoEltern).toBeUndefined();
	});

	it('ein Konto, das schon gekoppelt ist, bekommt ungueltig', () => {
		kind('k-elias').infoEltern = [
			{
				kontoId: 'k-familie-pichler',
				seit: '2026-09-01',
				sicht,
				anmerkenErlaubt: true
			}
		];
		demo.einladungen.push({
			code: 'INFO-TEST2',
			kindId: 'k-elias',
			erstellt: '2026-10-13',
			eingeloest: false,
			art: 'info',
			info: { sicht, anmerkenErlaubt: false }
		});
		alsEltern('k-familie-pichler');
		expect(codeEinloesen('INFO-TEST2', '2026-10-14')).toEqual({ fehler: 'ungueltig' });
	});

	it('ein abgelaufener Code mit falscher Kontoart bekommt ungueltig, nicht abgelaufen', () => {
		alsMitglied();
		const code = infoEinladen('k-elias', sicht, true, '2026-09-01')!;
		alsFremdesMitglied();
		expect(codeEinloesen(code, '2026-11-01')).toEqual({ fehler: 'ungueltig' });
	});

	it('ein echt abgelaufener Code mit richtiger Kontoart bekommt abgelaufen', () => {
		alsMitglied();
		const code = infoEinladen('k-elias', sicht, true, '2026-09-01')!;
		alsEltern('k-familie-mayr');
		expect(codeEinloesen(code, '2026-11-01')).toEqual({ fehler: 'abgelaufen' });
	});

	it('schon eingelöst ergibt ungueltig', () => {
		alsMitglied();
		const code = infoEinladen('k-elias', sicht, true, '2026-10-13')!;
		alsEltern('k-familie-mayr');
		codeEinloesen(code, '2026-10-14');
		expect(codeEinloesen(code, '2026-10-15')).toEqual({ fehler: 'ungueltig' });
	});

	it('ein gesperrtes Kind bekommt ungueltig', () => {
		alsMitglied();
		const code = infoEinladen('k-elias', sicht, true, '2026-10-13')!;
		kind('k-elias').status = 'gesperrt';
		alsEltern('k-familie-mayr');
		expect(codeEinloesen(code, '2026-10-14')).toEqual({ fehler: 'ungueltig' });
	});

	it('ein fehlerhafter info-Link ohne `info`-Feld ergibt ungueltig statt abzustürzen', () => {
		demo.einladungen.push({
			code: 'INFO-KAPUTT',
			kindId: 'k-elias',
			erstellt: '2026-10-13',
			eingeloest: false,
			art: 'info'
		});
		alsEltern('k-familie-mayr');
		expect(codeEinloesen('INFO-KAPUTT', '2026-10-14')).toEqual({ fehler: 'ungueltig' });
	});
});

describe('Datenschutz-Grenze: die Kopplung gibt keine Eltern-Rechte (Startdaten Elias/Pichler)', () => {
	// I2(a): Das oberste beforeEach entfernt die Startdaten-Kopplung
	// Elias/Pichler (saubere Ausgangslage für die anderen describes). Hier
	// wird sie extra wiederhergestellt: Diese Tests sollen beweisen, dass die
	// Grenze auch dann gilt, wenn die Kopplung wirklich besteht — sonst wäre
	// unklar, ob die Ablehnung an der fehlenden Kopplung liegt oder wirklich
	// daran, dass eine Kopplung nie Eltern-Rechte gibt.
	beforeEach(() => {
		kind('k-elias').infoEltern = [
			{
				kontoId: 'k-familie-pichler',
				seit: '2026-09-01',
				sicht: { pass: true, notfallkarte: false },
				anmerkenErlaubt: true,
				anmerkung: { text: 'Bitte bei Ausflügen an die Sonnencreme denken.', am: '2026-09-15' }
			}
		];
	});

	it('meineKinder() zeigt Pichlers echtes Kind (Emma), nicht das gekoppelte Elias', () => {
		alsEltern('k-familie-pichler');
		const ids = meineKinder().map((k) => k.id);
		expect(ids).toContain('k-emma');
		expect(ids).not.toContain('k-elias');
	});

	it('istEigenesKind ist für das gekoppelte Konto false', () => {
		const pichler = demo.konten.find((k) => k.id === 'k-familie-pichler')!;
		expect(istEigenesKind(kind('k-elias'), 'eltern', 'k-familie-pichler', pichler)).toBe(false);
	});

	it('kindBearbeiten, einwilligen, widerrufen und loeschungBeantragen geben den Fehlwert zurück', () => {
		alsEltern('k-familie-pichler');
		const vorherProtokoll = demo.protokoll.length;
		const vorherLoeschanfragen = demo.loeschanfragen.length;

		expect(kindBearbeiten('k-elias', { tshirt: 'XL' }, '2026-10-20')).toBe(false);
		expect(kind('k-elias').tshirt).toBe('L');

		expect(einwilligen('k-elias', 'gesundheit', '2026-10-20')).toBe(false);
		expect(widerrufen('k-elias', 'gesundheit', '2026-10-20', demo.termine)).toBe(false);
		// Fotos laufen über `fotosSetzen`, auch da ohne Eltern-Rechte.
		expect(fotosSetzen('k-elias', 'eltern', { zugestimmt: false }, '2026-10-20')).toBeNull();
		expect(fotosSetzen('k-elias', 'selbst', { zugestimmt: false }, '2026-10-20')).toBeNull();
		expect(loeschungBeantragen('k-elias', '2026-10-20')).toBe(false);

		expect(demo.loeschanfragen).toHaveLength(vorherLoeschanfragen);
		expect(demo.protokoll).toHaveLength(vorherProtokoll);
	});

	it('elternteilEinladen gibt für das gekoppelte Konto null zurück, keine neue Einladung', () => {
		alsEltern('k-familie-pichler');
		const vorher = demo.einladungen.length;
		expect(elternteilEinladen('k-elias', '2026-10-20')).toBeNull();
		expect(demo.einladungen).toHaveLength(vorher);
	});
});

describe('Zustandskette I2: offene info-Einladung verschwindet beim Trennen', () => {
	it('eine offene info-Einladung desselben Kindes wird beim Trennen mitentfernt', () => {
		// Testweise direkt gesetzt (nicht über infoEinladen): Hannah hat noch
		// kein eigenes Konto und könnte so eine Einladung in Wirklichkeit noch
		// nicht erzeugen. Das Aufräumen beim Trennen (Paket 5b) betrifft aber
		// jede offene Einladung des Kindes — dieser Test sichert das auch für
		// `art: 'info'` ab.
		demo.einladungen.push({
			code: 'INFO-HANNAH',
			kindId: 'k-hannah',
			erstellt: '2026-10-13',
			eingeloest: false,
			art: 'info',
			info: { sicht, anmerkenErlaubt: false }
		});
		alsLeitung();
		const selbstCode = trennenEinladen('k-hannah', '2026-10-13')!;
		demo.konten.push({ id: 'k-hannah-selbst', name: 'Hannah Leitner', art: 'mitglied' });
		demo.rolle = 'jugend';
		demo.kontoId = 'k-hannah-selbst';
		expect(codeEinloesen(selbstCode, '2026-10-14')).toMatchObject({
			art: 'einladung',
			kindId: 'k-hannah'
		});
		expect(demo.einladungen.some((e) => e.code === 'INFO-HANNAH')).toBe(false);
	});
});

describe('Zustandskette I2: gekoppeltes Mitglied löschen → wiederherstellen', () => {
	it('Kopplung und Anmerkung sind nach dem Wiederherstellen wieder da', () => {
		kind('k-elias').infoEltern = [
			{
				kontoId: 'k-familie-pichler',
				seit: '2026-09-01',
				sicht,
				anmerkenErlaubt: true,
				anmerkung: { text: 'Bitte an Sonnencreme denken.', am: '2026-09-15' }
			}
		];
		alsLeitung();
		expect(kindLoeschen('k-elias', '2026-10-20')).toBe(true);
		expect(kind('k-elias')).toBeUndefined();
		const eintrag = demo.papierkorb[0];
		expect(wiederherstellen(eintrag.id, '2026-10-21')).toBe(true);
		expect(kind('k-elias').infoEltern).toEqual([
			{
				kontoId: 'k-familie-pichler',
				seit: '2026-09-01',
				sicht,
				anmerkenErlaubt: true,
				anmerkung: { text: 'Bitte an Sonnencreme denken.', am: '2026-09-15' }
			}
		]);
	});
});
