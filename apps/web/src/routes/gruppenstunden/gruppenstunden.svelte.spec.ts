import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { startGruppenstunden } from '#lib/demo/gruppenstunden.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import Liste from './+page.svelte';
import Basteln from '../basteln/+page.svelte';
import Detail from './[id]/+page.svelte';
import SpielSeite from '../spiele/[id]/+page.svelte';
import { weiter, zumTeil } from '#lib/teile-test.ts';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: vi.fn(),
	afterNavigate: vi.fn()
}));

/* Gruppenstunden und Basteln (Ausbau 13.12.). */
const karten = () => [...document.querySelectorAll('.karte h2')].map((h) => h.textContent?.trim());

describe('Gruppenstunden: Liste', () => {
	beforeEach(() => demoZuruecksetzen());

	it('zeigt alle Ideen und filtert über die Suche', async () => {
		anmelden('eltern');
		await render(Liste);
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Gruppenstunden');
		// Mehr als eine Seite: 24 Karten, dann Blättern („jede Größe“).
		expect(startGruppenstunden.length).toBeGreaterThan(24);
		expect(karten().length).toBe(24);
		await page.getByRole('searchbox').fill('barbarazweige');
		await expect.poll(karten).toEqual(['Den Weg bereiten']);
		await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
		await expect.poll(() => karten().length).toBe(24);
	});

	it('nur die Leitung sieht „Idee anlegen“', async () => {
		anmelden('eltern');
		const { unmount } = await render(Liste);
		await expect
			.element(page.getByRole('button', { name: /Idee anlegen/ }))
			.not.toBeInTheDocument();
		unmount();
		anmelden('leitung');
		await render(Liste);
		await expect.element(page.getByRole('button', { name: /Idee anlegen/ })).toBeVisible();
	});
});

describe('Basteln: eigener Reiter', () => {
	beforeEach(() => demoZuruecksetzen());

	it('zeigt nur Bastelideen, die Gruppenstunden zeigen sie nicht mehr', async () => {
		anmelden('eltern');
		const { unmount } = await render(Basteln);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Basteln');
		await page.getByRole('searchbox').fill('windräder');
		await expect.poll(karten).toEqual(['Windräder']);
		await unmount();
		await render(Liste);
		await page.getByRole('searchbox').fill('windräder');
		await expect.poll(karten).toEqual([]);
	});

	it('neue Idee ist gleich eine Bastelidee, „Geht auch daheim“ bleibt gespeichert', async () => {
		anmelden('leitung');
		await render(Basteln);
		await page.getByRole('button', { name: /Idee anlegen/ }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('textbox', { name: /^Name/ }).fill('Knopfbilder');
		await weiter();
		await expect.element(dialog.getByRole('radio', { name: 'Basteln' })).toBeChecked();
		await dialog.getByRole('switch', { name: 'Geht auch daheim' }).click();
		await weiter(3);
		await dialog.getByRole('button', { name: 'Anlegen' }).click();
		await expect
			.poll(() => demo.gruppenstunden.find((g) => g.titel === 'Knopfbilder'))
			.toMatchObject({ art: 'basteln', daheim: true });
	});
});

describe('Gruppenstunden: Detail', () => {
	beforeEach(() => demoZuruecksetzen());
	const g = startGruppenstunden.find((x) => x.id === 'gs-ostern')!;
	const props = { data: { id: g.id }, params: { id: g.id } } as never;

	it('zeigt Ablauf mit Minuten, verlinkte Spiele und Darauf achten', async () => {
		anmelden('eltern');
		await render(Detail, props);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent(g.titel);
		await expect.element(page.getByRole('region', { name: 'Darauf achten' })).toBeVisible();
		const zeiten = [...document.querySelectorAll('.phasen .zeit')].map((z) =>
			z.textContent?.trim()
		);
		expect(zeiten).toEqual(['0–35 Min', '35–70 Min', '70–90 Min']);
		await expect
			.element(page.getByRole('link', { name: /Eierpecken/ }))
			.toHaveAttribute('href', expect.stringContaining('/spiele/eierpecken'));
		await expect.element(page.getByRole('button', { name: 'Gruppenstunde drucken' })).toBeVisible();
	});

	it('Material abhaken ergibt „Alles da.“', async () => {
		anmelden('eltern');
		await render(Detail, props);
		const kaestchen = [...document.querySelectorAll<HTMLInputElement>('.material input')];
		// Eigenes Material und das der Spiele (User 13.12.), mit Herkunft.
		expect(kaestchen.length).toBeGreaterThan(g.material.length);
		const herkunft = [...document.querySelectorAll('.material .herkunft')].map(
			(e) => e.textContent
		);
		expect(herkunft).toContain('Eierpecken');
		for (const k of kaestchen) k.click();
		await expect.element(page.getByRole('status')).toHaveTextContent('Alles da.');
	});

	it('Leitung hat „Bearbeiten“ als Knopf, Familien nicht', async () => {
		anmelden('eltern');
		const { unmount } = await render(Detail, props);
		await expect.element(page.getByRole('button', { name: 'Bearbeiten' })).not.toBeInTheDocument();
		unmount();
		anmelden('leitung');
		await render(Detail, props);
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		await expect.element(page.getByRole('dialog', { name: 'Idee bearbeiten' })).toBeVisible();
	});

	it('unbekannte Idee zeigt einen freundlichen Leerzustand', async () => {
		anmelden('eltern');
		await render(Detail, { data: { id: 'weg' }, params: { id: 'weg' } } as never);
		await expect.element(page.getByText('Diese Idee gibt es nicht (mehr)')).toBeVisible();
	});

	it('Leitung löscht mit Rückfrage, Rückgängig holt die Idee zurück', async () => {
		anmelden('leitung');
		await render(Liste);
		const anzahl = demo.gruppenstunden.length;
		await page.getByRole('button', { name: 'Weitere Aktionen: Rund um die Krippe' }).click();
		await page.getByRole('button', { name: 'Idee löschen' }).click();
		await page.getByRole('button', { name: 'Ja, löschen' }).click();
		await expect.poll(() => demo.gruppenstunden.length).toBe(anzahl - 1);
		const m = meldungen.liste.find((x) => x.text.includes('Rund um die Krippe'))!;
		expect(m.rueckgaengig).toBeTypeOf('function');
		meldungRueckgaengig(m.id);
		expect(demo.gruppenstunden.some((x) => x.id === 'gs-krippe')).toBe(true);
	});
});

describe('Gruppenstunde bearbeiten: Spiele je Phase (User 13.12.)', () => {
	beforeEach(() => demoZuruecksetzen());
	const g = startGruppenstunden.find((x) => x.id === 'gs-noah')!;
	const props = { data: { id: g.id }, params: { id: g.id } } as never;

	async function spielHinzufuegen(phase: number, titel: string) {
		const knoepfe = page.getByRole('dialog').getByRole('button', { name: 'Spiel hinzufügen' });
		await knoepfe.nth(phase - 1).click();
		await page.getByRole('combobox', { name: `Spiel suchen (Phase ${phase})` }).fill(titel);
		await page.getByRole('option', { name: titel, exact: true }).click();
	}

	it('Spiel hinzufügen bringt sein Material mit, Entfernen nimmt es wieder weg', async () => {
		anmelden('leitung');
		await render(Detail, props);
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		const dialog = page.getByRole('dialog', { name: 'Idee bearbeiten' });
		// Die Karte darf ihre Knopfregeln nicht an den Dialog vererben.
		const zu = dialog.getByRole('button', { name: 'Schließen' }).element();
		expect(getComputedStyle(zu).position).toBe('absolute');
		await zumTeil('Ablauf');
		await spielHinzufuegen(1, 'Eierpecken');
		await zumTeil('Material');
		const aus = dialog.getByRole('list', { name: 'Aus den Spielen' }).first();
		await expect.element(aus.getByText(/^Servietten/)).toBeVisible();
		await zumTeil('Ablauf');
		await dialog.getByRole('button', { name: 'Eierpecken aus Phase 1 entfernen' }).click();
		await zumTeil('Material');
		await expect.element(aus.getByText(/^Servietten/)).not.toBeInTheDocument();
	});

	it('ein unpassendes Spiel zeigt den Grund, zu kurze Phasen lassen sich verlängern', async () => {
		anmelden('leitung');
		await render(Detail, props);
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		const dialog = page.getByRole('dialog', { name: 'Idee bearbeiten' });
		await zumTeil('Ablauf');
		await spielHinzufuegen(1, 'Wasserbomben über die Decke');
		await expect.element(dialog.getByText(/Passt nicht ganz: braucht draußen Platz/)).toBeVisible();
		const verlaengern = dialog.getByRole('button', { name: /^Auf \d+ Min stellen$/ });
		// Phase 1 hat 15 Min, Arche-Noah-Paare und Wasserbomben brauchen zusammen mehr.
		await expect.element(verlaengern).toBeVisible();
		await verlaengern.click();
		await expect.element(verlaengern).not.toBeInTheDocument();
	});

	it('gespeichert steht das Spiel im Ablauf, die Dauer ist die Summe', async () => {
		anmelden('leitung');
		await render(Detail, props);
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		await zumTeil('Ablauf');
		await spielHinzufuegen(2, 'Eierpecken');
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect
			.poll(() => demo.gruppenstunden.find((x) => x.id === g.id)!.phasen[1].spiele)
			.toContain('eierpecken');
		const neu = demo.gruppenstunden.find((x) => x.id === g.id)!;
		expect(neu.dauer).toBe(neu.phasen.reduce((s, p) => s + p.minuten, 0));
		await expect.element(page.getByRole('link', { name: /Eierpecken/ })).toBeVisible();
	});

	it('„Als Kopie anlegen“ legt die Idee daneben noch einmal an', async () => {
		anmelden('leitung');
		await render(Liste);
		await page.getByRole('searchbox').fill(g.titel);
		await page.getByRole('button', { name: `Weitere Aktionen: ${g.titel}` }).click();
		await page.getByRole('button', { name: 'Als Kopie anlegen' }).click();
		await expect
			.poll(() => demo.gruppenstunden.map((x) => x.titel))
			.toContain(`${g.titel} (Kopie)`);
	});
});

describe('Spielseite: „Kommt vor in“', () => {
	beforeEach(() => demoZuruecksetzen());

	it('verlinkt die Gruppenstunden, in denen das Spiel vorkommt', async () => {
		anmelden('eltern');
		await render(SpielSeite, { data: { id: 'eierpecken' }, params: { id: 'eierpecken' } } as never);
		const bereich = page.getByRole('region', { name: 'Kommt vor in' });
		await expect.element(bereich).toBeVisible();
		await expect
			.element(bereich.getByRole('link', { name: /Vom Dunkel ins Licht/ }))
			.toHaveAttribute('href', expect.stringContaining('/gruppenstunden/gs-ostern'));
	});
});
