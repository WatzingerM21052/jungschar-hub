import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Kopfleiste from './Kopfleiste.svelte';
import ProfilMenue from './ProfilMenue.svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { leisteZuruecksetzen } from '#lib/shell/leiste.svelte.ts';
import { wortschatz } from '#lib/wortschatz.ts';

/*
 * Profilmenü (Rework P4, Spez. §3): am PC Dropdown (`role="menu"`), am Handy
 * Bottom Sheet (`<dialog>`). `goto` gibt es im Komponententest nicht, deshalb
 * ersetzt: Der Kontowechsel setzt den Demo-Zustand vorher selbst.
 */
vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

const PC = [1440, 900] as const;
const HANDY = [390, 844] as const;

const punkte = [
	'Profil',
	'Einstellungen',
	'Anleitung',
	'Hilfe & Kinderschutz',
	'Feedback & Kontakt',
	'Konto & Sicherheit'
];

const knopf = () => page.getByRole('button', { name: 'Profilmenü öffnen' });

describe('Profilmenü (Rework P4)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		leisteZuruecksetzen();
		anmelden('eltern');
	});

	it('PC: Klick öffnet das Dropdown mit Kopf, sechs Punkten, Ansicht wechseln und Ausloggen', async () => {
		await page.viewport(...PC);
		await render(ProfilMenue);
		await expect.element(knopf()).toHaveAttribute('aria-expanded', 'false');
		await expect.element(knopf()).toHaveAttribute('aria-haspopup', 'menu');
		await knopf().click();
		await expect.element(knopf()).toHaveAttribute('aria-expanded', 'true');
		const menue = page.getByRole('menu', { name: 'Profilmenü' });
		await expect.element(menue).toBeVisible();
		await expect.element(page.getByText('Familie Berger', { exact: true })).toBeVisible();
		await expect.element(page.getByText('familie.berger@example.org')).toBeVisible();
		await expect.element(page.getByText('Elternteil', { exact: true })).toBeVisible();
		for (const name of punkte)
			await expect.element(menue.getByRole('menuitem', { name, exact: true })).toBeVisible();
		await expect.element(menue.getByRole('menuitem', { name: /^Ansicht wechseln/ })).toBeVisible();
		await expect.element(menue.getByRole('menuitem', { name: 'Ausloggen' })).toBeVisible();
		await expect
			.element(menue.getByRole('menuitem', { name: 'Profil', exact: true }))
			.toHaveAttribute('href', expect.stringMatching(/\/profil$/));
	});

	it('PC: Leitung zeigt Titel und Zusatz im Kopf', async () => {
		anmelden('leitung');
		await page.viewport(...PC);
		await render(ProfilMenue);
		await knopf().click();
		await expect.element(page.getByText('Leiter*in · Leitung Füchse')).toBeVisible();
		await expect.element(page.getByText('katrin.leitung@example.org')).toBeVisible();
	});

	it('PC: Fokus auf dem ersten Punkt, Esc schließt und gibt den Fokus zurück', async () => {
		await page.viewport(...PC);
		await render(ProfilMenue);
		await knopf().click();
		const menue = page.getByRole('menu', { name: 'Profilmenü' });
		// Erster Punkt ist „Ansicht wechseln“ (Spez. §3.1, Nr. 2).
		await expect.element(menue.getByRole('menuitem', { name: /^Ansicht wechseln/ })).toHaveFocus();
		await userEvent.keyboard('{Escape}');
		await expect.element(menue).not.toBeInTheDocument();
		await expect.element(knopf()).toHaveFocus();
		await expect.element(knopf()).toHaveAttribute('aria-expanded', 'false');
	});

	it('PC: Pfeiltasten, Pos1 und Ende bewegen den Fokus (roving tabindex)', async () => {
		await page.viewport(...PC);
		await render(ProfilMenue);
		await knopf().click();
		const menue = page.getByRole('menu', { name: 'Profilmenü' });
		const wechseln = menue.getByRole('menuitem', { name: /^Ansicht wechseln/ });
		const profil = menue.getByRole('menuitem', { name: 'Profil', exact: true });
		const einstellungen = menue.getByRole('menuitem', { name: 'Einstellungen' });
		const ausloggen = menue.getByRole('menuitem', { name: 'Ausloggen' });
		await expect.element(wechseln).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(profil).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(einstellungen).toHaveFocus();
		await expect.element(einstellungen).toHaveAttribute('tabindex', '0');
		await expect.element(profil).toHaveAttribute('tabindex', '-1');
		await userEvent.keyboard('{End}');
		await expect.element(ausloggen).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(wechseln).toHaveFocus();
		await userEvent.keyboard('{ArrowUp}');
		await expect.element(ausloggen).toHaveFocus();
		await userEvent.keyboard('{Home}');
		await expect.element(wechseln).toHaveFocus();
	});

	it('PC: Klick daneben schließt', async () => {
		await page.viewport(...PC);
		await render(ProfilMenue);
		await knopf().click();
		await expect.element(page.getByRole('menu', { name: 'Profilmenü' })).toBeVisible();
		document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		await expect.element(page.getByRole('menu', { name: 'Profilmenü' })).not.toBeInTheDocument();
		await expect.element(knopf()).toHaveAttribute('aria-expanded', 'false');
	});

	it('PC: Umschalt+Tab verlässt das Menü und schließt es', async () => {
		await page.viewport(...PC);
		await render(ProfilMenue);
		await knopf().click();
		await expect.element(page.getByRole('menuitem', { name: /^Ansicht wechseln/ })).toHaveFocus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(page.getByRole('menu', { name: 'Profilmenü' })).not.toBeInTheDocument();
		await expect.element(knopf()).toHaveFocus();
	});

	it('PC: zweiter Klick aufs Profilbild schließt, Fokus auf dem Profilbild (Review W1)', async () => {
		await page.viewport(...PC);
		await render(ProfilMenue);
		await knopf().click();
		const menue = page.getByRole('menu', { name: 'Profilmenü' });
		await expect.element(menue.getByRole('menuitem', { name: /^Ansicht wechseln/ })).toHaveFocus();
		await knopf().click();
		await expect.element(menue).not.toBeInTheDocument();
		await expect.element(knopf()).toHaveAttribute('aria-expanded', 'false');
		await expect.element(knopf()).toHaveFocus();
		// Danach öffnet ein Klick wieder (kein hängender Merker).
		await knopf().click();
		await expect.element(menue).toBeVisible();
	});

	it('PC: Esc schließt auch nach einem Klick auf den Kopf (Fokus auf body, Review K1)', async () => {
		await page.viewport(...PC);
		await render(ProfilMenue);
		await knopf().click();
		const menue = page.getByRole('menu', { name: 'Profilmenü' });
		await page.getByText('familie.berger@example.org').click();
		await expect.element(menue).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(menue).not.toBeInTheDocument();
		await expect.element(knopf()).toHaveFocus();
	});

	it('PC: Name, Kontoart und E-Mail beschreiben das Menü (Review K5)', async () => {
		await page.viewport(...PC);
		await render(ProfilMenue);
		await knopf().click();
		await expect
			.element(page.getByRole('menu', { name: 'Profilmenü' }))
			.toHaveAccessibleDescription(/Familie Berger.*Elternteil.*familie\.berger@example\.org/);
	});

	for (const [art, breite] of [
		['PC', PC],
		['Handy', HANDY]
	] as const)
		it(`${art}: Punkt zur aktuellen Seite schließt das Menü (Review W3)`, async () => {
			// Kein echter Seitenwechsel im Komponententest: Der Pfad bleibt gleich,
			// genau wie bei einem Klick auf die Seite, auf der man schon ist.
			const anhalten = (e: MouseEvent) => {
				if ((e.target as Element).closest('a')) e.preventDefault();
			};
			document.addEventListener('click', anhalten, true);
			try {
				await page.viewport(breite[0], breite[1]);
				await render(ProfilMenue);
				await knopf().click();
				const rolle = art === 'PC' ? 'menuitem' : 'link';
				await page.getByRole(rolle, { name: 'Einstellungen' }).click();
				await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
				await expect
					.element(page.getByRole('dialog', { name: 'Profilmenü' }))
					.not.toBeInTheDocument();
				await expect.element(knopf()).toHaveAttribute('aria-expanded', 'false');
			} finally {
				document.removeEventListener('click', anhalten, true);
			}
		});

	for (const [art, breite] of [
		['PC', PC],
		['Handy', HANDY]
	] as const)
		it(`${art}: Ansicht wechseln öffnet den Dialog, „Sophie“ wechselt auf Jugend`, async () => {
			await page.viewport(breite[0], breite[1]);
			await render(ProfilMenue);
			await knopf().click();
			await page
				.getByRole(art === 'PC' ? 'menuitem' : 'button', { name: /^Ansicht wechseln/ })
				.click();
			// Erst schließt das Menü, dann öffnet der Dialog daneben (Ergänzung T2, 1).
			await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
			await expect
				.element(page.getByRole('dialog', { name: 'Profilmenü' }))
				.not.toBeInTheDocument();
			const dialog = page.getByRole('dialog', { name: 'Ansicht wechseln (Testversion)' });
			await expect.element(dialog).toBeVisible();
			await dialog.getByRole('radio', { name: /Sophie/ }).click();
			expect(demo.hauptrolle).toBe('jugend');
			await expect.element(dialog).not.toBeInTheDocument();
		});

	it('Handy: Bottom Sheet als Dialog, Esc schließt, erneut öffnen zeigt es wieder', async () => {
		await page.viewport(...HANDY);
		await render(ProfilMenue);
		await expect.element(knopf()).toHaveAttribute('aria-haspopup', 'dialog');
		await knopf().click();
		const sheet = page.getByRole('dialog', { name: 'Profilmenü' });
		await expect.element(sheet).toBeVisible();
		await expect.element(sheet.getByText('familie.berger@example.org')).toBeVisible();
		for (const name of punkte)
			await expect.element(sheet.getByRole('link', { name, exact: true })).toBeVisible();
		await expect.element(sheet.getByRole('button', { name: 'Ausloggen' })).toBeVisible();
		await expect.element(sheet.getByRole('button', { name: /^Ansicht wechseln/ })).toHaveFocus();
		await userEvent.keyboard('{Escape}');
		await expect.element(sheet).not.toBeInTheDocument();
		await expect.element(knopf()).toHaveAttribute('aria-expanded', 'false');
		await expect.element(knopf()).toHaveFocus();
		await knopf().click();
		await expect.element(sheet).toBeVisible();
	});

	it('Handy: Tippen auf den Hintergrund schließt das Sheet', async () => {
		await page.viewport(...HANDY);
		await render(ProfilMenue);
		await knopf().click();
		const sheet = page.getByRole('dialog', { name: 'Profilmenü' });
		await expect.element(sheet).toBeVisible();
		// Ein Klick auf den abgedunkelten Hintergrund trifft das <dialog> selbst.
		sheet.element().dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await expect.element(sheet).not.toBeInTheDocument();
	});

	it('Wechsel-Dialog: Esc schließt, Fokus aufs Profilbild, erneut öffnen zeigt ihn wieder', async () => {
		await page.viewport(...PC);
		await render(ProfilMenue);
		await knopf().click();
		await page.getByRole('menuitem', { name: /^Ansicht wechseln/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Ansicht wechseln (Testversion)' });
		await expect.element(dialog).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(dialog).not.toBeInTheDocument();
		await expect.element(knopf()).toHaveFocus();
		await knopf().click();
		await page.getByRole('menuitem', { name: /^Ansicht wechseln/ }).click();
		await expect.element(dialog).toBeVisible();
	});
});

describe('Kopfleiste (Rework P4)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		leisteZuruecksetzen();
		anmelden('eltern');
	});

	it('Breite wechselt über 960 px: kein unsichtbar offener Wechsel-Dialog, nur einer im DOM (Review W2)', async () => {
		await page.viewport(...HANDY);
		// Wie im AppRahmen: beide Kopfleisten, je eine blendet sich per CSS aus.
		await render(Kopfleiste, { pc: false });
		await render(Kopfleiste, { pc: true });
		expect(document.querySelectorAll('dialog.wechseln')).toHaveLength(1);
		await page.getByRole('button', { name: 'Profilmenü öffnen' }).click();
		await page.getByRole('button', { name: /^Ansicht wechseln/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Ansicht wechseln (Testversion)' });
		await expect.element(dialog).toBeVisible();
		await page.viewport(...PC);
		await expect
			.poll(() => [...document.querySelectorAll('dialog')].some((d) => d.open))
			.toBe(false);
		expect(document.querySelectorAll('dialog.wechseln')).toHaveLength(1);
	});

	for (const [art, breite, pc] of [
		['PC', PC, true],
		['Handy', HANDY, false]
	] as const)
		it(`${art}: rechts nur das Profilbild, kein Hilfe-Knopf, kein Kontoname, Testdaten-Hinweis`, async () => {
			await page.viewport(breite[0], breite[1]);
			await render(Kopfleiste, { pc });
			const kopf = page.getByRole('banner');
			await expect.element(kopf.getByRole('button', { name: 'Profilmenü öffnen' })).toBeVisible();
			for (const name of [wortschatz.hilfe.name, 'Hilfe & Kinderschutz'])
				expect(kopf.getByRole('link', { name }).elements()).toHaveLength(0);
			expect(kopf.getByText('Familie Berger').elements()).toHaveLength(0);
			await expect
				.element(kopf.getByRole('button', { name: 'Was heißt „Testdaten“?' }))
				.toBeVisible();
		});
});
