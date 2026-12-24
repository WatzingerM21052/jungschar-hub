import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import TerminDetail from '#lib/components/kalender/TerminDetail.svelte';
import Wochenplan from '#lib/components/leitung/Wochenplan.svelte';
import { lokalIso } from '#lib/demo/minis.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoJetzt, demoZuruecksetzen, terminAnlegen } from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import { merklisteLeeren } from '#lib/spiele/merkliste.svelte.ts';
import Liste from './+page.svelte';
import Detail from './[id]/+page.svelte';
import SgListe from '../spielgeschichten/+page.svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: vi.fn(),
	afterNavigate: vi.fn()
}));

/*
 * Block C (14.12.): Merken, Wochenplan und Last-Minute-Stunde.
 */
const karten = () => [...document.querySelectorAll('.karte h2')].map((h) => h.textContent?.trim());

/** Eigener Füchse-Termin in drei Tagen, damit der Test nicht an den Demo-Daten hängt. */
function termin(): string {
	const tag = lokalIso(new Date(demoJetzt().getTime() + 3 * 86_400_000)).slice(0, 10);
	return terminAnlegen(
		{
			titel: 'Gruppenstunde Test',
			datum: tag,
			beginn: '16:00',
			ende: '17:30',
			ort: 'Pfarrheim',
			hinweis: ''
		},
		'fuechse'
	)!;
}

beforeEach(() => {
	demoZuruecksetzen();
	merklisteLeeren();
});

describe('Block C: Merken', () => {
	it('Gruppenstunde merken, dann nur Gemerktes zeigen', async () => {
		anmelden('eltern');
		await render(Liste);
		const filter = page.getByRole('button', { name: /^Gemerkt/ });
		await filter.click();
		await expect.element(page.getByText('Noch nichts gemerkt')).toBeVisible();
		await filter.click();
		const erste = karten()[0]!;
		await page.getByRole('button', { name: `${erste} merken` }).click();
		await expect.element(filter).toHaveTextContent('Gemerkt1');
		await filter.click();
		await expect.poll(karten).toEqual([erste]);
	});

	it('Spielgeschichten haben eine eigene Merkliste', async () => {
		anmelden('eltern');
		await render(SgListe);
		const erste = karten()[0]!;
		await page.getByRole('button', { name: `${erste} merken` }).click();
		await page.getByRole('button', { name: /^Gemerkt/ }).click();
		await expect.poll(karten).toEqual([erste]);
	});
});

describe('Block C: Einplanen', () => {
	it('legt eine Gruppenstunde auf einen Termin, Rückgängig nimmt sie wieder ab', async () => {
		anmelden('leitung');
		const tid = termin();
		const g = demo.gruppenstunden[0];
		await render(Detail, { data: { id: g.id }, params: { id: g.id } } as never);
		await page.getByRole('button', { name: 'Einplanen' }).first().click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('radio', { name: /Gruppenstunde Test/ }).click();
		await dialog.getByRole('button', { name: 'Einplanen' }).click();
		await expect.poll(() => demo.termine.find((t) => t.id === tid)?.programm?.id).toBe(g.id);
		await expect.element(page.getByText(/Geplant für Gruppenstunde Test/)).toBeVisible();
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		await expect.poll(() => demo.termine.find((t) => t.id === tid)?.programm).toBeUndefined();
	});

	it('Familien sehen keinen Einplanen-Knopf', async () => {
		anmelden('eltern');
		const g = demo.gruppenstunden[0];
		await render(Detail, { data: { id: g.id }, params: { id: g.id } } as never);
		await expect.element(page.getByRole('button', { name: 'Einplanen' })).not.toBeInTheDocument();
	});

	it('Termin-Detail und Leitungsraum zeigen offen und geplant', async () => {
		anmelden('leitung');
		const tid = termin();
		const t = demo.termine.find((x) => x.id === tid)!;
		const geoeffnet = vi.fn();
		await render(Wochenplan, { onoeffnen: geoeffnet });
		await expect
			.element(page.getByRole('button', { name: /noch ohne Programm, Gruppenstunde Test/ }))
			.toBeVisible();
		await page.getByRole('button', { name: /Gruppenstunde Test/ }).click();
		expect(geoeffnet).toHaveBeenCalledWith(expect.objectContaining({ id: tid }));

		t.programm = { art: 'gruppenstunde', id: demo.gruppenstunden[0].id };
		await expect
			.element(page.getByRole('button', { name: /geplant, Gruppenstunde Test/ }))
			.toBeVisible();

		await render(TerminDetail, { offen: true, termin: t, heute: tid ? t.start.slice(0, 10) : '' });
		await expect
			.element(page.getByRole('link', { name: demo.gruppenstunden[0].titel }))
			.toBeVisible();
		await page.getByRole('button', { name: 'Abnehmen' }).click();
		await expect.poll(() => t.programm).toBeUndefined();
		await expect.element(page.getByText('Noch offen').first()).toBeVisible();
	});
});

describe('Block C: Last-Minute', () => {
	it('schlägt Aufwärmen, Hauptteil und Abschluss vor und speichert als Idee', async () => {
		anmelden('leitung');
		const vorher = demo.gruppenstunden.length;
		await render(Liste);
		await page.getByRole('button', { name: /Last-Minute/ }).click();
		const dialog = page.getByRole('dialog');
		await expect.element(dialog.getByText('Aufwärmen').first()).toBeVisible();
		await expect.element(dialog.getByText('Hauptteil').first()).toBeVisible();
		await expect.element(dialog.getByText('Abschluss').first()).toBeVisible();
		const minuten = () =>
			[...document.querySelectorAll('dialog[open] .phase .min')].reduce(
				(s, m) => s + parseInt(m.textContent ?? '0'),
				0
			);
		await expect.poll(minuten).toBe(60);
		await dialog.getByRole('button', { name: 'Hauptteil neu würfeln' }).click();
		await expect.poll(minuten).toBe(60);
		await dialog.getByRole('button', { name: 'Als Idee speichern' }).click();
		await expect.poll(() => demo.gruppenstunden.length).toBe(vorher + 1);
		const neu = demo.gruppenstunden.find((g) => g.titel === 'Last-Minute-Spielestunde')!;
		expect(neu.art).toBe('spielestunde');
		expect(neu.dauer).toBe(60);
		expect(neu.phasen.flatMap((p) => p.spiele).length).toBeGreaterThan(0);
	});

	it('zeigt Tipps, wenn nichts passt', async () => {
		anmelden('leitung');
		await render(Liste);
		await page.getByRole('button', { name: /Last-Minute/ }).click();
		const dialog = page.getByRole('dialog');
		const weniger = dialog.getByRole('button', { name: 'Weniger: Minuten' });
		for (let i = 0; i < 3; i++) await weniger.click();
		const kinder = dialog.getByRole('button', { name: 'Weniger: Wie viele Kinder' });
		for (let i = 0; i < 11; i++) await kinder.click();
		await expect.element(dialog.getByText(/Dafür findet sich gerade nichts/)).toBeVisible();
		await expect.element(dialog.getByText(/etwas mehr Zeit einplanen/)).toBeVisible();
	});
});
