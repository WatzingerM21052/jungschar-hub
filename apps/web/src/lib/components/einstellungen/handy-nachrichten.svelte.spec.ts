import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { handy, handyLaden } from '#lib/pwa/handyNachrichten.svelte.ts';
import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';
import HandyNachrichten from './HandyNachrichten.svelte';

/* Nachrichten aufs Handy (Entscheidung 0055): dieses Gerät, mit Erlaubnis des Browsers. */
const THEMEN = vi.hoisted(() => ({
	...{ absagen: true, aenderungen: true, dienste: true },
	...{ termine: false, neuigkeiten: false, anfragen: false }
}));
const gesendet = vi.hoisted(() => [] as [string, unknown][]);
const server = vi.hoisted(() => ({ adresse: null as string | null }));
vi.mock('#lib/testraum/konto.ts', async (echt) => ({
	...(await echt<object>()),
	holen: async () => ({ moeglich: true, schluessel: 'BAEC', themen: THEMEN, ...server }),
	ruf: async (pfad: string, daten: unknown) => {
		gesendet.push([pfad, daten]);
		return { art: 'ok', daten: {} };
	}
}));
let erlaubt: NotificationPermission;
let abo: { endpoint: string; options: object; unsubscribe: () => Promise<boolean> } | null;
const ADRESSE = 'https://fcm.googleapis.com/fcm/send/a';

beforeEach(() => {
	gesendet.length = 0;
	server.adresse = null;
	abo = null;
	erlaubt = 'default';
	localStorage.removeItem('jungschar-hub:handy-nachrichten');
	kontoStand.wert = { id: 'z-1', rollen: [] } as unknown as typeof kontoStand.wert;
	Object.assign(handy, { moeglich: true, schluessel: 'BAEC', an: false, themen: { ...THEMEN } });
	const pushManager = {
		getSubscription: async () => abo,
		subscribe: async () =>
			(abo = {
				...{ endpoint: ADRESSE, options: {} },
				unsubscribe: async () => ((abo = null), true)
			})
	};
	const sw = { pushManager };
	vi.spyOn(navigator.serviceWorker, 'ready', 'get').mockResolvedValue(sw as never);
	vi.spyOn(navigator.serviceWorker, 'getRegistration').mockResolvedValue(sw as never);
	vi.spyOn(Notification, 'permission', 'get').mockImplementation(() => erlaubt);
});
afterEach(() => {
	vi.restoreAllMocks();
	kontoStand.wert = undefined;
});
const antwortet = (wie: NotificationPermission) =>
	vi.spyOn(Notification, 'requestPermission').mockImplementation(async () => (erlaubt = wie));
const geraetSchalter = () => page.getByRole('switch', { name: /Auf diesem Gerät/ });

it('schaltet ein und aus, die Themen gibt es erst danach', async () => {
	antwortet('granted');
	await render(HandyNachrichten);
	expect(page.getByRole('switch').elements()).toHaveLength(1);
	await geraetSchalter().click();
	await expect.element(geraetSchalter()).toBeChecked();
	const thema = (name: string) => page.getByRole('switch', { name });
	await expect.element(thema('Infos und Elternbriefe')).not.toBeChecked();
	// Ohne Mini und ohne Leitung gibt es dazu auch nichts zu melden.
	expect(thema('Ministrieren').elements()).toHaveLength(0);
	expect(thema('Anfragen').elements()).toHaveLength(0);
	await thema('Absagen').click();
	await expect.element(thema('Absagen')).not.toBeChecked();
	await thema('Infos und Elternbriefe').click();
	await expect.element(thema('Infos und Elternbriefe')).toBeChecked();
	await geraetSchalter().click();
	await expect.element(geraetSchalter()).not.toBeChecked();
	expect(gesendet).toEqual([
		['/an', { adresse: ADRESSE }],
		['/thema', { thema: 'absagen', an: false }],
		['/thema', { thema: 'neuigkeiten', an: true }],
		['/aus', {}]
	]);
	expect(abo).toBeNull();
});

it('sagt, wenn der Browser es sperrt', async () => {
	antwortet('denied');
	await render(HandyNachrichten);
	await geraetSchalter().click();
	await expect.element(page.getByRole('status')).toBeVisible();
	await expect.element(geraetSchalter()).not.toBeChecked();
	await expect.element(geraetSchalter()).toBeDisabled();
	expect(gesendet).toEqual([]);
});

it('gilt nach einem neuen Login weiter, aber nur für dasselbe Konto', async () => {
	erlaubt = 'granted';
	localStorage.setItem('jungschar-hub:handy-nachrichten', 'z-1');
	await handyLaden('z-2');
	expect([gesendet, handy.an]).toEqual([[], false]);
	await handyLaden('z-1');
	expect(gesendet).toEqual([['/an', { adresse: ADRESSE }]]);
	expect(handy.an).toBe(true);
	server.adresse = ADRESSE;
	await handyLaden('z-1');
	expect(gesendet).toHaveLength(1);
});

it('zeigt der Leitung auch Anfragen', async () => {
	kontoStand.wert = { id: 'z-1', rollen: [{ art: 'gl' }] } as unknown as typeof kontoStand.wert;
	handy.an = true;
	erlaubt = 'granted';
	await render(HandyNachrichten);
	await expect.element(page.getByRole('switch', { name: 'Anfragen' })).toBeVisible();
});
