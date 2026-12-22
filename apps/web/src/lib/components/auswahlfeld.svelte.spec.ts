import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import AuswahlProbe from './test/AuswahlProbe.svelte';

/*
 * Auswahlfeld (P9f2c, Issue #145 Punkt 2): echtes Dropdown statt
 * `<datalist>`. Freitext bleibt, die Liste schlägt vor (ARIA-Combobox).
 */
const ORTE = ['Pfarrheim', 'Pfarrkirche', 'Pfarrsaal', 'Kirchenplatz'];
const feld = () => page.getByRole('combobox', { name: 'Ort' });
const liste = () => page.getByRole('listbox');
const wert = () => page.getByTestId('wert');

describe('Auswahlfeld', () => {
	it('ist eine Combobox mit Beschriftung und Hilfe; die Liste ist zu', async () => {
		await render(AuswahlProbe, { vorschlaege: ORTE });
		const f = feld().element() as HTMLInputElement;
		expect(f.getAttribute('aria-expanded')).toBe('false');
		expect(f.getAttribute('aria-autocomplete')).toBe('list');
		expect(f.getAttribute('aria-describedby')).toBe('probe-ort-hilfe');
		expect(f.getAttribute('list')).toBeNull();
		expect(f.maxLength).toBe(20);
		await expect.element(liste()).not.toBeInTheDocument();
	});

	it('Pfeil runter öffnet alle, aria-activedescendant folgt, Enter übernimmt', async () => {
		await render(AuswahlProbe, { vorschlaege: ORTE });
		await feld().click();
		await userEvent.keyboard('{Escape}');
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(liste()).toBeVisible();
		const f = feld().element() as HTMLInputElement;
		expect(f.getAttribute('aria-expanded')).toBe('true');
		const optionen = page.getByRole('option');
		expect(optionen.elements()).toHaveLength(4);
		expect(f.getAttribute('aria-activedescendant')).toBe(optionen.elements()[0].id);
		await userEvent.keyboard('{ArrowDown}');
		expect(f.getAttribute('aria-activedescendant')).toBe(optionen.elements()[1].id);
		expect(optionen.elements()[1].getAttribute('aria-selected')).toBe('true');
		await userEvent.keyboard('{Enter}');
		await expect.element(wert()).toHaveTextContent('Pfarrkirche');
		await expect.element(liste()).not.toBeInTheDocument();
		expect(document.activeElement).toBe(f);
	});

	it('Tippen filtert (Anfang zuerst), Freitext bleibt, Klick übernimmt', async () => {
		await render(AuswahlProbe, { vorschlaege: ORTE });
		await feld().fill('kirche');
		await expect.element(liste()).toBeVisible();
		expect(
			page
				.getByRole('option')
				.elements()
				.map((o) => o.textContent?.trim())
		).toEqual(['Kirchenplatz', 'Pfarrkirche']);
		await page.getByRole('option', { name: 'Pfarrkirche' }).click();
		await expect.element(wert()).toHaveTextContent('Pfarrkirche');
		await feld().fill('Turnsaal Schule');
		await expect.element(liste()).not.toBeInTheDocument();
		await expect.element(wert()).toHaveTextContent('Turnsaal Schule');
	});

	it('fertig getippt: kein anderer Vorschlag mehr, die Liste geht zu', async () => {
		await render(AuswahlProbe, { vorschlaege: ORTE });
		await feld().fill('Pfarrsaa');
		await expect.element(liste()).toBeVisible();
		await feld().fill('pfarrsaal');
		await expect.element(liste()).not.toBeInTheDocument();
		// Pfeil runter zeigt weiter alle.
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(liste()).toBeVisible();
	});

	it('Gruppen mit Titel, die eingetragene Option ist markiert', async () => {
		await render(AuswahlProbe, {
			vorschlaege: [
				{ wert: '140', gruppe: 'Länge in cm' },
				{ wert: 'M', gruppe: 'Größen' }
			],
			start: 'm'
		});
		await page.getByRole('button', { name: 'Vorschläge zeigen' }).click();
		await expect.element(page.getByRole('group', { name: 'Größen' })).toBeVisible();
		const m = page.getByRole('option', { name: 'M' });
		expect(m.element().classList.contains('gewaehlt')).toBe(true);
		expect(m.element().getAttribute('aria-selected')).toBe('true');
	});

	it('im Dialog: Escape schließt nur die Liste, die Liste wird nicht abgeschnitten', async () => {
		const viele = Array.from({ length: 12 }, (_, i) => `Ort ${i + 1}`);
		await render(AuswahlProbe, { vorschlaege: viele, imDialog: true });
		await feld().click();
		await expect.element(liste()).toBeVisible();
		// Höchstens etwa acht Einträge hoch, der Rest scrollt.
		const l = liste().element() as HTMLElement;
		expect(l.clientHeight).toBeLessThanOrEqual(8 * 44 + 16);
		expect(l.scrollHeight).toBeGreaterThan(l.clientHeight);
		// Die unterste sichtbare Option liegt wirklich oben auf (nicht vom Dialog verdeckt).
		const r = l.getBoundingClientRect();
		const oben = document.elementFromPoint(r.left + 20, r.bottom - 12);
		expect(l.contains(oben)).toBe(true);
		await userEvent.keyboard('{Escape}');
		await expect.element(liste()).not.toBeInTheDocument();
		await expect.element(page.getByTestId('offen')).toHaveTextContent('offen');
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByTestId('offen')).toHaveTextContent('zu');
	});

	it('Review: ohne Treffer ist keine Liste zu sehen, Escape schließt gleich den Dialog', async () => {
		await render(AuswahlProbe, { vorschlaege: ORTE, imDialog: true });
		await feld().click();
		await userEvent.keyboard('Turnhalle');
		await expect.element(liste()).not.toBeInTheDocument();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByTestId('offen')).toHaveTextContent('zu');
	});
});
