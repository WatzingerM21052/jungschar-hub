import { describe, expect, it, onTestFinished } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Umschalter from './Umschalter.svelte';

/*
 * D5 (Spez. 2026-11-17 §3): Läuft die Reihe aus dem Bild, zeigt ein Verlauf
 * am Rand, dass es links bzw. rechts weitergeht. Ohne Überlänge kein Verlauf.
 */
const optionen = ['Anwesenheit', 'Kinder (9)', 'Abzeichen', 'Aufnehmen'].map((label, i) => ({
	id: `t${i}`,
	label
}));

/** Breite des Elements um den Umschalter festlegen (er ist höchstens so breit). */
function breite(el: Element, px: number) {
	(el.parentElement as HTMLElement).style.width = `${px}px`;
}

describe('Umschalter: Verlauf am Rand', () => {
	it('schmal: rechts ein Verlauf, nach dem Wischen ans Ende nur links', async () => {
		render(Umschalter, {
			optionen,
			wert: 't0',
			bezeichnung: 'Teil der Gruppe'
		});
		const reihe = page.getByRole('radiogroup', { name: 'Teil der Gruppe' });
		breite(reihe.element(), 220);
		await expect.element(reihe).toHaveClass(/mehr-rechts/);
		await expect.element(reihe).not.toHaveClass(/mehr-links/);

		const el = reihe.element() as HTMLElement;
		el.scrollLeft = el.scrollWidth;
		el.dispatchEvent(new Event('scroll'));
		await expect.element(reihe).toHaveClass(/mehr-links/);
		await expect.element(reihe).not.toHaveClass(/mehr-rechts/);
	});

	it('breit genug: kein Verlauf', async () => {
		render(Umschalter, {
			optionen,
			wert: 't0',
			bezeichnung: 'Breit'
		});
		const reihe = page.getByRole('radiogroup', { name: 'Breit' });
		breite(reihe.element(), 900);
		await expect.element(reihe).toBeVisible();
		await expect.element(reihe).not.toHaveClass(/mehr-rechts/);
		await expect.element(reihe).not.toHaveClass(/mehr-links/);
	});

	it('der gewählte Reiter rückt beim Laden ins Bild', async () => {
		// Schon beim Einhängen schmal, wie eine Seite am Handy.
		document.body.style.width = '220px';
		onTestFinished(() => {
			document.body.style.width = '';
		});
		render(Umschalter, {
			optionen,
			wert: 't3',
			bezeichnung: 'Am Ende'
		});
		const reihe = page.getByRole('radiogroup', { name: 'Am Ende' });
		await expect.element(reihe).toHaveClass(/mehr-links/);
		const r = (reihe.element() as HTMLElement).getBoundingClientRect();
		const aktiv = page.getByRole('radio', { name: 'Aufnehmen' }).element().closest('label')!;
		const a = aktiv.getBoundingClientRect();
		expect(a.right).toBeLessThanOrEqual(r.right + 1);
	});
});
