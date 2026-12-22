import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '#lib/design/tokens.css';
import { scrollStrichStarten, strichMasse } from './scrollStrich.ts';

/* Schwebender Scrollstrich (Design-Audit H-SCR-01). */
describe('strichMasse', () => {
	it('nichts zu scrollen oder zu wenig Platz: kein Strich', () => {
		expect(strichMasse(500, 500, 0, 500)).toBeNull();
		expect(strichMasse(20, 500, 0, 20)).toBeNull();
	});
	it('Länge im Verhältnis, nie unter 36 px, am Ende bündig', () => {
		expect(strichMasse(500, 1000, 0, 500)).toEqual({ laenge: 250, lage: 0 });
		expect(strichMasse(500, 1000, 500, 500)).toEqual({ laenge: 250, lage: 250 });
		expect(strichMasse(500, 1_000_000, 999_500, 500)).toEqual({ laenge: 36, lage: 464 });
	});
});

describe('Scrollstrich', () => {
	let ende = () => {};
	let halter: HTMLElement;
	const strich = (art: string) => document.querySelector<HTMLElement>(`.scroll-strich${art}`);
	const maus = (el: Element) =>
		el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));

	/* Wiederholt, weil die echte Maus des Testbrowsers dazwischenfunken kann. */
	const zeigtSich = (ueber: Element, s: () => HTMLElement | null) =>
		expect
			.poll(() => {
				maus(ueber);
				return s()?.hidden;
			})
			.toBe(false);

	beforeEach(() => {
		halter = document.createElement('div');
		document.body.append(halter);
		ende = scrollStrichStarten();
	});
	afterEach(() => {
		ende();
		halter.remove();
	});

	it('nimmt der Seite keine Breite weg und räumt hinter sich auf', async () => {
		halter.style.height = '5000px';
		await expect.poll(() => strich('.seite')?.hidden).toBe(false);
		expect(document.documentElement.clientWidth).toBe(window.innerWidth);
		expect(strich('.seite')!.getAttribute('aria-hidden')).toBe('true');
		expect(strich('.seite')!.getBoundingClientRect().right).toBeCloseTo(window.innerWidth, 0);
		ende();
		expect(strich('')).toBeNull();
		expect(document.documentElement.dataset.scrollStrich).toBeUndefined();
	});

	it('zeigt an der Liste unter der Maus, wo man ist', async () => {
		halter.innerHTML =
			'<div style="height:200px;width:200px;overflow:auto"><p style="height:1000px;margin:0">x</p></div>';
		const liste = halter.firstElementChild!;
		const s = () => strich('.y:not(.seite)')!;
		await zeigtSich(liste.firstElementChild!, s);
		const r = liste.getBoundingClientRect();
		expect(s().getBoundingClientRect().right).toBeCloseTo(r.right, 0);
		expect(s().getBoundingClientRect().top).toBeCloseTo(r.top + 3, 0);
		liste.scrollTop = 800;
		await expect.poll(() => Math.round(r.bottom - s().getBoundingClientRect().bottom)).toBe(3);
	});

	it('Reiter und Chips ohne Balken bleiben ohne Strich', async () => {
		halter.innerHTML =
			'<div style="width:200px;overflow:auto;scrollbar-width:none"><p style="width:900px">x</p></div>';
		maus(halter.querySelector('p')!);
		await new Promise((f) => setTimeout(f, 60));
		expect(strich('.x')?.hidden ?? true).toBe(true);
	});

	it('im verschobenen modalen Dialog: liegt darin, sitzt richtig und lässt sich ziehen', async () => {
		halter.style.height = '5000px';
		halter.innerHTML =
			'<dialog style="translate:10px 20px;transform:scale(1);padding:0"><div style="height:200px;width:200px;overflow:auto;scroll-behavior:smooth"><p style="height:1000px;margin:0">x</p></div></dialog>';
		const dialog = halter.querySelector('dialog')!;
		dialog.showModal();
		const liste = dialog.firstElementChild!;
		const s = () => dialog.querySelector<HTMLElement>('.scroll-strich.y')!;
		await zeigtSich(liste, s);
		await expect.poll(() => strich('.seite')?.hidden ?? true).toBe(true);
		const r = liste.getBoundingClientRect();
		const b = s().getBoundingClientRect();
		expect(b.right).toBeCloseTo(r.right, 0);
		expect(b.top).toBeCloseTo(r.top + 3, 0);

		s().setPointerCapture = () => {};
		const zeiger = (art: string, y: number) =>
			s().dispatchEvent(new PointerEvent(art, { clientX: b.left + 5, clientY: y, button: 0 }));
		zeiger('pointerdown', b.top + 5);
		zeiger('pointermove', b.top + 5 + 400);
		expect(liste.scrollTop).toBe(800);
		zeiger('lostpointercapture', b.top);
		dialog.close();
		await expect.poll(() => strich('.seite')?.hidden).toBe(false);
	});
});
