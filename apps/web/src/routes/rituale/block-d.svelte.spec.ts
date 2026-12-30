import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Materialkiste from '#lib/components/material/Materialkiste.svelte';
import {
	aktuelleKiste,
	kistenGruppen,
	kistenGruppeWaehlen
} from '#lib/demo/materialkiste.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import {
	darfKistePflegen,
	demo,
	demoZuruecksetzen,
	kisteEntfernen,
	kisteHinzufuegen
} from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import Liste from './+page.svelte';
import Detail from './[id]/+page.svelte';
import GsDetail from '../gruppenstunden/[id]/+page.svelte';
import { zumTeil } from '#lib/teile-test.ts';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: vi.fn(),
	afterNavigate: vi.fn()
}));

/* Block D (15.12.): Rituale und Impulse, Materialkiste. */
const karten = () => [...document.querySelectorAll('.karte h2')].map((h) => h.textContent?.trim());

beforeEach(() => {
	demoZuruecksetzen();
	kistenGruppeWaehlen('fuechse');
});

describe('Block D: Materialkiste im Zustand', () => {
	it('nur die Leitung pflegt, ohne Doppelte, Entfernen mit Umkehr', () => {
		anmelden('eltern');
		expect(darfKistePflegen('fuechse')).toBe(false);
		expect(kisteHinzufuegen('fuechse', 'luftballon')).toBe(false);
		anmelden('leitung');
		expect(darfKistePflegen('fuechse')).toBe(true);
		expect(kisteHinzufuegen('fuechse', 'luftballon')).toBe(true);
		expect(kisteHinzufuegen('fuechse', 'luftballon')).toBe(false);
		const vorher = [...demo.materialkiste.fuechse];
		const i = vorher.indexOf('ball');
		const umkehr = kisteEntfernen('fuechse', 'ball')!;
		expect(demo.materialkiste.fuechse).not.toContain('ball');
		umkehr();
		expect(demo.materialkiste.fuechse.indexOf('ball')).toBe(i);
	});
});

describe('Materialkiste der Verwaltung', () => {
	it('Admin ohne eigene Gruppe beginnt bei der Pfarre und kann jede Gruppe wählen', async () => {
		anmelden('admin');
		kistenGruppeWaehlen('');
		expect(kistenGruppen()[0].name).toBe('Ganze Pfarre');
		expect(kistenGruppen()).toHaveLength(demo.gruppen.length + 1);
		// Wie im echten Konto: Die Gruppe hat noch keine Kiste.
		delete demo.materialkiste.fuechse;
		await render(Materialkiste, { offen: true });
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('combobox', { name: 'Welche Kiste' }).click();
		await page.getByRole('option', { name: 'Gruppe Füchse' }).click();
		await expect.element(dialog.getByText('0 Dinge in der Kiste')).toBeVisible();
		expect(kisteEntfernen('fuechse', 'ball')).toBeNull();
		await dialog.getByRole('combobox', { name: 'Material hinzufügen' }).fill('Luftb');
		await page.getByRole('option', { name: 'Luftballons' }).click();
		await expect.poll(() => demo.materialkiste.fuechse).toEqual(['luftballon']);
		expect(meldungen.liste.at(-1)!.text).toContain('Gruppe Füchse');
		// Was die ganze Pfarre hat, gilt für die Gruppe mit.
		expect(aktuelleKiste()).toEqual(expect.arrayContaining(['luftballon', 'ball']));
		expect(kisteHinzufuegen('gibt-es-nicht', 'ball')).toBe(false);
	});
});

describe('Block D: Materialkiste-Dialog', () => {
	it('gemeinsame Kiste der Pfarre wählbar und pflegbar (User 15.12.)', async () => {
		anmelden('leitung');
		expect(darfKistePflegen('pfarre')).toBe(true);
		await render(Materialkiste, { offen: true });
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('combobox', { name: 'Welche Kiste' }).click();
		await page.getByRole('option', { name: 'Ganze Pfarre' }).click();
		await dialog.getByRole('button', { name: 'Bälle aus der Kiste nehmen' }).click();
		await expect.poll(() => demo.materialkiste.pfarre).not.toContain('ball');
		expect(demo.materialkiste.fuechse).toContain('ball');
	});

	it('legt aus dem Katalog hinein und nimmt mit Rückgängig heraus', async () => {
		anmelden('leitung');
		await render(Materialkiste, { offen: true });
		const dialog = page.getByRole('dialog');
		const feld = dialog.getByRole('combobox', { name: 'Material hinzufügen' });
		await feld.fill('Luftb');
		await page.getByRole('option', { name: 'Luftballons' }).click();
		await expect.poll(() => demo.materialkiste.fuechse).toContain('luftballon');
		await dialog.getByRole('button', { name: 'Bälle aus der Kiste nehmen' }).click();
		await expect.poll(() => demo.materialkiste.fuechse).not.toContain('ball');
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		await expect.poll(() => demo.materialkiste.fuechse).toContain('ball');
	});

	it('eigenes Ding geht auch', async () => {
		anmelden('leitung');
		await render(Materialkiste, { offen: true });
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('combobox', { name: 'Material hinzufügen' }).fill('Schatzkarte');
		await dialog.getByRole('button', { name: 'Hinzufügen' }).click();
		await expect
			.element(dialog.getByRole('button', { name: 'Schatzkarte aus der Kiste nehmen' }))
			.toBeVisible();
	});
});

describe('Block D: Kennzeichen am Material', () => {
	it('Leitung sieht „haben wir“ und „fehlt“, Familien nichts', async () => {
		anmelden('leitung');
		// Erst wenn auch die Kiste der ganzen Pfarre keinen hat, fehlt er.
		kisteEntfernen('fuechse', 'kleber');
		kisteEntfernen('pfarre', 'kleber');
		const { unmount } = await render(GsDetail, {
			data: { id: 'gs-advent-1' },
			params: { id: 'gs-advent-1' }
		} as never);
		await expect.element(page.getByText('haben wir').first()).toBeVisible();
		await expect.element(page.getByText(/fehlt: Kleber/).first()).toBeVisible();
		unmount();
		anmelden('eltern');
		await render(GsDetail, { data: { id: 'gs-advent-1' }, params: { id: 'gs-advent-1' } } as never);
		await expect.element(page.getByRole('heading', { name: 'Material' })).toBeVisible();
		expect(document.querySelectorAll('.marke').length).toBe(0);
	});
});

describe('Block D: Rituale', () => {
	it('Ritual im Ablauf, Material mit Herkunft', async () => {
		anmelden('eltern');
		await render(GsDetail, { data: { id: 'gs-advent-1' }, params: { id: 'gs-advent-1' } } as never);
		await expect.element(page.getByRole('link', { name: /Kerze in der Mitte/ })).toBeVisible();
		await expect
			.element(page.getByText(/Kerze in der Mitte, Kerze ausblasen/).first())
			.toBeVisible();
	});

	it('Bibliothek filtert nach Stelle und Art', async () => {
		await render(Liste);
		const alle = karten().length;
		expect(alle).toBeGreaterThan(20);
		await page.getByRole('button', { name: 'Filter', exact: true }).click();
		await page.getByRole('combobox', { name: 'Art' }).click();
		await page.getByRole('option', { name: 'Impulse' }).click();
		await expect.poll(() => karten().length).toBeLessThan(alle);
		await expect.poll(karten).toContain('Teilen wie Martin');
	});

	it('Detail zeigt Text zum Vorlesen und wo es vorkommt', async () => {
		await render(Detail, { data: { id: 'im-martin' }, params: { id: 'im-martin' } } as never);
		await expect.element(page.getByText('Zum Vorlesen')).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Teilen wie Martin' })).toBeVisible();
	});

	it('im Formular wählen und speichern', async () => {
		anmelden('leitung');
		await render(GsDetail, { data: { id: 'gs-noah' }, params: { id: 'gs-noah' } } as never);
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		const dialog = page.getByRole('dialog', { name: 'Idee bearbeiten' });
		await zumTeil('Ablauf');
		await dialog.getByRole('button', { name: 'Ritual hinzufügen' }).first().click();
		await page.getByRole('combobox', { name: /Ritual suchen/ }).fill('Wetter');
		await page.getByRole('option', { name: 'Wetterbericht' }).click();
		await expect
			.element(dialog.getByRole('button', { name: /Ritual „Wetterbericht“ aus/ }))
			.toBeVisible();
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect
			.poll(() => demo.gruppenstunden.find((g) => g.id === 'gs-noah')?.phasen[0].ritual)
			.toBe('ri-wetterbericht');
	});
});
