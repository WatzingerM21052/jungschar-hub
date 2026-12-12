import { beforeEach, describe, expect, it } from 'vitest';
import { waehle } from '#lib/klappwahl-test.ts';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { zeitraumEintragen } from '#lib/demo/minisAktionen.svelte.ts';
import { wocheAnpassen } from '#lib/demo/minisPlanAktionen.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { wochenZeitraum } from '#lib/demo/minis.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import { tagPlus } from '#lib/minis/dienstwochen.ts';
import NeuerPlan from './NeuerPlan.svelte';

/*
 * Reiter „Neuer Plan“ (Rework P9b, Spez. §2). Markus ist Minis-Verantwortlicher.
 * Der Start-Plan endet mit der Woche ab 3.1.2027, der neue beginnt darum an
 * jedem Stichtag am 10.1.2027.
 */
const dialog = (name: string | RegExp) => page.getByRole('dialog', { name });
const teamVon = (id: string) => demo.minisEntwurf!.teams.findIndex((t) => t.includes(id));

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('minis');
});

async function mitEntwurf() {
	await render(NeuerPlan);
	await page.getByRole('button', { name: 'Vorschlag erstellen' }).click();
	await expect.element(page.getByRole('heading', { name: /^Team 1/ })).toBeVisible();
}

describe('Neuer Plan', () => {
	it('ohne Entwurf: Kopf mit Zeitraum, Erklärung und „Vorschlag erstellen“', async () => {
		await render(NeuerPlan);
		await expect
			.element(page.getByRole('heading', { name: 'ab 10. Jänner · 13 Wochen' }))
			.toBeVisible();
		await expect.element(page.getByText(/Erst mit „Veröffentlichen“/)).toBeVisible();
		expect(page.getByRole('button', { name: /anpassen$/ }).elements()).toHaveLength(0);
	});

	it('Klappwahl im Dialog: Escape schließt nur die Liste, der Dialog bleibt offen', async () => {
		await render(NeuerPlan);
		await page.getByRole('button', { name: /^Startwoche und Anzahl/ }).click();
		const d = dialog('Zeitraum ändern');
		const anzahl = d.getByRole('combobox', { name: 'Anzahl Wochen' });
		await anzahl.click();
		await expect.element(page.getByRole('listbox', { name: 'Anzahl Wochen' })).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
		await expect.element(d).toBeVisible();
		await expect.element(anzahl).toHaveFocus();
	});

	it('Ändern: Startwoche zu früh wird abgelehnt, die Anzahl übernommen', async () => {
		await render(NeuerPlan);
		await page.getByRole('button', { name: /^Startwoche und Anzahl/ }).click();
		const d = dialog('Zeitraum ändern');
		await d.getByLabelText('Erste Woche (Sonntag)').fill('2027-01-03');
		await waehle(d.getByRole('combobox'), '6 Wochen');
		await d.getByRole('button', { name: 'Übernehmen' }).click();
		await expect.element(d.getByRole('alert')).toBeVisible();
		// Text direkt lesen: `toHaveTextContent` verglich Umlaute hier nicht zuverlässig.
		expect(d.getByRole('alert').element().textContent).toContain('Frühestens ab 10. Jänner');
		await d.getByLabelText('Erste Woche (Sonntag)').fill('2027-01-20');
		await d.getByRole('button', { name: 'Übernehmen' }).click();
		await expect
			.element(page.getByRole('heading', { name: 'ab 17. Jänner · 6 Wochen' }))
			.toBeVisible();
	});

	it('Vorschlag: drei Teams und 13 Wochen, nichts veröffentlicht', async () => {
		const vorher = demo.dienstwochen.length;
		await mitEntwurf();
		expect(page.getByRole('heading', { name: /^Team \d/ }).elements()).toHaveLength(3);
		expect(page.getByRole('button', { name: /^Woche .* anpassen$/ }).elements()).toHaveLength(13);
		expect(demo.dienstwochen).toHaveLength(vorher);
	});

	it('Valentin verschieben: Magdalena wandert mit, der Dialog sagt das', async () => {
		await mitEntwurf();
		const alt = teamVon('k-valentin');
		await page.getByRole('button', { name: /^Valentin aus Team/ }).click();
		const d = dialog('Valentin in Team … verschieben');
		await expect.element(d).toBeVisible();
		await expect.element(d.getByText(/sind Geschwister und wandern gemeinsam/)).toBeVisible();
		const ziel = (alt + 1) % 3;
		await d.getByRole('radio', { name: new RegExp(`^Team ${ziel + 1}`) }).click();
		await d.getByRole('button', { name: 'Verschieben' }).click();
		expect(teamVon('k-valentin')).toBe(ziel);
		expect(teamVon('k-magdalena')).toBe(ziel);
	});

	it('Woche anpassen: Hinweise live im Dialog, danach „angepasst“', async () => {
		await mitEntwurf();
		const w = demo.minisEntwurf!.wochen[0];
		await page
			.getByRole('button', { name: /^Woche .* anpassen$/ })
			.first()
			.click();
		const d = dialog(/^Woche .* anpassen$/);
		await expect.element(d).toBeVisible();
		await expect.element(d.getByText(/alles passt/)).toBeVisible();
		// Zwei Häkchen weg: weniger als 5 fixe Minis.
		const gewaehlt = d.getByRole('checkbox', { checked: true });
		await gewaehlt.first().click();
		await gewaehlt.first().click();
		await expect.element(d.getByText(/Weniger als 5 Minis/)).toBeVisible();
		await d.getByRole('button', { name: 'Übernehmen' }).click();
		expect(demo.minisEntwurf!.angepasst).toEqual([w.id]);
		expect(demo.minisEntwurf!.wochen[0].minis.length).toBe(w.minis.length - 2);
		await expect.element(page.getByText('angepasst', { exact: true })).toBeVisible();
	});

	it('Woche für alle per Schalter', async () => {
		await mitEntwurf();
		await page
			.getByRole('button', { name: /^Woche .* anpassen$/ })
			.nth(1)
			.click();
		const d = dialog(/^Woche .* anpassen$/);
		await d.getByRole('switch', { name: /Woche für alle/ }).click();
		expect(d.getByRole('checkbox').elements()).toHaveLength(0);
		await d.getByRole('button', { name: 'Übernehmen' }).click();
		expect(demo.minisEntwurf!.wochen[1]).toMatchObject({ alle: true, minis: [] });
		await expect.element(page.getByText('Für alle', { exact: true })).toBeVisible();
	});

	it('Veröffentlichen nach Rückfrage mit Zusammenfassung', async () => {
		const vorher = demo.dienstwochen.length;
		await mitEntwurf();
		await page.getByRole('button', { name: 'Plan veröffentlichen …' }).click();
		const d = dialog('Plan veröffentlichen?');
		await expect.element(d).toBeVisible();
		const text = d.element().textContent ?? '';
		expect(text).toContain('13 Wochen: 10. Jänner bis 10. April');
		expect(text).toContain('Familien sehen den Plan sofort');
		await d.getByRole('button', { name: 'Veröffentlichen' }).click();
		expect(demo.dienstwochen).toHaveLength(vorher + 13);
		expect(demo.minisEntwurf).toBeNull();
		await expect.element(page.getByRole('button', { name: 'Vorschlag erstellen' })).toBeVisible();
		await expect
			.element(page.getByRole('heading', { name: 'ab 11. April · 13 Wochen' }))
			.toBeVisible();
	});

	it('Vorschau „So sehen es die Familien“: Titel und Gruß gehen mit dem Veröffentlichen mit (P9c)', async () => {
		await mitEntwurf();
		await expect
			.element(page.getByRole('heading', { name: 'So sehen es die Familien' }))
			.toBeVisible();
		// Unter der h2 „So sehen es die Familien“ ist der Heft-Titel eine h3.
		const titel = (name: string) => page.getByRole('heading', { level: 3, name, exact: true });
		await expect.element(titel('Fastenzeit & Ostern')).toBeVisible();
		const feld = page.getByLabelText('Titel', { exact: true });
		await expect.element(feld).toHaveAttribute('placeholder', 'Fastenzeit & Ostern');
		await feld.fill('Minis im Frühling');
		await expect.element(titel('Minis im Frühling')).toBeVisible();
		await page.getByLabelText('Gruß an die Familien').fill('Frohe Ostern!');
		expect(document.querySelector('.titelblatt')!.textContent).toContain('Frohe Ostern!');
		expect(page.getByText(/Keine Gesundheits- oder Familiendaten/).elements()).toHaveLength(1);
		await page.getByRole('button', { name: 'Plan veröffentlichen …' }).click();
		const d = dialog('Plan veröffentlichen?');
		expect(d.element().textContent).toContain('Titel: „Minis im Frühling“');
		await d.getByRole('button', { name: 'Veröffentlichen' }).click();
		expect(demo.ausgaben.at(-1)).toMatchObject({
			beginn: '2027-01-10',
			titel: 'Minis im Frühling',
			gruss: 'Frohe Ostern!'
		});
	});

	it('Verwerfen fragt nach, Abbrechen ändert nichts', async () => {
		await mitEntwurf();
		await page.getByRole('button', { name: 'Entwurf verwerfen' }).click();
		await dialog('Entwurf verwerfen?').getByRole('button', { name: 'Abbrechen' }).click();
		expect(demo.minisEntwurf).not.toBeNull();
		await page.getByRole('button', { name: 'Entwurf verwerfen' }).click();
		await dialog('Entwurf verwerfen?').getByRole('button', { name: 'Verwerfen' }).click();
		expect(demo.minisEntwurf).toBeNull();
	});

	it('weniger als 5 fixe Minis: Hinweis, der Vorschlag geht trotzdem', async () => {
		demo.kinder = demo.kinder.map((k) =>
			['k-jonas', 'k-sophie', 'k-elias'].includes(k.id) || !k.gruppen.includes('minis')
				? k
				: { ...k, gruppen: k.gruppen.filter((g) => g !== 'minis') }
		);
		await render(NeuerPlan);
		await expect.element(page.getByText(/weniger als 5 fixe Minis/)).toBeVisible();
		await page.getByRole('button', { name: 'Vorschlag erstellen' }).click();
		expect(demo.minisEntwurf?.wochen.length).toBe(13);
		// Nur ein Team: Namen sind keine Knöpfe, ein Satz sagt warum.
		await expect.element(page.getByText(/Es gibt nur ein Team/)).toBeVisible();
		expect(page.getByRole('button', { name: /aus Team \d verschieben$/ }).elements()).toHaveLength(
			0
		);
	});

	it('leere Auswahl ohne „für alle“: erst nach Rückfrage übernommen', async () => {
		await mitEntwurf();
		const w = demo.minisEntwurf!.wochen[0];
		await page
			.getByRole('button', { name: /^Woche .* anpassen$/ })
			.first()
			.click();
		const d = dialog(/^Woche .* anpassen$/);
		const gewaehlt = d.getByRole('checkbox', { checked: true });
		for (let n = gewaehlt.elements().length; n > 0; n--) await gewaehlt.first().click();
		await d.getByRole('button', { name: 'Übernehmen' }).click();
		await expect.element(d.getByRole('alert')).toBeVisible();
		expect(d.getByRole('alert').element().textContent).toContain('Diese Woche ist dann leer');
		expect(demo.minisEntwurf!.angepasst).toEqual([]);
		await d.getByRole('button', { name: 'Leer übernehmen' }).click();
		expect(demo.minisEntwurf!.wochen[0]).toMatchObject({ id: w.id, minis: [] });
	});

	it('Zeitraum nach dem Anpassen: „kann nicht“ in der Wochenzeile', async () => {
		await mitEntwurf();
		const w = demo.minisEntwurf!.wochen[0];
		const theo = w.minis.includes('k-theo') ? w.minis : [...w.minis, 'k-theo'];
		wocheAnpassen(w.id, theo, false);
		zeitraumEintragen('k-theo', w.beginn, w.beginn);
		await expect.element(page.getByText('abwesend').first()).toBeVisible();
	});

	it('neuer Mini seit dem Vorschlag: Hinweis, Veröffentlichen gesperrt', async () => {
		await mitEntwurf();
		const vorlage = JSON.parse(JSON.stringify(demo.kinder.find((k) => k.id === 'k-theo')));
		demo.kinder.push({ ...vorlage, id: 'k-neu', vorname: 'Ilvy', eltern: [] });
		await expect
			.element(page.getByText('Seit dem Vorschlag hat sich bei den Minis etwas geändert'))
			.toBeVisible();
		await expect.element(page.getByText(/Ilvy steht in keinem Team/)).toBeVisible();
		await page.getByRole('button', { name: 'Plan veröffentlichen …' }).click();
		const d = dialog('Erst neu vorschlagen');
		await expect.element(d).toBeVisible();
		await d.getByRole('button', { name: 'Neu vorschlagen' }).click();
		expect(demo.minisEntwurf!.teams.flat()).toContain('k-neu');
		expect(
			page.getByText('Seit dem Vorschlag hat sich bei den Minis etwas geändert').elements()
		).toHaveLength(0);
	});
});

describe('Neuer Plan: Ferien (P9f2b §2)', () => {
	// Der neue Plan beginnt am 10.1.2027; Test-Ferien statt der echten OÖ-Tabelle.
	const woche = (n: number) => tagPlus('2027-01-10', 7 * n);
	const testferien = (...wochen: number[]) =>
		(demo.minisFerien = wochen.map((n) => ({
			id: `t${n}`,
			name: 'Testferien',
			von: woche(n),
			bis: tagPlus(woche(n), 6)
		})));

	it('Abschnitt „Ferien“ schon ohne Entwurf, mit den Ferien im Planzeitraum', async () => {
		testferien(1);
		await render(NeuerPlan);
		await expect.element(page.getByRole('heading', { name: 'Ferien', exact: true })).toBeVisible();
		await expect
			.element(page.getByRole('list', { name: 'Ferien' }).getByText('Testferien'))
			.toBeVisible();
		await expect
			.element(page.getByText('Im nächsten Plan liegt 1 Woche mit Ferien.'))
			.toBeVisible();
	});

	it('nach „Vorschlag erstellen“ trägt genau die Ferienwoche die Marke „Ferien“', async () => {
		testferien(1);
		const { container } = await render(NeuerPlan);
		await page.getByRole('button', { name: 'Vorschlag erstellen' }).click();
		await expect.element(page.getByRole('heading', { name: /^Team 1/ })).toBeVisible();
		const marken = [...container.querySelectorAll('.wochen .ferien-marke')];
		expect(marken).toHaveLength(1);
		expect(marken[0].closest('li')?.textContent).toContain(wochenZeitraum(woche(1)));
	});

	it('ungleiche Last: Hinweis „Team 2 hat 2 von 2 Ferienwochen“ unter „Teams“', async () => {
		testferien(1, 4);
		await render(NeuerPlan);
		await page.getByRole('button', { name: 'Vorschlag erstellen' }).click();
		await expect.element(page.getByText('Team 2 hat 2 von 2 Ferienwochen')).toBeVisible();
	});

	it('Familien fragen: Meldung, danach der Stand', async () => {
		testferien(1);
		await render(NeuerPlan);
		await page.getByRole('button', { name: 'Familien nach Ferien fragen' }).click();
		const d = page.getByRole('dialog', { name: 'Familien nach Ferien fragen' });
		await d.getByRole('button', { name: 'Fragen' }).click();
		expect(meldungen.liste.at(-1)?.text).toBe('Die Familien sind gefragt.');
		await expect.element(page.getByText(/^0 von \d+ Familien haben geantwortet$/)).toBeVisible();
		expect(demo.minisFerienAbfragen).toHaveLength(1);
	});

	it('Ferien ergänzen: Meldung mit Rückgängig', async () => {
		demo.minisFerien = [];
		await render(NeuerPlan);
		await page.getByRole('button', { name: 'Ferien ergänzen' }).click();
		const d = page.getByRole('dialog', { name: 'Ferien ergänzen' });
		await d.getByLabelText('Name').fill('Schulautonom');
		await d.getByLabelText('Erster Tag').fill(woche(2));
		await d.getByLabelText('Letzter Tag').fill(woche(2));
		await d.getByRole('button', { name: 'Speichern' }).click();
		const m = meldungen.liste.at(-1)!;
		expect(m.text).toBe('Ferien ergänzt.');
		expect(m.rueckgaengig).toBeTypeOf('function');
		expect(demo.minisFerien).toHaveLength(1);
	});
});
