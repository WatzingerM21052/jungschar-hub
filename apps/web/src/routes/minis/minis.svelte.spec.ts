import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { lokalIso } from '#lib/demo/minis.ts';
import { alleGottesdienste, jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
import {
	abfrageStarten as ferienAbfrageStarten,
	planZeitraum
} from '#lib/demo/minisFerien.svelte.ts';
import { fristVorschlag, tagPunkt } from '#lib/minis/ferien.ts';
import { formatTag } from '#lib/format.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import { demo, demoJetzt, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import {
	tagPlus,
	wochenBeginn,
	type Dienstwoche,
	type Vertretung
} from '#lib/minis/dienstwochen.ts';
import Seite from './+page.svelte';

/*
 * Seite „Minis“ nach Dienstwochen (Rework P9a, Spez. §4). Eigene Testwochen:
 * Der 11.10. ist an jedem Demo-Stichtag vergangen, ab dem 27.12. ist alles
 * offen. Familie Berger verwaltet Jonas, Sophie (Jugend) sich selbst.
 */
const wochen: Dienstwoche[] = [
	{ id: 'dw-alt', beginn: '2026-10-11', minis: ['k-jonas', 'k-theo'], veroeffentlicht: true },
	{ id: 'dw-neu', beginn: '2026-12-27', minis: ['k-jonas', 'k-theo'], veroeffentlicht: true },
	{ id: 'dw-fremd', beginn: '2027-01-03', minis: ['k-sophie', 'k-marie'], veroeffentlicht: true },
	{ id: 'dw-alle', beginn: '2027-01-17', minis: [], veroeffentlicht: true, alle: true },
	{ id: 'dw-entwurf', beginn: '2027-01-10', minis: ['k-jonas'], veroeffentlicht: false }
];
const vertretungen: Vertretung[] = [
	{
		id: 'v-marie',
		dienstwocheId: 'dw-fremd',
		gottesdienstId: 'm-0103',
		von: 'k-marie',
		bestaetigt: false
	},
	{
		id: 'v-wartet',
		dienstwocheId: 'dw-fremd',
		gottesdienstId: 'm-0106',
		von: 'k-marie',
		uebernimmt: 'k-theo',
		bestaetigt: false
	}
];

const v = (id: string) => demo.vertretungen.find((x) => x.id === id);
const dialog = (name: string) => page.getByRole('dialog', { name });
const reiter = (name: string | RegExp) => page.getByRole('radio', { name });
/** D3: Die Dienst-Bühne ist über ihren Titel benannt, die Überzeile trägt „… ist dran“. */
const ueberzeile = () =>
	document.querySelector('.dienstkarte .ueber')?.textContent?.replace(/ · Team \d+$/, '');
// Review S2: mit Team („… · Team 1“), ungekürzt.
const ueberzeileMitTeam = () => document.querySelector('.dienstkarte .ueber')?.textContent;

beforeEach(() => {
	demoZuruecksetzen();
	demo.dienstwochen = structuredClone(wochen);
	demo.vertretungen = structuredClone(vertretungen);
	demo.zeitraeume = [];
});

describe('Meine Wochen', () => {
	// P9f2b T0b: schmaler gemeinsamer Kopf statt Kopfband und SeitenKopf.
	it('Kopf: genau eine h1 „Minis“, kein Kopfband mehr', async () => {
		anmelden('eltern');
		const { container } = await render(Seite);
		const h1 = [...container.querySelectorAll('h1')].filter((h) => !h.closest('.minis-druck'));
		expect(h1.map((h) => h.textContent)).toEqual(['Minis']);
		expect(container.querySelector('img.kopfband')).toBeNull();
		// P9f2c Teil B: In „Meine Wochen“ steht der Kopf als Glas vor dem Tageshimmel, ohne Bild.
		expect(container.querySelector('.minis-kopf.glas')).not.toBeNull();
		expect(container.querySelector('.minis-kopf img')).toBeNull();
		expect(document.querySelector('.tageshimmel')?.getAttribute('aria-hidden')).toBe('true');
	});

	it('nächste Dienstwoche mit ihren Gottesdiensten, Feiertage markiert, Vergangenes eingeklappt', async () => {
		anmelden('eltern');
		await render(Seite);
		await expect.element(reiter('Meine Wochen')).toBeChecked();
		const naechste = page.getByRole('region', { name: '27. Dezember – 2. Jänner' });
		await expect.element(naechste).toBeVisible();
		expect(ueberzeile()).toBe('Nächste Dienstwoche von Jonas');
		await expect.element(naechste.getByText('Pfarrgottesdienst')).toBeVisible();
		await expect.element(naechste.getByText('Neujahr')).toBeVisible();
		expect(naechste.getByText('Neujahr').element().closest('li')!.classList).toContain('feiertag');
		// Eltern sprechen über ihr Kind (W2).
		expect(naechste.getByRole('button', { name: /^Jonas kann nicht/ }).elements()).toHaveLength(2);

		// P9f2b Task 14: statt „Vergangene Wochen“ führt der Chip „Verlauf“ auf die Unterseite.
		const verlauf = page.getByRole('link', { name: 'Verlauf von Jonas' });
		expect(verlauf.element().textContent).toBe('Verlauf');
		expect(verlauf.element().getAttribute('href')).toMatch(/\/minis\/verlauf\/k-jonas$/);
		expect(
			page.getByRole('button', { name: 'Vergangene Wochen von Jonas' }).elements()
		).toHaveLength(0);
		// Unveröffentlichte Wochen stehen nirgends.
		expect(document.body.textContent).not.toContain('10.1. – 16.1.');
	});

	it('„Ich kann nicht“ mit Bestätigung, dann Status und Zurückziehen', async () => {
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('button', { name: /^Jonas kann nicht: .*27/ }).click();
		const frage = dialog('Für diesen Gottesdienst abmelden?');
		await expect.element(frage).toBeVisible();
		expect(frage.element().textContent).toContain(
			'Jonas meldet sich für So., 27. Dez. (Pfarrgottesdienst) ab. Die Abmeldung steht dann für alle Minis im Reiter „Gesucht“'
		);
		expect(frage.getByRole('note').elements()).toHaveLength(0);
		await frage.getByRole('button', { name: 'Abmelden' }).click();
		const meldung = demo.vertretungen.find((x) => x.von === 'k-jonas')!;
		expect(meldung).toMatchObject({ gottesdienstId: 'm-1227', bestaetigt: false });
		const buehne = page.getByRole('region', { name: '27. Dezember – 2. Jänner' });
		await expect.element(buehne.getByText('Vertretung gesucht')).toBeVisible();
		await page.getByRole('button', { name: /zurückziehen$/ }).click();
		expect(demo.vertretungen.some((x) => x.von === 'k-jonas')).toBe(false);
		expect(page.getByRole('button', { name: /^Jonas kann nicht/ }).elements()).toHaveLength(2);
	});

	it('Status einer Abmeldung: wartet auf Bestätigung bzw. übernimmt, ohne Zurückziehen nach Bestätigung', async () => {
		anmelden('eltern');
		demo.vertretungen.push(
			{
				id: 'v-j1',
				dienstwocheId: 'dw-neu',
				gottesdienstId: 'm-1227',
				von: 'k-jonas',
				uebernimmt: 'k-sophie',
				bestaetigt: false
			},
			{
				id: 'v-j2',
				dienstwocheId: 'dw-neu',
				gottesdienstId: 'm-0101',
				von: 'k-jonas',
				uebernimmt: 'k-marie',
				bestaetigt: true
			}
		);
		await render(Seite);
		await expect.element(page.getByText('Sophie übernimmt, wartet auf Bestätigung')).toBeVisible();
		await expect.element(page.getByText('Marie übernimmt', { exact: true })).toBeVisible();
		expect(page.getByRole('button', { name: /zurückziehen$/ }).elements()).toHaveLength(1);
	});

	it('weniger als 24 Stunden vorher: Hinweis, die Verantwortlichen direkt zu verständigen', async () => {
		anmelden('eltern');
		const bald = new Date(demoJetzt().getTime() + 2 * 3_600_000);
		const start = lokalIso(bald);
		demo.termine.push({
			id: 'm-bald',
			start,
			titel: 'Abendmesse bald',
			ort: 'Pfarrkirche',
			gruppe: 'minis',
			gottesdienst: true
		});
		const beginn = wochenBeginn(start.slice(0, 10));
		demo.dienstwochen = [{ id: 'dw-bald', beginn, minis: ['k-jonas'], veroeffentlicht: true }];
		await render(Seite);
		await page
			.getByRole('listitem')
			.filter({ hasText: 'Abendmesse bald' })
			.getByRole('button', { name: /^Jonas kann nicht/ })
			.click();
		const hinweis = dialog('Für diesen Gottesdienst abmelden?').getByRole('note');
		await expect.element(hinweis).toBeVisible();
		expect(hinweis.element().textContent).toContain('weniger als 24 Stunden');
	});

	it('ohne kommende Woche: Hinweis statt Liste', async () => {
		anmelden('eltern');
		demo.dienstwochen = demo.dienstwochen.filter((w) => w.id === 'dw-alt');
		await render(Seite);
		// D3: Leerzustand mit Gewand und dem Weg zum Plan.
		await expect.element(page.getByText('Gerade keine Dienstwoche')).toBeVisible();
		expect(document.querySelector('.leer img')!.getAttribute('src')).toContain('kalender-leer.svg');
		await page.getByRole('button', { name: 'Zum Plan' }).click();
		await expect.element(reiter('Plan')).toBeChecked();
	});

	it('Danach: höchstens zwei Wochen, dann „Alle weiteren Wochen“; Wochen klappen auf (D3)', async () => {
		anmelden('eltern');
		demo.dienstwochen.push(
			...['2027-01-24', '2027-01-31', '2027-02-07'].map((beginn) => ({
				id: `dw-${beginn}`,
				beginn,
				minis: ['k-jonas'],
				veroeffentlicht: true
			}))
		);
		demo.termine.push({
			id: 'm-0124',
			start: '2027-01-24T09:30',
			titel: 'Pfarrgottesdienst',
			ort: 'Pfarrkirche',
			gruppe: 'minis',
			gottesdienst: true
		});
		await render(Seite);
		const danach = page.getByRole('region', { name: 'Danach' });
		await expect.element(danach).toBeVisible();
		// Bühne: 27.12.; danach 17.1. (für alle), 24.1., dann „Alle weiteren Wochen (2)“.
		// P9f2b §0b.3: eine Zeile je Woche, rechts der Abstand als Chip bzw. „alle“.
		const zeilen = () =>
			danach
				.getByRole('button')
				.elements()
				.filter((b) => b.hasAttribute('aria-expanded'))
				.map((b) => b.textContent!.trim());
		expect(zeilen()).toHaveLength(3);
		expect(zeilen()[0]).toContain('17.–23. Jänner');
		expect(zeilen()[0]).toContain('Woche für alle');
		expect(zeilen()[0]).toMatch(/alle$/);
		expect(zeilen()[1]).toContain('24.–30. Jänner');
		expect(zeilen()[1]).toContain('1 Gottesdienst · Jahreskreis');
		expect(danach.element().querySelector('.chip')!.textContent).toMatch(/^in \d+ Wo\.$/);
		expect(zeilen()[2]).toContain('Alle weiteren Wochen (2)');
		const woche = danach.getByRole('button', { name: /^24\.–30\. Jänner/ });
		await expect.element(woche).toHaveAttribute('aria-expanded', 'false');
		await woche.click();
		await expect.element(woche).toHaveAttribute('aria-expanded', 'true');
		await expect
			.element(danach.getByRole('button', { name: /^Jonas kann nicht/ }).first())
			.toBeVisible();
		await danach.getByRole('button', { name: 'Alle weiteren Wochen (2)' }).click();
		await expect.element(danach.getByRole('button', { name: /^7\.–13\. Februar/ })).toBeVisible();
		// „Ganzer Plan“ wechselt in den Reiter „Plan“.
		await danach.getByRole('button', { name: 'Ganzer Plan' }).click();
		await expect.element(reiter('Plan')).toBeChecked();
	});

	// P9f2b §0b.3: statt „Vertretung gesucht“ ein Hinweis mit Sprung in den Reiter „Gesucht“.
	it('Gesucht-Hinweis: dieselbe Zahl wie am Reiter, Kurzliste, „Ansehen“ öffnet „Gesucht“', async () => {
		anmelden('eltern');
		await render(Seite);
		const hinweis = page.getByRole('region', { name: '3× werden Minis gesucht' });
		await expect.element(hinweis).toBeVisible();
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (3)');
		expect(hinweis.element().textContent).toContain('Begräbnis, Hochzeit, eine Vertretung');
		expect(page.getByRole('region', { name: 'Vertretung gesucht' }).elements()).toHaveLength(0);
		// Höchstens ein gefüllter Knopf in „Meine Wochen“ (hier „Kommt“ in „Bitte antworten“).
		expect(document.querySelectorAll('.meine .haupt').length).toBeLessThanOrEqual(1);
		await hinweis.getByRole('button', { name: /^Ansehen/ }).click();
		await expect.element(reiter(/^Gesucht/)).toBeChecked();
		await expect.element(page.getByText('Marie kann nicht')).toBeVisible();
	});

	it('Gesucht-Hinweis fehlt, wenn nichts gesucht wird', async () => {
		anmelden('jugend');
		demo.vertretungen = [];
		demo.minisExtras = [];
		await render(Seite);
		await expect.element(page.getByRole('region', { name: 'Mein Dienst' })).toBeVisible();
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (0)');
		expect(page.getByRole('region', { name: /gesucht$/ }).elements()).toHaveLength(0);
	});

	it('Untertitel: wer wann dran ist und wie viel eine Antwort braucht', async () => {
		anmelden('eltern');
		await render(Seite);
		// Jonas (27.12.) und die unbeantwortete Mini-Stunde der Startdaten.
		await expect
			.element(
				page.getByText(
					/^Jonas ist (heute|morgen|in \d+ Tagen) dran · 1 Sache braucht eine Antwort$/
				)
			)
			.toBeVisible();
	});

	it('Raster: am Handy eine Spalte in der Reihenfolge, ab 1024 px zwei Spalten', async () => {
		anmelden('eltern');
		await page.viewport(1440, 900);
		try {
			await render(Seite);
			const antworten = page.getByRole('region', { name: /^Bitte antworten/ });
			const karte = page.getByRole('region', { name: '27. Dezember – 2. Jänner' });
			const mehr = page.getByRole('region', { name: 'Meine Minis' });
			const danach = page.getByRole('region', { name: 'Danach' });
			const hinweis = page.getByRole('region', { name: '3× werden Minis gesucht' });
			await expect.element(danach).toBeVisible();
			const r = (l: typeof danach) => l.element().getBoundingClientRect();
			// PC: links „Bitte antworten“ und die Karte, rechts der Rest.
			expect(r(mehr).left).toBeGreaterThanOrEqual(r(antworten).right);
			expect(r(danach).left).toBeGreaterThanOrEqual(r(karte).right);
			expect(Math.abs(r(mehr).top - r(antworten).top)).toBeLessThan(4);
			await page.viewport(390, 844);
			await expect.poll(() => r(mehr).left).toBeLessThan(r(antworten).right);
			const oben = [antworten, karte, mehr, danach, hinweis].map((l) => r(l).top);
			expect([...oben].sort((x, y) => x - y)).toEqual(oben);
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
		} finally {
			await page.viewport(1280, 800);
		}
	});

	it('Bitte antworten: Einteilung mit „Passt“ (dann unter „Danach“) und „Geht nicht“ mit Rückfrage', async () => {
		anmelden('eltern');
		meldungen.liste = [];
		const x = demo.minisExtras.find((e) => e.terminId === 'x-start-begraebnis')!;
		x.meldungen = [{ miniId: 'k-jonas', bestaetigt: true, eingeteilt: true }];
		await render(Seite);
		const teil = page.getByRole('region', { name: 'Bitte antworten · 2' });
		const zeile = teil.getByRole('listitem').filter({ hasText: 'Begräbnis · Jonas' });
		await expect.element(zeile.getByText('eingeteilt')).toBeVisible();
		await zeile.getByRole('button', { name: /^Geht nicht: Jonas/ }).click();
		const frage = dialog('Jonas kann doch nicht?');
		// Review Block 0: die Rückfrage ist klein (in der E2E nicht erreichbar, s. minis-dialoge).
		expect(frage.element().getAttribute('data-groesse')).toBe('klein');
		await frage.getByRole('button', { name: 'Abbrechen' }).click();
		await vi.waitFor(() =>
			expect(x.meldungen).toEqual([{ miniId: 'k-jonas', bestaetigt: true, eingeteilt: true }])
		);
		await zeile.getByRole('button', { name: /^Passt: Jonas/ }).click();
		expect(x.meldungen).toEqual([{ miniId: 'k-jonas', bestaetigt: true }]);
		expect(meldungen.liste.at(-1)!.text).toBe('Danke! Jonas ist dabei.');
		await expect.element(page.getByRole('region', { name: 'Bitte antworten · 1' })).toBeVisible();
		const danach = page.getByRole('region', { name: 'Danach' });
		await expect.element(danach.getByText('Jonas ist dabei')).toBeVisible();
	});

	it('Weitere Kinder: die Karte zeigt das Kind, das zuerst dran ist, die anderen eingeklappt', async () => {
		anmelden('eltern');
		demo.kinder.find((k) => k.id === 'k-lena')!.gruppen.push('minis');
		demo.dienstwochen.find((w) => w.id === 'dw-fremd')!.minis.push('k-lena');
		await render(Seite);
		const karte = page.getByRole('region', { name: '27. Dezember – 2. Jänner' });
		expect(ueberzeile()).toBe('Nächste Dienstwoche von Jonas');
		const weitere = karte.getByRole('button', { name: 'Weitere Kinder (1)' });
		await expect.element(weitere).toHaveAttribute('aria-expanded', 'false');
		await weitere.click();
		await expect
			.element(karte.getByRole('button', { name: /^3\.–9\. Jänner · Lena/ }))
			.toBeVisible();
	});

	it('mehrere eigene Minis: Name je Knopf', async () => {
		anmelden('eltern');
		demo.kinder.find((k) => k.id === 'k-lena')!.gruppen.push('minis');
		demo.dienstwochen[1].minis.push('k-lena');
		await render(Seite);
		await expect
			.element(page.getByRole('region', { name: '27. Dezember – 2. Jänner' }))
			.toBeVisible();
		expect(ueberzeile()).toBe('Nächste Dienstwoche von Jonas und Lena');
		expect(page.getByRole('button', { name: /^Lena kann nicht/ }).elements()).toHaveLength(2);
	});
});

describe('Anrede (W2)', () => {
	it('Jugendliche sprechen in ich/du', async () => {
		anmelden('jugend');
		await render(Seite);
		const naechste = page.getByRole('region', { name: '3.–9. Jänner' });
		await expect.element(naechste).toBeVisible();
		expect(ueberzeile()).toBe('Nächste Dienstwoche');
		await naechste
			.getByRole('button', { name: /^Ich kann nicht/ })
			.first()
			.click();
		const frage = dialog('Für diesen Gottesdienst abmelden?');
		await expect.element(frage).toBeVisible();
		expect(frage.element().textContent).toContain('Du meldest dich für');
		// D3: „Meine Abwesenheiten“ ist eine aufklappbare Zeile unter „Mehr“.
		await expect
			.element(page.getByRole('button', { name: /^Meine Abwesenheiten/ }))
			.toBeInTheDocument();
	});
});

describe('Meine Abwesenheiten', () => {
	it('Abwesenheit eintragen: der Dialog sagt vorher, wofür Ersatz gesucht wird', async () => {
		anmelden('eltern');
		await render(Seite);
		// P9f2b T0g: Chip in „Meine Minis“ öffnet den Dialog „Abwesenheiten von Jonas“ (mittel).
		const zeile = page.getByRole('button', { name: /^Abwesenheiten von Jonas/ });
		expect(zeile.element().textContent).toBe('Abwesenheit eintragen');
		await zeile.click();
		const liste = dialog('Abwesenheiten von Jonas');
		expect(liste.element().getAttribute('data-groesse')).toBe('mittel');
		await expect.element(liste.getByText('Noch keine Abwesenheit eingetragen.')).toBeVisible();
		await page.getByRole('button', { name: 'Abwesenheit eintragen', exact: true }).click();
		const d = dialog('Abwesenheit eintragen');
		await d.getByLabelText('Von').fill('2026-12-31');
		await d.getByLabelText('Bis').fill('2027-01-02');
		await expect.element(d.getByText(/Neujahr/)).toBeVisible();
		await d.getByRole('button', { name: 'Eintragen' }).click();
		expect(demo.zeitraeume).toMatchObject([
			{ miniId: 'k-jonas', von: '2026-12-31', bis: '2027-01-02' }
		]);
		expect(demo.vertretungen.filter((x) => x.automatisch).map((x) => x.gottesdienstId)).toEqual([
			'm-0101'
		]);
		await expect.element(liste.getByText(/31\. Dez\. bis .*2\. Jän\./)).toBeVisible();
		expect(zeile.element().textContent).toBe('1 Abwesenheit');
		// „Fertig“ schließt, es bleibt alles.
		await liste.getByRole('button', { name: 'Fertig' }).click();
		await expect.element(liste).not.toBeInTheDocument();
		expect(demo.zeitraeume).toHaveLength(1);
	});

	it('Nachtrag F2: bestätigter Extra-Dienst am Tag → Rückfrage „Jonas ist eingeteilt“; Abbrechen ändert nichts, Trotzdem eintragen gibt den Platz frei', async () => {
		anmelden('eltern');
		meldungen.liste = [];
		const x = demo.minisExtras.find((e) => e.terminId === 'x-start-begraebnis')!;
		x.meldungen = [{ miniId: 'k-jonas', bestaetigt: true }];
		const start = demo.termine.find((t) => t.id === 'x-start-begraebnis')!.start;
		const tag = start.slice(0, 10);
		await render(Seite);
		await page.getByRole('button', { name: /^Abwesenheiten von Jonas/ }).click();
		const eintragen = async () => {
			await page.getByRole('button', { name: 'Abwesenheit eintragen', exact: true }).click();
			const d = dialog('Abwesenheit eintragen');
			await d.getByLabelText('Von').fill(tag);
			await d.getByLabelText('Bis').fill(tag);
			await d.getByRole('button', { name: 'Eintragen' }).click();
			const frage = dialog('Jonas ist eingeteilt');
			await expect.element(frage).toBeVisible();
			await expect
				.element(frage.getByText(`${formatTag(start)} · Begräbnis · ${start.slice(11, 16)}`))
				.toBeVisible();
			await expect
				.element(
					frage.getByText(
						'Trägst du trotzdem ein, wird der Platz wieder frei und die Minis-Verantwortlichen bekommen Bescheid.'
					)
				)
				.toBeVisible();
			return frage;
		};
		// Abbrechen: kein Zeitraum, Bestätigung bleibt.
		await (await eintragen()).getByRole('button', { name: 'Abbrechen' }).click();
		await vi.waitFor(() => expect(demo.zeitraeume).toEqual([]));
		expect(x.meldungen).toEqual([{ miniId: 'k-jonas', bestaetigt: true }]);
		// Trotzdem eintragen.
		await (await eintragen()).getByRole('button', { name: 'Trotzdem eintragen' }).click();
		expect(x.meldungen).toEqual([]);
		expect(x.abgesprungen).toEqual(['k-jonas']);
		const toast = meldungen.liste.at(-1)!;
		expect(toast.text).toBe(
			'Eingetragen. Der Platz ist wieder frei, die Minis-Verantwortlichen bekommen Bescheid.'
		);
		toast.rueckgaengig!();
		expect(x.meldungen).toEqual([{ miniId: 'k-jonas', bestaetigt: true }]);
		expect(demo.zeitraeume).toEqual([]);
	});

	it('Zeitraum ohne betroffenen Extra-Dienst: keine Rückfrage (Nachtrag F2)', async () => {
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('button', { name: /^Abwesenheiten von Jonas/ }).click();
		await page.getByRole('button', { name: 'Abwesenheit eintragen', exact: true }).click();
		const d = dialog('Abwesenheit eintragen');
		await d.getByLabelText('Von').fill('2027-02-01');
		await d.getByLabelText('Bis').fill('2027-02-02');
		await d.getByRole('button', { name: 'Eintragen' }).click();
		expect(demo.zeitraeume).toHaveLength(1);
		expect(page.getByRole('dialog', { name: 'Jonas ist eingeteilt' }).elements()).toHaveLength(0);
	});

	it('ungültiger Zeitraum: Dialog bleibt offen mit Hinweis', async () => {
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('button', { name: /^Abwesenheiten von Jonas/ }).click();
		await page.getByRole('button', { name: 'Abwesenheit eintragen', exact: true }).click();
		const d = dialog('Abwesenheit eintragen');
		await d.getByRole('button', { name: 'Eintragen' }).click();
		await expect
			.element(d.getByRole('alert'))
			.toHaveTextContent('Bitte „von“ und „bis“ ausfüllen.');
		expect(demo.zeitraeume).toEqual([]);
	});

	it('löschen mit Rückfrage', async () => {
		anmelden('eltern');
		demo.zeitraeume = [{ id: 'z-1', miniId: 'k-jonas', von: '2027-02-01', bis: '2027-02-03' }];
		await render(Seite);
		await page.getByRole('button', { name: /^Abwesenheiten von Jonas/ }).click();
		await page.getByRole('button', { name: /^Abwesenheit .* löschen$/ }).click();
		await dialog('Abwesenheit löschen?').getByRole('button', { name: 'Löschen' }).click();
		expect(demo.zeitraeume).toEqual([]);
	});
});

describe('Meine Minis (P9f2b T0g)', () => {
	it('je Kind Name, Zahlen, ⋯-Menü und Chips; „Mehr“ gibt es nicht mehr', async () => {
		anmelden('eltern');
		await render(Seite);
		const teil = page.getByRole('region', { name: 'Meine Minis' });
		await expect.element(teil.getByRole('heading', { name: 'Jonas' })).toBeVisible();
		// Mindestens die Dienste aller Zeiten (Testwoche im Oktober).
		expect(teil.element().textContent).toMatch(/\d+ Dienste?/);
		expect(page.getByRole('region', { name: 'Mehr' }).elements()).toHaveLength(0);
		await expect
			.element(teil.getByRole('button', { name: /^Abwesenheiten von Jonas/ }))
			.toBeVisible();
		await expect.element(teil.getByRole('link', { name: 'Verlauf von Jonas' })).toBeVisible();
	});

	it('⋯-Menü „Abwesenheit eintragen“ öffnet direkt „Abwesenheit eintragen“', async () => {
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('button', { name: 'Weitere Aktionen: Jonas' }).click();
		await page.getByRole('button', { name: 'Abwesenheit eintragen', exact: true }).click();
		await expect.element(dialog('Abwesenheit eintragen')).toBeVisible();
		expect(page.getByRole('dialog', { name: 'Abwesenheiten von Jonas' }).elements()).toHaveLength(
			0
		);
	});

	it('Jugendliche: „Meine Abwesenheiten“, ohne Namen im Dialog', async () => {
		anmelden('jugend');
		await render(Seite);
		await page.getByRole('button', { name: /^Meine Abwesenheiten/ }).click();
		await expect.element(dialog('Meine Abwesenheiten')).toBeVisible();
		await expect
			.element(page.getByText('In diesen Zeiten wirst du nicht eingeteilt.', { exact: false }))
			.toBeVisible();
	});

	it('Zeitraum löschen aus dem Dialog fragt nach; Abbrechen lässt ihn stehen', async () => {
		anmelden('eltern');
		demo.zeitraeume = [{ id: 'z-1', miniId: 'k-jonas', von: '2027-02-01', bis: '2027-02-03' }];
		await render(Seite);
		const chip = page.getByRole('button', { name: /^Abwesenheiten von Jonas/ });
		expect(chip.element().textContent).toBe('1 Abwesenheit');
		await chip.click();
		await page.getByRole('button', { name: /^Abwesenheit .* löschen$/ }).click();
		await dialog('Abwesenheit löschen?').getByRole('button', { name: 'Abbrechen' }).click();
		await vi.waitFor(() => expect(demo.zeitraeume).toHaveLength(1));
	});
});

describe('Abschied (P9f2b §3)', () => {
	const heute = () => jetztLokal().slice(0, 10);

	it('Eltern: ⋯ „Hört auf“, melden mit Rückgängig, Stand und „Zurückziehen“', async () => {
		anmelden('eltern');
		meldungen.liste = [];
		await render(Seite);
		const teil = page.getByRole('region', { name: 'Meine Minis' });
		await teil.getByRole('button', { name: 'Weitere Aktionen: Jonas' }).click();
		await page.getByRole('button', { name: 'Hört auf' }).click();
		const d = dialog('Jonas hört auf');
		await d.getByLabelText(/^Grund/).fill('Schule');
		await d.getByRole('button', { name: 'Melden' }).click();
		await expect.element(d).not.toBeInTheDocument();
		expect(demo.minisAbschiede).toMatchObject([
			{ miniId: 'k-jonas', ab: heute(), grund: 'Schule', stand: 'offen' }
		]);
		expect(meldungen.liste.at(-1)!.text).toBe('Abschied gemeldet.');
		await expect
			.element(teil.getByText('Abschied gemeldet · wartet auf Bestätigung'))
			.toBeVisible();
		// Schon gemeldet: kein zweites „Hört auf“.
		await teil.getByRole('button', { name: 'Weitere Aktionen: Jonas' }).click();
		expect(page.getByRole('button', { name: 'Hört auf' }).elements()).toHaveLength(0);
		await userEvent.keyboard('{Escape}');
		await teil.getByRole('button', { name: 'Abschied von Jonas zurückziehen' }).click();
		expect(demo.minisAbschiede).toEqual([]);
		expect(meldungen.liste.at(-1)!.text).toBe('Zurückgezogen.');
		await expect
			.element(teil.getByText('Abschied gemeldet · wartet auf Bestätigung'))
			.not.toBeInTheDocument();
	});

	it('Abbrechen im Dialog ändert nichts', async () => {
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('button', { name: 'Weitere Aktionen: Jonas' }).click();
		await page.getByRole('button', { name: 'Hört auf' }).click();
		await dialog('Jonas hört auf').getByRole('button', { name: 'Abbrechen' }).click();
		await vi.waitFor(() => expect(demo.minisAbschiede).toEqual([]));
	});

	it('Eigenes Konto: „Ich höre auf“', async () => {
		anmelden('mitglied');
		await render(Seite);
		await page.getByRole('button', { name: 'Weitere Aktionen: Elias' }).click();
		await page.getByRole('button', { name: 'Ich höre auf' }).click();
		await expect.element(dialog('Ich höre auf')).toBeVisible();
	});

	it('Bestätigt mit Tag in der Zukunft: „Hört auf ab …“', async () => {
		anmelden('eltern');
		const ab = tagPlus(heute(), 14);
		demo.minisMerkmale = {
			...demo.minisMerkmale,
			'k-jonas': { gewand: '130', ausgeschieden: { am: ab, gemeldetVon: 'familie' } }
		};
		demo.minisAbschiede = [
			{
				id: 'a-1',
				miniId: 'k-jonas',
				ab,
				von: 'familie',
				gemeldetAm: `${heute()}T08:00`,
				stand: 'bestaetigt',
				entschiedenAm: `${heute()}T09:00`
			}
		];
		await render(Seite);
		const teil = page.getByRole('region', { name: 'Meine Minis' });
		await expect.element(teil.getByText(/^Hört auf ab \d+\. /)).toBeVisible();
		await expect.element(teil.getByRole('button', { name: /^Gewand von Jonas/ })).toBeVisible();
	});

	it('Ehemalig: Status „Ehemalige*r Mini · danke!“, kein Gewand, kein „Kann nicht“, kein „Hört auf“', async () => {
		anmelden('eltern');
		demo.minisMerkmale = {
			...demo.minisMerkmale,
			'k-jonas': { gewand: '130', ausgeschieden: { am: heute(), gemeldetVon: 'leitung' } }
		};
		demo.minisAbschiede = [
			{
				id: 'a-1',
				miniId: 'k-jonas',
				ab: heute(),
				von: 'leitung',
				gemeldetAm: `${heute()}T08:00`,
				stand: 'bestaetigt',
				entschiedenAm: `${heute()}T08:00`
			}
		];
		await render(Seite);
		const teil = page.getByRole('region', { name: 'Meine Minis' });
		await expect.element(teil.getByRole('heading', { name: 'Jonas' })).toBeVisible();
		await expect.element(teil.getByText('Ehemalige*r Mini · danke!')).toBeVisible();
		expect(teil.getByRole('button', { name: /^Gewand von Jonas/ }).elements()).toHaveLength(0);
		expect(teil.getByRole('button', { name: /^Abwesenheiten von Jonas/ }).elements()).toHaveLength(
			0
		);
		await expect.element(teil.getByRole('link', { name: 'Verlauf von Jonas' })).toBeVisible();
		await teil.getByRole('button', { name: 'Weitere Aktionen: Jonas' }).click();
		expect(page.getByRole('button', { name: 'Hört auf' }).elements()).toHaveLength(0);
		expect(
			page.getByRole('button', { name: 'Abwesenheit eintragen', exact: true }).elements()
		).toHaveLength(0);
		await expect.element(page.getByRole('button', { name: 'Urkunde drucken' })).toBeVisible();
	});
});

describe('Gewand und „Vor dem Dienst“ (P9f2b Block 1)', () => {
	/** Nächster Sonntag (Demo-Zeit): die Karte „Vor dem Dienst“ ist ab heute sichtbar. */
	const naechsteWoche = (minis: string[]): Dienstwoche => {
		const heute = lokalIso(demoJetzt()).slice(0, 10);
		const [j, m, t] = wochenBeginn(heute).split('-').map(Number);
		const d = new Date(j, m - 1, t + 7, 12);
		return {
			id: 'dw-test',
			beginn: lokalIso(d).slice(0, 10),
			minis,
			veroeffentlicht: true
		};
	};

	it('Eltern: Chip „Gewand 130“ öffnet den Dialog, melden mit Rückgängig, Chip „gemeldet“', async () => {
		anmelden('eltern');
		meldungen.liste = [];
		await render(Seite);
		const teil = page.getByRole('region', { name: 'Meine Minis' });
		const chip = teil.getByRole('button', { name: /^Gewand von Jonas/ });
		// K7: Größe bzw. Stand stehen auch im Namen des Chips.
		expect(chip.element().getAttribute('aria-label')).toBe('Gewand von Jonas: Gewand 130');
		expect(chip.element().textContent?.trim()).toBe('Gewand 130');
		await chip.click();
		const d = dialog('Gewand von Jonas');
		await expect.element(d.getByText('Gewand: 130')).toBeVisible();
		await d.getByRole('button', { name: /^Gewand wird zu klein/ }).click();
		await expect.element(d.getByText('Gewand zu klein gemeldet')).toBeVisible();
		const m = meldungen.liste.at(-1)!;
		expect(m.text).toBe('Gemeldet. Die Minis-Verantwortlichen schauen sich das an.');
		expect(m.rueckgaengig).toBeTypeOf('function');
		await d.getByRole('button', { name: 'Fertig' }).click();
		expect(chip.element().textContent?.trim()).toBe('Gewand · gemeldet');
		expect(chip.element().getAttribute('aria-label')).toBe('Gewand von Jonas: Gewand · gemeldet');
		expect(demo.minisGewandMeldungen).toHaveLength(1);
		m.rueckgaengig!();
		expect(demo.minisGewandMeldungen).toHaveLength(0);
	});

	it('Eigenes Konto (Elias): „Mein Dienst“, Chip „Mein Gewand“, Dialog „Dein Gewand“', async () => {
		anmelden('mitglied');
		await render(Seite);
		const teil = page.getByRole('region', { name: 'Mein Dienst' });
		const chip = teil.getByRole('button', { name: 'Mein Gewand: Gewand 140' });
		expect(chip.element().textContent?.trim()).toBe('Gewand 140');
		await chip.click();
		await expect.element(dialog('Dein Gewand')).toBeVisible();
	});

	it('Ohne Größe: „Gewand ?“', async () => {
		anmelden('jugend');
		await render(Seite);
		const chip = page.getByRole('button', { name: 'Mein Gewand: Gewand ?' });
		expect(chip.element().textContent?.trim()).toBe('Gewand ?');
	});

	it('Eigene Woche ab nächstem Sonntag: „Vor dem Dienst“ in der Dienstkarte mit Gewand und Oberminis', async () => {
		anmelden('eltern');
		demo.dienstwochen = [naechsteWoche(['k-jonas', 'k-elias', 'k-hannah'])];
		await render(Seite);
		const karte = page.getByRole('region', { name: 'Vor dem Dienst' });
		await expect.element(karte).toBeVisible();
		expect(karte.element().closest('.dienstkarte')).not.toBeNull();
		await expect
			.element(
				karte.getByText('Bitte 15 Minuten vor Beginn in der Sakristei sein.', { exact: false })
			)
			.toBeVisible();
		await expect.element(karte.getByText('Jonas · Gewand: 130')).toBeVisible();
		await expect.element(karte.getByText('Obermini: Elias und Hannah')).toBeVisible();
	});

	it('Vertretung in der laufenden fremden Woche: Karte zeigt trotzdem die eigene Woche (W1)', async () => {
		anmelden('mitglied');
		const eigene = naechsteWoche(['k-elias', 'k-hannah']);
		const [j, m, t] = eigene.beginn.split('-').map(Number);
		const diese = lokalIso(new Date(j, m - 1, t - 7, 12)).slice(0, 10);
		const gd = alleGottesdienste().find(
			(g) => g.start.slice(0, 10) >= diese && g.start.slice(0, 10) < eigene.beginn
		);
		expect(gd).toBeDefined();
		demo.dienstwochen = [
			{ id: 'dw-fremd', beginn: diese, minis: ['k-jonas'], veroeffentlicht: true },
			eigene
		];
		demo.vertretungen = [
			{
				id: 'v-test',
				dienstwocheId: 'dw-fremd',
				gottesdienstId: gd!.id,
				von: 'k-jonas',
				uebernimmt: 'k-elias',
				bestaetigt: true
			}
		];
		await render(Seite);
		const karte = page.getByRole('region', { name: 'Vor dem Dienst' });
		await expect.element(karte).toBeVisible();
		await expect.element(karte.getByText('Gewand: 140')).toBeVisible();
	});

	it('Ohne eigene Woche in den nächsten Tagen: keine Karte „Vor dem Dienst“', async () => {
		anmelden('eltern');
		await render(Seite);
		await expect.element(page.getByRole('heading', { name: 'Meine Minis' })).toBeVisible();
		expect(page.getByRole('region', { name: 'Vor dem Dienst' }).elements()).toHaveLength(0);
	});
});

describe('Plan', () => {
	it('Katalog: aktuelle Ausgabe offen, eigene Wochen markiert, Weihnachten für alle (P9c)', async () => {
		anmelden('eltern');
		demoZuruecksetzen();
		anmelden('eltern');
		await render(Seite);
		await reiter('Plan').click();
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Advent & Weihnachten' }))
			.toBeVisible();
		// Seit 6.12. wie bei der Leitung: Kopfband und Zeitleiste, ohne „Noch zu besetzen“.
		await expect.element(page.getByRole('tablist')).not.toBeInTheDocument();
		expect(document.querySelector('.kopfband-karte .leiste')).not.toBeNull();
		expect(document.querySelector('.wochen.zeitleiste')).not.toBeNull();
		expect(document.querySelector('.zu-besetzen')).toBeNull();
		const zeilen = document.querySelectorAll('.heft .woche');
		expect(zeilen).toHaveLength(13);
		const eigene = document.querySelectorAll('.heft .woche.eigene');
		expect(eigene.length).toBeGreaterThan(0);
		expect(eigene[0].textContent).toContain('eure Dienstwoche');
		const heft = document.querySelector('.heft')!.textContent!;
		expect(heft).toContain('Wir bitten ALLE Minis zu ministrieren.');
		expect(heft).toMatch(/Allerseelen/);
		// Gleiche Vornamen mit Nachnamen-Initial, „+“ für Minis in Vorbereitung.
		expect(heft).toContain('Laura W.');
		// P9f2c: Obermini → Minis → Neulinge, je alphabetisch.
		expect(heft).toContain(
			'Hannah (Obermini), Marie, Moritz, Simon, Theo +' + String.fromCharCode(0xa0) + 'Rafael'
		);
		// Vorlesetexte behalten ihr trennendes Leerzeichen (Svelte kürzt Rand-Leerraum).
		const vorlesen = [...document.querySelectorAll('.heft .vorlesen')].map((e) => e.textContent);
		expect(vorlesen).toContain(', ');
		expect(vorlesen).toContain(' (Obermini)');
		expect(vorlesen).toContain(' (eure Dienstwoche)');
		expect(heft).toContain('Elias (Obermini)');
		// Das Archiv zeigt die vergangenen Ausgaben (eigene Liste neben dem Titel).
		await page.getByRole('button', { name: /^Archiv/ }).click();
		await page
			.getByRole('option', { name: /Zeit im Jahreskreis/ })
			.first()
			.click();
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Zeit im Jahreskreis' }))
			.toBeVisible();
	});

	it('Drucken: ⋯ → „Drucken oder als PDF“ ruft den Druck auf, gedruckt wird die gewählte Ausgabe mit Titel und Gruß', async () => {
		anmelden('eltern');
		demoZuruecksetzen();
		anmelden('eltern');
		let gedruckt = 0;
		const original = window.print;
		window.print = () => void gedruckt++;
		try {
			await render(Seite);
			await reiter('Plan').click();
			// P9c2: im ⋯ der Bedienzeile; direkt klicken (ohne tokens.css teils außer Bild).
			await page.getByRole('button', { name: /^Weitere Aktionen/ }).click();
			const drucken = page.getByRole('menuitem', { name: 'Drucken oder als PDF' });
			await expect.element(drucken).toBeInTheDocument();
			(drucken.element() as HTMLButtonElement).click();
			expect(gedruckt).toBe(1);
		} finally {
			window.print = original;
		}
		const druck = () => document.querySelector('.minis-druck')!;
		// Am Bildschirm versteckt.
		expect(getComputedStyle(druck()).display).toBe('none');
		expect(druck().querySelectorAll('tbody tr')).toHaveLength(13);
		expect(druck().querySelector('h1')!.textContent).toBe('Advent & Weihnachten');
		expect(druck().textContent).toContain('Minis-Plan 11.10.2026–9.1.2027');
		expect(druck().textContent).toContain('Probe für die Christmette');
		expect(druck().textContent).toContain('Wir bitten ALLE Minis zu ministrieren.');
		expect(druck().textContent).toContain('Minis in Vorbereitung:');
		// Eine Archiv-Ausgabe gewählt: die wird gedruckt.
		await page.getByRole('button', { name: /^Archiv/ }).click();
		await page
			.getByRole('option', { name: /Zeit im Jahreskreis/ })
			.first()
			.click();
		await expect.poll(() => druck().querySelector('h1')?.textContent).toBe('Zeit im Jahreskreis');
		expect(druck().querySelectorAll('tbody tr')).toHaveLength(14);
	});

	it('am Handy ohne seitliches Scrollen', async () => {
		await page.viewport(390, 800);
		try {
			anmelden('eltern');
			demoZuruecksetzen();
			anmelden('eltern');
			await render(Seite);
			await reiter('Plan').click();
			await expect
				.element(page.getByRole('heading', { level: 2, name: 'Advent & Weihnachten' }))
				.toBeVisible();
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
		} finally {
			await page.viewport(1280, 800);
		}
	});
});

describe('Vertretung', () => {
	it('offene Vertretung fremder Minis übernehmen, mit Bestätigung; danach unter „Übernahmen von Jonas“', async () => {
		anmelden('eltern');
		await render(Seite);
		// P9f2a: „Gesucht“ zählt die Vertretung und die Extra-Dienste, für die sich
		// Jonas melden kann (Begräbnis und Hochzeit der Startdaten).
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (3)');
		await reiter(/^Gesucht/).click();
		await expect.element(page.getByText('Marie kann nicht')).toBeVisible();
		await page.getByRole('button', { name: /^Jonas übernimmt: / }).click();
		await dialog('Vertretung übernehmen?').getByRole('button', { name: 'Übernehmen' }).click();
		expect(v('v-marie')?.uebernimmt).toBe('k-jonas');
		const uebernahmen = page.getByRole('heading', { name: 'Übernahmen von Jonas' });
		await expect.element(uebernahmen).toBeVisible();
		await expect.element(page.getByText(/Jonas übernimmt, wartet auf Bestätigung/)).toBeVisible();
		await page.getByRole('button', { name: /zurückziehen$/ }).click();
		expect(v('v-marie')?.uebernimmt).toBeUndefined();
	});

	it('Karte je Gottesdienst wie die Extra-Karten: Datumsmarke, Glocke, Status, Knopf unten (6.12.)', async () => {
		anmelden('eltern');
		await render(Seite);
		await reiter(/^Gesucht/).click();
		await expect.element(page.getByText('Marie kann nicht')).toBeVisible();
		const karte = [...document.querySelectorAll<HTMLElement>('.vertretung-karte')].find((k) =>
			k.textContent?.includes('Marie kann nicht')
		)!;
		expect(karte.querySelector('.datumsmarke')).not.toBeNull();
		expect(karte.querySelector('img.glocke')).not.toBeNull();
		expect(karte.querySelector('.stand')?.textContent).toContain('Vertretung gesucht');
		// Redesign „Gesucht“: derselbe gefüllte Knopf wie bei den Extra-Diensten, unten hinter der Linie.
		const knopf = page.getByRole('button', { name: /^Jonas übernimmt: / });
		expect(knopf.element().classList.contains('haupt')).toBe(true);
		expect(knopf.element().closest('.fuss')).not.toBeNull();
		demo.vertretungen = [];
		demo.minisExtras = [];
		await expect.element(page.getByText('Gerade wird niemand gesucht')).toBeVisible();
		expect(document.querySelector('.leer img')!.getAttribute('src')).toContain(
			'kalender-erledigt.svg'
		);
	});

	it('eigene Abmeldungen stehen nicht zum Übernehmen da', async () => {
		anmelden('jugend');
		demo.vertretungen.push({
			id: 'v-sophie',
			dienstwocheId: 'dw-fremd',
			gottesdienstId: 'm-0106',
			von: 'k-sophie',
			bestaetigt: false
		});
		demo.minisExtras = []; // P9f2a: nur die Vertretungen zählen hier
		await render(Seite);
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (1)');
	});

	it('Leitung ohne eigene Minis: Plan und Vertretung ohne Knöpfe', async () => {
		anmelden('minis');
		await render(Seite);
		expect(page.getByRole('radio', { name: 'Meine Wochen' }).elements()).toHaveLength(0);
		await expect.element(reiter('Plan')).toBeChecked();
		await reiter(/^Gesucht/).click();
		await expect.element(page.getByText('Marie kann nicht')).toBeVisible();
		expect(page.getByRole('button', { name: /übernehm/ }).elements()).toHaveLength(0);
	});
});

describe('P9f2a: Extra-Dienste im Reiter „Gesucht“', () => {
	const extra = (id: string) => demo.minisExtras.find((x) => x.terminId === id)!;
	const texte = () => meldungen.liste.map((m) => m.text);

	it('Eltern: Begräbnis mit Notiz und Glocke, „Ich kann: Jonas“ meldet, Zurückziehen nimmt es zurück', async () => {
		anmelden('eltern');
		meldungen.liste = [];
		await render(Seite);
		await reiter(/^Gesucht/).click();
		const karte = page.getByRole('group', { name: 'Begräbnis' });
		await expect.element(karte).toBeVisible();
		// Review I1: eine Liste nach Beginn, keine eigene Überschrift für Extra-Dienste.
		expect(page.getByRole('heading', { name: 'Extra-Dienste' }).elements()).toHaveLength(0);
		const liste = document.querySelector('.vertretung .liste')!.textContent!;
		expect(liste.indexOf('Begräbnis')).toBeLessThan(liste.indexOf('Pfarrgottesdienst'));
		expect(liste.indexOf('Pfarrgottesdienst')).toBeGreaterThan(-1);
		await expect.element(karte.getByText('noch 2 von 2 gesucht')).toBeVisible();
		await expect.element(karte.getByText('Bitte 13:45 in der Sakristei.')).toBeVisible();
		expect(karte.element().querySelector('img[src*="altarglocke"]')).not.toBeNull();

		await karte.getByRole('button', { name: /^Ich kann: Jonas/ }).click();
		expect(extra('x-start-begraebnis').meldungen).toEqual([
			{ miniId: 'k-jonas', bestaetigt: false }
		]);
		expect(texte()).toContain('Gemeldet. Die Minis-Verantwortlichen bestätigen.');
		await expect.element(karte.getByText('wartet auf Bestätigung')).toBeVisible();
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (2)');

		await karte.getByRole('button', { name: /^Zurückziehen/ }).click();
		expect(extra('x-start-begraebnis').meldungen).toEqual([]);
		expect(texte()).toContain('Zurückgezogen.');
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (3)');
	});

	it('keine fremden Namen: die Hochzeit zeigt nur den Stand', async () => {
		anmelden('eltern');
		await render(Seite);
		await reiter(/^Gesucht/).click();
		const karte = page.getByRole('group', { name: 'Hochzeit' });
		await expect.element(karte.getByText('noch 1 von 2 gesucht')).toBeVisible();
		expect(karte.element().textContent).not.toContain('Hannah');
	});

	it('Zeitraum „kann nicht“ am Tag: Karte bleibt mit „Jonas ist an dem Tag abwesend“, zählt nicht', async () => {
		anmelden('eltern');
		const tag = demo.termine.find((t) => t.id === 'x-start-begraebnis')!.start.slice(0, 10);
		demo.zeitraeume = [{ id: 'z-tag', miniId: 'k-jonas', von: tag, bis: tag }];
		await render(Seite);
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (2)');
		await reiter(/^Gesucht/).click();
		const karte = page.getByRole('group', { name: 'Begräbnis' });
		await expect.element(karte.getByText('Jonas ist an dem Tag abwesend')).toBeVisible();
		expect(karte.getByRole('button').elements()).toHaveLength(0);
	});

	it('gemeldet, inzwischen von anderen besetzt: „Schon besetzt“, bleibt sichtbar, zählt nicht', async () => {
		anmelden('eltern');
		extra('x-start-begraebnis').meldungen = [
			{ miniId: 'k-marie', bestaetigt: true },
			{ miniId: 'k-hannah', bestaetigt: true },
			{ miniId: 'k-jonas', bestaetigt: false }
		];
		await render(Seite);
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (2)');
		await reiter(/^Gesucht/).click();
		const karte = page.getByRole('group', { name: 'Begräbnis' });
		await expect.element(karte.getByText('Schon besetzt')).toBeVisible();
		await expect.element(karte.getByRole('button', { name: /^Zurückziehen/ })).toBeVisible();
		expect(karte.element().textContent).not.toMatch(/Marie|Hannah/);
	});

	it('besetzt ohne eigenes Kind bleibt mit „Alle Plätze sind vergeben …“ (F5); mit eigenem bestätigtem Kind „Jonas ist dabei“, ohne Bild', async () => {
		anmelden('eltern');
		extra('x-start-hochzeit').gesucht = 1;
		extra('x-start-begraebnis').meldungen = [
			{ miniId: 'k-jonas', bestaetigt: true },
			{ miniId: 'k-marie', bestaetigt: true }
		];
		await render(Seite);
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (1)');
		await reiter(/^Gesucht/).click();
		const karte = page.getByRole('group', { name: 'Begräbnis' });
		await expect.element(karte.getByText('Jonas ist dabei')).toBeVisible();
		await expect.element(karte.getByText('besetzt', { exact: true })).toBeVisible();
		expect(karte.element().querySelector('img')).toBeNull();
		expect(karte.element().textContent).not.toContain('Marie');
		// Nachtrag F5: Die besetzte Hochzeit bleibt sichtbar, ohne Knopf, zählt nicht.
		const hochzeit = page.getByRole('group', { name: 'Hochzeit' });
		await expect
			.element(
				hochzeit.getByText('Alle Plätze sind vergeben – wer mag, darf trotzdem gern dabei sein.')
			)
			.toBeVisible();
		expect(hochzeit.getByRole('button').elements()).toHaveLength(0);
		expect(hochzeit.element().querySelector('img')).toBeNull();
	});

	it('abgelehnt (Nachtrag F5): „Jonas: diesmal nicht nötig, danke!“, kein „Ich kann“, zählt nicht', async () => {
		anmelden('eltern');
		extra('x-start-begraebnis').meldungen = [
			{ miniId: 'k-jonas', bestaetigt: false, abgelehnt: true }
		];
		await render(Seite);
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (2)');
		await reiter(/^Gesucht/).click();
		const karte = page.getByRole('group', { name: 'Begräbnis' });
		await expect.element(karte.getByText('Jonas: diesmal nicht nötig, danke!')).toBeVisible();
		expect(karte.getByRole('button').elements()).toHaveLength(0);
	});

	it('eingeteilt (Nachtrag F7): „Passt“ dankt, „Geht nicht“ gibt den Platz frei, beides mit Rückgängig', async () => {
		anmelden('eltern');
		meldungen.liste = [];
		const x = extra('x-start-begraebnis');
		x.meldungen = [{ miniId: 'k-jonas', bestaetigt: true, eingeteilt: true }];
		await render(Seite);
		await reiter(/^Gesucht/).click();
		const karte = page.getByRole('group', { name: 'Begräbnis' });
		await expect
			.element(karte.getByText('Jonas: eingeteilt von den Minis-Verantwortlichen'))
			.toBeVisible();
		await karte.getByRole('button', { name: /^Passt: Jonas/ }).click();
		expect(x.meldungen).toEqual([{ miniId: 'k-jonas', bestaetigt: true }]);
		expect(texte().at(-1)).toBe('Danke! Jonas ist dabei.');
		await expect.element(karte.getByText('Jonas ist dabei')).toBeVisible();
		meldungen.liste.at(-1)!.rueckgaengig!();
		// „Geht nicht“ fragt nach (User-Wunsch 20.11.); Abbrechen ändert nichts.
		await karte.getByRole('button', { name: /^Geht nicht: Jonas/ }).click();
		const frage = dialog('Jonas kann doch nicht?');
		await expect
			.element(
				frage.getByText(
					'Der Platz wird wieder frei und die Minis-Verantwortlichen bekommen Bescheid.'
				)
			)
			.toBeVisible();
		await frage.getByRole('button', { name: 'Abbrechen' }).click();
		await vi.waitFor(() =>
			expect(x.meldungen).toEqual([{ miniId: 'k-jonas', bestaetigt: true, eingeteilt: true }])
		);
		await karte.getByRole('button', { name: /^Geht nicht: Jonas/ }).click();
		await frage.getByRole('button', { name: 'Absagen' }).click();
		expect(x.meldungen).toEqual([]);
		expect(x.abgesprungen).toEqual(['k-jonas']);
		expect(texte().at(-1)).toBe('Abgesagt, die Minis-Verantwortlichen bekommen Bescheid.');
		meldungen.liste.at(-1)!.rueckgaengig!();
		expect(x.meldungen).toEqual([{ miniId: 'k-jonas', bestaetigt: true, eingeteilt: true }]);
	});

	it('Review W2: „Geht nicht“, inzwischen nicht mehr eingeteilt → „Das war nicht möglich.“ statt Stille', async () => {
		anmelden('eltern');
		meldungen.liste = [];
		const x = extra('x-start-begraebnis');
		x.meldungen = [{ miniId: 'k-jonas', bestaetigt: true, eingeteilt: true }];
		await render(Seite);
		await reiter(/^Gesucht/).click();
		const karte = page.getByRole('group', { name: 'Begräbnis' });
		await karte.getByRole('button', { name: /^Geht nicht: Jonas/ }).click();
		const frage = dialog('Jonas kann doch nicht?');
		await expect.element(frage).toBeVisible();
		// Während der Dialog offen ist, hat sich die Einteilung geändert.
		delete x.meldungen[0].eingeteilt;
		await frage.getByRole('button', { name: 'Absagen' }).click();
		expect(x.meldungen).toEqual([{ miniId: 'k-jonas', bestaetigt: true }]);
		expect(texte().at(-1)).toBe('Das war nicht möglich.');
	});

	it('Review K6: nach „Ich kann“ steht der Fokus auf der Karte, nicht auf body', async () => {
		anmelden('eltern');
		await render(Seite);
		await reiter(/^Gesucht/).click();
		const knopf = page.getByRole('button', { name: /^Ich kann: Jonas \(Begräbnis/ });
		(knopf.element() as HTMLElement).focus();
		await knopf.click();
		await expect.poll(() => document.activeElement?.id).toBe('extra-x-start-begraebnis');
	});

	it('abgesagt mit eigener Meldung: Karte bleibt mit „abgesagt“, ohne Knöpfe, zählt nicht (Gesamt-Review I1)', async () => {
		anmelden('eltern');
		extra('x-start-begraebnis').meldungen = [{ miniId: 'k-jonas', bestaetigt: false }];
		demo.abgesagt.push('x-start-begraebnis', 'x-start-hochzeit');
		await render(Seite);
		// Nur noch die Vertretung zählt.
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (1)');
		await reiter(/^Gesucht/).click();
		const karte = page.getByRole('group', { name: 'Begräbnis' });
		await expect.element(karte.getByText('abgesagt', { exact: true })).toBeVisible();
		expect(karte.getByRole('button').elements()).toHaveLength(0);
		expect(karte.element().querySelector('img')).toBeNull();
		// Ohne eigene Meldung: weg.
		expect(page.getByRole('group', { name: 'Hochzeit' }).elements()).toHaveLength(0);
	});

	it('Leitung ohne eigene Minis: keine Extra-Karten, nur die Vertretung zählt', async () => {
		anmelden('minis');
		await render(Seite);
		await expect.element(reiter(/^Gesucht/)).toHaveAccessibleName('Gesucht (1)');
		await reiter(/^Gesucht/).click();
		await expect.element(page.getByText('Marie kann nicht')).toBeVisible();
		expect(page.getByRole('group', { name: 'Begräbnis' }).elements()).toHaveLength(0);
		expect(page.getByRole('group', { name: 'Hochzeit' }).elements()).toHaveLength(0);
	});
});

describe('P9f2a: Proben, bestätigte Extras und Kalender', () => {
	const extra = (id: string) => demo.minisExtras.find((x) => x.terminId === id)!;

	// P9f2b §0b.3: statt „Proben & Mini-Stunden“ in „Bitte antworten“, beantwortet unter „Danach“.
	it('Elias antwortet in „Bitte antworten“; die Zeile geht, die Probe steht unter „Danach“', async () => {
		anmelden('mitglied');
		meldungen.liste = [];
		await render(Seite);
		expect(page.getByRole('region', { name: 'Proben & Mini-Stunden' }).elements()).toHaveLength(0);
		const teil = page.getByRole('region', { name: 'Bitte antworten · 2' });
		await expect.element(teil.getByText('Minis-Probe', { exact: true })).toBeVisible();
		await expect.element(teil.getByText('Mini-Stunde', { exact: true })).toBeVisible();
		const gruppe = teil.getByRole('group', { name: 'Elias: kommt zur Probe?' });
		await gruppe.getByRole('button', { name: 'Kommt', exact: true }).click();
		expect(meldungen.liste.map((m) => m.text)).toContain('Danke für die Antwort.');
		expect(demo.minisProbenAntworten).toContainEqual({
			terminId: 'p-start-probe',
			miniId: 'k-elias',
			kommt: true
		});
		await expect.element(page.getByRole('region', { name: 'Bitte antworten · 1' })).toBeVisible();
		const danach = page.getByRole('region', { name: 'Danach' });
		const zeile = danach.getByRole('listitem').filter({ hasText: 'Minis-Probe' });
		await expect.element(zeile.getByText('Du kommst')).toBeVisible();
		// „Kommt nicht“ nimmt die Mini-Stunde aus „Bitte antworten“; sie steht mit „Du kommst nicht“ unter „Danach“ (Review K2).
		await page
			.getByRole('group', { name: 'Elias: kommt zur Mini-Stunde?' })
			.getByRole('button', { name: 'Kommt nicht' })
			.click();
		await expect
			.poll(() => page.getByRole('region', { name: /^Bitte antworten/ }).elements().length)
			.toBe(0);
		await expect
			.element(
				danach
					.getByRole('listitem')
					.filter({ hasText: 'Mini-Stunde' })
					.getByText('Du kommst nicht', { exact: true })
			)
			.toBeVisible();
	});

	it('bestätigter Extra-Dienst steht zeitlich einsortiert unter „Danach“', async () => {
		anmelden('eltern');
		extra('x-start-begraebnis').meldungen = [{ miniId: 'k-jonas', bestaetigt: true }];
		await render(Seite);
		const danach = page.getByRole('region', { name: 'Danach' });
		await expect.element(danach.getByText('Begräbnis')).toBeVisible();
		await expect.element(danach.getByText('Jonas ist dabei')).toBeVisible();
		// Vor der Woche für alle im Jänner, ohne fremde Namen.
		const text = danach.element().textContent!;
		expect(text.indexOf('Begräbnis')).toBeLessThan(text.indexOf('Woche für alle'));
		expect(text).not.toContain('Hochzeit');
	});

	it('bestätigt, dann abgesagt: unter „Danach“ mit „abgesagt“, nicht in der .ics (Gesamt-Review I1)', async () => {
		anmelden('eltern');
		extra('x-start-begraebnis').meldungen = [{ miniId: 'k-jonas', bestaetigt: true }];
		demo.abgesagt.push('x-start-begraebnis');
		const blobs: Blob[] = [];
		const url = vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
			blobs.push(b as Blob);
			return 'blob:test';
		});
		const klick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
		try {
			await render(Seite);
			const danach = page.getByRole('region', { name: 'Danach' });
			const zeile = danach.getByRole('listitem').filter({ hasText: 'Begräbnis' });
			await expect.element(zeile.getByText('abgesagt', { exact: true })).toBeVisible();
			expect(zeile.element().textContent).not.toContain('dabei');
			const buehne = page.getByRole('region', { name: '27. Dezember – 2. Jänner' });
			await buehne.getByRole('button', { name: 'In meinen Kalender' }).click();
			expect(await blobs[0].text()).not.toContain('Begräbnis');
		} finally {
			url.mockRestore();
			klick.mockRestore();
		}
	});

	it('.ics: eigene Dienste, bestätigte Extras und nicht abgesagte Proben', async () => {
		anmelden('eltern');
		extra('x-start-begraebnis').meldungen = [{ miniId: 'k-jonas', bestaetigt: true }];
		demo.abgesagt.push('p-start-stunde');
		const blobs: Blob[] = [];
		const url = vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
			blobs.push(b as Blob);
			return 'blob:test';
		});
		const klick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
		try {
			await render(Seite);
			const buehne = page.getByRole('region', { name: '27. Dezember – 2. Jänner' });
			await buehne.getByRole('button', { name: 'In meinen Kalender' }).click();
			expect(blobs).toHaveLength(1);
			const text = await blobs[0].text();
			expect(text).toContain('SUMMARY:Ministrieren: Pfarrgottesdienst');
			expect(text).toContain('SUMMARY:Ministrieren: Begräbnis');
			// Proben ohne „Ministrieren:“ (Review M3), die abgesagte Mini-Stunde fehlt.
			expect(text).toContain('SUMMARY:Minis-Probe');
			expect(text).not.toContain('Ministrieren: Minis-Probe');
			expect(text).not.toContain('Mini-Stunde');
			expect(text).not.toContain('Hochzeit');

			// Review M2/I4: Sagen alle eigenen Kinder ab, fehlt die Probe; die Mini-Stunde
			// kommt mit ihrem Ende (16:00–17:30).
			demo.abgesagt = demo.abgesagt.filter((id) => id !== 'p-start-stunde');
			demo.minisProbenAntworten = demo.minisProbenAntworten.map((a) =>
				a.terminId === 'p-start-probe' && a.miniId === 'k-jonas' ? { ...a, kommt: false } : a
			);
			const stunde = demo.termine.find((t) => t.id === 'p-start-stunde')!;
			await buehne.getByRole('button', { name: 'In meinen Kalender' }).click();
			expect(blobs).toHaveLength(2);
			const zweite = await blobs[1].text();
			expect(zweite).not.toContain('Minis-Probe');
			expect(zweite).toContain('SUMMARY:Mini-Stunde');
			expect(zweite).toContain(`DTEND;TZID=Europe/Vienna:${stunde.ende!.replace(/[-:]/g, '')}00`);
		} finally {
			url.mockRestore();
			klick.mockRestore();
		}
	});
});

describe('Texte', () => {
	it('Glossar im ⓘ und nirgends „wird protokolliert“', async () => {
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('button', { name: 'Was heißt „Minis“?' }).click();
		const glossar = page.getByRole('dialog', { name: 'Minis' });
		for (const begriff of [
			'Dienstwoche',
			'Team',
			'Obermini',
			'Minis in Vorbereitung',
			'Vertretung'
		])
			await expect.element(glossar.getByText(begriff, { exact: true })).toBeVisible();
		expect(document.body.textContent).not.toMatch(/protokolliert/i);
	});
});

describe('P9e: Dienst-Karte und Kalender', () => {
	it('Woche für alle zählt als nächste Woche und zeigt den Abstand', async () => {
		anmelden('eltern');
		demo.dienstwochen = [
			{
				id: 'dw-alle2',
				beginn: '2026-12-20',
				minis: [],
				veroeffentlicht: true,
				alle: true
			}
		];
		await render(Seite);
		const karte = page.getByRole('region', { name: '20.–26. Dezember' });
		await expect.element(karte).toBeVisible();
		expect(ueberzeile()).toBe('Nächste Dienstwoche');
		expect(karte.element().textContent).toMatch(/in \d+ Tagen|ab morgen/);
		expect(karte.element().textContent).toContain('Woche für alle');
	});

	it('läuft die eigene Woche, steht „Diese Woche ist Jonas dran“ hervorgehoben', async () => {
		anmelden('eltern');
		const beginn = wochenBeginn(lokalIso(demoJetzt()).slice(0, 10));
		demo.dienstwochen = [{ id: 'dw-jetzt', beginn, minis: ['k-jonas'], veroeffentlicht: true }];
		// Ein Gottesdienst am Samstag dieser Woche um 23:59 ist an jedem Tag der Woche kommend.
		const samstag = new Date(`${beginn}T12:00`);
		samstag.setDate(samstag.getDate() + 6);
		const tag = lokalIso(samstag).slice(0, 10);
		demo.termine = [
			...demo.termine.filter((t) => !t.gottesdienst),
			{
				...demo.termine.find((t) => t.gottesdienst)!,
				id: 'm-test',
				start: `${tag}T23:59`,
				titel: 'Testmesse'
			}
		];
		await render(Seite);
		// D3: Titel ist der nächste Gottesdienst („heute 23:59“, „morgen 23:59“ oder „Sa., … · 23:59“).
		const karte = page.getByRole('region', { name: /23:59$/ });
		await expect.element(karte).toBeVisible();
		expect(ueberzeile()).toBe('Diese Woche ist Jonas dran');
		expect(karte.element().classList.contains('hervor')).toBe(true);
		expect(karte.element().textContent).toContain('Testmesse');
		await expect.element(karte.getByRole('button', { name: /Jonas kann nicht/ })).toBeVisible();
	});

	it('„In meinen Kalender“ nur mit kommenden eigenen Diensten, mit Hinweis im ⓘ', async () => {
		anmelden('eltern');
		await render(Seite);
		// D3: Icon-Knopf in der Knopfzeile der Bühne, der Hinweis steht im ⓘ daneben.
		const buehne = page.getByRole('region', { name: '27. Dezember – 2. Jänner' });
		await expect.element(buehne.getByRole('button', { name: 'In meinen Kalender' })).toBeVisible();
		await buehne.getByRole('button', { name: 'Was heißt „Kalender-Datei“?' }).click();
		await expect
			.element(
				page
					.getByRole('dialog', { name: 'Kalender-Datei' })
					.getByText('Der Kalender aktualisiert sich nicht von selbst.', { exact: false })
			)
			.toBeVisible();
	});

	it('ohne kommende Dienste kein Kalender-Knopf', async () => {
		anmelden('eltern');
		demo.dienstwochen = [
			{
				id: 'dw-alt',
				beginn: '2026-10-11',
				minis: ['k-jonas'],
				veroeffentlicht: true
			}
		];
		// P9f2a: auch keine Proben (sonst kommen sie in die Kalender-Datei).
		demo.abgesagt.push('p-start-probe', 'p-start-stunde');
		await render(Seite);
		expect(page.getByRole('button', { name: 'In meinen Kalender' }).elements()).toHaveLength(0);
	});
});

describe('P9f2a: Kalender-Knopf ohne Dienstwoche (Review Block B M5)', () => {
	it('Leer-Zweig mit Proben: „In meinen Kalender“ neben „Zum Plan“', async () => {
		anmelden('eltern');
		demo.dienstwochen = demo.dienstwochen.filter((w) => w.id === 'dw-alt');
		await render(Seite);
		await expect.element(page.getByText('Gerade keine Dienstwoche')).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'In meinen Kalender' })).toBeVisible();
	});
});

describe('P9f1: Obermini hakt ab', () => {
	/** Ein Gottesdienst gestern um 9:30 in einer veröffentlichten Woche von Elias’ Team. */
	function gestern(minis: string[]) {
		const tag = new Date(demoJetzt());
		tag.setDate(tag.getDate() - 1);
		const start = `${lokalIso(tag).slice(0, 10)}T09:30`;
		const beginn = wochenBeginn(start.slice(0, 10));
		demo.dienstwochen = [{ id: 'dw-gestern', beginn, minis, veroeffentlicht: true }];
		demo.termine = [
			...demo.termine.filter((t) => !t.gottesdienst),
			{
				...demo.termine.find((t) => t.gottesdienst)!,
				id: 'm-gestern',
				start,
				titel: 'Testmesse'
			}
		];
		demo.minisAnwesenheit = [];
	}

	it('Elias (Obermini) hakt seinen Gottesdienst ab und sieht „Danke, eingetragen“', async () => {
		anmelden('mitglied');
		gestern(['k-elias', 'k-theo', 'k-marie']);
		await render(Seite);
		const knopf = page.getByRole('button', { name: 'Wer war da? Abhaken' });
		await expect.element(knopf).toBeVisible();
		await knopf.click();

		const d = page.getByRole('dialog', { name: /^Wer war da\? · / });
		await expect.element(d).toBeVisible();
		// Nur die Minis dieses Gottesdienstes, keine weiteren und keine Zahlen.
		expect(d.getByRole('button', { name: /, nicht da$/ }).elements()).toHaveLength(3);
		expect(d.getByRole('button', { name: 'Jemand anderer war auch da' }).elements()).toHaveLength(
			0
		);
		await d.getByRole('button', { name: /^Elias, nicht da$/ }).click();
		await d.getByRole('button', { name: /^Theo, nicht da$/ }).click();
		await expect.element(d.getByText('2 von 3 da')).toBeVisible();
		await d.getByRole('button', { name: 'Speichern' }).click();

		await expect.element(page.getByText('Danke, eingetragen')).toBeVisible();
		expect(page.getByRole('button', { name: 'Wer war da? Abhaken' }).elements()).toHaveLength(0);
		expect(demo.minisAnwesenheit).toMatchObject([
			{ gottesdienstId: 'm-gestern', da: ['k-elias', 'k-theo'], erfasstVon: 'obermini' }
		]);
	});

	it('ohne Obermini (Familie Berger) und nach einer Erfassung kein Knopf', async () => {
		anmelden('eltern');
		gestern(['k-jonas', 'k-theo']);
		await render(Seite);
		await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(page.getByRole('button', { name: 'Wer war da? Abhaken' }).elements()).toHaveLength(0);
	});

	it('schon erfasst: Elias sieht keinen Knopf mehr', async () => {
		anmelden('mitglied');
		gestern(['k-elias', 'k-theo']);
		demo.minisAnwesenheit = [
			{
				gottesdienstId: 'm-gestern',
				dienstwocheId: 'dw-gestern',
				da: ['k-theo'],
				erfasstVon: 'leitung',
				erfasstAm: new Date().toISOString()
			}
		];
		await render(Seite);
		await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(page.getByRole('button', { name: 'Wer war da? Abhaken' }).elements()).toHaveLength(0);
		expect(page.getByText('Danke, eingetragen').elements()).toHaveLength(0);
	});
});

describe('Review-Fixes Block 0 (Familie)', () => {
	const probe = () => demo.termine.find((t) => t.id === 'p-start-probe')!;
	const antwort = (mini: string) =>
		demo.minisProbenAntworten.find((a) => a.terminId === 'p-start-probe' && a.miniId === mini)
			?.kommt;
	const lenaDazu = () => demo.kinder.find((k) => k.id === 'k-lena')!.gruppen.push('minis');

	it('W3: eine Einteilung steht vor „Passt“ nicht in „Danach“', async () => {
		anmelden('eltern');
		const x = demo.minisExtras.find((e) => e.terminId === 'x-start-begraebnis')!;
		x.meldungen = [{ miniId: 'k-jonas', bestaetigt: true, eingeteilt: true }];
		await render(Seite);
		const danach = page.getByRole('region', { name: 'Danach' });
		await expect.element(danach).toBeVisible();
		expect(danach.element().textContent).not.toContain('Begräbnis');
	});

	it('K2: beantwortete Probe in „Danach“ ändern: Kommt → Kommt nicht → Kommt', async () => {
		anmelden('eltern');
		await render(Seite);
		const danach = page.getByRole('region', { name: 'Danach' });
		const zeile = danach.getByRole('listitem').filter({ hasText: 'Minis-Probe' });
		await expect.element(zeile.getByText('Jonas kommt', { exact: true })).toBeVisible();
		const aendern = zeile.getByRole('button', {
			name: `Antwort ändern: Minis-Probe, ${formatTag(probe().start)}`
		});
		await aendern.click();
		const d = dialog('Minis-Probe');
		expect(d.element().getAttribute('data-groesse')).toBe('mittel');
		const jonas = d.getByRole('group', { name: 'Jonas: kommt zur Probe?' });
		await expect
			.element(jonas.getByRole('button', { name: 'Kommt', exact: true }))
			.toHaveAttribute('aria-pressed', 'true');
		await jonas.getByRole('button', { name: 'Kommt nicht' }).click();
		expect(antwort('k-jonas')).toBe(false);
		await expect
			.element(jonas.getByRole('button', { name: 'Kommt nicht' }))
			.toHaveAttribute('aria-pressed', 'true');
		await d.getByRole('button', { name: 'Fertig' }).click();
		await expect.element(zeile.getByText('Jonas kommt nicht', { exact: true })).toBeVisible();

		await aendern.click();
		await dialog('Minis-Probe')
			.getByRole('group', { name: 'Jonas: kommt zur Probe?' })
			.getByRole('button', { name: 'Kommt', exact: true })
			.click();
		expect(antwort('k-jonas')).toBe(true);
		await dialog('Minis-Probe').getByRole('button', { name: 'Fertig' }).click();
		await expect.element(zeile.getByText('Jonas kommt', { exact: true })).toBeVisible();
	});

	it('K2: mehrere Kinder – nur das gewählte Kind ändert sich', async () => {
		anmelden('eltern');
		lenaDazu();
		demo.minisProbenAntworten.push({ terminId: 'p-start-probe', miniId: 'k-lena', kommt: true });
		await render(Seite);
		const zeile = page
			.getByRole('region', { name: 'Danach' })
			.getByRole('listitem')
			.filter({ hasText: 'Minis-Probe' });
		await expect.poll(() => zeile.element().textContent).toContain('Lena und Jonas kommen');
		await zeile.getByRole('button', { name: /^Antwort ändern: Minis-Probe/ }).click();
		await dialog('Minis-Probe')
			.getByRole('group', { name: 'Lena: kommt zur Probe?' })
			.getByRole('button', { name: 'Kommt nicht' })
			.click();
		expect(antwort('k-lena')).toBe(false);
		expect(antwort('k-jonas')).toBe(true);
		await dialog('Minis-Probe').getByRole('button', { name: 'Fertig' }).click();
		await expect.element(zeile.getByText('Jonas kommt, Lena nicht')).toBeVisible();
	});

	it('W2: nach „Kommt“ steht der Fokus auf „Bitte antworten“, bei der letzten Sache auf „Danach“', async () => {
		anmelden('eltern');
		const x = demo.minisExtras.find((e) => e.terminId === 'x-start-begraebnis')!;
		x.meldungen = [{ miniId: 'k-jonas', bestaetigt: true, eingeteilt: true }];
		await render(Seite);
		const teil = page.getByRole('region', { name: 'Bitte antworten · 2' });
		await teil
			.getByRole('group', { name: 'Jonas: kommt zur Mini-Stunde?' })
			.getByRole('button', { name: 'Kommt', exact: true })
			.click();
		await expect
			.poll(() => document.activeElement?.textContent?.replace(/\s+/g, ' ').trim())
			.toBe('Bitte antworten · 1');
		await page
			.getByRole('region', { name: 'Bitte antworten · 1' })
			.getByRole('button', { name: /^Passt: Jonas/ })
			.click();
		await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Danach');
	});

	it('S4: Art-Wort als Chip bzw. in der Zeile, wenn der Titel es nicht enthält', async () => {
		anmelden('eltern');
		demo.termine.find((t) => t.id === 'p-start-stunde')!.titel = 'Adventkranz binden';
		probe().titel = 'Vorbereitung Christmette';
		await render(Seite);
		const zeile = page
			.getByRole('region', { name: /^Bitte antworten/ })
			.getByRole('listitem')
			.filter({ hasText: 'Adventkranz binden' });
		await expect.element(zeile.getByText('Mini-Stunde', { exact: true })).toBeVisible();
		const danach = page
			.getByRole('region', { name: 'Danach' })
			.getByRole('listitem')
			.filter({ hasText: 'Vorbereitung Christmette' });
		await expect.element(danach.getByText(/^Probe · /)).toBeVisible();
	});

	it('S2: „Nächste Dienstwoche“ nennt das Team', async () => {
		anmelden('eltern');
		demo.ausgaben = [{ id: 'a-test', beginn: '2026-12-27', ende: '2027-01-23' }];
		await render(Seite);
		await expect
			.element(page.getByRole('region', { name: '27. Dezember – 2. Jänner' }))
			.toBeVisible();
		expect(ueberzeileMitTeam()).toBe('Nächste Dienstwoche von Jonas · Team 1');
	});

	it('S3: eine Woche unter „Weitere Kinder“ steht nicht noch einmal in „Danach“', async () => {
		anmelden('eltern');
		lenaDazu();
		demo.dienstwochen.find((w) => w.id === 'dw-fremd')!.minis.push('k-lena');
		await render(Seite);
		const danach = page.getByRole('region', { name: 'Danach' });
		await expect.element(danach).toBeVisible();
		expect(danach.getByRole('button', { name: /^3\.–9\. Jänner/ }).elements()).toHaveLength(0);
	});

	it('Offene Frage 3: eigenes Konto heißt „Mein Dienst“, Eltern „Meine Minis“', async () => {
		anmelden('jugend');
		const { unmount } = await render(Seite);
		await expect.element(page.getByRole('region', { name: 'Mein Dienst' })).toBeVisible();
		expect(page.getByRole('region', { name: 'Meine Minis' }).elements()).toHaveLength(0);
		unmount();
		anmelden('eltern');
		await render(Seite);
		await expect.element(page.getByRole('region', { name: 'Meine Minis' })).toBeVisible();
	});
});

describe('P9f2b Ferien-Abfrage in „Bitte antworten“ (§2.2)', () => {
	/** Test-Ferien auf der 2. Planwoche, Abfrage als Leitung starten. */
	function abfrageStarten() {
		const { von } = planZeitraum();
		const b = tagPlus(von, 7);
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) }];
		demo.rolle = 'leitung';
		demo.hauptrolle = 'leitung';
		demo.ichId = 'p-markus';
		const frist = fristVorschlag(jetztLokal().slice(0, 10), von)!;
		expect(ferienAbfrageStarten(frist)).not.toBeNull();
		return { b, frist };
	}

	it('Zeile „Ferienwochen angeben“ mit Frist, Dialog, Speichern mit Meldung, Chip zählt mit', async () => {
		const { frist } = abfrageStarten();
		anmelden('mitglied');
		await render(Seite);
		const teil = page.getByRole('region', { name: /^Bitte antworten/ });
		const zeile = teil.getByRole('listitem').filter({ hasText: 'Ferienwochen angeben' });
		await expect.element(zeile).toBeVisible();
		await expect.element(zeile.getByText(`bis ${tagPunkt(frist)}`)).toBeVisible();
		expect(document.getElementById('antwort-ferien')).not.toBeNull();
		await expect
			.element(page.getByRole('button', { name: /^Meine Abwesenheiten/ }))
			.toHaveTextContent('Abwesenheit eintragen');
		await zeile.getByRole('button', { name: 'Antworten' }).click();
		const d = page.getByRole('dialog', { name: 'Bist du in den Ferien weg?' });
		await expect.element(d).toBeVisible();
		await d.getByRole('checkbox', { name: /^Testferien/ }).click();
		await d.getByRole('button', { name: 'Speichern' }).click();
		const m = meldungen.liste.at(-1)!;
		expect(m.text).toBe('Gespeichert. Danke!');
		expect(m.rueckgaengig).toBeTypeOf('function');
		await d.getByRole('button', { name: 'Fertig' }).click();
		await expect.element(d).not.toBeInTheDocument();
		// Review W1: Die Zeile bleibt bis zur Frist, „beantwortet“ und ohne Zahl.
		await expect.element(zeile.getByText('beantwortet')).toBeVisible();
		await expect.element(zeile.getByText(`bis ${tagPunkt(frist)} änderbar`)).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: /^Meine Abwesenheiten/ }))
			.toHaveTextContent('1 Abwesenheit');
		// „Ändern“: die Woche abwählen, „Fertig“ speichert, der Zeitraum ist weg.
		await zeile.getByRole('button', { name: 'Ferienwochen ändern' }).click();
		await expect.element(d.getByRole('checkbox', { name: /^Testferien/ })).toBeChecked();
		await d.getByRole('checkbox', { name: /^Testferien/ }).click();
		await d.getByRole('button', { name: 'Fertig' }).click();
		expect(meldungen.liste.at(-1)?.text).toBe('Gespeichert. Danke!');
		await expect
			.element(page.getByRole('button', { name: /^Meine Abwesenheiten/ }))
			.toHaveTextContent('Abwesenheit eintragen');
	});

	it('Review W4: Escape speichert die Häkchen mit einer Meldung und Rückgängig', async () => {
		abfrageStarten();
		anmelden('mitglied');
		await render(Seite);
		await page.getByRole('button', { name: 'Antworten', exact: true }).click();
		const d = page.getByRole('dialog', { name: 'Bist du in den Ferien weg?' });
		await d.getByRole('checkbox', { name: /^Testferien/ }).click();
		await userEvent.keyboard('{Escape}');
		await expect.element(d).not.toBeInTheDocument();
		// Die Meldung kommt erst nach dem Schließen des Dialogs, auf langsamen Rechnern verzögert.
		await expect.poll(() => meldungen.liste.at(-1)?.text).toBe('Gespeichert. Danke!');
		const m = meldungen.liste.at(-1)!;
		await expect
			.element(page.getByRole('button', { name: /^Meine Abwesenheiten/ }))
			.toHaveTextContent('1 Abwesenheit');
		m.rueckgaengig!();
		await expect
			.element(page.getByRole('button', { name: /^Meine Abwesenheiten/ }))
			.toHaveTextContent('Abwesenheit eintragen');
	});

	it('Eltern: „Wir sind nirgends weg“ mit Meldung, die Zeile steht als beantwortet da', async () => {
		abfrageStarten();
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('button', { name: 'Antworten', exact: true }).click();
		const d = page.getByRole('dialog', { name: 'Seid ihr in den Ferien weg?' });
		await d.getByRole('button', { name: 'Wir sind nirgends weg' }).click();
		expect(meldungen.liste.at(-1)?.text).toBe('Danke für die Antwort.');
		await expect.element(d.getByText('Danke! Ihr seid nirgends weg.')).toBeVisible();
		await d.getByRole('button', { name: 'Fertig' }).click();
		const zeile = page.getByRole('listitem').filter({ hasText: 'Ferienwochen angeben' });
		await expect.element(zeile.getByText('beantwortet')).toBeVisible();
		await expect.element(zeile.getByRole('button', { name: 'Ferienwochen ändern' })).toBeVisible();
	});

	it('Review K6: Reiter „Plan“ zeigt auch Familien die Marke „Ferien“', async () => {
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		// Startdaten: OÖ-Ferien, die Woche ab 27.12.2026 liegt in den Weihnachtsferien.
		await expect
			.poll(() => document.querySelectorAll('.woche .ferien-marke').length)
			.toBeGreaterThan(0);
		const marken = [...document.querySelectorAll('.woche .ferien-marke')];
		expect(marken.map((m) => m.closest('li')?.id).join()).toContain('2026-12-27');
	});

	it('ohne Abfrage keine Zeile', async () => {
		anmelden('mitglied');
		await render(Seite);
		expect(page.getByText('Ferienwochen angeben').elements()).toHaveLength(0);
	});
});
