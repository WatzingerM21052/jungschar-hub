import { expect, test } from '../lib/e2e-hilfen';

/* Nachrichten aufs Handy (Entscheidung 0055): Der Push-Dienst weckt den Service Worker ohne Inhalt. */
test.use({ serviceWorkers: 'allow', permissions: ['notifications'] });

test('nach dem Wecken erscheint, was der Server sagt, sonst ein allgemeiner Satz', async ({
	page,
	context,
	baseURL
}) => {
	let meldungen: object[] | null = [
		{ nr: 7, titel: 'Abgesagt: Jungscharstunde', text: 'Sa., 9. Jänner, 16:00', weg: '/kalender' }
	];
	await context.route('**/api/push/neues', (r) =>
		meldungen ? r.fulfill({ json: { meldungen } }) : r.abort()
	);
	const cdp = await context.newCDPSession(page);
	const nummern: string[] = [];
	cdp.on('ServiceWorker.workerRegistrationUpdated', (e) =>
		nummern.push(...e.registrations.map((r) => r.registrationId))
	);
	await cdp.send('ServiceWorker.enable');
	await page.goto('/');
	await page.evaluate(async () => void (await navigator.serviceWorker.ready));
	await expect.poll(() => nummern.length).toBeGreaterThan(0);
	const wecken = () =>
		cdp.send('ServiceWorker.deliverPushMessage', {
			...{ origin: baseURL!, registrationId: nummern.at(-1)!, data: '' }
		});
	// Der Testbrowser ohne Fenster zeigt keine Benachrichtigungen: mitschreiben statt zeigen.
	const arbeiter = context.serviceWorkers()[0];
	await arbeiter.evaluate(() => {
		const sw = globalThis as unknown as {
			registration: ServiceWorkerRegistration;
			gezeigt: unknown[][];
		};
		sw.gezeigt = [];
		sw.registration.showNotification = async (titel, o) =>
			void sw.gezeigt.push([titel, o?.body, o?.data]);
	});
	const gezeigt = () =>
		arbeiter.evaluate(() => (globalThis as unknown as { gezeigt: string[][] }).gezeigt);
	await wecken();
	await expect
		.poll(gezeigt)
		.toEqual([['Abgesagt: Jungscharstunde', 'Sa., 9. Jänner, 16:00', '/kalender']]);
	meldungen = null;
	await wecken();
	await expect
		.poll(async () => (await gezeigt()).map((n) => n[0]))
		.toEqual(['Abgesagt: Jungscharstunde', 'Jungschar-Hub']);
});
