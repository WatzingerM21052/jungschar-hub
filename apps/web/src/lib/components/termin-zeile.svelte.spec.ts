import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { KalenderTermin } from '#lib/demo/termine.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import TerminZeile from './TerminZeile.svelte';

/*
 * Kompakte Terminzeile (Rework P8, Spez. §3): Zeit, Titel, Ort und Hinweis,
 * dazu die Marke mit Kind und Gruppe. Schmal teilen sich Ort und Marke eine
 * Zeile, „Abgesagt“ steht neben dem Titel.
 */
const termin = (teile: Partial<KalenderTermin> = {}): KalenderTermin => ({
	id: 't-test',
	start: '2026-11-20T16:00',
	ende: '2026-11-20T17:30',
	titel: 'Gruppenstunde Füchse',
	ort: 'Pfarrheim',
	gruppe: 'fuechse',
	...teile
});

async function zeigen(t: KalenderTermin, nurGruppe = false) {
	const { container } = await render(TerminZeile, { termin: t, nurGruppe });
	return container.querySelector('li')!;
}

describe('TerminZeile', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
	});

	it('nennt Zeit, Titel, Ort und in der Marke Kinder und Gruppe', async () => {
		const li = await zeigen(termin({ hinweis: 'Hausschuhe mitnehmen' }));
		expect(li.classList.contains('zeile')).toBe(true);
		expect(li.classList.contains('gruppe-fuechse')).toBe(true);
		expect(li.querySelector('.zeit')!.textContent).toContain('16:00');
		expect(li.querySelector('.zeit')!.textContent).toContain('17:30');
		expect(li.querySelector('.titel')!.textContent!.trim()).toBe('Gruppenstunde Füchse');
		expect(li.querySelector('.ort')!.textContent).toBe('Pfarrheim · Hausschuhe mitnehmen');
		expect(li.querySelector('.marke')!.textContent).toContain('Lena, Jonas · Gruppe Füchse');
		// Ort und Marke stehen gemeinsam in der zweiten Zeile.
		expect(li.querySelector('.meta')!.contains(li.querySelector('.marke'))).toBe(true);
		expect(li.querySelector('.meta')!.contains(li.querySelector('.ort'))).toBe(true);
	});

	it('ohne Ort und Hinweis gibt es keine leere Ortszeile', async () => {
		const li = await zeigen(termin({ ort: '', hinweis: undefined }));
		expect(li.querySelector('.ort')).toBeNull();
		expect(li.querySelector('.marke')).not.toBeNull();
	});

	it('Leitungsansicht: nur die Gruppe, keine Kinder', async () => {
		demo.rolle = 'leitung';
		const li = await zeigen(termin(), true);
		expect(li.querySelector('.marke')!.textContent!.trim()).toBe('Gruppe Füchse');
		expect(li.querySelectorAll('.marke .kind')).toHaveLength(0);
	});

	it('abgesagt: durchgestrichen, „Abgesagt“ steht neben dem Titel', async () => {
		demo.abgesagt = ['t-test'];
		const li = await zeigen(termin());
		expect(li.classList.contains('abgesagt')).toBe(true);
		const kopf = li.querySelector('.kopf')!;
		expect(kopf.querySelector('.abgesagt-hinweis')!.textContent).toBe('Abgesagt');
		expect(getComputedStyle(li.querySelector('.titel')!).textDecorationLine).toBe('line-through');
	});

	it('Aktions-Termin verlinkt zur Aktion', async () => {
		const li = await zeigen(termin({ gruppe: 'aktion', aktionId: 'lager-2027', titel: 'Lager' }));
		expect(li.querySelector('.titel a')!.getAttribute('href')).toMatch(/\/aktionen\/lager-2027$/);
	});

	it('am Handy bleibt eine einfache Zeile kompakt (höchstens 72 px)', async () => {
		await page.viewport(390, 800);
		try {
			const li = await zeigen(termin());
			expect(li.getBoundingClientRect().height).toBeLessThanOrEqual(72);
		} finally {
			await page.viewport(1280, 800);
		}
	});
});

describe('TerminZeile: Gottesdienste und Dienstwoche (E-P9a-5)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
		demo.dienstwochen = [
			{ id: 'dw-jonas', beginn: '2026-11-15', minis: ['k-jonas'], veroeffentlicht: true },
			{ id: 'dw-andere', beginn: '2026-11-22', minis: ['k-theo'], veroeffentlicht: true }
		];
		demo.vertretungen = [];
	});
	const messe = (id: string, start: string) =>
		termin({
			id,
			start,
			ende: undefined,
			titel: 'Abendmesse',
			ort: 'Pfarrkirche',
			gruppe: 'minis',
			gottesdienst: true
		});

	it('in der eigenen Dienstwoche: Pille mit Namen und Kind-Marke', async () => {
		const li = await zeigen(messe('m-1118', '2026-11-18T18:30'));
		expect(li.querySelector('.dienst-pille')!.textContent).toBe('Dienstwoche von Jonas');
		expect(li.querySelector('.marke')!.textContent).toContain('Jonas · Minis');
	});

	it('außerhalb der Dienstwoche: sichtbar, aber ohne Pille und ohne Kind', async () => {
		const li = await zeigen(messe('m-x', '2026-11-25T18:30'));
		expect(li.querySelector('.dienst-pille')).toBeNull();
		expect(li.querySelector('.marke')!.textContent!.trim()).toBe('Minis');
	});

	it('wer bestätigt vertreten wird, dient nicht: keine Marke', async () => {
		demo.vertretungen = [
			{
				id: 'v',
				dienstwocheId: 'dw-jonas',
				gottesdienstId: 'm-1118',
				von: 'k-jonas',
				uebernimmt: 'k-theo',
				bestaetigt: true
			}
		];
		const li = await zeigen(messe('m-1118', '2026-11-18T18:30'));
		expect(li.querySelector('.dienst-pille')).toBeNull();
	});

	it('Jugendliche: „Deine Dienstwoche“', async () => {
		anmelden('jugend');
		demo.dienstwochen[0].minis = ['k-sophie'];
		const li = await zeigen(messe('m-1118', '2026-11-18T18:30'));
		expect(li.querySelector('.dienst-pille')!.textContent).toBe('Deine Dienstwoche');
	});

	it('Kalender-Liste: schon vorbei → ausgegraut mit „Vorbei“, sonst nicht (Punkt 7)', async () => {
		const zeile = async (jetzt: string, t = termin()) => {
			const { container } = await render(TerminZeile, { termin: t, jetzt: new Date(jetzt) });
			return container.querySelectorAll('li')[container.querySelectorAll('li').length - 1];
		};
		const vorher = await zeile('2026-11-20T17:00');
		expect(vorher.classList.contains('vorbei')).toBe(false);
		expect(vorher.textContent).not.toContain('Vorbei');
		const danach = await zeile('2026-11-20T17:30');
		expect(danach.classList.contains('vorbei')).toBe(true);
		expect(danach.querySelector('.vorbei-hinweis')!.textContent).toBe('Vorbei');
		// Ohne Ende gilt eine Stunde ab Beginn.
		const ohneEnde = termin({ ende: undefined });
		expect((await zeile('2026-11-20T16:59', ohneEnde)).classList.contains('vorbei')).toBe(false);
		expect((await zeile('2026-11-20T17:00', ohneEnde)).classList.contains('vorbei')).toBe(true);
		// Abgesagt bleibt abgesagt, nicht zusätzlich „Vorbei“.
		demo.abgesagt.push('t-test');
		const abgesagt = await zeile('2026-11-20T18:00');
		expect(abgesagt.classList.contains('vorbei')).toBe(false);
	});
});
