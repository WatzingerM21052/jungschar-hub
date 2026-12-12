import { page, type Locator } from 'vitest/browser';

/**
 * In einer Klappwahl (eigene Liste statt `<select>`) eine Option wählen:
 * Knopf antippen, dann die Option über ihren sichtbaren Text (genau, für
 * Teiltreffer einen regulären Ausdruck).
 */
export async function waehle(knopf: Locator, text: string | RegExp): Promise<void> {
	await knopf.click();
	await page.getByRole('option', { name: text, exact: typeof text === 'string' }).click();
}
