import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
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

	it('je Kind Avatar, Name, „Team 1 · seit Sept. 2023 · 24 Dienste“, ⋯ und Chips mit Namen', async () => {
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
			'Team 1 · seit Sept. 2023 · 24 Dienste'
		);
		// Fehlende Teile fallen weg.
		expect(kinder[1].querySelector('.zahlen')!.textContent).toBe('1 Dienst');
		expect(kinder[0].querySelector('.namensmarke')).not.toBeNull();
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
			kinder: [{ name: 'Elias', gewand: 140 }],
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
			kinder: [{ name: 'Elias', gewand: 140 }],
			oberminis: []
		});
		await expect.element(page.getByText(/^Obermini/)).not.toBeInTheDocument();
	});
	it('Eltern mit zwei Kindern: je Kind mit Namen', async () => {
		await render(VorDemDienst, {
			...basis,
			fuerKind: true,
			kinder: [{ name: 'Jonas', gewand: 130 }, { name: 'Mia' }],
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
			kinder: [{ name: 'Elias', gewand: 140 }],
			oberminis: ['Hannah']
		});
		const teil = page.getByRole('region', { name: 'Vorschau: Vor dem Dienst' });
		await expect.element(teil.getByText('Beispielwoche')).toBeVisible();
	});
});

describe('GewandDialog (P9f2b §1.1)', () => {
	const basis = { offen: true, name: 'Elias', fuerKind: false, gewand: 140, onzurueck: () => {} };
	it('mittel, Größe, Messhinweis, „Gewand wird zu klein“ ruft onmelden; nur „Fertig“', async () => {
		const onmelden = vi.fn();
		await render(GewandDialog, {
			...basis,
			gemeldet: false,
			darfMelden: true,
			darfZurueckziehen: false,
			onmelden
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
			onmelden: () => {},
			onzurueck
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
