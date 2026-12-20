import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { bereichBetreten } from '#lib/demo/bereich.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { demo, demoZuruecksetzen, infoIstGelesen } from '#lib/demo/zustand.svelte.ts';
import NeuigkeitenListe from './NeuigkeitenListe.svelte';

/*
 * Feste Testuhr: Die Startdaten hängen am Stichtag (`demoStichtag`), und nach
 * dem letzten Testtag läuft die Demo im 8-Wochen-Kreis. Ohne feste Uhr wären
 * die Erwartungen dieser Datei vom echten Kalender abhängig.
 */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

// Gewählte Kartenform steht im localStorage: nach jedem Test zurück auf Standard.
afterEach(() => designsZuruecksetzen());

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
	designsZuruecksetzen();
	anmelden('eltern');
});

describe('Neuigkeiten mit Filtern', () => {
	it('Eltern: vier Filter, „Aktionen“ zeigt nur Aktionen', async () => {
		render(NeuigkeitenListe);
		for (const name of ['Alle', /^Infos der Leitung/, 'Aktionen', 'Alben'])
			await expect.element(page.getByRole('radio', { name })).toBeInTheDocument();
		await expect.element(page.getByRole('radio', { name: 'Alle' })).toBeChecked();
		await expect.element(page.getByText('Laternen für das Martinsfest')).toBeVisible();

		await page.getByRole('radio', { name: 'Aktionen' }).click();
		expect(document.body.textContent).not.toContain('Laternen für das Martinsfest');
		expect(document.body.textContent).not.toContain('Neues Album');
		expect(document.querySelectorAll('.neuigkeiten a[href*="/aktionen/"]').length).toBeGreaterThan(
			0
		);
	});

	it('„Infos der Leitung“ zeigt auch Infos älter als 30 Tage, Archivierte nicht', async () => {
		zusatzInfo('i-45', 'Info von vor 45 Tagen', 45);
		zusatzInfo('i-120', 'Info von vor 120 Tagen', 120);
		render(NeuigkeitenListe, { filter: 'infos' });
		await expect.element(page.getByText('Info von vor 45 Tagen')).toBeVisible();
		expect(document.body.textContent).not.toContain('Info von vor 120 Tagen');
		await expect.element(page.getByRole('link', { name: /^Archiv/ })).toBeInTheDocument();
	});

	it('Nur „Gelesen“ zählt (User 6.12.): Öffnen nicht, Rückgängig nimmt es zurück', async () => {
		render(NeuigkeitenListe);
		expect(infoIstGelesen('i-1')).toBe(false);
		// Ungelesen: ganzer Text als Brief, „Neu“ und Zahl am Chip.
		await expect.element(page.getByText(/leeres Marmeladeglas/)).toBeVisible();
		await expect.element(page.getByText('Neu', { exact: true }).first()).toBeVisible();
		await expect
			.element(page.getByRole('radio', { name: 'Infos der Leitung · 1 neu' }))
			.toBeInTheDocument();
		await page.getByText('Laternen für das Martinsfest').click();
		expect(infoIstGelesen('i-1')).toBe(false);

		await page.getByRole('button', { name: 'Gelesen', exact: true }).click();
		expect(infoIstGelesen('i-1')).toBe(true);
		// Übrig bleibt nur die Marke am ungelesenen Elternbrief.
		expect(page.getByText('Neu', { exact: true }).elements()).toHaveLength(1);
		await expect.element(page.getByText('gelesen', { exact: true })).toBeVisible();
		await expect
			.element(page.getByRole('radio', { name: 'Infos der Leitung' }))
			.toBeInTheDocument();
		// Kein Hinweis „die Leitung sieht …“ unter dem Knopf (steht auf der Datenschutzseite).
		expect(document.body.textContent).not.toMatch(/Leitung sieht/);
	});

	it('Gelesen gibt es nur bei Infos, nicht bei Aktionen und Alben', async () => {
		render(NeuigkeitenListe);
		await expect.element(page.getByText('Erntedank')).toBeVisible();
		expect(page.getByRole('button', { name: 'Gelesen', exact: true }).elements()).toHaveLength(1);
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
		expect(page.getByRole('button', { name: 'Gelesen', exact: true }).elements()).toHaveLength(0);
		// Lesestand: Pichler und Moser haben bestätigt, Berger und Huber fehlen.
		const stand = page.getByRole('button', { name: '2 von 4 Familien haben gelesen' });
		await stand.click();
		await expect.element(page.getByText(/Familie Berger, Familie Huber/)).toBeVisible();
	});

	it('Leitung: Bestätigt eine Familie, steigt der Lesestand', async () => {
		const familie = await render(NeuigkeitenListe);
		await page.getByRole('button', { name: 'Gelesen', exact: true }).click();
		await familie.unmount();
		anmelden('leitung');
		render(NeuigkeitenListe, { filter: 'infos' });
		await expect
			.element(page.getByRole('button', { name: '3 von 4 Familien haben gelesen' }))
			.toBeInTheDocument();
	});

	it('Katrin (GL zugleich Elternteil) liest im Familienbereich die Infos der Füchse', async () => {
		anmelden('leitung');
		bereichBetreten('familie');
		render(NeuigkeitenListe, { filter: 'infos' });
		await expect.element(page.getByRole('radio', { name: /^Infos der Leitung/ })).toBeChecked();
		// Als Elternteil mit „Gelesen“, ohne den Lesestand der Leitung.
		await expect.element(page.getByRole('button', { name: 'Gelesen', exact: true })).toBeVisible();
		expect(document.body.textContent).not.toMatch(/Familien haben gelesen/);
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
			expect(document.querySelectorAll('.zeitleiste > li').length).toBeLessThanOrEqual(30);
			await expect.element(page.getByRole('article', { name: 'Viel 400' })).toBeVisible();
		} finally {
			history.replaceState(null, '', location.pathname);
		}
	});
});

describe('Neuigkeiten: Designs (User 6.12.)', () => {
	it('Standard ist die Zeitleiste mit Monat und Datumsstempel', async () => {
		render(NeuigkeitenListe);
		await expect.element(page.getByRole('region', { name: 'Dezember' })).toBeInTheDocument();
		expect(document.querySelector('.zeitleiste .stempel')).not.toBeNull();
	});

	it('Erst das Neue: Ungelesenes oben unter „Neu für euch“', async () => {
		designSetzen('neuigkeiten', 'neu-zuerst');
		render(NeuigkeitenListe);
		const neu = page.getByRole('region', { name: /Neu für euch/ });
		await expect.element(neu.getByText('Laternen für das Martinsfest')).toBeVisible();
		// Der Rest folgt nach Woche oder Monat; welcher Titel, hängt vom Wochentag ab
		// (montags ist „Diese Woche“ noch leer).
		await expect
			.element(
				page
					.getByRole('heading', { name: /^(Diese Woche|Letzte Woche|[A-ZÄÖÜ][a-zäöü]+( \d{4})?)$/ })
					.first()
			)
			.toBeInTheDocument();
	});

	it('Anschlagbrett: dieselben Einträge als Pinnwand, „Gelesen“ geht auch dort', async () => {
		designSetzen('neuigkeiten', 'brett');
		render(NeuigkeitenListe);
		await expect.element(page.getByRole('list', { name: 'Neuigkeiten' })).toBeInTheDocument();
		await page.getByRole('button', { name: 'Gelesen', exact: true }).click();
		expect(infoIstGelesen('i-1')).toBe(true);
	});
});
