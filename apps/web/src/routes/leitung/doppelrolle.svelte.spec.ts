import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ProfilMenue from '#lib/components/ProfilMenue.svelte';
import Seitenleiste from '#lib/components/Seitenleiste.svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Leitungsraum from './+page.svelte';
import Stammblatt from './gruppe/[kind]/+page.svelte';

/*
 * GL zugleich Elternteil (Entscheidung 23.10./30.10.): Katrin (GL Füchse) ist
 * Bens Mutter. Leitungsraum mit der Kachel „Meine Kinder“ (Rework P7), Stammblatt
 * des eigenen Kindes ohne GL-Vorschläge, Seitenleiste mit Kategorie „Mein Bereich“
 * (Rework P3, vorher Gruppe „Familie“).
 * Am PC, damit alle Abschnitte des Stammblatts offen im Dokument stehen.
 */
const HINWEIS =
	'Ben ist dein Kind. Erlaubnisse, Einwilligungen, Notfallkarte und Vorschläge regelst du als Elternteil unter „Meine Kinder“.';

/** Sichtbarer Text mit zusammengefassten Leerzeichen (Zeilenumbrüche im Markup). */
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ');

describe('GL zugleich Elternteil: Leitungsraum, Stammblatt, Seitenleiste', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		// Die Kachel gehört zur Ansicht „Klassisch“; die anderen prüft raum.svelte.spec.ts.
		designSetzen('leitungsraum', 'klassisch');
		await page.viewport(1440, 900);
	});
	afterEach(async () => {
		designsZuruecksetzen();
		await page.viewport(414, 896);
	});

	it('Leitungsraum als Katrin: Kachel „Meine Kinder“ bei den Bereichen, mit Vorname, Zahl und Link', async () => {
		anmelden('leitung');
		await render(Leitungsraum);
		const bereiche = page.getByRole('region', { name: 'Deine Bereiche' });
		const kachel = bereiche.getByRole('link', { name: /^Meine Kinder/ });
		await expect.element(kachel).toBeVisible();
		expect(kachel.element().textContent).toMatch(/Ben · (\d+ offen|alles erledigt)/);
		expect(kachel.element().getAttribute('href')).toMatch(/\/mehr\/kinder$/);
		// Rework P7 (Spez. §2.1): kein eigener Abschnitt mehr, keine Einzelliste.
		expect(page.getByRole('heading', { name: /^Meine Kinder/ }).elements()).toHaveLength(0);
		expect(document.body.textContent).not.toContain('Alle Infos zu deinen Kindern');
		// Die Kachel zählt nicht bei „Bitte erledigen“ mit.
		const erledigen = page.getByRole('region', { name: /^Bitte erledigen/ });
		for (const link of erledigen.getByRole('link').elements())
			expect(link.getAttribute('href')).not.toMatch(/\/mehr\//);
	});

	it('Ben gelöscht (Kette 9): Kachel bleibt, mit dem Leer-Satz statt Vorname', async () => {
		anmelden('leitung');
		demo.kinder = demo.kinder.filter((k) => k.id !== 'k-ben');
		await render(Leitungsraum);
		const bereiche = page.getByRole('region', { name: 'Deine Bereiche' });
		const kachel = bereiche.getByRole('link', { name: /^Meine Kinder/ });
		await expect.element(kachel).toBeVisible();
		expect(kachel.element().textContent).toContain('Keine Kinder mehr zugeordnet');
	});

	it('Leitungsraum als Theresa: keine Kachel „Meine Kinder“', async () => {
		anmelden('verantwortlich');
		await render(Leitungsraum);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Leitungsraum');
		const bereiche = page.getByRole('region', { name: 'Deine Bereiche' });
		expect(bereiche.getByRole('link', { name: /^Meine Kinder/ }).elements()).toHaveLength(0);
		expect(document.body.textContent).not.toContain('Alle Infos zu deinen Kindern');
	});

	it('Stammblatt Ben als Katrin: Hinweis mit Link, kein „Vorschlag machen“, Hinweis bearbeiten bleibt', async () => {
		anmelden('leitung');
		await render(Stammblatt, { data: { kindId: 'k-ben' } } as never);
		await expect.element(page.getByRole('heading', { level: 1, name: 'Ben Huber' })).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Zu Meine Kinder' })).toBeVisible();
		expect(text()).toContain(HINWEIS);
		await expect
			.element(page.getByRole('link', { name: 'Zu Meine Kinder' }))
			.toHaveAttribute('href', expect.stringMatching(/\/mehr\/kinder\/k-ben$/));
		expect(page.getByRole('button', { name: 'Vorschlag machen' }).elements()).toHaveLength(0);
		await expect
			.element(page.getByRole('button', { name: 'Hinweis bearbeiten' }))
			.toBeInTheDocument();
	});

	it('Stammblatt Lena als Katrin: „Vorschlag machen“ da, kein Hinweis „dein Kind“', async () => {
		anmelden('leitung');
		await render(Stammblatt, { data: { kindId: 'k-lena' } } as never);
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Lena Berger' }))
			.toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Vorschlag machen' }).first())
			.toBeInTheDocument();
		expect(text()).not.toContain('ist dein Kind');
	});

	it('Stammblatt Ben als Theresa (kein Elternteil): Vorschlag-Knopf, kein Hinweis', async () => {
		anmelden('verantwortlich');
		await render(Stammblatt, { data: { kindId: 'k-ben' } } as never);
		await expect.element(page.getByRole('heading', { level: 1, name: 'Ben Huber' })).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Vorschlag machen' }).first())
			.toBeInTheDocument();
		expect(text()).not.toContain('ist dein Kind');
	});

	it('Seitenleiste als Katrin: „Mein Bereich“ mit „Meine Kinder“, Leitungsraum bleibt', async () => {
		anmelden('leitung');
		await render(Seitenleiste);
		await expect
			.element(page.getByRole('link', { name: 'Mein Bereich', exact: true }))
			.toBeVisible();
		await page.getByRole('button', { name: 'Mein Bereich aufklappen' }).click();
		await expect.element(page.getByRole('link', { name: 'Meine Kinder' })).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Leitungsraum' })).toBeVisible();
		// Angemeldet bleibt Katrin: seit Rework P4 im Kopf des Profilmenüs, nicht in der Leiste.
		expect(page.getByText('Katrin', { exact: true }).elements()).toHaveLength(0);
		await render(ProfilMenue);
		await page.getByRole('button', { name: 'Profilmenü öffnen' }).click();
		await expect.element(page.getByText('Katrin', { exact: true })).toBeVisible();
		await expect.element(page.getByText('Leiter*in · Leitung Füchse')).toBeVisible();
	});

	it('Seitenleiste als Theresa: kein „Mein Bereich“', async () => {
		anmelden('verantwortlich');
		await render(Seitenleiste);
		await expect.element(page.getByRole('link', { name: 'Leitungsraum' })).toBeVisible();
		expect(page.getByRole('link', { name: 'Meine Kinder' }).elements()).toHaveLength(0);
		expect(page.getByRole('link', { name: 'Mein Bereich' }).elements()).toHaveLength(0);
	});
});
