import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Page } from '@playwright/test';
import { expect, test } from '../lib/e2e-hilfen';

/*
 * „Neue Version verfügbar“ (27.12.): Die Meldung kam auch, wenn die Seite schon
 * neu war, und nach „Aktualisieren“ gleich noch einmal. Ein kleiner Server
 * reicht die Vorschau durch und tauscht die Versionsnummer, wie ein Deploy.
 */
test.use({ serviceWorkers: 'allow' });
// Jeder Deploy lädt das ganze App-Paket neu.
test.setTimeout(90_000);

let server: Server;
let adresse = '';
/** So viel höher als die gebaute Version ist die gerade ausgelieferte. */
let deploy = 0;
let gebaut = '';
const jetzt = () => String(Number(gebaut) + deploy);

test.beforeEach(async ({ baseURL }) => {
	deploy = 0;
	gebaut = ((await (await fetch(`${baseURL}/_app/version.json`)).json()) as { version: string })
		.version;
	const gemerkt = new Map<string, { status: number; typ: string; roh: Buffer }>();
	server = createServer((anfrage, antwort) => {
		void (async () => {
			let da = gemerkt.get(anfrage.url!);
			if (!da) {
				const r = await fetch(baseURL + anfrage.url!, { redirect: 'manual' });
				da = {
					status: r.status,
					typ: r.headers.get('content-type') ?? '',
					roh: Buffer.from(await r.arrayBuffer())
				};
				gemerkt.set(anfrage.url!, da);
			}
			const { status, typ } = da;
			let inhalt = da.roh;
			if (/html|service-worker/.test(typ + anfrage.url))
				inhalt = Buffer.from(inhalt.toString('utf8').replaceAll(gebaut, jetzt()));
			antwort.writeHead(status, { 'content-type': typ, 'cache-control': 'no-cache' });
			antwort.end(inhalt);
		})().catch(() => antwort.destroy());
	});
	await new Promise<void>((da) => server.listen(0, '127.0.0.1', da));
	adresse = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
test.afterEach(() => {
	server.closeAllConnections();
	server.close();
});

const hinweis = (p: Page) => p.getByRole('group', { name: 'Neue Version' });
const bereit = (p: Page) =>
	p.waitForFunction(async () => {
		await navigator.serviceWorker.ready;
		return !!navigator.serviceWorker.controller;
	});
/** Wartet, bis der Service Worker des letzten Deploys allein übrig ist. */
const uebernommen = (p: Page) =>
	expect
		.poll(
			() =>
				p.evaluate(async () => {
					const r = await navigator.serviceWorker.getRegistration();
					const speicher = (await caches.keys()).filter((n) => n.startsWith('hub-'));
					return r?.waiting || r?.installing ? ['wartet noch'] : speicher;
				}),
			{ timeout: 45_000 }
		)
		.toEqual([`hub-${jetzt()}`]);

test('Wer die App nach einem Deploy öffnet, hat die neue Version schon: keine Meldung', async ({
	page
}) => {
	await page.goto(`${adresse}/hilfe`);
	await bereit(page);
	deploy = 1000;
	await page.goto(`${adresse}/impressum`);
	await uebernommen(page);
	await expect(hinweis(page)).toHaveCount(0);
});

test('Offene Seite: Meldung kommt, einmal „Aktualisieren“ genügt, auch bei zwei Deploys', async ({
	page
}) => {
	await page.goto(`${adresse}/hilfe`);
	await bereit(page);
	deploy = 1000;
	await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());
	await expect(hinweis(page)).toBeVisible({ timeout: 45_000 });
	deploy = 2000;
	const neu = page.waitForEvent('load');
	await hinweis(page).getByRole('button', { name: 'Aktualisieren' }).click();
	await neu;
	await uebernommen(page);
	await expect(hinweis(page)).toHaveCount(0);
});

test('Zweiter Tab hat schon aktualisiert: „Aktualisieren“ lädt trotzdem neu', async ({
	page,
	context
}) => {
	await page.goto(`${adresse}/hilfe`);
	await bereit(page);
	const zweiter = await context.newPage();
	await zweiter.goto(`${adresse}/hilfe`);
	deploy = 1000;
	await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());
	for (const p of [page, zweiter]) await expect(hinweis(p)).toBeVisible({ timeout: 45_000 });
	for (const p of [page, zweiter]) {
		const neu = p.waitForEvent('load');
		await hinweis(p).getByRole('button', { name: 'Aktualisieren' }).click();
		await neu;
		await expect(p.getByRole('heading', { level: 1 })).toBeVisible();
		await expect(hinweis(p)).toHaveCount(0);
	}
});
