import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	MODUS_SCHLUESSEL,
	dunkel,
	istDunkel,
	modus,
	modusAmDokument,
	modusSetzen,
	modusZuruecksetzen
} from './modus.svelte.ts';
import { festeZeitSetzen } from './uhr.svelte.ts';

/* Hell/Dunkel (7.12., #41): eigener Schalter, Standard seit 12.12. „Nach Tageszeit“. */
describe('Hell/Dunkel', () => {
	afterEach(() => {
		modusZuruecksetzen();
		vi.unstubAllGlobals();
	});

	it('Standard ist „Nach Tageszeit“, ohne Eintrag im Speicher', () => {
		expect(modus()).toBe('tageszeit');
		modusSetzen('geraet');
		expect(localStorage.getItem(MODUS_SCHLUESSEL)).toBe('geraet');
		modusSetzen('tageszeit');
		expect(localStorage.getItem(MODUS_SCHLUESSEL)).toBeNull();
	});

	it('„Nach Tageszeit“ ist nur nachts dunkel, egal was das Gerät sagt', () => {
		expect(istDunkel('tageszeit', true, false)).toBe(false);
		expect(istDunkel('tageszeit', false, true)).toBe(true);
	});

	it('„Nach Tageszeit“ mit fester Nacht setzt data-modus', () => {
		festeZeitSetzen('nacht');
		const el = document.createElement('div');
		modusAmDokument('tageszeit', el)();
		expect(el.dataset.modus).toBe('dunkel');
		festeZeitSetzen('vormittag');
		modusAmDokument('tageszeit', el)();
		expect(el.hasAttribute('data-modus')).toBe(false);
		festeZeitSetzen(null);
	});

	it('nachts ist dunkel() gleich beim Laden wahr, bevor das Layout die Darstellung anwendet', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		try {
			// Eigene URL = frisch ausgewertetes Modul (resetModules wirkt im Browser nicht).
			vi.setSystemTime(new Date(2026, 11, 12, 23, 30));
			type M = typeof import('./modus.svelte.ts');
			const frisch = (q: string): Promise<M> =>
				import(/* @vite-ignore */ `./modus.svelte.ts?frisch=${q}`);
			const nachts = await frisch('nacht');
			expect(nachts.dunkel()).toBe(true);
			vi.setSystemTime(new Date(2026, 11, 12, 10, 0));
			const tags = await frisch('tag');
			expect(tags.dunkel()).toBe(false);
		} finally {
			vi.useRealTimers();
		}
	});

	it('„Wie das Gerät“ folgt dem Gerät', () => {
		expect(istDunkel('hell', true)).toBe(false);
		expect(istDunkel('dunkel', false)).toBe(true);
		expect(istDunkel('geraet', true)).toBe(true);
		expect(istDunkel('geraet', false)).toBe(false);
	});

	it('Hell lässt das <html> ohne Attribut, Dunkel setzt data-modus', () => {
		const el = document.createElement('div');
		modusAmDokument('hell', el)();
		expect(el.hasAttribute('data-modus')).toBe(false);
		modusAmDokument('dunkel', el)();
		expect(el.dataset.modus).toBe('dunkel');
		modusAmDokument('hell', el)();
		expect(el.hasAttribute('data-modus')).toBe(false);
	});

	it('„Wie das Gerät“ wechselt mit, wenn das Gerät umschaltet', () => {
		let lauscher: (() => void) | undefined;
		const abfrage = {
			matches: false,
			addEventListener: (_: string, f: () => void) => (lauscher = f),
			removeEventListener: vi.fn()
		};
		vi.stubGlobal('matchMedia', () => abfrage);
		const el = document.createElement('div');
		modusSetzen('geraet');
		const aufraeumen = modusAmDokument('geraet', el);
		expect(el.hasAttribute('data-modus')).toBe(false);
		expect(dunkel()).toBe(false);
		abfrage.matches = true;
		lauscher!();
		expect(el.dataset.modus).toBe('dunkel');
		expect(dunkel()).toBe(true);
		aufraeumen();
		expect(abfrage.removeEventListener).toHaveBeenCalled();
	});
});
