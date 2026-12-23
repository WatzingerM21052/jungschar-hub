import { beforeEach, describe, expect, it } from 'vitest';
import { waehle } from '#lib/klappwahl-test.ts';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Protokoll-Seite (Paket 6, Spez. §6): Zeitleiste mit Bündel und Heikel-Marke,
 * „Nur heikle“, Zugriff nur für die Verwaltung und „einmal pro Besuch“
 * (Zustandskette 14). Der Zeitraum bleibt beim Standard „1 Jahr“, damit die
 * festen Startdaten bei jedem echten Datum sichtbar sind.
 */
const angesehen = () => demo.protokoll.filter((e) => e.aktion === 'protokoll-angesehen');

/** Am Handy-Format stehen Person, Kind und Gruppe hinter „Filter“. */
async function auswahlOeffnen() {
	const knopf = page.getByRole('button', { name: /^Filter/ });
	if (knopf.elements().length && knopf.element().getAttribute('aria-expanded') === 'false')
		await knopf.click();
}

describe('Protokoll-Seite', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('Verantwortliche sieht Zeitleiste mit Bündel und Heikel-Marke, Aufklappen zeigt Einzelsätze', async () => {
		demo.ichId = 'p-theresa';
		await render(Seite, {} as never);

		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Protokoll');
		await expect
			.element(page.getByText('Wer hat wann was bei wem gemacht. Inhalte stehen hier nie.'))
			.toBeVisible();
		await expect.element(page.getByRole('radio', { name: '1 Jahr' })).toBeChecked();

		await expect.element(page.getByText('Katrin hat 6× eine Notfallkarte geöffnet')).toBeVisible();
		await expect
			.element(page.getByText(/Johanna hat Maria zur GL der Gruppe Adler ernannt\./))
			.toBeVisible();
		expect(page.getByText('Heikel', { exact: true }).elements().length).toBeGreaterThan(0);
		// Kein Archiv-Teil für Verantwortliche.
		expect(document.getElementById('archiv')).toBeNull();

		const aufklappen = page.getByRole('button', { name: 'Alle 6 einzeln zeigen' });
		await expect.element(aufklappen).toHaveAttribute('aria-expanded', 'false');
		expect(page.getByText(/Notfallkarte von Anna Bauer \(Füchse\)/).elements()).toHaveLength(0);
		await aufklappen.click();
		await expect
			.element(page.getByRole('button', { name: 'Einzeln ausblenden' }))
			.toHaveAttribute('aria-expanded', 'true');
		await expect
			.element(page.getByText('Katrin hat die Notfallkarte von Anna Bauer (Füchse) geöffnet.'))
			.toBeVisible();
		await expect
			.element(page.getByText('Katrin hat die Notfallkarte von Jonas Berger (Füchse) geöffnet.'))
			.toBeVisible();
	});

	it('„Nur heikle Aktionen“ blendet das Bündel aus, heikle Zeilen bleiben', async () => {
		demo.ichId = 'p-theresa';
		await render(Seite, {} as never);
		await expect.element(page.getByText('Katrin hat 6× eine Notfallkarte geöffnet')).toBeVisible();

		await page.getByRole('switch', { name: /Nur heikle Aktionen/ }).click();

		await expect
			.element(page.getByText('Katrin hat 6× eine Notfallkarte geöffnet'))
			.not.toBeInTheDocument();
		expect(page.getByRole('button', { name: /einzeln zeigen/ }).elements()).toHaveLength(0);
		await expect
			.element(page.getByText(/Johanna hat Maria zur GL der Gruppe Adler ernannt\./))
			.toBeVisible();
	});

	it('GL (Katrin) sieht nur „Kein Zugriff“ und erzeugt keinen Eintrag', async () => {
		demo.ichId = 'p-katrin';
		await render(Seite, {} as never);

		await expect.element(page.getByText('Kein Zugriff')).toBeVisible();
		expect(page.getByText(/Notfallkarte/).elements()).toHaveLength(0);
		expect(document.querySelector('[role="radiogroup"]')).toBeNull();
		expect(angesehen()).toHaveLength(0);
	});

	// Langer Ablauf, unter Last knapp am üblichen Zeitlimit von 15 s.
	it(
		'Kette 14: einmal beim Öffnen, Filterwechsel ohne Eintrag, ein Kind mit kindId',
		{ timeout: 40_000 },
		async () => {
			demo.ichId = 'p-theresa';
			await render(Seite, {} as never);
			await expect
				.element(page.getByText('Katrin hat 6× eine Notfallkarte geöffnet'))
				.toBeVisible();
			expect(angesehen()).toHaveLength(1);
			expect(angesehen()[0].kindId).toBeUndefined();

			// Zeitraum, „nur heikle“, Person und Gruppe: kein neuer Besuch.
			await page.getByRole('radio', { name: '30 Tage' }).click();
			await page.getByRole('radio', { name: '1 Jahr' }).click();
			await page.getByRole('switch', { name: /Nur heikle Aktionen/ }).click();
			await page.getByRole('switch', { name: /Nur heikle Aktionen/ }).click();
			await auswahlOeffnen();
			await waehle(page.getByRole('combobox', { name: 'Person' }), 'Johanna');
			await waehle(page.getByRole('combobox', { name: 'Gruppe' }), 'Füchse');
			await waehle(page.getByRole('combobox', { name: 'Person' }), 'Alle Personen');
			await waehle(page.getByRole('combobox', { name: 'Gruppe' }), 'Alle Gruppen');
			expect(angesehen()).toHaveLength(1);

			// Ein Kind gewählt: ein Eintrag mit kindId, das Kind-Protokoll erscheint.
			await waehle(page.getByRole('combobox', { name: 'Kind' }), 'Lena Berger');
			await expect
				.element(page.getByText('Alle gespeicherten Einträge zu Lena, auch aus dem Archiv.'))
				.toBeVisible();
			expect(angesehen()).toHaveLength(2);
			expect(angesehen()[1].kindId).toBe('k-lena');
			// Ohne Zeitraum, dafür mit dem Archiv-Eintrag von 2024.
			expect(page.getByRole('radio', { name: '1 Jahr' }).elements()).toHaveLength(0);
			await expect
				.element(
					page.getByText(/Katrin hat die Notfallkarte von Lena Berger \(Füchse\) geöffnet\./)
				)
				.toBeVisible();
			await expect.element(page.getByText('Archiv', { exact: true })).toBeVisible();

			// Weitere Filter im Kind-Protokoll: kein neuer Eintrag.
			await page.getByRole('switch', { name: /Nur heikle Aktionen/ }).click();
			await page.getByRole('switch', { name: /Nur heikle Aktionen/ }).click();
			expect(angesehen()).toHaveLength(2);

			// Ein anderes Kind ist ein neuer Besuch, „Alle Kinder“ nicht.
			await waehle(page.getByRole('combobox', { name: 'Kind' }), 'Ben Huber');
			await expect
				.element(page.getByText('Alle gespeicherten Einträge zu Ben, auch aus dem Archiv.'))
				.toBeVisible();
			expect(angesehen()).toHaveLength(3);
			expect(angesehen()[2].kindId).toBe('k-ben');
			await waehle(page.getByRole('combobox', { name: 'Kind' }), 'Alle Kinder');
			await expect.element(page.getByRole('radio', { name: '1 Jahr' })).toBeChecked();
			expect(angesehen()).toHaveLength(3);
		}
	);
	it('Kette 14 / Kette 7: ohne Zugriff kein Eintrag, „einmal beim Öffnen“ zählt erst mit Zugriff', async () => {
		demo.ichId = 'p-katrin';
		await render(Seite, {} as never);
		await expect.element(page.getByText('Kein Zugriff')).toBeVisible();
		expect(angesehen()).toHaveLength(0);

		// Testweise Rollenwechsel bei offener Seite: Jetzt sieht man das Protokoll.
		demo.ichId = 'p-theresa';
		await expect.element(page.getByText('Katrin hat 6× eine Notfallkarte geöffnet')).toBeVisible();
		expect(angesehen()).toHaveLength(1);
		expect(angesehen()[0].kindId).toBeUndefined();

		// Hin und zurück: kein zweiter Eintrag.
		demo.ichId = 'p-katrin';
		await expect.element(page.getByText('Kein Zugriff')).toBeVisible();
		demo.ichId = 'p-theresa';
		await expect.element(page.getByText('Katrin hat 6× eine Notfallkarte geöffnet')).toBeVisible();
		expect(angesehen()).toHaveLength(1);
	});
});

/*
 * Nacht-Durchsicht 6.12. (Regel „jede Größe passt“): höchstens 100 Zeilen
 * je Seite, darunter Blättern.
 */
describe('Protokoll-Seite: Blättern', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('300 Einträge an verschiedenen Tagen: Seite 1 zeigt 1–100', async () => {
		demo.ichId = 'p-theresa';
		for (let n = 0; n < 300; n++)
			demo.protokoll.push({
				id: `pv-${n}`,
				zeit: Date.now() - (n + 1) * 86_400_000,
				wer: 'p-katrin',
				werName: 'Katrin',
				aktion: 'notfallkarte-geoeffnet',
				kindId: 'k-lena',
				kindName: 'Lena Berger',
				gruppeIds: ['fuechse']
			});
		await render(Seite, {} as never);
		const nav = page.getByRole('navigation', { name: 'Seiten: Protokoll' });
		await expect.element(nav).toBeVisible();
		expect(nav.element().textContent).toMatch(/1–100 von/);
	});
});
