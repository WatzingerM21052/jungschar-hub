import { afterEach, describe, expect, it } from 'vitest';
import { sichtOben, sichtUnten } from './sichtbereich.ts';

/* Klapplisten am Handy: feste Kopf- und untere Leiste zählen nicht als Platz. */
function leiste(attr: string, css: string) {
	const el = document.createElement('div');
	el.setAttribute(attr, '');
	el.style.cssText = `position:fixed;left:0;right:0;height:60px;${css}`;
	document.body.append(el);
	return el;
}

afterEach(() => {
	document.querySelectorAll('[data-untere-leiste],[data-kopfleiste]').forEach((e) => e.remove());
});

describe('Sichtbereich für Klapplisten', () => {
	it('ohne Leisten: ganzes Fenster', () => {
		expect(sichtOben()).toBe(0);
		expect(sichtUnten()).toBeCloseTo(globalThis.visualViewport?.height ?? innerHeight, 0);
	});

	it('untere Leiste und Kopfleiste werden abgezogen', () => {
		leiste('data-untere-leiste', 'bottom:0');
		leiste('data-kopfleiste', 'top:0');
		expect(sichtUnten()).toBeCloseTo(innerHeight - 60, 0);
		expect(sichtOben()).toBeCloseTo(60, 0);
	});

	it('ausgeblendete Leiste (PC) zählt nicht', () => {
		leiste('data-untere-leiste', 'bottom:0;display:none');
		expect(sichtUnten()).toBeCloseTo(globalThis.visualViewport?.height ?? innerHeight, 0);
	});
});
