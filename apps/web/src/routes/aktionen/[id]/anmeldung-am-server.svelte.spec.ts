import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { startAktionen } from '#lib/demo/aktionen.ts';
import { druck } from '#lib/drucken.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { serverAktionenSetzen } from '#lib/echt/aktionen.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import type { AktionenStand } from '#lib/testraum/aktionen.ts';
import type { KontoStand } from '#lib/testraum/konto.ts';
import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';
import Liste from '../+page.svelte';
import Detail from './+page.svelte';

/* Echtes Konto (Entscheidung 0016): Anmeldungen kommen vom Server, nie aus dem Demo-Zustand. */
vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: () => {},
	afterNavigate: () => {}
}));
const lager = {
	...structuredClone(startAktionen[0]),
	id: 'a1',
	titel: 'Seelager',
	beginn: '2099-07-01T09:00',
	ende: '2099-07-03T12:00',
	anmeldeschluss: '2099-06-01',
	plaetze: 2,
	angemeldet: 0
};
let stand: AktionenStand;
let absage: [number, unknown] | undefined;
let netz = true;
let listenRufe = 0;
const konto = (rollen: KontoStand['rollen'], stark = false) =>
	({ id: 'z', name: 'Eva', stark, rollen, kinder: [], anfragen: [] }) as unknown as KontoStand;

beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	demo.rolle = demo.hauptrolle = 'eltern';
	demo.aktionen = [];
	kontoStand.wert = konto([]);
	absage = undefined;
	netz = true;
	listenRufe = 0;
	stand = {
		aktionen: [structuredClone(lager)],
		meine: [],
		kinder: [
			{ id: 'k1', vorname: 'Ida', selbst: false, karte: true },
			{ id: 'k2', vorname: 'Max', selbst: false, karte: false }
		]
	};
	vi.stubGlobal('fetch', async (adresse: string, init?: RequestInit) => {
		if (!netz) throw new TypeError('offline');
		const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
		const pfad = new URL(adresse, location.href).pathname;
		if (pfad === '/api/aktionen') return json(stand);
		if (pfad === '/api/fahrten') return json({ darf: [], fahrten: [] });
		const { kind } = JSON.parse(String(init?.body ?? '{}')) as { kind: string };
		if (absage) return json(absage[1], absage[0]);
		if (pfad.endsWith('/liste')) {
			listenRufe++;
			return json({
				zahl: 3,
				kinder: [
					{ kind: 'k9', vorname: 'Lea', nachname: 'Test', wartet: false, gruppen: ['Füchse'] }
				]
			});
		}
		stand.meine = stand.meine.filter((m) => m.kind !== kind);
		if (pfad.endsWith('/anmelden'))
			stand.meine.push({ aktion: 'a1', kind, wartet: false, team: '' });
		stand.aktionen[0].angemeldet = stand.meine.length;
		return json({ zahl: stand.meine.length, dabei: true, wartet: false, team: '' });
	});
	serverAktionenSetzen(structuredClone(stand));
});
afterEach(() => {
	vi.unstubAllGlobals();
	geraet.echt = false;
	kontoStand.wert = undefined;
	serverAktionenSetzen(null);
	demoZuruecksetzen();
});
const zeigen = () => render(Detail, { data: { id: 'a1' } } as never);
const anzeige = () => page.getByRole('list', { name: 'Anmeldestand' });

describe('Anmeldung am Server', () => {
	it('Familie meldet an und ab, nichts davon landet im Demo-Zustand', async () => {
		const termine = JSON.stringify(demo.termine);
		await zeigen();
		await page.getByRole('button', { name: 'Ida anmelden' }).click();
		await expect.element(page.getByRole('link', { name: 'Notfallkarte öffnen' })).toBeVisible();
		expect(document.body.textContent).not.toContain('Ohne Notfallkarte');
		await page.getByRole('button', { name: 'Verbindlich anmelden' }).click();
		await expect.element(anzeige().getByText('Ida angemeldet')).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Max anmelden' })).toBeVisible();
		await anzeige().getByRole('button', { name: 'Abmelden' }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Abmelden' }).click();
		await expect.element(anzeige().getByText('Ida – nicht angemeldet')).toBeVisible();
		expect(demo.aktionAnmeldungen).toEqual([]);
		expect(JSON.stringify(demo.termine)).toBe(termine);
		expect(listenRufe).toBe(0);
	});

	it('Ohne Notfallkarte steht das vor dem Anmelden da', async () => {
		await zeigen();
		await page.getByRole('combobox', { name: 'Wen anmelden?' }).click();
		await page.getByRole('option', { name: 'Max' }).click();
		await page.getByRole('button', { name: 'Max anmelden' }).click();
		await expect.element(page.getByText(/Ohne Notfallkarte weiß das Küchenteam/)).toBeVisible();
	});

	it('Sagt der Server Nein, bleibt der Dialog mit dem Grund offen', async () => {
		absage = [409, { fehler: 'geschlossen' }];
		await zeigen();
		await page.getByRole('button', { name: 'Ida anmelden' }).click();
		await page.getByRole('button', { name: 'Verbindlich anmelden' }).click();
		await expect.element(page.getByText(/^Die Anmeldung ist schon beendet/)).toBeVisible();
		expect(document.querySelector('dialog[open]')).not.toBeNull();
	});

	it('Warteliste steht auch so da', async () => {
		stand.meine = [{ aktion: 'a1', kind: 'k1', wartet: true, team: '' }];
		serverAktionenSetzen(structuredClone(stand));
		await render(Liste);
		await expect.element(page.getByText('Ida auf der Warteliste')).toBeVisible();
	});

	it('Ohne Verbindung heißt es nicht „keine Aktionen“, ein neuer Versuch hilft', async () => {
		netz = false;
		serverAktionenSetzen(null);
		await render(Liste);
		await expect.element(page.getByText('Anmeldungen gerade nicht erreichbar')).toBeVisible();
		expect(document.body.textContent).not.toContain('Gerade keine Aktionen');
		netz = true;
		await page.getByRole('button', { name: 'Noch einmal versuchen' }).click();
		await expect.element(page.getByRole('heading', { name: 'Seelager' })).toBeVisible();
	});

	it('Gruppenleitung sieht ihre Kinder, und die Zahl der übrigen, ohne Aussage zu Allergien', async () => {
		kontoStand.wert = konto([{ art: 'gl', gruppe: 'g', gruppenname: 'Füchse' }], true);
		// Die Leitung liest Aktionen aus den Inhalten, die sie selbst pflegt (Entscheidung 0036).
		demo.aktionen = [structuredClone(lager)];
		await zeigen();
		await expect.element(page.getByText('Lea Test', { exact: true })).toBeVisible();
		await expect.element(page.getByText('Dazu 2 Kinder aus anderen Gruppen.')).toBeVisible();
		expect(document.body.textContent).not.toMatch(/Keine Allergien|isst alles/i);
		// Das Infoblatt für Familien druckt nie die Namen mit.
		await expect
			.element(page.getByRole('button', { name: 'Liste drucken' }))
			.not.toBeInTheDocument();
		druck.an = true;
		await expect.poll(() => document.querySelectorAll('.druckblatt').length).toBe(1);
		expect(document.querySelector('.druckblatt')?.textContent).not.toContain('Lea');
		druck.an = false;
	});
});

describe('Geschwister gemeinsam anmelden', () => {
	const dialogText = () => document.querySelector('dialog[open]')?.textContent ?? '';
	const beide = async () => {
		await zeigen();
		await page.getByRole('button', { name: 'Ida anmelden' }).click();
		await page.getByRole('checkbox', { name: 'Max' }).click();
		await expect
			.element(page.getByRole('heading', { name: 'Ida und Max anmelden?' }))
			.toBeVisible();
	};
	const senden = () => page.getByRole('button', { name: 'Verbindlich anmelden' }).click();

	it('ohne Häkchen kommt nur das gewählte Kind mit', async () => {
		await zeigen();
		await page.getByRole('button', { name: 'Ida anmelden' }).click();
		await expect.element(page.getByRole('checkbox', { name: 'Max' })).not.toBeChecked();
		await senden();
		await expect.element(anzeige().getByText('Ida angemeldet')).toBeVisible();
		expect(stand.meine.map((m) => m.kind)).toEqual(['k1']);
	});

	it('meldet beide an und nennt, bei wem die Notfallkarte fehlt', async () => {
		await beide();
		await expect.element(page.getByText(/Bei Max fehlt die Notfallkarte/)).toBeVisible();
		await senden();
		await expect.element(anzeige().getByText('Max angemeldet')).toBeVisible();
		expect(stand.meine.map((m) => m.kind)).toEqual(['k1', 'k2']);
	});

	it('sagt vorher, wer beim letzten Platz auf die Warteliste kommt', async () => {
		stand.aktionen[0].angemeldet = 1;
		serverAktionenSetzen(structuredClone(stand));
		await beide();
		await expect.element(page.getByRole('status')).toBeVisible();
		expect(dialogText().replace(/\s+/g, ' ')).toContain(
			'Nur noch 1 Platz ist frei. Max kommt auf die Warteliste.'
		);
	});

	it('klappt das zweite nicht, bleibt das erste angemeldet und nur das zweite offen', async () => {
		const echt = globalThis.fetch;
		let nein = true;
		const versuche: string[] = [];
		vi.stubGlobal('fetch', async (adresse: string, init?: RequestInit) => {
			if (String(adresse).endsWith('/anmelden')) {
				const { kind } = JSON.parse(String(init?.body)) as { kind: string };
				versuche.push(kind);
				if (nein && kind === 'k2') return new Response('{"fehler":"geschlossen"}', { status: 409 });
			}
			return echt(adresse, init);
		});
		await beide();
		await senden();
		await expect.element(page.getByRole('alert')).toBeVisible();
		expect(dialogText()).toContain('Ida angemeldet. Bei Max nicht:');
		await expect.element(page.getByRole('heading', { name: 'Max anmelden?' })).toBeVisible();
		nein = false;
		await senden();
		await expect.element(anzeige().getByText('Max angemeldet')).toBeVisible();
		expect(versuche).toEqual(['k1', 'k2', 'k2']);
	});
});

describe('Aktion teilen', () => {
	it('zeigt den Text mit Link, ohne die Namen der Kinder', async () => {
		await zeigen();
		await page.getByRole('button', { name: 'Teilen', exact: true }).click();
		const feld = page.getByRole('textbox', { name: 'Text zum Weiterschicken' });
		await expect.element(feld).toBeVisible();
		const text = (feld.element() as HTMLTextAreaElement).value;
		expect(text).toMatch(/^Seelager\n/);
		expect(text).toMatch(/Anmeldung bis 1\. Juni: \S+\/aktionen\/a1$/);
		expect(text).not.toMatch(/Ida|Max/);
	});
});
