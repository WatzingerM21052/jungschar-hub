import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { klappOptionen } from '#lib/klappwahl-test.ts';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { aktionen, type AktionDetail } from '#lib/demo/aktionen.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus } from '#lib/leitung.ts';
import Detail from './+page.svelte';
import Liste from '../+page.svelte';

/*
 * Design-Runde D1 (Spez. §2, Zustandsketten 1–4): Wer angemeldet ist, kommt aus
 * den Terminen der Aktion (`aktionId`, `fuer`). Die Tests bauen ihre Aktion und
 * ihre Termine selbst, relativ zum Stichtag, damit sie nicht am echten Datum hängen.
 */
const heute = demoStichtag(tagSchluessel(new Date()));
const basis = aktionen.find((a) => a.id === 'lager-2027')!;
const aktion = (schlussInTagen: number): AktionDetail => ({
	...structuredClone(basis),
	id: 'test-aktion',
	titel: 'Testaktion',
	anmeldeschluss: tagPlus(heute, schlussInTagen),
	anmeldeschlussText: 'Testtag',
	angemeldet: 0
});
function angemeldet(...fuer: string[]) {
	demo.termine.push({
		id: 'test-termin',
		start: `${tagPlus(heute, 20)}T10:00`,
		titel: 'Testaktion',
		ort: 'Pfarrheim',
		gruppe: 'aktion',
		fuer,
		aktionId: 'test-aktion'
	});
}
const knoepfe = () => page.getByRole('button', { name: /anmelden$|auf die Warteliste$/ });
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ');
const BEENDET = 'Anmeldung beendet. Fragen? Die Gruppenleitung hilft weiter.';

describe('Aktionen-Detail: Anmeldestand je Kind', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Kette 1: Eltern, beendet, Lena angemeldet: Stand je Kind, kein Formular, Satz', async () => {
		anmelden('eltern');
		angemeldet('k-lena');
		await render(Detail, { data: { aktion: aktion(-1) } } as never);
		const stand = page.getByRole('list', { name: 'Anmeldestand' });
		await expect.element(stand.getByText('Lena angemeldet')).toBeVisible();
		await expect.element(stand.getByText('Jonas – nicht angemeldet')).toBeVisible();
		await expect.element(page.getByText(BEENDET)).toBeVisible();
		expect(knoepfe().elements()).toHaveLength(0);
		expect(document.querySelector('select')).toBeNull();
	});

	it('Kette 2: Eltern, offen, Lena schon angemeldet: Knopf nur für Jonas, kein Auswahlfeld', async () => {
		anmelden('eltern');
		demo.kind = 'k-lena'; // Filter auf das Kind, das schon angemeldet ist
		angemeldet('k-lena');
		await render(Detail, { data: { aktion: aktion(5) } } as never);
		await expect.element(knoepfe()).toHaveTextContent('Jonas anmelden');
		expect(knoepfe().elements()).toHaveLength(1);
		expect(document.querySelector('select')).toBeNull();
		expect(text()).not.toContain(BEENDET);
	});

	it('Kette 3: Eltern, offen, beide angemeldet: kein Knopf', async () => {
		anmelden('eltern');
		angemeldet('k-lena', 'k-jonas');
		await render(Detail, { data: { aktion: aktion(5) } } as never);
		await expect.element(page.getByText('Jonas angemeldet')).toBeVisible();
		expect(knoepfe().elements()).toHaveLength(0);
		expect(text()).not.toContain(BEENDET);
	});

	it('Eltern, offen, keiner angemeldet: Auswahl mit beiden, wie bisher', async () => {
		anmelden('eltern');
		await render(Detail, { data: { aktion: aktion(0) } } as never);
		const wen = page.getByLabelText('Wen anmelden?');
		await expect.element(wen).toBeVisible();
		expect((await klappOptionen(wen)).map((o) => o.text)).toEqual(['Lena', 'Jonas']);
	});

	it('Kette 4: Jugend, beendet, nicht angemeldet: „Du bist nicht angemeldet“, kein Knopf', async () => {
		anmelden('jugend');
		await render(Detail, { data: { aktion: aktion(-1) } } as never);
		await expect.element(page.getByText('Du bist nicht angemeldet')).toBeVisible();
		await expect.element(page.getByText(BEENDET)).toBeVisible();
		expect(knoepfe().elements()).toHaveLength(0);
	});

	it('Jugend, offen, angemeldet: „Du bist angemeldet“ mit Haken, kein Knopf', async () => {
		anmelden('jugend');
		angemeldet(...demo.kinder.filter((k) => k.vorname === 'Sophie').map((k) => k.id));
		await render(Detail, { data: { aktion: aktion(5) } } as never);
		await expect.element(page.getByText('Du bist angemeldet', { exact: true })).toBeVisible();
		expect(knoepfe().elements()).toHaveLength(0);
	});

	it('Leitung mit eigenem Kind (Katrin, Ben): dieselben Regeln, Ben angemeldet, kein Knopf', async () => {
		anmelden('leitung');
		angemeldet('k-ben');
		await render(Detail, { data: { aktion: aktion(5) } } as never);
		await expect.element(page.getByText('Ben angemeldet')).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: /Anmeldeliste im Leitungsraum/ }))
			.toBeVisible();
		expect(knoepfe().elements()).toHaveLength(0);
	});
});

describe('Aktionen-Liste: Fußzeile mit dem Stand der eigenen Kinder', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		aktionen.push(aktion(-1));
	});
	afterEach(() => {
		aktionen.splice(
			aktionen.findIndex((a) => a.id === 'test-aktion'),
			1
		);
	});
	// Nur die eigene Testkarte: Herbstausflug und Sternsingen haben in den
	// Startterminen schon angemeldete Kinder.
	const karte = (titel: string) =>
		[...document.querySelectorAll('a.ticket')]
			.find((a) => a.textContent?.includes(titel))!
			.textContent!.replace(/\s+/g, ' ');

	it('Eltern: „Lena angemeldet“ mit Haken, sonst „Anmeldung beendet“ ohne „bis“ bzw. „Anmeldung bis …“', async () => {
		anmelden('eltern');
		angemeldet('k-lena');
		await render(Liste);
		await expect.poll(() => karte('Testaktion')).toContain('Lena angemeldet');
		// Wunschliste 30.11.: kein „· Details“ mehr, der runde Pfeil zeigt den Weg.
		expect(karte('Testaktion')).not.toContain('Details');
		demo.termine = demo.termine.filter((t) => t.id !== 'test-termin');
		await expect.poll(() => karte('Testaktion')).toContain('Anmeldung beendet');
		expect(karte('Testaktion')).not.toContain('Anmeldung bis');
		expect(karte('Jungscharlager 2027')).toContain('Anmeldung bis 31. März');
	});

	it('Eltern: mehrere angemeldet „Lena, Jonas angemeldet“', async () => {
		anmelden('eltern');
		angemeldet('k-jonas', 'k-lena');
		await render(Liste);
		await expect.poll(() => karte('Testaktion')).toContain('Lena, Jonas angemeldet');
	});

	it('Leitung: keine Kinder-Zeile, der Abriss nennt die Frist', async () => {
		anmelden('leitung');
		angemeldet('k-ben');
		await render(Liste);
		// Eintrittskarte (5.12.): Die Frist steht im Abriss, bei der Leitung ohne Kindernamen.
		await expect.poll(() => karte('Testaktion')).toContain('bis Testtag');
		expect(karte('Testaktion')).not.toContain('angemeldet');
	});
});
