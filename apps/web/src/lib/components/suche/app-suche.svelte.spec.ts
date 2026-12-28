import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { goto } from '$app/navigation';
import Kopfleiste from '#lib/components/Kopfleiste.svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

const feld = () => page.getByRole('combobox', { name: 'Suchen' });
const optionen = () => page.getByRole('option');

beforeEach(() => {
	demoZuruecksetzen();
	vi.mocked(goto).mockClear();
});
afterEach(() => {
	vi.unstubAllGlobals();
	geraet.echt = false;
	kontoStand.wert = undefined;
	demoZuruecksetzen();
});

describe('PC', () => {
	beforeEach(async () => {
		await page.viewport(1440, 900);
		anmelden('eltern');
		await render(Kopfleiste, { pc: true });
	});

	it('Strg + K öffnet, Pfeile wandern, Enter führt hin, Escape schließt', async () => {
		await userEvent.keyboard('{Control>}k{/Control}');
		await expect.element(feld()).toHaveFocus();
		await expect.element(page.getByText('Oft gebraucht')).toBeVisible();
		await userEvent.keyboard('hilfe');
		await expect.element(optionen().first()).toHaveAttribute('aria-selected', 'true');
		await userEvent.keyboard('{Escape}');
		await expect.element(feld()).toHaveAttribute('aria-expanded', 'false');
		await expect.element(feld()).toHaveValue('');
		await userEvent.keyboard('hilfe{Enter}');
		expect(goto).toHaveBeenCalledWith(expect.stringMatching(/\/hilfe$/));
		await expect.element(feld()).toHaveAttribute('aria-expanded', 'false');
	});

	it('Strg + K bleibt still, solange ein anderer Dialog offen ist', async () => {
		const d = document.createElement('dialog');
		document.body.append(d);
		d.showModal();
		await userEvent.keyboard('{Control>}k{/Control}');
		await expect.element(feld()).toHaveAttribute('aria-expanded', 'false');
		d.remove();
	});

	it('öffnet sich die Glocke, geht die Suche zu', async () => {
		await feld().click();
		await expect.element(feld()).toHaveAttribute('aria-expanded', 'true');
		await page.getByRole('button', { name: /^Benachrichtigungen/ }).click();
		await expect.element(feld()).toHaveAttribute('aria-expanded', 'false');
	});

	it('nichts gefunden', async () => {
		await feld().fill('xyzq');
		await expect.element(page.getByText('Nichts gefunden.')).toBeVisible();
		expect(optionen().elements()).toHaveLength(0);
	});
});

describe('Handy', () => {
	it('die Lupe öffnet die Suche mit Fokus im Feld, der Pfeil schließt sie', async () => {
		await page.viewport(390, 844);
		anmelden('eltern');
		await render(Kopfleiste);
		await page.getByRole('button', { name: 'Suche öffnen' }).click();
		await expect.element(feld()).toHaveFocus();
		await feld().fill('hilfe');
		await expect.element(optionen().first()).toBeVisible();
		await page.getByRole('button', { name: 'Suche schließen' }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await page.getByRole('button', { name: 'Suche öffnen' }).click();
		await expect.element(feld()).toHaveValue('');
	});
});

describe('echte Leitung', () => {
	const alsLeitung = () => {
		geraet.echt = true;
		demo.rolle = demo.hauptrolle = 'eltern';
		kontoStand.wert = {
			stark: true,
			testbereich: false,
			name: 'Probe',
			email: 'a@example.org',
			rollen: [{ art: 'gl', gruppe: 'g', gruppenname: 'Bären' }],
			kinder: [],
			anfragen: []
		} as unknown as NonNullable<typeof kontoStand.wert>;
	};
	const kinder = {
		gruppen: [{ id: 'g', name: 'Bären', leitung: true }],
		kinder: [
			{
				id: 'k1',
				vorname: 'Paula',
				nachname: 'Probe',
				rufname: '',
				status: 'aktiv',
				gruppen: ['g'],
				leitung: true
			}
		],
		weiter: null
	};

	it('holt die Kinder erst beim Öffnen und merkt sie sich danach nicht', async () => {
		await page.viewport(1440, 900);
		const rufe: string[] = [];
		vi.stubGlobal('fetch', async (url: string) => {
			rufe.push(String(url));
			return Response.json(kinder);
		});
		alsLeitung();
		await render(Kopfleiste, { pc: true });
		expect(rufe.filter((u) => u.includes('/api/kinder'))).toHaveLength(0);
		await feld().fill('paula');
		await expect.element(page.getByRole('option', { name: /Paula Probe/ })).toBeVisible();
		expect(rufe.filter((u) => u.includes('/api/kinder'))).toHaveLength(1);
		// Das Suchwort verlässt das Gerät nie.
		expect(rufe.some((u) => /paula/i.test(u))).toBe(false);
		expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('Paula');
		await userEvent.keyboard('{Escape}');
		await feld().click();
		expect(rufe.filter((u) => u.includes('/api/kinder'))).toHaveLength(2);
	});

	it('ohne Verbindung steht da, dass etwas fehlt', async () => {
		await page.viewport(1440, 900);
		vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('offline')));
		alsLeitung();
		await render(Kopfleiste, { pc: true });
		await feld().fill('paula');
		await expect.element(page.getByText(/gerade nicht erreichbar/)).toBeVisible();
	});
});
