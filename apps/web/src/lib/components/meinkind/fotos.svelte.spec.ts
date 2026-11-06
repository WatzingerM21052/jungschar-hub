import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import { elternDuerfen, selbstDarf } from '#lib/verwaltung/einwilligung.ts';
import EinwilligungenRechte from './EinwilligungenRechte.svelte';
import ErlaubnisseBearbeiten from './ErlaubnisseBearbeiten.svelte';
import ErlaubnisRaster from '../stammblatt/ErlaubnisRaster.svelte';
import { erlaubnisStand } from '#lib/verwaltung/stammblatt.ts';
import { fotoSeiteSetzen } from '#lib/verwaltung/fotos.ts';

/*
 * Design-Runde D2 (Spez. 2026-11-01 §3): Zeile „Fotos“ mit Zusammenfassung,
 * Dialog mit gesperrten Unterpunkten, „Übernehmen“ mit Rückgängig, bei 14–17
 * je Punkt beide Seiten als Zeichen, die Zeile grün (gilt) oder rot (D2b).
 */
const STICHTAG = '2026-10-20';
const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

function alsEltern(konto: string, kindId: string) {
	demo.rolle = 'eltern';
	demo.kontoId = konto;
	return render(EinwilligungenRechte, {
		kind: kind(kindId),
		stichtag: STICHTAG,
		rechte: elternDuerfen(kind(kindId), STICHTAG),
		istSelbst: false,
		istEltern: true
	});
}

function alsSelbst(kindId: string) {
	demo.rolle = 'jugend';
	demo.kontoId = kindId;
	return render(EinwilligungenRechte, {
		kind: kind(kindId),
		stichtag: STICHTAG,
		rechte: selbstDarf(kind(kindId), STICHTAG),
		istSelbst: true,
		istEltern: false
	});
}

const zeile = () =>
	page.getByRole('listitem').filter({ has: page.getByText('Fotos', { exact: true }) });
const schalter = (name: RegExp) => page.getByRole('dialog').getByRole('switch', { name }).first();

describe('Fotos im Stammblatt (Eltern)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		meldungen.liste = [];
	});

	it('Zusammenfassung, gesperrte Unterpunkte, Übernehmen und Rückgängig (Lena)', async () => {
		alsEltern('k-familie-berger', 'k-lena');
		await expect.element(zeile().getByText('Galerie', { exact: true })).toBeVisible();

		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		const dialog = page.getByRole('dialog', { name: 'Fotos von Lena' });
		await expect.element(dialog).toBeVisible();
		await expect.element(dialog.getByText('Wo dürfen Fotos gezeigt werden?')).toBeVisible();
		await expect.element(schalter(/^Darf bei Aktionen/)).toBeChecked();
		await expect.element(schalter(/^Fotos in der Galerie für Familien/)).toBeChecked();
		// F7 frei (F2 ist an), F6 gesperrt (kein Ort gewählt).
		await expect.element(schalter(/^… auch für alle Familien/)).toBeEnabled();
		await expect.element(schalter(/^Vorname darf/)).toBeDisabled();

		await schalter(/^Fotos im Pfarrblatt/).click();
		await expect.element(schalter(/^Vorname darf/)).toBeEnabled();
		await schalter(/^Vorname darf/).click();
		await dialog.getByRole('button', { name: 'Übernehmen' }).click();

		await expect
			.element(zeile().getByText('Galerie, Pfarrblatt · mit Vorname', { exact: true }))
			.toBeVisible();
		const meldung = meldungen.liste.at(-1)!;
		expect(meldung.text).toBe('Fotos übernommen.');
		expect(meldung.rueckgaengig).toBeDefined();

		meldung.rueckgaengig!();
		await expect.element(zeile().getByText('Galerie', { exact: true })).toBeVisible();
	});

	it('F1 aus: alle Unterpunkte gesperrt und aus, danach „Keine Fotos“', async () => {
		alsEltern('k-familie-berger', 'k-lena');
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		await schalter(/^Darf bei Aktionen/).click();
		for (const name of [
			/^Fotos in der Galerie/,
			/^… auch für/,
			/^Fotos im Pfarrblatt/,
			/^Vorname/
		]) {
			await expect.element(schalter(name)).toBeDisabled();
			await expect.element(schalter(name)).not.toBeChecked();
		}
		await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
		await expect.element(zeile().getByText('Keine Fotos', { exact: true })).toBeVisible();
		expect(kind('k-lena').einwilligung.fotoSeiten?.eltern?.punkte.F2?.widerrufenAm).toBe(STICHTAG);
	});

	it('Eltern Mayr bei Sophie (15): je Punkt Kind- und Eltern-Zeichen, Zeile grün/rot', async () => {
		alsEltern('k-familie-mayr', 'k-sophie');
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		const dialog = page.getByRole('dialog', { name: 'Fotos von Sophie' });
		await expect
			.element(schalter(/^Darf bei Aktionen/))
			.toHaveAccessibleDescription('Sophie: ja, ihr: ja, gilt: ja');
		await schalter(/^Fotos auf der Website/).click();
		await expect
			.element(schalter(/^Fotos auf der Website/))
			.toHaveAccessibleDescription('Sophie: nein, ihr: ja, gilt: nein');
		// Sichtbar keine Satzkette, nur die Zeichen: Kind = Sophie, Erwachsene = ihr.
		const website = dialog.element().querySelector('.vergleich[data-punkt="F4"]')!;
		expect(website.getAttribute('data-kind')).toBe('nein');
		expect(website.getAttribute('data-eltern')).toBe('ja');
		expect(website.querySelector('[data-wer="kind"]')?.getAttribute('data-stand')).toBe('nein');
		expect(website.querySelector('[data-wer="eltern"]')?.getAttribute('data-stand')).toBe('ja');
		expect(website.closest('.punkt')?.getAttribute('data-gilt')).toBe('nein');
		// Uneinig: rot getönt.
		expect(website.closest('.punkt')?.getAttribute('data-ton')).toBe('gilt-nicht');
		// Der Satz steht nur für Screenreader da, sichtbar sind nur die Zeichen
		// (ersetzt die alte Prüfung auf „→“, die der Suchtest `lib/icons.spec.ts` abdeckt).
		const sichtbar = [...website.childNodes]
			.filter((n) => !(n instanceof Element && n.classList.contains('unsichtbar')))
			.map((n) => n.textContent)
			.join('');
		expect(sichtbar).not.toMatch(/gilt|Sophie|ihr/);
		expect(website.querySelector('.unsichtbar')?.textContent).toMatch(/gilt/);
	});
});

describe('Fotos im Stammblatt (Jugendliche, 14–17)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		meldungen.liste = [];
	});

	it('Sophie: „Eltern: …, du: …, gilt: …“, gespeichert wird die eigene Seite', async () => {
		alsSelbst('k-sophie');
		await expect.element(zeile().getByText(/Es gilt nur, was du und deine Eltern/)).toBeVisible();
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		const dialog = page.getByRole('dialog', { name: 'Fotos von dir' });
		const galerie = schalter(/^Fotos in der Galerie für Familien/);
		await expect.element(galerie).toHaveAccessibleDescription('Eltern: ja, du: ja, gilt: ja');
		expect(
			dialog
				.element()
				.querySelector('.vergleich[data-punkt="F2"]')
				?.closest('.punkt')
				?.getAttribute('data-ton')
		).toBe('gilt');
		// Beide nein (Pfarrblatt): gilt nicht, aber neutral, keine Tönung.
		const pfarrblatt = dialog.element().querySelector('.vergleich[data-punkt="F3"]')!;
		expect(pfarrblatt.getAttribute('data-kind')).toBe('nein');
		expect(pfarrblatt.getAttribute('data-eltern')).toBe('nein');
		expect(pfarrblatt.closest('.punkt')?.getAttribute('data-gilt')).toBe('nein');
		expect(pfarrblatt.closest('.punkt')?.hasAttribute('data-ton')).toBe(false);
		await galerie.click();
		await expect.element(galerie).toHaveAccessibleDescription('Eltern: ja, du: nein, gilt: nein');
		expect(
			dialog
				.element()
				.querySelector('.vergleich[data-punkt="F2"]')
				?.closest('.punkt')
				?.getAttribute('data-ton')
		).toBe('gilt-nicht');
		await dialog.getByRole('button', { name: 'Übernehmen' }).click();
		await expect
			.element(zeile().getByText('Nur fotografieren, nicht zeigen', { exact: true }))
			.toBeVisible();
		expect(
			kind('k-sophie').einwilligung.fotoSeiten?.eltern?.punkte.F2?.widerrufenAm
		).toBeUndefined();
	});

	it('fehlt die Seite der Eltern ganz: „Eltern haben noch nicht gewählt“', async () => {
		kind('k-sophie').einwilligung.fotoSeiten = {
			selbst: kind('k-sophie').einwilligung.fotoSeiten!.selbst
		};
		alsSelbst('k-sophie');
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		await expect
			.element(page.getByRole('dialog').getByText('Eltern haben noch nicht gewählt.'))
			.toBeVisible();
		// Das Eltern-Zeichen mit grauem „?“, und keine Vergleichszeilen.
		const dialog = page.getByRole('dialog').element();
		expect(dialog.querySelector('.fehlt [data-wer="eltern"]')?.getAttribute('data-stand')).toBe(
			'offen'
		);
		expect(dialog.querySelectorAll('.vergleich')).toHaveLength(0);
		// Fehlt eine Seite, bleibt jede Zeile neutral.
		expect(dialog.querySelectorAll('.punkt[data-ton]')).toHaveLength(0);
		await expect.element(zeile().getByText('Keine Fotos', { exact: true })).toBeInTheDocument();
	});

	it('F6 bei beiden ja, aber verschiedenen Orten: gilt nicht, Zeile rot (Review I-1)', async () => {
		const seite = (punkte: ('F1' | 'F3' | 'F4' | 'F6')[]) =>
			fotoSeiteSetzen(undefined, punkte, STICHTAG, 'app').stand;
		kind('k-sophie').einwilligung.fotoSeiten = {
			eltern: seite(['F1', 'F3', 'F6']),
			selbst: seite(['F1', 'F4', 'F6'])
		};
		alsSelbst('k-sophie');
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		const vorname = schalter(/^Vorname darf/);
		await expect.element(vorname).toHaveAccessibleDescription('Eltern: ja, du: ja, gilt: nein');
		const f6 = page.getByRole('dialog').element().querySelector('.vergleich[data-punkt="F6"]')!;
		expect(f6.getAttribute('data-kind')).toBe('ja');
		expect(f6.getAttribute('data-eltern')).toBe('ja');
		expect(f6.closest('.punkt')?.getAttribute('data-ton')).toBe('gilt-nicht');
	});

	it('Elias (19, ohne Eltern-Konto) bei Eltern Pichler (nur informiert): kein Ändern', async () => {
		alsEltern('k-familie-pichler', 'k-elias');
		await expect.element(zeile()).toBeVisible();
		expect(page.getByRole('button', { name: 'Fotos ändern' }).elements()).toHaveLength(0);
	});
});

describe('Erlaubnisse ohne „Fotos“ (Spez. D2 §3)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('der Dialog „Erlaubnisse“ hat sechs Erlaubnisse, keine davon „Fotos“', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		render(ErlaubnisseBearbeiten, { kind: kind('k-lena'), stichtag: STICHTAG });
		await page.getByRole('button', { name: 'Erlaubnisse bearbeiten' }).click();
		const dialog = page.getByRole('dialog', { name: 'Erlaubnisse für Lena' });
		await expect.element(dialog.getByRole('listitem').nth(5)).toBeVisible();
		expect(dialog.getByRole('listitem').elements()).toHaveLength(6);
		expect(dialog.element().textContent).not.toContain('Fotos');
	});
});

describe('Gesperrte Unterpunkte erklären sich (Review I-1, M-2)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('F6 ohne Ort und alles ohne F1: sichtbarer Grund, mit dem Schalter verknüpft', async () => {
		alsEltern('k-familie-berger', 'k-lena');
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		const dialog = page.getByRole('dialog', { name: 'Fotos von Lena' });
		const ort =
			'Erst einen Ort der Veröffentlichung wählen (Pfarrblatt, Website oder Social Media).';
		await expect.element(dialog.getByText(ort)).toBeVisible();
		await expect.element(schalter(/^Vorname darf/)).toHaveAccessibleDescription(ort);
		// F7 ist frei (F2 an): kein Grund.
		await expect.element(schalter(/^… auch für alle Familien/)).not.toHaveAccessibleDescription();

		await schalter(/^Fotos in der Galerie für Familien/).click();
		await expect
			.element(schalter(/^… auch für alle Familien/))
			.toHaveAccessibleDescription('Erst „Galerie für Familien, die dabei waren“ einschalten.');

		await schalter(/^Darf bei Aktionen/).click();
		await expect
			.element(schalter(/^Fotos im Pfarrblatt/))
			.toHaveAccessibleDescription('Erst „Darf fotografiert werden“ einschalten.');
	});

	it('14–17: der Vergleich gehört zum Schalter', async () => {
		alsSelbst('k-sophie');
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		await schalter(/^Fotos auf der Website/).click();
		await expect
			.element(schalter(/^Fotos auf der Website/))
			.toHaveAccessibleDescription('Eltern: nein, du: ja, gilt: nein');
	});
});

describe('Kette 11: Erlaubnisse der Leitung ohne „Fotos“ (Review M-3)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Raster mit sechs Kacheln, Zähler ergeben sechs', async () => {
		render(ErlaubnisRaster, { kind: kind('k-ben') });
		await expect.element(page.getByRole('listitem').nth(5)).toBeVisible();
		expect(page.getByRole('listitem').elements()).toHaveLength(6);
		expect(document.body.textContent).not.toContain('Fotos');
		const z = erlaubnisStand(kind('k-ben').erlaubnisse);
		expect(z.ja + z.nein + z.offen).toBe(6);
	});
});
