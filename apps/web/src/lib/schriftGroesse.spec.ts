import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { schriftGroesse } from '../../schriftGroesse.ts';

const bauen = (css: string, from?: string) => postcss([schriftGroesse]).process(css, { from }).css;

describe('schriftGroesse', () => {
	it('rechnet feste Größen und Tokens mit --schrift', () => {
		expect(bauen('a{font-size:14px}')).toBe('a{font-size:calc(14px * var(--schrift, 1))}');
		expect(bauen(':root{--text-h2:22px;--text-leise:#4e6567}')).toBe(
			':root{--text-h2:calc(22px * var(--schrift, 1));--text-leise:#4e6567}'
		);
		expect(bauen('a{font-size:clamp(24px, 3vw, 2rem)}')).toBe(
			'a{font-size:clamp(calc(24px * var(--schrift, 1)), calc(3vw * var(--schrift, 1)), calc(2rem * var(--schrift, 1)))}'
		);
	});
	it('lässt em, Variablen und andere Eigenschaften in Ruhe', () => {
		for (const css of ['a{font-size:0.9em}', 'a{font-size:var(--text-h2)}', 'a{width:14px}'])
			expect(bauen(css)).toBe(css);
		expect(bauen('a{font-size:9px}', '/x/components/designs/A.svelte')).toBe('a{font-size:9px}');
	});
});
