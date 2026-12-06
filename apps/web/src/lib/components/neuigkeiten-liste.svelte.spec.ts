import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { bereichBetreten } from '#lib/demo/bereich.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen, infoIstGelesen } from '#lib/demo/zustand.svelte.ts';
import NeuigkeitenListe from './NeuigkeitenListe.svelte';

/*
 * Paket 3 (30.11.): Neuigkeiten und Infos in einer Liste mit Filtern.
 * Familie Berger hat Kinder bei den Füchsen (Info i-1 „Laternen“).
 */
const tageVor = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
const zusatzInfo = (id: string, betreff: string, tage: number) =>
	demo.infos.push({
		id,
		gruppe: 'fuechse',
		betreff,
		text: `Text zu ${betreff}`,
		von: 'Michael',
		vonId: 'p-michael',
		zeit: tageVor(tage)
	});

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('eltern');
});

describe('Neuigkeiten mit Filtern', () => {
	it('Eltern: vier Filter, „Aktionen“ zeigt nur Aktionen', async () => {
		render(NeuigkeitenListe);
		for (const name of ['Alle', 'Infos der Leitung', 'Aktionen', 'Alben'])
			await expect.element(page.getByRole('radio', { name })).toBeInTheDocument();
		await expect.element(page.getByRole('radio', { name: 'Alle' })).toBeChecked();
		await expect.element(page.getByText('Laternen für das Martinsfest')).toBeVisible();

		await page.getByRole('radio', { name: 'Aktionen' }).click();
		expect(document.body.textContent).not.toContain('Laternen für das Martinsfest');
		expect(document.body.textContent).not.toContain('Neues Album');
		expect(document.querySelectorAll('.liste a[href*="/aktionen/"]').length).toBeGreaterThan(0);
	});

	it('„Infos der Leitung“ zeigt auch Infos älter als 30 Tage, Archivierte nicht', async () => {
		zusatzInfo('i-45', 'Info von vor 45 Tagen', 45);
		zusatzInfo('i-120', 'Info von vor 120 Tagen', 120);
		render(NeuigkeitenListe, { filter: 'infos' });
		await expect.element(page.getByText('Info von vor 45 Tagen')).toBeVisible();
		expect(document.body.textContent).not.toContain('Info von vor 120 Tagen');
		await expect.element(page.getByRole('link', { name: /^Archiv/ })).toBeInTheDocument();
	});

	it('Info klappt in der Liste auf und gilt dann als gelesen', async () => {
		render(NeuigkeitenListe);
		expect(infoIstGelesen('i-1')).toBe(false);
		await expect.element(page.getByText('Neu', { exact: true })).toBeVisible();
		await page.getByText('Laternen für das Martinsfest').click();
		await expect.element(page.getByText(/leeres Marmeladeglas/)).toBeVisible();
		expect(infoIstGelesen('i-1')).toBe(true);
		expect(page.getByText('Neu', { exact: true }).elements()).toHaveLength(0);
	});

	it('Jugendliche: kein Filter „Infos“, vorgewählt fällt er auf „Alle“', async () => {
		anmelden('jugend');
		render(NeuigkeitenListe, { filter: 'infos' });
		await expect.element(page.getByRole('radio', { name: 'Alle' })).toBeChecked();
		expect(page.getByRole('radio', { name: 'Infos der Leitung' }).elements()).toHaveLength(0);
	});

	it('Leitung (Paket 4): Infos an die eigenen Gruppen, ohne „Neu“, mit Archiv', async () => {
		anmelden('leitung');
		render(NeuigkeitenListe, { filter: 'infos' });
		await expect.element(page.getByRole('radio', { name: 'Infos der Leitung' })).toBeChecked();
		await expect.element(page.getByText('Laternen für das Martinsfest')).toBeVisible();
		expect(page.getByText('Neu', { exact: true }).elements()).toHaveLength(0);
		await expect.element(page.getByRole('link', { name: /^Archiv/ })).toBeInTheDocument();
		await page.getByText('Laternen für das Martinsfest').click();
		expect(infoIstGelesen('i-1')).toBe(false);
	});

	it('Katrin (GL zugleich Elternteil) liest im Familienbereich die Infos der Füchse', async () => {
		anmelden('leitung');
		bereichBetreten('familie');
		render(NeuigkeitenListe, { filter: 'infos' });
		await expect.element(page.getByRole('radio', { name: 'Infos der Leitung' })).toBeChecked();
		await expect.element(page.getByText('Laternen für das Martinsfest')).toBeVisible();
	});
});

/*
 * Nacht-Durchsicht 6.12. (Regel „jede Größe passt“): 30 je Seite, ein Link
 * mit „#<id>“ springt auf die Seite der Info.
 */
describe('Neuigkeiten: Blättern', () => {
	it('500 Infos: 30 je Seite, „#<id>“ öffnet die Info auf ihrer Seite', async () => {
		for (let n = 0; n < 500; n++) zusatzInfo(`i-viel-${n}`, `Viel ${n}`, 1 + n / 100);
		const ziel = 'i-viel-400';
		history.replaceState(null, '', `#${ziel}`);
		try {
			render(NeuigkeitenListe, { filter: 'infos' } as never);
			await expect
				.element(page.getByRole('navigation', { name: 'Seiten: Neuigkeiten' }))
				.toBeVisible();
			expect(document.querySelectorAll('ul.liste > li').length).toBeLessThanOrEqual(30);
			await expect.poll(() => document.getElementById(ziel)?.hasAttribute('open')).toBe(true);
		} finally {
			history.replaceState(null, '', location.pathname);
		}
	});
});
