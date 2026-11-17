import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { lokalIso } from '#lib/demo/minis.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoJetzt, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { wochenBeginn, type Dienstwoche, type Vertretung } from '#lib/minis/dienstwochen.ts';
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
const ueberzeile = () => document.querySelector('.dienstkarte .ueber')?.textContent;

beforeEach(() => {
	demoZuruecksetzen();
	demo.dienstwochen = structuredClone(wochen);
	demo.vertretungen = structuredClone(vertretungen);
	demo.zeitraeume = [];
});

describe('Meine Wochen', () => {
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

		// Weihnachten (für alle) ist schon vorbei oder unter „Weitere“, nie mit Knöpfen.
		const vergangen = [...document.querySelectorAll('details')].find((d) =>
			d.querySelector('summary')!.textContent!.startsWith('Vergangen')
		)!;
		expect(vergangen.open).toBe(false);
		expect(vergangen.querySelectorAll('button')).toHaveLength(0);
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
			'Jonas meldet sich für So., 27. Dez. (Pfarrgottesdienst) ab. Die Abmeldung steht dann für alle Minis im Reiter „Vertretung“'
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
		await expect.element(page.getByText('Keine kommende Dienstwoche')).toBeVisible();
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
		await expect
			.element(page.getByRole('heading', { name: 'Wann ich nicht kann' }))
			.toBeInTheDocument();
	});
});

describe('Wann ich nicht kann', () => {
	it('Zeitraum eintragen: der Dialog sagt vorher, wofür Ersatz gesucht wird', async () => {
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('button', { name: 'Zeitraum eintragen' }).click();
		const d = dialog('Zeitraum eintragen');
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
		const karte = page.getByRole('region', { name: 'Wann Jonas nicht kann' });
		await expect.element(karte.getByText(/31\. Dez\. bis .*2\. Jän\./)).toBeVisible();
	});

	it('ungültiger Zeitraum: Dialog bleibt offen mit Hinweis', async () => {
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('button', { name: 'Zeitraum eintragen' }).click();
		const d = dialog('Zeitraum eintragen');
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
		await page.getByRole('button', { name: /^Zeitraum .* löschen$/ }).click();
		await dialog('Zeitraum löschen?').getByRole('button', { name: 'Löschen' }).click();
		expect(demo.zeitraeume).toEqual([]);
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
		await expect.element(page.getByRole('tablist')).toBeVisible();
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
		expect(heft).toContain('Moritz +' + String.fromCharCode(0xa0) + 'Rafael');
		// Vorlesetexte behalten ihr trennendes Leerzeichen (Svelte kürzt Rand-Leerraum).
		const vorlesen = [...document.querySelectorAll('.heft .vorlesen')].map((e) => e.textContent);
		expect(vorlesen).toContain(', ');
		expect(vorlesen).toContain(' (Obermini)');
		expect(vorlesen).toContain(' (eure Dienstwoche)');
		expect(heft).toContain('Elias (Obermini)');
		// Das Archiv zeigt die vergangenen Ausgaben.
		await page.getByRole('button', { name: /^Archiv/ }).click();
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
			await expect.element(page.getByRole('tablist')).toBeVisible();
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
		await expect.element(reiter(/^Vertretung/)).toHaveAccessibleName('Vertretung (1)');
		await reiter(/^Vertretung/).click();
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

	it('eigene Abmeldungen stehen nicht zum Übernehmen da', async () => {
		anmelden('jugend');
		demo.vertretungen.push({
			id: 'v-sophie',
			dienstwocheId: 'dw-fremd',
			gottesdienstId: 'm-0106',
			von: 'k-sophie',
			bestaetigt: false
		});
		await render(Seite);
		await expect.element(reiter(/^Vertretung/)).toHaveAccessibleName('Vertretung (1)');
	});

	it('Leitung ohne eigene Minis: Plan und Vertretung ohne Knöpfe', async () => {
		anmelden('minis');
		await render(Seite);
		expect(page.getByRole('radio', { name: 'Meine Wochen' }).elements()).toHaveLength(0);
		await expect.element(reiter('Plan')).toBeChecked();
		await reiter(/^Vertretung/).click();
		await expect.element(page.getByText('Marie kann nicht')).toBeVisible();
		expect(page.getByRole('button', { name: /übernehm/ }).elements()).toHaveLength(0);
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
		await render(Seite);
		expect(page.getByRole('button', { name: 'In meinen Kalender' }).elements()).toHaveLength(0);
	});
});
