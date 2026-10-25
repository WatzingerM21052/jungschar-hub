import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { demo, demoZuruecksetzen, notfallkarteOeffnen } from './zustand.svelte';
import { gruppeAufloesenDirekt, kindLoeschen, wiederherstellen } from './verwaltungAktionen.svelte';
import {
	alleProtokollEintraege,
	archivHerunterladen,
	archivLoeschen,
	freigabeKonten,
	freigegebenesKindProtokoll,
	kindProtokoll,
	kindProtokollFreigeben,
	kindProtokollSchicken,
	kindProtokollZuruecknehmen,
	kontoDarfKindProtokoll,
	loeschbaresArchiv,
	protokollAngesehen,
	protokollAnsicht
} from './protokollAktionen.svelte';
import {
	istArchiv,
	istLive,
	istLoeschbar,
	protokollSatz,
	type ProtokollFilter
} from '../verwaltung/protokoll';

import type { ProtokollEintrag } from '../verwaltung/modell';

const STICHTAG = '2026-10-13';
const filter: ProtokollFilter = { zeitraum: 'jahr', nurHeikle: false };

beforeEach(() => {
	demoZuruecksetzen();
});

const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

function alsAdmin() {
	demo.rolle = 'leitung';
	demo.ichId = 'p-johanna';
}
function alsVerantwortliche() {
	demo.rolle = 'leitung';
	demo.ichId = 'p-theresa';
}
function alsGl() {
	demo.rolle = 'leitung';
	demo.ichId = 'p-katrin';
}
function alsEltern(kontoId = 'k-familie-berger') {
	demo.rolle = 'eltern';
	demo.kontoId = kontoId;
}

describe('protokollAngesehen', () => {
	it('Verwaltung: protokolliert, mit und ohne Kind', () => {
		alsAdmin();
		const vor = demo.protokoll.length;
		expect(protokollAngesehen()).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'protokoll-angesehen' });
		expect(demo.protokoll.at(-1)?.kindId).toBeUndefined();
		expect(protokollAngesehen('k-lena')).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'protokoll-angesehen',
			kindId: 'k-lena'
		});
		expect(demo.protokoll.length).toBe(vor + 2);
	});

	it('Verantwortliche darf auch (ist Verwaltung)', () => {
		alsVerantwortliche();
		expect(protokollAngesehen()).toBe(true);
	});

	it('GL/Eltern: false, kein Eintrag', () => {
		alsGl();
		const vor = demo.protokoll.length;
		expect(protokollAngesehen()).toBe(false);
		alsEltern();
		expect(protokollAngesehen()).toBe(false);
		expect(demo.protokoll.length).toBe(vor);
	});
});

describe('protokollAnsicht', () => {
	it('Verwaltung bekommt Zeilen, GL/Eltern null', () => {
		alsAdmin();
		expect(protokollAnsicht(filter, STICHTAG)).not.toBeNull();
		alsVerantwortliche();
		expect(protokollAnsicht(filter, STICHTAG)).not.toBeNull();
		alsGl();
		expect(protokollAnsicht(filter, STICHTAG)).toBeNull();
		alsEltern();
		expect(protokollAnsicht(filter, STICHTAG)).toBeNull();
	});

	it('protokolliert selbst nichts', () => {
		alsAdmin();
		const vor = demo.protokoll.length;
		protokollAnsicht(filter, STICHTAG);
		expect(demo.protokoll.length).toBe(vor);
	});
});

describe('kindProtokoll', () => {
	it('Verwaltung bekommt Einträge, GL/Eltern null', () => {
		alsAdmin();
		expect(kindProtokoll('k-lena')).not.toBeNull();
		alsVerantwortliche();
		expect(kindProtokoll('k-lena')).not.toBeNull();
		alsGl();
		expect(kindProtokoll('k-lena')).toBeNull();
		alsEltern();
		expect(kindProtokoll('k-lena')).toBeNull();
	});

	it('enthält live UND Archiv zu Lena, neueste zuerst', () => {
		alsAdmin();
		const eintraege = kindProtokoll('k-lena')!;
		expect(eintraege.length).toBeGreaterThanOrEqual(4); // mind. 3 live + 1 Archiv aus dem Startverlauf
		for (let i = 1; i < eintraege.length; i++) {
			expect(eintraege[i - 1].zeit).toBeGreaterThanOrEqual(eintraege[i].zeit);
		}
	});
});

describe('Freigabe: freigabeKonten / kindProtokollFreigeben / kontoDarfKindProtokoll', () => {
	it('an kind.eltern geht, an ein fremdes Konto nicht', () => {
		alsAdmin();
		expect(kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG)).toBe(true);
		expect(kind('k-lena').protokollFreigabe).toMatchObject({ kontoIds: ['k-familie-berger'] });
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'kind-protokoll-freigegeben',
			kindId: 'k-lena'
		});
		// Fremdes Konto (nicht Eltern, nicht selbst von Lena).
		expect(kindProtokollFreigeben('k-lena', ['k-familie-eder'], STICHTAG)).toBe(false);
	});

	it('an ein Info-Eltern-Konto nicht (Elias, nur infoEltern, kein eltern/selbst-Eintrag)', () => {
		alsAdmin();
		expect(kind('k-elias').infoEltern?.[0].kontoId).toBe('k-familie-pichler');
		expect(freigabeKonten(kind('k-elias'), STICHTAG)).not.toContainEqual(
			expect.objectContaining({ kontoId: 'k-familie-pichler' })
		);
		expect(kindProtokollFreigeben('k-elias', ['k-familie-pichler'], STICHTAG)).toBe(false);
	});

	it('leere Liste → false', () => {
		alsAdmin();
		expect(kindProtokollFreigeben('k-lena', [], STICHTAG)).toBe(false);
	});

	it('dedupliziert kontoIds', () => {
		alsAdmin();
		expect(
			kindProtokollFreigeben(
				'k-lena',
				['k-familie-berger', 'k-familie-berger', 'k-familie-berger'],
				STICHTAG
			)
		).toBe(true);
		expect(kind('k-lena').protokollFreigabe?.kontoIds).toEqual(['k-familie-berger']);
	});

	it('GL/Eltern dürfen nicht freigeben oder zurücknehmen, kein Protokoll, keine Änderung', () => {
		alsGl();
		const vor = demo.protokoll.length;
		expect(kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG)).toBe(false);
		alsEltern();
		expect(kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG)).toBe(false);
		expect(demo.protokoll.length).toBe(vor);
		expect(kind('k-lena').protokollFreigabe).toBeUndefined();
	});

	it('Sophie Mayr (15, eigenes Konto): „Alles“ bietet Eltern + eigenes Konto, „Nur Zustimmungen“ nur das eigene', () => {
		alsAdmin();
		const sophie = kind('k-sophie');
		expect(sophie.sichtbarFuerEltern).toBe('alles');
		expect(freigabeKonten(sophie, STICHTAG)).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ kontoId: 'k-sophie' }),
				expect.objectContaining({ kontoId: 'k-familie-mayr' })
			])
		);
		expect(kindProtokollFreigeben('k-sophie', ['k-familie-mayr'], STICHTAG)).toBe(true);
		expect(kontoDarfKindProtokoll(sophie, 'k-familie-mayr', STICHTAG)).toBe(true);

		sophie.sichtbarFuerEltern = 'zustimmungen';
		expect(freigabeKonten(sophie, STICHTAG)).toEqual([{ kontoId: 'k-sophie', name: 'Sophie' }]);
		// Die bestehende Freigabe an die Eltern wirkt jetzt nicht mehr.
		expect(kontoDarfKindProtokoll(sophie, 'k-familie-mayr', STICHTAG)).toBe(false);
		expect(kontoDarfKindProtokoll(sophie, 'k-sophie', STICHTAG)).toBe(false); // (noch) keine Freigabe fürs eigene Konto erteilt
	});

	it('nach Trennen (Konto aus kind.eltern entfernt) sieht das Konto nichts mehr, obwohl die Freigabe es noch enthält', () => {
		alsAdmin();
		expect(kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG)).toBe(true);
		const lena = kind('k-lena');
		lena.eltern = lena.eltern.filter((id) => id !== 'k-familie-berger');
		expect(lena.protokollFreigabe?.kontoIds).toEqual(['k-familie-berger']); // Freigabe bleibt stehen
		expect(kontoDarfKindProtokoll(lena, 'k-familie-berger', STICHTAG)).toBe(false);
		alsEltern('k-familie-berger');
		expect(freigegebenesKindProtokoll('k-lena', STICHTAG)).toBeNull();
	});

	it('ein Mitglied ab 18 mit eigenem Konto: Eltern-Konto sieht nichts, das eigene Konto schon', () => {
		alsAdmin();
		const sophie = kind('k-sophie');
		sophie.geburtsdatum = '2006-01-01'; // am Stichtag 2026-10-13 schon 20
		// Die Eltern werden gar nicht mehr als Option angeboten.
		expect(freigabeKonten(sophie, STICHTAG)).toEqual([{ kontoId: 'k-sophie', name: 'Sophie' }]);
		expect(kindProtokollFreigeben('k-sophie', ['k-sophie'], STICHTAG)).toBe(true);
		expect(kontoDarfKindProtokoll(sophie, 'k-familie-mayr', STICHTAG)).toBe(false);
		expect(kontoDarfKindProtokoll(sophie, 'k-sophie', STICHTAG)).toBe(true);
	});

	it('kindProtokollZuruecknehmen: ohne Freigabe false, mit Freigabe protokolliert vor dem Entfernen', () => {
		alsAdmin();
		expect(kindProtokollZuruecknehmen('k-lena')).toBe(false);
		kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG);
		expect(kindProtokollZuruecknehmen('k-lena')).toBe(true);
		expect(kind('k-lena').protokollFreigabe).toBeUndefined();
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'kind-protokoll-zurueckgenommen',
			kindId: 'k-lena'
		});
	});

	it('GL/Eltern dürfen nicht zurücknehmen: kein Protokoll, Freigabe bleibt bestehen', () => {
		alsAdmin();
		kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG);
		const freigabeVorher = kind('k-lena').protokollFreigabe;
		const vor = demo.protokoll.length;
		alsGl();
		expect(kindProtokollZuruecknehmen('k-lena')).toBe(false);
		alsEltern();
		expect(kindProtokollZuruecknehmen('k-lena')).toBe(false);
		expect(demo.protokoll.length).toBe(vor);
		expect(kind('k-lena').protokollFreigabe).toEqual(freigabeVorher);
	});
});

describe('freigegebenesKindProtokoll', () => {
	it('falsche Rolle: in der Leitungsansicht (demo.rolle === "leitung") immer null, auch für die Verwaltung selbst', () => {
		alsAdmin();
		kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG);
		// Trotz Freigabe und trotz Admin: Leitung ist keine Familienrolle.
		expect(demo.rolle).toBe('leitung');
		expect(freigegebenesKindProtokoll('k-lena', STICHTAG)).toBeNull();
	});
});

describe('freigegebenesKindProtokoll (Zustandsketten)', () => {
	it('Kette 1: Konto aus kind.eltern entfernt ("Trennen" eingelöst) → null', () => {
		alsAdmin();
		kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG);
		const lena = kind('k-lena');
		lena.eltern = [];
		alsEltern('k-familie-berger');
		expect(freigegebenesKindProtokoll('k-lena', STICHTAG)).toBeNull();
	});

	it('Kette 2: Kind wird 18 mit eigenem Konto → Eltern sehen nichts mehr, eigenes Konto schon, wenn freigegeben', () => {
		alsAdmin();
		const sophie = kind('k-sophie');
		sophie.geburtsdatum = '2006-01-01';
		kindProtokollFreigeben('k-sophie', ['k-sophie'], STICHTAG);
		alsEltern('k-familie-mayr');
		expect(freigegebenesKindProtokoll('k-sophie', STICHTAG)).toBeNull();
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(freigegebenesKindProtokoll('k-sophie', STICHTAG)).not.toBeNull();
	});

	it('Kette 3: Freigabe → Kind gelöscht → wiederhergestellt: Freigabe unverändert, währenddessen sieht die Familie nichts', () => {
		alsAdmin();
		kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG);
		expect(kindLoeschen('k-lena', STICHTAG)).toBe(true);
		expect(demo.kinder.some((k) => k.id === 'k-lena')).toBe(false);
		alsEltern('k-familie-berger');
		expect(freigegebenesKindProtokoll('k-lena', STICHTAG)).toBeNull();
		alsAdmin();
		const eintragId = demo.papierkorb.at(-1)!.id;
		expect(wiederherstellen(eintragId, STICHTAG)).toBe(true);
		expect(kind('k-lena').protokollFreigabe).toEqual({
			kontoIds: ['k-familie-berger'],
			am: STICHTAG,
			vonName: 'Johanna'
		});
	});

	it('Kette 4: ein Info-Eltern-Konto sieht nie etwas, auch mit (erzwungener) Freigabe', () => {
		alsAdmin();
		const elias = kind('k-elias');
		// Erzwungen (die Oberfläche bietet das nie an): wie würde sich das Lesen verhalten?
		elias.protokollFreigabe = { kontoIds: ['k-familie-pichler'], am: STICHTAG, vonName: 'Johanna' };
		expect(kontoDarfKindProtokoll(elias, 'k-familie-pichler', STICHTAG)).toBe(false);
		alsEltern('k-familie-pichler');
		expect(freigegebenesKindProtokoll('k-elias', STICHTAG)).toBeNull();
	});
});

describe('kindProtokollSchicken', () => {
	it('liefert den Startverlauf-Eintrag aus dem Archiv mit und protokolliert danach', () => {
		alsAdmin();
		const vor = demo.protokoll.length;
		const eintraege = kindProtokollSchicken('k-lena')!;
		expect(eintraege.every((e) => e.kindId === 'k-lena')).toBe(true);
		expect(eintraege.some((e) => e.id.startsWith('pr-s'))).toBe(true); // Startverlauf-IDs sind "pr-sN"
		// Der Archiv-Eintrag (nicht nur live) ist dabei (Spez.: live UND Archiv).
		expect(eintraege.some((e) => istArchiv(e, STICHTAG))).toBe(true);
		// Der neue Eintrag selbst ist NICHT in den zurückgegebenen Daten (Kette 12).
		expect(eintraege.some((e) => e.aktion === 'kind-protokoll-geschickt')).toBe(false);
		expect(demo.protokoll.length).toBe(vor + 1);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'kind-protokoll-geschickt',
			kindId: 'k-lena'
		});
	});

	it('GL/Eltern dürfen nicht schicken, kein Protokoll', () => {
		const vor = demo.protokoll.length;
		alsGl();
		expect(kindProtokollSchicken('k-lena')).toBeNull();
		alsEltern();
		expect(kindProtokollSchicken('k-lena')).toBeNull();
		expect(demo.protokoll.length).toBe(vor);
	});

	it('unbekanntes Kind → null', () => {
		alsAdmin();
		expect(kindProtokollSchicken('k-gibt-es-nicht')).toBeNull();
	});
});

describe('Archiv: archivHerunterladen / loeschbaresArchiv / archivLoeschen', () => {
	it('archivHerunterladen: nur Admin, enthält Archiv UND löschbare Einträge, nie live', () => {
		alsAdmin();
		const text = archivHerunterladen(STICHTAG)!;
		const eintraege: ProtokollEintrag[] = JSON.parse(text);
		// 4 Archiv-Einträge (1–4 Jahre) + 3 löschbare (älter als 4 Jahre).
		expect(eintraege.length).toBe(7);
		expect(eintraege.filter((e) => istArchiv(e, STICHTAG))).toHaveLength(4);
		expect(eintraege.filter((e) => istLoeschbar(e, STICHTAG))).toHaveLength(3);
		expect(eintraege.some((e) => istLive(e, STICHTAG))).toBe(false);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'protokoll-archiv-heruntergeladen' });
		// Der eigene neue Eintrag (live) steht nicht in der Datei.
		expect(eintraege.some((e) => e.aktion === 'protokoll-archiv-heruntergeladen')).toBe(false);
	});

	it('archivHerunterladen: Verantwortliche/GL/Eltern → null, kein Protokoll', () => {
		alsVerantwortliche();
		const vor = demo.protokoll.length;
		expect(archivHerunterladen(STICHTAG)).toBeNull();
		alsGl();
		expect(archivHerunterladen(STICHTAG)).toBeNull();
		alsEltern();
		expect(archivHerunterladen(STICHTAG)).toBeNull();
		expect(demo.protokoll.length).toBe(vor);
	});

	it('loeschbaresArchiv: 3 für den Admin, 0 für andere Rollen, keine Änderung', () => {
		const vor = demo.protokoll.length;
		alsAdmin();
		expect(loeschbaresArchiv(STICHTAG)).toBe(3);
		alsVerantwortliche();
		expect(loeschbaresArchiv(STICHTAG)).toBe(0);
		alsGl();
		expect(loeschbaresArchiv(STICHTAG)).toBe(0);
		alsEltern();
		expect(loeschbaresArchiv(STICHTAG)).toBe(0);
		expect(demo.protokoll.length).toBe(vor);
		expect(demo.protokollArchivGeloeschtBis).toBeUndefined();
	});

	it('archivLoeschen: löscht, zweiter Aufruf false, Archiv bleibt, demo.protokoll hat nur den neuen Eintrag', () => {
		alsAdmin();
		expect(demo.protokoll).toHaveLength(0);
		expect(archivLoeschen(STICHTAG)).toBe(true);
		expect(demo.protokoll).toHaveLength(1);
		expect(demo.protokoll[0]).toMatchObject({ aktion: 'protokoll-archiv-geloescht' });

		const alle = alleProtokollEintraege();
		expect(alle.some((e) => e.zeit < Date.UTC(2022, 9, 13, 12))).toBe(false); // keine löschbaren mehr
		expect(archivHerunterladen(STICHTAG)!).toBeTruthy();
		const archivText: ProtokollEintrag[] = JSON.parse(archivHerunterladen(STICHTAG)!);
		// Archiv-Einträge bleiben, die gelöschten stehen nicht mehr in der Datei.
		expect(archivText).toHaveLength(4);
		expect(archivText.some((e) => istLoeschbar(e, STICHTAG))).toBe(false);

		// „In allen Lesewegen“: kindProtokoll und kindProtokollSchicken zeigen die
		// 3 löschbaren Startverlauf-Einträge (David, Clara, Jonas) nicht mehr.
		const grenze = Date.UTC(2022, 9, 13, 12);
		expect(kindProtokoll('k-david')!.every((e) => e.zeit >= grenze)).toBe(true);
		expect(kindProtokollSchicken('k-clara')!.every((e) => e.zeit >= grenze)).toBe(true);

		// Kette 5: der neue heikle Eintrag selbst ist im Admin-Protokoll sichtbar.
		const zeilen = protokollAnsicht(filter, STICHTAG)!;
		expect(
			zeilen.some((z) => z.art === 'einzeln' && z.eintrag.aktion === 'protokoll-archiv-geloescht')
		).toBe(true);

		expect(loeschbaresArchiv(STICHTAG)).toBe(0);
		expect(archivLoeschen(STICHTAG)).toBe(false); // zweiter Aufruf
		expect(demo.protokoll.filter((e) => e.aktion === 'protokoll-archiv-geloescht')).toHaveLength(1);
	});

	it('GL/Eltern/Verantwortliche dürfen nicht löschen: demo.protokoll unverändert, protokollArchivGeloeschtBis bleibt undefined', () => {
		const vor = demo.protokoll.length;
		alsVerantwortliche();
		expect(archivLoeschen(STICHTAG)).toBe(false);
		alsGl();
		expect(archivLoeschen(STICHTAG)).toBe(false);
		alsEltern();
		expect(archivLoeschen(STICHTAG)).toBe(false);
		expect(demo.protokoll.length).toBe(vor);
		expect(demo.protokollArchivGeloeschtBis).toBeUndefined();
	});
});

describe('Zustandskette 9: Gruppe "verschieben"-aufgelöst → Kind-Protokoll zeigt "aus Gruppe genommen" mit altem Gruppennamen', () => {
	it('kindProtokoll(k-lena) zeigt beide neuen Einträge, der erste mit "Füchse" im Schnappschuss', () => {
		alsAdmin();
		expect(
			gruppeAufloesenDirekt('fuechse', { art: 'verschieben', zielGruppe: 'adler' }, STICHTAG)
		).toBe(true);

		const eintraege = kindProtokoll('k-lena')!;
		const ausGruppe = eintraege.find((e) => e.aktion === 'aus-gruppe-genommen');
		const wechsel = eintraege.find((e) => e.aktion === 'wechsel-vorgeschlagen');
		expect(ausGruppe?.gruppenNamen).toContain('Füchse');
		expect(wechsel?.gruppeId).toBe('adler');
		// Reihenfolge im Protokoll: "aus-gruppe-genommen" vor "wechsel-vorgeschlagen" (Protokoll vor dem Entfernen).
		expect(demo.protokoll.indexOf(ausGruppe!)).toBeLessThan(demo.protokoll.indexOf(wechsel!));

		expect(protokollSatz(ausGruppe!, () => 'NICHT VERWENDET')).toContain('Lena Berger (Füchse)');
	});
});

describe('Zustandskette 10: Kind umbenannt nach Einträgen', () => {
	it('alte Einträge zeigen den alten Namen (Schnappschuss), Filter nach kindId findet sie trotzdem', () => {
		alsGl();
		notfallkarteOeffnen('k-anna-k'); // Anna Kraml: ein neuer, frischer Eintrag mit aktuellem Namen-Schnappschuss
		const vorher = demo.protokoll.at(-1)!;
		expect(vorher.kindName).toBe('Anna Kraml');

		const anna = kind('k-anna-k');
		anna.vorname = 'Annika';
		anna.nachname = 'Neuling';

		alsAdmin();
		const eintraege = kindProtokoll('k-anna-k')!;
		expect(eintraege.some((e) => e.id === vorher.id && e.kindName === 'Anna Kraml')).toBe(true);
	});
});

describe('Zustandskette 11: neuer Eintrag mit echtem Datum bleibt live, unabhängig vom Demo-Stichtag', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('Date.now() im Jahr 2027, Stichtag 2026-10-13 → live, nicht Archiv', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2027-01-15T12:00:00Z'));
		alsGl();
		notfallkarteOeffnen('k-anna-k');
		const neu = demo.protokoll.at(-1)!;
		vi.useRealTimers();

		alsAdmin();
		const eintraege = kindProtokoll('k-anna-k')!;
		expect(eintraege.find((e) => e.id === neu.id)).toBeDefined();
		const archivEintraege = JSON.parse(archivHerunterladen(STICHTAG)!) as { id: string }[];
		expect(archivEintraege.some((e) => e.id === neu.id)).toBe(false);
	});
});
