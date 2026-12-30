import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { passFelder, startSpielgeschichten } from '#lib/demo/spielgeschichten.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { druckBeobachten } from '#lib/drucken.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import Liste from './+page.svelte';
import Detail from './[id]/+page.svelte';
import SpielSeite from '../spiele/[id]/+page.svelte';
import { weiter, zumTeil } from '#lib/teile-test.ts';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: vi.fn(),
	afterNavigate: vi.fn()
}));

/* Spielgeschichten und Geländespiele (Block B, 13.12.). */
const karten = () => [...document.querySelectorAll('.karte h2')].map((h) => h.textContent?.trim());
const props = (id: string) => ({ data: { id }, params: { id } }) as never;

describe('Spielgeschichten: Liste', () => {
	beforeEach(() => demoZuruecksetzen());

	it('steht als Reiter in der Ideenkiste, zeigt alle und sucht auch in Rollen', async () => {
		anmelden('eltern');
		await render(Liste);
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Spielgeschichten');
		const reiter = page.getByRole('navigation', { name: 'Ideenkiste' });
		await expect
			.element(reiter.getByRole('link', { name: /^Spielgeschichten/ }))
			.toHaveAttribute('aria-current', 'page');
		await expect
			.element(reiter.getByRole('link', { name: /^Spiele/ }))
			.not.toHaveAttribute('aria-current');
		expect(karten().length).toBe(Math.min(24, startSpielgeschichten.length));
		// „Ugg“ ist eine Rolle, kein Wort im Titel.
		await page.getByRole('searchbox').fill('ugg');
		await expect.poll(karten).toEqual(['Die Zeitmaschine']);
	});

	it('nur die Leitung sieht „Geschichte anlegen“', async () => {
		anmelden('eltern');
		const { unmount } = await render(Liste);
		await expect
			.element(page.getByRole('button', { name: /Geschichte anlegen/ }))
			.not.toBeInTheDocument();
		unmount();
		anmelden('leitung');
		await render(Liste);
		await expect.element(page.getByRole('button', { name: /Geschichte anlegen/ })).toBeVisible();
	});

	it('Leitung löscht mit Rückfrage, Rückgängig holt die Geschichte zurück', async () => {
		anmelden('leitung');
		await render(Liste);
		const anzahl = demo.spielgeschichten.length;
		await page.getByRole('button', { name: 'Weitere Aktionen: Zirkus Fantastico' }).click();
		await page.getByRole('button', { name: 'Geschichte löschen' }).click();
		await page.getByRole('button', { name: 'Ja, löschen' }).click();
		await expect.poll(() => demo.spielgeschichten.length).toBe(anzahl - 1);
		const m = meldungen.liste.find((x) => x.text.includes('Zirkus Fantastico'))!;
		meldungRueckgaengig(m.id);
		expect(demo.spielgeschichten.some((x) => x.id === 'sg-zirkus')).toBe(true);
	});
});

describe('Spielgeschichten: Detail', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Reise: Zeitleiste mit Minuten, Ritual, Rollen und verlinkte Spiele', async () => {
		anmelden('eltern');
		await render(Detail, props('sg-zirkus'));
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Zirkus Fantastico');
		const zeiten = [...document.querySelectorAll('.phasen .zeit')].map((z) =>
			z.textContent?.trim()
		);
		expect(zeiten).toEqual([
			'0–10 Min',
			'10–25 Min',
			'25–40 Min',
			'40–55 Min',
			'55–70 Min',
			'70–85 Min',
			'85–100 Min'
		]);
		await expect.element(page.getByText(/Ritual nach jedem Kapitel/)).toBeVisible();
		await expect.element(page.getByText('Clown Pepe', { exact: true })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: /Tierstaffel/ }))
			.toHaveAttribute('href', expect.stringContaining('/spiele/tierstaffel'));
		// Keine Nachtregeln bei einer Reise im Gruppenraum.
		await expect
			.element(page.getByRole('region', { name: 'Spielen in der Nacht' }))
			.not.toBeInTheDocument();
	});

	it('Geländespiel bei Nacht: Nachtregeln und Posten mit Reihenfolge', async () => {
		anmelden('eltern');
		await render(Detail, props('sg-unterschriften'));
		const nacht = page.getByRole('region', { name: 'Spielen in der Nacht' });
		await expect.element(nacht).toBeVisible();
		await expect.element(nacht.getByText('Lichtstation')).toBeVisible();
		expect(document.querySelectorAll('.posten-karte').length).toBe(7);
		await expect
			.element(page.getByText('Erst, wenn alle anderen Posten geschafft sind.'))
			.toBeVisible();
		await expect.element(page.getByText('(im Gelände versteckt)').first()).toBeVisible();
	});

	it('übernommene Nachtaktion: alle zehn Häuser, Quelle ganz unten mit Link (User 14.12.)', async () => {
		anmelden('eltern');
		await render(Detail, props('sg-rettung-zukunft'));
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Mission für die Rettung der Zukunft');
		expect(document.querySelectorAll('.posten-karte').length).toBe(10);
		await expect.element(page.getByText(/Clara war es/)).toBeInTheDocument();
		const quelle = document.querySelector('[data-quelle]')!;
		expect(quelle.textContent).toContain('Julia Schörkhuber und Katharina Peherstorfer');
		await expect
			.element(page.getByRole('link', { name: /Zum Original/ }))
			.toHaveAttribute('href', expect.stringContaining('vollbunt.jungschar.at'));
	});

	it('druckt Pässe mit einem Feld je Station und Karten je Posten', async () => {
		anmelden('eltern');
		const g = startSpielgeschichten.find((x) => x.id === 'sg-unterschriften')!;
		let gedruckt = { paesse: 0, felder: 0, karten: 0 };
		const druck = vi.spyOn(window, 'print').mockImplementation(() => {
			window.dispatchEvent(new Event('beforeprint'));
			gedruckt = {
				paesse: document.querySelectorAll('.bogen .pass').length,
				felder: document.querySelectorAll('.bogen .pass:first-child .felder li').length,
				karten: document.querySelectorAll('.bogen .karte').length
			};
			window.dispatchEvent(new Event('afterprint'));
		});
		const licht = druckBeobachten();
		await render(Detail, props(g.id));
		const dialog = page.getByRole('dialog', { name: 'Drucken' });
		await page.getByRole('button', { name: 'Drucken' }).click();
		await dialog.getByRole('radio', { name: /für die Kinder/ }).click();
		await dialog.getByRole('button', { name: 'Drucken' }).click();
		await expect.poll(() => gedruckt.paesse).toBe(2);
		expect(gedruckt.felder).toBe(passFelder(g).length);
		await expect.poll(() => document.querySelector('.druckblatt')).toBeNull();
		await page.getByRole('button', { name: 'Drucken' }).click();
		await dialog.getByRole('radio', { name: /Postenkarten/ }).click();
		await dialog.getByRole('button', { name: 'Drucken' }).click();
		// Eine Karte für die Zentrale, eine je Posten.
		await expect.poll(() => gedruckt.karten).toBe(1 + (g.art === 'posten' ? g.posten.length : 0));
		druck.mockRestore();
		licht();
	});

	it('unbekannte Geschichte zeigt einen freundlichen Leerzustand', async () => {
		anmelden('eltern');
		await render(Detail, props('weg'));
		await expect.element(page.getByText('Diese Geschichte gibt es nicht (mehr)')).toBeVisible();
	});
});

describe('Spielgeschichte bearbeiten (Block B)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Familien sehen kein „Bearbeiten“, die Leitung öffnet den Dialog mit „Passt alles“', async () => {
		anmelden('eltern');
		const { unmount } = await render(Detail, props('sg-unterschriften'));
		await expect.element(page.getByRole('button', { name: 'Bearbeiten' })).not.toBeInTheDocument();
		unmount();
		anmelden('leitung');
		await render(Detail, props('sg-unterschriften'));
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		const dialog = page.getByRole('dialog', { name: 'Spielgeschichte bearbeiten' });
		await expect.element(dialog).toBeVisible();
		await zumTeil('Vorschau');
		await expect.element(dialog.getByRole('heading', { name: 'Passt alles' })).toBeVisible();
		// Nachtspiel: die drei Pflichtfelder der Nacht stehen im Dialog.
		await zumTeil('In der Nacht');
		await expect.element(dialog.getByRole('textbox', { name: /Lichtstation/ })).toBeVisible();
	});

	it('fehlt eine Rolle, meldet die Prüfung den betroffenen Posten live', async () => {
		anmelden('leitung');
		await render(Detail, props('sg-unterschriften'));
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		const dialog = page.getByRole('dialog', { name: 'Spielgeschichte bearbeiten' });
		await zumTeil('Rollen');
		// Rolle 3 ist der Sportler, ihn braucht das Fitnessstudio.
		await expect
			.element(dialog.getByRole('textbox', { name: 'Rolle 3: Name' }))
			.toHaveValue('Sportler');
		await dialog.getByRole('button', { name: 'Rolle 3 entfernen' }).click();
		await zumTeil('Vorschau');
		await expect
			.element(dialog.getByRole('heading', { name: 'Noch nicht ganz stimmig' }))
			.toBeVisible();
		await expect.element(dialog.getByText(/Fitnessstudio: Rolle „Sportler“ fehlt/)).toBeVisible();
	});

	it('Spiele an einem Posten: hinzufügen, Zeit höchstens 60 Min, gespeichert (14.12.)', async () => {
		anmelden('leitung');
		await render(Detail, props('sg-unterschriften'));
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		const dialog = page.getByRole('dialog', { name: 'Spielgeschichte bearbeiten' });
		await zumTeil('Ablauf');
		const posten = dialog.getByRole('group', { name: 'Spiel für Posten 1 suchen' });
		await dialog
			.getByRole('listitem')
			.filter({ has: page.getByRole('textbox', { name: 'Posten 1: Titel' }) })
			.getByRole('button', { name: 'Spiel hinzufügen' })
			.click();
		await expect.element(posten).toBeVisible();
		await page.getByRole('combobox', { name: 'Spiel suchen (Posten 1)' }).fill('Tierstaffel');
		await page.getByRole('option', { name: 'Tierstaffel', exact: true }).click();
		await expect
			.element(dialog.getByRole('list', { name: 'Spiele in Posten 1' }).getByRole('listitem'))
			.toBeVisible();
		// Der Posten hat 8 Min, das Spiel braucht mehr: Knopf stellt hoch.
		await expect.element(dialog.getByText(/der Posten hat 8/)).toBeVisible();
		await dialog.getByRole('button', { name: /^Auf \d+ Min stellen$/ }).click();
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		const g = demo.spielgeschichten.find((x) => x.id === 'sg-unterschriften')!;
		await expect.poll(() => g.art === 'posten' && g.posten[0].spiele).toEqual(['tierstaffel']);
		if (g.art === 'posten') expect(g.posten[0].minuten).toBeLessThanOrEqual(60);
	});

	it('neue Reise anlegen: gespeichert mit gerechneter Dauer', async () => {
		anmelden('leitung');
		await render(Liste);
		await page.getByRole('button', { name: /Geschichte anlegen/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Neue Spielgeschichte' });
		await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Ballonfahrt');
		await weiter(3);
		await dialog.getByRole('textbox', { name: 'Kapitel 1: Was passiert' }).fill('Abheben');
		await weiter(2);
		await dialog.getByRole('button', { name: 'Anlegen' }).click();
		await expect.poll(() => demo.spielgeschichten.map((x) => x.titel)).toContain('Ballonfahrt');
		const neu = demo.spielgeschichten.find((x) => x.titel === 'Ballonfahrt')!;
		expect(neu.art).toBe('reise');
		// Einstieg 10 + zwei Kapitel zu 15 + Abschluss 10.
		expect(neu.dauer).toBe(50);
	});
});

describe('Spielseite: „Kommt vor in“ mit Spielgeschichten', () => {
	beforeEach(() => demoZuruecksetzen());

	it('verlinkt die Spielgeschichte, in der das Spiel vorkommt', async () => {
		anmelden('eltern');
		await render(SpielSeite, props('tierstaffel'));
		const bereich = page.getByRole('region', { name: 'Kommt vor in' });
		await expect
			.element(bereich.getByRole('link', { name: /Zirkus Fantastico/ }))
			.toHaveAttribute('href', expect.stringContaining('/spielgeschichten/sg-zirkus'));
	});
});
