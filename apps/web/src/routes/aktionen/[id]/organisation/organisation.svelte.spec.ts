import { lagerServerSetzen } from '#lib/echt/lager.svelte.ts';
import { leereZahlen } from '#lib/kueche.ts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { startAktionen } from '#lib/demo/aktionen.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import OrgaEssen from '#lib/components/lager/orga/OrgaEssen.svelte';
import { geraet } from '#lib/testraum/art.ts';
import Organisation from './+page.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 19, 10, 0) });
});

/* Block E2 (19.12.): Lager-Organisation an der Lager-Aktion. */
const lager = startAktionen.find((a) => a.id === 'lager-2027')!;
const o = () => demo.lagerorga[lager.id];
const zeigen = () =>
	render(Organisation, { data: { id: lager.id }, params: { id: lager.id } } as never);
const reiter = async (name: string) => {
	document
		.querySelectorAll<HTMLInputElement>('.reiter input[type=radio]')
		.forEach((r) => r.closest('label')?.textContent?.trim() === name && r.click());
	await new Promise((r) => setTimeout(r, 0));
};

beforeEach(() => {
	demoZuruecksetzen();
});

describe('Block E2: Lager-Organisation', () => {
	it('Familien sehen nur „Nur für die Leitung“', async () => {
		anmelden('eltern');
		await zeigen();
		await expect.element(page.getByText('Nur für die Leitung')).toBeVisible();
		expect(document.querySelector('.bereich')).toBeNull();
	});

	it('Echtes Konto: ohne Zahlen eine Warnung, nie „keine Allergie“ oder 0 Kinder', async () => {
		anmelden('leitung');
		geraet.echt = true;
		try {
			lagerServerSetzen(lager.id, { stand: 'fehler', text: 'Keine Verbindung.' }, null);
			await render(OrgaEssen, { aktionId: lager.id, orga: o(), plan: null, darf: true });
			await expect.element(page.getByText('Zahlen aus den Anmeldungen fehlen')).toBeVisible();
			expect(document.body.textContent).not.toMatch(/keine Allergie|\d vegetarisch|\d Kinder/);

			const daten = { ...leereZahlen(), gesamt: 12, ohneAngabe: 3, hinweise: 2 };
			lagerServerSetzen(lager.id, { stand: 'ok', daten }, null);
			await expect.element(page.getByText(/^12 Kinder aus den Anmeldungen/)).toBeVisible();
			await expect.element(page.getByText('3 ohne Angaben, nachfragen')).toBeVisible();
			await expect.element(page.getByText(/^2 mit Hinweis/)).toBeVisible();
			expect(document.body.textContent).not.toContain('keine Allergie');
		} finally {
			geraet.echt = false;
		}
	});

	it('Essen: Portionen, Küchenzahlen, Hinweise; Mahlzeit planen mit Rückgängig', async () => {
		anmelden('leitung');
		await zeigen();
		await expect.element(page.getByText(/Portionen je Mahlzeit/)).toBeVisible();
		await expect.element(page.getByText(/\d+ vegetarisch/).first()).toBeVisible();
		await expect.element(page.getByText(/Gerichte brauchen eine Alternative/)).toBeVisible();
		const offen = page.getByRole('button', { name: /Mittagessen: Noch offen/ }).first();
		await offen.click();
		await page.getByRole('combobox', { name: 'Gericht' }).click();
		await page.getByRole('option', { name: /Gemüsecurry/ }).click();
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect
			.poll(() => Object.values(o().essen).filter((e) => e.gericht === 'curry').length)
			.toBeGreaterThan(1);
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		expect(Object.values(o().essen).filter((e) => e.gericht === 'curry').length).toBe(1);
	});

	it('Rezepte-Karte zeigt die Sammlung und führt zur Verwaltung', async () => {
		anmelden('leitung');
		await zeigen();
		await expect.element(page.getByText(/Rezepte in der Sammlung/)).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: 'Rezepte verwalten' }))
			.toHaveAttribute('href', expect.stringMatching(/\/leitung\/rezepte$/));
	});

	it('Einkauf: nach Abteilung, abhaken, eigener Posten', async () => {
		anmelden('leitung');
		await zeigen();
		await reiter('Einkauf');
		await expect.element(page.getByRole('heading', { name: /Trockenware/ })).toBeVisible();
		await page.getByRole('checkbox', { name: /^Brot/ }).click();
		await expect.poll(() => o().eingekauft.length).toBe(1);
		await page.getByRole('textbox', { name: 'Eigener Posten' }).fill('Klopapier');
		await page.getByRole('button', { name: 'Dazu' }).click();
		await expect
			.poll(() =>
				[...document.querySelectorAll('.bereich .posten .name')].map((n) => n.textContent)
			)
			.toContain('Klopapier');
	});

	it('Packliste: Kinder ohne Haken, Team mit Material aus dem Programm', async () => {
		anmelden('leitung');
		await zeigen();
		await reiter('Packliste');
		await expect
			.element(page.getByRole('heading', { name: /Bitte zu Hause lassen/ }))
			.toBeVisible();
		expect(document.querySelectorAll('.posten input[type=checkbox]').length).toBe(0);
		document
			.querySelectorAll<HTMLInputElement>('.wahl input[type=radio]')
			.forEach((r) => r.value === 'team' && r.click());
		await expect.element(page.getByRole('heading', { name: /Aus dem Programm/ })).toBeVisible();
		expect(document.querySelectorAll('.posten input[type=checkbox]').length).toBeGreaterThan(3);
	});

	it('To-dos: neue Aufgabe mit Datum und Person', async () => {
		anmelden('leitung');
		await zeigen();
		await reiter('To-dos');
		const vorher = o().todos.length;
		await page.getByRole('button', { name: 'Aufgabe', exact: true }).click();
		await page.getByRole('textbox', { name: /Was/ }).fill('Bus bestellen');
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect.poll(() => o().todos.length).toBe(vorher + 1);
		expect(o().todos.at(-1)?.faellig).toMatch(/^\d{4}-\d{2}-\d{2}$/);
	});

	it('Dienste: je Tag eine Zeile, Tausch bleibt, Hinweis zur Nachtwache', async () => {
		anmelden('leitung');
		await zeigen();
		await reiter('Dienste');
		const tage = demo.lagerplaene[lager.id].tage.length;
		expect(document.querySelectorAll('.tage')[0].querySelectorAll('.tag-zeile').length).toBe(tage);
		await expect
			.element(page.getByRole('list', { name: 'Hinweise zu den Diensten der Leitung' }))
			.toBeVisible();
		await page
			.getByRole('combobox', { name: /, Abwasch: / })
			.first()
			.click();
		await page.getByRole('option', { name: 'Luchse' }).click();
		await expect.poll(() => Object.keys(o().kinderTausch).length).toBe(1);
	});

	it('Kassa: buchen und stornieren, Original bleibt stehen', async () => {
		anmelden('leitung');
		await zeigen();
		await reiter('Kassa');
		const n = o().buchungen.length;
		await page.getByRole('button', { name: 'Buchung', exact: true }).click();
		await page.getByRole('textbox', { name: /Wofür/ }).fill('Einkauf Bäckerei');
		await page.getByRole('textbox', { name: /Betrag/ }).fill('23,40');
		await page.getByRole('button', { name: 'Buchen' }).click();
		await expect.poll(() => o().buchungen.length).toBe(n + 1);
		expect(o().buchungen.at(-1)).toMatchObject({ cent: -2340, kategorie: 'essen' });
		const nr = o().buchungen.at(-1)!.nr;
		await page.getByRole('button', { name: `Stornieren: Beleg ${nr}` }).click();
		await page.getByRole('button', { name: 'Stornieren', exact: true }).click();
		await expect.poll(() => o().buchungen.length).toBe(n + 2);
		await expect.element(page.getByText(`storniert durch #${nr + 1}`)).toBeVisible();
	});

	it('ohne „planen“: alles sichtbar, nichts zu ändern', async () => {
		anmelden('leitung');
		demo.personen.find((p) => p.id === demo.ichId)!.eingeschraenkt = ['planen'];
		await zeigen();
		await expect.element(page.getByText(/Dir fehlt das Recht „planen“/)).toBeVisible();
		expect(document.querySelector<HTMLButtonElement>('.mahl-knopf')?.disabled).toBe(true);
		expect(document.querySelector('[aria-label^="Löschen:"]')).toBeNull();
		await reiter('Kassa');
		await expect
			.element(page.getByRole('button', { name: 'Kategorien', exact: true }))
			.not.toBeInTheDocument();
	});
});
