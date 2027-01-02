import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Bestand } from '#lib/testraum/kinder.ts';
import { TAG_MS } from '#lib/verwaltung/fristen.ts';
import GruppenAmServer from './GruppenAmServer.svelte';
import PapierkorbAmServer from './PapierkorbAmServer.svelte';

/* Gruppen löschen und auflösen im echten Konto (Entscheidung 0034) gegen eine nachgestellte API. */
const gruppe = (id: string, name: string) => ({
	id,
	name,
	symbol: '',
	alterVon: 6,
	alterBis: 9,
	stand: 3,
	minis: false,
	leitung: true
});
let bestand: Bestand;
const mitKindern = (...gruppen: string[][]) =>
	({
		gruppen: [gruppe('a', 'Igel'), gruppe('b', 'Dachse'), gruppe('c', 'Füchse')],
		kinder: gruppen.map((g, i) => ({
			id: `k${i}`,
			vorname: `k${i}`,
			nachname: '',
			leitung: true,
			status: 'aktiv',
			gruppen: g
		}))
	}) as unknown as Bestand;
let gesendet: unknown[];
let antwort: () => Response;
const laden = vi.fn(async () => {});
beforeEach(() => {
	bestand = mitKindern(['a'], ['a']);
	gesendet = [];
	laden.mockClear();
	antwort = () => Response.json({ ok: true });
	vi.stubGlobal('fetch', async (_: string, init?: RequestInit) => {
		if (init?.body) gesendet.push(JSON.parse(String(init.body)));
		return init?.body ? antwort() : new Response(null, { status: 404 });
	});
});
afterEach(() => vi.unstubAllGlobals());

const menue = async (name: string) =>
	page.getByRole('button', { name: `Weitere Aktionen: Gruppe ${name}` }).click();
const zeigen = (admin: boolean) =>
	render(GruppenAmServer, { bestand, konten: [], admin, tage: 30, laden });

it('Verantwortliche löschen leere Gruppen, auflösen kann nur der Admin', async () => {
	await zeigen(false);
	await menue('Igel');
	await expect.element(page.getByRole('button', { name: 'Bearbeiten…' })).toBeVisible();
	expect(page.getByRole('button', { name: 'Auflösen…' }).query()).toBeNull();
	await page.getByRole('button', { name: 'Bearbeiten…' }).click();
	await page.getByRole('button', { name: 'Abbrechen' }).click();
	await menue('Dachse');
	await page.getByRole('button', { name: 'Löschen…' }).click();
	await expect.element(page.getByText(/30 Tage im Papierkorb/)).toBeVisible();
	await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
	await expect.poll(() => gesendet).toEqual([{ id: 'b', stand: 3, kinder: 0, wahl: 'leer' }]);
	expect(laden).toHaveBeenCalledOnce();
});

it('Auflösen verlangt eine Wahl und beim Verschieben eine Gruppe', async () => {
	await zeigen(true);
	await menue('Igel');
	await page.getByRole('button', { name: 'Auflösen…' }).click();
	const ja = page.getByRole('dialog').getByRole('button', { name: 'Auflösen' });
	await ja.click();
	await expect.element(page.getByText('Bitte wähle aus.')).toBeVisible();
	await page.getByRole('radio', { name: 'In eine andere Gruppe geben' }).click();
	await ja.click();
	await expect.element(page.getByText('Bitte wähle eine Gruppe.')).toBeVisible();
	expect(gesendet).toEqual([]);
	await page.getByRole('combobox', { name: 'Neue Gruppe' }).click();
	await page.getByRole('option', { name: 'Füchse' }).click();
	await ja.click();
	await expect
		.poll(() => gesendet)
		.toEqual([{ id: 'a', stand: 3, kinder: 2, wahl: 'verschieben', ziel: 'c' }]);
});

it('sagt, für wen die Wahl gilt, wenn manche noch eine andere Gruppe haben', async () => {
	bestand = mitKindern(['a'], ['a'], ['a', 'b']);
	await zeigen(true);
	await menue('Igel');
	await page.getByRole('button', { name: 'Auflösen…' }).click();
	await expect
		.element(page.getByText('1 davon ist auch in einer anderen Gruppe und bleibt dort.'))
		.toBeVisible();
	for (const name of [/^Ohne Gruppe lassen/, /^Nicht mehr dabei/])
		await expect
			.element(page.getByRole('radio', { name }))
			.toHaveAccessibleName(expect.stringContaining('Gilt nur für die anderen 2.'));
});

it('haben alle eine andere Gruppe, steht niemand ohne da', async () => {
	bestand = mitKindern(['a', 'b'], ['a', 'c']);
	await zeigen(true);
	await menue('Igel');
	await page.getByRole('button', { name: 'Auflösen…' }).click();
	await page.getByRole('radio', { name: 'In ihren anderen Gruppen lassen' }).click();
	expect(page.getByRole('radio').elements()).toHaveLength(2);
	await page.getByRole('dialog').getByRole('button', { name: 'Auflösen' }).click();
	await expect
		.poll(() => gesendet)
		.toEqual([{ id: 'a', stand: 3, kinder: 2, wahl: 'herausnehmen' }]);
});

it('hat sich etwas geändert, bleibt der Dialog offen und die Liste lädt neu', async () => {
	antwort = () => Response.json({ fehler: 'inzwischen-geaendert' }, { status: 409 });
	await zeigen(true);
	await menue('Dachse');
	await page.getByRole('button', { name: 'Löschen…' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
	await expect.element(page.getByText(/Jemand anderes hat das gerade geändert/)).toBeVisible();
	expect(laden).toHaveBeenCalledOnce();
});

it('im Papierkorb holt der Admin eine Gruppe zurück', async () => {
	const stand = {
		admin: true,
		fristen: { leitung: 30, familie: 0 },
		antraege: [],
		eintraege: [],
		gruppen: [
			{
				id: 'a',
				name: 'Igel',
				symbol: '🦔',
				am: Date.now(),
				bis: Date.now() + 5 * TAG_MS,
				vonName: null,
				kinder: 2
			}
		]
	};
	await render(PapierkorbAmServer, { stand, laden });
	expect(page.getByText('Der Papierkorb ist leer').query()).toBeNull();
	await expect.element(page.getByText(/Gruppe mit 2 Kindern/)).toBeVisible();
	await page.getByRole('button', { name: 'Zurückholen: Igel' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Zurückholen' }).click();
	await expect.poll(() => gesendet[0]).toEqual({ id: 'a' });
});
