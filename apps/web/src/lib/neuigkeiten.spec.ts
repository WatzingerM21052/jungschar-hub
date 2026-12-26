import { describe, expect, it } from 'vitest';
import { aktionenAm, type AktionDetail } from './demo/aktionen';
import { albenAm, type Album } from './demo/galerie';
import { startInfos, type GruppenInfo } from './demo/infos';
import { zeitVor } from './demo/termine';
import { tagPlus } from './leitung';
import { albumAlsNeuigkeitErlaubt, neuigkeitenFuer, NEUIGKEIT_TAGE } from './neuigkeiten';

/*
 * Neuigkeiten der Startseite (Rework P6, Spez. §3 und §6): je Rolle, Sichtbarkeit
 * der Alben, 30-Tage-Grenze, und die Startdaten für jeden Stichtag vom 13.10.
 * bis 12.12. (R6).
 */
const HEUTE = '2026-11-10';

const aktion = (id: string, vorTagen: number, schlussIn: number): AktionDetail => ({
	...aktionenAm(HEUTE)[0],
	id,
	titel: `Aktion ${id}`,
	beginn: '2026-12-05T09:00',
	ende: '2026-12-05T17:00',
	plaetze: 30,
	angemeldet: 5,
	anmeldeschluss: tagPlus(HEUTE, schlussIn),
	ausgeschrieben: zeitVor(HEUTE, vorTagen)
});
const album = (id: string, vorTagen: number, sichtbarkeit: Album['sichtbarkeit']): Album => ({
	id,
	titel: `Album ${id}`,
	datum: 'Oktober 2026',
	anzahl: 12,
	farbe: '#007883',
	sichtbarkeit,
	veroeffentlicht: zeitVor(HEUTE, vorTagen, 17, 30)
});
const info = (id: string, gruppe: string, vorTagen: number): GruppenInfo => ({
	id,
	gruppe,
	betreff: `Betreff ${id}`,
	text: 'Der Text der Info steht nie in einer Neuigkeit.',
	von: 'Michael',
	zeit: zeitVor(HEUTE, vorTagen, 18, 20)
});

const fuer = (
	rolle: 'eltern' | 'jugend' | 'leitung',
	teile: Partial<{ infos: GruppenInfo[]; aktionen: AktionDetail[]; alben: Album[] }>,
	gruppen = ['fuechse']
) =>
	neuigkeitenFuer({ rolle, gruppen, infos: [], aktionen: [], alben: [], heute: HEUTE, ...teile });

describe('neuigkeitenFuer: Infos', () => {
	const infos = [info('i-a', 'fuechse', 2), info('i-b', 'wichtel', 1)];

	it('Eltern sehen nur Infos an die Gruppen ihrer Kinder', () => {
		expect(fuer('eltern', { infos }).map((n) => n.id)).toEqual(['info:i-a']);
		expect(fuer('eltern', { infos }, ['fuechse', 'wichtel']).map((n) => n.id)).toEqual([
			'info:i-b',
			'info:i-a'
		]);
	});

	it('Jugendliche, Mitglieder und die Leitung sehen keine Infos', () => {
		expect(fuer('jugend', { infos })).toEqual([]);
		expect(fuer('leitung', { infos })).toEqual([]);
	});

	it('zeigt Betreff, Gruppe und den Link zur Info, nie den Text', () => {
		const [n] = fuer('eltern', { infos });
		expect(n).toMatchObject({
			art: 'info',
			titel: 'Betreff i-a',
			unter: 'Info der Füchse',
			pfad: '/mehr/infos#i-a'
		});
		expect(JSON.stringify(n)).not.toContain('Der Text der Info');
	});
});

describe('neuigkeitenFuer: Aktionen', () => {
	it('nur mit offener Anmeldung, mit Zeitraum und Status', () => {
		const liste = fuer('jugend', { aktionen: [aktion('offen', 3, 10), aktion('zu', 2, -1)] });
		expect(liste.map((n) => n.id)).toEqual(['aktion:offen']);
		expect(liste[0]).toMatchObject({
			titel: 'Aktion offen',
			unter: 'Sa, 5. Dezember 2026 · Anmeldung offen',
			pfad: '/aktionen/offen'
		});
	});

	it('am Tag des Anmeldeschlusses noch da, am Tag danach nicht mehr', () => {
		expect(fuer('eltern', { aktionen: [aktion('heute', 3, 0)] })).toHaveLength(1);
		expect(fuer('eltern', { aktionen: [aktion('gestern', 3, -1)] })).toHaveLength(0);
	});
});

describe('neuigkeitenFuer: Alben', () => {
	const alben = [
		album('dabei', 1, 'teilnehmende'),
		album('alle', 2, 'jungschar'),
		album('offen', 3, 'oeffentlich')
	];

	it('Eltern und Jugendliche sehen keine Alben „Nur wer dabei war“', () => {
		for (const rolle of ['eltern', 'jugend'] as const)
			expect(fuer(rolle, { alben }).map((n) => n.id)).toEqual(['album:alle', 'album:offen']);
		expect(albumAlsNeuigkeitErlaubt({ sichtbarkeit: 'teilnehmende' }, 'eltern')).toBe(false);
	});

	it('die Leitung sieht alle Alben', () => {
		expect(fuer('leitung', { alben }).map((n) => n.id)).toEqual([
			'album:dabei',
			'album:alle',
			'album:offen'
		]);
	});

	it('Titel, Anzahl der Fotos und der Link zur Galerie', () => {
		expect(fuer('eltern', { alben })[0]).toMatchObject({
			titel: 'Neues Album: Album alle',
			unter: '12 Fotos',
			pfad: '/galerie'
		});
	});
});

describe('neuigkeitenFuer: Grenzen und Reihenfolge', () => {
	it(`höchstens ${NEUIGKEIT_TAGE} Tage alt`, () => {
		const liste = fuer('eltern', {
			alben: [album('alt', 31, 'jungschar'), album('grenze', 30, 'jungschar')]
		});
		expect(liste.map((n) => n.id)).toEqual(['album:grenze']);
	});

	it('nichts aus der Zukunft, heute Abend zählt aber', () => {
		const liste = fuer('eltern', {
			alben: [album('morgen', -1, 'jungschar'), album('heute', 0, 'jungschar')]
		});
		expect(liste.map((n) => n.id)).toEqual(['album:heute']);
	});

	it('neueste zuerst über alle Arten', () => {
		const liste = fuer('eltern', {
			infos: [info('i-a', 'fuechse', 4)],
			aktionen: [aktion('a', 1, 10)],
			alben: [album('b', 2, 'jungschar')]
		});
		expect(liste.map((n) => n.id)).toEqual(['aktion:a', 'album:b', 'info:i-a']);
	});
});

describe('Startdaten an jedem Stichtag (R6)', () => {
	const tage: string[] = [];
	for (let tag = '2026-10-13'; tag <= '2026-12-12'; tag = tagPlus(tag, 1)) tage.push(tag);

	it('deckt das ganze Fenster ab', () => {
		expect(tage).toHaveLength(61);
	});

	it.each(tage)('%s: Eltern haben frische Neuigkeiten aus den letzten 30 Tagen', (heute) => {
		const liste = neuigkeitenFuer({
			rolle: 'eltern',
			gruppen: ['fuechse', 'minis'],
			infos: startInfos(heute),
			aktionen: aktionenAm(heute),
			alben: albenAm(heute),
			heute
		});
		const ids = liste.map((n) => n.id);
		expect(liste.length).toBeGreaterThanOrEqual(2);
		// Die Laternen-Info (3 Tage alt) steht immer ganz oben.
		expect(ids[0]).toBe('info:i-1');
		// Das Jungscharlager ist bis 31.3.2027 offen und frisch ausgeschrieben.
		expect(ids).toContain('aktion:lager-2027');
		expect(ids).toContain('album:erntedank');
		// Lager 2026 ist älter als 30 Tage, „Jungschar-Start“ nur für wer dabei war.
		expect(ids).not.toContain('album:lager-2026');
		expect(ids).not.toContain('album:start');
		const ende = new Date(`${heute}T23:59:59`).getTime();
		for (const n of liste) {
			expect(Date.parse(n.zeit)).toBeLessThanOrEqual(ende);
			expect(`${n.titel} ${n.unter}`).not.toMatch(/Berger|Leitner/);
		}
	});

	it.each(tage)('%s: Jugendliche sehen Aktionen und Alben, aber keine Info', (heute) => {
		const liste = neuigkeitenFuer({
			rolle: 'jugend',
			gruppen: ['minis'],
			infos: startInfos(heute),
			aktionen: aktionenAm(heute),
			alben: albenAm(heute),
			heute
		});
		expect(liste.some((n) => n.art === 'info')).toBe(false);
		expect(liste.length).toBeGreaterThanOrEqual(2);
	});
});
