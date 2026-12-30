import { page } from 'vitest/browser';

const knopf = (name: string | RegExp) => page.getByRole('button', { name, exact: true });

/** Beim Bearbeiten zu einem Teil springen; schmal klappt vorher die Liste auf. */
export async function zumTeil(name: string): Promise<void> {
	const zeile = document.querySelector<HTMLElement>('dialog[open] .leiste .zeile');
	if (zeile?.checkVisibility()) zeile.click();
	await page
		.getByRole('navigation', { name: 'Teile des Formulars' })
		.getByRole('button', { name: new RegExp(`^${name}`) })
		.click();
}

/** Beim Anlegen so viele Teile weitergehen. */
export async function weiter(teile = 1): Promise<void> {
	for (let i = 0; i < teile; i++) await knopf('Weiter').click();
}
