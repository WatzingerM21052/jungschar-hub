import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import AbenteuerPass from './AbenteuerPass.svelte';

/*
 * Rework P11 (Brief §11.4): Abzeichen als Weg, ältestes zuerst. Antippen zeigt
 * Name, Datum und Erinnerungssatz. Kein Zähler, damit Geschwister nicht
 * verglichen werden.
 */
const abzeichen = [
	{ id: 'rallye', titel: 'Rallye', datum: '2026-09-26', wofuer: 'Bei einer Rätselrallye dabei' },
	{
		id: 'sternsingen',
		titel: 'Stern­singen',
		datum: '2026-01-05',
		wofuer: 'Beim Sternsingen dabei'
	}
];
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ');

describe('AbenteuerPass', () => {
	it('ordnet die Stationen nach Datum und zeigt keinen Zähler', async () => {
		await render(AbenteuerPass, { kind: 'Jonas', abzeichen });
		await expect
			.element(page.getByRole('heading', { name: 'Jonas’ Abenteuer-Pass' }))
			.toBeVisible();
		const namen = [...document.querySelectorAll('button.aufnaeher')].map((b) =>
			(b.textContent ?? '').replaceAll('­', '').trim()
		);
		expect(namen).toEqual(['Sternsingen', 'Rallye']);
		expect(text()).not.toMatch(/\d+ Abzeichen/);
		expect(text()).toContain('noch frei');
	});

	it('Antippen zeigt Datum und Erinnerungssatz, erneutes Antippen schließt', async () => {
		await render(AbenteuerPass, { kind: 'Lena', abzeichen });
		const rallye = page.getByRole('button', { name: 'Rallye' });
		await rallye.click();
		expect(text()).toContain('26. September 2026');
		expect(text()).toContain('Bei einer Rätselrallye dabei');
		expect(rallye.element().getAttribute('aria-expanded')).toBe('true');
		await rallye.click();
		expect(text()).not.toContain('Bei einer Rätselrallye dabei');
	});

	it('ohne Abzeichen: nur der freie Platz und ein freundlicher Satz', async () => {
		await render(AbenteuerPass, { kind: 'Ben', abzeichen: [] });
		expect(document.querySelectorAll('button.aufnaeher')).toHaveLength(0);
		expect(text()).toContain('Das erste Abzeichen wartet schon');
	});
});
