import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Aufgabe } from '#lib/aufgaben.ts';
import type { FamilienKind } from '#lib/demo/familie.svelte.ts';
import AufgabenZeile from './AufgabenZeile.svelte';

/*
 * Aufgaben-Zeile der Startseite (Rework P6, Spez. §2 Nr. 3 und §6): Texte in
 * Einzahl und Mehrzahl, „Alles erledigt“, die Liste öffnet nie von selbst,
 * Esc gibt den Fokus zurück, ein Eintrag schließt.
 */
const kinder: FamilienKind[] = [
	{
		id: 'k-lena',
		vorname: 'Lena',
		nachname: 'Berger',
		farbe: 'var(--farbe-kind-1)',
		gruppen: ['fuechse']
	},
	{
		id: 'k-jonas',
		vorname: 'Jonas',
		nachname: 'Berger',
		farbe: 'var(--farbe-kind-2)',
		gruppen: ['fuechse', 'minis']
	}
];
const notfall: Aufgabe = {
	id: 'notfallkarte:k-jonas',
	text: 'Notfallkarte von Jonas ausfüllen',
	unter: 'Füchse + Minis',
	pfad: '/mehr/kinder/k-jonas',
	mini: 'Jonas',
	dringend: true
};
const dienst: Aufgabe = {
	id: 'daten-aktuell:k-jonas',
	text: 'Daten von Jonas noch aktuell?',
	unter: 'Füchse + Minis',
	pfad: '/mehr/kinder/k-jonas',
	mini: 'Jonas'
};
const info: Aufgabe = {
	id: 'info:i-1',
	text: 'Neue Info der Füchse lesen',
	unter: 'Laternen für das Martinsfest',
	pfad: '/mehr/infos#i-1',
	gruppe: 'fuechse'
};

const zeile = () => page.getByRole('button', { name: /^Aufgaben:/ });
const dialog = () => page.getByRole('dialog', { name: 'Aufgaben' });

describe('AufgabenZeile: Zusammenfassung', () => {
	it('eine Aufgabe: „1 offen“, ohne „dringend“', async () => {
		render(AufgabenZeile, { aufgaben: [dienst], kinder });
		await expect.element(zeile()).toHaveAccessibleName('Aufgaben: 1 offen');
		await expect.element(zeile()).toHaveTextContent('Aufgaben 1 offen');
		expect(document.body.textContent).not.toContain('dringend');
	});

	it('drei Aufgaben, eine dringend: „3 offen · 1 dringend“', async () => {
		render(AufgabenZeile, { aufgaben: [notfall, dienst, info], kinder });
		await expect.element(zeile()).toHaveAccessibleName('Aufgaben: 3 offen · 1 dringend');
		await expect.element(zeile()).toHaveAttribute('aria-haspopup', 'dialog');
	});

	it('ohne Aufgaben: „Alles erledigt“, kein Knopf und kein Dialog', async () => {
		render(AufgabenZeile, { aufgaben: [], kinder });
		await expect.element(page.getByText('Alles erledigt')).toBeVisible();
		expect(document.querySelector('button')).toBeNull();
		expect(document.querySelector('dialog')).toBeNull();
	});
});

describe('AufgabenZeile: Liste', () => {
	it('öffnet nie von selbst: nach dem Rendern ist kein Dialog offen und kein Eintrag im Dokument', async () => {
		render(AufgabenZeile, { aufgaben: [notfall, dienst, info], kinder });
		await expect.element(zeile()).toBeVisible();
		expect(document.querySelector('dialog[open]')).toBeNull();
		expect(document.body.textContent).not.toContain('Daten von Jonas noch aktuell?');
	});

	it('Klick öffnet den modalen Dialog, Dringendes steht zuerst und ist markiert', async () => {
		render(AufgabenZeile, { aufgaben: [notfall, dienst, info], kinder });
		await zeile().click();
		await expect.element(dialog()).toBeVisible();
		expect((dialog().element() as HTMLDialogElement).matches(':modal')).toBe(true);
		await expect.element(dialog().getByRole('heading', { name: 'Aufgaben' })).toHaveFocus();
		const links = dialog().getByRole('link').elements();
		expect(links).toHaveLength(3);
		expect(links[0].textContent).toContain('dringend: ');
		expect(links[0].textContent).toContain('Notfallkarte von Jonas ausfüllen');
		expect(links[0].classList.contains('dringend')).toBe(true);
		expect(links[0].getAttribute('href')).toMatch(/\/mehr\/kinder\/k-jonas$/);
		expect(links[1].classList.contains('dringend')).toBe(false);
		// Die Marke zeigt, um welches Kind es geht: Jonas beim Dienst, beide bei der Gruppen-Info.
		expect(links[1].querySelectorAll('.kind')).toHaveLength(1);
		expect(links[2].querySelectorAll('.kind')).toHaveLength(2);
	});

	it('Esc schließt und der Fokus liegt wieder auf der Zeile', async () => {
		render(AufgabenZeile, { aufgaben: [dienst, info], kinder });
		await zeile().click();
		await expect.element(dialog()).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(dialog()).not.toBeInTheDocument();
		await expect.element(zeile()).toHaveFocus();
	});

	it('„Schließen“ und ein Klick auf den Hintergrund schließen', async () => {
		render(AufgabenZeile, { aufgaben: [dienst, info], kinder });
		await zeile().click();
		await expect.element(dialog()).toBeVisible();
		// Erst wenn das Blatt oben ist: Während es fährt, geht ein Klick unter Last daneben.
		await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
		await dialog().getByRole('button', { name: 'Schließen' }).click();
		await expect.element(dialog()).not.toBeInTheDocument();
		await expect.element(zeile()).toHaveFocus();

		await zeile().click();
		await expect.element(dialog()).toBeVisible();
		dialog()
			.element()
			.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await expect.element(dialog()).not.toBeInTheDocument();
	});

	it('ein Eintrag schließt die Liste', async () => {
		render(AufgabenZeile, { aufgaben: [dienst, info], kinder });
		await zeile().click();
		const link = dialog().getByRole('link', { name: /Daten von Jonas noch aktuell/ });
		await expect.element(link).toBeVisible();
		// Nicht wirklich navigieren (kein Router im Komponententest).
		link.element().addEventListener('click', (e) => e.preventDefault());
		await link.click();
		await expect.element(dialog()).not.toBeInTheDocument();
	});

	it('Handy: Bottom Sheet statt Dialog in der Mitte', async () => {
		await page.viewport(390, 800);
		try {
			render(AufgabenZeile, { aufgaben: [notfall, dienst], kinder });
			await zeile().click();
			await expect.element(dialog()).toBeVisible();
			expect(dialog().element().classList.contains('aufgaben-sheet')).toBe(true);
			expect(dialog().getByRole('link').elements()).toHaveLength(2);
			await userEvent.keyboard('{Escape}');
			await expect.element(dialog()).not.toBeInTheDocument();
			await expect.element(zeile()).toHaveFocus();
		} finally {
			await page.viewport(1280, 800);
		}
	});
});
