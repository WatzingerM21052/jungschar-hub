import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Start from './+page.svelte';

beforeEach(() => {
	demoZuruecksetzen();
	vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => vi.useRealTimers());

function am(tag: string) {
	vi.setSystemTime(new Date(`${tag}T07:00`));
	anmelden('eltern');
	render(Start as never);
}

it('am Tag der Aktion führt „Als Nächstes“ direkt zu ihr', async () => {
	am('2026-11-07');
	await expect
		.element(page.getByRole('link', { name: 'Was heute dran ist' }))
		.toHaveAttribute('href', expect.stringContaining('/aktionen/herbstausflug'));
});

it('eine Probe Wochen vor der Aktion führt in den Kalender', async () => {
	am('2026-12-12');
	await expect.element(page.getByRole('link', { name: 'Im Kalender ansehen' })).toBeVisible();
	await expect
		.element(page.getByRole('link', { name: 'Was heute dran ist' }))
		.not.toBeInTheDocument();
});
