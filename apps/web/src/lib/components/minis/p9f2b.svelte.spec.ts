import { createRawSnippet } from 'svelte';
import { klappOptionen, waehle } from '#lib/klappwahl-test.ts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import MinisKopf from './MinisKopf.svelte';
import ErledigenProbe from '../test/ErledigenProbe.svelte';
import BitteAntworten from './BitteAntworten.svelte';
import GesuchtHinweis from './GesuchtHinweis.svelte';
import MeineMinis, { type MeinMini } from './MeineMinis.svelte';
import type { AntwortSache } from '#lib/minis/antworten.ts';
import GewandDialog from './GewandDialog.svelte';
import VorDemDienst from './VorDemDienst.svelte';
import VorDienstEinstellung from './VorDienstEinstellung.svelte';
import { GEWAND_MESSHINWEIS } from '#lib/minis/gewand.ts';
import { VOR_DIENST_STANDARD } from '#lib/minis/vordienst.ts';
import FerienPflege from './FerienPflege.svelte';
import FerienAbfrageLeitung from './FerienAbfrageLeitung.svelte';
import FerienAbfrageDialog from './FerienAbfrageDialog.svelte';
import AbschiedDialog from './AbschiedDialog.svelte';
import Urkunde from './Urkunde.svelte';
import MiniVerlauf from './MiniVerlauf.svelte';
import { verlauf, verlaufSumme } from '#lib/minis/verlauf.ts';
import { VERLAUF_TESTDATEN } from '#lib/minis/verlauf.testdaten.ts';
import type { MeineFerienAbfrage } from '#lib/demo/minisFerien.svelte.ts';
import {
	fristVorschlag,
	type Ferien,
	type FerienAbfrage,
	type FerienWoche
} from '#lib/minis/ferien.ts';

/*
 * Rework P9f2b, Block 0 (Spez. §0b): neue Bausteine der Minis-Seiten.
 * Spätere Tasks ergänzen diese Datei.
 */
afterEach(async () => {
	await page.viewport(1280, 800);
});

describe('MinisKopf (§0b.1)', () => {
	const fakten = [
		{ zahl: 15, wort: 'Minis', zusatz: '+2 neu' },
		{ zahl: 3, wort: 'Teams' },
		{ zahl: 8, wort: 'Wochen geplant' }
	];
	const aktionen = createRawSnippet(() => ({
		render: () =>
			'<button type="button" aria-label="Plan drucken" style="width:44px;height:44px">D</button>'
	}));

	it('eine h1 mit Titel, Untertitel und Fakten als Liste „Zahlen“', async () => {
		const { container } = await render(MinisKopf, {
			titel: 'Minis-Dienstplan',
			untertitel: 'Zwei Dinge warten auf euch.',
			fakten
		});
		const h1 = container.querySelectorAll('h1');
		expect(h1).toHaveLength(1);
		expect(h1[0].textContent).toBe('Minis-Dienstplan');
		await expect.element(page.getByText('Zwei Dinge warten auf euch.')).toBeVisible();
		const liste = page.getByRole('list', { name: 'Zahlen' });
		const punkte = [...liste.element().querySelectorAll('li')].map((l) =>
			l.textContent!.replace(/\s+/g, ' ').trim()
		);
		expect(punkte).toEqual(['15 Minis +2 neu', '3 Teams', '8 Wochen geplant']);
	});

	it('Band-Bild dekorativ, 90 bis 110 px hoch, am Handy höchstens 110 px', async () => {
		await page.viewport(1440, 900);
		const { container } = await render(MinisKopf, { titel: 'Minis', fakten });
		const kopf = container.querySelector<HTMLElement>('.minis-kopf')!;
		const bild = kopf.querySelector('img')!;
		expect(bild.getAttribute('alt')).toBe('');
		const h = () => kopf.getBoundingClientRect().height;
		expect(h()).toBeGreaterThanOrEqual(90);
		expect(h()).toBeLessThanOrEqual(110);
		await page.viewport(390, 844);
		await expect.poll(() => bild.getBoundingClientRect().height).toBeLessThanOrEqual(110);
	});

	it('Aktionen am PC in der Zeile der Fakten, am Handy darunter', async () => {
		await page.viewport(1440, 900);
		const { container } = await render(MinisKopf, { titel: 'Minis-Dienstplan', fakten, aktionen });
		const liste = container.querySelector('ul')!;
		const knopf = page.getByRole('button', { name: 'Plan drucken' }).element();
		const mitte = (r: DOMRect) => r.top + r.height / 2;
		expect(
			Math.abs(mitte(knopf.getBoundingClientRect()) - mitte(liste.getBoundingClientRect()))
		).toBeLessThan(12);
		expect(knopf.getBoundingClientRect().left).toBeGreaterThan(liste.getBoundingClientRect().left);
		await page.viewport(390, 844);
		const titel = container.querySelector('h1')!;
		await expect
			.poll(() => knopf.getBoundingClientRect().top >= titel.getBoundingClientRect().bottom - 1)
			.toBe(true);
	});
});

describe('ErledigenZeile (§0b.2)', () => {
	it('Datumsmarke 40 px, Titel und Chip in einer Zeile, Meta darunter, Knöpfe rechts', async () => {
		await page.viewport(1440, 900);
		const { container } = await render(ErledigenProbe);
		const zeile = page.getByRole('listitem');
		await expect.element(zeile).toBeVisible();
		const li = zeile.element();
		const marke = li.querySelector('.datumsmarke')!.getBoundingClientRect();
		expect(Math.round(marke.width)).toBe(40);
		const titel = li.querySelector('h3')!.getBoundingClientRect();
		const chip = li.querySelector('.status')!.getBoundingClientRect();
		const meta = li.querySelector('.meta')!.getBoundingClientRect();
		const knopf = li.querySelector('button')!.getBoundingClientRect();
		expect(Math.abs(titel.top + titel.height / 2 - (chip.top + chip.height / 2))).toBeLessThan(6);
		expect(chip.left).toBeGreaterThan(titel.right - 1);
		expect(meta.top).toBeGreaterThanOrEqual(titel.bottom - 1);
		expect(knopf.left).toBeGreaterThan(meta.right);
		expect(container.querySelector('.gedaempft')).toBeNull();
	});

	it('am Handy die Knöpfe unter dem Text; gedaempft setzt die Klasse', async () => {
		await page.viewport(390, 844);
		await render(ErledigenProbe, { gedaempft: true });
		const li = page.getByRole('listitem').element();
		const meta = li.querySelector('.meta')!.getBoundingClientRect();
		const knopf = li.querySelector('button')!.getBoundingClientRect();
		expect(knopf.top).toBeGreaterThan(meta.top);
		expect(knopf.top).toBeGreaterThanOrEqual(meta.bottom - 1);
		expect(li.classList.contains('gedaempft')).toBe(true);
	});
});

describe('BitteAntworten (§0b.3)', () => {
	const sache = (id: string, start: string, titel: string, miniId = 'k-jonas'): AntwortSache => ({
		art: 'probe',
		id,
		terminId: id,
		miniId,
		start,
		titel,
		ort: 'Pfarrheim',
		probeArt: 'probe'
	});
	const zeile = createRawSnippet((s: () => AntwortSache) => ({
		render: () => `<button type="button">Kommt ${s().id}</button>`
	}));
	const name = (id: string) => (id === 'k-jonas' ? 'Jonas' : 'Lena');

	it('Review W1: beantwortete Ferien-Abfrage mit Status „beantwortet“, zählt nicht', async () => {
		const ferien = (beantwortet: boolean): AntwortSache => ({
			art: 'ferien',
			id: 'ferien',
			abfrageId: 'fa1',
			start: '2026-11-28',
			beantwortet
		});
		const r = await render(BitteAntworten, {
			sachen: [sache('p-1', '2026-11-29T10:00', 'Minis-Probe'), ferien(true)],
			name,
			mitNamen: false,
			zeile
		});
		const teil = page.getByRole('region', { name: 'Bitte antworten · 1' });
		await expect.element(teil).toBeVisible();
		const zeileFerien = teil.getByRole('listitem').filter({ hasText: 'Ferienwochen angeben' });
		await expect.element(zeileFerien.getByText('beantwortet')).toBeVisible();
		await expect.element(zeileFerien.getByText('bis 28.11. änderbar')).toBeVisible();
		r.unmount();
		// Nur die beantwortete: keine Zahl.
		await render(BitteAntworten, { sachen: [ferien(true)], name, mitNamen: false, zeile });
		await expect
			.element(page.getByRole('region', { name: 'Bitte antworten', exact: true }))
			.toBeVisible();
	});

	it('Region „Bitte antworten · n“, je Sache eine Zeile mit Name, Tag, Uhrzeit und Ort', async () => {
		await render(BitteAntworten, {
			sachen: [
				sache('p-1', '2026-11-29T10:00', 'Minis-Probe'),
				{
					art: 'einteilung',
					id: 'e-1',
					terminId: 'x-1',
					miniId: 'k-lena',
					start: '2026-12-02T14:00',
					titel: 'Begräbnis',
					ort: 'Friedhof',
					extraArt: 'begraebnis'
				}
			],
			name,
			mitNamen: true,
			zeile
		});
		const teil = page.getByRole('region', { name: 'Bitte antworten · 2' });
		await expect.element(teil).toBeVisible();
		const zeilen = teil.getByRole('listitem').elements();
		expect(zeilen).toHaveLength(2);
		expect(zeilen[0].querySelector('h3')!.textContent).toBe('Minis-Probe · Jonas');
		expect(zeilen[0].querySelector('.meta')!.textContent).toContain('29. Nov. · 10:00 · Pfarrheim');
		expect(zeilen[1].querySelector('h3')!.textContent).toBe('Begräbnis · Lena');
		expect(zeilen[1].textContent).toContain('eingeteilt');
		await expect.element(teil.getByRole('button', { name: 'Kommt p-1' })).toBeVisible();
	});

	it('ohne Namen, ab vier Sachen „+ n weitere“; leer nichts', async () => {
		const sachen = ['1', '2', '3', '4'].map((n) => sache(`p-${n}`, `2026-12-0${n}T10:00`, 'Probe'));
		const { unmount } = await render(BitteAntworten, { sachen, name, mitNamen: false, zeile });
		const teil = page.getByRole('region', { name: 'Bitte antworten · 4' });
		expect(teil.getByRole('listitem').elements()).toHaveLength(3);
		expect(teil.element().querySelector('h3')!.textContent).toBe('Probe');
		await teil.getByRole('button', { name: '+ 1 weitere' }).click();
		expect(teil.getByRole('listitem').elements()).toHaveLength(4);
		await unmount();
		const leer = await render(BitteAntworten, { sachen: [], name, mitNamen: false, zeile });
		expect(leer.container.querySelector('section')).toBeNull();
	});

	it('S8: Zeilen mit ID „antwort-<Sache>“; Ziel hinter den ersten drei klappt die Liste auf', async () => {
		const sachen = ['1', '2', '3', '4'].map((n) => sache(`p-${n}`, `2026-12-0${n}T10:00`, 'Probe'));
		await render(BitteAntworten, { sachen, name, mitNamen: false, zeile, ziel: 'p-4' });
		const teil = page.getByRole('region', { name: 'Bitte antworten · 4' });
		expect(teil.getByRole('listitem').elements()).toHaveLength(4);
		const ziel = document.getElementById('antwort-p-4')!;
		expect(ziel.tagName).toBe('LI');
		ziel.focus();
		expect(document.activeElement).toBe(ziel);
		await expect.element(teil.getByRole('button', { name: 'Weniger zeigen' })).toBeVisible();
	});
});

describe('GesuchtHinweis (§0b.3)', () => {
	it('„3× werden Minis gesucht“ mit Kurzliste, „Ansehen“ ruft onansehen; 0 → nichts', async () => {
		let angesehen = 0;
		const { unmount } = await render(GesuchtHinweis, {
			anzahl: 3,
			kurz: ['Begräbnis', 'Hochzeit', 'eine Vertretung'],
			onansehen: () => angesehen++
		});
		const teil = page.getByRole('region', { name: '3× werden Minis gesucht' });
		await expect.element(teil).toBeVisible();
		await expect.element(teil.getByText('Begräbnis, Hochzeit, eine Vertretung')).toBeVisible();
		await teil.getByRole('button', { name: /^Ansehen/ }).click();
		expect(angesehen).toBe(1);
		await unmount();
		const leer = await render(GesuchtHinweis, { anzahl: 0, kurz: [], onansehen: () => {} });
		expect(leer.container.querySelector('section')).toBeNull();
	});
});

describe('MeineMinis (§0b.3)', () => {
	const jonas: MeinMini = {
		id: 'k-jonas',
		name: 'Jonas',
		zahlen: { team: 1, seit: '2023-09-10', dienste: 24 },
		kannNicht: 1
	};
	const lena: MeinMini = { id: 'k-lena', name: 'Lena', zahlen: { dienste: 1 }, kannNicht: 0 };

	it('je Kind Avatar, Name, „Team 1 · Tarzisius · seit Sept. 2023 · 24 Dienste“, ⋯ und Chips mit Namen', async () => {
		const geklickt: string[] = [];
		await render(MeineMinis, {
			minis: [jonas, lena],
			fuerKind: true,
			chips: (m: MeinMini) => [
				{
					id: 'kann',
					icon: 'calendar-x' as const,
					text: m.kannNicht ? `${m.kannNicht}× kann nicht` : 'Kann nicht eintragen',
					label: `Wann ${m.name} nicht kann`,
					onclick: () => geklickt.push(m.id)
				}
			],
			menue: () => [{ text: 'Kann nicht eintragen', aktion: () => {} }]
		});
		const teil = page.getByRole('region', { name: 'Meine Minis' });
		await expect.element(teil).toBeVisible();
		const kinder = teil
			.getByRole('listitem')
			.elements()
			.filter((l) => l.classList.contains('kind'));
		expect(kinder).toHaveLength(2);
		expect(kinder[0].querySelector('h3')!.textContent).toBe('Jonas');
		expect(kinder[0].querySelector('.zahlen')!.textContent).toBe(
			'Team 1 · Tarzisius · seit Sept. 2023 · 24 Dienste'
		);
		// Fehlende Teile fallen weg.
		expect(kinder[1].querySelector('.zahlen')!.textContent).toBe('1 Dienst');
		// P9f2c Teil B: Anfangsbuchstabe im Kopf in Teamfarbe (Dekoration).
		expect(kinder[0].querySelector('.avatar')!.textContent).toBe('J');
		expect(kinder[0].querySelector('.avatar')!.getAttribute('aria-hidden')).toBe('true');
		expect(kinder[0].getAttribute('style')).toContain('--team: var(--team-1)');
		await expect
			.element(teil.getByRole('button', { name: 'Weitere Aktionen: Jonas' }))
			.toBeVisible();
		const chip = teil.getByRole('button', { name: 'Wann Jonas nicht kann' });
		expect(chip.element().textContent).toBe('1× kann nicht');
		await chip.click();
		await teil.getByRole('button', { name: 'Wann Lena nicht kann' }).click();
		expect(geklickt).toEqual(['k-jonas', 'k-lena']);
		expect(chip.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
	});

	it('ohne Kinder nichts', async () => {
		const { container } = await render(MeineMinis, {
			minis: [],
			fuerKind: false,
			chips: () => [],
			menue: () => []
		});
		expect(container.querySelector('section')).toBeNull();
	});
});

describe('VorDemDienst (P9f2b §1.2)', () => {
	const basis = { text: VOR_DIENST_STANDARD, zeitraum: '22.–28. November', fuerKind: false };
	it('Text, Gewand und Obermini; ohne Vorschau kein Zeitraum', async () => {
		await render(VorDemDienst, {
			...basis,
			kinder: [{ name: 'Elias', gewand: '140' }],
			oberminis: ['Hannah']
		});
		const teil = page.getByRole('region', { name: 'Vor dem Dienst' });
		await expect.element(teil.getByRole('heading', { name: 'Vor dem Dienst' })).toBeVisible();
		await expect.element(teil.getByText(VOR_DIENST_STANDARD)).toBeVisible();
		await expect.element(teil.getByText('Gewand: 140')).toBeVisible();
		await expect.element(teil.getByText('Obermini: Hannah')).toBeVisible();
		await expect.element(teil.getByText('22.–28. November')).not.toBeInTheDocument();
	});
	it('ohne Größe, zwei Oberminis mit „und“, keiner: Zeile fehlt', async () => {
		const { unmount } = await render(VorDemDienst, {
			...basis,
			kinder: [{ name: 'Elias' }],
			oberminis: ['Hannah', 'Katharina']
		});
		await expect.element(page.getByText('Gewandgröße noch nicht eingetragen')).toBeVisible();
		await expect.element(page.getByText('Obermini: Hannah und Katharina')).toBeVisible();
		await unmount();
		await render(VorDemDienst, {
			...basis,
			kinder: [{ name: 'Elias', gewand: '140' }],
			oberminis: []
		});
		await expect.element(page.getByText(/^Obermini/)).not.toBeInTheDocument();
	});
	it('Eltern mit zwei Kindern: je Kind mit Namen', async () => {
		await render(VorDemDienst, {
			...basis,
			fuerKind: true,
			kinder: [{ name: 'Jonas', gewand: '130' }, { name: 'Mia' }],
			oberminis: []
		});
		await expect.element(page.getByText('Jonas · Gewand: 130')).toBeVisible();
		await expect.element(page.getByText('Mia · Gewandgröße noch nicht eingetragen')).toBeVisible();
	});
	it('Vorschau: eigener Name, Zeitraum sichtbar', async () => {
		await render(VorDemDienst, {
			...basis,
			zeitraum: 'Beispielwoche',
			vorschau: true,
			kinder: [{ name: 'Elias', gewand: '140' }],
			oberminis: ['Hannah']
		});
		const teil = page.getByRole('region', { name: 'Vorschau: Vor dem Dienst' });
		await expect.element(teil.getByText('Beispielwoche')).toBeVisible();
	});
});

describe('GewandDialog (P9f2b §1.1)', () => {
	const basis = {
		offen: true,
		name: 'Elias',
		fuerKind: false,
		gewand: '140',
		zurueck: { onaktion: () => {} }
	};
	it('mittel, Größe, Messhinweis, „Gewand wird zu klein“ ruft onmelden; nur „Fertig“', async () => {
		const onmelden = vi.fn();
		await render(GewandDialog, {
			...basis,
			gemeldet: false,
			darfMelden: true,
			darfZurueckziehen: false,
			melden: { onaktion: onmelden }
		});
		const d = page.getByRole('dialog', { name: 'Dein Gewand' });
		await expect.element(d).toHaveAttribute('data-groesse', 'mittel');
		await expect.element(d.getByText('Gewand: 140')).toBeVisible();
		await expect.element(d.getByText(GEWAND_MESSHINWEIS)).toBeVisible();
		await expect.element(d.getByRole('button', { name: 'Abbrechen' })).not.toBeInTheDocument();
		await expect.element(d.getByRole('button', { name: 'Fertig' })).toBeVisible();
		await d.getByRole('button', { name: /^Gewand wird zu klein/ }).click();
		expect(onmelden).toHaveBeenCalled();
	});
	it('gemeldet: Status und „Zurückziehen“; Eltern: Titel mit Namen; ohne Größe „nicht bekannt“', async () => {
		const onzurueck = vi.fn();
		await render(GewandDialog, {
			...basis,
			fuerKind: true,
			gewand: undefined,
			gemeldet: true,
			darfMelden: false,
			darfZurueckziehen: true,
			melden: { onaktion: () => {} },
			zurueck: { onaktion: onzurueck }
		});
		const d = page.getByRole('dialog', { name: 'Gewand von Elias' });
		await expect.element(d).toBeVisible();
		await expect.element(d.getByText('Gewand: nicht bekannt')).toBeVisible();
		await expect.element(d.getByText('Gewand zu klein gemeldet')).toBeVisible();
		await d.getByRole('button', { name: /^Zurückziehen/ }).click();
		expect(onzurueck).toHaveBeenCalled();
	});
});

describe('VorDienstEinstellung (P9f2b §1.2)', () => {
	const vorschau = () => page.getByRole('region', { name: 'Vorschau: Vor dem Dienst' });
	const feld = () => page.getByRole('textbox', { name: 'Text der Karte' });

	it('Standardtext, Zähler, Vorschau mit Beispielzeilen, Tippen ändert sofort, Speichern', async () => {
		const onspeichern = vi.fn(() => true);
		await render(VorDienstEinstellung, { text: null, onspeichern });
		await expect.element(feld()).toHaveValue(VOR_DIENST_STANDARD);
		await expect.element(page.getByText(`${VOR_DIENST_STANDARD.length}/300`)).toBeVisible();
		await expect.element(vorschau().getByText(VOR_DIENST_STANDARD)).toBeVisible();
		await expect.element(vorschau().getByText('Gewand: 140')).toBeVisible();
		await expect.element(vorschau().getByText('Obermini: Hannah')).toBeVisible();
		await feld().fill('Neuer Text');
		await expect.element(vorschau().getByText('Neuer Text')).toBeVisible();
		await page.getByRole('button', { name: 'Speichern' }).click();
		expect(onspeichern).toHaveBeenCalledWith('Neuer Text');
	});

	it('mehr als 300 Zeichen: Fehler, kein Speichern; unverändert: „Nichts geändert.“', async () => {
		const onspeichern = vi.fn(() => true);
		await render(VorDienstEinstellung, { text: null, onspeichern });
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(page.getByText('Nichts geändert.')).toBeVisible();
		await feld().fill('x'.repeat(301));
		await expect.element(page.getByText('Höchstens 300 Zeichen.')).toBeVisible();
		await page.getByRole('button', { name: 'Speichern' }).click();
		expect(onspeichern).not.toHaveBeenCalled();
	});

	it('leeres Feld heißt Standardtext: beim Standard „Nichts geändert.“, sonst null (K4)', async () => {
		const onspeichern = vi.fn(() => true);
		const r = await render(VorDienstEinstellung, { text: null, onspeichern });
		await feld().fill('');
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(page.getByText('Nichts geändert.')).toBeVisible();
		expect(onspeichern).not.toHaveBeenCalled();
		r.unmount();
		await render(VorDienstEinstellung, { text: 'Bitte pünktlich.', onspeichern });
		await feld().fill('   ');
		await page.getByRole('button', { name: 'Speichern' }).click();
		expect(onspeichern).toHaveBeenCalledWith(null);
	});

	it('„Auf Standard zurücksetzen“ fragt nach; Abbrechen nichts, Zurücksetzen ruft null', async () => {
		const onspeichern = vi.fn(() => true);
		await render(VorDienstEinstellung, { text: 'Bitte pünktlich.', onspeichern });
		await expect.element(feld()).toHaveValue('Bitte pünktlich.');
		await page.getByRole('button', { name: 'Auf Standard zurücksetzen' }).click();
		const d = page.getByRole('dialog', { name: 'Text zurücksetzen?' });
		await expect.element(d.getByText('Dann gilt wieder der Standardtext.')).toBeVisible();
		await d.getByRole('button', { name: 'Abbrechen' }).click();
		expect(onspeichern).not.toHaveBeenCalled();
		await page.getByRole('button', { name: 'Auf Standard zurücksetzen' }).click();
		await d.getByRole('button', { name: 'Zurücksetzen' }).click();
		expect(onspeichern).toHaveBeenCalledWith(null);
	});
});

describe('FerienPflege (P9f2b §2.1)', () => {
	const W: Ferien = { id: 'w', name: 'Weihnachtsferien', von: '2026-12-24', bis: '2027-01-06' };
	const O: Ferien = { id: 'o', name: 'Osterferien', von: '2027-03-20', bis: '2027-03-29' };
	const A: Ferien = { id: 'a', name: 'Schulautonom', von: '2027-01-08', bis: '2027-01-08' };
	const setup = () => {
		const aufrufe = {
			ergaenzen: vi.fn(() => true),
			aendern: vi.fn(() => true),
			entfernen: vi.fn(),
			zuruecksetzen: vi.fn()
		};
		return {
			aufrufe,
			props: {
				ferien: [W, A, O],
				von: '2026-12-13',
				bis: '2027-02-27',
				onergaenzen: aufrufe.ergaenzen,
				onaendern: aufrufe.aendern,
				onentfernen: aufrufe.entfernen,
				onzuruecksetzen: aufrufe.zuruecksetzen
			}
		};
	};
	const dialog = (name: string) => page.getByRole('dialog', { name });

	it('Review W3: Lücke im Plan → Warnhinweis statt „keine Ferien“', async () => {
		const { props } = setup();
		await render(FerienPflege, {
			...props,
			von: '2027-09-05',
			bis: '2027-12-25',
			luecke: '2027-09-13'
		});
		await expect
			.element(
				page.getByText(
					'Ab 13.9.2027 sind noch keine Ferien hinterlegt. Bitte über „Ferien ergänzen“ eintragen.'
				)
			)
			.toBeVisible();
		expect(page.getByText('Im Planzeitraum liegen keine Ferien.').elements()).toHaveLength(0);
	});

	it('zeigt die Ferien im Planzeitraum, die übrigen nach „Alle Ferien zeigen“', async () => {
		const { props } = setup();
		await render(FerienPflege, props);
		const liste = page.getByRole('list', { name: 'Ferien' });
		await expect.element(liste.getByText('Weihnachtsferien')).toBeVisible();
		await expect.element(liste.getByText('24.12.–6.1.2027')).toBeVisible();
		await expect.element(liste.getByText('8.1.2027')).toBeVisible(); // ein Tag
		expect(liste.getByText('Osterferien').elements()).toHaveLength(0);
		const alle = page.getByRole('button', { name: 'Alle Ferien zeigen (3)' });
		await expect.element(alle).toHaveAttribute('aria-expanded', 'false');
		await alle.click();
		await expect.element(liste.getByText('Osterferien')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Nur Ferien im Plan zeigen' }))
			.toHaveAttribute('aria-expanded', 'true');
	});

	it('„Ferien ergänzen“: Dialog mit Feldern, Fehler, dann onergaenzen', async () => {
		const { props, aufrufe } = setup();
		await render(FerienPflege, props);
		await page.getByRole('button', { name: 'Ferien ergänzen' }).click();
		const d = dialog('Ferien ergänzen');
		await expect.element(d).toBeVisible();
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByRole('alert')).toHaveTextContent('Bitte einen Namen eingeben.');
		expect(aufrufe.ergaenzen).not.toHaveBeenCalled();
		await d.getByLabelText('Name').fill('Schulautonom');
		await d.getByLabelText('Erster Tag').fill('2027-05-07');
		await d.getByLabelText('Letzter Tag').fill('2027-05-07');
		await d.getByRole('button', { name: 'Speichern' }).click();
		expect(aufrufe.ergaenzen).toHaveBeenCalledWith({
			name: 'Schulautonom',
			von: '2027-05-07',
			bis: '2027-05-07'
		});
		await expect.element(d).not.toBeInTheDocument();
	});

	it('⋯ → „Bearbeiten“ ist vorbelegt; Abbrechen ruft nichts', async () => {
		const { props, aufrufe } = setup();
		await render(FerienPflege, props);
		const menue = page.getByRole('button', { name: 'Weitere Aktionen: Weihnachtsferien' });
		await menue.click();
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		const d = dialog('Ferien bearbeiten');
		await expect.element(d.getByLabelText('Name')).toHaveValue('Weihnachtsferien');
		await expect.element(d.getByLabelText('Erster Tag')).toHaveValue('2026-12-24');
		await d.getByLabelText('Letzter Tag').fill('2027-01-07');
		await d.getByRole('button', { name: 'Abbrechen' }).click();
		expect(aufrufe.aendern).not.toHaveBeenCalled();
		await menue.click();
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		await expect.element(d.getByLabelText('Letzter Tag')).toHaveValue('2027-01-06');
		await d.getByLabelText('Letzter Tag').fill('2027-01-07');
		await d.getByRole('button', { name: 'Speichern' }).click();
		expect(aufrufe.aendern).toHaveBeenCalledWith('w', {
			name: 'Weihnachtsferien',
			von: '2026-12-24',
			bis: '2027-01-07'
		});
	});

	it('„Entfernen“ fragt nach; Abbrechen ruft nichts', async () => {
		const { props, aufrufe } = setup();
		await render(FerienPflege, props);
		const menue = page.getByRole('button', { name: 'Weitere Aktionen: Weihnachtsferien' });
		await menue.click();
		await page.getByRole('button', { name: 'Entfernen' }).click();
		const d = dialog('Ferien entfernen?');
		await expect
			.element(d.getByText('„Weihnachtsferien“ (24.12.–6.1.) zählt dann nicht mehr als Ferien.'))
			.toBeVisible();
		await d.getByRole('button', { name: 'Abbrechen' }).click();
		expect(aufrufe.entfernen).not.toHaveBeenCalled();
		await menue.click();
		await page.getByRole('button', { name: 'Entfernen' }).click();
		await d.getByRole('button', { name: 'Entfernen' }).click();
		expect(aufrufe.entfernen).toHaveBeenCalledWith('w');
	});

	it('„Auf hinterlegte Ferien zurücksetzen“ fragt nach', async () => {
		const { props, aufrufe } = setup();
		await render(FerienPflege, props);
		const knopf = page.getByRole('button', { name: 'Auf hinterlegte Ferien zurücksetzen' });
		await knopf.click();
		const d = dialog('Ferien zurücksetzen?');
		await expect
			.element(d.getByText(/es gelten wieder die hinterlegten OÖ-Schulferien/))
			.toBeVisible();
		await d.getByRole('button', { name: 'Abbrechen' }).click();
		expect(aufrufe.zuruecksetzen).not.toHaveBeenCalled();
		await knopf.click();
		await d.getByRole('button', { name: 'Zurücksetzen' }).click();
		expect(aufrufe.zuruecksetzen).toHaveBeenCalledOnce();
	});
});

describe('FerienAbfrageLeitung (P9f2b §2.2)', () => {
	const wochen: FerienWoche[] = [
		{ beginn: '2027-02-14', ferienId: 's', name: 'Semesterferien', nummer: 1 },
		{ beginn: '2027-03-21', ferienId: 'o', name: 'Osterferien', nummer: 1 }
	];
	const abfrage: FerienAbfrage = {
		id: 'fa1',
		wochen: ['2027-02-14'],
		frist: '2026-11-27',
		gestartet: '2026-11-20T10:00',
		antworten: []
	};
	const basis = (mehr: Record<string, unknown> = {}) => {
		const aufrufe = { starten: vi.fn(() => true), beenden: vi.fn(), erinnern: vi.fn() };
		return {
			aufrufe,
			props: {
				wochen,
				erster: '2027-01-10',
				heute: '2026-11-20',
				abfrage: undefined,
				stand: undefined,
				darfErinnern: false,
				onstarten: aufrufe.starten,
				onbeenden: aufrufe.beenden,
				onerinnern: aufrufe.erinnern,
				...mehr
			}
		};
	};
	const dialog = (name: string) => page.getByRole('dialog', { name });

	it('ohne Wochen und ohne Abfrage: nichts', async () => {
		await render(FerienAbfrageLeitung, basis({ wochen: [] }).props);
		// Nur die geschlossenen Dialoge stehen im DOM: kein sichtbarer Knopf, kein Text.
		expect(page.getByRole('button').elements()).toHaveLength(0);
		expect(page.getByText(/Im nächsten Plan/).elements()).toHaveLength(0);
	});

	it('ohne Abfrage: Anzahl, Dialog mit Wochen und Frist, Fehler, „Fragen“', async () => {
		const { props, aufrufe } = basis();
		await render(FerienAbfrageLeitung, props);
		await expect
			.element(page.getByText('Im nächsten Plan liegen 2 Wochen mit Ferien.'))
			.toBeVisible();
		const fragen = page.getByRole('button', { name: 'Familien nach Ferien fragen' });
		await fragen.click();
		const d = dialog('Familien nach Ferien fragen');
		await expect.element(d.getByText('Semesterferien · 1. Woche (14.2.–20.2.)')).toBeVisible();
		await expect.element(d.getByText('Osterferien · 1. Woche (21.3.–27.3.)')).toBeVisible();
		const feld = d.getByLabelText('Antwort bis');
		await expect.element(feld).toHaveValue(fristVorschlag('2026-11-20', '2027-01-10')!);
		await expect.element(feld).toHaveAttribute('min', '2026-11-21');
		await expect.element(feld).toHaveAttribute('max', '2027-01-09');
		await feld.fill('2027-01-10');
		await d.getByRole('button', { name: 'Fragen' }).click();
		await expect
			.element(d.getByRole('alert'))
			.toHaveTextContent('Die Frist muss vor dem ersten Plan-Sonntag liegen.');
		expect(aufrufe.starten).not.toHaveBeenCalled();
		await d.getByRole('button', { name: 'Abbrechen' }).click();
		expect(aufrufe.starten).not.toHaveBeenCalled();
		await fragen.click();
		await expect.element(feld).toHaveValue('2026-11-27');
		await d.getByRole('button', { name: 'Fragen' }).click();
		expect(aufrufe.starten).toHaveBeenCalledWith('2026-11-27');
	});

	it('eine Woche: Einzahl', async () => {
		await render(FerienAbfrageLeitung, basis({ wochen: wochen.slice(0, 1) }).props);
		await expect
			.element(page.getByText('Im nächsten Plan liegt 1 Woche mit Ferien.'))
			.toBeVisible();
	});

	it('laufende Abfrage: Stand, offene Familien, Erinnern, Beenden mit Rückfrage', async () => {
		const stand = {
			geantwortet: 8,
			gesamt: 12,
			offen: [
				{ familie: 'f', namen: ['Jonas', 'Mia'] },
				{ familie: 'g', namen: ['Lena'] }
			]
		};
		const { props, aufrufe } = basis({ abfrage, stand, darfErinnern: true });
		await render(FerienAbfrageLeitung, props);
		await expect.element(page.getByText('Läuft bis 27.11.')).toBeVisible();
		await expect.element(page.getByText('8 von 12 Familien haben geantwortet')).toBeVisible();
		await expect.element(page.getByText('Noch offen: Jonas und Mia; Lena')).toBeVisible();
		expect(
			page.getByRole('button', { name: 'Familien nach Ferien fragen' }).elements()
		).toHaveLength(0);
		await page.getByRole('button', { name: 'Erinnern' }).click();
		expect(aufrufe.erinnern).toHaveBeenCalledOnce();
		const beenden = page.getByRole('button', { name: 'Abfrage beenden' });
		await beenden.click();
		const d = dialog('Abfrage beenden?');
		await expect
			.element(d.getByText(/Ihre Antworten bleiben als Zeiträume stehen\./))
			.toBeVisible();
		await d.getByRole('button', { name: 'Abbrechen' }).click();
		expect(aufrufe.beenden).not.toHaveBeenCalled();
		await beenden.click();
		await d.getByRole('button', { name: 'Beenden' }).click();
		expect(aufrufe.beenden).toHaveBeenCalledOnce();
	});

	it('Review K2: über 6 offene Familien nur die Zahl, „Namen zeigen“ klappt auf', async () => {
		const offen = Array.from({ length: 7 }, (_, i) => ({ familie: `f${i}`, namen: [`Kind${i}`] }));
		await render(
			FerienAbfrageLeitung,
			basis({ abfrage, stand: { geantwortet: 0, gesamt: 7, offen }, darfErinnern: true }).props
		);
		await expect.element(page.getByText('Noch offen: 7 Familien')).toBeVisible();
		const zeigen = page.getByRole('button', { name: 'Namen zeigen' });
		await expect.element(zeigen).toHaveAttribute('aria-expanded', 'false');
		await expect.element(page.getByText(/^Kind0; Kind1/)).not.toBeVisible();
		await zeigen.click();
		await expect.element(page.getByText(/^Kind0; Kind1/)).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Namen ausblenden' }))
			.toHaveAttribute('aria-expanded', 'true');
	});

	it('Fix-Runde: Teilwoche (Ostersonntag/-montag) steht im Dialog mit ihren Tagen', async () => {
		const mitOstern: FerienWoche[] = [
			...wochen,
			{
				beginn: '2027-03-28',
				ferienId: 'o',
				name: 'Osterferien',
				nummer: 0,
				von: '2027-03-28',
				bis: '2027-03-29'
			}
		];
		await render(FerienAbfrageLeitung, basis({ wochen: mitOstern }).props);
		await page.getByRole('button', { name: 'Familien nach Ferien fragen' }).click();
		await expect
			.element(dialog('Familien nach Ferien fragen').getByText('Osterferien · 28.3.–29.3.'))
			.toBeVisible();
	});

	it('ohne Erinnern: „Heute schon erinnert.“ bzw. „Alle haben geantwortet.“', async () => {
		const offen = { geantwortet: 1, gesamt: 2, offen: [{ familie: 'f', namen: ['Mia'] }] };
		const r = await render(FerienAbfrageLeitung, basis({ abfrage, stand: offen }).props);
		await expect.element(page.getByText('Heute schon erinnert.')).toBeVisible();
		expect(page.getByRole('button', { name: 'Erinnern' }).elements()).toHaveLength(0);
		r.unmount();
		const fertig = { geantwortet: 2, gesamt: 2, offen: [] };
		await render(FerienAbfrageLeitung, basis({ abfrage, stand: fertig }).props);
		await expect.element(page.getByText('Alle haben geantwortet.')).toBeVisible();
		await expect.element(page.getByText('2 von 2 Familien haben geantwortet')).toBeVisible();
	});
});

describe('FerienAbfrageDialog (P9f2b §2.2)', () => {
	const wochen: FerienWoche[] = [
		{ beginn: '2027-02-14', ferienId: 's', name: 'Semesterferien', nummer: 1 },
		{ beginn: '2027-03-21', ferienId: 'o', name: 'Osterferien', nummer: 1 }
	];
	const abfrage = (mehr: Partial<MeineFerienAbfrage> = {}): MeineFerienAbfrage => ({
		abfrage: {
			id: 'fa1',
			wochen: wochen.map((w) => w.beginn),
			frist: '2026-11-27',
			gestartet: '2026-11-20T10:00',
			antworten: [
				{ familie: 'f', miniId: 'k-lena', wochen: ['2027-03-21'], am: '2026-11-21T10:00' }
			]
		},
		wochen,
		sonntage: [],
		kinder: [
			{ miniId: 'k-jonas', wochen: [], sonntage: [], geantwortet: false },
			{ miniId: 'k-lena', wochen: ['2027-03-21'], sonntage: [], geantwortet: true }
		],
		beantwortet: false,
		nirgends: false,
		...mehr
	});
	const namen: Record<string, string> = { 'k-jonas': 'Jonas', 'k-lena': 'Lena' };
	const setup = (mehr: Record<string, unknown> = {}) => {
		const aufrufe = { speichern: vi.fn(), nirgends: vi.fn(), fertig: vi.fn() };
		return {
			aufrufe,
			props: {
				offen: true,
				abfrage: abfrage(),
				name: (id: string) => namen[id] ?? id,
				fuerKind: true,
				darf: () => true,
				darfNirgends: true,
				speichern: (...x: [string, string[], string[]]) => ({
					onaktion: () => aufrufe.speichern(...x)
				}),
				nirgends: { onaktion: aufrufe.nirgends },
				onfertig: aufrufe.fertig,
				...mehr
			}
		};
	};
	const dialog = (name: string) => page.getByRole('dialog', { name });

	it('Eltern: je Kind eine Gruppe, vorbelegt, „Speichern für Jonas“', async () => {
		const { props, aufrufe } = setup();
		await render(FerienAbfrageDialog, props);
		const d = dialog('Seid ihr in den Ferien weg?');
		await expect.element(d).toBeVisible();
		await expect.element(d.getByText(/^Bitte bis 27\.11\. ankreuzen\./)).toBeVisible();
		const jonas = d.getByRole('group', { name: 'Jonas' });
		const lena = d.getByRole('group', { name: 'Lena' });
		await expect
			.element(lena.getByRole('checkbox', { name: 'Osterferien · 1. Woche (21.3.–27.3.)' }))
			.toBeChecked();
		await expect
			.element(jonas.getByRole('checkbox', { name: 'Osterferien · 1. Woche (21.3.–27.3.)' }))
			.not.toBeChecked();
		await expect.element(lena.getByText('Gespeichert')).toBeVisible();
		await jonas.getByRole('checkbox', { name: /^Semesterferien/ }).click();
		await d.getByRole('button', { name: 'Speichern für Jonas' }).click();
		expect(aufrufe.speichern).toHaveBeenCalledWith('k-jonas', ['2027-02-14'], []);
		await d.getByRole('button', { name: 'Wir sind nirgends weg' }).click();
		expect(aufrufe.nirgends).toHaveBeenCalledOnce();
		// Kein „Abbrechen“: gespeichert wird sofort, „Fertig“ schließt.
		expect(d.getByRole('button', { name: 'Abbrechen' }).elements()).toHaveLength(0);
	});

	it('„nirgends weg“ gemeldet: Danke-Status', async () => {
		await render(
			FerienAbfrageDialog,
			setup({ abfrage: abfrage({ nirgends: true, beantwortet: true }) }).props
		);
		await expect
			.element(dialog('Seid ihr in den Ferien weg?').getByText('Danke! Ihr seid nirgends weg.'))
			.toBeVisible();
	});

	it('Jugendliche: du-Form, keine Namen, „Ich bin nirgends weg“', async () => {
		const eins = abfrage({
			kinder: [{ miniId: 'k-jonas', wochen: [], sonntage: [], geantwortet: false }]
		});
		await render(FerienAbfrageDialog, setup({ fuerKind: false, abfrage: eins }).props);
		const d = dialog('Bist du in den Ferien weg?');
		await expect.element(d).toBeVisible();
		expect(d.getByRole('group', { name: 'Jonas' }).elements()).toHaveLength(0);
		await expect.element(d.getByRole('button', { name: 'Speichern', exact: true })).toBeVisible();
		await expect.element(d.getByRole('button', { name: 'Ich bin nirgends weg' })).toBeVisible();
	});

	it('Review W4: Kreuz speichert offene Häkchen wie „Fertig“', async () => {
		const { props, aufrufe } = setup();
		await render(FerienAbfrageDialog, props);
		const d = dialog('Seid ihr in den Ferien weg?');
		await d
			.getByRole('group', { name: 'Jonas' })
			.getByRole('checkbox', { name: /^Semester/ })
			.click();
		await d.getByRole('button', { name: 'Schließen' }).click();
		await expect.element(d).not.toBeInTheDocument();
		await vi.waitFor(() =>
			expect(aufrufe.fertig).toHaveBeenCalledExactlyOnceWith([
				{ miniId: 'k-jonas', wochen: ['2027-02-14'], sonntage: [] }
			])
		);
		expect(aufrufe.speichern).not.toHaveBeenCalled();
	});

	it('Review W4: Escape speichert ebenso; „Fertig“ mit zwei Kindern gibt beide Änderungen', async () => {
		const { props, aufrufe } = setup();
		const r = await render(FerienAbfrageDialog, props);
		const d = dialog('Seid ihr in den Ferien weg?');
		await d
			.getByRole('group', { name: 'Jonas' })
			.getByRole('checkbox', { name: /^Oster/ })
			.click();
		await userEvent.keyboard('{Escape}');
		await expect.element(d).not.toBeInTheDocument();
		// Unter CI-Last kommt der Rückruf erst nach dem Schließen an (6.12. rot).
		await expect.poll(() => aufrufe.fertig.mock.calls.length).toBe(1);
		expect(aufrufe.fertig).toHaveBeenCalledExactlyOnceWith([
			{ miniId: 'k-jonas', wochen: ['2027-03-21'], sonntage: [] }
		]);
		r.unmount();
		const zwei = setup();
		await render(FerienAbfrageDialog, zwei.props);
		await d
			.getByRole('group', { name: 'Jonas' })
			.getByRole('checkbox', { name: /^Semester/ })
			.click();
		await d
			.getByRole('group', { name: 'Lena' })
			.getByRole('checkbox', { name: /^Oster/ })
			.click();
		await d.getByRole('button', { name: 'Fertig' }).click();
		await expect.poll(() => zwei.aufrufe.fertig.mock.calls.length).toBe(1);
		expect(zwei.aufrufe.fertig).toHaveBeenCalledExactlyOnceWith([
			{ miniId: 'k-jonas', wochen: ['2027-02-14'], sonntage: [] },
			{ miniId: 'k-lena', wochen: [], sonntage: [] }
		]);
	});

	it('P9f2c: „auch Sonntag davor/danach“ je Ferien, gespeichert mit der Antwort', async () => {
		const { props, aufrufe } = setup({
			abfrage: abfrage({
				sonntage: [
					{ ferienId: 's', name: 'Semesterferien', davor: '2027-02-14', danach: '2027-02-21' }
				]
			})
		});
		await render(FerienAbfrageDialog, props);
		const d = dialog('Seid ihr in den Ferien weg?');
		const jonas = d.getByRole('group', { name: 'Jonas' });
		const namen = [...jonas.getByRole('checkbox').elements()].map((c) =>
			(c as HTMLInputElement).closest('label')?.textContent?.trim()
		);
		expect(namen).toEqual([
			'auch Sonntag davor (14.2.)',
			'Semesterferien · 1. Woche (14.2.–20.2.)',
			'auch Sonntag danach (21.2.)',
			'Osterferien · 1. Woche (21.3.–27.3.)'
		]);
		await jonas.getByRole('checkbox', { name: /^Semesterferien/ }).click();
		await jonas.getByRole('checkbox', { name: 'auch Sonntag danach (21.2.)' }).click();
		await d.getByRole('button', { name: 'Speichern für Jonas' }).click();
		expect(aufrufe.speichern).toHaveBeenCalledWith('k-jonas', ['2027-02-14'], ['2027-02-21']);
		// Nur ein Sonntag geändert: „Fertig“ gibt ihn als Änderung weiter.
		await d
			.getByRole('group', { name: 'Lena' })
			.getByRole('checkbox', { name: 'auch Sonntag davor (14.2.)' })
			.click();
		await d.getByRole('button', { name: 'Fertig' }).click();
		expect(aufrufe.fertig).toHaveBeenCalledWith(
			expect.arrayContaining([
				{ miniId: 'k-lena', wochen: ['2027-03-21'], sonntage: ['2027-02-14'] }
			])
		);
	});

	it('Review W4: „Fertig“ ohne Häkchen ist keine Antwort; Hinweis, solange jemand offen ist', async () => {
		const { props, aufrufe } = setup();
		const r = await render(FerienAbfrageDialog, props);
		const d = dialog('Seid ihr in den Ferien weg?');
		await expect
			.element(d.getByText(/„Fertig“ ohne Häkchen zählt nicht als Antwort\./))
			.toBeVisible();
		await d.getByRole('button', { name: 'Fertig' }).click();
		expect(aufrufe.fertig).toHaveBeenCalledExactlyOnceWith([]);
		r.unmount();
		const alle = abfrage({
			kinder: [
				{ miniId: 'k-jonas', wochen: [], sonntage: [], geantwortet: true },
				{ miniId: 'k-lena', wochen: ['2027-03-21'], sonntage: [], geantwortet: true }
			],
			beantwortet: true
		});
		await render(FerienAbfrageDialog, setup({ abfrage: alle }).props);
		expect(page.getByText(/ohne Häkchen zählt nicht/).elements()).toHaveLength(0);
	});

	it('390 px, zwei Kinder: nichts steht seitlich über', async () => {
		await page.viewport(390, 844);
		try {
			await render(FerienAbfrageDialog, setup().props);
			const d = dialog('Seid ihr in den Ferien weg?');
			await expect.element(d).toBeVisible();
			const el = d.element() as HTMLElement;
			const rand = el.getBoundingClientRect();
			const draussen = [...el.querySelectorAll('*')].filter((x) => {
				const r = x.getBoundingClientRect();
				return r.width > 1 && (r.right > rand.right + 1 || r.left < rand.left - 1);
			});
			expect(draussen.map((x) => x.outerHTML.slice(0, 60))).toEqual([]);
			expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1);
			expect(rand.width).toBeLessThanOrEqual(390);
		} finally {
			await page.viewport(1280, 800);
		}
	});
});

describe('AbschiedDialog (P9f2b §3.1/§3.2)', () => {
	const heute = '2026-11-21';
	it('Familie: „Ab wann?“ mit heute, Grund freiwillig mit Hinweis und Zähler, Vergangenheit abgelehnt', async () => {
		const onmelden = vi.fn(() => true);
		const onabbrechen = vi.fn();
		await render(AbschiedDialog, {
			offen: true,
			name: 'Elias',
			fuer: 'familie',
			heute,
			onmelden,
			onabbrechen
		});
		const d = page.getByRole('dialog', { name: 'Elias hört auf' });
		await expect.element(d).toBeVisible();
		const datum = d.getByLabelText('Ab wann?');
		expect(datum.element().getAttribute('type')).toBe('date');
		expect(datum.element().getAttribute('min')).toBe(heute);
		expect((datum.element() as HTMLInputElement).value).toBe(heute);
		const grund = d.getByLabelText(/^Grund/);
		expect(grund.element().getAttribute('maxlength')).toBe('200');
		await expect.element(d.getByText('Nur die Minis-Verantwortlichen sehen das.')).toBeVisible();
		await expect.element(d.getByText('0/200')).toBeVisible();
		await grund.fill('Zu viel Schule');
		await expect.element(d.getByText('14/200')).toBeVisible();
		await datum.fill('2026-11-20');
		await d.getByRole('button', { name: 'Melden' }).click();
		await expect
			.element(d.getByRole('alert'))
			.toHaveTextContent('Das Datum darf nicht in der Vergangenheit liegen.');
		expect(onmelden).not.toHaveBeenCalled();
		await datum.fill('2026-12-06');
		await d.getByRole('button', { name: 'Melden' }).click();
		expect(onmelden).toHaveBeenCalledWith({ ab: '2026-12-06', grund: 'Zu viel Schule' });
		await expect.element(d).not.toBeInTheDocument();
		expect(onabbrechen).not.toHaveBeenCalled();
	});

	it('Familie: „Abbrechen“ ruft nur onabbrechen; eigenes Konto „Ich höre auf“', async () => {
		const onmelden = vi.fn(() => true);
		const onabbrechen = vi.fn();
		await render(AbschiedDialog, {
			offen: true,
			name: 'Elias',
			fuer: 'familie',
			eigenesKonto: true,
			heute,
			onmelden,
			onabbrechen
		});
		const d = page.getByRole('dialog', { name: 'Ich höre auf' });
		await d.getByRole('button', { name: 'Abbrechen' }).click();
		await vi.waitFor(() => expect(onabbrechen).toHaveBeenCalledOnce());
		expect(onmelden).not.toHaveBeenCalled();
	});

	it('Leitung: „Elias verabschieden“, Folgen live, kein Grund; nicht möglich bleibt offen', async () => {
		const onmelden = vi.fn(() => false);
		await render(AbschiedDialog, {
			offen: true,
			name: 'Elias',
			fuer: 'leitung',
			heute,
			folgen: (ab: string) => `Folgen ab ${ab}`,
			onmelden
		});
		const d = page.getByRole('dialog', { name: 'Elias verabschieden' });
		expect(d.getByLabelText(/^Grund/).elements()).toHaveLength(0);
		const folgen = d.getByText(/^Folgen ab /);
		await expect.element(folgen).toHaveTextContent(`Folgen ab ${heute}`);
		expect(folgen.element().getAttribute('aria-live')).toBe('polite');
		await d.getByLabelText('Ab wann?').fill('2026-12-06');
		await expect.element(folgen).toHaveTextContent('Folgen ab 2026-12-06');
		await d.getByRole('button', { name: 'Verabschieden' }).click();
		expect(onmelden).toHaveBeenCalledWith({ ab: '2026-12-06' });
		await expect.element(d.getByRole('alert')).toHaveTextContent('Das war nicht möglich.');
	});
});

describe('MeineMinis: Status unter dem Kind (P9f2b §3.1)', () => {
	it('der Status steht unter Name und ⋯, bündig mit den Chips', async () => {
		const status = createRawSnippet(() => ({
			render: () => '<span>Abschied gemeldet · wartet auf Bestätigung</span>'
		}));
		await render(MeineMinis, {
			minis: [{ id: 'k-elias', name: 'Elias', kannNicht: 0 }],
			fuerKind: false,
			chips: () => [],
			menue: () => [],
			status
		});
		const text = page.getByText('Abschied gemeldet · wartet auf Bestätigung');
		await expect.element(text).toBeVisible();
		const name = page.getByRole('heading', { name: 'Elias' }).element().getBoundingClientRect();
		expect(text.element().getBoundingClientRect().top).toBeGreaterThan(name.bottom);
	});
});

describe('Urkunde (P9f2b §3.4 Dankesblatt, Entscheidung 28.11.)', () => {
	const abschied = {
		anlass: 'abschied',
		name: 'Elias',
		zeitraum: 'September 2022 – Februar 2026',
		dienste: 47
	} as const;

	it('Abschied fröhlich: Logo, Dank mit Name, Zeitraum, Dienste, Text und Linien', async () => {
		const { container } = await render(Urkunde, { daten: abschied, stil: 'froehlich' });
		await expect.element(page.getByRole('img', { name: 'Jungschar-Zeichen' })).toBeVisible();
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Danke, Elias!' }))
			.toBeVisible();
		await expect.element(page.getByText('September 2022 – Februar 2026')).toBeVisible();
		await expect.element(page.getByText('47 Dienste')).toBeVisible();
		await expect
			.element(
				page.getByText(
					'Danke für deinen Dienst als Mini. Du hast unsere Gottesdienste mitgetragen, und wir freuen uns, wenn wir uns weiter sehen.'
				)
			)
			.toBeVisible();
		await expect.element(page.getByText('Ort, Datum', { exact: true })).toBeVisible();
		await expect.element(page.getByText('Unterschrift', { exact: true })).toBeVisible();
		expect(container.querySelector('.urkunde.stil-froehlich .schnipsel')).not.toBeNull();
		expect(container.querySelectorAll('.stil-froehlich .fahne').length).toBeGreaterThan(10);
	});

	it('Abschied feierlich: „Urkunde des Dankes“, Lorbeerkranz statt Konfetti', async () => {
		const { container } = await render(Urkunde, { daten: abschied, stil: 'feierlich' });
		await expect.element(page.getByText('Urkunde des Dankes')).toBeVisible();
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Danke, Elias!' }))
			.toBeVisible();
		expect(container.querySelector('.stil-feierlich .kranz')).not.toBeNull();
		expect(container.querySelector('.schnipsel')).toBeNull();
	});

	it('Abschied mit Bild: Szene und Papier, Texte wie feierlich, Bild ohne eigenen Namen', async () => {
		const { container } = await render(Urkunde, { daten: abschied, stil: 'bild' });
		await expect.element(page.getByText('Urkunde des Dankes')).toBeVisible();
		await expect.element(page.getByText('47 Dienste')).toBeVisible();
		const szene = container.querySelector<HTMLImageElement>('.stil-bild img.szene');
		expect(szene?.getAttribute('src')).toContain('bilder/szenen/kirchweg.svg');
		expect(szene?.alt).toBe('');
		expect(container.querySelector('.stil-bild .papier')).not.toBeNull();
		expect(container.querySelector('.schnipsel, .kranz')).toBeNull();
	});

	it('Aufnahme und Jubiläum: Datum ausgeschrieben, Jahre, „1 Dienst“', async () => {
		await render(Urkunde, {
			daten: { anlass: 'aufnahme', name: 'Amelie', seit: '2026-03-01', dienste: 0 },
			stil: 'feierlich'
		});
		await expect.element(page.getByText('Urkunde zur Aufnahme')).toBeVisible();
		await expect.element(page.getByText('ist seit 1. März 2026 Mini unserer Pfarre')).toBeVisible();
		await render(Urkunde, {
			daten: { anlass: 'jubilaeum', name: 'Theo', jahre: 1, dienste: 1 },
			stil: 'froehlich'
		});
		await expect.element(page.getByText('Juhu, 1 Jahr!')).toBeVisible();
		await expect.element(page.getByText('1 Dienst', { exact: true })).toBeVisible();
	});
});

describe('MiniVerlauf (Task 14, §4.2)', () => {
	const eintraege = verlauf('k-elias', VERLAUF_TESTDATEN);
	const summe = verlaufSumme('k-elias', VERLAUF_TESTDATEN);
	const zeilen = (c: HTMLElement) => c.querySelectorAll('li[data-art]');

	it('Kopf, Zusammenfassung, Zeilen mit Datum, Art, Titel, Ort und Status', async () => {
		const { container } = await render(MiniVerlauf, {
			name: 'Elias',
			eintraege,
			summe,
			ehemalig: true,
			heute: '2026-03-10'
		});
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Verlauf von Elias');
		await expect
			.element(page.getByText('Mini seit Oktober 2023 · 3 Dienste, davon 1 Extra-Dienst'))
			.toBeVisible();
		await expect.element(page.getByText('Ehemalige*r Mini')).toBeVisible();
		expect(zeilen(container)).toHaveLength(14);
		const probe = container.querySelector('li[data-art="probe"]')!;
		expect(probe.querySelector('.datumsmarke')).not.toBeNull();
		expect(probe.textContent).toContain('Probe für Ostern');
		expect(probe.textContent).toContain('Pfarrsaal');
		expect(probe.textContent).toContain('kommt');
		const woche = [...container.querySelectorAll('li[data-art="dienstwoche"]')].find((l) =>
			l.textContent!.includes('Dienstwoche 1.3.')
		)!;
		expect(woche.textContent).toContain('Sonntagsmesse, 1.3.');
		expect(woche.textContent).toContain('nicht da');
		// Gruppen je Schuljahr
		expect(
			page.getByRole('heading', { level: 2, name: 'Schuljahr 2025/26' }).element()
		).toBeTruthy();
		expect(container.textContent).not.toContain('GEHEIM');
	});

	it('Filter: Art, Schuljahr, Suche, leere Auswahl und zurücksetzen', async () => {
		const { container } = await render(MiniVerlauf, {
			name: 'Elias',
			eintraege,
			summe,
			ehemalig: false
		});
		expect(page.getByText('Ehemalige*r Mini').query()).toBeNull();
		const art = page.getByRole('radiogroup', { name: 'Art' });
		const labels = [...art.element().querySelectorAll('label')].map((l) => l.textContent!.trim());
		expect(labels).toEqual([
			'Alle',
			'Dienste',
			'Vertretungen',
			'Extra-Dienste',
			'Proben',
			'Ferien',
			'Meilensteine'
		]);
		await page.getByRole('radio', { name: 'Extra-Dienste' }).click();
		expect(zeilen(container)).toHaveLength(3);
		await page.getByRole('radio', { name: 'Alle' }).click();
		const auswahl = page.getByRole('combobox', { name: 'Schuljahr' });
		const liste = (await klappOptionen(auswahl)).map((o) => o.text);
		const optionen = liste;
		expect(optionen).toEqual(['Alle Schuljahre', '2025/26', '2024/25', '2023/24']);
		await waehle(auswahl, '2024/25');
		expect(zeilen(container)).toHaveLength(1);
		await waehle(auswahl, 'Alle Schuljahre');
		const suche = page.getByRole('searchbox', { name: 'Suchen (Titel oder Ort)' });
		await suche.fill('pfarrsaal');
		expect(zeilen(container)).toHaveLength(1);
		await expect.element(page.getByText('1 von 14 Einträgen')).toBeVisible();
		await suche.fill('zzz');
		expect(zeilen(container)).toHaveLength(0);
		await expect.element(page.getByText('Keine Einträge für diese Auswahl.')).toBeVisible();
		await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
		expect(zeilen(container)).toHaveLength(14);
		await expect.element(page.getByText('14 Einträge')).toBeVisible();
	});

	it('Review N1: Künftiges steht oben unter „Demnächst“, nicht im Schuljahr', async () => {
		const d = {
			...VERLAUF_TESTDATEN,
			wochen: [
				...VERLAUF_TESTDATEN.wochen,
				{ id: 'dw-z', beginn: '2026-03-22', minis: ['k-elias'], veroeffentlicht: true }
			]
		};
		const { container } = await render(MiniVerlauf, {
			name: 'Elias',
			eintraege: verlauf('k-elias', d),
			summe,
			ehemalig: false
		});
		const ueberschriften = [...container.querySelectorAll('h2')].map((h) => h.textContent);
		expect(ueberschriften[0]).toBe('Demnächst');
		const demnaechst = page.getByRole('list', { name: 'Demnächst' });
		expect(demnaechst.element().textContent).toContain('Dienstwoche 22.3.');
		expect(
			page.getByRole('list', { name: 'Schuljahr 2025/26' }).element().textContent
		).not.toContain('Dienstwoche 22.3.');
	});

	it('Review N3: Einzeltermine zeigen Monat und Tag', async () => {
		const { container } = await render(MiniVerlauf, {
			name: 'Elias',
			eintraege,
			summe,
			ehemalig: false
		});
		const marke = container.querySelector('li[data-art="probe"] .datumsmarke')!;
		expect(marke.querySelector('.oben')!.textContent).toBe('Feb.');
		expect(marke.querySelector('.unten')!.textContent).toBe('20');
	});

	it('Review K1: zwei Änderungen in derselben Minute rendern ohne Fehler', async () => {
		const am = '2026-03-01T10:00';
		const d = {
			...VERLAUF_TESTDATEN,
			gewandVerlauf: [
				{ miniId: 'k-elias', am, groesse: '140' },
				{ miniId: 'k-elias', am, groesse: '146' }
			],
			merkmalVerlauf: [
				{ miniId: 'k-elias', am, art: 'obermini' as const, wert: true },
				{ miniId: 'k-elias', am, art: 'obermini' as const, wert: false }
			]
		};
		const { container } = await render(MiniVerlauf, {
			name: 'Elias',
			eintraege: verlauf('k-elias', d),
			summe,
			ehemalig: false
		});
		const texte = [...container.querySelectorAll('li[data-art="meilenstein"]')].map(
			(l) => l.textContent!
		);
		expect(texte.filter((t) => /Gewandgröße|Obermini/.test(t))).toHaveLength(4);
	});

	it('leerer Verlauf: Hinweis ohne Filter', async () => {
		await render(MiniVerlauf, {
			name: 'Lena',
			eintraege: [],
			summe: { dienste: 0, extras: 0 },
			ehemalig: false
		});
		await expect.element(page.getByText('Noch nichts im Verlauf.')).toBeVisible();
		expect(page.getByRole('radiogroup', { name: 'Art' }).query()).toBeNull();
	});

	it('Drucken ruft die Druckansicht', async () => {
		const druck = vi.spyOn(window, 'print').mockImplementation(() => {});
		await render(MiniVerlauf, { name: 'Elias', eintraege, summe, ehemalig: false });
		await page.getByRole('button', { name: 'Drucken / als PDF speichern' }).click();
		expect(druck).toHaveBeenCalledOnce();
		druck.mockRestore();
	});

	it('390 px: nichts steht seitlich über', async () => {
		await page.viewport(390, 844);
		const { container } = await render(MiniVerlauf, {
			name: 'Elias',
			eintraege,
			summe,
			ehemalig: true
		});
		const blatt = container.querySelector('.verlauf-blatt') as HTMLElement;
		// Die Chip-Leiste hat 4 px negativen Rand für den Fokusring (FilterChips), sie scrollt selbst.
		const ueber = [...blatt.querySelectorAll('*')]
			.filter((e) => e.getBoundingClientRect().right > 391 && !e.closest('.chips'))
			.map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)}`);
		expect(ueber).toEqual([]);
	});
});
