import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { handy, handyLaden } from '#lib/pwa/handyNachrichten.svelte.ts';
import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';
import HandyNachrichten from './HandyNachrichten.svelte';

/* Nachrichten aufs Handy (Entscheidung 0055): dieses Gerät, mit Erlaubnis des Browsers. */
const gesendet = vi.hoisted(() => [] as [string, unknown][]);
const server = vi.hoisted(() => ({ adresse: null as string | null }));
vi.mock('#lib/testraum/konto.ts', async (echt) => ({
	...(await echt<object>()),
	holen: async () => ({ moeglich: true, schluessel: 'BAEC', dienste: true, ...server }),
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
	kontoStand.wert = { id: 'z-1' } as typeof kontoStand.wert;
	Object.assign(handy, { moeglich: true, schluessel: 'BAEC', an: false, dienste: true });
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

it('schaltet ein und aus, Ministrieren gibt es erst danach', async () => {
	antwortet('granted');
	await render(HandyNachrichten);
	expect(page.getByRole('switch', { name: /Ministrieren/ }).elements()).toHaveLength(0);
	await geraetSchalter().click();
	await expect.element(geraetSchalter()).toBeChecked();
	await page.getByRole('switch', { name: /Ministrieren/ }).click();
	await expect.element(page.getByRole('switch', { name: /Ministrieren/ })).not.toBeChecked();
	await geraetSchalter().click();
	await expect.element(geraetSchalter()).not.toBeChecked();
	expect(gesendet).toEqual([
		['/an', { adresse: ADRESSE }],
		['/dienste', { an: false }],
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
