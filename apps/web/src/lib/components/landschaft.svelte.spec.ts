import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import { modusSetzen, modusZuruecksetzen } from '#lib/darstellung/modus.svelte.ts';
import { festeZeitSetzen } from '#lib/darstellung/uhr.svelte.ts';
import Landschaft from './Landschaft.svelte';

/*
 * Startseiten-Landschaft (6.12.): die gezeichneten Ebenen von P6 mit der
 * Tageszeit darüber. Rein dekorativ.
 */
const um = (stunde: number) => new Date(2026, 11, 6, stunde, 0);

afterEach(() => {
	festeZeitSetzen(null);
	modusZuruecksetzen();
});

describe('Landschaft', () => {
	it('ist Dekoration mit den fünf gezeichneten Ebenen', async () => {
		const { container } = await render(Landschaft, { jetzt: um(10) });
		const l = container.querySelector('.landschaft')!;
		expect(l.getAttribute('aria-hidden')).toBe('true');
		expect(getComputedStyle(l).pointerEvents).toBe('none');
		expect(l.querySelector('a, button, [tabindex]')).toBeNull();
		expect([...l.querySelectorAll('.ebene:not(.szene)')].map((e) => e.classList[1])).toEqual([
			'wolken',
			'huegel',
			'wald',
			'lager',
			'boden'
		]);
	});

	it('zeigt eine Szene der Tageszeit, Leuchtendes nur bei Dunkelheit', async () => {
		const tag = await render(Landschaft, { jetzt: um(10), theme: 'wald' });
		await expect
			.poll(() => tag.container.querySelectorAll('.ebene.szene:not(.licht)').length)
			.toBe(1);
		const bild = tag.container.querySelector<HTMLElement>('.ebene.szene .bild')!;
		expect(bild.style.backgroundImage).toMatch(/landschaft\/wald\/szene-vormittag-[a-z]+\.svg/);
		tag.unmount();

		const nacht = await render(Landschaft, {
			jetzt: um(23),
			theme: 'klar',
			szene: 'nachtwanderung'
		});
		const licht = nacht.container.querySelector<HTMLElement>('.ebene.szene.licht .bild');
		expect(licht?.style.backgroundImage).toMatch(/klar\/szene-nacht-nachtwanderung-licht\.svg/);
		nacht.unmount();

		const schlafen = await render(Landschaft, { jetzt: um(23), theme: 'klar', szene: 'schlafen' });
		expect(schlafen.container.querySelector('.ebene.szene.licht')).toBeNull();
	});

	it.each([
		[7, 'morgen', false, false],
		[10, 'vormittag', false, false],
		[15, 'nachmittag', false, false],
		[19, 'abend', false, true],
		[23, 'nacht', true, true]
	] as const)('%i Uhr „%s“: Sterne %s, Feuerschein %s', async (stunde, zeit, sterne, glut) => {
		const { container } = await render(Landschaft, { jetzt: um(stunde) });
		const l = container.querySelector<HTMLElement>('.landschaft')!;
		expect(l.dataset.tageszeit).toBe(zeit);
		expect(!!l.querySelector('.sterne') && !!l.querySelector('.mond')).toBe(sterne);
		expect(!!l.querySelector('.glut')).toBe(glut);
	});

	it('Himmel je Tageszeit: nachts dunkel, am Vormittag der helle Himmel', async () => {
		const tag = (await render(Landschaft, { jetzt: um(10) })).container.querySelector<HTMLElement>(
			'.landschaft'
		)!;
		expect(tag.style.background).toContain('230, 244, 245');
		const nacht = (
			await render(Landschaft, { jetzt: um(23) })
		).container.querySelector<HTMLElement>('.landschaft')!;
		expect(nacht.style.background).not.toContain('230, 244, 245');
	});

	it('folgt der fest gewählten Tageszeit, auch beim Umschalten; `jetzt` behält Vorrang', async () => {
		const zeit = (c: Element) => c.querySelector<HTMLElement>('.landschaft')!.dataset.tageszeit;
		// Fest auf Hell: „Nach Tageszeit“ wäre nachts dunkel, dann gilt die Nachtfassung.
		modusSetzen('hell');
		festeZeitSetzen('morgen');
		const frei = await render(Landschaft);
		expect(zeit(frei.container)).toBe('morgen');
		festeZeitSetzen('abend');
		await expect.poll(() => zeit(frei.container)).toBe('abend');
		const vorgegeben = await render(Landschaft, { jetzt: um(10) });
		expect(zeit(vorgegeben.container)).toBe('vormittag');
	});
});
