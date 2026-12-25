import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import '#lib/design/tokens.css';
import BriefBlatt from './BriefBlatt.svelte';
import { startAktionen } from '../../demo/aktionen';
import { briefAusVorlage } from '../../elternbriefe/vorlagen';
import type { BriefKontext } from '../../elternbriefe/platzhalter';
import type { Bezug, BriefVorlageId } from '../../elternbriefe/modell';
import { FOTO_ZUSTIMMUNG } from '../../verwaltung/fotoZustimmung';

/* Block F1: ein Blatt für Vorschau, Lesen und Druck. */
const lager = startAktionen.find((a) => a.id === 'lager-2027')!;
let n = 0;
const brief = (v: BriefVorlageId, bezug: Bezug = { art: 'aktion', id: 'lager-2027' }) =>
	briefAusVorlage(v, bezug, {
		id: 'b-test',
		heute: '2026-12-19',
		zeit: '2026-12-19T10:00',
		von: 'Katrin',
		vonId: 'p-katrin',
		gruppen: ['fuechse'],
		aktion: bezug.art === 'aktion' ? lager : undefined,
		schluessel: () => `k${++n}`
	});
const kontext: BriefKontext = {
	heute: '2026-12-19',
	aktion: lager,
	lager: {
		abfahrt: '2027-07-12',
		rueckkehr: '2027-07-18',
		tage: [
			{ datum: '2027-07-12', titel: 'Ankommen' },
			{ datum: '2027-07-13', titel: 'Waldtag' }
		],
		packliste: [{ kategorie: 'Schlafen', posten: ['Schlafsack', 'Isomatte'] }]
	},
	gruppenNamen: ['Füchse'],
	leitung: ['Katrin', 'Michael'],
	termine: [{ start: '2027-01-15T16:00', titel: 'Faschingsfest', ort: 'Pfarrheim' }]
};

const VERBOTEN = /[→›‹←✓⋯×✕]/u;

describe('BriefBlatt', () => {
	it('Vorschau: offener Platzhalter gelb markiert, Text sauber gefüllt', async () => {
		const { container } = await render(BriefBlatt, {
			brief: brief('lager'),
			kontext,
			modus: 'vorschau'
		});
		const eck = container.querySelector('.art-eckdaten')!;
		const offen = [...eck.querySelectorAll('.eck-zeile')].find((z) => z.querySelector('mark'));
		expect(offen?.querySelector('dt')?.textContent).toBe('Im Notfall');
		expect(offen?.querySelector('mark')?.textContent).toBe('noch eintragen');
		expect(container.textContent).toContain('Liebe Eltern der Füchse,');
		expect(container.querySelector('.betreff')?.textContent).toBe(`Einladung zum ${lager.titel}`);
		expect(container.textContent).not.toMatch(VERBOTEN);
	});

	it('Lesen: keine Markierung, Lücke statt Platzhalter; Anmeldung als Snippet', async () => {
		const knopf = createRawSnippet((frage: () => string) => ({
			render: () => `<button class="anmelden">${frage()}</button>`
		}));
		const { container } = await render(BriefBlatt, {
			brief: brief('lager'),
			kontext,
			modus: 'lesen',
			rueckmeldung: knopf
		});
		expect(container.querySelector('mark')).toBeNull();
		expect(container.querySelector('.luecke')).not.toBeNull();
		expect(container.querySelector('.anmelden')?.textContent).toBe(
			`Mein Kind fährt mit auf das ${lager.titel}.`
		);
		expect(container.textContent).not.toContain('Unterschrift');
	});

	it('Druck: Rückmeldung zum Abtrennen mit Unterschrift, Packliste, Tage', async () => {
		const { container } = await render(BriefBlatt, {
			brief: brief('lager'),
			kontext,
			modus: 'druck'
		});
		const abschnitt = container.querySelector('.art-rueckmeldung')!;
		expect(abschnitt.textContent).toContain('Unterschrift eines Elternteils');
		expect(abschnitt.querySelector('.schnitt')).not.toBeNull();
		expect(container.querySelector('.pack')?.textContent).toContain('Schlafsack');
		expect(container.querySelector('.tage')?.textContent).toContain('Waldtag');
		expect(container.querySelector('.waehlen')).toBeNull();
	});

	it('Foto-Zustimmung im Druck: ein Kästchen, Anmerkung, zwei Unterschriften', async () => {
		const { container } = await render(BriefBlatt, {
			brief: brief('foto', { art: 'keiner' }),
			kontext,
			modus: 'druck'
		});
		const foto = container.querySelector('.art-foto')!;
		expect(foto.querySelectorAll('.kaestchen').length).toBe(1);
		expect(foto.textContent).toContain(FOTO_ZUSTIMMUNG.zustimmung);
		for (const u of FOTO_ZUSTIMMUNG.umfang) expect(foto.textContent).toContain(u);
		expect(foto.textContent).toContain('Anmerkung');
		expect(foto.textContent).toContain('Unterschrift des Kindes');
		expect(foto.textContent).not.toMatch(/verzicht/i);
	});

	it('Jahresbrief: Team und Termine aus dem Zeitraum', async () => {
		const { container } = await render(BriefBlatt, {
			brief: brief('jahr', { art: 'keiner' }),
			kontext,
			modus: 'lesen'
		});
		expect(container.querySelector('.team')?.textContent).toContain('Michael');
		expect(container.querySelector('.termine')?.textContent).toContain('Faschingsfest');
	});

	it('Vorschau: Klick wählt den Baustein, der aktive ist markiert', async () => {
		const b = brief('aktion');
		const onwahl = vi.fn();
		const { container } = await render(BriefBlatt, {
			brief: b,
			kontext,
			modus: 'vorschau',
			aktiv: b.bausteine[1].k,
			onwahl
		});
		const knoepfe = container.querySelectorAll<HTMLButtonElement>('button.waehlen');
		expect(knoepfe.length).toBe(b.bausteine.length);
		expect(knoepfe[1].getAttribute('aria-pressed')).toBe('true');
		expect(knoepfe[1].closest('section')?.classList.contains('aktiv')).toBe(true);
		knoepfe[0].click();
		expect(onwahl).toHaveBeenCalledWith(b.bausteine[0].k);
	});

	describe('Elternabend (Block F2)', () => {
		const abend = {
			titel: 'Elternabend der Füchse',
			datum: '2027-01-19',
			beginn: '19:30',
			ende: '21:00',
			ort: 'Pfarrheim',
			tagesordnung: [
				{ k: 'p1', titel: 'Begrüßung', dauer: 10, wer: 'Katrin' },
				{ k: 'p2', titel: 'Lager', dauer: 25 }
			]
		};
		const abendKontext: BriefKontext = { ...kontext, aktion: undefined, elternabend: abend };
		const einladung = () => brief('elternabend', { art: 'elternabend', id: 'ea-1' });

		it('Tagesordnung mit Uhrzeiten, Name mit Abstand', async () => {
			const { container } = await render(BriefBlatt, {
				brief: einladung(),
				kontext: abendKontext,
				modus: 'lesen'
			});
			const zeilen = [...container.querySelectorAll('.art-tagesordnung li')].map((li) =>
				li.textContent?.replace(/\s+/g, ' ').trim()
			);
			expect(zeilen).toEqual(['19:30Begrüßung(Katrin)', '19:40Lager']);
			const wer = container.querySelector<HTMLElement>('.art-tagesordnung .wer')!;
			expect(parseFloat(getComputedStyle(wer).marginLeft)).toBeGreaterThan(0);
			expect(container.textContent).toContain('Dienstag, 19. Jänner 2027');
			expect(container.textContent).not.toMatch(VERBOTEN);
		});

		it('Lesen: Zusage kommt als Snippet, Druck: Abschnitt zum Ankreuzen', async () => {
			const zusage = createRawSnippet(() => ({ render: () => '<p class="z">Kommt ihr?</p>' }));
			const lesen = await render(BriefBlatt, {
				brief: einladung(),
				kontext: abendKontext,
				modus: 'lesen',
				zusage
			});
			expect(lesen.container.querySelector('.z')?.textContent).toBe('Kommt ihr?');
			lesen.unmount();
			const druck = await render(BriefBlatt, {
				brief: einladung(),
				kontext: abendKontext,
				modus: 'druck'
			});
			const text = druck.container.textContent ?? '';
			expect(text).toContain('Rückmeldung zum Elternabend');
			expect(text).toContain('Wir kommen.');
			expect(text).toContain('Wir kommen leider nicht.');
		});
	});
});
