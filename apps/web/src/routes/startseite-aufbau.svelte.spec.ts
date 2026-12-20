import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { aktionen } from '#lib/demo/aktionen.ts';
import { meineMiniIds } from '#lib/demo/familie.svelte.ts';
import type { Ansicht } from '#lib/demo/konten.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag, zeitVor } from '#lib/demo/termine.ts';
import { albumSichtbarkeit, demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus } from '#lib/leitung.ts';
import Seite from './+page.svelte';

/*
 * Aufbau der Startseite je Rolle (Rework P6, Spez. §2 und §6): Reihenfolge der
 * Abschnitte, Neuigkeiten aus drei Quellen, Karten „Weitere Erlebnisse“,
 * Landschaft nur für Familie, Jugend und Mitglied.
 */
const heute = demoStichtag(tagSchluessel(new Date()));

/**
 * Namen der Regionen in Dokumentreihenfolge, ohne die Dienst-Karte: Sie ist
 * seit D3 eine Bühne, benannt nach dem Zeitraum bzw. nächsten Gottesdienst,
 * und steht je nach Stichtag da (eigener Test unten).
 */
const regionen = () =>
	[...document.querySelectorAll('section[aria-labelledby]')]
		.filter((el) => !el.closest('.dienstkarte'))
		.map((el) => {
			const text = document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent ?? '';
			return text.trim().replace(/ ·.*$/, '');
		});
const karten = () =>
	page
		.getByRole('region', { name: 'Weitere Erlebnisse' })
		.getByRole('link')
		.elements()
		.map((a) => a.querySelector('strong')?.textContent ?? '');
const neuigkeiten = () => page.getByRole('region', { name: 'Neuigkeiten' });

function zeigen(ansicht: Ansicht) {
	anmelden(ansicht);
	render(Seite, {} as never);
}

describe('Startseite: Aufbau je Rolle', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Eltern: Nächstes, Aufgaben, Neuigkeiten, Weitere Erlebnisse; Landschaft dahinter', async () => {
		zeigen('eltern');
		await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(document.querySelector('h1')!.textContent).toMatch(/^Hallo, /);
		// P9e: Die Dienst-Karte ist eine eigene Region, ihr Name hängt vom Stichtag ab (`regionen` lässt sie aus).
		expect(regionen()).toEqual(['Als Nächstes', 'Aufgaben', 'Neuigkeiten', 'Weitere Erlebnisse']);
		expect(karten()).toEqual(['Aktivitäten', 'Galerie', 'Abenteuer-Pass', 'Ideenkiste']);
		const landschaft = document.querySelector('.landschaft')!;
		expect(landschaft.getAttribute('aria-hidden')).toBe('true');
		expect(landschaft.querySelectorAll('.ebene:not(.szene)')).toHaveLength(5);
		// Die Auswahl „Ansicht für“ gibt es mit mehreren Kindern.
		await expect.element(page.getByLabelText('Ansicht für')).toBeVisible();
		// Nichts öffnet von selbst.
		expect(document.querySelector('dialog[open]')).toBeNull();
	});

	it('Sophie (Jugend, Mini): nächster Dienst, Minis-Karte zuerst, kein Abenteuer-Pass', async () => {
		zeigen('jugend');
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Hallo, Sophie');
		expect(regionen()).toEqual([
			'Dein nächster Dienst',
			'Aufgaben',
			'Neuigkeiten',
			'Weitere Erlebnisse'
		]);
		expect(karten()).toEqual(['Minis', 'Aktivitäten', 'Galerie', 'Ideenkiste']);
		// Im Bereich „Dein nächster Dienst“: Ist die Woche geschafft, führt auch
		// die Aufgaben-Karte mit demselben Namen zu den Wochen (datumsabhängig).
		const wochen = page
			.getByRole('region', { name: /^Dein nächster Dienst/ })
			.getByRole('link', { name: 'Zu den Dienstwochen' });
		await expect.element(wochen).toBeVisible();
		expect(wochen.element().getAttribute('href')).toMatch(/\/minis$/);
		expect(document.body.textContent).not.toContain('Ansicht für');
	});

	it('Mitglied ab 18: dieselbe Welt, Karten nach Minis-Bezug', async () => {
		zeigen('mitglied');
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Hallo, Elias');
		expect(regionen().slice(1)).toEqual(['Aufgaben', 'Neuigkeiten', 'Weitere Erlebnisse']);
		const erwartet = ['Aktivitäten', 'Galerie', 'Ideenkiste'];
		expect(karten()).toEqual(meineMiniIds().length > 0 ? ['Minis', ...erwartet] : erwartet);
		expect(document.querySelector('.landschaft')).not.toBeNull();
	});

	it('Leitung: nur der Weg in den Leitungsraum, keine Landschaft (Brief §6.3)', async () => {
		zeigen('leitung');
		const weiter = page.getByRole('link', { name: /^Zum Leitungsraum/ });
		await expect.element(weiter).toBeVisible();
		expect(weiter.element().getAttribute('href')).toMatch(/\/leitung$/);
		expect(document.querySelector('.landschaft')).toBeNull();
		expect(regionen()).toEqual([]);
	});

	it('Kinder-Filter: Aufgaben nur für das gewählte Kind, Neuigkeiten bleiben', async () => {
		zeigen('eltern');
		const zeile = page.getByRole('button', { name: /^Aufgaben:/ });
		await expect.element(zeile).toHaveAccessibleName(/1 dringend$/);
		const vorher = neuigkeiten().getByRole('link').elements().length;
		// Lena hat eine gültige Gesundheits-Einwilligung: nichts Dringendes mehr.
		demo.kind = 'k-lena';
		await expect.element(page.getByText(/· 1 dringend/)).not.toBeInTheDocument();
		expect(neuigkeiten().getByRole('link').elements()).toHaveLength(vorher);
	});
});

describe('Startseite: Neuigkeiten', () => {
	beforeEach(() => demoZuruecksetzen());
	afterEach(() => {
		const i = aktionen.findIndex((a) => a.id === 'test-aktion');
		if (i >= 0) aktionen.splice(i, 1);
	});

	const testAktion = (schlussInTagen: number) =>
		aktionen.push({
			...structuredClone(aktionen.find((a) => a.id === 'lager-2027')!),
			id: 'test-aktion',
			titel: 'Testaktion',
			anmeldeschluss: tagPlus(heute, schlussInTagen),
			// Heute früh ausgeschrieben: steht ganz oben.
			ausgeschrieben: zeitVor(heute, 0, 0, 1)
		});

	it('der neueste Beitrag steht groß oben, der zweite klein, dazu „Alle Neuigkeiten“', async () => {
		zeigen('eltern');
		const links = neuigkeiten().getByRole('link');
		await expect.element(links.first()).toBeVisible();
		const [erste, zweite, alle] = links.elements();
		expect(erste.classList.contains('gross')).toBe(true);
		expect(erste.textContent).toContain('Laternen für das Martinsfest');
		expect(erste.textContent).toContain('Info der Füchse');
		expect(erste.getAttribute('href')).toMatch(/\/mehr\/infos#i-1$/);
		expect(zweite.classList.contains('gross')).toBe(false);
		expect(zweite.textContent).toContain('Jungscharlager 2027');
		expect(alle.textContent).toContain('Alle Neuigkeiten');
		expect(alle.getAttribute('href')).toMatch(/\/neuigkeiten$/);
		expect(links.elements()).toHaveLength(3);
	});

	it('neu ausgeschriebene Aktion mit offener Anmeldung ist der erste Beitrag', async () => {
		testAktion(5);
		zeigen('eltern');
		const erste = neuigkeiten().getByRole('link').first();
		await expect.element(erste).toBeVisible();
		expect(erste.element().textContent).toContain('Testaktion');
		expect(erste.element().getAttribute('href')).toMatch(/\/aktionen\/test-aktion$/);
	});

	it('Aktion mit beendeter Anmeldung ist keine Neuigkeit', async () => {
		testAktion(-1);
		zeigen('eltern');
		await expect.element(neuigkeiten().getByRole('link').first()).toBeVisible();
		expect(neuigkeiten().element().textContent).not.toContain('Testaktion');
	});

	it('Jugendliche sehen keine Info der Leitung', async () => {
		zeigen('jugend');
		await expect.element(neuigkeiten().getByRole('link').first()).toBeVisible();
		expect(neuigkeiten().element().textContent).not.toContain('Laternen');
		expect(neuigkeiten().element().textContent).not.toContain('Info der');
	});

	it('Album nur noch für wer dabei war: verschwindet aus Neuigkeiten und Galerie-Karte (Kette 8)', async () => {
		zeigen('eltern');
		const galerie = page
			.getByRole('region', { name: 'Weitere Erlebnisse' })
			.getByRole('link', { name: /^Galerie/ });
		await expect.poll(() => galerie.element().textContent).toContain('Neues Album: Erntedank');
		// Die Leitung stellt das Album um (die Aktion prüft die Rolle selbst).
		demo.rolle = 'leitung';
		expect(albumSichtbarkeit('erntedank', 'teilnehmende')).not.toBeNull();
		demo.rolle = 'eltern';
		await expect.poll(() => galerie.element().textContent).toContain('Fotos von Aktionen');
		expect(galerie.element().textContent).not.toContain('Erntedank');
		expect(neuigkeiten().element().textContent).not.toContain('Erntedank');
	});

	it('ohne Neuigkeiten ein ruhiger Leerzustand', async () => {
		demo.infos = [];
		demo.alben = [];
		demo.elternbriefe = [];
		const gemerkt = aktionen.splice(0, aktionen.length);
		try {
			zeigen('eltern');
			await expect.element(page.getByText('Gerade gibt es nichts Neues.')).toBeVisible();
			expect(neuigkeiten().getByRole('link').elements()).toHaveLength(0);
		} finally {
			aktionen.push(...gemerkt);
		}
	});
});

describe('Startseite: Gottesdienste nur in der eigenen Dienstwoche als „Als Nächstes“ (E-P9a-5)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('ohne Dienstwoche von Jonas steht kein Gottesdienst mit Jonas-Marke vorne', async () => {
		anmelden('eltern');
		demo.dienstwochen = demo.dienstwochen.map((w) => ({
			...w,
			minis: w.minis.filter((id) => id !== 'k-jonas')
		}));
		// Ein Gottesdienst morgen früh, vor allen anderen Terminen.
		demo.termine.push({
			id: 'm-morgen',
			start: `${tagPlus(heute, 1)}T06:00`,
			titel: 'Frühmesse morgen',
			ort: 'Pfarrkirche',
			gruppe: 'minis',
			gottesdienst: true
		});
		render(Seite, {} as never);
		const naechstes = page.getByRole('region', { name: /^Als Nächstes/ });
		await expect.element(naechstes).toBeVisible();
		expect(naechstes.element().textContent).not.toContain('Frühmesse morgen');
		// P9e (E-P9e-7): Die Woche für alle bleibt, aber ohne Jonas' Namen.
		expect(document.querySelector('.dienstkarte')?.textContent ?? '').not.toContain('Jonas');
	});

	it('ein Extra-Dienst ohne bestätigtes eigenes Kind steht nicht vorne (Nacht-Durchsicht 6.12.)', async () => {
		anmelden('eltern');
		const extra = demo.termine.find(
			(t) => t.extra && demo.minisExtras.some((x) => x.terminId === t.id && !x.meldungen.length)
		);
		expect(extra).toBeDefined();
		// Der Extra-Dienst liegt morgen früh, vor allen anderen Terminen.
		extra!.start = `${tagPlus(heute, 1)}T05:00`;
		render(Seite, {} as never);
		const naechstes = page.getByRole('region', { name: /^Als Nächstes/ });
		await expect.element(naechstes).toBeVisible();
		expect(naechstes.element().textContent).not.toContain(extra!.titel);
	});
});

describe('Startseite: Dienst-Karte (P9e)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('steht für Eltern mit Minis da und führt zu den Minis', async () => {
		anmelden('eltern');
		render(Seite, {} as never);
		// D3: eine Bühne in `.dienstkarte`, ihr Name hängt vom Stichtag ab.
		await expect.poll(() => document.querySelector('.dienstkarte section')).not.toBeNull();
		const karte = page.elementLocator(document.querySelector('.dienstkarte section')!);
		await expect.element(karte).toBeVisible();
		await expect
			.element(karte.getByRole('link', { name: 'Zu den Dienstwochen' }))
			.toHaveAttribute('href', expect.stringMatching(/\/minis$/));
	});
});
