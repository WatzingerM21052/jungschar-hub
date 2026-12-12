import { page, userEvent, type Locator } from 'vitest/browser';

/**
 * In einer Klappwahl (eigene Liste statt `<select>`) eine Option wählen:
 * Knopf antippen, bei langen Listen den Text ins Suchfeld tippen, dann die
 * Option über ihren sichtbaren Text (genau, für Teiltreffer ein regulärer
 * Ausdruck).
 */
export async function waehle(knopf: Locator, text: string | RegExp): Promise<void> {
	await knopf.click();
	const suchfeld = document.querySelector<HTMLInputElement>('.liste.sichtbar .suche input');
	if (suchfeld && typeof text === 'string') await userEvent.fill(suchfeld, text);
	await page.getByRole('option', { name: text, exact: typeof text === 'string' }).click();
}

/** Die Optionen einer Klappwahl (Wert und Text): kurz öffnen, lesen, wieder schließen. */
export async function klappOptionen(knopf: Locator): Promise<{ wert: string; text: string }[]> {
	// Erst auflösen: Offen trägt die Liste denselben Namen wie der Knopf.
	const liste = document.getElementById(knopf.element().getAttribute('aria-controls')!)!;
	await knopf.click();
	const optionen = [...liste.querySelectorAll<HTMLElement>('[role=option]')].map((o) => ({
		wert: o.dataset.wert ?? '',
		text: o.querySelector('span')?.textContent?.trim() ?? ''
	}));
	await userEvent.keyboard('{Escape}');
	return optionen;
}
