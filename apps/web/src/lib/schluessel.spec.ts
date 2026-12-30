import { expect, it } from 'vitest';
import { neuerSchluessel, schluesselFreihalten } from './schluessel';

it('vergibt nach dem Weitermachen keinen Schlüssel doppelt', () => {
	const a = neuerSchluessel();
	schluesselFreihalten({
		einstieg: { schluessel: a + 4 },
		posten: [{ schluessel: a + 9 }],
		x: null
	});
	expect(neuerSchluessel()).toBe(a + 10);
	schluesselFreihalten([{ schluessel: 1 }]);
	expect(neuerSchluessel()).toBe(a + 11);
});
