import { describe, expect, it } from 'vitest';
import {
	eintragAktiv,
	hauptNavigation,
	menueNavigation,
	handyNavigation,
	istAktiv,
	navPfad,
	nurMinisErlaubt,
	ohneBasis,
	pcKategorien,
	kategorieAktiv,
	type NavEintrag,
	type PcBlock,
	type PcKategorie,
	footerLinks,
	profilMenue,
	profilAktionIcons
} from './navigation';
import { rollen } from './demo/konten';
import { wortschatz } from './wortschatz';
import { startKonten, startPersonen } from './demo/verwaltung';
import { elternKontoVon } from './verwaltung/doppelrolle';
import { icons as iconSatz } from './icons';
import { artIcon, artReihenfolge } from './meldungen';
import { leitungsWerkzeuge } from './verwaltung/rechte';

const person = (id: string) => startPersonen.find((p) => p.id === id)!;

const titel = (k: ReturnType<typeof menueNavigation>) => k.map((x) => x.titel);
const labels = (k: ReturnType<typeof menueNavigation>, id: string) =>
	k.find((x) => x.id === id)?.eintraege.map((e) => e.label);
const familie = ['Meine Kinder', 'Neuigkeiten', wortschatz.abenteuerPass.name];

describe('Navigation', () => {
	it('enthält keine einzelnen Termine oder Aktionen als Menüpunkt', () => {
		const pc = pcKategorien('leitung', true, [
			'gruppe',
			'planen',
			'minis',
			'aktionen',
			'verwaltung'
		]).flatMap((b) =>
			b.art === 'punkt' ? [b.eintrag.label] : [b.titel, ...b.eintraege.map((e) => e.label)]
		);
		const alle = [
			...handyNavigation.map((e) => e.label),
			...pc,
			...profilMenue().map((e) => e.label)
		];
		for (const label of alle) expect(label).not.toMatch(/\d{4}|Lager|Sternsingen/);
	});

	it('führt die Hilfe immer im Profilmenü und im Footer mit (Rework P4)', () => {
		expect(profilMenue().some((e) => e.pfad === '/hilfe')).toBe(true);
		expect(footerLinks.some((e) => e.pfad === '/hilfe')).toBe(true);
	});

	it('markiert Start nur auf der Startseite', () => {
		expect(istAktiv('/', '/')).toBe(true);
		expect(istAktiv('/', '/kalender')).toBe(false);
	});

	it('markiert Bereiche auch auf Unterseiten', () => {
		expect(istAktiv('/aktionen', '/aktionen/lager-2027')).toBe(true);
		expect(istAktiv('/minis', '/minis-archiv')).toBe(false);
	});

	it('markiert Übersichten nur exakt', () => {
		expect(istAktiv('/leitung', '/leitung', true)).toBe(true);
		expect(istAktiv('/leitung', '/leitung/minis', true)).toBe(false);
		expect(istAktiv('/leitung/minis', '/leitung/minis')).toBe(true);
	});

	it('entfernt den Basispfad von GitHub Pages', () => {
		expect(ohneBasis('/jungschar-hub/kalender', '/jungschar-hub/')).toBe('/kalender');
		expect(ohneBasis('/jungschar-hub', '/jungschar-hub')).toBe('/');
		expect(ohneBasis('/minis', '')).toBe('/minis');
	});

	it('hat je Kontoart genau vier Punkte in der unteren Leiste', () => {
		for (const rolle of rollen) expect(hauptNavigation(rolle)).toHaveLength(4);
		expect(hauptNavigation('eltern').map((e) => e.label)).toEqual([
			'Start',
			'Kalender',
			'Aktivitäten',
			'Menü'
		]);
		expect(hauptNavigation('jugend')).toEqual(hauptNavigation('eltern'));
		expect(hauptNavigation('leitung').map((e) => e.label)).toEqual([
			'Leitungsraum',
			'Kalender',
			'Aktivitäten',
			'Menü'
		]);
	});

	it('Aktivitäten ist auch auf Aktionen und Minis aktiv, Menü auf seinen Zielen', () => {
		const [, , aktivitaeten, menue] = hauptNavigation('eltern');
		for (const p of ['/aktivitaeten', '/aktionen', '/aktionen/lager-2027', '/minis'])
			expect(eintragAktiv(aktivitaeten, p)).toBe(true);
		expect(eintragAktiv(aktivitaeten, '/kalender')).toBe(false);
		for (const p of [
			'/mehr',
			'/mehr/kinder/k-ben',
			'/spiele',
			'/spiele/uno',
			'/fundbuero',
			'/galerie',
			'/hilfe',
			'/einstellungen'
		])
			expect(eintragAktiv(menue, p)).toBe(true);
		expect(eintragAktiv(menue, '/minis')).toBe(false);
		const leitungsraum = hauptNavigation('leitung')[0];
		expect(eintragAktiv(leitungsraum, '/leitung/aktionen')).toBe(true);
	});

	it('führt Eltern zu „Meine Kinder“, Jugendliche und Mitglieder zu „Meine Daten“ (Paket 4)', () => {
		const kinder = menueNavigation('eltern', false, [])
			.flatMap((k) => k.eintraege)
			.find((e) => e.label === 'Meine Kinder');
		expect(kinder?.pfad).toBe('/mehr/kinder');
		expect(menueNavigation('jugend', false, [])[0].eintraege[0]).toMatchObject({
			label: 'Meine Daten',
			pfad: '/mehr/kinder'
		});
		expect(
			menueNavigation('leitung', false, ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung'])
				.flatMap((k) => k.eintraege)
				.some((e) => e.pfad === '/mehr/kinder')
		).toBe(false);
	});

	it('GL zugleich Elternteil: untere Leiste bleibt bei vier, mitFamilie sonst wirkungslos', () => {
		expect(hauptNavigation('leitung')).toHaveLength(4);
		expect(pcKategorien('eltern', true, [])).toEqual(pcKategorien('eltern', false, []));
		expect(pcKategorien('leitung', false, [])).not.toEqual(pcKategorien('leitung', true, []));
		expect(menueNavigation('jugend', true, [])).toEqual(menueNavigation('jugend', false, []));
	});

	it('hält den Leitungsraum am Handy auf allen Leitungsseiten aktiv', () => {
		const raum = hauptNavigation('leitung')[0];
		expect(eintragAktiv(raum, '/leitung')).toBe(true);
		expect(eintragAktiv(raum, '/leitung/gruppe/k-lena')).toBe(true);
		expect(eintragAktiv(raum, '/kalender')).toBe(false);
	});

	it('enthält auch je Rolle keine einzelnen Termine oder Aktionen', () => {
		const alleWerkzeuge = ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung'] as const;
		for (const rolle of rollen) {
			const alle = [
				...hauptNavigation(rolle),
				...pcKategorien(rolle, true, alleWerkzeuge).flatMap((b) =>
					b.art === 'punkt' ? [b.eintrag] : b.eintraege
				),
				...menueNavigation(rolle, true, alleWerkzeuge).flatMap((k) => k.eintraege)
			];
			for (const e of alle) expect(e.label).not.toMatch(/\d{4}|Lager|Sternsingen/);
		}
		for (const e of hauptNavigation('leitung'))
			expect(e.label).not.toMatch(/\d{4}|Lager|Sternsingen/);
	});
});

describe('menueNavigation (Rework P2)', () => {
	it('Eltern: Mein Bereich mit Familienpunkten, Entdecken, keine Organisation', () => {
		const k = menueNavigation('eltern', false, []);
		expect(titel(k)).toEqual(['Mein Bereich', 'Entdecken']);
		expect(labels(k, 'bereich')).toEqual(familie);
		expect(labels(k, 'entdecken')).toEqual(['Galerie', 'Ideenkiste', 'Fundbüro', 'Archiv']);
		// Konto & Hilfe ist seit Rework P4 das Profilmenü.
		expect(labels(k, 'konto')).toBeUndefined();
	});
	it('Jugend und Mitglieder: Meine Daten', () => {
		expect(labels(menueNavigation('jugend', false, []), 'bereich')).toEqual(['Meine Daten']);
	});
	it('GL ohne Elternkonto: kein Mein Bereich, Organisation nach Werkzeugen', () => {
		const k = menueNavigation('leitung', false, ['gruppe', 'planen', 'aktionen']);
		expect(titel(k)).toEqual(['Entdecken', 'Organisation']);
		expect(labels(k, 'organisation')).toEqual(['Gruppe', 'Elternbriefe', 'Anmeldungen & Küche']);
	});
	it('GL mit Elternkonto (Katrin): Mein Bereich mit Familienpunkten', () => {
		const k = menueNavigation('leitung', true, ['gruppe', 'planen', 'aktionen']);
		expect(labels(k, 'bereich')).toEqual(familie);
	});
	it('nur Minis (Markus): Organisation nur mit dem Minis-Plan', () => {
		expect(labels(menueNavigation('leitung', false, ['minis']), 'organisation')).toEqual([
			wortschatz.minisDienstplan.name
		]);
	});
	it('Verantwortliche und Admin: alle fünf Werkzeuge in fester Reihenfolge (über leitungsWerkzeuge)', () => {
		for (const id of ['p-theresa', 'p-johanna']) {
			const k = menueNavigation('leitung', false, leitungsWerkzeuge(person(id)));
			expect(k.find((x) => x.id === 'organisation')?.eintraege.map((e) => e.pfad)).toEqual([
				'/leitung/gruppe',
				'/leitung/elternbriefe',
				'/leitung/minis',
				'/leitung/aktionen',
				'/leitung/verwaltung'
			]);
		}
	});
	it('Sarah (GL mit Minis) und Markus (nur Minis) über leitungsWerkzeuge', () => {
		expect(
			labels(
				menueNavigation('leitung', false, leitungsWerkzeuge(person('p-sarah'))),
				'organisation'
			)
		).toEqual(['Gruppe', 'Elternbriefe', wortschatz.minisDienstplan.name, 'Anmeldungen & Küche']);
		expect(
			labels(
				menueNavigation('leitung', false, leitungsWerkzeuge(person('p-markus'))),
				'organisation'
			)
		).toEqual([wortschatz.minisDienstplan.name]);
	});
	it('Negativ: ohne Leitungsrolle nie Organisation, auch wenn Werkzeuge übergeben werden', () => {
		for (const rolle of ['eltern', 'jugend'] as const)
			expect(
				menueNavigation(rolle, false, ['verwaltung']).some((x) => x.id === 'organisation')
			).toBe(false);
	});
	it('jede Zeile hat einen Hinweis, keine Zahlen (keine Zähler)', () => {
		const k = menueNavigation('leitung', true, [
			'gruppe',
			'planen',
			'minis',
			'aktionen',
			'verwaltung'
		]);
		for (const e of k.flatMap((x) => x.eintraege)) {
			expect(e.hinweis.length).toBeGreaterThan(0);
			expect(e.label + e.hinweis).not.toMatch(/\d/);
		}
	});
});

const alleW = ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung'] as const;
const kats = (b: PcBlock[]) => b.filter((x): x is PcKategorie => x.art === 'kategorie');
const struktur = (b: PcBlock[]) =>
	b.map((x) =>
		x.art === 'punkt' ? x.eintrag.label : `${x.titel}:${x.eintraege.map((e) => e.label).join(',')}`
	);
const ziele = (b: PcBlock[]) =>
	b.flatMap((x) =>
		x.art === 'punkt' ? [x.eintrag.pfad] : [x.pfad, ...x.eintraege.map((e) => e.pfad)]
	);

describe('pcKategorien (Rework P3)', () => {
	it('Eltern: Start, Kalender, Aktivitäten, Mein Bereich, Entdecken', () => {
		expect(struktur(pcKategorien('eltern', false, []))).toEqual([
			wortschatz.start.name,
			'Kalender',
			`Aktivitäten:${wortschatz.aktionen.name},Minis`,
			`Mein Bereich:${familie.join(',')}`,
			'Entdecken:Galerie,Ideenkiste,Fundbüro,Archiv'
		]);
	});

	it('Jugend: Mein Bereich mit nur „Meine Daten“ führt direkt dorthin', () => {
		const bereich = kats(pcKategorien('jugend', false, [])).find((k) => k.id === 'bereich')!;
		expect(bereich.eintraege.map((e) => e.label)).toEqual(['Meine Daten']);
		expect(bereich.pfad).toBe('/mehr/kinder');
	});

	it('Leitung: Leitungsraum statt Start, Organisation nach Werkzeugen', () => {
		const b = pcKategorien('leitung', false, alleW);
		expect(b[0]).toMatchObject({ art: 'punkt', eintrag: { label: 'Leitungsraum', exakt: true } });
		const org = kats(b).find((k) => k.id === 'organisation')!;
		expect(org.pfad).toBe('/organisation');
		expect(org.eintraege.map((e) => e.id)).toEqual([
			'gruppe',
			'elternbriefe',
			'minisplan',
			'leitung-aktionen',
			'verwaltung'
		]);
		expect(kats(b).some((k) => k.id === 'bereich')).toBe(false);
	});

	it('Minis-Verantwortlicher (Markus): Organisation nur mit Dienstplan, direkt dorthin', () => {
		const w = leitungsWerkzeuge(person('p-markus'));
		const org = kats(pcKategorien('leitung', false, w)).find((k) => k.id === 'organisation')!;
		expect(org.eintraege.map((e) => e.id)).toEqual(['minisplan']);
		expect(org.pfad).toBe('/leitung/minis');
	});

	it('GL zugleich Elternteil (Katrin): Mein Bereich mit Familienpunkten', () => {
		const w = leitungsWerkzeuge(person('p-katrin'));
		const bereich = kats(pcKategorien('leitung', true, w)).find((k) => k.id === 'bereich')!;
		expect(bereich.eintraege.map((e) => e.label)).toEqual(familie);
		expect(bereich.pfad).toBe('/mein-bereich');
	});

	it('Leitung ohne Werkzeug: keine Organisation', () => {
		expect(kats(pcKategorien('leitung', false, [])).some((k) => k.id === 'organisation')).toBe(
			false
		);
	});

	it('Negativ: ohne Leitungsrolle nie Organisation, auch mit übergebenen Werkzeugen', () => {
		for (const rolle of ['eltern', 'jugend'] as const)
			expect(kats(pcKategorien(rolle, true, alleW)).some((k) => k.id === 'organisation')).toBe(
				false
			);
	});

	it('geht keinen Zugang verloren: alle Ziele der alten PC-Seitenleiste kommen vor', () => {
		// Feste Liste aus der alten PC-Seitenleiste (vor P3), nicht daraus abgeleitet,
		// weil `pcKategorien` selbst auf `menueNavigation` aufbaut.
		const alt: Record<string, string[]> = {
			eltern: [
				'/',
				'/kalender',
				'/aktionen',
				'/minis',
				'/mehr/kinder',
				'/mehr/infos',
				'/mehr/pass',
				'/spiele',
				'/fundbuero',
				'/galerie'
			],
			jugend: [
				'/',
				'/kalender',
				'/aktionen',
				'/minis',
				'/mehr/kinder',
				'/spiele',
				'/fundbuero',
				'/galerie'
			],
			leitung: [
				'/leitung',
				'/kalender',
				'/aktionen',
				'/minis',
				'/spiele',
				'/fundbuero',
				'/galerie'
			],
			'leitung+familie': [
				'/leitung',
				'/kalender',
				'/aktionen',
				'/minis',
				'/mehr/kinder',
				'/mehr/infos',
				'/mehr/pass',
				'/spiele',
				'/fundbuero',
				'/galerie'
			]
		};
		for (const rolle of rollen)
			for (const p of alt[rolle])
				expect(ziele(pcKategorien(rolle, false, [])), `${rolle}: ${p}`).toContain(p);
		for (const p of alt['leitung+familie'])
			expect(ziele(pcKategorien('leitung', true, [])), `leitung+familie: ${p}`).toContain(p);
		// Zusätzlich die Leitungswerkzeuge (früher nur über Leitungsraum/Menü erreichbar):
		for (const p of [
			'/leitung/gruppe',
			'/leitung/minis',
			'/leitung/aktionen',
			'/leitung/verwaltung'
		])
			expect(ziele(pcKategorien('leitung', false, alleW))).toContain(p);
	});

	it('enthält alle Ziele aus Menü und Handy-Leiste', () => {
		for (const rolle of rollen)
			for (const mitFamilie of [false, true]) {
				const pc = ziele(pcKategorien(rolle, mitFamilie, alleW));
				const soll = [
					...hauptNavigation(rolle)
						.map((e) => e.pfad)
						.filter((p) => p !== '/mehr'),
					...menueNavigation(rolle, mitFamilie, alleW).flatMap((k) =>
						k.eintraege.map((e) => e.pfad)
					)
				];
				for (const z of soll) expect(pc, `${rolle}/${mitFamilie}: ${z}`).toContain(z);
			}
	});

	it('Kategorie ist aktiv auf Übersicht und Einträgen, Leitungsraum nur exakt', () => {
		const b = pcKategorien('leitung', false, alleW);
		const org = kats(b).find((k) => k.id === 'organisation')!;
		expect(kategorieAktiv(org, '/organisation')).toBe(true);
		expect(kategorieAktiv(org, '/leitung/gruppe/k-lena')).toBe(true);
		expect(kategorieAktiv(org, '/kalender')).toBe(false);
		expect(kategorieAktiv(org, '/leitung')).toBe(false);
		const raum = (b[0] as { eintrag: NavEintrag }).eintrag;
		expect(eintragAktiv(raum, '/leitung')).toBe(true);
		expect(eintragAktiv(raum, '/leitung/gruppe')).toBe(false);
		const akt = kats(b).find((k) => k.id === 'aktivitaeten')!;
		expect(kategorieAktiv(akt, '/aktionen/lager-2027')).toBe(true);
		expect(kategorieAktiv(akt, '/aktivitaeten')).toBe(true);
	});

	it('Menü am Handy bleibt auf den neuen Übersichten aktiv', () => {
		const menue = hauptNavigation('eltern')[3];
		for (const p of ['/mein-bereich', '/entdecken', '/organisation'])
			expect(eintragAktiv(menue, p)).toBe(true);
	});

	it('Matrix: Sarah, Veronika, Johanna (Admin) über leitungsWerkzeuge, Elias als Mitglied', () => {
		const org = (id: string) => {
			const k = kats(
				pcKategorien('leitung', !!elternKontoVon(id, startKonten), leitungsWerkzeuge(person(id)))
			);
			return {
				organisation: k.find((x) => x.id === 'organisation')?.eintraege.map((e) => e.id),
				bereich: k.some((x) => x.id === 'bereich')
			};
		};
		expect(org('p-sarah')).toEqual({
			organisation: ['gruppe', 'elternbriefe', 'minisplan', 'leitung-aktionen'],
			bereich: false
		});
		for (const id of ['p-veronika', 'p-johanna', 'p-theresa'])
			expect(org(id), id).toEqual({
				organisation: ['gruppe', 'elternbriefe', 'minisplan', 'leitung-aktionen', 'verwaltung'],
				bereich: false
			});
		expect(org('p-katrin')).toEqual({
			organisation: ['gruppe', 'elternbriefe', 'leitung-aktionen'],
			bereich: true
		});
		// Elias (Mitglied ab 18) hat die Rolle `jugend`: wie Sophie nur „Meine Daten“.
		expect(struktur(pcKategorien('jugend', false, []))).toEqual([
			wortschatz.start.name,
			'Kalender',
			`Aktivitäten:${wortschatz.aktionen.name},Minis`,
			'Mein Bereich:Meine Daten',
			'Entdecken:Galerie,Ideenkiste,Fundbüro,Archiv'
		]);
	});

	it('Icon-Leiste: keine zwei gleichen Glyphen, für keine Rolle (Fix-Runde 1/2, I2)', () => {
		for (const rolle of rollen)
			for (const mitFamilie of [false, true]) {
				const icons = [
					...pcKategorien(rolle, mitFamilie, alleW).flatMap((b) =>
						b.art === 'punkt' ? [b.eintrag.icon] : [b.icon, ...b.eintraege.map((e) => e.icon)]
					)
				];
				// Verglichen werden die Glyphen (Pfad-Inhalte), nicht nur die Namen:
				// Zwei Namen mit denselben Pfaden sähen in der Icon-Leiste gleich aus (Fix-Runde 2).
				const glyphen = icons.map((name) => JSON.stringify(iconSatz[name]));
				const doppelt = icons.filter((_, i) => glyphen.indexOf(glyphen[i]) !== i);
				expect(doppelt, `${rolle}/${mitFamilie}`).toEqual([]);
			}
	});

	it('Glocke und Art-Icons (außer Minis, bewusst wie P3) kommen in Navigation und Profilmenü nicht vor (Rework P5)', () => {
		const glocke = [
			'bell' as const,
			...artReihenfolge.filter((a) => a !== 'minis').map((a) => artIcon[a])
		].map((n) => JSON.stringify(iconSatz[n]));
		const namen = new Set<string>(profilMenue().map((e) => e.icon));
		for (const rolle of rollen)
			for (const mitFamilie of [false, true]) {
				const json = JSON.stringify([
					pcKategorien(rolle, mitFamilie, alleW),
					menueNavigation(rolle, mitFamilie, alleW),
					hauptNavigation(rolle)
				]);
				for (const [, name] of json.matchAll(/"icon":"([^"]+)"/g)) namen.add(name);
			}
		expect(namen.size).toBeGreaterThan(5);
		for (const name of namen)
			expect(glocke, name).not.toContain(JSON.stringify(iconSatz[name as keyof typeof iconSatz]));
	});

	it('jeder Eintrag hat einen Hinweis für die Übersichtskarten', () => {
		for (const rolle of rollen)
			for (const k of kats(pcKategorien(rolle, true, alleW)))
				for (const e of k.eintraege) expect(e.hinweis, `${k.id}/${e.id}`).not.toBe('');
	});
});

describe('profilMenue (Rework P4)', () => {
	it('hat die Punkte aus Brief §5.3 in dieser Reihenfolge', () => {
		expect(profilMenue().map((e) => e.label)).toEqual([
			'Profil',
			'Einstellungen',
			'Anleitung',
			'Hilfe & Kinderschutz',
			'Feedback & Kontakt',
			'Konto & Sicherheit'
		]);
		expect(profilMenue().map((e) => e.pfad)).toEqual([
			'/profil',
			'/einstellungen',
			'/anleitung',
			'/hilfe',
			'/feedback',
			'/konto'
		]);
	});

	it('gibt bei jedem Aufruf ein frisches Array zurück (Review K7)', () => {
		const a = profilMenue();
		expect(a).not.toBe(profilMenue());
		a.pop();
		expect(profilMenue()).toHaveLength(6);
	});

	it('hat keine doppelten Icon-Pfade, auch nicht mit Ansicht wechseln und Ausloggen', () => {
		const namen = [
			...profilMenue().map((e) => e.icon),
			profilAktionIcons.wechseln,
			profilAktionIcons.ausloggen
		];
		const pfade = namen.map((n) => JSON.stringify(iconSatz[n]));
		expect(new Set(pfade).size).toBe(pfade.length);
	});

	it('Footer genau nach Brief §5.4, ohne Kontakt', () => {
		expect(footerLinks.map((l) => l.label).join(' · ')).toBe(
			'Anleitung · Hilfe · Impressum · Datenschutz · Nutzungsbedingungen'
		);
		expect(footerLinks.map((l) => l.pfad)).toEqual([
			'/anleitung',
			'/hilfe',
			'/impressum',
			'/datenschutz',
			'/nutzungsbedingungen'
		]);
	});
});

describe('navPfad: Dankesblatt der Leitung (P9f2b Block 3, K5)', () => {
	const aktiveHandy = (pfad: string) =>
		hauptNavigation('leitung')
			.filter((e) => eintragAktiv(e, pfad))
			.map((e) => e.id);
	const aktivePc = (pfad: string) =>
		pcKategorien('leitung', false, ['minis'])
			.flatMap((b) => (b.art === 'punkt' ? [b.eintrag] : b.eintraege))
			.filter((e) => eintragAktiv(e, pfad))
			.map((e) => e.id);

	it('Leitung: /minis/danke/… gehört zum Minis-Dienstplan, nicht zu den Aktivitäten', () => {
		const pfad = navPfad('/minis/danke/k-elias', true);
		expect(pfad).toBe('/leitung/minis');
		expect(aktiveHandy(pfad)).toEqual(['leitung']);
		expect(aktivePc(pfad)).toEqual(['minisplan']);
	});
	it('Familie bzw. ohne Leitungssicht bleibt es bei den Aktivitäten', () => {
		expect(navPfad('/minis/danke/k-elias', false)).toBe('/minis/danke/k-elias');
		expect(eintragAktiv(handyNavigation[2], navPfad('/minis/danke/k-elias', false))).toBe(true);
	});
	it('andere Pfade bleiben unverändert', () => {
		for (const p of ['/minis', '/minis/verlauf/k-elias', '/leitung/minis', '/minis-archiv'])
			expect(navPfad(p, true)).toBe(p);
	});
});

describe('nurMinisErlaubt (Review Block 4 W2): feste Liste für Minis-Verantwortliche', () => {
	it('Raum, Minis-Plan und Verlauf sind erlaubt', () => {
		expect(nurMinisErlaubt('/leitung')).toBe(true);
		expect(nurMinisErlaubt('/leitung/minis')).toBe(true);
		expect(nurMinisErlaubt('/leitung/minis/verlauf/[kind]')).toBe(true);
		expect(nurMinisErlaubt('/leitung/aufgaben')).toBe(true);
		expect(nurMinisErlaubt('/leitung/werkzeuge')).toBe(true);
	});
	it('alles andere nicht, auch keine erfundene Unterseite unter /leitung/minis', () => {
		for (const r of [
			'/leitung/gruppe/[kind]',
			'/leitung/aktionen',
			'/leitung/verwaltung',
			'/leitung/minis/erfunden',
			'/leitung/minisx',
			null
		])
			expect(nurMinisErlaubt(r)).toBe(false);
	});
});
