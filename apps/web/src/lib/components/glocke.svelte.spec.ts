import { beforeEach, describe, expect, it, vi } from 'vitest';
import { waehle } from '#lib/klappwahl-test.ts';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Glocke from './Glocke.svelte';
import Kopfleiste from './Kopfleiste.svelte';
import ProfilMenue from './ProfilMenue.svelte';
import { minisErinnerungSetzen } from '#lib/demo/minisErinnerung.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { leisteZuruecksetzen } from '#lib/shell/leiste.svelte.ts';
import { ueberlagerung } from '#lib/shell/ueberlagerung.svelte.ts';
import { page as appSeite } from '$app/state';

/*
 * Feste Testuhr: Die Startdaten hängen am Stichtag (`demoStichtag`), und nach
 * dem letzten Testtag läuft die Demo im 8-Wochen-Kreis. Ohne feste Uhr wären
 * die Erwartungen dieser Datei vom echten Kalender abhängig.
 */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

/*
 * Glocke (Rework P5, Spez. §2–§3): Knopf mit Punkt, am PC ein nicht-modales
 * Panel (`role="dialog"`), am Handy ein Bottom Sheet (`<dialog>`). Mechanik
 * wie das Profilmenü (P4) samt Review-Lehren.
 */
vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
// Reaktive Adresse, damit ein Routenwechsel im Komponententest wirkt.
vi.mock('$app/state', async () => {
	const { SvelteURL } = await import('svelte/reactivity');
	return { page: { url: new SvelteURL('http://localhost/kalender') } };
});

const PC = [1440, 900] as const;
const HANDY = [390, 844] as const;

const knopf = () => page.getByRole('button', { name: /^Benachrichtigungen/ });
const panel = () => page.getByRole('dialog', { name: 'Benachrichtigungen' });

/** Nur eine gespeicherte Meldung an Sophie, keine abgeleiteten. */
function nurSophie(meldungen: typeof demo.meldungen = []) {
	anmelden('jugend');
	// P9a: Minis erzeugen keine Aufgaben mehr (kein „Zusagen“).
	// P9e: Erinnerungen an Mini-Dienste hängen vom Stichtag ab, hier aus.
	minisErinnerungSetzen({ wocheVorher: false, vortag: false });
	demo.meldungen = meldungen;
}

const meldung = (id: string, art: (typeof demo.meldungen)[number]['art'], text: string) => ({
	id,
	art,
	text,
	pfad: '/kalender',
	zeit: new Date().toISOString(),
	an: ['k-sophie']
});

/** Links nicht wirklich folgen (kein Router im Komponententest). */
function linksAnhalten() {
	const anhalten = (e: MouseEvent) => {
		if ((e.target as Element).closest('a')) e.preventDefault();
	};
	document.addEventListener('click', anhalten, true);
	return () => document.removeEventListener('click', anhalten, true);
}

describe('Glocke (Rework P5)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		leisteZuruecksetzen();
		ueberlagerung.offen = null;
		anmelden('eltern');
		// P9e: Erinnerungen an Mini-Dienste hängen vom Stichtag ab, hier aus.
		minisErinnerungSetzen({ wocheVorher: false, vortag: false });
	});

	it('Punkt und aria-label mit und ohne Ungelesenes', async () => {
		await page.viewport(...PC);
		await render(Glocke);
		await expect.element(knopf()).toHaveAccessibleName('Benachrichtigungen, ungelesene vorhanden');
		await expect.element(knopf()).toHaveAttribute('aria-haspopup', 'dialog');
		expect(document.querySelector('.glocke-punkt')).not.toBeNull();
		nurSophie();
		await expect.element(knopf()).toHaveAccessibleName('Benachrichtigungen');
		expect(document.querySelector('.glocke-punkt')).toBeNull();
	});

	it('schwingt nur, wenn während der Sitzung etwas Neues dazukommt', async () => {
		await page.viewport(...PC);
		nurSophie();
		await render(Glocke);
		expect(document.querySelector('.glocke-icon.schwingt')).toBeNull();
		demo.meldungen = [meldung('m-neu', 'info', 'Neu')];
		await expect.poll(() => document.querySelector('.glocke-icon.schwingt')).not.toBeNull();
	});

	it('PC: Öffnen fokussiert die Überschrift, Esc schließt und gibt den Fokus zurück', async () => {
		await page.viewport(...PC);
		await render(Glocke);
		await knopf().click();
		await expect.element(knopf()).toHaveAttribute('aria-expanded', 'true');
		await expect.element(panel()).toBeVisible();
		await expect
			.element(knopf())
			.toHaveAttribute('aria-controls', panel().element().getAttribute('id')!);
		await expect
			.element(page.getByRole('heading', { name: 'Benachrichtigungen', level: 2 }))
			.toHaveFocus();
		await userEvent.keyboard('{Escape}');
		await expect.element(panel()).not.toBeInTheDocument();
		await expect.element(knopf()).toHaveFocus();
		await expect.element(knopf()).toHaveAttribute('aria-expanded', 'false');
	});

	it('PC: zweiter Klick schließt, danach öffnet ein Klick wieder', async () => {
		await page.viewport(...PC);
		await render(Glocke);
		await knopf().click();
		await expect.element(panel()).toBeVisible();
		await knopf().click();
		await expect.element(panel()).not.toBeInTheDocument();
		await expect.element(knopf()).toHaveFocus();
		await knopf().click();
		await expect.element(panel()).toBeVisible();
	});

	it('PC: Klick daneben schließt', async () => {
		await page.viewport(...PC);
		await render(Glocke);
		await knopf().click();
		await expect.element(panel()).toBeVisible();
		document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		await expect.element(panel()).not.toBeInTheDocument();
	});

	it('Filter „Ungelesen“ zeigt nur Ungelesene, sonst „Alles gelesen.“', async () => {
		nurSophie([meldung('a', 'termin', 'Erste Meldung'), meldung('b', 'minis', 'Zweite Meldung')]);
		demo.gelesenJe['k-sophie'] = ['a'];
		await page.viewport(...PC);
		await render(Glocke);
		await knopf().click();
		const alle = page.getByRole('button', { name: 'Alle', exact: true });
		const ungelesen = page.getByRole('button', { name: 'Ungelesen', exact: true });
		await expect.element(alle).toHaveAttribute('aria-pressed', 'true');
		await expect.element(page.getByRole('link', { name: /Erste Meldung/ })).toBeVisible();
		await ungelesen.click();
		await expect.element(ungelesen).toHaveAttribute('aria-pressed', 'true');
		await expect.element(page.getByRole('link', { name: /Erste Meldung/ })).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('link', { name: /^ungelesen: Zweite Meldung/ }))
			.toBeVisible();
		demo.gelesenJe['k-sophie'] = ['a', 'b'];
		await expect.element(page.getByText('Alles gelesen.')).toBeVisible();
	});

	it('Art-Auswahl nur bei mehr als einer Art, sie schränkt ein', async () => {
		nurSophie([meldung('a', 'termin', 'Erste Meldung')]);
		await page.viewport(...PC);
		await render(Glocke);
		await knopf().click();
		await expect.element(panel()).toBeVisible();
		expect(page.getByRole('combobox', { name: 'Art' }).elements()).toHaveLength(0);
		demo.meldungen.push(meldung('b', 'minis', 'Zweite Meldung'));
		const art = page.getByRole('combobox', { name: 'Art' });
		await expect.element(art).toBeVisible();
		await waehle(art, 'Minis');
		await expect.element(page.getByRole('link', { name: /Erste Meldung/ })).not.toBeInTheDocument();
		await expect.element(page.getByRole('link', { name: /Zweite Meldung/ })).toBeVisible();
	});

	it('PC: Tab vorwärts und rückwärts aus dem Panel schließt (Review, Klein 1)', async () => {
		const vorher = document.createElement('button');
		vorher.textContent = 'Davor';
		const nachher = document.createElement('button');
		nachher.textContent = 'Danach';
		document.body.prepend(vorher);
		try {
			nurSophie([meldung('a', 'termin', 'Erste Meldung')]);
			await page.viewport(...PC);
			await render(Glocke);
			// Erst nach dem Rendern anhängen, damit es nach der Glocke kommt.
			document.body.append(nachher);
			await knopf().click();
			await expect.element(panel()).toBeVisible();
			// Rückwärts: vom Knopf nach „Davor“.
			knopf().element().focus();
			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
			await expect.element(page.getByRole('button', { name: 'Davor' })).toHaveFocus();
			await expect.element(panel()).not.toBeInTheDocument();
			// Vorwärts: vom letzten Eintrag nach „Danach“.
			await knopf().click();
			page
				.getByRole('link', { name: /Erste Meldung/ })
				.element()
				.focus();
			await userEvent.keyboard('{Tab}');
			await expect.element(page.getByRole('button', { name: 'Danach' })).toHaveFocus();
			await expect.element(panel()).not.toBeInTheDocument();
		} finally {
			vorher.remove();
			nachher.remove();
		}
	});

	it('Routenwechsel schließt das Panel', async () => {
		await page.viewport(...PC);
		await render(Glocke);
		await knopf().click();
		await expect.element(panel()).toBeVisible();
		// Im Test ist die Adresse eine SvelteURL (siehe vi.mock oben) und änderbar.
		const adresse = appSeite.url as unknown as URL;
		adresse.pathname = '/minis';
		await expect.element(panel()).not.toBeInTheDocument();
		adresse.pathname = '/kalender';
	});

	it('„Alle als gelesen“ per Tastatur: Fokus danach auf der Überschrift (Review, Klein 2)', async () => {
		await page.viewport(...PC);
		await render(Glocke);
		await knopf().click();
		page.getByRole('button', { name: 'Alle als gelesen markieren' }).element().focus();
		await userEvent.keyboard('{Enter}');
		await expect
			.element(page.getByRole('button', { name: 'Alle als gelesen markieren' }))
			.toBeDisabled();
		await expect
			.element(page.getByRole('heading', { name: 'Benachrichtigungen', level: 2 }))
			.toHaveFocus();
	});

	it('nicht zuständige Instanz rechnet nicht und zeigt keinen Punkt (Review, Klein 3)', async () => {
		await page.viewport(...HANDY);
		await render(Glocke, { fuer: 'pc' });
		expect(document.querySelector('.glocke-punkt')).toBeNull();
		await page.viewport(...PC);
		await expect.poll(() => document.querySelector('.glocke-punkt')).not.toBeNull();
	});

	it('„Alle als gelesen markieren“ entfernt die Punkte und deaktiviert sich', async () => {
		await page.viewport(...PC);
		await render(Glocke);
		await knopf().click();
		const alleGelesen = page.getByRole('button', { name: 'Alle als gelesen markieren' });
		await expect.element(alleGelesen).toBeEnabled();
		expect(page.getByRole('link', { name: /^ungelesen: / }).elements().length).toBeGreaterThan(0);
		await alleGelesen.click();
		await expect.element(alleGelesen).toBeDisabled();
		expect(page.getByRole('link', { name: /^ungelesen: / }).elements()).toHaveLength(0);
		await expect.element(knopf()).toHaveAccessibleName('Benachrichtigungen');
		await expect.element(panel()).toBeVisible();
	});

	it('Klick auf einen Eintrag markiert ihn als gelesen und schließt', async () => {
		const loesen = linksAnhalten();
		try {
			nurSophie([meldung('a', 'termin', 'Erste Meldung')]);
			await page.viewport(...PC);
			await render(Glocke);
			await knopf().click();
			const link = page.getByRole('link', { name: /Erste Meldung/ });
			await expect.element(link).toHaveAttribute('href', expect.stringMatching(/\/kalender$/));
			await link.click();
			expect(demo.gelesenJe['k-sophie']).toEqual(['a']);
			await expect.element(panel()).not.toBeInTheDocument();
			await expect.element(knopf()).toHaveAccessibleName('Benachrichtigungen');
		} finally {
			loesen();
		}
	});

	it('leer: „Gerade nichts Neues.“, „Alle als gelesen“ deaktiviert', async () => {
		nurSophie();
		await page.viewport(...PC);
		await render(Glocke);
		await knopf().click();
		await expect.element(page.getByText('Gerade nichts Neues.')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Alle als gelesen markieren' }))
			.toBeDisabled();
	});

	it('Handy: Bottom Sheet als <dialog>, Esc schließt, Hintergrund schließt', async () => {
		await page.viewport(...HANDY);
		await render(Glocke, { fuer: 'handy' });
		await knopf().click();
		const sheet = panel();
		await expect.element(sheet).toBeVisible();
		expect(sheet.element().tagName).toBe('DIALOG');
		await expect
			.element(page.getByRole('heading', { name: 'Benachrichtigungen', level: 2 }))
			.toHaveFocus();
		await userEvent.keyboard('{Escape}');
		await expect.element(sheet).not.toBeInTheDocument();
		await expect.element(knopf()).toHaveFocus();
		await knopf().click();
		await expect.element(sheet).toBeVisible();
		sheet.element().dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await expect.element(sheet).not.toBeInTheDocument();
	});

	it('Glocke öffnen schließt das Profilmenü und umgekehrt', async () => {
		await page.viewport(...PC);
		await render(Glocke);
		await render(ProfilMenue);
		const profil = page.getByRole('button', { name: 'Profilmenü öffnen' });
		await profil.click();
		await expect.element(page.getByRole('menu', { name: 'Profilmenü' })).toBeVisible();
		await knopf().click();
		await expect.element(panel()).toBeVisible();
		await expect.element(page.getByRole('menu', { name: 'Profilmenü' })).not.toBeInTheDocument();
		await profil.click();
		await expect.element(page.getByRole('menu', { name: 'Profilmenü' })).toBeVisible();
		await expect.element(panel()).not.toBeInTheDocument();
		// Auch ohne Klick daneben (z. B. per Tastatur): der gemeinsame Zustand schließt.
		ueberlagerung.offen = 'glocke';
		await expect.element(page.getByRole('menu', { name: 'Profilmenü' })).not.toBeInTheDocument();
	});
});

describe('Glocke vergisst erledigte Aufgaben (Nachkontrolle P5)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		ueberlagerung.offen = null;
		anmelden('eltern');
		// P9e: Erinnerungen an Mini-Dienste hängen vom Stichtag ab, hier aus.
		minisErinnerungSetzen({ wocheVorher: false, vortag: false });
	});

	const notfallkarte = 'aufgabe:notfallkarte:k-jonas';
	const jonas = () => demo.kinder.find((k) => k.id === 'k-jonas')!;

	it('Notfallkarte gelesen, erledigt, wieder fällig → ungelesen', async () => {
		await page.viewport(...PC);
		await render(Glocke);
		await knopf().click();
		const link = page.getByRole('link', { name: /Notfallkarte von Jonas/ });
		await expect.element(link).toHaveAccessibleName(/^ungelesen: /);
		demo.gelesenJe['k-familie-berger'] = [notfallkarte];
		await expect.element(link).not.toHaveAccessibleName(/^ungelesen: /);
		// Erledigt: gültige Gesundheits-Einwilligung.
		const vorher = $state.snapshot(jonas().einwilligung);
		jonas().einwilligung = { ...vorher, gesundheit: { am: '2026-09-10' } };
		await expect.element(link).not.toBeInTheDocument();
		await expect.poll(() => demo.gelesenJe['k-familie-berger']).not.toContain(notfallkarte);
		// Wieder fällig.
		jonas().einwilligung = vorher;
		await expect.element(link).toHaveAccessibleName(/^ungelesen: /);
	});

	it('Kinder-Filter räumt keinen Gelesen-Stand', async () => {
		await page.viewport(...PC);
		await render(Glocke);
		demo.gelesenJe['k-familie-berger'] = [notfallkarte];
		demo.kind = 'k-lena';
		await knopf().click();
		await expect.element(page.getByRole('link', { name: /Notfallkarte von Jonas/ })).toBeVisible();
		expect(demo.gelesenJe['k-familie-berger']).toContain(notfallkarte);
	});
});

describe('Kopfleiste mit Glocke (Rework P5)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		leisteZuruecksetzen();
		ueberlagerung.offen = null;
		anmelden('eltern');
		// P9e: Erinnerungen an Mini-Dienste hängen vom Stichtag ab, hier aus.
		minisErinnerungSetzen({ wocheVorher: false, vortag: false });
	});

	for (const [art, breite, pc] of [
		['PC', PC, true],
		['Handy', HANDY, false]
	] as const)
		it(`${art}: Glocke steht direkt vor dem Profilbild`, async () => {
			await page.viewport(breite[0], breite[1]);
			await render(Kopfleiste, { pc });
			const kopf = page.getByRole('banner');
			const knoepfe = kopf.getByRole('button').elements();
			const glocke = knoepfe.findIndex((k) =>
				k.getAttribute('aria-label')?.startsWith('Benachrichtigungen')
			);
			const profil = knoepfe.findIndex((k) => k.getAttribute('aria-label') === 'Profilmenü öffnen');
			expect(glocke).toBeGreaterThanOrEqual(0);
			expect(profil).toBe(glocke + 1);
		});

	it('Breitenwechsel: nur ein Glocken-Sheet im DOM, keins hängt offen', async () => {
		await page.viewport(...HANDY);
		await render(Kopfleiste, { pc: false });
		await render(Kopfleiste, { pc: true });
		expect(document.querySelectorAll('dialog.glocke-sheet')).toHaveLength(1);
		await page.getByRole('button', { name: /^Benachrichtigungen/ }).click();
		await expect.element(panel()).toBeVisible();
		await page.viewport(...PC);
		await expect
			.poll(() => [...document.querySelectorAll('dialog')].some((d) => d.open))
			.toBe(false);
	});
});
