import { beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import type { KalenderTermin } from '#lib/demo/termine.ts';
import GruppenPunkt from './GruppenPunkt.svelte';
import KindMarke from './KindMarke.svelte';
import TerminZeile from './TerminZeile.svelte';

/*
 * Design-Runde B1 §1: Jede Gruppe hat überall dieselbe Farbe. Terminzeile
 * (Rand links) und Kalender-Punkt nutzen dieselbe Farbe, die Füchse nicht
 * die Farbe des 1. Kindes, Adler und unbekannte Gruppen nicht den Akzent.
 */
const termin = (gruppe: string): KalenderTermin => ({
	id: `t-${gruppe}`,
	start: '2026-10-20T16:00',
	titel: 'Gruppenstunde',
	ort: 'Pfarrheim',
	gruppe
});

async function farben(gruppe: string) {
	const zeile = await render(TerminZeile, { termin: termin(gruppe), nurGruppe: true });
	const punkt = await render(GruppenPunkt, { gruppe });
	const li = zeile.container.querySelector('li')!;
	const i = punkt.container.querySelector('i')!;
	return { rand: getComputedStyle(li).borderLeftColor, punkt: getComputedStyle(i).backgroundColor };
}

function farbeVon(variable: string) {
	const probe = document.createElement('i');
	probe.style.color = `var(${variable})`;
	document.body.append(probe);
	const farbe = getComputedStyle(probe).color;
	probe.remove();
	return farbe;
}

describe('Gruppenfarben in Terminzeile und Kalender-Punkt', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it.each(['fuechse', 'wichtel', 'adler', 'minis', 'pfarre', 'aktion', 'igel'])(
		'%s: Rand der Terminzeile = Kalender-Punkt',
		async (gruppe) => {
			const { rand, punkt } = await farben(gruppe);
			expect(rand).toBe(punkt);
			expect(rand).not.toBe('rgba(0, 0, 0, 0)');
		}
	);

	it('Füchse ≠ 1. Kind, Adler ≠ Akzent, neue Gruppe = neutrales Grau', async () => {
		const fuchs = (await farben('fuechse')).punkt;
		expect(fuchs).not.toBe(farbeVon('--farbe-kind-1'));
		expect((await farben('adler')).punkt).not.toBe(farbeVon('--akzent'));
		expect((await farben('igel')).punkt).toBe(farbeVon('--gruppe-sonst'));
		// Kindermarke nutzt die Kinderfarbe, nicht die Gruppenfarbe.
		const marke = await render(KindMarke, {
			kind: {
				id: 'k',
				vorname: 'Lena',
				nachname: 'B',
				farbe: 'var(--farbe-kind-1)',
				gruppen: ['fuechse']
			}
		});
		const kreis = marke.container.querySelector('span')!;
		expect(getComputedStyle(kreis).backgroundColor).not.toBe(fuchs);
	});
});
