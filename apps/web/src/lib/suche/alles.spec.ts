import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Ansicht } from '../demo/konten';
import { bereichBetreten } from '../demo/bereich.svelte';
import { kinderDesKontos } from '../demo/familie.svelte';
import { anmelden } from '../demo/sitzung.svelte';
import { demo, demoZuruecksetzen } from '../demo/zustand.svelte';
import { kontoVerwaltet } from '../echt/offen.svelte';
import { seiteOffen } from '../echt/wege';
import { icons } from '../icons';
import { geraet } from '../testraum/art';
import type { Bestand } from '../testraum/kinder';
import type { KontoStand, RollenArt } from '../testraum/konto';
import { kontoStand } from '../testraum/kontoStand.svelte';
import { appSuche, oftGebraucht, suchtKinderAmServer } from './alles';

const seiten = Object.keys(import.meta.glob('../../routes/**/+page.svelte')).map(
	(p) => p.replace('../../routes', '').replace('/+page.svelte', '') || '/'
);
/** Muster der Seite zu einem Pfad, feste Abschnitte vor `[id]`. */
const routeVon = (pfad: string): string | undefined => {
	const teile = pfad.split(/[?#]/)[0].split('/');
	return seiten
		.filter((s) => {
			const m = s.split('/');
			return m.length === teile.length && m.every((x, i) => x.startsWith('[') || x === teile[i]);
		})
		.sort((a, b) => a.split('[').length - b.split('[').length)[0];
};
const finden = (wort: string, bestand: Bestand | null = null) =>
	appSuche(wort, bestand).flatMap((b) => b.treffer.map((t) => ({ ...t, block: b.titel })));
const titel = (wort: string) => finden(wort).map((t) => t.titel);
const bloecke = (wort: string) => appSuche(wort).map((b) => b.titel);

/** Jeder Buchstabe und ein paar ganze Wörter: ein guter Querschnitt durch alles. */
const WOERTER = [...'abcdefghijklmnoprstuvwz', 'lager', 'gruppe', 'info', 'kind', 'spiel', 'neu'];
const alleTreffer = (bestand: Bestand | null = null) => [
	...WOERTER.flatMap((w) => finden(w, bestand)),
	...oftGebraucht()[0].treffer
];

beforeEach(() => demoZuruecksetzen());
afterEach(() => {
	geraet.echt = false;
	kontoStand.wert = undefined;
	demoZuruecksetzen();
});

describe('Testversion', () => {
	const ansichten: Ansicht[] = [
		'eltern',
		'jugend',
		'leitung',
		'minis',
		'verantwortlich',
		'admin',
		'grossfamilie'
	];
	for (const ansicht of ansichten)
		it(`${ansicht}: jeder Treffer hat Seite und Bild, höchstens vier je Block`, () => {
			anmelden(ansicht);
			for (const t of alleTreffer()) {
				expect(routeVon(t.pfad), t.pfad).toBeDefined();
				expect(t.icon in icons, t.icon).toBe(true);
			}
			for (const w of WOERTER)
				for (const b of appSuche(w)) expect(b.treffer.length).toBeLessThanOrEqual(4);
			expect(oftGebraucht()[0].treffer.length).toBeGreaterThanOrEqual(4);
		});

	for (const ansicht of ['eltern', 'jugend', 'grossfamilie'] as const)
		it(`${ansicht}: findet nichts aus dem Leitungsraum und keine fremden Kinder`, () => {
			anmelden(ansicht);
			for (const t of alleTreffer()) expect(t.pfad, t.titel).not.toMatch(/^\/leitung/);
			const eigene = new Set(kinderDesKontos().map((k) => k.id));
			for (const k of demo.kinder)
				for (const t of finden(k.vorname).filter((t) => t.block === 'Kinder'))
					expect(eigene.has(t.pfad.split('/').at(-1)!), t.titel).toBe(true);
		});

	it('Leitung findet ihre Kinder, der Nachname steht nicht in der Liste', () => {
		anmelden('admin');
		const kind = demo.kinder.find((k) => k.status === 'aktiv' && k.nachname)!;
		const treffer = finden(`${kind.vorname} ${kind.nachname}`);
		expect(treffer.map((t) => t.pfad)).toContain(`/leitung/gruppe/${kind.id}`);
		for (const t of treffer.filter((t) => t.block === 'Kinder'))
			expect(t.titel).not.toContain(kind.nachname);
	});

	it('nur Minis-Verantwortliche: keine Jungschar-Kinder, keine Rezepte', () => {
		anmelden('minis');
		for (const t of alleTreffer())
			expect(t.pfad, t.titel).not.toMatch(/^\/leitung\/(gruppe|rezepte)/);
	});

	it('GL mit Eltern-Konto: auch im Familienbereich findet sie ihre Werkzeuge', () => {
		anmelden('leitung');
		bereichBetreten('familie');
		expect(finden('anwesenheit').some((t) => t.pfad.startsWith('/leitung'))).toBe(true);
	});

	it('das eigene Lager steht vor den Spielen dazu, Spiele vor bloßen Erwähnungen', () => {
		anmelden('eltern');
		const lager = bloecke('lager');
		expect(lager[0]).toBe('Termine und Aktionen');
		expect(lager).toContain('Ideenkiste');
	});

	it('Infos, Briefe und Alben sind dabei', () => {
		anmelden('admin');
		expect(bloecke('album')).toContain('Fotos');
		expect(bloecke('elternbrief')).toContain('Infos und Briefe');
	});

	it('Umlaute und verwandte Wörter', () => {
		anmelden('eltern');
		expect(titel('fundbuero')).toContain('Fundbüro');
		expect(titel('passwort')).toContain('Konto & Sicherheit');
		expect(bloecke('gibt es nicht')).toEqual([]);
		expect(appSuche('   ')).toEqual([]);
	});

	it('gleichnamige Termine stehen nur einmal da, der nächste zuerst', () => {
		anmelden('admin');
		const termine = finden('gruppenstunde').filter((t) => t.pfad.startsWith('/kalender?'));
		expect(termine.length).toBeGreaterThan(0);
		expect(new Set(termine.map((t) => t.titel)).size).toBe(termine.length);
	});
});

describe('echtes Konto', () => {
	const konto = (rollen: RollenArt[], mehr: Partial<KontoStand> = {}): void => {
		geraet.echt = true;
		kontoStand.wert = {
			id: 'k',
			email: 'a@example.org',
			name: 'Probe',
			testkonto: false,
			testbereich: false,
			stark: true,
			faktor: { aktiv: true, notfallcodes: 0 },
			passkeys: 1,
			rollen: rollen.map((art) => ({ art, gruppe: 'g1', gruppenname: 'Füchse' })),
			anfragen: [],
			kinder: [],
			...mehr
		};
		demo.rolle = demo.hauptrolle = kontoVerwaltet() ? 'leitung' : 'eltern';
	};
	const kind = (id: string, mehr = {}) =>
		({
			id,
			vorname: 'Paula',
			nachname: 'Probe',
			rufname: '',
			status: 'aktiv',
			gruppen: ['g1'],
			leitung: true,
			...mehr
		}) as unknown as Bestand['kinder'][number];
	const bestand: Bestand = {
		gruppen: [
			{
				id: 'g1',
				name: 'Füchse',
				symbol: '',
				alterVon: null,
				alterBis: null,
				stand: 1,
				leitung: true
			}
		],
		kinder: [kind('eins'), kind('fremd', { leitung: false }), kind('weg', { status: 'gesperrt' })]
	};

	for (const rolle of ['eltern', 'jugend', 'gl', 'minis', 'verantwortlich', 'admin'] as const)
		it(`${rolle}: jeder Treffer führt auf eine Seite, die offen ist`, () => {
			konto([rolle]);
			for (const t of alleTreffer(bestand)) {
				const route = routeVon(t.pfad);
				expect(route, t.pfad).toBeDefined();
				expect(seiteOffen(route!, kontoVerwaltet() ? 'verwaltung' : 'alle'), t.pfad).toBe(true);
			}
		});

	it('nur die Leitung holt Kinder vom Server, Familien und schwache Sitzungen nicht', () => {
		konto(['eltern']);
		expect(suchtKinderAmServer()).toBe(false);
		konto(['gl'], { stark: false });
		expect(suchtKinderAmServer()).toBe(false);
		konto(['gl']);
		expect(suchtKinderAmServer()).toBe(true);
		konto(['admin']);
		expect(suchtKinderAmServer()).toBe(true);
	});

	it('Leitung: nur geleitete, aktive Kinder; kein Name in der Adresse', () => {
		konto(['gl']);
		const kinder = finden('paula', bestand).filter((t) => t.block === 'Kinder');
		expect(kinder.map((t) => t.pfad)).toEqual(['/leitung/gruppe?gruppe=g1&kind=eins#kinder']);
	});

	it('Familie findet das eigene Kind und keine Kinder aus dem Testbestand', () => {
		konto(['eltern'], { kinder: [{ id: 'x', vorname: 'Quirin', art: 'eltern' }] });
		expect(finden('quirin').map((t) => t.pfad)).toEqual(['/konto/kinder']);
		for (const k of demo.kinder)
			expect(finden(k.vorname).filter((t) => t.block === 'Kinder')).toEqual([]);
	});
});
