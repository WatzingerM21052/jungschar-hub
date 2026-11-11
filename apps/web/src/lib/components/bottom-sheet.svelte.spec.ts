import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Probe from './test/BottomSheetProbe.svelte';

/*
 * Gemeinsame Sheet-Hülle (Rework P6, Spez. §5): modaler `<dialog>`, Inhalt nur
 * offen im Dokument, schließen über Esc, Hintergrund und Wischen ab 80 px.
 * Profilmenü und Glocke prüfen ihr Sheet weiter in den eigenen Tests.
 */
const sheet = () => page.getByRole('dialog', { name: 'Probe' });
const oeffnen = async () => {
	await page.getByRole('button', { name: 'Öffnen' }).click();
	await expect.element(sheet()).toBeVisible();
};

function wischen(um: number) {
	const zieh = document.querySelector('.probe-sheet .zieh')!;
	const ereignis = (art: string, y: number) =>
		zieh.dispatchEvent(new PointerEvent(art, { bubbles: true, clientY: y, pointerId: 1 }));
	ereignis('pointerdown', 100);
	ereignis('pointermove', 100 + um);
	ereignis('pointerup', 100 + um);
}

describe('BottomSheet', () => {
	it('geschlossen steht kein Inhalt im Dokument, offen ist es ein modaler <dialog>', async () => {
		render(Probe);
		expect(document.body.textContent).not.toContain('Inhalt des Sheets');
		await oeffnen();
		const el = sheet().element() as HTMLDialogElement;
		expect(el.tagName).toBe('DIALOG');
		expect(el.matches(':modal')).toBe(true);
		expect(el.classList.contains('probe-sheet')).toBe(true);
		await expect.element(page.getByText('Inhalt des Sheets')).toBeVisible();
		await expect.element(page.getByText('Kopf im Ziehbereich')).toBeVisible();
	});

	it('Esc schließt und meldet es genau einmal', async () => {
		const geschlossen = vi.fn();
		render(Probe, { geschlossen });
		await oeffnen();
		(sheet().element() as HTMLDialogElement).close();
		await expect.element(sheet()).not.toBeInTheDocument();
		// Das `close`-Ereignis kommt verzögert.
		await expect.poll(() => geschlossen.mock.calls.length).toBe(1);
		await expect.element(page.getByText('Inhalt des Sheets')).not.toBeInTheDocument();
	});

	it('Tipp auf den Hintergrund schließt, ein Tipp in den Inhalt nicht', async () => {
		const geschlossen = vi.fn();
		render(Probe, { geschlossen });
		await oeffnen();
		await page.getByText('Inhalt des Sheets').click();
		expect(geschlossen).not.toHaveBeenCalled();
		sheet()
			.element()
			.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await expect.element(sheet()).not.toBeInTheDocument();
		expect(geschlossen).toHaveBeenCalledTimes(1);
	});

	it('Wischen: unter 80 px bleibt es offen, ab 80 px schließt es', async () => {
		const geschlossen = vi.fn();
		render(Probe, { geschlossen });
		await oeffnen();
		wischen(60);
		await expect.element(sheet()).toBeVisible();
		expect(geschlossen).not.toHaveBeenCalled();
		wischen(90);
		await expect.element(sheet()).not.toBeInTheDocument();
		expect(geschlossen).toHaveBeenCalledTimes(1);
	});
});
