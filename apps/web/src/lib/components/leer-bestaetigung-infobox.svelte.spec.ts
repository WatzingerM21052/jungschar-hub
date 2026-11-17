import { createRawSnippet, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import Bestaetigung from './Bestaetigung.svelte';
import InfoBox from './InfoBox.svelte';
import Leer from './Leer.svelte';

/*
 * D1 §3: Leerzustand, Bestätigungsdialog und Hinweis angeglichen
 * (Designbild §5). Die Schnittstellen bleiben, damit kein Aufrufer sich ändert.
 */
const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

function farbe(variable: string) {
	const probe = document.createElement('i');
	probe.style.color = `var(${variable})`;
	document.body.append(probe);
	const wert = getComputedStyle(probe).color;
	probe.remove();
	return wert;
}

describe('Leer (§3.1)', () => {
	it('Karte mit durchgehendem Rand statt gestricheltem Kasten, role="status" bleibt', async () => {
		const { container } = await render(Leer, { titel: 'Gerade keine Dienstwoche' });
		const leer = container.querySelector<HTMLElement>('.leer')!;
		expect(leer.getAttribute('role')).toBe('status');
		const stil = getComputedStyle(leer);
		expect(stil.borderTopStyle).toBe('solid');
		expect(stil.borderTopWidth).toBe('1px');
		expect(stil.backgroundColor).toBe(farbe('--flaeche'));
	});

	it('Titel in Serif 22 px, Vignette 112 × 112 auf der Kachel (D2)', async () => {
		const { container } = await render(Leer, { titel: 'Nichts zu tun', text: 'Alles erledigt.' });
		const titel = container.querySelector<HTMLElement>('strong')!;
		expect(getComputedStyle(titel).fontSize).toBe('22px');
		expect(getComputedStyle(titel).fontFamily).toContain('DM Serif Display');
		const bild = container.querySelector('img')!;
		expect([bild.width, bild.height]).toEqual([112, 112]);
		expect(bild.getAttribute('alt')).toBe('');
		expect(bild.getAttribute('src')).toContain('bilder/vignetten/lagerfeuer.svg');
		const stil = getComputedStyle(bild);
		expect(stil.objectFit).toBe('contain');
		expect(stil.borderTopLeftRadius).toBe('16px');
		expect(stil.backgroundColor).toBe(farbe('--farbe-petrol-50'));
	});

	it('optionale Aktion unter dem Text', async () => {
		const aktion = createRawSnippet(() => ({ render: () => '<a href="/minis">Zum Plan</a>' }));
		const { container } = await render(Leer, { titel: 'Kein Plan', text: 'Bald.', aktion });
		const link = container.querySelector('.leer a')!;
		expect(link.textContent).toBe('Zum Plan');
	});

	it('breit: Grafik links, Text rechts; unter 480 px untereinander und mittig', async () => {
		await page.viewport(1280, 800);
		const breit = await render(Leer, { titel: 'Breit' });
		const b = breit.container.querySelector<HTMLElement>('.leer')!;
		const bildB = b.querySelector('img')!.getBoundingClientRect();
		const titelB = b.querySelector('strong')!.getBoundingClientRect();
		expect(titelB.left).toBeGreaterThan(bildB.right);
		expect(getComputedStyle(b.querySelector('.worte')!).textAlign).toBe('left');

		await page.viewport(400, 800);
		try {
			const bildS = b.querySelector('img')!.getBoundingClientRect();
			const titelS = b.querySelector('strong')!.getBoundingClientRect();
			expect(titelS.top).toBeGreaterThan(bildS.bottom - 1);
			expect(getComputedStyle(b.querySelector('.worte')!).textAlign).toBe('center');
		} finally {
			await page.viewport(1280, 800);
		}
	});
});

describe('Bestaetigung (§3.2)', () => {
	afterEach(async () => {
		await page.viewport(1280, 800);
	});

	async function oeffnen(props: Partial<ComponentProps<typeof Bestaetigung>> = {}) {
		const ok = vi.fn();
		await render(Bestaetigung, {
			offen: true,
			titel: 'Ich kann nicht',
			bestaetigenText: 'Absagen',
			onbestaetigen: ok,
			children: text('So., 22. Nov. · 9:30 · Christkönig'),
			...props
		});
		const dialog = page.getByRole('dialog', { name: 'Ich kann nicht' });
		await expect.element(dialog).toBeVisible();
		const el = dialog.element() as HTMLDialogElement;
		// Erst messen, wenn das Blatt bzw. der Dialog fertig eingefahren ist.
		await Promise.all(el.getAnimations().map((a) => a.finished));
		return { dialog: el, ok };
	}

	it('PC: 480 px breit, mittig, Abbrechen links vom Hauptknopf', async () => {
		await page.viewport(1280, 800);
		const { dialog, ok } = await oeffnen();
		const r = dialog.getBoundingClientRect();
		expect(r.width).toBe(480);
		expect(Math.abs(r.left + r.width / 2 - window.innerWidth / 2)).toBeLessThan(2);
		const knoepfe = [...dialog.querySelectorAll('.knoepfe button')];
		expect(knoepfe.map((k) => k.textContent)).toEqual(['Abbrechen', 'Absagen']);
		const [abbrechen, haupt] = knoepfe.map((k) => k.getBoundingClientRect());
		expect(abbrechen.right).toBeLessThanOrEqual(haupt.left);
		expect(getComputedStyle(dialog.querySelector('.griff')!).display).toBe('none');
		await page.getByRole('button', { name: 'Absagen' }).click();
		expect(ok).toHaveBeenCalledOnce();
	});

	it('Handy: Blatt unten in voller Breite, Hauptknopf oben, DOM-Reihenfolge bleibt', async () => {
		await page.viewport(390, 800);
		const { dialog } = await oeffnen();
		const r = dialog.getBoundingClientRect();
		expect(r.width).toBe(390);
		expect(Math.round(r.bottom)).toBe(window.innerHeight);
		expect(getComputedStyle(dialog).borderBottomLeftRadius).toBe('0px');
		expect(getComputedStyle(dialog.querySelector('.griff')!).display).not.toBe('none');
		const knoepfe = [...dialog.querySelectorAll<HTMLElement>('.knoepfe button')];
		expect(knoepfe.map((k) => k.textContent)).toEqual(['Abbrechen', 'Absagen']);
		const [abbrechen, haupt] = knoepfe.map((k) => k.getBoundingClientRect());
		expect(haupt.bottom).toBeLessThanOrEqual(abbrechen.top);
		expect(Math.round(haupt.width)).toBe(Math.round(abbrechen.width));
	});

	it('langer Inhalt: nur die Mitte scrollt, Titel und Knöpfe bleiben sichtbar', async () => {
		await page.viewport(390, 600);
		const lang = Array.from({ length: 60 }, (_, i) => `Zeile ${i + 1}`).join('<br>');
		const { dialog } = await oeffnen({ children: text(lang) });
		const mitte = dialog.querySelector<HTMLElement>('.text')!;
		expect(mitte.scrollHeight).toBeGreaterThan(mitte.clientHeight);
		expect(getComputedStyle(mitte).overflowY).toBe('auto');
		const titel = dialog.querySelector('h2')!.getBoundingClientRect();
		const knopf = dialog.querySelector('.bestaetigen')!.getBoundingClientRect();
		expect(titel.top).toBeGreaterThanOrEqual(0);
		expect(knopf.bottom).toBeLessThanOrEqual(window.innerHeight);
	});
});

describe('InfoBox (§3.3)', () => {
	it.each([
		['auskunft', 'auskunft', '--farbe-petrol-50'],
		['info', 'auskunft', '--farbe-petrol-50'],
		['fehlt', 'fehlt', '--hinweis-flaeche'],
		['dringend', 'dringend', '--warnung-flaeche'],
		['achtung', 'dringend', '--warnung-flaeche'],
		['gut', 'gut', '--erfolg-flaeche']
	] as [NonNullable<ComponentProps<typeof InfoBox>['art']>, string, string][])(
		'art „%s“ zeigt den Ton „%s“ mit Icon',
		async (art, ton, flaeche) => {
			const { container } = await render(InfoBox, { art, children: text('Hinweis') });
			const box = container.querySelector<HTMLElement>('.info')!;
			expect(box.dataset.ton).toBe(ton);
			expect(getComputedStyle(box).backgroundColor).toBe(farbe(flaeche));
			expect(box.querySelector('svg.icon')!.getAttribute('aria-hidden')).toBe('true');
		}
	);

	it('Standard ist „auskunft“; dringend bleibt role="note"; Titel bleibt', async () => {
		const standard = await render(InfoBox, { children: text('Folgt bald.') });
		const box = standard.container.querySelector<HTMLElement>('.info')!;
		expect(box.dataset.ton).toBe('auskunft');
		expect(box.getAttribute('role')).toBeNull();
		const dringend = await render(InfoBox, {
			art: 'achtung',
			titel: 'Dafür wird Ersatz gesucht',
			children: text('So., 6. Dez.')
		});
		const d = dringend.container.querySelector<HTMLElement>('.info')!;
		expect(d.getAttribute('role')).toBe('note');
		expect(d.querySelector('strong')!.textContent).toBe('Dafür wird Ersatz gesucht');
	});
});
