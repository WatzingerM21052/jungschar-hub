import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Component } from 'svelte';
import PassAlbum from './PassAlbum.svelte';
import PassReisepass from './PassReisepass.svelte';
import PassRucksack from './PassRucksack.svelte';
import PassSternbildSchlicht from './PassSternbildSchlicht.svelte';
import PassSternenhimmel from './PassSternenhimmel.svelte';
import PassWanderkarte from './PassWanderkarte.svelte';
import PassHeft from './PassHeft.svelte';
import PassTuch from './PassTuch.svelte';
import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
import type { PassAbzeichen } from '#lib/pass/blaetter.ts';
import { passBewegungSetzen } from '#lib/pass/bewegung.svelte.ts';

/*
 * Feste Testuhr: Die Startdaten hängen am Stichtag (`demoStichtag`), und nach
 * dem letzten Testtag läuft die Demo im 8-Wochen-Kreis. Ohne feste Uhr wären
 * die Erwartungen dieser Datei vom echten Kalender abhängig.
 */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

/*
 * Pass-Rework 12.12.: Heft (Standard), Aufnähertuch und Album. Ältestes
 * zuerst, je Jungscharjahr eigene Blätter, kein Zähler (Brief §11.4). Jede
 * Größe passt: nur ein Blatt im DOM, Wegweiser ab vier Blättern, Suche
 * springt zum richtigen Blatt.
 */
const abzeichen: PassAbzeichen[] = [
	{ id: 'rallye', titel: 'Rallye', datum: '2026-09-26', wofuer: 'Bei einer Rätselrallye dabei' },
	{
		id: 'sternsingen',
		titel: 'Stern­singen',
		datum: '2026-01-05',
		wofuer: 'Beim Sternsingen dabei'
	},
	{ id: 'lager-1', titel: '1. Lager', datum: '2026-07-18', wofuer: 'Zum ersten Mal auf Lager' }
];
const kind = { vorname: 'Jonas', farbe: '#6a3d9a', gruppen: 'Füchse' };
const angaben = { jungschar: '2025-09-20' };
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ');
const sauber = (t: string | null) => (t ?? '').replaceAll('­', '').replace(/\s+/g, ' ').trim();

function viele(n: number): PassAbzeichen[] {
	const start = Date.UTC(2020, 8, 1);
	const spanne = Date.UTC(2026, 10, 1) - start;
	return Array.from({ length: n }, (_, i) => ({
		id: `a-${i}`,
		titel: `Erlebnis ${i}`,
		datum: new Date(start + Math.floor((spanne * i) / n)).toISOString().slice(0, 10),
		wofuer: `Erinnerung ${i}`,
		motiv: 'rallye'
	}));
}

type Ansicht = {
	name: string;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	komponente: Component<any>;
	titel: RegExp;
	/** Auswahl der Abzeichen-Plätze (ohne „noch frei“). */
	plaetze: string;
	proBlatt: number;
	antippen: boolean;
};
const ANSICHTEN: Ansicht[] = [
	{
		name: 'Heft',
		komponente: PassHeft,
		titel: /Jonas’ Abenteuer-Pass/,
		plaetze: 'button.platz',
		proBlatt: 6,
		antippen: true
	},
	{
		name: 'Aufnähertuch',
		komponente: PassTuch,
		titel: /Jonas’ Aufnähertuch/,
		plaetze: 'button.fleck',
		proBlatt: 8,
		antippen: true
	},
	{
		name: 'Album',
		komponente: PassAlbum,
		titel: /Jonas’ Erinnerungen/,
		plaetze: 'li.karte:not(.frei)',
		proBlatt: 8,
		antippen: true
	},
	{
		name: 'Reisepass',
		komponente: PassReisepass,
		titel: /Jonas’ Reisepass/,
		plaetze: 'button.abdruck',
		proBlatt: 8,
		antippen: true
	},
	{
		name: 'Sternenhimmel',
		komponente: PassSternenhimmel,
		titel: /Jonas’ Sternenhimmel/,
		plaetze: 'button.stern',
		proBlatt: 8,
		antippen: true
	},
	{
		name: 'Sternenhimmel (schlicht)',
		komponente: PassSternbildSchlicht,
		titel: /Jonas’ Sternenhimmel/,
		plaetze: 'button.stern',
		proBlatt: 8,
		antippen: true
	},
	{
		name: 'Lager-Rucksack',
		komponente: PassRucksack,
		titel: /Jonas’ Rucksack/,
		plaetze: 'button.fleck',
		proBlatt: 8,
		antippen: true
	}
];

/* Die Wanderkarte blättert nicht, sie ist ein langer Weg (User 13.12.): eigene Tests unten. */
const WANDERKARTE: Ansicht = {
	name: 'Wanderkarte',
	komponente: PassWanderkarte,
	titel: /Jonas’ Wanderkarte/,
	plaetze: 'button.aufnaeher',
	proBlatt: 40,
	antippen: true
};

const zeigen = (a: Ansicht, liste: PassAbzeichen[]) =>
	render(a.komponente, { kind, angaben, seit: '2025-09-20', abzeichen: liste } as never);
/** Namen in zeitlicher Reihenfolge (die Wanderkarte zeigt das Neueste oben). */
const namen = (a: Ansicht) => {
	const liste = [...document.querySelectorAll(a.plaetze)].map((b) =>
		sauber(b.querySelector('.titel, strong, .name')?.textContent ?? '').replace(', neu', '')
	);
	return a === WANDERKARTE ? liste.reverse() : liste;
};

for (const a of ANSICHTEN) {
	describe(`Abenteuer-Pass: ${a.name}`, () => {
		it('öffnet beim neuesten Jungscharjahr, ältestes zuerst, ohne Zähler', async () => {
			zeigen(a, abzeichen);
			await expect.element(page.getByRole('heading', { name: a.titel })).toBeVisible();
			// 2026/27 ist das neueste Jahr: nur die Rallye, dazu der freie Platz.
			expect(namen(a)).toEqual(['Rallye']);
			expect(text()).toContain('2026/27');
			expect(text()).toContain('noch frei');
			expect(text()).not.toMatch(/\d+ Abzeichen/);
			// Wegweiser mit Suche und Filtern ist immer da (User 12.12.).
			await expect.element(page.getByRole('navigation', { name: /Im Pass von/ })).toBeVisible();
			await page
				.getByRole('button', { name: /2025\/26/ })
				.first()
				.click();
			expect(namen(a)).toEqual(['Sternsingen', '1. Lager']);
		});

		// Heft und Tuch öffnen den gemeinsamen Dialog (eigener Test unten).
		if (
			a.antippen &&
			![
				'Heft',
				'Aufnähertuch',
				'Album',
				'Wanderkarte',
				'Reisepass',
				'Sternenhimmel',
				'Sternenhimmel (schlicht)',
				'Lager-Rucksack'
			].includes(a.name)
		) {
			it('Antippen zeigt Datum und Erinnerung, erneutes Antippen schließt', async () => {
				zeigen(a, abzeichen);
				const rallye = page.getByRole('button', { name: /^Rallye/ });
				await rallye.click();
				expect(text()).toContain('Bei einer Rätselrallye dabei');
				expect(rallye.element().getAttribute('aria-expanded')).toBe('true');
				await rallye.click();
				expect(text()).not.toContain('Bei einer Rätselrallye dabei');
			});
		}

		it('ohne Abzeichen: nur der freie Platz', async () => {
			zeigen(a, []);
			await expect.element(page.getByRole('heading', { name: a.titel })).toBeVisible();
			expect(document.querySelectorAll(a.plaetze)).toHaveLength(0);
			expect(text()).toContain('noch frei');
		});

		it('frisch vergebene Abzeichen tragen „Neu“', async () => {
			const d = demoJetzt();
			const heute = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
			zeigen(a, [
				...abzeichen,
				{ id: 'neu', titel: 'Tierpark', datum: heute, wofuer: 'Im Tierpark' }
			]);
			await expect.element(page.getByRole('heading', { name: a.titel })).toBeVisible();
			expect(document.querySelectorAll('.neu-marke')).toHaveLength(1);
			expect(document.querySelector('.neu-marke')?.getAttribute('aria-hidden')).toBe('true');
			expect(text()).toContain('Tierpark, neu');
		});

		it('viele Abzeichen (200, die Aufteilung ist bis 100 000 getestet): nur ein Blatt im DOM, Filter, Seite zum Eintippen und Suche', async () => {
			await page.viewport(1280, 900);
			zeigen(a, viele(200));
			const wege = page.getByRole('navigation', { name: 'Im Pass von Jonas’ blättern' });
			await expect.element(wege).toBeVisible();
			expect(document.querySelectorAll(a.plaetze).length).toBeLessThanOrEqual(a.proBlatt);
			expect(text()).not.toMatch(/200/);
			// Jahr filtern: nur noch Blätter dieses Jahres, ohne freien Platz.
			const vorher = namen(a);
			const jahr = wege.getByRole('combobox', { name: 'Jungscharjahr' });
			await jahr.click();
			await page.getByRole('option', { name: '2021/22' }).click();
			await expect.poll(() => namen(a)).not.toEqual(vorher);
			expect(text()).not.toContain('noch frei');
			expect(text()).toContain('Filter löschen');
			// Seite eintippen springt im Jahr.
			const seite = wege.getByRole('textbox', { name: /im Jungscharjahr 2021\/22/ });
			const erste = namen(a);
			await seite.fill('2');
			await seite
				.element()
				.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
			await expect.poll(() => namen(a)).not.toEqual(erste);
			// Jahreszeit: was nichts ergäbe, ist gesperrt; Winter gibt es.
			await wege.getByRole('button', { name: 'Winter' }).click();
			expect(namen(a).length).toBeGreaterThan(0);
			// Suche springt auch aus einem Filter heraus zum Abzeichen.
			await wege.getByRole('combobox', { name: /Abzeichen suchen/ }).fill('Erlebnis 199');
			await page.getByRole('option', { name: /^Erlebnis 199 · / }).click();
			await expect.poll(() => namen(a)).toContain('Erlebnis 199');
			expect(document.querySelectorAll(a.plaetze).length).toBeLessThanOrEqual(a.proBlatt);
		});
	});
}

for (const name of [
	'Heft',
	'Aufnähertuch',
	'Album',
	'Wanderkarte',
	'Reisepass',
	'Sternenhimmel',
	'Sternenhimmel (schlicht)',
	'Lager-Rucksack'
]) {
	it(`${name}: Antippen öffnet den Dialog zum Abzeichen mit Beschreibung, Blättern und Schließen`, async () => {
		zeigen(
			[...ANSICHTEN, WANDERKARTE].find((x) => x.name === name)!,
			[
				...abzeichen.slice(1),
				{ ...abzeichen[0], beschreibung: 'Mit Karte und Kompass quer durchs Dorf.' }
			]
		);
		await page.getByRole('button', { name: /^Rallye/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Rallye' });
		await expect.element(dialog).toBeVisible();
		await expect.element(dialog.getByText('Bei einer Rätselrallye dabei')).toBeVisible();
		await expect.element(dialog.getByText('Mit Karte und Kompass quer durchs Dorf.')).toBeVisible();
		await dialog.getByRole('button', { name: /Voriges/ }).click();
		await expect.element(page.getByRole('dialog', { name: '1. Lager' })).toBeVisible();
		await page.getByRole('button', { name: 'Schließen' }).click();
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
	});
}

describe('Abenteuer-Pass: Wanderkarte', () => {
	it('ein langer Weg: Neuestes oben, Anfang unten, Wegweiser, ohne Zähler', async () => {
		await page.viewport(1280, 900);
		zeigen(WANDERKARTE, abzeichen);
		await expect.element(page.getByRole('heading', { name: WANDERKARTE.titel })).toBeVisible();
		expect(namen(WANDERKARTE)).toEqual(['Sternsingen', '1. Lager', 'Rallye']);
		const oben = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top;
		expect(oben('.frei')).toBeLessThan(oben('.start-schild'));
		expect(text()).toContain('Hier ging’s los');
		expect(text()).not.toMatch(/\d+ Abzeichen/);
		await expect
			.element(page.getByRole('navigation', { name: /Wegweiser durch Jonas’ Jahre/ }))
			.toBeVisible();
		// Wenige Abzeichen: alles auf einmal, nichts nachzuladen.
		expect(text()).not.toContain('Mehr laden');
	});

	it('ohne Abzeichen: nur der freie Platz', async () => {
		zeigen(WANDERKARTE, []);
		await expect.element(page.getByRole('heading', { name: WANDERKARTE.titel })).toBeVisible();
		expect(document.querySelectorAll(WANDERKARTE.plaetze)).toHaveLength(0);
		expect(text()).toContain('noch frei');
	});

	it('frisch vergebene Abzeichen tragen „Neu“', async () => {
		const d = demoJetzt();
		const heute = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
		zeigen(WANDERKARTE, [
			...abzeichen,
			{ id: 'neu', titel: 'Tierpark', datum: heute, wofuer: 'Im Tierpark' }
		]);
		await expect.element(page.getByRole('heading', { name: WANDERKARTE.titel })).toBeVisible();
		expect(document.querySelectorAll('.neu-marke')).toHaveLength(1);
		expect(text()).toContain('Tierpark, neu');
	});

	it('viele Abzeichen: Stück für Stück („Mehr laden“, „Alles laden“), Suche findet auch Älteres', async () => {
		await page.viewport(1280, 900);
		// Dabei seit Herbst 2020, wie die Abzeichen.
		render(PassWanderkarte, { kind, angaben, seit: '2020-09-01', abzeichen: viele(200) } as never);
		await expect.element(page.getByRole('heading', { name: WANDERKARTE.titel })).toBeVisible();
		// Zuerst höchstens ein Stück (40), gezeichnet wird nur, was nahe am Blick liegt.
		expect(document.querySelectorAll(WANDERKARTE.plaetze).length).toBeLessThanOrEqual(40);
		expect(text()).not.toContain('Hier ging’s los');
		const hoehe = () => document.querySelector<HTMLElement>('.wanderkarte .karte')!.offsetHeight;
		const vorher = hoehe();
		await page.getByRole('button', { name: 'Mehr laden' }).click();
		await expect.poll(hoehe).toBeGreaterThan(vorher);
		// Ältere Abzeichen über die Suche: der Weg wächst bis dorthin, der Dialog öffnet.
		await page.getByRole('combobox', { name: /Abzeichen suchen/ }).fill('Erlebnis 3 ');
		await page.getByRole('option', { name: /^Erlebnis 3 · / }).click();
		await expect.element(page.getByRole('dialog', { name: 'Erlebnis 3' })).toBeVisible();
		await page.getByRole('button', { name: 'Schließen' }).click();
		// Der Weg reicht jetzt bis kurz vor den Anfang: drei ältere fehlen noch.
		await expect.poll(() => document.querySelector('.start-schild')?.textContent).toMatch(/2020/);
		expect(text()).toContain('Alles laden');
	});

	it('Alles laden holt den Rest, wenn er überschaubar ist', async () => {
		await page.viewport(1280, 900);
		// Dabei seit Herbst 2020, wie die Abzeichen.
		render(PassWanderkarte, { kind, angaben, seit: '2020-09-01', abzeichen: viele(120) } as never);
		await page.getByRole('button', { name: 'Alles laden' }).click();
		await expect.poll(() => text()).toContain('Hier ging’s los');
		expect(text()).not.toContain('Mehr laden');
	});
});

describe('Abenteuer-Pass: Heft', () => {
	it('Filter bleiben auch ohne Abzeichen da und erklären sich', async () => {
		await page.viewport(1280, 900);
		zeigen(ANSICHTEN[0], []);
		const wege = page.getByRole('navigation', { name: /Im Pass von/ });
		await expect.element(wege).toBeVisible();
		// aria-disabled zählt für den Klick-Test als gesperrt, deshalb force.
		await wege.getByRole('button', { name: 'Sommer' }).click({ force: true });
		await expect
			.poll(() => document.querySelector('.wege [role="status"]')?.textContent)
			.toMatch(/Noch keine Abzeichen/);
	});

	it('Steckbrief mit echten Angaben und Sprung zum ersten Abenteuer', async () => {
		zeigen(ANSICHTEN[0], abzeichen);
		await expect.element(page.getByText('Jungschar seit')).toBeVisible();
		expect(text()).toContain('September 2025');
		expect(text()).toContain('Füchse');
		await page.getByRole('button', { name: /Erstes Abenteuer/ }).click();
		expect(namen(ANSICHTEN[0])).toEqual(['Sternsingen', '1. Lager']);
		await expect.element(page.getByRole('dialog', { name: 'Sternsingen' })).toBeVisible();
	});

	it('100 Jungscharjahre: höchstens fünf Lesezeichen, drei Bänder plus „+N Jahre“ in einer Zeile, Heft bleibt gleich groß', async () => {
		await page.viewport(1600, 900);
		const hundert: PassAbzeichen[] = Array.from({ length: 100 }, (_, i) => ({
			id: `j-${i}`,
			titel: `Lager ${i}`,
			datum: `${1927 + i}-10-15`,
			wofuer: 'Dabei'
		}));
		zeigen(ANSICHTEN[0], abzeichen);
		await expect.element(page.getByText('Jungschar seit')).toBeVisible();
		const vorher = document.querySelector('.seite.links')!.getBoundingClientRect();
		zeigen(ANSICHTEN[0], hundert);
		await expect.poll(() => document.querySelectorAll('.jahre li').length).toBeGreaterThan(0);
		const heft = document.querySelectorAll('.heft')[1];
		expect(heft.querySelectorAll('.lesezeichen button').length).toBeLessThanOrEqual(5);
		expect(heft.querySelectorAll('.jahre button[aria-pressed]').length).toBeLessThanOrEqual(5);
		const mehr = page.getByRole('combobox', { name: 'Weitere Jungscharjahre' }).last();
		await expect.element(mehr).toHaveTextContent('+97 Jahre');
		// Aktuelles Jahr zuerst, dann absteigend.
		expect(
			[...heft.querySelectorAll('.jahre button[aria-pressed]')].map((b) => b.textContent?.trim())
		).toEqual(['2026/27', '2025/26', '2024/25']);
		const nachher = heft.querySelector('.seite.links')!.getBoundingClientRect();
		expect(Math.round(nachher.width)).toBe(Math.round(vorher.width));
		expect(Math.round(nachher.height)).toBe(Math.round(vorher.height));
		// Ein Jahr aus der Liste schlägt es auf.
		// Lange Liste: oben ein Suchfeld, höchstens 60 Einträge, der Rest über die Suche.
		await mehr.click();
		expect(document.querySelectorAll('.liste.sichtbar [role=option]').length).toBe(60);
		await expect.element(page.getByText(/Noch 37 weitere/)).toBeVisible();
		await userEvent.keyboard('1930');
		await page.getByRole('option', { name: '1930/31' }).click();
		await expect.poll(() => heft.querySelector('.blatt-kopf h3')?.textContent).toContain('1930/31');
	});

	it('Lesezeichen je Jahr am PC, keine Endlos-Animation', async () => {
		await page.viewport(1280, 900);
		zeigen(ANSICHTEN[0], abzeichen);
		const zeichen = page.getByRole('group', { name: 'Jungscharjahr aufschlagen' });
		await expect.element(zeichen).toBeVisible();
		await zeichen.getByRole('button', { name: /2025\/26/ }).click();
		expect(namen(ANSICHTEN[0])).toEqual(['Sternsingen', '1. Lager']);
		for (const an of document.querySelector('.heft')!.getAnimations({ subtree: true }))
			expect(an.effect?.getTiming().iterations).not.toBe(Infinity);
	});

	it('Animationen (Design-Werkstatt, Standard aus): aus liegt nichts herum, an wendet sich das Blatt einmal', async () => {
		await page.viewport(1280, 900);
		zeigen(ANSICHTEN[0], abzeichen);
		await expect.element(page.getByText('Jungschar seit')).toBeVisible();
		expect(document.querySelector('.fallendes')).toBeNull();
		passBewegungSetzen(true);
		try {
			await expect.poll(() => document.querySelector('.fallendes')).not.toBeNull();
			const zeichen = page.getByRole('group', { name: 'Jungscharjahr aufschlagen' });
			await zeichen.getByRole('button', { name: /2025\/26/ }).click();
			await expect.poll(() => document.querySelector('.blattwende')).not.toBeNull();
			expect(document.querySelector('.blattwende')?.getAttribute('aria-hidden')).toBe('true');
			for (const an of document.querySelector('.heft')!.getAnimations({ subtree: true }))
				expect(an.effect?.getTiming().iterations).not.toBe(Infinity);
			await expect.poll(() => document.querySelector('.blattwende'), { timeout: 4000 }).toBeNull();
		} finally {
			passBewegungSetzen(false);
		}
	});
});

describe('Abenteuer-Pass: Sternenhimmel als Karte', () => {
	const himmel = () => ANSICHTEN.find((x) => x.name === 'Sternenhimmel')!;
	const lageVon = (name: string) => {
		const b = [...document.querySelectorAll<HTMLElement>('button.stern')].find((x) =>
			sauber(x.textContent).startsWith(name)
		)!;
		const r = b.getBoundingClientRect();
		return { x: r.left, y: r.top };
	};
	function zeiger(typ: string, x: number, y: number) {
		const karte = document.querySelector<HTMLElement>('.karte')!;
		karte.dispatchEvent(
			new PointerEvent(typ, {
				bubbles: true,
				pointerId: 1,
				pointerType: 'mouse',
				button: 0,
				clientX: x,
				clientY: y
			})
		);
	}

	it('Sternbild antippen, dann verschieben: die Karte bleibt, wo man sie hinzieht, kein Dialog', async () => {
		await page.viewport(1280, 900);
		zeigen(himmel(), viele(40));
		await expect.element(page.getByRole('heading', { name: /Sternenhimmel/ })).toBeVisible();
		// Älteres Sternbild wählen (Blättern) und den Flug abwarten.
		await page
			.getByRole('button', { name: /^Voriges Sternbild|Sternbild \d|\d{4}\/\d{2}/ })
			.first()
			.click();
		// Flug abwarten (höchstens 1,5 s).
		await new Promise((r) => setTimeout(r, 1700));
		const name = sauber(document.querySelector('button.stern strong')?.textContent ?? '');
		const vorher = lageVon(name);
		const karte = document.querySelector<HTMLElement>('.karte')!.getBoundingClientRect();
		const x0 = karte.left + 40;
		const y0 = karte.top + karte.height / 2;
		zeiger('pointerdown', x0, y0);
		for (let i = 1; i <= 10; i++) zeiger('pointermove', x0 + i * 20, y0 + i * 5);
		zeiger('pointerup', x0 + 200, y0 + 50);
		document.querySelector<HTMLElement>('.karte')!.click();
		await new Promise((r) => setTimeout(r, 900));
		const nachher = lageVon(name);
		expect(Math.round(nachher.x - vorher.x)).toBe(200);
		expect(Math.round(nachher.y - vorher.y)).toBe(50);
		expect(document.querySelector('dialog[open]')).toBeNull();
	});

	it('Mausrad und Knöpfe zoomen, „Zum gewählten Sternbild“ holt es zurück', async () => {
		await page.viewport(1280, 900);
		zeigen(himmel(), viele(40));
		await expect.element(page.getByRole('heading', { name: /Sternenhimmel/ })).toBeVisible();
		await new Promise((r) => setTimeout(r, 300));
		const abstand = () => {
			const s = [...document.querySelectorAll<HTMLElement>('.sterne li')].map((l) =>
				parseFloat(l.style.left)
			);
			return Math.max(...s) - Math.min(...s);
		};
		const start = abstand();
		await page.getByRole('button', { name: 'Weiter weg' }).click();
		expect(abstand()).toBeLessThan(start);
		const karte = document.querySelector<HTMLElement>('.karte')!;
		const r = karte.getBoundingClientRect();
		karte.dispatchEvent(
			new WheelEvent('wheel', {
				bubbles: true,
				cancelable: true,
				deltaY: -400,
				clientX: r.left + r.width / 2,
				clientY: r.top + r.height / 2
			})
		);
		await expect.poll(abstand).toBeGreaterThan(start * 0.9);
		await page.getByRole('button', { name: 'Ganzen Himmel zeigen' }).click();
		await page.getByRole('button', { name: 'Zum gewählten Sternbild' }).click();
		await expect.poll(() => Math.round(abstand())).toBe(Math.round(start));
	});
});
