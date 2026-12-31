import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { aktionVon } from '#lib/demo/aktionenJetzt.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import AktionHeute from './AktionHeute.svelte';

const um = (zeit: string) => vi.setSystemTime(new Date(`2026-11-07T${zeit}`));
beforeEach(() => {
	demoZuruecksetzen();
	vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
});
afterEach(() => vi.useRealTimers());

describe('Karte „Heute“', () => {
	it('Familie in der Früh: Treffpunkt und Mitbringen, keine Wege der Leitung', async () => {
		um('07:00');
		render(AktionHeute, { aktion: aktionVon('herbstausflug')! });
		await expect
			.element(page.getByRole('heading', { name: 'Treffpunkt Kirchenplatz' }))
			.toBeVisible();
		await expect.element(page.getByText('Regenjacke')).toBeVisible();
		await expect.element(page.getByRole('link')).not.toBeInTheDocument();
	});
	it('verträgt doppelte Einträge beim Mitbringen', async () => {
		um('07:00');
		const aktion = { ...aktionVon('herbstausflug')!, mitbringen: ['Jause', 'Jause', 'Haube'] };
		render(AktionHeute, { aktion });
		await expect.element(page.getByText('Haube')).toBeVisible();
		expect(page.getByRole('listitem').elements()).toHaveLength(2);
	});
	it('geht mit der Uhr mit und verschwindet am Ende', async () => {
		um('09:59');
		render(AktionHeute, { aktion: aktionVon('herbstausflug')!, liste: 'leitungsraum' });
		await expect.element(page.getByText(/Danach um 10:00/)).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Notfallkarten' })).toBeVisible();
		um('10:01');
		vi.advanceTimersByTime(30_000);
		await expect
			.element(page.getByRole('heading', { name: 'Rätselrallye im Tierpark' }))
			.toBeVisible();
		um('17:00');
		vi.advanceTimersByTime(30_000);
		await expect.element(page.getByRole('heading')).not.toBeInTheDocument();
	});
});
