import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import EingabeProbe from './test/EingabeProbe.svelte';

/*
 * P9f2b §0b.4: Stepper (−/+) für „Wie viele Minis?“ und Ablagefeld für
 * „Parte oder Anhang“ statt Zahlenfeld und Browser-Dateiknopf.
 */
describe('Stepper', () => {
	const wert = () => page.getByTestId('wert');

	it('Zahlenfeld mit Bezeichnung, Mehr und Weniger', async () => {
		await render(EingabeProbe, { art: 'stepper', wert: 2 });
		const feld = page.getByLabelText('Wie viele Minis?', { exact: true });
		const el = feld.element() as HTMLInputElement;
		expect(el.type).toBe('number');
		expect(el.value).toBe('2');
		await page.getByRole('button', { name: 'Mehr: Wie viele Minis?' }).click();
		await expect.element(wert()).toHaveTextContent('3');
		expect(el.value).toBe('3');
		await page.getByRole('button', { name: 'Weniger: Wie viele Minis?' }).click();
		await page.getByRole('button', { name: 'Weniger: Wie viele Minis?' }).click();
		await expect.element(wert()).toHaveTextContent('1');
	});

	it('an den Grenzen gesperrt', async () => {
		await render(EingabeProbe, { art: 'stepper', wert: 1 });
		await expect
			.element(page.getByRole('button', { name: 'Weniger: Wie viele Minis?' }))
			.toBeDisabled();
		await expect
			.element(page.getByRole('button', { name: 'Mehr: Wie viele Minis?' }))
			.toBeEnabled();
	});

	it('bei max ist „Mehr“ gesperrt', async () => {
		await render(EingabeProbe, { art: 'stepper', wert: 10 });
		await expect
			.element(page.getByRole('button', { name: 'Mehr: Wie viele Minis?' }))
			.toBeDisabled();
	});

	it('Eintippen von 12 wird beim Verlassen auf 10 begrenzt', async () => {
		await render(EingabeProbe, { art: 'stepper', wert: 2 });
		const feld = page.getByLabelText('Wie viele Minis?', { exact: true });
		await feld.fill('12');
		await userEvent.tab();
		await expect.element(wert()).toHaveTextContent('10');
		expect((feld.element() as HTMLInputElement).value).toBe('10');
	});

	it('Knöpfe mindestens 44 px', async () => {
		await render(EingabeProbe, { art: 'stepper', wert: 2 });
		const k = page.getByRole('button', { name: 'Mehr: Wie viele Minis?' }).element();
		const r = k.getBoundingClientRect();
		expect(r.width).toBeGreaterThanOrEqual(44);
		expect(r.height).toBeGreaterThanOrEqual(44);
	});
});

describe('Ablagefeld', () => {
	const datei = () => page.getByTestId('datei');
	const pdf = () => new File(['%PDF'], 'parte.pdf', { type: 'application/pdf' });

	it('zeigt Aufforderung und Hinweis', async () => {
		const { container } = await render(EingabeProbe, { art: 'ablage' });
		expect(container.textContent).toContain('Datei hierher ziehen oder auswählen');
		expect(container.textContent).toContain('PDF oder Bild, höchstens 10 MB');
		const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
		expect(input.accept).toBe('application/pdf,image/*');
		// Erreichbar für Tastatur und Bildschirmleser: nicht `display: none`.
		expect(getComputedStyle(input).display).not.toBe('none');
	});

	it('Auswahl über das Dateifeld: Name und „Entfernen“', async () => {
		const weg = vi.fn();
		await render(EingabeProbe, { art: 'ablage', onentfernen: weg });
		await userEvent.upload(page.getByLabelText(/auswählen/), pdf());
		await expect.element(datei()).toHaveTextContent('parte.pdf');
		await expect.element(page.getByText('parte.pdf', { exact: true }).first()).toBeVisible();
		await expect.element(page.getByText('1 KB', { exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Entfernen: parte.pdf' }).click();
		await expect.element(datei()).toHaveTextContent('leer');
		expect(weg).toHaveBeenCalledWith('datei');
		await expect
			.element(page.getByRole('button', { name: 'Entfernen: parte.pdf' }))
			.not.toBeInTheDocument();
	});

	it('Ziehen und Ablegen setzt die Datei, beim Ziehen trägt das Feld data-ziehen', async () => {
		const { container } = await render(EingabeProbe, { art: 'ablage' });
		const feld = container.querySelector<HTMLElement>('.ablage')!;
		const dt = new DataTransfer();
		dt.items.add(pdf());
		feld.dispatchEvent(
			new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true })
		);
		await expect.poll(() => feld.hasAttribute('data-ziehen')).toBe(true);
		feld.dispatchEvent(
			new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })
		);
		await expect.element(datei()).toHaveTextContent('parte.pdf');
		// Nach der Wahl steht statt der Fläche der Name mit „Entfernen“.
		expect(container.querySelector('.ablage[data-ziehen]')).toBeNull();
		await expect.element(page.getByRole('button', { name: 'Entfernen: parte.pdf' })).toBeVisible();
	});

	it('vorhandener Anhang mit „Entfernen“', async () => {
		const weg = vi.fn();
		await render(EingabeProbe, { art: 'ablage', vorhanden: 'parte.pdf', onentfernen: weg });
		await expect.element(page.getByText('parte.pdf', { exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Entfernen: parte.pdf' }).click();
		expect(weg).toHaveBeenCalledWith('vorhanden');
	});

	it('Fehler mit role="alert"', async () => {
		await render(EingabeProbe, { art: 'ablage', fehler: 'Die Datei ist zu groß.' });
		await expect.element(page.getByRole('alert')).toHaveTextContent('Die Datei ist zu groß.');
	});
});
