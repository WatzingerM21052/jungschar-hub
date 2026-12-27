import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { fundVorlagen } from '#lib/bilder.ts';
import { geraet } from '#lib/testraum/art.ts';
import BildAuswahl from './BildAuswahl.svelte';

/* Vorlage oder eigenes Bild (Entscheidung 0028), mit nachgestelltem Server. */
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
let gesendet: { url: string; form: FormData }[];
let antwort: () => Response | Promise<Response>;

beforeEach(() => {
	geraet.echt = true;
	gesendet = [];
	antwort = () => json({ ok: true });
	vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
		gesendet.push({ url, form: init.body as FormData });
		return antwort();
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	geraet.echt = false;
});

async function bilddatei(breite = 900, hoehe = 600): Promise<File> {
	const c = document.createElement('canvas');
	c.width = breite;
	c.height = hoehe;
	c.getContext('2d')!.fillRect(0, 0, breite, hoehe);
	const b = await new Promise<Blob>((ja) => c.toBlob((x) => ja(x!), 'image/png'));
	return new File([b], 'IMG_Ida.png', { type: 'image/png' });
}
const oeffnen = async () => {
	await render(BildAuswahl, {
		wert: 'kappe',
		vorlagen: fundVorlagen(),
		bezeichnung: 'Bild',
		quadrat: true
	});
	await page.getByRole('button', { name: 'Bild auswählen: Bild' }).click();
};
const waehlen = (d: File) => userEvent.upload(page.getByLabelText('Bild hochladen'), d);
const eigenes = () => page.getByRole('radio', { name: 'Eigenes Bild' });
const knopf = (name: string) => page.getByRole('button', { name, exact: true });
const zu = () => expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
/** Das Verkleinern davor dauert auf langsamen Rechnern länger als die übliche Sekunde. */
const geschickt = (n: number) => expect.poll(() => gesendet.length, { timeout: 10_000 }).toBe(n);
const vorschau = () => document.querySelector<HTMLImageElement>('.auswahl img')!.src;

describe('Bild auswählen', () => {
	it('lädt ein eigenes Bild in zwei Größen hoch, ohne Dateinamen', async () => {
		await oeffnen();
		await waehlen(await bilddatei(2000, 1000));
		await expect.element(eigenes()).toBeChecked();
		const { url, form } = gesendet[0];
		expect(url).toMatch(/\/api\/bilder\/[0-9a-f-]{36}$/);
		const mass = async (n: string) => {
			const f = form.get(n) as File;
			expect(f.type).toBe('image/jpeg');
			expect(f.name).toBe(`${n}.jpg`);
			const b = await createImageBitmap(f);
			return [b.width, b.height];
		};
		expect(await mass('gross')).toEqual([1600, 800]);
		expect(await mass('klein')).toEqual([480, 240]);
		await knopf('Übernehmen').click();
		await zu();
		expect(vorschau()).toContain('/api/bilder/');
	});

	it('Abbrechen lässt das bisherige Bild stehen', async () => {
		await oeffnen();
		await waehlen(await bilddatei());
		await expect.element(eigenes()).toBeChecked();
		await knopf('Abbrechen').click();
		await zu();
		expect(vorschau()).toContain('kappe');
	});

	it('scheitert es, bleibt das Bild da, der zweite Versuch hat dieselbe Kennung', async () => {
		antwort = () => json({ fehler: 'server' }, 500);
		await oeffnen();
		await waehlen(await bilddatei());
		await expect.element(page.getByRole('alert')).toBeVisible();
		await knopf('Übernehmen').click();
		await expect.element(page.getByText('Das Bild ist noch nicht hochgeladen.')).toBeVisible();
		antwort = () => json({ ok: true });
		await knopf('Noch einmal versuchen').click();
		await expect.element(eigenes()).toBeChecked();
		expect(gesendet[1].url).toBe(gesendet[0].url);
	});

	it('nach einem Fehler geht trotzdem eine Vorlage', async () => {
		antwort = () => json({ fehler: 'speicher-voll' }, 507);
		await oeffnen();
		await waehlen(await bilddatei());
		await expect.element(page.getByText(/Speicher für Bilder ist voll/)).toBeVisible();
		await page.getByRole('radio', { name: 'Schuh' }).click();
		await knopf('Übernehmen').click();
		await zu();
		expect(vorschau()).toContain('schuh');
	});

	it('„Übernehmen“ wartet, bis das Bild oben ist', async () => {
		let fertig: (r: Response) => void = () => {};
		antwort = () => new Promise<Response>((ja) => (fertig = ja));
		await oeffnen();
		await waehlen(await bilddatei());
		await geschickt(1);
		await knopf('Übernehmen').click();
		await expect.element(page.getByText('Einen Moment …')).toBeVisible();
		fertig(json({ ok: true }));
		await zu();
		expect(vorschau()).toContain('/api/bilder/');
	});

	it('was kein Bild ist, wird gar nicht geschickt', async () => {
		await oeffnen();
		await waehlen(new File(['x'], 'liste.pdf', { type: 'application/pdf' }));
		await expect.element(page.getByText(/Bitte ein Foto wählen/)).toBeVisible();
		expect(gesendet).toEqual([]);
	});

	it('Hineinziehen und Einfügen gehen im ganzen Dialog', async () => {
		await oeffnen();
		const daten = new DataTransfer();
		daten.items.add(await bilddatei());
		const titel = page.getByRole('heading', { name: 'Bild auswählen' }).element();
		const zieh = (art: string) =>
			titel.dispatchEvent(
				new DragEvent(art, { dataTransfer: daten, bubbles: true, cancelable: true })
			);
		zieh('dragenter');
		await expect.element(page.getByText('Jetzt loslassen')).toBeVisible();
		zieh('dragleave');
		await expect.element(page.getByText('Bild hierher ziehen')).toBeVisible();
		zieh('dragenter');
		zieh('drop');
		await expect.element(eigenes()).toBeChecked();
		titel.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData: daten, bubbles: true, cancelable: true })
		);
		await geschickt(2);
	});

	it('die Testversion hat nur Vorlagen', async () => {
		geraet.echt = false;
		await oeffnen();
		await expect.element(page.getByRole('radio', { name: 'Kappe' })).toBeChecked();
		await expect.element(page.getByLabelText('Bild hochladen')).not.toBeInTheDocument();
	});
});
