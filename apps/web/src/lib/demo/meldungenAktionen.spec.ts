import { beforeEach, describe, expect, it } from 'vitest';
import { hatUngelesene, istUngelesen } from '../meldungen';
import {
	alleGelesen,
	erledigteAufgabenVergessen,
	familienKennungenDerGruppe,
	gelesenListe,
	kennungenFuerTermin,
	meineMeldungen,
	meldungGelesen,
	melden,
	meldungenEntfernen
} from './meldungenAktionen.svelte';
import { anmelden } from './sitzung.svelte';
import {
	rolleNehmen,
	aufloesungBeantragen,
	aufloesungZurueckziehen,
	loeschanfrageAblehnen,
	loeschanfrageBestaetigen
} from './verwaltungAktionen.svelte';
import {
	absageZuruecknehmen,
	anmeldungAblehnen,
	anmeldungBestaetigen,
	demo,
	demoZuruecksetzen,
	infoIstGelesen,
	infoSenden,
	terminAbsagen,
	terminAnlegen,
	terminLoeschen
} from './zustand.svelte';

/*
 * Live-Meldungen der Glocke (Rework P5, Spez. §4.2): Empfänger nach den
 * Sichtbarkeitsregeln, nie an den Auslöser, erst nach bestandener
 * Rechteprüfung. Gelesen je Benutzerkonto.
 */
const stichtag = '2026-10-20';

/** Meldungen, die an `kennung` gespeichert sind. */
const an = (kennung: string) => demo.meldungen.filter((m) => m.an.includes(kennung));
const live = () => demo.meldungen.filter((m) => !m.id.startsWith('start:'));

function als(ansicht: Parameters<typeof anmelden>[0]) {
	anmelden(ansicht);
	if (ansicht !== 'eltern' && ansicht !== 'jugend' && ansicht !== 'mitglied')
		demo.rolle = 'leitung';
}

describe('Empfänger-Helfer', () => {
	beforeEach(() => demoZuruecksetzen());

	it('familienKennungenDerGruppe: Eltern-Konten und eigene Konten der Kinder, ohne Doppelte', () => {
		const fuechse = familienKennungenDerGruppe('fuechse');
		expect(fuechse).toContain('k-familie-berger');
		expect(fuechse).toContain('k-familie-huber');
		expect(fuechse).not.toContain('k-sophie');
		expect(new Set(fuechse).size).toBe(fuechse.length);
		const minis = familienKennungenDerGruppe('minis');
		expect(minis).toContain('k-sophie');
		expect(minis).toContain('k-elias');
		expect(minis).toContain('k-familie-berger');
	});

	it('kennungenFuerTermin: Gruppe → deren Familien, Pfarre → alle Familien- und Jugendkonten', () => {
		expect(kennungenFuerTermin('f-1016')).toEqual(familienKennungenDerGruppe('fuechse'));
		const pfarre = demo.termine.find((t) => t.gruppe === 'pfarre');
		if (pfarre) {
			const alle = kennungenFuerTermin(pfarre.id);
			expect(alle).toContain('k-sophie');
			expect(alle).toContain('k-familie-berger');
		}
		expect(kennungenFuerTermin('gibt-es-nicht')).toEqual([]);
	});
});

describe('melden und meldungenEntfernen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		als('leitung');
	});

	it('setzt Zeit und Auslöser, ohne Empfänger nichts, gleiche ID ersetzt', () => {
		const vorher = demo.meldungen.length;
		melden({ id: 'x:1', art: 'termin', text: 'a', pfad: '/kalender', an: [] });
		expect(demo.meldungen).toHaveLength(vorher);
		melden({ id: 'x:1', art: 'termin', text: 'a', pfad: '/kalender', an: ['k-sophie'] });
		melden({ id: 'x:1', art: 'termin', text: 'b', pfad: '/kalender', an: ['k-sophie'] });
		const m = demo.meldungen.filter((x) => x.id === 'x:1');
		expect(m).toHaveLength(1);
		expect(m[0].text).toBe('b');
		expect(m[0].von).toBe('p-katrin');
		expect(Number.isNaN(Date.parse(m[0].zeit))).toBe(false);
	});

	it('meldungenEntfernen trifft das Präfix nur als ganzen Teil', () => {
		melden({ id: 'termin:t-1:abgesagt', art: 'termin', text: 'a', pfad: '/', an: ['k'] });
		melden({ id: 'termin:t-10:abgesagt', art: 'termin', text: 'b', pfad: '/', an: ['k'] });
		meldungenEntfernen('termin:t-1');
		expect(an('k').map((m) => m.id)).toEqual(['termin:t-10:abgesagt']);
	});
});

describe('Auslöser: Termine', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		als('leitung');
	});

	it('terminAbsagen meldet den Familien der Gruppe, nie Katrin selbst (auch nicht als Mutter von Ben)', () => {
		terminAbsagen('f-1016');
		const [m] = live();
		expect(m.id).toBe('termin:f-1016:abgesagt');
		expect(m.art).toBe('termin');
		expect(m.pfad).toBe('/kalender');
		expect(m.text).toMatch(/^Gruppenstunde Füchse am .+ fällt aus$/);
		expect(m.an).toContain('k-familie-berger');
		expect(m.von).toBe('p-katrin');
		// Katrin bekommt sie über keine ihrer Kennungen zu sehen.
		expect(meineMeldungen().some((x) => x.id === m.id)).toBe(false);
		anmelden('eltern');
		expect(meineMeldungen().some((x) => x.id === m.id)).toBe(true);
	});

	it('zweimal absagen meldet einmal, ohne Recht „planen“ gar nicht', () => {
		terminAbsagen('f-1016');
		terminAbsagen('f-1016');
		expect(live()).toHaveLength(1);
		demoZuruecksetzen();
		als('leitung');
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['planen'];
		terminAbsagen('f-1016');
		expect(live()).toHaveLength(0);
	});

	it('Absage zurücknehmen und Termin löschen entfernen die Meldung', () => {
		terminAbsagen('f-1016');
		absageZuruecknehmen('f-1016');
		expect(live()).toHaveLength(0);
		const id = terminAnlegen(
			{
				titel: 'Sonderstunde',
				datum: '2026-11-20',
				beginn: '16:00',
				ende: '',
				ort: 'Pfarrheim',
				hinweis: ''
			},
			'fuechse'
		)!;
		terminAbsagen(id);
		expect(live()).toHaveLength(1);
		expect(terminLoeschen(id)).toBe(true);
		expect(live()).toHaveLength(0);
	});
});

describe('Auslöser: Anmeldungen, Löschanfragen, Auflösungen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		als('leitung');
	});

	it('anmeldungBestaetigen meldet dem anmeldenden Konto mit Vornamen', () => {
		const kindId = anmeldungBestaetigen('w-mia')!;
		const [m] = an('k-familie-hofer');
		expect(m).toMatchObject({
			id: 'anmeldung:w-mia',
			art: 'anfrage',
			text: 'Anmeldung von Mia für die Füchse bestätigt',
			pfad: `/mehr/kinder/${kindId}`
		});
	});

	it('anmeldungAblehnen meldet „nicht angenommen“, ohne Recht nichts', () => {
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['aufnehmen'];
		expect(anmeldungAblehnen('w-mia')).toBe(false);
		expect(live()).toHaveLength(0);
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = undefined;
		expect(anmeldungAblehnen('w-mia')).toBe(true);
		const [m] = an('k-familie-hofer');
		expect(m.text).toBe('Anmeldung von Mia für die Füchse wurde nicht angenommen');
		expect(m.pfad).toBe('/mehr/kinder');
	});

	it('Löschanfrage bestätigt bzw. abgelehnt an das antragstellende Konto', () => {
		als('admin');
		expect(loeschanfrageBestaetigen('l-max', stichtag)).toBe(true);
		expect(an('k-familie-eder').map((m) => [m.id, m.text, m.pfad])).toEqual([
			['loeschung:l-max', 'Deine Löschanfrage für Max wurde bestätigt', '/mehr/kinder']
		]);

		demoZuruecksetzen();
		als('admin');
		// Ungültige Begründung: Die Ablehnung scheitert, keine Meldung.
		expect(loeschanfrageAblehnen('l-max', stichtag, '')).toBe(false);
		expect(live()).toHaveLength(0);
		expect(loeschanfrageAblehnen('l-max', stichtag, 'Max ist noch beim Lager angemeldet.')).toBe(
			true
		);
		const [m] = an('k-familie-eder');
		expect(m.text).toBe('Deine Löschanfrage für Max wurde abgelehnt');
		expect(m.pfad).toBe('/mehr/kinder/k-max');
	});

	it('GL darf keine Löschanfrage bearbeiten: keine Meldung', () => {
		expect(loeschanfrageBestaetigen('l-max', stichtag)).toBe(false);
		expect(live()).toHaveLength(0);
	});

	it('Auflösung: nur einmal beim Admin, als abgeleitete Anfrage, nicht gespeichert (Review Klein 4)', () => {
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, stichtag)).toBe(true);
		expect(live()).toHaveLength(0);
		als('admin');
		const auf = meineMeldungen().filter((m) => m.id.includes('aufloesung'));
		expect(auf.map((m) => [m.id, m.art])).toEqual([['aufgabe:aufloesungen', 'anfrage']]);
		expect(aufloesungZurueckziehen(demo.aufloesungen[0].id)).toBe(true);
		expect(meineMeldungen().some((m) => m.id.includes('aufloesung'))).toBe(false);
	});

	it('Auflösung ohne Recht „herausnehmen“: keine Meldung', () => {
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['herausnehmen'];
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, stichtag)).toBe(false);
		expect(live()).toHaveLength(0);
	});
});

describe('meineMeldungen und Gelesen', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Familie Berger: neue Info als Art Info mit Betreff, vorbereitete Meldungen, Aufgaben', () => {
		als('leitung');
		const infoId = infoSenden(
			{ betreff: 'Kekse backen', nachricht: 'Bitte Schürze mit.' },
			'fuechse',
			'Katrin'
		)!;
		// Wer die Info geschickt hat, bekommt keine Meldung dazu.
		expect(meineMeldungen().some((m) => m.id === `info:${infoId}`)).toBe(false);
		anmelden('eltern');
		const liste = meineMeldungen();
		const info = liste.find((m) => m.id === `info:${infoId}`)!;
		expect(info).toMatchObject({
			art: 'info',
			text: 'Neue Info der Füchse: Kekse backen',
			pfad: `/mehr/infos#${infoId}`
		});
		expect(liste[0].id).toBe(`info:${infoId}`); // neueste zuerst
		expect(liste.some((m) => m.id === 'start:lager-2027')).toBe(true);
		expect(liste.some((m) => m.id.startsWith('aufgabe:notfallkarte:k-jonas'))).toBe(true);
		expect(liste.filter((m) => m.art === 'info').every((m) => !m.id.startsWith('aufgabe:'))).toBe(
			true
		);
	});

	it('Info in der Glocke gelesen: Meldung ruhig, die Info selbst bleibt unbestätigt (User 6.12.)', () => {
		// Eine frische Info: `i-1` (12.10.) ist an späteren Stichtagen älter als 30 Tage.
		als('leitung');
		const infoId = infoSenden(
			{ betreff: 'Kekse', nachricht: 'Bitte mitbringen.' },
			'fuechse',
			'Katrin'
		)!;
		anmelden('eltern');
		const info = meineMeldungen().find((m) => m.id === `info:${infoId}`)!;
		expect(istUngelesen(info, gelesenListe())).toBe(true);
		meldungGelesen(info.id);
		// Nur „Gelesen“ bei der Info zählt für den Lesestand der Leitung.
		expect(infoIstGelesen(info.id.slice('info:'.length))).toBe(false);
		const danach = meineMeldungen().find((m) => m.id === info.id)!;
		expect(istUngelesen(danach, gelesenListe())).toBe(false);
	});

	it('alleGelesen: danach nichts mehr ungelesen, beim Kontowechsel eigener Stand', () => {
		anmelden('eltern');
		expect(hatUngelesene(meineMeldungen(), gelesenListe())).toBe(true);
		alleGelesen();
		expect(hatUngelesene(meineMeldungen(), gelesenListe())).toBe(false);
		anmelden('jugend');
		expect(hatUngelesene(meineMeldungen(), gelesenListe())).toBe(true);
	});

	it('Sophie: Minis-Meldung, keine Info-Meldungen', () => {
		anmelden('jugend');
		const liste = meineMeldungen();
		expect(liste.some((m) => m.id === 'start:minisplan' && m.art === 'minis')).toBe(true);
		expect(liste.some((m) => m.art === 'info')).toBe(false);
	});

	it('Katrin: Leitungsraum-Aufgaben, Anmeldungen als Anfrage; erledigt → weg', () => {
		als('leitung');
		const anmeldung = () => meineMeldungen().find((m) => m.id === 'aufgabe:anmeldungen');
		expect(anmeldung()).toMatchObject({ art: 'anfrage', pfad: '/leitung/gruppe#aufnehmen' });
		expect(meineMeldungen().every((m) => !m.id.startsWith('start:'))).toBe(true);
		anmeldungBestaetigen('w-mia');
		expect(anmeldung()).toBeUndefined();
	});

	it('Admin: Löschanfragen als Anfrage', () => {
		als('admin');
		expect(
			meineMeldungen().some((m) => m.id.startsWith('aufgabe:loeschanfragen') && m.art === 'anfrage')
		).toBe(true);
	});

	it('Leitungsperson ohne Rolle (rolleNehmen): kein Absturz, keine Leitungsaufgaben (Review K1)', () => {
		als('admin');
		expect(rolleNehmen('p-sarah', stichtag)).toBe(true);
		als('leitungWichtel');
		expect(() => meineMeldungen()).not.toThrow();
		expect(meineMeldungen().some((m) => m.id.startsWith('aufgabe:'))).toBe(false);
	});

	it('GL zugleich Elternteil: Info von Michael an die Füchse erscheint bei Katrin (Review W1)', () => {
		anmelden('leitung');
		demo.rolle = 'leitung';
		demo.ichId = 'p-michael';
		const infoId = infoSenden(
			{ betreff: 'Kastanien', nachricht: 'Bitte sammeln.' },
			'fuechse',
			'Michael'
		)!;
		expect(demo.infos.find((i) => i.id === infoId)?.vonId).toBe('p-michael');
		anmelden('leitung');
		demo.rolle = 'leitung';
		expect(meineMeldungen().find((m) => m.id === `info:${infoId}`)).toMatchObject({
			art: 'info',
			text: 'Neue Info der Füchse: Kastanien',
			zeit: demo.infos.find((i) => i.id === infoId)!.zeit
		});
		// Aufgaben der Familie Huber (Ben) stehen ebenso in der Glocke.
		demo.kinder.find((k) => k.id === 'k-ben')!.einwilligung = {};
		expect(meineMeldungen().some((m) => m.id.startsWith('aufgabe:notfallkarte:k-ben'))).toBe(true);
	});

	it('GL zugleich Elternteil: eigene Info erzeugt keine Meldung (Review W1)', () => {
		anmelden('leitung');
		demo.rolle = 'leitung';
		const infoId = infoSenden({ betreff: 'Eigene', nachricht: 'Von mir.' }, 'fuechse', 'Katrin')!;
		expect(meineMeldungen().some((m) => m.id === `info:${infoId}`)).toBe(false);
		// Im Familienbereich ebenso.
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-huber';
		expect(meineMeldungen().some((m) => m.id === `info:${infoId}`)).toBe(false);
	});

	it('Aufgabe mit Anzahl: sinkt sie, bleibt sie gelesen; steigt sie, wieder ungelesen (Review W2)', () => {
		als('leitung');
		const aufgabe = () => meineMeldungen().find((m) => m.id === 'aufgabe:anmeldungen')!;
		const zweite = { ...demo.wartend[0], id: 'w-zwei', vorname: 'Lea' };
		demo.wartend.push(zweite);
		expect(aufgabe().anzahl).toBe(2);
		meldungGelesen('aufgabe:anmeldungen');
		expect(istUngelesen(aufgabe(), gelesenListe())).toBe(false);
		expect(anmeldungBestaetigen('w-zwei')).toBeTruthy();
		expect(aufgabe().anzahl).toBe(1);
		expect(istUngelesen(aufgabe(), gelesenListe())).toBe(false);
		demo.wartend.push({ ...zweite, id: 'w-drei' }, { ...zweite, id: 'w-vier' });
		expect(aufgabe().anzahl).toBe(3);
		expect(istUngelesen(aufgabe(), gelesenListe())).toBe(true);
		alleGelesen();
		expect(istUngelesen(aufgabe(), gelesenListe())).toBe(false);
	});
});

describe('Review-Kleinpunkte 5 und 8', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		als('leitung');
	});

	it('Absagen, Zurücknehmen, erneut Absagen: wieder ungelesen', () => {
		terminAbsagen('f-1016');
		anmelden('eltern');
		meldungGelesen('termin:f-1016:abgesagt');
		expect(gelesenListe()).toContain('termin:f-1016:abgesagt');
		als('leitung');
		absageZuruecknehmen('f-1016');
		expect(Object.values(demo.gelesenJe).flat()).not.toContain('termin:f-1016:abgesagt');
		terminAbsagen('f-1016');
		anmelden('eltern');
		const m = meineMeldungen().find((x) => x.id === 'termin:f-1016:abgesagt')!;
		expect(istUngelesen(m, gelesenListe())).toBe(true);
	});

	it('Empfänger nur über aktive Kinder (gesperrte zählen nicht)', () => {
		for (const k of demo.kinder.filter((k) => k.eltern.includes('k-familie-huber')))
			k.status = 'gesperrt';
		expect(familienKennungenDerGruppe('fuechse')).not.toContain('k-familie-huber');
		expect(familienKennungenDerGruppe('fuechse')).toContain('k-familie-berger');
		const termin = demo.termine.find((t) => t.fuer?.length);
		if (termin) {
			for (const k of demo.kinder.filter((k) => termin.fuer!.includes(k.id))) k.status = 'gesperrt';
			expect(kennungenFuerTermin(termin.id)).toEqual([]);
		} else {
			const id = 'f-fuer';
			demo.termine.push({ ...demo.termine[0], id, fuer: ['k-ben'] });
			expect(kennungenFuerTermin(id)).toEqual([]);
		}
	});
});

describe('erledigteAufgabenVergessen (Nachkontrolle P5)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('räumt nur aufgabe:-Einträge, deren Basis-ID nicht mehr aktiv ist, und schreibt sonst nicht', () => {
		anmelden('eltern');
		demo.gelesenJe['k-familie-berger'] = [
			'aufgabe:anmeldungen@2',
			'aufgabe:notfallkarte:k-ben',
			'aufgabe:wechsel@1',
			'info:i-1',
			'termin:t-1:abgesagt'
		];
		erledigteAufgabenVergessen(['aufgabe:wechsel', 'info:i-1']);
		expect(demo.gelesenJe['k-familie-berger']).toEqual([
			'aufgabe:wechsel@1',
			'info:i-1',
			'termin:t-1:abgesagt'
		]);
		const vorher = demo.gelesenJe['k-familie-berger'];
		erledigteAufgabenVergessen(['aufgabe:wechsel']);
		// Idempotent: nichts zu räumen, dieselbe Liste bleibt stehen.
		expect(demo.gelesenJe['k-familie-berger']).toBe(vorher);
		// Andere Konten bleiben unberührt.
		demo.gelesenJe['k-sophie'] = ['aufgabe:x'];
		erledigteAufgabenVergessen([]);
		expect(demo.gelesenJe['k-sophie']).toEqual(['aufgabe:x']);
	});

	it('Anmeldungen: gelesen, alle bestätigt, später zwei neue → wieder ungelesen', () => {
		als('leitung');
		const mia = { ...demo.wartend[0] };
		demo.wartend.push({ ...mia, id: 'w-zwei' });
		const aufgabe = () => meineMeldungen().find((m) => m.id === 'aufgabe:anmeldungen');
		meldungGelesen('aufgabe:anmeldungen');
		anmeldungBestaetigen('w-mia');
		anmeldungBestaetigen('w-zwei');
		expect(aufgabe()).toBeUndefined();
		erledigteAufgabenVergessen(meineMeldungen().map((m) => m.id));
		demo.wartend.push({ ...mia, id: 'w-a' }, { ...mia, id: 'w-b' });
		expect(aufgabe()!.anzahl).toBe(2);
		expect(istUngelesen(aufgabe()!, gelesenListe())).toBe(true);
	});
});
