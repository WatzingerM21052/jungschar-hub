import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { einteilungAnlegen } from '#lib/demo/einteilungAktionen.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import type { GlRecht } from '#lib/verwaltung/modell.ts';
import Seite from './+page.svelte';

/*
 * Stammblatt einer eingeschränkten GL (Paket 5b Task 6): Jede gesperrte
 * Aktion ist ausgeblendet, Ansehen bleibt. Katrin leitet die Füchse (Lena).
 * Am PC, damit alle Abschnitte offen im Dokument stehen.
 */
const ERKLAERUNG =
	'Diese Aktion ist für dich gerade nicht freigeschaltet. Frag bei der Jungschar-Leitung nach.';
const katrinOhne = (rechte: GlRecht[]) => {
	demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = rechte;
};

describe('Stammblatt: eingeschränkte GL', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';
		await page.viewport(1440, 900);
	});
	afterEach(() => page.viewport(414, 896));

	it('ohne Einschränkung: Hinweis bearbeiten, Menü und Abzeichen entfernen sind da', async () => {
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Lena Berger' }))
			.toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Hinweis bearbeiten' }))
			.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Vorschlag machen' }).first())
			.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Weitere Aktionen: Lena', exact: true }))
			.toBeInTheDocument();
		expect(
			page.getByRole('button', { name: /^Weitere Aktionen: (?!Lena$)/ }).elements().length
		).toBeGreaterThan(0);
		expect(document.body.textContent).not.toContain(ERKLAERUNG);
	});

	it('ohne „Stammblatt“: kein Vorschlag, kein Hinweis bearbeiten, einmal der Erklärsatz', async () => {
		katrinOhne(['stammblatt']);
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		await expect.element(page.getByText(ERKLAERUNG)).toBeInTheDocument();
		expect(page.getByText(ERKLAERUNG).elements()).toHaveLength(1);
		expect(page.getByRole('button', { name: 'Hinweis bearbeiten' }).elements()).toHaveLength(0);
		expect(page.getByRole('button', { name: 'Vorschlag machen' }).elements()).toHaveLength(0);
	});

	it('ohne „Abzeichen“: kein Menü zum Entfernen im Pass', async () => {
		katrinOhne(['abzeichen']);
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Lena Berger' }))
			.toBeVisible();
		// Nur noch das Menü am Kopf, keins an den Abzeichen.
		expect(page.getByRole('button', { name: /^Weitere Aktionen:/ }).elements()).toHaveLength(1);
	});

	it('ohne Wechsel, Herausnehmen und Aufnehmen: kein ⋯-Menü am Kopf', async () => {
		katrinOhne(['wechsel', 'herausnehmen', 'aufnehmen']);
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Lena Berger' }))
			.toBeVisible();
		expect(
			page.getByRole('button', { name: 'Weitere Aktionen: Lena', exact: true }).elements()
		).toHaveLength(0);
	});

	it('nur ohne „Kinder aufnehmen“: kein Eltern-Link im Menü, der Rest bleibt', async () => {
		katrinOhne(['aufnehmen']);
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		await page.getByRole('button', { name: 'Weitere Aktionen: Lena', exact: true }).click();
		await expect
			.element(page.getByRole('button', { name: 'Nicht mehr dabei melden' }))
			.toBeVisible();
		expect(
			page.getByRole('button', { name: 'Einladungs-Link für die Eltern' }).elements()
		).toHaveLength(0);
	});
});

/*
 * Paket 5c (gelockert gegenüber Gesamt-Review 5b F1): Sarah leitet die
 * Wichtel und sieht Lena (Füchse) über eine Einteilung für die
 * Sternsinger-Probe (12.12.2026, 7 Tage Vorlauf, also ab 05.12.). Während
 * der Einteilung hilft sie mit: Vorschlag machen und Hinweis bearbeiten. Die
 * Gruppenverwaltung (⋯-Menü am Kopf, Abzeichen entfernen) bleibt
 * unsichtbar. Fester Stichtag, wie `eingeteilt.svelte.spec.ts`.
 */
describe('Stammblatt: über eine Einteilung sichtbar', () => {
	function amTag(tag: string) {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date(`${tag}T10:00`));
	}

	beforeEach(async () => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-johanna';
		expect(einteilungAnlegen('p-sarah', 'a-1212', 7)).not.toBeNull();
		demo.ichId = 'p-sarah';
		await page.viewport(1440, 900);
	});
	afterEach(() => {
		vi.useRealTimers();
		return page.viewport(414, 896);
	});

	it('Lena (fremde Gruppe): Vorschlag und Hinweis ja, kein Menü, kein Abzeichen entfernen', async () => {
		amTag('2026-12-08');
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Lena Berger' }))
			.toBeVisible();
		await expect
			.element(
				page.getByText(
					'Du bist für Sternsinger-Probe eingeteilt und kannst bis 12.12.2026 mithelfen.'
				)
			)
			.toBeVisible();
		await expect.element(page.getByText('Rallye').first()).toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Hinweis bearbeiten' }))
			.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Vorschlag machen' }).first())
			.toBeInTheDocument();
		expect(page.getByRole('button', { name: /^Weitere Aktionen:/ }).elements()).toHaveLength(0);
	});

	it('ohne Recht „Stammblatt“ auch bei der Aktion kein Vorschlag und kein Hinweis', async () => {
		amTag('2026-12-08');
		demo.personen.find((p) => p.id === 'p-sarah')!.eingeschraenkt = ['stammblatt'];
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		await expect.element(page.getByText(ERKLAERUNG)).toBeInTheDocument();
		expect(page.getByRole('button', { name: 'Hinweis bearbeiten' }).elements()).toHaveLength(0);
		expect(page.getByRole('button', { name: 'Vorschlag machen' }).elements()).toHaveLength(0);
	});

	it('eigenes Kind (Ida, Wichtel): kein Satz zur Einteilung', async () => {
		amTag('2026-12-08');
		await render(Seite, { data: { kindId: 'k-ida' } } as never);
		await expect.element(page.getByRole('heading', { level: 1, name: 'Ida Gruber' })).toBeVisible();
		expect(document.body.textContent).not.toContain('eingeteilt und kannst bis');
	});

	it('Fix M-6: ohne jedes Recht zum Mithelfen kein Satz zur Einteilung', async () => {
		amTag('2026-12-08');
		demo.personen.find((p) => p.id === 'p-sarah')!.eingeschraenkt = [
			'stammblatt',
			'abzeichen',
			'anwesenheit'
		];
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Lena Berger' }))
			.toBeVisible();
		expect(document.body.textContent).not.toContain('eingeteilt und kannst bis');
	});

	it('Fix M-6: mit nur noch dem Recht „Anwesenheit“ bleibt der Satz', async () => {
		amTag('2026-12-08');
		demo.personen.find((p) => p.id === 'p-sarah')!.eingeschraenkt = ['stammblatt', 'abzeichen'];
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		await expect.element(page.getByText(/Du bist für Sternsinger-Probe eingeteilt/)).toBeVisible();
	});
});

/*
 * Fix M-1 (Controller-Entscheidung): Bei Noah (ohne Eltern-Konto) macht die
 * nur eingeteilte Katrin nur Allergie-Vorschläge, keine Erlaubnis-Vorschläge.
 */
describe('Stammblatt: eingeteilt bei einem Kind ohne Eltern-Konto', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-johanna';
		demo.termine.find((t) => t.id === 'a-1107')!.fuer = ['k-noah'];
		expect(einteilungAnlegen('p-katrin', 'a-1107', 7)).not.toBeNull();
		// Mit Papier-Einwilligung, damit die Notfallkarte (und die Allergien) sichtbar sind.
		demo.kinder.find((k) => k.id === 'k-noah')!.einwilligung.gesundheit = { am: '2026-10-01' };
		demo.ichId = 'p-katrin';
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-11-05T10:00'));
		await page.viewport(1440, 900);
	});
	afterEach(() => {
		vi.useRealTimers();
		return page.viewport(414, 896);
	});

	it('nur der Allergie-Vorschlag in der Notfallkarte, keiner bei den Erlaubnisse', async () => {
		await render(Seite, { data: { kindId: 'k-noah' } } as never);
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Noah Steiner' }))
			.toBeVisible();
		// Die Notfallkarte ist auch am PC zum Aufklappen.
		expect(page.getByRole('button', { name: 'Vorschlag machen' }).elements()).toHaveLength(0);
		// „Notfallkarte“ heißt seit B2 auch die Sprungmarke: der Abschnittstitel steht zuerst.
		await page.getByText('Notfallkarte', { exact: true }).first().click();
		const vorschlaege = page.getByRole('button', { name: 'Vorschlag machen' });
		await expect.element(vorschlaege).toBeVisible();
		expect(vorschlaege.elements()).toHaveLength(1);
		expect(vorschlaege.element().closest('#notfall')).not.toBeNull();
		// Kacheln und ⓘ öffnen nur Erklärungen (Design-Runde B2), ein Vorschlag-Knopf fehlt.
		const knoepfe = [...document.querySelectorAll('#erlaubnisse button')];
		expect(knoepfe.filter((b) => !b.hasAttribute('aria-haspopup'))).toHaveLength(0);
	});
});
