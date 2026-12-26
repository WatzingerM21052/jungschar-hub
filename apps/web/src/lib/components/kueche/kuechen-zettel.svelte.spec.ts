import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { leereZahlen } from '#lib/kueche.ts';
import KuechenZettel from './KuechenZettel.svelte';

/* Kernregel (Entscheidung 0017): Fehlende Angaben sehen nie wie „keine Allergien“ aus. */
const zeigen = (mehr: object, form: 'leitstand' | 'buehne' | 'tagesblatt') =>
	render(KuechenZettel, { zahlen: { ...leereZahlen(), ...mehr }, form, onnamen: () => {} });

describe.each(['leitstand', 'buehne', 'tagesblatt'] as const)('Küchenzettel: %s', (form) => {
	it('Hat kein Kind eine Karte, steht nur „ohne Angaben“ da', async () => {
		await zeigen({ gesamt: 3, ohneAngabe: 3 }, form);
		await expect.element(page.getByText('3 Kinder ohne Angaben')).toBeVisible();
		expect(document.body.textContent).not.toMatch(/keine Allergie|ohne angekreuzte|isst alles/);
	});

	it('Mit Karten: Allergien, und wer fehlt, steht trotzdem da', async () => {
		await zeigen(
			{
				gesamt: 5,
				ohneAngabe: 1,
				mitAllergie: 2,
				allergene: { G: 2 },
				ernaehrung: { alles: 3, vegetarisch: 1, vegan: 0, offen: 0 }
			},
			form
		);
		await expect.element(page.getByText('1 Kind ohne Angaben')).toBeVisible();
		await expect.element(page.getByText(/Milch/).first()).toBeVisible();
		await expect.element(page.getByText('2 Kinder ohne angekreuzte Allergie.')).toBeVisible();
	});
});
