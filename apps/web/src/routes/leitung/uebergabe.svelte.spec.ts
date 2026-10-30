import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import LeitungVerwalten from '#lib/components/verwaltung/LeitungVerwalten.svelte';
import UebergabeVerwalten from '#lib/components/verwaltung/UebergabeVerwalten.svelte';
import { demoStichtag } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus } from '#lib/leitung.ts';
import type { Uebergabeantrag } from '#lib/verwaltung/modell.ts';
import Layout from './+layout.svelte';
import Leitungsraum from './+page.svelte';

/*
 * Admin-Übergabe (Paket 7) in der Oberfläche: Vollzug beim Laden des
 * Leitungs-Layouts, Hinweis oben im Leitungsraum mit „Widersprechen“ und die
 * Aktionen des Ursprungs-Admins im Teil „Leitung“. Als Komponententest, weil
 * sich hier `demo` direkt setzen lässt (ein früheres `bestaetigt`).
 */
const heute = demoStichtag(tagSchluessel(new Date()));
const person = (id: string) => demo.personen.find((p) => p.id === id)!;

const laufend = (bestaetigt: string): Uebergabeantrag => ({
	id: 'u-test',
	zielId: 'p-veronika',
	vonId: 'p-theresa',
	vonName: 'Theresa',
	gestellt: tagPlus(bestaetigt, -1),
	bestaetigtVonId: 'p-veronika',
	bestaetigtVonName: 'Veronika',
	bestaetigt,
	status: 'laeuft'
});

const inhalt = createRawSnippet(() => ({ render: () => '<p>Leitungsinhalt</p>' }));

beforeEach(() => {
	demoZuruecksetzen();
	demo.rolle = 'leitung';
});

describe('Vollzug beim Laden des Leitungsraums', () => {
	it('Frist abgelaufen: Veronika wird zusätzlich Admin, Systemeintrag im Protokoll', async () => {
		demo.ichId = 'p-katrin'; // irgendwer lädt den Leitungsraum
		demo.uebergaben = [laufend(tagPlus(heute, -14))];

		await render(Layout, { children: inhalt });

		await expect.element(page.getByText('Leitungsinhalt')).toBeVisible();
		expect(person('p-veronika').stufe).toBe('admin');
		expect(person('p-veronika').ursprung).toBeUndefined();
		expect(demo.uebergaben[0].status).toBe('vollzogen');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'uebergabe-vollzogen',
			wer: 'system',
			werName: 'Jungschar-Hub (Frist abgelaufen)',
			zielPersonId: 'p-veronika'
		});
	});

	it('Frist noch nicht abgelaufen (Tag 13): nichts passiert', async () => {
		demo.ichId = 'p-katrin';
		demo.uebergaben = [laufend(tagPlus(heute, -13))];

		await render(Layout, { children: inhalt });

		await expect.element(page.getByText('Leitungsinhalt')).toBeVisible();
		expect(person('p-veronika').stufe).toBe('verantwortlich');
		expect(demo.protokoll).toHaveLength(0);
	});
});

describe('Hinweis oben im Leitungsraum', () => {
	it('Admin sieht den Hinweis als Alarm und widerspricht mit Rückfrage', async () => {
		demo.ichId = 'p-johanna';
		demo.uebergaben = [laufend(heute)];

		await render(Leitungsraum, {} as never);

		const hinweis = page.getByRole('alert');
		await expect.element(hinweis).toBeVisible();
		expect(hinweis.element().textContent?.replace(/\s+/g, ' ')).toMatch(
			/Theresa und Veronika haben beantragt, dass Veronika zusätzlich Admin wird\. Wenn du nicht widersprichst, passiert das am \d{2}\.\d{2}\.\d{4}\./
		);
		await expect
			.element(page.getByRole('link', { name: /Antrag auf Admin-Übergabe läuft/ }))
			.toBeVisible();

		await hinweis.getByRole('button', { name: 'Widersprechen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Dem Antrag widersprechen?' });
		await dialog.getByRole('button', { name: 'Widersprechen' }).click();

		expect(demo.uebergaben[0]).toMatchObject({ status: 'widersprochen', erledigt: heute });
		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
	});

	it('Verantwortliche sehen keinen Hinweis', async () => {
		demo.ichId = 'p-theresa';
		demo.uebergaben = [laufend(heute)];

		await render(Leitungsraum, {} as never);

		await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(page.getByText(/haben beantragt, dass/).elements()).toHaveLength(0);
	});
});

describe('Admin-Übergabe in der Verwaltung (Anfragen)', () => {
	it('Admin widerspricht dort, danach steht die Sperre da', async () => {
		demo.ichId = 'p-johanna';
		demo.uebergaben = [laufend(heute)];

		await render(UebergabeVerwalten, { stichtag: heute });

		await page.getByRole('button', { name: 'Widersprechen' }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('button', { name: 'Widersprechen' }).click();

		expect(demo.uebergaben[0]).toMatchObject({ status: 'widersprochen', erledigt: heute });
		await expect
			.element(page.getByText(/Theresa und Veronika können bis .* keinen neuen Antrag stellen\./))
			.toBeVisible();
	});
});

describe('Ursprungs-Admin im Teil „Leitung“', () => {
	beforeEach(() => {
		demo.ichId = 'p-johanna';
		person('p-veronika').stufe = 'admin';
	});

	it('Ursprungs-Admin ist gekennzeichnet, ⓘ erklärt es', async () => {
		render(LeitungVerwalten);

		await expect.element(page.getByText(/Ursprungs-Admin/).first()).toBeVisible();
		await page.getByRole('button', { name: 'Was heißt „Ursprungs-Admin“?' }).click();
		await expect
			.element(page.getByText(/können andere Admins wieder zu Verantwortlichen machen/))
			.toBeVisible();
	});

	/** Öffnet „Ursprungs-Rolle weitergeben…“ bei Veronika. */
	async function weitergebenOeffnen() {
		await page.getByRole('button', { name: 'Weitere Aktionen: Veronika' }).click();
		await page.getByRole('button', { name: 'Ursprungs-Rolle weitergeben…' }).click();
		return page.getByRole('dialog', { name: 'Ursprungs-Rolle an Veronika weitergeben?' });
	}

	it('Ursprung weitergeben: falsche Namen halten den Dialog offen, ohne Passwort auch, dann ersetzen', async () => {
		render(LeitungVerwalten);
		const dialog = await weitergebenOeffnen();
		const eigen = dialog.getByLabelText(/Dein Name/);
		const ziel = dialog.getByLabelText(/Name der Zielperson/);

		await eigen.fill('Johann');
		await ziel.fill('Veronika');
		await dialog.getByRole('button', { name: 'Weiter' }).click();
		await expect.element(dialog.getByText('Bitte tippe genau „Johanna“ ein.')).toBeVisible();

		await eigen.fill('Johanna');
		await ziel.fill('Veronik');
		await dialog.getByRole('button', { name: 'Weiter' }).click();
		await expect.element(dialog.getByText('Bitte tippe genau „Veronika“ ein.')).toBeVisible();
		expect(demo.protokoll).toHaveLength(0);

		await ziel.fill('Veronika');
		await dialog.getByRole('button', { name: 'Weiter' }).click();
		await expect.element(dialog.getByText('Bitte gib dein Passwort ein.')).toBeVisible();

		await dialog.getByLabelText(/Dein Passwort/).fill('geheim');
		await dialog.getByRole('button', { name: 'Weiter' }).click();
		const wahl = page.getByRole('dialog', { name: 'Wie soll es weitergehen?' });
		await wahl.getByRole('button', { name: 'Weitergeben' }).click();
		await expect.element(wahl.getByText('Bitte wähle eine Möglichkeit.')).toBeVisible();
		expect(person('p-veronika').ursprung).toBeUndefined();

		await wahl.getByRole('radio', { name: /Mich ersetzen/ }).click();
		await wahl.getByRole('button', { name: 'Weitergeben' }).click();
		expect(person('p-veronika').ursprung).toBe(true);
		expect(person('p-johanna').ursprung).toBeUndefined();
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'ursprung-weitergegeben' });
	});

	it('zusätzlich weitergeben, danach die eigene Ursprungs-Rolle abgeben', async () => {
		render(LeitungVerwalten);
		expect(page.getByRole('button', { name: 'Weitere Aktionen: Johanna' }).elements()).toHaveLength(
			0
		);
		const dialog = await weitergebenOeffnen();
		await dialog.getByLabelText(/Dein Name/).fill('Johanna');
		await dialog.getByLabelText(/Name der Zielperson/).fill('Veronika');
		await dialog.getByLabelText(/Dein Passwort/).fill('geheim');
		await dialog.getByRole('button', { name: 'Weiter' }).click();
		const wahl = page.getByRole('dialog', { name: 'Wie soll es weitergehen?' });
		await wahl.getByRole('radio', { name: /Zusätzlich/ }).click();
		await wahl.getByRole('button', { name: 'Weitergeben' }).click();
		expect(person('p-veronika').ursprung).toBe(true);
		expect(person('p-johanna').ursprung).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'ursprung-hinzugefuegt' });

		// Veronika ist jetzt Ursprungs-Admin: kein Menü mehr bei ihr, dafür „abgeben“ bei mir.
		await expect
			.element(page.getByRole('button', { name: 'Weitere Aktionen: Johanna' }))
			.toBeVisible();
		expect(
			page.getByRole('button', { name: 'Weitere Aktionen: Veronika' }).elements()
		).toHaveLength(0);
		await page.getByRole('button', { name: 'Weitere Aktionen: Johanna' }).click();
		await page.getByRole('button', { name: 'Ursprungs-Rolle abgeben…' }).click();
		await page
			.getByRole('dialog', { name: 'Ursprungs-Rolle abgeben?' })
			.getByRole('button', { name: 'Abgeben' })
			.click();
		expect(person('p-johanna').ursprung).toBeUndefined();
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'ursprung-abgegeben' });
	});

	it('Admin herabstufen mit Rückfrage; beim Ursprungs-Admin selbst gibt es kein Menü', async () => {
		render(LeitungVerwalten);

		expect(page.getByRole('button', { name: 'Weitere Aktionen: Johanna' }).elements()).toHaveLength(
			0
		);
		await page.getByRole('button', { name: 'Weitere Aktionen: Veronika' }).click();
		await page.getByRole('button', { name: 'Zur Verantwortlichen herabstufen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Veronika herabstufen?' });
		await dialog.getByRole('button', { name: 'Herabstufen' }).click();
		expect(person('p-veronika').stufe).toBe('verantwortlich');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'admin-herabgestuft',
			zielPersonId: 'p-veronika'
		});
	});

	it('ein normaler Admin hat kein Menü bei anderen Admins', async () => {
		demo.ichId = 'p-veronika';
		render(LeitungVerwalten);

		await expect.element(page.getByText('Veronika (du)')).toBeVisible();
		expect(page.getByRole('button', { name: 'Weitere Aktionen: Johanna' }).elements()).toHaveLength(
			0
		);
	});
});

describe('Paket 7c: schneller als 14 Tage (nur Ursprungs-Admins)', () => {
	it('„Zum Admin machen…“ bei einer Verantwortlichen, mit Passwort', async () => {
		demo.ichId = 'p-johanna';
		render(LeitungVerwalten);

		await page.getByRole('button', { name: 'Weitere Aktionen: Theresa' }).click();
		await page.getByRole('button', { name: 'Zum Admin machen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Theresa zum Admin machen?' });
		await dialog.getByRole('button', { name: 'Zum Admin machen' }).click();
		await expect.element(dialog.getByText('Bitte gib dein Passwort ein.')).toBeVisible();
		expect(person('p-theresa').stufe).toBe('verantwortlich');

		await dialog.getByLabelText(/Dein Passwort/).fill('geheim');
		await dialog.getByRole('button', { name: 'Zum Admin machen' }).click();
		expect(person('p-theresa').stufe).toBe('admin');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'admin-ernannt',
			zielPersonId: 'p-theresa'
		});
	});

	it('ein normaler Admin hat kein „Zum Admin machen…“', async () => {
		person('p-veronika').stufe = 'admin';
		demo.ichId = 'p-veronika';
		render(LeitungVerwalten);

		await page.getByRole('button', { name: 'Weitere Aktionen: Theresa' }).click();
		await expect.element(page.getByRole('button', { name: 'Zur GL machen' })).toBeVisible();
		expect(page.getByRole('button', { name: 'Zum Admin machen…' }).elements()).toHaveLength(0);
	});

	it('Hinweis im Leitungsraum: Ursprungs-Admin stimmt sofort zu', async () => {
		demo.ichId = 'p-johanna';
		demo.uebergaben = [laufend(heute)];
		await render(Leitungsraum, {} as never);

		const hinweis = page.getByRole('region', { name: 'Antrag auf Admin-Übergabe' });
		await hinweis.getByRole('button', { name: 'Jetzt zustimmen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Dem Antrag jetzt zustimmen?' });
		await dialog.getByLabelText(/Dein Passwort/).fill('geheim');
		await dialog.getByRole('button', { name: 'Zustimmen' }).click();

		expect(person('p-veronika').stufe).toBe('admin');
		expect(demo.uebergaben[0]).toMatchObject({ status: 'vollzogen', erledigt: heute });
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'uebergabe-zugestimmt' });
		await expect
			.element(page.getByRole('region', { name: 'Antrag auf Admin-Übergabe' }))
			.not.toBeInTheDocument();
	});

	it('ein normaler Admin sieht im Hinweis nur „Widersprechen“', async () => {
		person('p-theresa').stufe = 'admin';
		demo.ichId = 'p-theresa';
		demo.uebergaben = [laufend(heute)];
		await render(Leitungsraum, {} as never);

		await expect
			.element(
				page
					.getByRole('region', { name: 'Antrag auf Admin-Übergabe' })
					.getByRole('button', { name: 'Widersprechen' })
			)
			.toBeVisible();
		expect(page.getByRole('button', { name: 'Jetzt zustimmen…' }).elements()).toHaveLength(0);
	});

	it('Verwaltung → Anfragen: Ursprungs-Admin stimmt auch einem Entwurf sofort zu', async () => {
		demo.ichId = 'p-johanna';
		demo.uebergaben = [{ ...laufend(heute), status: 'entwurf', bestaetigt: undefined }];
		await render(UebergabeVerwalten, { stichtag: heute });

		await page.getByRole('button', { name: 'Jetzt zustimmen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Dem Antrag jetzt zustimmen?' });
		await dialog.getByLabelText(/Dein Passwort/).fill('geheim');
		await dialog.getByRole('button', { name: 'Zustimmen' }).click();
		expect(person('p-veronika').stufe).toBe('admin');
	});
});
