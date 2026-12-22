import { afterEach, describe, expect, it } from 'vitest';
import '#lib/design/tokens.css';
import { randVerlauf } from './randVerlauf.ts';

describe('randVerlauf', () => {
	let ende = () => {};
	afterEach(() => {
		ende();
		document.body.replaceChildren();
	});

	it('zeigt nur dort einen Verlauf, wo es weitergeht', async () => {
		const reihe = document.createElement('div');
		reihe.style.cssText = 'width:200px;overflow-x:auto;display:flex';
		reihe.innerHTML = '<i style="flex:none;width:150px">x</i>';
		document.body.append(reihe);
		ende = randVerlauf(reihe);
		expect(reihe.dataset.mehr).toBeUndefined();
		reihe.insertAdjacentHTML('beforeend', '<i style="flex:none;width:450px">y</i>');
		await expect.poll(() => reihe.dataset.mehr).toBe('rechts');
		expect(reihe.tabIndex).toBe(0);
		reihe.insertAdjacentHTML('beforeend', '<button style="flex:none">z</button>');
		await expect.poll(() => reihe.getAttribute('tabindex')).toBeNull();
		expect(getComputedStyle(reihe).maskImage).toContain('gradient');
		reihe.scrollLeft = 100;
		await expect.poll(() => reihe.dataset.mehr).toBe('links rechts');
		reihe.scrollLeft = 1000;
		await expect.poll(() => reihe.dataset.mehr).toBe('links');
	});
});
