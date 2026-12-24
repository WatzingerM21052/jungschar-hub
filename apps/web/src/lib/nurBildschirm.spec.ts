import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { nurBildschirm } from '../../nurBildschirm.ts';

const bauen = (css: string) =>
	postcss([nurBildschirm]).process(css, { from: undefined }).css.replace(/\s+/g, '');

describe('nurBildschirm', () => {
	it('Dunkel und Tageszeit gelten nur am Bildschirm', () => {
		expect(bauen(":root[data-modus='dunkel'] .a { color: red }")).toBe(
			"@mediascreen{:root[data-modus='dunkel'].a{color:red}}"
		);
		expect(bauen(":root[data-tageszeit='abend'] .a { color: red }")).toContain('@mediascreen{');
	});
	it('alles andere bleibt, auch „nicht dunkel“', () => {
		for (const css of ['.a{color:red}', ":root:not([data-modus='dunkel']).a{color:red}"])
			expect(bauen(css)).toBe(css);
	});
});
