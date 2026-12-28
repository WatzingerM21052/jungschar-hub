import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Posten } from '#lib/dateien.ts';
import DateienDialog from './DateienDialog.svelte';

/* Dateien ansehen, umbenennen, herausnehmen und erst dann hochladen (Entscheidung 0029). */
const pdf = (name: string, bytes = 340_000) =>
	new File([new Uint8Array(bytes)], name, { type: 'application/pdf' });
let gesendet: Pick<Posten, 'id' | 'name'>[];
let antwort: (p: Posten) => string | undefined;
const onfertig = vi.fn();

beforeEach(() => {
	gesendet = [];
	antwort = () => undefined;
	onfertig.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

const oeffnen = (mehr: object = {}) =>
	render(DateienDialog, {
		offen: true,
		art: 'dokument',
		titel: 'Dateien anhängen',
		erklaerung: 'Zu sehen für die ganze Leitung.',
		hoechstens: 3,
		senden: async (p: Posten) => {
			gesendet.push({ id: p.id, name: p.name });
			return antwort(p);
		},
		onfertig,
		...mehr
	});
const waehlen = (d: File | File[], feld = 'Datei wählen') =>
	userEvent.upload(page.getByLabelText(feld), d);
const knopf = (name: string) => page.getByRole('button', { name, exact: true });
const zeilen = () => document.querySelectorAll('.liste li').length;

describe('Dateien hochladen', () => {
	it('zeigt Größe und Summe, lässt umbenennen und herausnehmen, sendet erst am Schluss', async () => {
		await oeffnen();
		await waehlen([pdf('plan.pdf'), pdf('liste.pdf', 160_000)]);
		await expect.element(page.getByText('2 Dateien', { exact: true })).toBeVisible();
		await expect.element(page.getByText('500 KB')).toBeVisible();
		await expect.element(page.getByText('plan.pdf · 340 KB')).toBeVisible();
		await waehlen(pdf('zuviel.pdf', 900), 'Weitere hinzufügen');
		await knopf('Herausnehmen: zuviel').click();
		await page.getByLabelText('Name: plan.pdf').fill('Lagerplan');
		expect(gesendet).toEqual([]);
		await knopf('2 Dateien hochladen').click();
		await expect.poll(() => gesendet.map((g) => g.name)).toEqual(['Lagerplan', 'liste']);
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
		expect(onfertig).toHaveBeenCalledExactlyOnceWith(2);
	});

	it('was nicht klappt, bleibt stehen und geht mit derselben Kennung noch einmal', async () => {
		antwort = (p) => (p.name === 'b' ? 'Keine Verbindung.' : undefined);
		await oeffnen();
		await waehlen([pdf('a.pdf'), pdf('b.pdf', 5)]);
		await knopf('2 Dateien hochladen').click();
		await expect.element(page.getByText('Keine Verbindung.')).toBeVisible();
		expect(zeilen()).toBe(1);
		expect(onfertig).toHaveBeenLastCalledWith(1);
		antwort = () => undefined;
		await knopf('Hochladen').click();
		await expect.poll(() => gesendet.length).toBe(3);
		expect(gesendet[2]).toEqual(gesendet[1]);
	});

	it('nimmt Falsches, Doppeltes und zu viel nicht an und verlangt einen Namen', async () => {
		await oeffnen();
		await knopf('Hochladen').click();
		await expect.element(page.getByText('Wähle zuerst eine Datei.')).toBeVisible();
		const a = pdf('a.pdf');
		await waehlen(a);
		await waehlen(a, 'Weitere hinzufügen');
		expect(zeilen()).toBe(1);
		await waehlen(pdf('riesig.pdf', 10_000_001), 'Weitere hinzufügen');
		await expect.element(page.getByText(/Zu groß, höchstens 10 MB/)).toBeVisible();
		await waehlen([pdf('b.pdf', 1), pdf('c.pdf', 2), pdf('d.pdf', 3)], 'Weitere hinzufügen');
		await expect.element(page.getByText('Mehr als 3 Dateien gehen hier nicht.')).toBeVisible();
		expect(zeilen()).toBe(3);
		await page.getByLabelText('Name: a.pdf').fill(' ');
		await knopf('3 Dateien hochladen').click();
		await expect.element(page.getByText('Bitte gib einen Namen ein.')).toBeVisible();
		expect(gesendet).toEqual([]);
	});

	it('schlägt bei Fotos nie den Dateinamen als Unterschrift vor', async () => {
		await oeffnen({ art: 'foto' });
		await waehlen(new File([new Uint8Array(9)], 'Ida.jpg', { type: 'image/jpeg' }), 'Fotos wählen');
		await expect.element(page.getByLabelText('Bildunterschrift: Ida.jpg')).toHaveValue('');
	});

	it('nimmt eine Vorlage, wenn gerade nichts Eigenes da ist', async () => {
		vi.stubGlobal('fetch', async () => new Response(new Uint8Array(12_000)));
		await oeffnen({
			vorlagen: [
				{ name: 'Punkteliste', pfad: 'vorlagen/punkteliste.pdf', text: 'Runden', icon: 'star' }
			]
		});
		await page.getByRole('button', { name: /^Punkteliste/ }).click();
		await expect.element(page.getByLabelText('Name: Punkteliste.pdf')).toHaveValue('Punkteliste');
	});
});
