import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { wochenEnde } from '#lib/minis/dienstwochen.ts';
import { geschwisterVon } from '#lib/demo/minisPlanAktionen.svelte.ts';
import MinisPflegen from './MinisPflegen.svelte';

/*
 * Reiter „Minis“ (Rework P9b, Spez. §3): Merkmale, Geschwister von Hand und
 * Zeiträume je Mini. Markus ist Minis-Verantwortlicher. Startdaten: 17 Minis,
 * davon 3 Oberminis (Elias, Hannah, Katharina) und 2 in Vorbereitung.
 */
const menue = (name: string) => page.getByRole('button', { name: `Weitere Aktionen: ${name}` });
const dialog = (name: string | RegExp) => page.getByRole('dialog', { name });
// P9f2c Teil B: Der Überblick („Diese Woche dran“) nennt auch Namen, darum nur in „Alle Minis“ suchen.
const zeile = (name: string) =>
	page
		.getByRole('region', { name: 'Alle Minis' })
		.getByRole('listitem')
		.filter({ hasText: name })
		.first();

// Wunschliste 30.11.: Die Karte zeigt nur Name, Team, Gewand; der Rest steht im Detail-Dialog.
const details = async (name: string) => {
	await zeile(name).getByRole('button', { name, exact: true }).click();
	return dialog(name);
};

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('minis');
});

describe('Minis pflegen', () => {
	it('Zähler und alle Minis: Oberminis, Minis, Neulinge, je alphabetisch (P9f2c)', async () => {
		await render(MinisPflegen);
		await expect.element(page.getByText(/davon 3 Oberminis und 2 in Vorbereitung/)).toBeVisible();
		const namen = [...document.querySelectorAll('.liste .name')].map((n) => n.textContent);
		expect(namen).toHaveLength(17);
		expect(namen.slice(0, 3)).toEqual(['Elias', 'Hannah', 'Katharina']);
		expect(namen.slice(-2)).toEqual(['Amelie', 'Rafael']);
		const mitte = namen.slice(3, -2);
		expect(mitte).toEqual([...mitte].sort((a, b) => a!.localeCompare(b!, 'de')));
		// Markus darf die Verwaltung nicht öffnen: kein Link, nur der Hinweis.
		await expect
			.element(page.getByText(/Neue Minis trägt die Jungschar-Verwaltung ein/))
			.toBeVisible();
		expect(page.getByRole('link', { name: 'Zur Verwaltung' }).elements()).toHaveLength(0);
	});

	it('die Verwaltung bekommt den Link zur Verwaltung', async () => {
		anmelden('admin');
		await render(MinisPflegen);
		await expect.element(page.getByRole('link', { name: 'Zur Verwaltung' })).toBeVisible();
	});

	it('Theo wird Obermini, sofort und mit Marke', async () => {
		await render(MinisPflegen);
		await menue('Theo').click();
		await page.getByRole('button', { name: 'Als Obermini markieren' }).click();
		expect(demo.minisMerkmale['k-theo']?.obermini).toBe(true);
		await expect.element((await details('Theo')).getByText('Obermini')).toBeVisible();
	});

	it('wer in Vorbereitung ist, wird kein Obermini', async () => {
		await render(MinisPflegen);
		await menue('Amelie').click();
		await page.getByRole('button', { name: 'Als Obermini markieren' }).click();
		expect(demo.minisMerkmale['k-amelie']?.obermini).toBeUndefined();
		expect(demo.minisMerkmale['k-amelie']?.inVorbereitung).toBe(true);
	});

	it('Elias und Theo verbinden und wieder lösen', async () => {
		await render(MinisPflegen);
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Geschwister verbinden …' }).click();
		const d = dialog('Geschwister von Elias verbinden');
		await d.getByRole('combobox').selectOptions('Theo');
		await d.getByRole('button', { name: 'Verbinden' }).click();
		expect(demo.minisFamilien['k-elias']).toBeDefined();
		expect(demo.minisFamilien['k-elias']).toBe(demo.minisFamilien['k-theo']);
		await expect
			.element((await details('Elias')).getByText('Theo (von Hand verbunden)'))
			.toBeVisible();
		await userEvent.keyboard('{Escape}');
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Geschwister-Verbindung lösen' }).click();
		expect(demo.minisFamilien).toEqual({});
	});

	it('Konto-Geschwister: Hinweis, kein Lösen', async () => {
		await render(MinisPflegen);
		await menue('Valentin').click();
		expect(
			page.getByRole('button', { name: 'Geschwister-Verbindung lösen' }).elements()
		).toHaveLength(0);
		await page.getByRole('button', { name: 'Geschwister verbinden …' }).click();
		const d = dialog('Geschwister von Valentin verbinden');
		await expect
			.element(d.getByText(/Mit Magdalena über das Eltern-Konto verbunden/))
			.toBeVisible();
		// Magdalena steht nicht noch einmal zur Auswahl.
		expect(d.getByRole('option', { name: 'Magdalena' }).elements()).toHaveLength(0);
	});

	it('Abwesenheiten von Jonas: Ersatz-Hinweis vorher, löschen mit Nachfrage in der Zeile', async () => {
		await render(MinisPflegen);
		await menue('Jonas').click();
		await page.getByRole('button', { name: 'Abwesenheiten', exact: true }).click();
		const d = dialog('Abwesenheiten von Jonas');
		expect(d.getByRole('button', { name: /^Abwesenheit .* löschen …$/ }).elements()).toHaveLength(
			1
		);
		const w = demo.dienstwochen.find(
			(x) => x.veroeffentlicht && x.minis.includes('k-jonas') && x.beginn >= '2026-12-13'
		)!;
		await d.getByLabelText('Von').fill(w.beginn);
		await d.getByLabelText('Bis').fill(wochenEnde(w.beginn));
		await expect.element(d.getByText('Dafür wird Ersatz gesucht')).toBeVisible();
		const vorher = demo.vertretungen.length;
		await d.getByRole('button', { name: 'Eintragen' }).click();
		expect(demo.zeitraeume.filter((z) => z.miniId === 'k-jonas')).toHaveLength(2);
		expect(demo.vertretungen.length).toBeGreaterThan(vorher);

		await menue('Jonas').click();
		await page.getByRole('button', { name: 'Abwesenheiten', exact: true }).click();
		await d
			.getByRole('button', { name: /^Abwesenheit .* löschen …$/ })
			.first()
			.click();
		await expect.element(d.getByText('Wirklich löschen?')).toBeVisible();
		// Abbrechen lässt den Zeitraum stehen.
		await d.getByRole('button', { name: 'Abbrechen', exact: true }).first().click();
		await vi.waitFor(() =>
			expect(demo.zeitraeume.filter((z) => z.miniId === 'k-jonas')).toHaveLength(2)
		);
		await d
			.getByRole('button', { name: /^Abwesenheit .* löschen …$/ })
			.first()
			.click();
		await d.getByRole('button', { name: /^Abwesenheit .* löschen$/ }).click();
		expect(demo.zeitraeume.filter((z) => z.miniId === 'k-jonas')).toHaveLength(1);
		// Der Dialog bleibt offen.
		await expect.element(d).toBeVisible();
	});
});

describe('P9f2b: Gewand und Einstellung „Vor dem Dienst“', () => {
	it('Zeile zeigt die Größe; ⋯ „Gewandgröße ändern“ speichert mit Meldung und Rückgängig', async () => {
		meldungen.liste = [];
		await render(MinisPflegen);
		await expect.element(zeile('Elias').getByText('Gewand: 140')).toBeVisible();
		await expect.element(zeile('Moritz').getByText('Gewand: nicht bekannt')).toBeVisible();
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Gewandgröße ändern' }).click();
		const d = dialog('Gewandgröße von Elias');
		await expect.element(d).toHaveAttribute('data-groesse', 'mittel');
		// P9f2c: Freitext mit echtem Dropdown (Länge, Größe, Nummer).
		const wahl = d.getByRole('combobox', { name: /^Größe/ });
		await expect.element(wahl).toHaveValue('140');
		await wahl.click();
		await expect.element(page.getByRole('listbox', { name: 'Gewandgrößen' })).toBeVisible();
		for (const g of ['Länge in cm', 'Größe', 'Nummer'])
			await expect.element(page.getByRole('group', { name: g, exact: true })).toBeVisible();
		await page.getByRole('option', { name: '145' }).click();
		await expect.element(wahl).toHaveValue('145');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d).not.toBeInTheDocument();
		const m = meldungen.liste.at(-1)!;
		expect(m.text).toBe('Gewandgröße von Elias: 145.');
		expect(m.rueckgaengig).toBeTypeOf('function');
		await expect.element(zeile('Elias').getByText('Gewand: 145')).toBeVisible();
		expect(demo.minisGewandVerlauf).toHaveLength(1);
	});

	it('„Abbrechen“ ändert nichts; unverändert „Speichern“: Hinweis, kein Verlauf', async () => {
		await render(MinisPflegen);
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Gewandgröße ändern' }).click();
		const d = dialog('Gewandgröße von Elias');
		await d.getByRole('combobox', { name: /^Größe/ }).fill('150');
		await d.getByRole('button', { name: 'Abbrechen' }).click();
		await vi.waitFor(() => expect(demo.minisMerkmale['k-elias'].gewand).toBe('140'));
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Gewandgröße ändern' }).click();
		await d.getByRole('combobox', { name: /^Größe/ }).fill(' 140 ');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByText('Das ist schon die eingetragene Größe.')).toBeVisible();
		expect(demo.minisGewandVerlauf).toEqual([]);
	});

	it('P9f2c: Freitext „m“ wird „M“, leer heißt „nicht bekannt“', async () => {
		meldungen.liste = [];
		await render(MinisPflegen);
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Gewandgröße ändern' }).click();
		const d = dialog('Gewandgröße von Elias');
		await d.getByRole('combobox', { name: /^Größe/ }).fill('m');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(zeile('Elias').getByText('Gewand: M')).toBeVisible();
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Gewandgröße ändern' }).click();
		await d.getByRole('combobox', { name: /^Größe/ }).fill('');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(zeile('Elias').getByText('Gewand: nicht bekannt')).toBeVisible();
		expect(meldungen.liste.at(-1)?.text).toBe('Gewandgröße von Elias: nicht bekannt.');
	});

	it('Einstellungen: Text der Karte speichern', async () => {
		meldungen.liste = [];
		await render(MinisPflegen);
		// User 30.11.: als Dialog hinter dem Knopf „Vor dem Dienst“.
		await page.getByRole('button', { name: /^Vor dem Dienst/ }).click();
		const teil = dialog('Vor dem Dienst');
		await teil.getByRole('textbox', { name: 'Text der Karte' }).fill('Bitte pünktlich.');
		await teil.getByRole('button', { name: 'Speichern' }).click();
		expect(demo.minisVorDienstText).toBe('Bitte pünktlich.');
		expect(meldungen.liste.at(-1)?.text).toBe('Gespeichert.');
	});
});

describe('P9f2b §4.2: Verlauf aus der Mini-Liste', () => {
	it('der Name ist ein Link auf den Verlauf, auch bei Ehemaligen; ⋯ hat „Verlauf“', async () => {
		await render(MinisPflegen);
		// Wunschliste 30.11.: Der Link steht im Detail-Dialog.
		const link = (await details('Elias')).getByRole('link', { name: 'Verlauf von Elias' });
		await expect.element(link).toBeVisible();
		expect(link.element().getAttribute('href')).toMatch(/\/leitung\/minis\/verlauf\/k-elias$/);
		expect(link.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
		await userEvent.keyboard('{Escape}');
		await menue('Theo').click();
		await expect.element(page.getByRole('button', { name: 'Verlauf' })).toBeVisible();
		await userEvent.keyboard('{Escape}');
		demo.minisMerkmale['k-elias'] = {
			...demo.minisMerkmale['k-elias'],
			ausgeschieden: { am: '2020-01-01', gemeldetVon: 'leitung' }
		};
		await page.getByRole('button', { name: 'Ehemalige (1)' }).click();
		expect(
			page
				.getByRole('list', { name: 'Ehemalige' })
				.getByRole('link', { name: 'Verlauf von Elias' })
				.elements()
		).toHaveLength(1);
	});
});

describe('P9f2b §3: Verabschieden und Ehemalige', () => {
	it('⋯ „Verabschieden“ öffnet den Dialog; danach steht Elias eingeklappt unter „Ehemalige (1)“', async () => {
		meldungen.liste = [];
		await render(MinisPflegen);
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Verabschieden …' }).click();
		const d = dialog('Elias verabschieden');
		await expect
			.element(d.getByText(/^Elias ist (noch in \d+ Dienstwoche|in keiner Dienstwoche)/))
			.toBeVisible();
		await d.getByRole('button', { name: 'Verabschieden' }).click();
		await expect.element(d).not.toBeInTheDocument();
		const m = meldungen.liste.at(-1)!;
		expect(m.text).toBe('Elias ist verabschiedet.');
		expect(m.rueckgaengig).toBeTypeOf('function');
		const aktive = [...document.querySelectorAll('.liste .name')].map((n) => n.textContent);
		expect(aktive).not.toContain('Elias');
		await expect.element(page.getByText(/^16 Minis/)).toBeVisible();
		const auf = page.getByRole('button', { name: 'Ehemalige (1)' });
		expect(auf.element().getAttribute('aria-expanded')).toBe('false');
		await auf.click();
		expect(auf.element().getAttribute('aria-expanded')).toBe('true');
		await menue('Elias').click();
		await expect.element(page.getByRole('button', { name: 'Kommt zurück …' })).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Dankesblatt drucken' })).toBeVisible();
	});

	it('„Kommt zurück“ fragt nach; Abbrechen ändert nichts, Bestätigen holt Elias zurück', async () => {
		await render(MinisPflegen);
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Verabschieden …' }).click();
		await dialog('Elias verabschieden').getByRole('button', { name: 'Verabschieden' }).click();
		await page.getByRole('button', { name: 'Ehemalige (1)' }).click();
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Kommt zurück …' }).click();
		const d = dialog('Elias kommt zurück?');
		await expect
			.element(
				d.getByText(
					'Elias ist wieder aktiver Mini. Die Einteilungen im Plan kommen nicht automatisch zurück.'
				)
			)
			.toBeVisible();
		await d.getByRole('button', { name: 'Abbrechen' }).click();
		await vi.waitFor(() => expect(demo.minisMerkmale['k-elias'].ausgeschieden).toBeDefined());
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Kommt zurück …' }).click();
		await dialog('Elias kommt zurück?').getByRole('button', { name: 'Kommt zurück' }).click();
		expect(demo.minisMerkmale['k-elias'].ausgeschieden).toBeUndefined();
		expect(meldungen.liste.at(-1)!.text).toBe('Elias ist wieder dabei.');
		expect(page.getByRole('button', { name: /^Ehemalige/ }).elements()).toHaveLength(0);
	});

	it('Abschied mit Tag in der Zukunft: „Hört auf ab …“ und „Kommt zurück“ statt „Verabschieden“', async () => {
		await render(MinisPflegen);
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Verabschieden …' }).click();
		const d = dialog('Elias verabschieden');
		await d.getByLabelText('Ab wann?').fill('2099-03-01');
		await d.getByRole('button', { name: 'Verabschieden' }).click();
		await expect.element(zeile('Elias').getByText('Hört auf ab 1. März')).toBeVisible();
		expect(meldungen.liste.at(-1)!.text).toBe('Elias hört ab 1. März auf.');
		await menue('Elias').click();
		expect(page.getByRole('button', { name: 'Verabschieden …' }).elements()).toHaveLength(0);
		await expect.element(page.getByRole('button', { name: 'Kommt zurück …' })).toBeVisible();
	});

	it('gemeldeter Abschied der Familie: Marke, kein „Verabschieden“', async () => {
		demo.minisAbschiede = [
			{
				id: 'a-1',
				miniId: 'k-elias',
				ab: '2099-03-01',
				von: 'familie',
				gemeldetAm: '2026-11-20T10:00',
				stand: 'offen'
			}
		];
		await render(MinisPflegen);
		await expect.element(zeile('Elias').getByText('Abschied gemeldet')).toBeVisible();
		await menue('Elias').click();
		expect(page.getByRole('button', { name: 'Verabschieden …' }).elements()).toHaveLength(0);
	});
});

describe('P9f2c: Überblick klickbar (#145)', () => {
	const ueberblick = () => page.getByRole('complementary', { name: 'Überblick' });

	it('ein Name in „Diese Woche dran“ öffnet die Aktionen des Minis', async () => {
		await render(MinisPflegen);
		const namen = ueberblick()
			.getByRole('list', { name: 'Minis dieser Woche' })
			.getByRole('button');
		expect(namen.elements().length).toBeGreaterThan(0);
		await namen.first().click();
		await expect.element(ueberblick().getByRole('button', { name: 'Verlauf' })).toBeVisible();
		await expect
			.element(ueberblick().getByRole('button', { name: 'Abwesenheiten', exact: true }))
			.toBeVisible();
	});

	it('eine Team-Zeile öffnet „Team N“ mit so vielen Mitgliedern wie die Zeile nennt', async () => {
		await render(MinisPflegen);
		const knopf = ueberblick().getByRole('region', { name: 'Teams' }).getByRole('button').first();
		const text = knopf.element().textContent ?? '';
		const nr = Number(/Team (\d+)/.exec(text)![1]);
		const anzahl = Number(/(\d+) Minis?/.exec(text)![1]);
		await knopf.click();
		const d = dialog(`Team ${nr}`);
		await expect.element(d).toBeVisible();
		expect(
			d.getByRole('region', { name: 'Mitglieder' }).getByRole('listitem').elements()
		).toHaveLength(anzahl);
		expect(
			d.getByRole('region', { name: 'Nächste Dienstwochen' }).getByRole('listitem').elements()
				.length
		).toBeGreaterThan(0);
		await d.getByRole('button', { name: 'Fertig' }).click();
		await expect.element(d).not.toBeInTheDocument();
	});

	it('„Gewandgröße fehlt“: direkt eintragen, die Zeile bleibt mit „Eingetragen“', async () => {
		await render(MinisPflegen);
		await ueberblick()
			.getByRole('button', { name: /Gewandgröße fehlt/ })
			.click();
		const d = dialog('Gewandgröße fehlt');
		await expect.element(d).toBeVisible();
		// Leer speichern: Hinweis statt stiller Knopf.
		await d.getByRole('button', { name: 'Gewandgröße von Moritz speichern' }).click();
		await expect.element(d.getByText('Bitte eine Größe eintragen.')).toBeVisible();
		await d.getByLabelText('Moritz', { exact: true }).fill('m');
		await d.getByRole('button', { name: 'Gewandgröße von Moritz speichern' }).click();
		expect(demo.minisMerkmale['k-moritz']?.gewand).toBe('M');
		await expect.element(d.getByText('Eingetragen: M')).toBeVisible();
		// „Ändern“ öffnet das Feld wieder (Rückgängig in der Zeile).
		await d.getByRole('button', { name: 'Gewandgröße von Moritz ändern' }).click();
		await expect.element(d.getByLabelText('Moritz', { exact: true })).toHaveValue('M');
	});

	it('„Abwesenheit aktuell“ listet den Zeitraum und führt zu den Abwesenheiten', async () => {
		demo.zeitraeume.push({
			id: 'z-test',
			miniId: 'k-moritz',
			von: '2000-01-01',
			bis: '2099-12-31'
		});
		await render(MinisPflegen);
		await ueberblick()
			.getByRole('button', { name: /Abwesenheit aktuell/ })
			.click();
		const d = dialog('Abwesenheit aktuell');
		await expect.element(d.getByText('Moritz')).toBeVisible();
		await d.getByRole('button', { name: 'Abwesenheiten von Moritz' }).click();
		await expect.element(dialog('Abwesenheiten von Moritz')).toBeVisible();
		await expect.element(d).not.toBeInTheDocument();
	});
});

describe('P9f2c: Mini im Team-Dialog verschieben (#145)', () => {
	it('verschiebt einen Mini in ein anderes Team, mit Ergebnis und Rückgängig im Dialog', async () => {
		await render(MinisPflegen);
		await page
			.getByRole('complementary', { name: 'Überblick' })
			.getByRole('region', { name: 'Teams' })
			.getByRole('button')
			.first()
			.click();
		const d = dialog(/^Team \d+$/);
		const bereich = d.getByRole('region', { name: 'In ein anderes Team' });
		await expect.element(bereich.getByText(/Gilt für die Wochen von/)).toBeVisible();
		const mini = d.getByRole('combobox', { name: 'Mini' });
		const optionen = [...(mini.element() as HTMLSelectElement).options].filter((o) => o.value);
		// Ein Mini ohne Geschwister im Team.
		const wahl = optionen.find((o) => geschwisterVon(o.value).length === 1)!;
		await mini.selectOptions(wahl.value);
		const ziel = d.getByRole('combobox', { name: 'Neues Team' });
		const zielNr = [...(ziel.element() as HTMLSelectElement).options].find((o) => o.value)!.value;
		await ziel.selectOptions(zielNr);
		const vorher = JSON.stringify(demo.dienstwochen.map((w) => w.minis));
		await d.getByRole('button', { name: 'Verschieben' }).click();
		await expect.element(d.getByRole('status')).toBeVisible();
		expect(d.getByRole('status').element().textContent).toContain(
			`${wahl.text} ist jetzt in Team ${zielNr}.`
		);
		expect(
			d.getByRole('region', { name: 'Mitglieder' }).getByText(wahl.text).elements()
		).toHaveLength(0);
		await d.getByRole('button', { name: 'Rückgängig' }).click();
		await expect
			.poll(() => d.getByRole('status').element().textContent)
			.toContain('Rückgängig gemacht.');
		expect(JSON.stringify(demo.dienstwochen.map((w) => w.minis))).toBe(vorher);
	});

	it('Geschwister wandern mit, das Ergebnis nennt beide', async () => {
		await render(MinisPflegen);
		const teams = page.getByRole('region', { name: 'Teams' }).getByRole('button');
		for (let i = 0; i < teams.elements().length; i++) {
			(teams.elements()[i] as HTMLButtonElement).click();
			const d = dialog(/^Team \d+$/);
			await expect.element(d.getByRole('heading', { level: 2 })).toBeVisible();
			const mini = d.getByRole('combobox', { name: 'Mini' });
			if (!mini.elements().length) continue;
			const optionen = [...(mini.element() as HTMLSelectElement).options].filter((o) => o.value);
			const ids = optionen.map((o) => o.value);
			const wahl = optionen.find((o) =>
				geschwisterVon(o.value).some((g) => g !== o.value && ids.includes(g))
			);
			if (!wahl) {
				await d.getByRole('button', { name: 'Fertig' }).click();
				continue;
			}
			await mini.selectOptions(wahl.value);
			const ziel = d.getByRole('combobox', { name: 'Neues Team' });
			await ziel.selectOptions(
				[...(ziel.element() as HTMLSelectElement).options].find((o) => o.value)!.value
			);
			await d.getByRole('button', { name: 'Verschieben' }).click();
			await expect.element(d.getByRole('status')).toBeVisible();
			expect(d.getByRole('status').element().textContent).toMatch(
				new RegExp(`^${wahl.text} und [^ ]+ sind jetzt in Team [0-9]+[.]`)
			);
			return;
		}
		expect.fail('Startdaten: kein Team mit Geschwistern');
	});

	it('ohne Recht am Plan kein Verschieben', async () => {
		anmelden('leitung');
		await render(MinisPflegen);
		const teams = page.getByRole('region', { name: 'Teams' }).getByRole('button');
		if (teams.elements().length === 0) return;
		await teams.first().click();
		expect(page.getByRole('region', { name: 'In ein anderes Team' }).elements()).toHaveLength(0);
	});
});
