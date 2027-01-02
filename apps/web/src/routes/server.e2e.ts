import AxeBuilder from '@axe-core/playwright';
import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import {
	expect,
	test as basis,
	type BrowserContext,
	type Locator,
	type Page
} from '@playwright/test';
import { argon2id } from 'hash-wasm';
import { jsPDF } from 'jspdf';
import { getPlatformProxy } from 'wrangler';
import { postfach } from '../../../api/test/postfach';
import api, { type Env } from '../../../api/src/index';
import { einrichtungsWert } from '../../../api/src/einrichtung';
import { schrittVon, totp } from '../../../api/src/faktor';
import { mitZweitemVersuch, tabellenAnlegen } from '../../../api/test/datenbank';
import { testkontoAnlegen } from '../../../api/test/testkonto';
import { VERFAHREN } from '../../../api/src/konto';
import { readdirSync } from 'node:fs';
import { startGruppenstunden } from '#lib/demo/gruppenstunden.ts';
import { startRituale } from '#lib/demo/rituale.ts';
import { START_REZEPTE, START_SAMMLUNGEN } from '#lib/demo/rezepte.ts';
import { startSpielgeschichten } from '#lib/demo/spielgeschichten.ts';
import { startKinder, startKonten, startPersonen } from '#lib/demo/verwaltung.ts';
import { ANMELDUNG_SCHLUESSEL } from '#lib/demo/anmeldung.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { glocke, profilMenueOeffnen, profilPunkt, spielAusfuellen } from '#lib/e2e-hilfen.ts';

/*
 * Testraum am Server (Entscheidung 0005): mehrere Geräte gegen die echte API
 * mit einer echten D1-Datenbank im Speicher. `/api` liegt wie im
 * Betrieb unter derselben Adresse, dieser Test beantwortet es selbst.
 */
const EMAIL = 'testkonto@example.org';
const PASSWORT = 'Grüne Wiese im Frühling';
const HERKUNFT = 'http://127.0.0.1:4173';

type Geraet = { page: Page; netz: (an: boolean) => void };
type Welt = {
	db: D1Database;
	env: Env;
	geraet: (minute: number, adresse?: string) => Promise<Geraet>;
};

/** Rechnet wie die App am Gerät (`argon.worker.ts`), einmal je Testlauf. */
let gerechnet: ReturnType<typeof rechnen> | undefined;
const zugang = () => (gerechnet ??= rechnen());
async function rechnen() {
	const salz = new Uint8Array(16).fill(3);
	const schluessel = await argon2id({
		password: PASSWORT.normalize('NFKC'),
		salt: salz,
		memorySize: VERFAHREN.speicherKiB,
		iterations: VERFAHREN.runden,
		parallelism: VERFAHREN.parallel,
		hashLength: 32,
		outputType: 'binary'
	});
	const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
	return { email: EMAIL, salz: b64(salz), schluessel: b64(schluessel) };
}

const test = basis.extend<{ welt: Welt }>({
	welt: async ({ browser, contextOptions }, nutzen) => {
		const p = await getPlatformProxy<{ DB: D1Database; DATEIEN: R2Bucket }>({
			configPath: '../api/wrangler.toml',
			persist: false
		});
		await tabellenAnlegen(p.env.DB);
		const db = mitZweitemVersuch(p.env.DB);
		const env: Env = {
			ALLOWED_ORIGIN: '',
			DB: db,
			DATEIEN: p.env.DATEIEN,
			PFEFFER: btoa('nur-fuer-tests-32-zeichen-lang!!'),
			GOOGLE_ID: 'google-id',
			GITHUB_ID: 'github-id'
		};
		await testkontoAnlegen(db, env.PFEFFER!, await zugang());
		const offen: BrowserContext[] = [];
		await nutzen({
			db,
			env,
			geraet: async (minute, adresse = HERKUNFT) => {
				const kontext = await browser.newContext({ ...contextOptions, baseURL: adresse });
				offen.push(kontext);
				let an = true;
				await kontext.route(`${adresse}/api/**`, async (route) => {
					if (!an) return route.abort('internetdisconnected');
					const r = route.request();
					const antwort = await api.request(
						r.url(),
						{
							method: r.method(),
							headers: await r.allHeaders(),
							body: r.postDataBuffer() ? new Uint8Array(r.postDataBuffer()!) : undefined
						},
						env
					);
					await route
						.fulfill({
							status: antwort.status,
							// Mehrere Cookies trennt Playwright mit einem Zeilenumbruch.
							headers: {
								...Object.fromEntries(antwort.headers),
								...(antwort.headers.getSetCookie().length
									? { 'set-cookie': antwort.headers.getSetCookie().join('\n') }
									: {})
							},
							// Bilder sind kein Text.
							body: Buffer.from(await antwort.arrayBuffer())
						})
						.catch((e: unknown) => {
							// Der Tab ging zu, während die Antwort unterwegs war.
							if (!String(e).includes('has been closed')) throw e;
						});
				});
				const page = await kontext.newPage();
				await page.clock.setFixedTime(new Date(2026, 11, 12, 10, minute));
				await page.addInitScript(
					([k]) => sessionStorage.setItem(k, JSON.stringify('leitung')),
					[ANMELDUNG_SCHLUESSEL]
				);
				return { page, netz: (x) => (an = x) };
			}
		});
		for (const k of offen) await k.close();
		await p.dispose();
	}
});

async function einloggen(page: Page, passwort = PASSWORT) {
	await page.goto('/einloggen');
	await page.getByLabel('E-Mail').fill(EMAIL);
	await page.getByLabel('Passwort').fill(passwort);
	await page.getByRole('button', { name: 'Einloggen', exact: true }).click();
}
/** Mit dem Testkonto einloggen und die Verbindung in den Einstellungen ansehen. */
async function verbinden(page: Page) {
	await einloggen(page);
	await expect(page.getByText(`Eingeloggt als ${EMAIL}`)).toBeVisible({ timeout: 30_000 });
	await page.goto('/einstellungen#geraet');
}
async function verbunden(page: Page) {
	await expect(page.getByText('Verbunden', { exact: true })).toBeVisible({ timeout: 20_000 });
}
const zahl = async (db: D1Database, text: string) =>
	(await db
		.prepare("SELECT count(*) AS n FROM saetze WHERE geloescht = 0 AND json LIKE '%' || ?1 || '%'")
		.bind(text)
		.first<{ n: number }>())!.n;

async function spielAnlegen(page: Page, name: string) {
	await page.goto('/spiele');
	await page.getByRole('button', { name: 'Spiel anlegen' }).click();
	await spielAusfuellen(page, name, 'Alle stehen im Kreis und zwinkern einander zu.');
	await expect(page.getByRole('link', { name })).toBeVisible();
}
async function umbenennen(page: Page, alt: string, neu: string) {
	await page.getByRole('button', { name: `Weitere Aktionen: ${alt}` }).click();
	await page.getByRole('button', { name: 'Bearbeiten', exact: true }).click();
	await page.getByRole('dialog').getByLabel('Name').fill(neu);
	await page.getByRole('button', { name: 'Speichern' }).click();
}
const spiel = (page: Page, name: string) => page.getByRole('link', { name });

test('Ohne Konto fragt die App nie beim Server an', async ({ welt }) => {
	const { page } = await welt.geraet(0);
	const anfragen: string[] = [];
	page.on('request', (r) => {
		if (r.url().includes('/api/')) anfragen.push(r.url());
	});
	await spielAnlegen(page, 'Quietschkreis');
	await page.waitForTimeout(1500);
	expect(anfragen).toEqual([]);
	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(spiel(page, 'Quietschkreis')).toHaveCount(0);
});

test('Ein alter Test-Code am Gerät verbindet nicht mehr und wird gelöscht', async ({ welt }) => {
	const { page } = await welt.geraet(0);
	const anfragen: string[] = [];
	page.on('request', (r) => {
		if (r.url().includes('/api/')) anfragen.push(r.url());
	});
	await page.goto('/einstellungen#geraet');
	await page.evaluate(() => localStorage.setItem('jungschar-hub:testcode', 'alter-code-1234567'));
	await page.reload();
	await expect(page.getByText('Ohne Konto gelten Änderungen nur')).toBeVisible();
	await expect(page.getByLabel('Test-Code')).toHaveCount(0);
	expect(await page.evaluate(() => localStorage.getItem('jungschar-hub:testcode'))).toBeNull();
	expect(anfragen).toEqual([]);
});

test('Zwei Geräte: anlegen, ändern, löschen, Rückgängig und Zurücksetzen', async ({ welt }) => {
	test.setTimeout(150_000);
	const { db } = welt;
	const a = await welt.geraet(0);
	const b = await welt.geraet(1);
	await verbinden(a.page);
	await verbunden(a.page);
	expect(await zahl(db, '')).toBeGreaterThan(600);
	// Alle 32 Kinder der Testdaten, auch Theo und Moritz (Namensvettern in der Testfamilie).
	const kinder = await db
		.prepare("SELECT count(*) AS n FROM saetze WHERE sammlung = 'kinder' AND geloescht = 0")
		.first<{ n: number }>();
	expect(kinder!.n).toBe(32);

	await spielAnlegen(a.page, 'Quietschkreis');
	await expect.poll(() => zahl(db, 'Quietschkreis')).toBeGreaterThan(0);
	// Übersteht das Neuladen und erscheint am zweiten Gerät.
	await a.page.reload();
	await expect(spiel(a.page, 'Quietschkreis')).toBeVisible();
	await verbinden(b.page);
	await verbunden(b.page);
	await b.page.goto('/spiele');
	await expect(spiel(b.page, 'Quietschkreis')).toBeVisible();

	// Beide ändern denselben Eintrag: Die erste Fassung bleibt, das zweite Gerät erfährt es.
	await umbenennen(a.page, 'Quietschkreis', 'Murmelkette');
	await expect.poll(() => zahl(db, 'Murmelkette')).toBeGreaterThan(0);
	await umbenennen(b.page, 'Quietschkreis', 'Zwirbelzack');
	await expect(b.page.getByText('Das hat gerade jemand anderes geändert.')).toBeVisible();
	await expect(spiel(b.page, 'Murmelkette')).toBeVisible();
	await expect(spiel(b.page, 'Zwirbelzack')).toHaveCount(0);

	// Löschen und Rückgängig kommen beide an.
	await b.page.getByRole('button', { name: 'Weitere Aktionen: Murmelkette' }).click();
	await b.page.getByRole('button', { name: 'Spiel löschen' }).click();
	await b.page.getByRole('button', { name: 'Ja, löschen' }).click();
	const tot = () =>
		db
			.prepare("SELECT count(*) AS n FROM saetze WHERE sammlung = 'spiele' AND geloescht = 1")
			.first<{ n: number }>()
			.then((x) => x!.n);
	await expect.poll(tot).toBe(1);
	await b.page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).last().click();
	await expect.poll(tot).toBe(0);

	// Zurücksetzen gilt für beide.
	await a.page.goto('/einstellungen#geraet');
	await a.page.getByRole('button', { name: 'Testdaten zurücksetzen' }).click();
	await a.page.getByRole('dialog').getByRole('button', { name: 'Zurücksetzen' }).click();
	await expect.poll(() => zahl(db, 'Murmelkette')).toBe(0);
	await verbunden(a.page);
	await expect.poll(() => zahl(db, '')).toBeGreaterThan(600);
	await b.page.reload();
	await expect(b.page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(spiel(b.page, 'Murmelkette')).toHaveCount(0);
});

test('Ohne Verbindung wartet die Änderung sichtbar und kommt danach an', async ({ welt }) => {
	const a = await welt.geraet(0);
	await verbinden(a.page);
	await verbunden(a.page);
	await a.page.goto('/spiele');
	await expect(a.page.getByRole('button', { name: 'Spiel anlegen' })).toBeVisible();
	a.netz(false);
	await a.page.getByRole('button', { name: 'Spiel anlegen' }).click();
	await spielAusfuellen(a.page, 'Quietschkreis', 'Alle stehen im Kreis und zwinkern einander zu.');
	const marke = a.page.getByRole('button', { name: /^Noch nicht gespeichert/ });
	await expect(marke).toBeVisible();
	expect(await zahl(welt.db, 'Quietschkreis')).toBe(0);
	a.netz(true);
	await expect.poll(() => zahl(welt.db, 'Quietschkreis'), { timeout: 20_000 }).toBeGreaterThan(0);
	await expect(marke).toHaveCount(0);
});

test('Lehnt der Server einen Datensatz ab, kommen alle anderen trotzdem an', async ({ welt }) => {
	const a = await welt.geraet(0);
	await verbinden(a.page);
	await verbunden(a.page);
	// Die API lehnt den einen Datensatz ab, wie sie es bei einem zu großen täte.
	await a.page.context().route(`${HERKUNFT}/api/**`, async (route) => {
		if (route.request().postData()?.includes('Zwirbelzack'))
			return route.fulfill({
				status: 400,
				headers: { 'access-control-allow-origin': HERKUNFT },
				json: { fehler: 'Datensatz zu groß' }
			});
		await route.fallback();
	});
	await spielAnlegen(a.page, 'Zwirbelzack');
	const marke = a.page.getByRole('button', { name: /^Nicht gespeichert/ });
	await expect(marke).toBeVisible();
	// Protokoll und Glocke zum Spiel sind angekommen, das nächste Spiel auch.
	await a.page.getByRole('button', { name: 'Spiel anlegen' }).click();
	await spielAusfuellen(a.page, 'Quietschkreis', 'Alle stehen im Kreis und zwinkern einander zu.');
	await expect.poll(() => zahl(welt.db, 'Quietschkreis')).toBeGreaterThan(0);
	expect(await zahl(welt.db, 'Zwirbelzack')).toBe(0);
	await expect(marke).toBeVisible();
	// Geändert passt der Datensatz wieder: Er kommt an, die Marke verschwindet.
	await umbenennen(a.page, 'Zwirbelzack', 'Murmelkette');
	await expect.poll(() => zahl(welt.db, 'Murmelkette')).toBeGreaterThan(0);
	await expect(marke).toHaveCount(0);
});

test('Server beim Öffnen weg: App läuft, sagt es und überschreibt später nichts', async ({
	welt
}) => {
	const a = await welt.geraet(0);
	await verbinden(a.page);
	await verbunden(a.page);
	const vorher = await zahl(welt.db, '');
	a.netz(false);
	await a.page.goto('/spiele');
	const marke = a.page.getByRole('button', { name: /^Nicht verbunden/ });
	await expect(marke).toBeVisible();
	// In der schmalen Kopfleiste liegt die Marke neben der Glocke, nicht darunter.
	const [m, g] = [await marke.boundingBox(), await glocke(a.page).boundingBox()];
	expect(m!.x + m!.width).toBeLessThanOrEqual(g!.x);
	a.netz(true);
	await a.page.getByRole('button', { name: 'Spiel anlegen' }).click();
	await spielAusfuellen(a.page, 'Nur hier', 'Bleibt auf diesem Gerät.');
	await expect(spiel(a.page, 'Nur hier')).toBeVisible();
	await a.page.waitForTimeout(1500);
	expect(await zahl(welt.db, 'Nur hier')).toBe(0);
	expect(await zahl(welt.db, '')).toBe(vorher);
});

test('Testkonto: am zweiten Gerät einloggen, überall ausloggen', async ({ welt }) => {
	test.setTimeout(150_000);
	const a = await welt.geraet(0);
	const b = await welt.geraet(1);
	await verbinden(a.page);
	await verbunden(a.page);
	// Kein Skript sieht die Sitzung.
	expect(await a.page.evaluate(() => document.cookie)).toBe('');
	await spielAnlegen(a.page, 'Zwirbelzack');
	await expect.poll(() => zahl(welt.db, 'Zwirbelzack')).toBeGreaterThan(0);

	await einloggen(b.page, 'falsches Passwort');
	await expect(b.page.getByText('E-Mail oder Passwort stimmt nicht.')).toBeVisible({
		timeout: 20_000
	});
	// Umlaute in der anderen Schreibweise (macOS): dasselbe Passwort.
	await einloggen(b.page, PASSWORT.normalize('NFD'));
	await expect(b.page.getByText(`Eingeloggt als ${EMAIL}`)).toBeVisible({ timeout: 30_000 });
	await b.page.goto('/spiele');
	await expect(spiel(b.page, 'Zwirbelzack')).toBeVisible();

	await b.page.goto('/einstellungen#geraet');
	await b.page.getByRole('button', { name: 'Auf allen Geräten ausloggen' }).click();
	await expect(b.page).toHaveURL(/einloggen/);
	await expect(b.page.getByText('Oder ohne Konto ausprobieren:')).toBeVisible();
	await b.page.goto('/spiele');
	await expect(spiel(b.page, 'Zwirbelzack')).toHaveCount(0);

	// Am ersten Gerät endet die Sitzung mitten in der Arbeit: Nichts geht verloren.
	await a.page.getByRole('button', { name: 'Spiel anlegen' }).click();
	await spielAusfuellen(a.page, 'Murmelkette', 'Alle stehen im Kreis und zwinkern einander zu.');
	await expect(a.page.getByRole('button', { name: /^Nicht verbunden/ })).toBeVisible();
	expect(await zahl(welt.db, 'Murmelkette')).toBe(0);
	await a.page.evaluate(() => {
		const l = Object.assign(document.createElement('a'), { href: '/einstellungen#geraet' });
		document.body.append(l);
		l.click();
	});
	await expect(a.page.getByText('Bitte neu einloggen')).toBeVisible();
	await a.page.getByLabel('E-Mail').fill(EMAIL);
	await a.page.getByLabel('Passwort').fill(PASSWORT);
	await a.page.getByRole('button', { name: 'Einloggen', exact: true }).click();
	await expect.poll(() => zahl(welt.db, 'Murmelkette'), { timeout: 30_000 }).toBeGreaterThan(0);
	await verbunden(a.page);
});

test('Sitzung beim Öffnen abgelaufen: neu einloggen, Daten da, Ausloggen im Profilmenü', async ({
	welt
}) => {
	test.setTimeout(120_000);
	const { page } = await welt.geraet(0);
	await verbinden(page);
	await verbunden(page);
	await spielAnlegen(page, 'Zwirbelzack');
	await expect.poll(() => zahl(welt.db, 'Zwirbelzack')).toBeGreaterThan(0);
	const vorher = await zahl(welt.db, '');

	await welt.db.prepare('DELETE FROM sitzungen').run();
	await page.goto('/spiele');
	await expect(page).toHaveURL(/einloggen/);
	await expect(page.getByText('Deine Sitzung ist abgelaufen.')).toBeVisible();
	await page.getByLabel('E-Mail').fill(EMAIL);
	await page.getByLabel('Passwort').fill(PASSWORT);
	await page.getByRole('button', { name: 'Einloggen', exact: true }).click();
	await expect(page.getByText(`Eingeloggt als ${EMAIL}`)).toBeVisible({ timeout: 30_000 });
	await page.goto('/spiele');
	await expect(spiel(page, 'Zwirbelzack')).toBeVisible();
	expect(await zahl(welt.db, '')).toBe(vorher);

	await page
		.getByRole('button', { name: /^Profil/ })
		.filter({ visible: true })
		.click();
	await page.getByText('Ausloggen', { exact: true }).filter({ visible: true }).click();
	await expect(page.getByText('Oder ohne Konto ausprobieren:')).toBeVisible();
	expect(await welt.db.prepare('SELECT count(*) AS n FROM sitzungen').first('n')).toBe(0);
});

/** Rechnet wie die Code-App am Handy. `versatz`: ein Code gilt nur einmal, der nächste schon vorher. */
const appCode = (geheimnis: string, versatz = 0) => {
	const bits = [...geheimnis.replace(/\s/g, '')]
		.map((z) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(z).toString(2).padStart(5, '0'))
		.join('');
	const bytes = Uint8Array.from(bits.match(/.{8}/g)!, (x) => parseInt(x, 2));
	return totp(bytes, schrittVon(Date.now()) + versatz);
};

test('Zweiter Faktor: einrichten, mit Code und Notfallcode einloggen, ausschalten', async ({
	welt
}) => {
	test.setTimeout(150_000);
	const a = (await welt.geraet(0)).page;
	const b = (await welt.geraet(1)).page;
	await verbinden(a);
	await verbunden(a);

	await a.goto('/konto');
	await a.getByRole('button', { name: 'Zweiten Faktor einrichten' }).click();
	const dialog = a.getByRole('dialog');
	await dialog.getByLabel('Dein Passwort').fill('falsches Passwort');
	await dialog.getByRole('button', { name: 'Weiter' }).click();
	await expect(dialog.getByText('Dein Passwort stimmt nicht.')).toBeVisible({ timeout: 20_000 });
	await dialog.getByLabel('Dein Passwort').fill(PASSWORT);
	await dialog.getByRole('button', { name: 'Weiter' }).click();
	const geheimnis = (await dialog.locator('code').textContent({ timeout: 20_000 }))!;
	// Am PC scannt man, am Handy öffnet ein Link die Code-App am selben Gerät.
	const schmal = a.viewportSize()!.width < 600;
	await expect(dialog.getByRole('img', { name: 'QR-Code' })).toBeVisible({ visible: !schmal });
	await expect(dialog.getByRole('link', { name: 'In deiner Code-App öffnen' })).toBeVisible({
		visible: schmal
	});
	await dialog.getByLabel('Code aus der App').fill(await appCode(geheimnis));
	await dialog.getByRole('button', { name: 'Einschalten' }).click();
	const codes = dialog.getByRole('listitem');
	await expect(codes).toHaveCount(10);
	// Versehentlich geschlossen: Die Codes bleiben stehen, bis man sie aufgehoben hat.
	await a.keyboard.press('Escape');
	await a.keyboard.press('Escape');
	await expect(codes).toHaveCount(10);
	await expect(codes.first()).toBeVisible();
	const [erster, zweiter] = await codes.allTextContents();
	await dialog.getByRole('button', { name: 'Ich habe sie aufgehoben' }).click();
	await expect(a.getByText('Noch 10 Notfallcodes übrig.')).toBeVisible();

	// Zweites Gerät: Passwort allein reicht nicht, der Schritt übersteht das Neuladen.
	await einloggen(b);
	const feld = b.getByLabel('Code aus deiner Code-App');
	await expect(feld).toBeFocused({ timeout: 20_000 });
	expect((await b.evaluate(() => fetch('/api/testraum').then((r) => r.status))) as number).toBe(
		401
	);
	await b.reload();
	await feld.fill('000000');
	await b.getByRole('button', { name: 'Code prüfen' }).click();
	await expect(b.getByText('Dieser Code stimmt nicht.')).toBeVisible();
	await feld.fill(await appCode(geheimnis, 1));
	await b.getByRole('button', { name: 'Code prüfen' }).click();
	await expect(b.getByText(`Eingeloggt als ${EMAIL}`)).toBeVisible({ timeout: 30_000 });
	await b.goto('/einstellungen#geraet');
	await b.getByRole('button', { name: 'Ausloggen', exact: true }).last().click();
	await expect(b.getByText('Oder ohne Konto ausprobieren:')).toBeVisible();

	// Handy weg: Ein Notfallcode öffnet, aber nur einmal.
	await einloggen(b);
	await b.getByRole('button', { name: 'Notfallcode verwenden' }).click({ timeout: 20_000 });
	await b.getByLabel('Notfallcode', { exact: true }).fill(erster.toLowerCase());
	await b.getByRole('button', { name: 'Code prüfen' }).click();
	await expect(b.getByText(`Eingeloggt als ${EMAIL}`)).toBeVisible({ timeout: 30_000 });
	await b.goto('/konto');
	await expect(b.getByText('Noch 9 Notfallcodes übrig.')).toBeVisible();

	await b.getByRole('button', { name: 'Ausschalten' }).click();
	const aus = b.getByRole('dialog');
	await aus.getByLabel('Dein Passwort').fill(PASSWORT);
	await aus.getByLabel('Code aus der App oder Notfallcode').fill(zweiter);
	await aus.getByRole('button', { name: 'Ausschalten' }).click();
	await expect(b.getByRole('button', { name: 'Zweiten Faktor einrichten' })).toBeVisible({
		timeout: 20_000
	});
	expect(await welt.db.prepare('SELECT count(*) AS n FROM notfallcodes').first('n')).toBe(0);
});

test('Passwort ändern und Geräte ausloggen', async ({ welt }) => {
	test.setTimeout(150_000);
	const [a, b] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	await verbinden(a);
	await verbunden(a);
	const login = async (passwort: string) => {
		await b.goto('/einloggen');
		await b.getByLabel('E-Mail').fill(EMAIL);
		await b.getByLabel('Passwort', { exact: true }).fill(passwort);
		await b.getByRole('button', { name: 'Einloggen', exact: true }).click();
	};
	/** Erste Antwort zählt. Neu gefragt wird nur, wenn b gerade die Seite wechselt. */
	const status = async (): Promise<number> => {
		for (;;)
			try {
				return await b.evaluate(() => fetch('/api/konto').then((r) => r.status));
			} catch (e) {
				if (!String(e).includes('Execution context was destroyed')) throw e;
				await b.waitForLoadState();
			}
	};

	await login(PASSWORT);
	await expect(b.getByText(`Eingeloggt als ${EMAIL}`)).toBeVisible({ timeout: 30_000 });
	await a.goto('/konto');
	const zeilen = a.getByRole('listitem').filter({ hasText: /Eingeloggt seit|Zuletzt aktiv/ });
	await expect(zeilen).toHaveCount(2, { timeout: 20_000 });
	await expect(zeilen.first()).toContainText('dieses Gerät');
	await a.getByRole('button', { name: /^Ausloggen: / }).click();
	await expect(zeilen).toHaveCount(1);
	expect(await status()).toBe(401);

	await login(PASSWORT);
	await expect.poll(status, { timeout: 30_000 }).toBe(200);
	await a.getByRole('button', { name: 'Passwort ändern' }).click();
	const dialog = a.getByRole('dialog');
	const neu = 'ganz neue lange Wörter 7';
	await dialog.getByLabel('Aktuelles Passwort').fill('das stimmt sicher nicht');
	await dialog.getByLabel('Neues Passwort', { exact: true }).fill(neu);
	await dialog.getByLabel('Neues Passwort wiederholen').fill(neu);
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(dialog.getByText('Dein Passwort stimmt nicht.')).toBeVisible({ timeout: 20_000 });
	await dialog.getByLabel('Aktuelles Passwort').fill(PASSWORT);
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(dialog).toBeHidden({ timeout: 20_000 });
	await expect(zeilen).toHaveCount(1);
	expect(await status()).toBe(401);
	await login(PASSWORT);
	await expect(b.getByText('E-Mail oder Passwort stimmt nicht.')).toBeVisible({ timeout: 20_000 });
	await login(neu);
	await expect.poll(status, { timeout: 30_000 }).toBe(200);
});

/** Ein Gerät mit Fingerabdrucksensor, das immer „erkannt“ meldet. */
async function sensor(page: Page) {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('WebAuthn.enable');
	const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
		options: {
			protocol: 'ctap2',
			transport: 'internal',
			hasResidentKey: true,
			hasUserVerification: true,
			isUserVerified: true,
			automaticPresenceSimulation: true
		}
	});
	return {
		erkannt: (isUserVerified: boolean) =>
			cdp.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified }),
		kopieVon: async () =>
			(await cdp.send('WebAuthn.getCredentials', { authenticatorId })).credentials,
		dazu: (
			credential: Awaited<ReturnType<typeof cdp.send<'WebAuthn.getCredentials'>>>['credentials'][0]
		) => cdp.send('WebAuthn.addCredential', { authenticatorId, credential })
	};
}

test('Passkey: einrichten, am zweiten Gerät ohne Passwort einloggen, löschen', async ({ welt }) => {
	test.setTimeout(150_000);
	// Browser erlauben Passkeys nur für Namen, nie für IP-Adressen.
	const adresse = 'http://localhost:4173';
	const a = (await welt.geraet(0, adresse)).page;
	const b = (await welt.geraet(1, adresse)).page;
	const [sa, sb] = [await sensor(a), await sensor(b)];
	await verbinden(a);
	await verbunden(a);

	await a.goto('/konto');
	// Mit eingeschaltetem zweitem Faktor, wie bei echten Konten.
	await a.getByRole('button', { name: 'Zweiten Faktor einrichten' }).click();
	const dialog = a.getByRole('dialog');
	await dialog.getByLabel('Dein Passwort').fill(PASSWORT);
	await dialog.getByRole('button', { name: 'Weiter' }).click();
	const geheimnis = (await dialog.locator('code').textContent({ timeout: 20_000 }))!;
	await dialog.getByLabel('Code aus der App').fill(await appCode(geheimnis));
	await dialog.getByRole('button', { name: 'Einschalten' }).click();
	await expect(dialog.getByRole('listitem')).toHaveCount(10);
	const notfall = (await dialog.getByRole('listitem').first().textContent())!;
	await dialog.getByRole('button', { name: 'Ich habe sie aufgehoben' }).click();

	await a.getByRole('button', { name: 'Passkey einrichten' }).click();
	await dialog.getByLabel('Dein Passwort').fill(PASSWORT);
	await dialog.getByRole('button', { name: 'Weiter' }).click();
	await expect(dialog.getByText('Bitte gib Passwort und Code ein.')).toBeVisible();
	await dialog.getByLabel('Code aus der App oder Notfallcode').fill(await appCode(geheimnis, 1));
	await dialog.getByRole('button', { name: 'Weiter' }).click();
	await dialog.getByLabel('Name').fill('Mein Gerät', { timeout: 20_000 });
	// Finger nicht erkannt: Man kann es gleich noch einmal versuchen.
	await sa.erkannt(false);
	await dialog.getByRole('button', { name: 'Passkey erstellen' }).click();
	await expect(dialog.getByText(/^Abgebrochen oder zu lange gewartet/)).toBeVisible();
	await sa.erkannt(true);
	await dialog.getByRole('button', { name: 'Passkey erstellen' }).click();
	await expect(a.getByText(/, noch nicht verwendet$/)).toBeVisible();

	await b.goto('/einloggen');
	const knopf = b.getByRole('button', { name: 'Mit Passkey einloggen' });
	await knopf.click();
	await expect(b.getByText(/^Abgebrochen oder zu lange gewartet/)).toBeVisible();
	// Derselbe Passkey aus dem Passwortmanager am zweiten Gerät.
	const [passkey] = await sa.kopieVon();
	await sb.dazu(passkey);
	// Kein Schritt für den Code: Der Passkey zählt als beides.
	await knopf.click();
	await expect(b.getByText(`Eingeloggt als ${EMAIL}`)).toBeVisible({ timeout: 30_000 });
	await b.goto('/konto');
	await expect(b.getByText(/, zuletzt verwendet am/)).toBeVisible();

	// Passwort vergessen: ohne das alte und ohne Code, nur mit dem Passkey.
	await b.getByRole('button', { name: 'Passwort ändern' }).click();
	const aendern = b.getByRole('dialog');
	await expect(aendern.getByLabel('Aktuelles Passwort')).toBeHidden();
	await aendern.getByLabel('Neues Passwort', { exact: true }).fill(PASSWORT);
	await aendern.getByLabel('Neues Passwort wiederholen').fill(PASSWORT);
	await sb.erkannt(false);
	await aendern.getByRole('button', { name: 'Speichern' }).click();
	await expect(aendern.getByText(/^Abgebrochen oder zu lange gewartet/)).toBeVisible();
	await sb.erkannt(true);
	await aendern.getByRole('button', { name: 'Speichern' }).click();
	await expect(aendern).toBeHidden({ timeout: 20_000 });
	await expect.poll(() => a.evaluate(() => fetch('/api/konto').then((r) => r.status))).toBe(401);

	await b.getByRole('button', { name: 'Löschen: Mein Gerät' }).click();
	const weg = b.getByRole('dialog');
	// Mit Passkey bestätigen ist die Vorgabe, Passwort und Code bleiben der zweite Weg.
	await expect(weg.getByLabel('Dein Passwort')).toBeHidden();
	await weg.getByRole('button', { name: 'Lieber mit Passwort und Code' }).click();
	await weg.getByLabel('Dein Passwort').fill(PASSWORT);
	await weg.getByLabel('Code aus der App oder Notfallcode').fill(notfall);
	await weg.getByRole('button', { name: 'Löschen' }).click();
	await expect(b.getByRole('button', { name: 'Passkey einrichten', exact: true })).toBeVisible({
		timeout: 20_000
	});
	expect(await welt.db.prepare('SELECT count(*) AS n FROM passkeys').first('n')).toBe(0);
	expect(await welt.db.prepare('SELECT count(*) AS n FROM sitzungen').first('n')).toBe(1);
	await a.goto('/einloggen');
	await a.getByRole('button', { name: 'Mit Passkey einloggen' }).click();
	await expect(a.getByText(/^Dieser Passkey gilt hier nicht/)).toBeVisible();
});

test('Einladen: Link für die Gruppenleitung, Gruppen-Code für eine Familie', async ({ welt }) => {
	test.setTimeout(240_000);
	const adresse = 'http://localhost:4173';
	const [a, b, c] = [
		(await welt.geraet(0, adresse)).page,
		(await welt.geraet(1, adresse)).page,
		(await welt.geraet(2, adresse)).page
	];
	for (const p of [a, b]) await sensor(p);
	const mitPasskey = async (p: Page) => {
		await p.getByRole('button', { name: 'Passkey einrichten' }).click();
		const d = p.getByRole('dialog');
		await d.getByLabel('Dein Passwort').fill(PASSWORT);
		await d.getByRole('button', { name: 'Weiter' }).click();
		await d.getByRole('button', { name: 'Passkey erstellen' }).click({ timeout: 20_000 });
	};
	const anlegen = async (p: Page, name: string, email: string) => {
		await p.getByLabel('Dein Name').fill(name);
		await p.getByLabel('E-Mail').fill(email);
		await p.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
		await p.getByLabel('Passwort wiederholen').fill(PASSWORT);
		await p.getByRole('button', { name: 'Konto anlegen' }).click();
		await expect(p.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	};
	const linkAus = async (p: Page) =>
		(await p.locator('code').filter({ hasText: '/einladung#' }).textContent())!;

	await verbinden(a);
	await verbunden(a);
	// Nur mit Passwort eingeloggt: Es gibt noch keine Leitungsrechte.
	await a.goto('/konto');
	await expect(a.getByText(/^Deine Leitungsrechte gelten erst/)).toBeVisible();
	await mitPasskey(a);
	await a.getByRole('link', { name: 'Einladen und Anfragen' }).click();
	await a.getByRole('combobox', { name: 'Rolle' }).click();
	await a.getByRole('option', { name: 'Gruppenleitung' }).click();
	await a.getByLabel('Für wen?').fill('Gabi');
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await expect(a.getByRole('heading', { name: 'Link für Gabi' })).toBeVisible();
	const link = await linkAus(a);

	await b.goto(link);
	await expect(b.getByText('Gruppenleitung, Adler')).toBeVisible();
	// Der Schlüssel bleibt nicht in der Adresszeile stehen.
	expect(b.url()).toBe(`${adresse}/einladung`);
	await anlegen(b, 'Gabi', 'gabi@example.org');
	expect(await b.evaluate(() => fetch('/api/testraum').then((r) => r.status))).toBe(403);
	await mitPasskey(b);
	await expect(b.getByRole('link', { name: 'Einladen und Anfragen' })).toBeVisible();
	// Sie legt ein Kind in ihrer Gruppe an (Entscheidung 0011).
	await b.getByRole('link', { name: 'Gruppen und Kinder' }).click();
	await b.getByRole('button', { name: 'Kind anlegen' }).click();
	const neu = b.getByRole('dialog', { name: 'Kind anlegen' });
	await neu.getByLabel('Vorname').fill('Ida');
	await neu.getByLabel('Nachname').fill('Echt');
	await neu.getByRole('button', { name: 'Anlegen' }).click();
	await expect(b.getByRole('listitem').filter({ hasText: 'Ida Echt' })).toContainText(
		'Notfallkarte fehlt'
	);
	await b.goto('/konto/einladen');
	await expect(b.getByRole('heading', { name: 'Konten' })).toHaveCount(0);
	await b.getByRole('button', { name: 'Code erstellen' }).click();
	const kurz = (await b.locator('code.gross').textContent())!;

	// Derselbe persönliche Link gilt kein zweites Mal, der Gruppen-Code schon von Hand.
	await c.goto(link);
	await expect(c.getByText(/^Diese Einladung gilt nicht/)).toBeVisible();
	await c.getByLabel('Code oder Link').fill(kurz.toLowerCase());
	await c.getByRole('button', { name: 'Weiter' }).click();
	await c.getByLabel('Vorname deines Kindes').fill('Ida');
	await c.getByLabel('Nachname deines Kindes').fill('Echt');
	await anlegen(c, 'Eva', 'eva@example.org');
	await expect(c.getByText('Ida, Adler: wartet auf Bestätigung')).toBeVisible();
	// Zweites Kind, dieselbe Gruppe: Beide Anfragen warten nebeneinander.
	await c.goto('/einladung');
	await c.getByLabel('Code oder Link').fill(kurz);
	await c.getByRole('button', { name: 'Weiter' }).click();
	await c.getByLabel('Vorname deines Kindes').fill('Max');
	await c.getByLabel('Nachname deines Kindes').fill('Echt');
	await c.getByRole('button', { name: 'Einladung annehmen' }).click();
	await expect(c.getByText(/^(Ida|Max), Adler: wartet auf Bestätigung$/)).toHaveCount(2);

	// Mitglied ab 14: Name nur einmal, dafür mit Geburtsdatum. Zu jung geht nicht.
	const vorJahren = (n: number) => `${new Date().getFullYear() - n}-01-01`;
	await c.goto('/einladung');
	await c.getByLabel('Code oder Link').fill(kurz);
	await c.getByRole('button', { name: 'Weiter' }).click();
	await expect(c.getByLabel('Dein Geburtsdatum')).toHaveCount(0);
	await c.getByRole('radio', { name: 'Mitglied ab 14' }).click();
	await expect(c.getByLabel('Dein Name')).toHaveCount(0);
	await c.getByLabel('Dein Vorname').fill('Eva');
	await c.getByLabel('Dein Nachname').fill('Echt');
	await c.getByLabel('Dein Geburtsdatum').fill(vorJahren(12));
	await c.getByRole('button', { name: 'Einladung annehmen' }).click();
	await expect(c.getByText(/erst ab 14 Jahren\. Bitte deine Eltern/)).toBeVisible();
	await c.getByLabel('Dein Geburtsdatum').fill(vorJahren(20));
	await c.getByRole('button', { name: 'Einladung annehmen' }).click();
	await expect(c.getByText('Eva, Adler: wartet auf Bestätigung')).toBeVisible();

	// Auch der Papa fragt für Ida an, schon vor 25 Tagen: Beides steht dabei.
	const vor25 = (await b.evaluate(() => Date.now())) - 25 * 24 * 60 * 60_000;
	await welt.db.batch([
		welt.db
			.prepare(
				`INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt, name)
				SELECT 'karl', 'karl@example.org', raum, '', '{}', '', 1, ?1, 'Karl' FROM zugaenge WHERE testkonto = 1`
			)
			.bind(vor25),
		welt.db
			.prepare(
				`INSERT INTO anfragen (id, zugang, art, gruppe, erstellt, vorname, nachname)
				SELECT 'karl', 'karl', art, gruppe, ?1, 'ida', 'Echt' FROM anfragen WHERE vorname = 'Ida'`
			)
			.bind(vor25)
	]);
	await b.reload();
	const karl = b.getByRole('listitem').filter({ hasText: 'karl@example.org' });
	await expect(karl).toContainText('Auch angefragt von Eva');
	await expect(karl).toContainText('Wird in 5 Tagen gelöscht');
	await expect(b.getByText('Auch angefragt von Karl')).toHaveCount(1);
	await b.getByRole('button', { name: 'Ablehnen: Karl für ida Echt' }).click();
	await b.getByRole('dialog').getByRole('button', { name: 'Ablehnen' }).click();
	await expect(karl).toHaveCount(0);

	// Das Geburtsjahr oben kommt von der echten Uhr, also rechnet auch der Browser damit.
	await b.clock.setFixedTime(new Date());
	await b.reload();
	await b.getByRole('button', { name: 'Bestätigen: Eva für Eva Echt' }).click();
	await expect(b.getByRole('dialog', { name: 'Anfrage bestätigen' })).toContainText(
		'also 20 Jahre'
	);
	await b.keyboard.press('Escape');
	await b.getByRole('button', { name: 'Ablehnen: Eva für Eva Echt' }).click();
	await b.getByRole('dialog').getByRole('button', { name: 'Ablehnen' }).click();
	await expect(b.getByRole('button', { name: 'Ablehnen: Eva für Eva Echt' })).toHaveCount(0);
	const bestaetigen = b.getByRole('dialog', { name: 'Anfrage bestätigen' });
	await b.getByRole('button', { name: 'Bestätigen: Eva für Max Echt' }).click();
	await bestaetigen.getByRole('button', { name: 'Bestätigen' }).click();
	await expect(b.getByRole('button', { name: 'Bestätigen: Eva für Max Echt' })).toHaveCount(0);
	// „Ida Echt“ gibt es schon: nie von selbst verbinden.
	await b.getByRole('button', { name: 'Bestätigen: Eva für Ida Echt' }).click();
	await bestaetigen.getByRole('button', { name: 'Bestätigen' }).click();
	await expect(bestaetigen.getByRole('alert')).toHaveText('Bitte wähle, um welches Kind es geht.');
	await bestaetigen.getByRole('combobox', { name: 'Kind' }).click();
	await b.getByRole('option', { name: 'Gibt es schon: Ida Echt' }).click();
	await bestaetigen.getByRole('button', { name: 'Bestätigen' }).click();
	await expect(b.getByRole('heading', { name: 'Anfragen' })).toHaveCount(0);
	expect(await welt.db.prepare('SELECT count(*) AS n FROM kinder').first('n')).toBe(2);

	// Die Familie braucht dafür keine Testperson und füllt die Notfallkarte aus.
	await c.addInitScript(() => sessionStorage.clear());
	await c.goto('/konto/kinder');
	await expect(c.getByRole('heading', { level: 2 })).toHaveText(['Ida Echt', 'Max Echt']);
	await c.getByRole('button', { name: /^Notfallkarte von Ida/ }).click();
	const karte = c.getByRole('dialog', { name: 'Notfallkarte von Ida' });
	const kontakt = karte.getByRole('group', { name: 'Kontakt 1' });
	await kontakt.getByLabel('Name').fill('Oma Test');
	await kontakt.getByLabel('Telefon').fill('+43 660 000');
	await karte.getByLabel('Erdnüsse').check();
	await karte.getByRole('button', { name: 'Speichern' }).click();
	const einwilligung = karte.getByLabel(/Ich willige ein/);
	await expect(einwilligung).toBeFocused();
	await expect(einwilligung).toHaveAccessibleDescription(/^Ohne deine Einwilligung/);
	await einwilligung.check();
	await karte.getByRole('button', { name: 'Speichern' }).click();
	await expect(c.getByText('Ausgefüllt')).toBeVisible();

	// Die Liste allein öffnet keine Karte, der Tipp schon, und er steht im Protokoll.
	const blicke = () =>
		welt.db
			.prepare("SELECT count(*) AS n FROM zugriffe WHERE aktion = 'notfallkarte-geoeffnet'")
			.first('n');
	await b.goto('/konto/gruppen');
	// Der alte Weg führt zur Gruppe, mit den echten Kindern und nie mit Testpersonen (0015, 0018).
	await expect(b).toHaveURL(/\/leitung\/gruppe$/);
	await b.getByText('Kinder (', { exact: false }).click();
	await expect(b.getByRole('listitem').filter({ hasText: 'Max Echt' })).toBeVisible();
	expect(await blicke()).toBe(0);
	await b.getByRole('button', { name: 'Notfallkarte: Ida Echt' }).click();
	await expect(b.getByRole('dialog')).toContainText('Erdnüsse');
	expect(await blicke()).toBe(1);

	await c.addInitScript(
		([k]) => sessionStorage.setItem(k, JSON.stringify('leitung')),
		[ANMELDUNG_SCHLUESSEL]
	);
	await c.goto('/konto');
	await expect(c.getByText('Elternteil von Ida', { exact: true })).toBeVisible();
	await expect(c.getByRole('link', { name: 'Einladen und Anfragen' })).toHaveCount(0);
	// Ohne Rechte zeigt die Seite nichts, auch mit direkter Adresse.
	await c.goto('/konto/einladen');
	await expect(c.getByText('Dafür fehlt deinem Konto die Berechtigung.')).toBeVisible();
	await c.goto('/einstellungen#geraet');
	await expect(c.getByText(/^Als eva@example\.org/)).toBeVisible();

	// Eva hat ihr Passwort vergessen: Der Admin erstellt einen Link, sie setzt es selbst neu.
	await a.reload();
	const menue = async (name: string, punkt: string) => {
		await a.getByRole('button', { name: `Weitere Aktionen: ${name}` }).click();
		await a.getByRole('button', { name: punkt, exact: true }).click();
	};
	await menue('Eva', 'Passwort vergessen…');
	const fuerEva = a.getByRole('dialog', { name: 'Link für ein neues Passwort' });
	await fuerEva.getByRole('button', { name: 'Link erstellen' }).click();
	const passwortLink = (await fuerEva
		.locator('code')
		.filter({ hasText: '/neues-passwort#' })
		.textContent({ timeout: 20_000 }))!;
	await fuerEva.getByRole('button', { name: 'Fertig' }).click();
	await c.goto(passwortLink);
	await expect(c.getByLabel('E-Mail')).toHaveValue('eva@example.org');
	expect(c.url()).toBe(`${adresse}/neues-passwort`);
	const neuesPasswort = 'ganz neue lange Wörter 7';
	await c.getByLabel('Neues Passwort', { exact: true }).fill(neuesPasswort);
	await c.getByLabel('Neues Passwort wiederholen').fill(neuesPasswort);
	await c.getByRole('button', { name: 'Passwort speichern' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 20_000 });
	expect(await c.evaluate(() => fetch('/api/konto').then((r) => r.status))).toBe(401);
	expect(
		await c.evaluate(
			([code]) =>
				fetch('/api/neues-passwort/ansehen', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ code })
				}).then((r) => r.status),
			[passwortLink.split('#')[1]]
		)
	).toBe(404);

	// Am selben Gerät war sie noch eingeloggt: Sie muss sich gleich neu einloggen können.
	await c.getByRole('link', { name: 'Zum Einloggen' }).click();
	await expect(c.getByRole('link', { name: 'Passwort vergessen?' })).toBeVisible();
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(neuesPasswort);
	await c.getByRole('button', { name: 'Einloggen', exact: true }).click();
	// Nach dem Einloggen lädt die Seite neu: Eine Abfrage mitten im Wechsel zählt nicht.
	await expect
		.poll(() => c.evaluate(() => fetch('/api/konto').then((r) => r.status)).catch(() => 0), {
			timeout: 30_000
		})
		.toBe(200);

	// Zweiter Admin, damit die beiden einander helfen können (Entscheidung 0014).
	// Admin wird nur, wer schon verantwortlich ist (Entscheidung 0021).
	await menue('Gabi', 'Rollen und Gruppen…');
	const rollen = a.getByRole('dialog', { name: 'Rollen und Gruppen' });
	await expect(rollen.getByLabel('Adler')).toBeChecked();
	await rollen.getByLabel('Jungschar-Verantwortliche*r').check();
	await rollen.getByRole('button', { name: 'Speichern' }).click();
	const gabi = a.getByRole('listitem').filter({ hasText: 'gabi@example.org' });
	await expect(gabi).toContainText('Jungschar-Verantwortliche*r', { timeout: 20_000 });
	await menue('Gabi', 'Zum Admin machen…');
	const rolle = a.getByRole('dialog', { name: 'Zum Admin machen' });
	await rolle.getByRole('button', { name: 'Zum Admin machen' }).click();
	await expect(gabi).toContainText('Admin', { timeout: 20_000 });
	// Im Testbereich gibt es die Verwaltung nicht, die Konten stehen darum hier.
	await b.goto('/konto/einladen');
	await expect(b.getByRole('heading', { name: 'Konten' })).toBeVisible();
	// An den Ursprungs-Admin kommt sie nicht heran, an Eva schon.
	await expect(b.getByRole('button', { name: 'Weitere Aktionen: Eva' })).toBeVisible();
	await expect(b.getByText(/Ursprungs-Admin/)).toBeVisible();
	await expect(b.getByRole('button', { name: 'Weitere Aktionen: Testkonto' })).toHaveCount(0);

	await menue('Eva', 'Konto löschen…');
	const weg = a.getByRole('dialog', { name: 'Konto löschen' });
	await weg.getByRole('button', { name: 'Löschen' }).click();
	await expect(a.getByRole('button', { name: 'Weitere Aktionen: Eva' })).toHaveCount(0, {
		timeout: 20_000
	});
	expect(await welt.db.prepare('SELECT count(*) AS n FROM zugaenge').first('n')).toBe(2);
});

/** Vom Seitenanfang aus: Sonst gelten Knöpfe, die halb unter der Kopfleiste liegen, als zu klein. */
const ohneVerstoss = async (p: Page, wo: string) => {
	await p.evaluate(() => scrollTo(0, 0));
	const { violations } = await new AxeBuilder({ page: p })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
		.exclude('.profilbild')
		.analyze();
	expect(
		violations.flatMap((v) => v.nodes.map((n) => `${wo} ${v.id}: ${n.target.join(' ')}`))
	).toEqual([]);
};
/** Ohne Bewegung: Sonst misst die Prüfung mitten im Aufklappen des Menüs. */
const hellUndDunkel = async (p: Page, pruefen: (modus: string) => Promise<void>) => {
	await p.emulateMedia({ reducedMotion: 'reduce' });
	for (const modus of ['dunkel', 'hell']) {
		await p.evaluate((m) => localStorage.setItem('jh.modus', m), modus);
		await p.reload();
		await pruefen(modus);
	}
	await p.emulateMedia({ reducedMotion: null });
};

test('Gruppen und Kinder: verwalten, Eltern einladen, Daten ändern, Einwilligung widerrufen', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const [a, c] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	await verbinden(a);
	await verbunden(a);
	// Wie nach dem Einloggen mit Passkey, der hat oben seinen eigenen Test.
	await db.prepare('UPDATE sitzungen SET stark = 1').run();

	const dialog = a.getByRole('dialog');
	const speichern = async (p: Page, knopf = 'Speichern') => {
		await p.getByRole('dialog').getByRole('button', { name: knopf, exact: true }).click();
		await expect(p.getByRole('dialog')).toHaveCount(0);
	};
	const ohneBefund = (p: Page) =>
		hellUndDunkel(p, async (modus) => {
			await expect(p.getByRole('main').getByText('Ida').first()).toBeVisible();
			await ohneVerstoss(p, modus);
		});

	// Gruppe anlegen und umbenennen, Kind anlegen.
	await a.goto('/konto/gruppen');
	await a.getByRole('button', { name: 'Neue Gruppe' }).click();
	await dialog.getByLabel('Name').fill('Bären');
	await speichern(a, 'Anlegen');
	await a.getByRole('button', { name: 'Gruppe bearbeiten' }).click();
	await dialog.getByLabel('Name').fill('Braunbären');
	await speichern(a);
	await expect(a.getByRole('combobox', { name: 'Gruppe' })).toContainText('Braunbären');
	await a.getByRole('button', { name: 'Kind anlegen' }).click();
	await dialog.getByLabel('Vorname').fill('Ida');
	await dialog.getByLabel('Nachname').fill('Echt');
	await speichern(a, 'Anlegen');

	// Name und Gruppen in einem Zug, dann „Nicht mehr dabei“ und zurück.
	const zeile = a.getByRole('listitem').filter({ hasText: 'Echt' });
	await a.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await dialog.getByLabel('Vorname').fill('Ida-Marie');
	await dialog.getByLabel('Adler').check();
	await speichern(a);
	await expect(zeile).toContainText('Ida-Marie Echt');
	await expect(zeile).toContainText(/Adler, Braunbären|Braunbären, Adler/);
	await a.getByRole('button', { name: 'Verwalten: Ida-Marie Echt' }).click();
	await dialog.getByRole('button', { name: 'Nicht mehr dabei' }).click();
	await expect(dialog).toHaveAccessibleName(/ist nicht mehr dabei\?$/);
	await speichern(a, 'Nicht mehr dabei');
	await expect(zeile).toHaveCount(0);
	await a.getByRole('combobox', { name: 'Gruppe' }).click();
	await a.getByRole('option', { name: 'Nicht mehr dabei' }).click();
	await a.getByRole('button', { name: 'Wieder dabei: Ida-Marie Echt' }).click();
	await expect(zeile).toHaveCount(0);
	await a.getByRole('combobox', { name: 'Gruppe' }).click();
	await a.getByRole('option', { name: 'Alle Gruppen' }).click();
	await expect(zeile).toBeVisible();
	await ohneBefund(a);

	// „Eltern einladen“ hat das Kind schon gewählt.
	await a.getByRole('button', { name: 'Verwalten: Ida-Marie Echt' }).click();
	await dialog.getByRole('link', { name: 'Eltern einladen' }).click();
	await expect(a.getByRole('combobox', { name: 'Kind' })).toContainText('Ida-Marie Echt');
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	const link = (await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!;
	await c.goto(link);
	await expect(c.getByText(/^Elternteil von Ida-Marie/)).toBeVisible();
	await c.getByLabel('Dein Name').fill('Eva');
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await c.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await c.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });

	// Die Familie ergänzt Daten und Notfallkarte.
	await c.goto('/konto/kinder');
	await c.getByRole('button', { name: /^Daten von/ }).click();
	await c.getByLabel(/^Rufname/).fill('Idi');
	await c.getByLabel(/^Geburtsdatum/).fill('2011-05-04');
	await speichern(c);
	await expect(c.getByText('„Idi“')).toBeVisible();
	const ausfuellen = async () => {
		await c.getByRole('button', { name: /^Notfallkarte von/ }).click();
		const k = c.getByRole('dialog');
		const kontakt = k.getByRole('group', { name: 'Kontakt 1' });
		await kontakt.getByLabel('Name').fill('Oma Test');
		await kontakt.getByLabel('Telefon').fill('+43 660 000');
		// Auch nach einem Widerruf muss man wieder ausdrücklich einwilligen.
		await expect(k.getByLabel(/Ich willige ein/)).not.toBeChecked();
		await k.getByLabel(/Ich willige ein/).check();
		await speichern(c);
		await expect(c.getByText('Ausgefüllt')).toBeVisible();
	};
	await ausfuellen();
	await c.getByRole('button', { name: /^Weitere Aktionen/ }).click();
	await c.getByRole('button', { name: 'Einwilligung widerrufen…' }).click();
	await speichern(c, 'Widerrufen und löschen');
	await expect(c.getByText('Fehlt', { exact: true })).toBeVisible();
	expect(await db.prepare('SELECT count(*) AS n FROM notfallkarten').first('n')).toBe(0);
	await ausfuellen();
	await ohneBefund(c);

	// Als Mitglied mit verbundenen Eltern: Rufname geht, das Geburtsdatum bleibt fest.
	await db
		.prepare(
			`INSERT INTO kind_konten (kind, zugang, art, erstellt)
			SELECT kind, (SELECT id FROM zugaenge WHERE email = ?1), 'eltern', 0 FROM kind_konten LIMIT 1`
		)
		.bind(EMAIL)
		.run();
	await db
		.prepare(
			"UPDATE kind_konten SET art = 'selbst' WHERE zugang = (SELECT id FROM zugaenge WHERE email = 'eva@example.org')"
		)
		.run();
	await c.reload();
	await c.getByRole('button', { name: /^Daten von/ }).click();
	await expect(c.getByLabel(/^Geburtsdatum/)).toBeDisabled();
	await c.getByLabel(/^Rufname/).fill('Ida-M.');
	await speichern(c);
	await expect(c.getByText('„Ida-M.“')).toBeVisible();
});

test('Erster Admin: Testkonto ausloggen, Konto anlegen, Rechte erst nach dem Absichern', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const { page } = await welt.geraet(0);
	await einloggen(page);
	await expect(page.getByText(`Eingeloggt als ${EMAIL}`)).toBeVisible({ timeout: 30_000 });
	const code = 'e'.repeat(43);
	await welt.db
		.prepare('INSERT INTO einrichtung (pruefwert, bis) VALUES (?1, ?2)')
		.bind(await einrichtungsWert(code), Date.now() + 60 * 60_000)
		.run();
	await page.goto(`/einrichten#${code}`);
	await page.getByRole('button', { name: 'Ausloggen und weiter' }).click();
	await page.getByLabel('Dein Name').fill('Chef');
	const email = page.getByLabel('E-Mail');
	await email.fill(EMAIL);
	await page.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await page.getByLabel('Passwort wiederholen').fill(PASSWORT);
	const anlegen = page.getByRole('button', { name: 'Admin-Konto anlegen' });
	await anlegen.click();
	await expect(page.getByText('Diese E-Mail hat schon ein Konto')).toBeVisible({ timeout: 30_000 });
	await email.fill('chef@example.org');
	await anlegen.click();
	await expect(page.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	expect(page.url()).not.toContain(code);
	expect(
		await welt.db
			.prepare("SELECT raum, testkonto FROM zugaenge WHERE email = 'chef@example.org'")
			.first()
	).toEqual({ raum: 'betrieb', testkonto: 0 });
	const status = () => page.evaluate(() => fetch('/api/leitung').then((r) => r.status));
	expect(await status()).toBe(403);
	await page.goto(`/einrichten#${code}`);
	await expect(page.getByText('Dieser Link gilt nicht (mehr).')).toBeVisible();

	// Ganz am Anfang gibt es keine Gruppe. Einladen geht trotzdem, sonst bliebe der erste Admin allein.
	await welt.db
		.prepare(
			"UPDATE sitzungen SET stark = 1 WHERE zugang = (SELECT id FROM zugaenge WHERE email = 'chef@example.org')"
		)
		.run();
	await page.goto('/konto/einladen');
	await expect(page.getByRole('heading', { name: 'Eine Person einladen' })).toBeVisible({
		timeout: 20_000
	});
	await page.getByLabel('Rolle').click();
	await expect(page.getByRole('option')).toHaveText([
		'Jungschar-Verantwortliche*r',
		'Minis-Verantwortliche*r'
	]);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('button', { name: 'Code erstellen' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Link erstellen' }).click();
	await expect(page.getByText('Gilt für eine Person')).toBeVisible();
	expect(await welt.db.prepare('SELECT raum, rolle, gruppe FROM einladungen').first()).toEqual({
		raum: 'betrieb',
		rolle: 'verantwortlich',
		gruppe: ''
	});
});

test('Testkonto: E-Mail ändern, danach gilt nur noch die neue', async ({ welt }) => {
	test.setTimeout(150_000);
	const { page } = await welt.geraet(0);
	await einloggen(page);
	await expect(page.getByText(`Eingeloggt als ${EMAIL}`)).toBeVisible({ timeout: 30_000 });
	await page.goto('/konto');
	await page.getByRole('button', { name: 'Adresse ändern' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByLabel('Dein Passwort').fill(PASSWORT);
	await dialog.getByLabel('Neue E-Mail').fill(EMAIL);
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(dialog.getByText('Das ist schon die aktuelle Adresse.')).toBeVisible();
	await dialog.getByLabel('Neue E-Mail').fill('neu@example.org');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(dialog).toBeHidden({ timeout: 20_000 });
	await expect(page.getByText('neu@example.org', { exact: true }).first()).toBeVisible();
	expect(await welt.db.prepare('SELECT email FROM zugaenge').first('email')).toBe(
		'neu@example.org'
	);
	// Nach dem Neuladen gilt die Sitzung weiter, auch mit dem Testraum.
	await page.goto('/einstellungen#geraet');
	await verbunden(page);
	// Ein Gerät, das noch die alte Adresse kennt, loggt sich mit der neuen ein.
	await page.evaluate(() => localStorage.setItem('jungschar-hub:konto', 'alt@example.org'));
	await welt.db.prepare('DELETE FROM sitzungen').run();
	await page.goto('/einloggen');
	await page.getByLabel('E-Mail').fill('neu@example.org');
	await page.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await page.getByRole('button', { name: 'Einloggen', exact: true }).click();
	await expect(page.getByText('Eingeloggt als neu@example.org')).toBeVisible({ timeout: 30_000 });
});

/** Alle Seiten der App mit einem Beispiel für jeden Platzhalter. */
const alleSeiten = () =>
	readdirSync('src/routes', { recursive: true })
		.map((d) => String(d).replaceAll('\\', '/'))
		.filter((d) => d.endsWith('+page.svelte'))
		.map((d) => `/${d.slice(0, -'+page.svelte'.length).replace(/\/$/, '')}`)
		.sort();

/** Füllt die Einrichtung des ersten Admins aus, bis nur noch „Admin-Konto anlegen“ fehlt. */
async function erstenAdminAusfuellen(page: Page, welt: Welt, zeichen: string) {
	const code = zeichen.repeat(43);
	await welt.db
		.prepare('INSERT INTO einrichtung (pruefwert, bis) VALUES (?1, ?2)')
		.bind(await einrichtungsWert(code), Date.now() + 60 * 60_000)
		.run();
	await page.goto(`/einrichten#${code}`);
	const ausloggen = page.getByRole('button', { name: 'Ausloggen und weiter' });
	const name = page.getByLabel('Dein Name');
	await expect(ausloggen.or(name)).toBeVisible({ timeout: 20_000 });
	if (await ausloggen.isVisible()) await ausloggen.click();
	await name.fill('Chef');
	await page.getByLabel('E-Mail').fill('chef@example.org');
	await page.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await page.getByLabel('Passwort wiederholen').fill(PASSWORT);
}
/** Rund um Sternsingen und Ratschen fragt „Neue Aktion“ zuerst nach einer Vorlage. */
const leerBeginnen = async (dialog: Locator) => {
	const leer = dialog.getByRole('button', { name: /^Leer beginnen/ });
	const name = dialog.getByLabel('Name');
	await expect(leer.or(name)).toBeVisible();
	if (await leer.isVisible()) await leer.click();
	await expect(name).toBeVisible();
};
/** Als hätte sich der Admin mit Passkey eingeloggt. */
const starkMachen = (welt: Welt) =>
	welt.db
		.prepare(
			"UPDATE sitzungen SET stark = 1 WHERE zugang = (SELECT id FROM zugaenge WHERE email = 'chef@example.org')"
		)
		.run();

test('Testkonto und echtes Konto am selben Gerät vermischen sich nie', async ({ welt }) => {
	test.setTimeout(480_000);
	const { page } = await welt.geraet(0);
	await verbinden(page);
	await verbunden(page);
	const stand = () =>
		welt.db
			.prepare(
				"SELECT count(*) AS n, sum(geloescht) AS weg, max(stand) AS stand FROM saetze WHERE raum = 'testdaten'"
			)
			.first();
	const vorher = await stand();
	// Ein zweiter Tab bleibt mit den geladenen Testdaten offen.
	const tab = await page.context().newPage();
	await tab.goto('/spiele');
	await expect(tab.getByRole('heading', { level: 1 })).toBeVisible();

	await erstenAdminAusfuellen(page, welt, 'f');
	const testraum: string[] = [];
	page.context().on('request', (r) => {
		if (r.url().includes('/api/testraum')) testraum.push(`${r.method()} ${r.url()}`);
	});
	await page.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(page.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toHaveCount(0);
	// Der andere Tab lädt von selbst neu und zeigt das echte Konto.
	await expect(tab.getByRole('button', { name: 'Was heißt „Testdaten“?' })).toHaveCount(0, {
		timeout: 20_000
	});
	await tab.close();
	await starkMachen(welt);

	// Jede Seite geht auf, ohne Testdaten. Was noch nicht speichert, sagt es.
	const namen = [...startPersonen, ...startKonten, ...startKinder]
		.map((p) => ('name' in p ? p.name : `${p.vorname} ${p.nachname}`))
		.filter((n) => n.includes(' '));
	expect(namen.length).toBeGreaterThan(10);
	const NIE_ZEIGEN = [
		...namen,
		'Testdaten',
		'Testversion',
		'Ansicht wechseln',
		'Da ist etwas schiefgelaufen'
	];
	NIE_ZEIGEN.push('Gruppe Füchse', 'Gruppe Wichtel', 'Jungscharlager 2027', 'Christmette');
	// Auf Seiten, die der Server schon ganz speichert, auch keine Vertröstungen mehr.
	const NUR_UNFERTIG = ['zum Testen', 'Protokoll-Archiv'];
	const BEISPIEL: Record<string, string> = {
		'/spiele/[id]': '/spiele/pinguinspiel',
		'/gruppenstunden/[id]': `/gruppenstunden/${startGruppenstunden[0].id}`,
		'/spielgeschichten/[id]': `/spielgeschichten/${startSpielgeschichten[0].id}`,
		'/rituale/[id]': `/rituale/${startRituale[0].id}`,
		'/leitung/rezepte/[id]': `/leitung/rezepte/${START_REZEPTE[0].id}`,
		'/leitung/rezepte/sammlungen/[id]': `/leitung/rezepte/sammlungen/${START_SAMMLUNGEN[0].id}`
	};
	const befunde: string[] = [];
	const fertig: string[] = [];
	const pruefen = async (p: Page, seite: string) => {
		await p.evaluate(() => sessionStorage.setItem('jungschar-hub:anmeldung', '"leitung"'));
		const adresse = BEISPIEL[seite] ?? seite.replace(/\[[^\]]+\]/g, 'x');
		await p.goto(adresse);
		const kopf = p
			.getByRole('heading', { level: 1 })
			.or(p.locator('main .leer[role=status]'))
			.or(p.getByText('Diesen Verlauf kannst du nicht sehen.'))
			.first();
		// Vier Tabs ohne Zwischenspeicher: gemessen 6 bis 19 Sekunden je Seite, je nach Last.
		await kopf.waitFor({ timeout: 60_000 }).catch(async () => {
			const da = (await p.locator('body').innerText()).slice(0, 300);
			throw new Error(`${seite} ohne Überschrift (${p.url()}): ${da}`);
		});
		const marke = await p.getByText(/^(Speichert noch nicht\.|Noch nicht verfügbar)$/).count();
		if (!marke && new URL(p.url()).pathname === adresse) fertig.push(seite);
		const text = await p.locator('body').innerText();
		const verboten = marke ? NIE_ZEIGEN : [...NIE_ZEIGEN, ...NUR_UNFERTIG];
		for (const n of verboten) if (text.includes(n)) befunde.push(`${seite}: ${n}`);
	};
	// Vier Tabs nebeneinander, sonst dauert es Minuten.
	const reihe = [...alleSeiten()];
	expect(reihe.length).toBeGreaterThan(40);
	await Promise.all(
		Array.from({ length: 4 }, async () => {
			const p = await page.context().newPage();
			await p.goto('/hilfe');
			for (let seite = reihe.shift(); seite; seite = reihe.shift()) await pruefen(p, seite);
			await p.close();
		})
	);
	expect(befunde).toEqual([]);
	expect(fertig.sort()).toEqual([
		'/',
		'/aktionen',
		'/aktionen/[id]',
		'/aktionen/[id]/organisation',
		'/aktionen/[id]/programm',
		'/aktivitaeten',
		'/alben',
		'/anleitung',
		'/archiv',
		'/basteln',
		'/datenschutz',
		'/einladung',
		'/einrichten',
		'/einstellungen',
		'/entdecken',
		'/feedback',
		'/fundbuero',
		'/galerie',
		'/galerie/[id]',
		'/gruppenstunden',
		'/gruppenstunden/[id]',
		'/hilfe',
		'/impressum',
		'/kalender',
		'/konto',
		'/konto/einladen',
		'/konto/kinder',
		'/leitung',
		'/leitung/aktionen',
		'/leitung/aufgaben',
		'/leitung/elternabend/[id]',
		'/leitung/elternbriefe',
		'/leitung/elternbriefe/[id]',
		'/leitung/gruppe',
		'/leitung/gruppe/[kind]',
		'/leitung/minis',
		'/leitung/minis/verlauf/[kind]',
		'/leitung/rezepte',
		'/leitung/rezepte/[id]',
		'/leitung/rezepte/sammlungen',
		'/leitung/rezepte/sammlungen/[id]',
		'/leitung/verwaltung',
		'/leitung/verwaltung/protokoll',
		'/leitung/werkzeuge',
		'/mehr',
		'/mehr/pass',
		'/minis',
		'/minis/danke/[kind]',
		'/minis/urkunde/[kind]',
		'/minis/verlauf/[kind]',
		'/neues-passwort',
		'/neuigkeiten',
		'/neuigkeiten/brief/[id]',
		'/nutzungsbedingungen',
		'/organisation',
		'/profil',
		'/rituale',
		'/rituale/[id]',
		'/spiele',
		'/spiele/[id]',
		'/spielgeschichten',
		'/spielgeschichten/[id]'
	]);
	expect(testraum).toEqual([]);

	// Zurück zum Testkonto: Alles ist noch da, nichts wurde gelöscht oder geändert.
	await page.goto('/einstellungen#geraet');
	await Promise.all([
		page.waitForEvent('load'),
		page.getByRole('button', { name: 'Ausloggen', exact: true }).click()
	]);
	await verbinden(page);
	await verbunden(page);
	expect(await stand()).toEqual(vorher);
	expect(testraum.filter((x) => x.startsWith('POST'))).toEqual([]);
});

test('Echter Betrieb: Aktion anlegen, ändern und löschen, der Kalender geht mit', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const { page } = await welt.geraet(0);
	await erstenAdminAusfuellen(page, welt, 'h');
	await page.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(page.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);

	await page.goto('/aktionen');
	await page.getByRole('button', { name: 'Aktion anlegen' }).click();
	const dialog = page.getByRole('dialog');
	await leerBeginnen(dialog);
	await dialog.getByLabel('Name').fill('Probe-Badetag');
	await dialog.getByLabel('Beschreibung').fill('Nur ein Versuch.');
	const weiter = dialog.getByRole('button', { name: 'Weiter', exact: true });
	await weiter.click();
	await dialog.getByLabel('Beginn').fill('2027-01-08');
	await dialog.getByLabel('Ende').fill('2027-01-09');
	await dialog.getByRole('combobox', { name: 'Ort' }).fill('Badesee');
	await weiter.click();
	await dialog.getByLabel('Anmeldung möglich bis').fill('2027-01-05');
	await weiter.click();
	await weiter.click();
	await dialog.getByRole('button', { name: 'Anlegen', exact: true }).click();
	const titel = (name: string) => page.getByRole('heading', { level: 1, name });
	await expect(titel('Probe-Badetag')).toBeVisible();
	// Aktion und Kalendertermin.
	await expect.poll(() => zahl(welt.db, 'Probe-Badetag')).toBe(2);
	await page.reload();
	await expect(titel('Probe-Badetag')).toBeVisible({ timeout: 20_000 });
	await expect(page.getByText(/^Speichert noch nicht/)).toHaveCount(0);

	const menue = async (name: string, punkt: string) => {
		await page.getByRole('button', { name: new RegExp(name) }).click();
		await page.getByRole('button', { name: punkt, exact: true }).click();
	};
	await menue('Probe-Badetag', 'Bearbeiten');
	await dialog.getByLabel('Name').fill('Probe-Seetag');
	await dialog.getByRole('button', { name: 'Speichern', exact: true }).click();
	await expect(titel('Probe-Seetag')).toBeVisible();
	await expect.poll(() => zahl(welt.db, 'Probe-Seetag')).toBe(2);
	await page.goto('/kalender');
	await expect(page.getByRole('link', { name: 'Probe-Seetag' }).first()).toBeVisible();

	await page.goto('/aktionen');
	await page.getByRole('link', { name: /Probe-Seetag/ }).click();
	await menue('Probe-Seetag', 'Aktion löschen');
	await dialog.getByRole('button', { name: 'Ja, löschen' }).click();
	await expect(page.getByText('Gerade keine Aktionen')).toBeVisible();
	await expect.poll(() => zahl(welt.db, 'Probe-Seetag')).toBe(0);
	await page.reload();
	await expect(page.getByText('Gerade keine Aktionen')).toBeVisible({ timeout: 20_000 });
});

test('Echter Betrieb: Lager zu zweit planen, gleichzeitige Buchungen bleiben beide', async ({
	welt
}) => {
	test.setTimeout(300_000);
	const [ga, gb] = [await welt.geraet(0), await welt.geraet(1)];
	const [a, b] = [ga.page, gb.page];
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'm');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	// Ein Lager von früher: noch ohne Programm und Organisation.
	const lager = {
		id: 'a-lager',
		titel: 'Probelager',
		kurz: '',
		beschreibung: 'Nur ein Versuch.',
		art: 'lager',
		motiv: 'lagerfeuer',
		beginn: '2027-07-11T09:00',
		ende: '2027-07-13T16:00',
		ort: 'Badesee',
		fuer: '',
		kosten: '',
		plaetze: 20,
		angemeldet: 0,
		anmeldeschluss: '2099-01-05',
		ausgeschrieben: '2026-12-01',
		ablauf: [],
		mitbringen: []
	};
	await db
		.prepare(
			"INSERT OR REPLACE INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'aktionen', ?1, ?2, 0, 1, 0)"
		)
		.bind(lager.id, JSON.stringify(lager))
		.run();
	await b.goto('/einloggen');
	await b.getByLabel('E-Mail').fill('chef@example.org');
	await b.getByLabel('Passwort').fill(PASSWORT);
	await b.getByRole('button', { name: 'Einloggen', exact: true }).click();
	await expect(b.getByText(/^Deine Leitungsrechte gelten erst/)).toBeVisible({ timeout: 30_000 });
	await starkMachen(welt);

	await a.goto('/aktionen/a-lager');
	await a.getByRole('button', { name: 'Lagerplanung anlegen' }).click();
	await expect(a.getByRole('button', { name: 'Lagerplanung anlegen' })).toHaveCount(0);
	const orga = async () =>
		JSON.parse(
			(await db
				.prepare("SELECT json FROM saetze WHERE sammlung = 'lagerorga' AND id = 'a-lager'")
				.first<string>('json')) ?? '{}'
		) as { buchungen?: { nr: number; text: string }[] };
	await expect.poll(async () => (await orga()).buchungen).toEqual([]);

	// Beide Seiten zeigen nichts mehr als „Speichert noch nicht“, die Zahlen kommen vom Server.
	await a.goto('/aktionen/a-lager/organisation');
	await expect(a.getByText(/^0 Kinder aus den Anmeldungen/)).toBeVisible({ timeout: 20_000 });
	await expect(a.getByText(/^Speichert noch nicht/)).toHaveCount(0);
	await hellUndDunkel(a, async (modus) => {
		await expect(a.getByText(/^0 Kinder aus den Anmeldungen/)).toBeVisible({ timeout: 20_000 });
		await ohneVerstoss(a, `Lager-Organisation ${modus}`);
	});

	const zurKassa = async (p: Page) => {
		await p.goto('/aktionen/a-lager/organisation?bereich=kassa');
		await expect(p.getByRole('button', { name: 'Buchung', exact: true })).toBeVisible({
			timeout: 20_000
		});
	};
	const buchen = async (p: Page, text: string) => {
		await p.getByRole('button', { name: 'Buchung', exact: true }).click();
		await p.getByRole('textbox', { name: /Wofür/ }).fill(text);
		await p.getByRole('textbox', { name: /Betrag/ }).fill('5,00');
		await p.getByRole('button', { name: 'Buchen', exact: true }).click();
		await expect(p.getByText(text).first()).toBeVisible();
	};
	await zurKassa(a);
	await zurKassa(b);
	gb.netz(false);
	await buchen(b, 'Brot von Gerät B');
	await buchen(a, 'Milch von Gerät A');
	await expect.poll(async () => (await orga()).buchungen?.length).toBe(1);
	gb.netz(true);
	await expect(b.getByText(/Dein Beleg 1 hat jetzt die Nummer 2/)).toBeVisible({ timeout: 30_000 });
	await expect
		.poll(async () => (await orga()).buchungen?.map((x) => `${x.nr} ${x.text}`))
		.toEqual(['1 Milch von Gerät A', '2 Brot von Gerät B']);
	await a.reload();
	await expect(a.getByText('Brot von Gerät B').first()).toBeVisible({ timeout: 20_000 });

	// Ohne Verbindung zu den Anmeldungen: Warnung statt 0 Kinder.
	await a.route('**/api/kueche', (r) => r.abort());
	await a.goto('/aktionen/a-lager/organisation');
	await expect(a.getByText('Zahlen aus den Anmeldungen fehlen')).toBeVisible({ timeout: 20_000 });
	await expect(a.getByText(/Kinder aus den Anmeldungen/)).toHaveCount(0);

	await a.goto('/aktionen/a-lager/programm');
	await expect(a.getByRole('heading', { name: 'Lagerprogramm', level: 1 })).toBeVisible();
	await hellUndDunkel(a, async (modus) => {
		await expect(a.getByRole('heading', { name: 'Überblick' })).toBeVisible({ timeout: 20_000 });
		await ohneVerstoss(a, `Lagerprogramm ${modus}`);
	});
});

test('Echter Betrieb: Verwaltung mit Gruppen, Leitung, Anfragen und Ursprungs-Admin', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const { page } = await welt.geraet(0);
	await erstenAdminAusfuellen(page, welt, 'v');
	await page.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(page.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	const { db } = welt;
	const konto = (id: string, art: string, gruppe = '') => [
		db
			.prepare(
				`INSERT INTO zugaenge (id, email, name, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
				VALUES (?1, lower(?1) || '@example.org', ?1, 'betrieb', 's', '{}', 'p', 1, 1)`
			)
			.bind(id),
		...(art
			? [
					db
						.prepare('INSERT INTO rollen (zugang, art, gruppe, erstellt) VALUES (?1, ?2, ?3, 1)')
						.bind(id, art, gruppe)
				]
			: []),
		db
			.prepare(
				"INSERT INTO passkeys (id, zugang, schluessel, zaehler, wege, name, erstellt) VALUES (?1, ?1, '', 0, '[]', '', 0)"
			)
			.bind(id)
	];
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, alter_von, alter_bis, stand) VALUES ('g-1', 'betrieb', 'Seesterne', '⭐', 6, 8, 1), ('g-2', 'betrieb', 'Delfine', '🐬', 9, 11, 1)"
		),
		db.prepare(
			"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES ('k-1', 'betrieb', 'Ida', 'Echt', 0), ('k-2', 'betrieb', 'Max', 'Echt', 0)"
		),
		db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('k-1', 'g-1')"),
		...konto('Moni', 'verantwortlich'),
		...konto('Gerda', 'gl', 'g-1'),
		...konto('Zweitadmin', 'admin'),
		...konto('Eva', ''),
		db
			.prepare(
				"INSERT INTO anfragen (id, zugang, art, gruppe, erstellt, vorname, nachname) VALUES ('a-1', 'Eva', 'eltern', 'g-1', ?1, 'Leo', 'Probe')"
			)
			.bind(Date.now())
	]);

	await page.goto('/leitung/verwaltung');
	await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung' })).toBeVisible();
	await expect(page.getByText(/^Speichert noch nicht/)).toHaveCount(0);
	const zeile = (text: string) => page.getByRole('listitem').filter({ hasText: text });
	await expect(zeile('Seesterne')).toContainText('Leitung Gerda');
	await expect(zeile('Delfine')).toContainText('ohne Leitung');
	await expect(page.getByRole('link', { name: 'Ohne Gruppe (1)' })).toBeVisible();
	const dialog = page.getByRole('dialog');
	await page.getByRole('button', { name: 'Gruppe anlegen' }).click();
	await dialog.getByLabel('Name').fill('Möwen');
	await dialog.getByRole('button', { name: 'Anlegen' }).click();
	await expect(zeile('Möwen')).toBeVisible();

	const teil = (name: RegExp) => page.getByRole('radio', { name }).click();
	const menue = async (name: string, punkt: string) => {
		await page.getByRole('button', { name: `Weitere Aktionen: ${name}` }).click();
		await page.getByRole('button', { name: punkt, exact: true }).click();
	};
	const bestaetigen = async (knopf: string) => {
		await dialog.getByLabel('Dein Passwort').fill(PASSWORT);
		await dialog.getByRole('button', { name: knopf, exact: true }).click();
		await expect(dialog).toHaveCount(0, { timeout: 30_000 });
	};
	await teil(/^Leitung$/);
	await expect(zeile('Chef (du)')).toContainText('Ursprungs-Admin');
	await expect(page.getByText('Eva')).toHaveCount(0);
	await menue('Gerda', 'Rollen und Gruppen…');
	await dialog.getByLabel('Seesterne').uncheck();
	await expect(dialog.getByText(/^Ohne Rolle sieht Gerda/)).toBeVisible();
	await dialog.getByLabel('Delfine').check();
	await bestaetigen('Speichern');
	await expect(zeile('Gerda')).toContainText('Delfine');
	// Auch der Ursprungs-Admin kann eine Gruppe leiten.
	await menue('Chef', 'Meine Gruppen…');
	await expect(dialog.getByLabel('Jungschar-Verantwortliche*r')).toHaveCount(0);
	await dialog.getByLabel('Seesterne').check();
	await bestaetigen('Speichern');
	await expect(zeile('Chef (du)')).toContainText('Seesterne');

	await menue('Moni', 'Zum Admin machen…');
	await bestaetigen('Zum Admin machen');
	await menue('Zweitadmin', 'Admin-Rechte nehmen…');
	await bestaetigen('Rechte nehmen');
	await expect(zeile('Zweitadmin')).toContainText('Jungschar-Verantwortliche*r');

	// Weitergeben: beide Namen genau, sonst geht nichts hinaus.
	await menue('Moni', 'Ursprungs-Rolle weitergeben…');
	await dialog.getByLabel('Dein Name: Chef').fill('Chefin');
	await dialog.getByRole('button', { name: 'Weitergeben' }).click();
	await expect(dialog.getByText('Bitte tippe genau „Chef“ ein.')).toBeVisible();
	await expect(dialog.getByText('Bitte wähle eine Möglichkeit.')).toBeVisible();
	await dialog.getByLabel('Dein Name: Chef').fill('Chef');
	await dialog.getByLabel('Name der Zielperson: Moni').fill('Moni');
	await dialog.getByRole('radio', { name: /Zusätzlich/ }).check();
	await bestaetigen('Weitergeben');
	await expect(zeile('Moni')).toContainText('Ursprungs-Admin');
	await expect(page.getByRole('button', { name: 'Weitere Aktionen: Moni' })).toHaveCount(0);
	await menue('Chef', 'Ursprungs-Rolle abgeben…');
	await bestaetigen('Abgeben');
	await expect(zeile('Chef (du)')).not.toContainText('Ursprungs-Admin');

	await teil(/^Anfragen \(1\)$/);
	await page.getByRole('button', { name: 'Bestätigen: Eva für Leo Probe' }).click();
	await dialog.getByRole('button', { name: 'Bestätigen' }).click();
	await expect(page.getByText('Keine offenen Anfragen')).toBeVisible();
	await teil(/^Konten$/);
	await expect(zeile('eva@example.org')).toContainText('Verbunden mit Leo');
	await menue('Eva', 'Konto löschen…');
	await bestaetigen('Löschen');
	await expect(zeile('eva@example.org')).toHaveCount(0);

	await page.goto('/konto/einladen');
	await page.getByRole('region', { name: 'Konten' }).getByRole('link').click();
	await expect(page).toHaveURL(/\/leitung\/verwaltung$/);
	for (const t of [/^Gruppen$/, /^Leitung$/, /^Anfragen/, /^Konten$/])
		await hellUndDunkel(page, async (modus) => {
			await teil(t);
			await ohneVerstoss(page, `${t} ${modus}`);
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
				`${t}: nichts ragt hinaus`
			).toBe(true);
		});
});

test('Echter Betrieb: Papierkorb, die Familie verlangt die Löschung, der Admin stellt Fristen ein', async ({
	welt
}) => {
	test.setTimeout(300_000);
	const [a, c] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	// Fristen rechnen Server und App mit der echten Uhr.
	for (const p of [a, c]) await p.clock.setFixedTime(new Date());
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'p');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-1', 'betrieb', 'Seesterne', '', 1)"
		),
		...['Ida', 'Max'].flatMap((v) => [
			db
				.prepare(
					"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES (?1, 'betrieb', ?1, 'Echt', 0)"
				)
				.bind(v),
			db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES (?1, 'g-1')").bind(v)
		])
	]);
	const kinder = () => db.prepare('SELECT count(*) AS n FROM kinder').first('n');

	await a.goto('/konto/einladen');
	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await c.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await c.getByLabel('Dein Name').fill('Eva');
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await c.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await c.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });

	// Das Protokoll eines Kindes: für die Familie freigeben und als PDF laden.
	const dialog = a.getByRole('dialog');
	await a.goto('/leitung/verwaltung/protokoll?kind=Ida');
	await a.getByRole('button', { name: 'Für die Familie freigeben' }).click();
	await ohneVerstoss(a, 'Protokoll freigeben');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(a.getByRole('button', { name: 'Für die Familie freigegeben' })).toBeVisible();
	const datei = a.waitForEvent('download');
	await a.getByRole('button', { name: 'PDF' }).click();
	expect((await datei).suggestedFilename()).toMatch(/^protokoll-.*\.pdf$/);
	await c.goto('/konto/kinder');
	await c.getByRole('button', { name: 'Weitere Aktionen: Ida' }).click();
	await ohneVerstoss(c, 'Menü der Familie');
	await c.getByRole('button', { name: 'Protokoll ansehen' }).click();
	await expect(c.getByText(/Chef hat eine Einladung .*Ida Echt/)).toBeVisible();
	await ohneVerstoss(c, 'Protokoll der Familie');

	// Foto zum Erkennen: Der Admin schaltet es ein, die Familie lädt hoch, die Gruppenleitung sieht es.
	await expect(c.getByText('Foto zum Erkennen')).toHaveCount(0);
	await a.goto('/leitung/verwaltung');
	await a.getByRole('button', { name: 'Weitere Aktionen: Verwaltung' }).click();
	await a.getByRole('button', { name: 'Fotos zum Erkennen einschalten' }).click();
	await dialog.getByRole('button', { name: 'Einschalten' }).click();
	await expect(a.getByText('Fotos zum Erkennen sind eingeschaltet.')).toBeVisible();
	await c.reload();
	await c.getByRole('switch', { name: /Foto zum Erkennen erlauben/ }).click();
	const foto = await c.evaluate(() => {
		const bild = Object.assign(document.createElement('canvas'), { width: 400, height: 300 });
		const stift = bild.getContext('2d')!;
		stift.fillStyle = 'teal';
		stift.fillRect(0, 0, 400, 300);
		return bild.toDataURL('image/png').split(',')[1];
	});
	await c.getByLabel('Foto wählen').setInputFiles({
		name: 'ida.png',
		mimeType: 'image/png',
		buffer: Buffer.from(foto, 'base64')
	});
	const geladen = (p: Page, wo: string) =>
		expect
			.poll(() =>
				p.locator(wo).evaluateAll((l) => (l as HTMLImageElement[]).map((b) => b.naturalWidth))
			)
			.toEqual([256]);
	await geladen(c, 'img[src*="/erkennung/foto/"]');
	await ohneVerstoss(c, 'Foto zum Erkennen');
	// Als Admin allein sieht man es nicht, erst als Leitung der Gruppe.
	await a.goto('/leitung/gruppe#kinder');
	await expect(a.getByRole('button', { name: 'Verwalten: Ida Echt' })).toBeVisible();
	await expect(a.locator('img[src*="/erkennung/foto/"]')).toHaveCount(0);
	await db
		.prepare(
			"INSERT INTO rollen (zugang, art, gruppe, erstellt) SELECT zugang, 'gl', 'g-1', 0 FROM rollen WHERE art = 'admin'"
		)
		.run();
	await a.reload();
	await geladen(a, 'img[src*="/erkennung/foto/"]:visible');
	await ohneVerstoss(a, 'Kinderliste mit Foto');

	// Die Leitung löscht: 30 Tage im Papierkorb, der Admin holt zurück.
	const teil = (name: RegExp) => a.getByRole('radio', { name }).click();
	const zeile = (text: string) => a.getByRole('listitem').filter({ hasText: text });
	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Verwalten: Max Echt' }).click();
	await dialog.getByRole('button', { name: 'Löschen…' }).click();
	await expect(dialog).toContainText('Der Admin kann alles noch 30 Tage lang zurückholen');
	await dialog.getByLabel('Tage im Papierkorb').fill('5');
	await expect(dialog).toContainText('noch 5 Tage lang');
	await dialog.getByRole('button', { name: 'Löschen', exact: true }).click();
	await expect(a.getByRole('button', { name: 'Verwalten: Max Echt' })).toHaveCount(0);
	expect(await kinder()).toBe(2);
	await a.goto('/leitung/verwaltung#papierkorb');
	await expect(zeile('Max Echt')).toContainText('noch 5 Tage');
	await hellUndDunkel(a, async (modus) => {
		await expect(zeile('Max Echt')).toBeVisible({ timeout: 20_000 });
		await ohneVerstoss(a, `Papierkorb ${modus}`);
		expect(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	});
	await a.getByRole('button', { name: 'Zurückholen: Max Echt' }).click();
	await dialog.getByRole('button', { name: 'Zurückholen' }).click();
	await expect(a.getByText('Der Papierkorb ist leer')).toBeVisible();

	// Bild der Gruppe: ein Aufnäher, danach ein eigenes.
	await teil(/^Gruppen$/);
	const gruppenbild = a.locator('.gruppe img');
	for (const wahl of ['Fuchs', 'eigenes'] as const) {
		await a.getByRole('button', { name: 'Weitere Aktionen: Gruppe Seesterne' }).click();
		await a.getByRole('button', { name: 'Bearbeiten…' }).click();
		await dialog.getByRole('button', { name: 'Bild auswählen: Bild' }).click();
		const auswahl = a.getByRole('dialog', { name: 'Bild auswählen' });
		if (wahl === 'Fuchs') {
			await ohneVerstoss(a, 'Bild der Gruppe');
			await auswahl.getByRole('radio', { name: wahl }).check({ force: true });
		} else
			await auswahl
				.locator('input[type=file]')
				.first()
				.setInputFiles({
					name: 'g.png',
					mimeType: 'image/png',
					buffer: Buffer.from(foto, 'base64')
				});
		await auswahl.getByRole('button', { name: 'Übernehmen' }).click();
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect(gruppenbild).toHaveAttribute(
			'src',
			wahl === 'Fuchs' ? /tierpark\.svg$/ : /\/api\/bilder\/.*#rund$/
		);
		await expect
			.poll(() => gruppenbild.evaluate((b: HTMLImageElement) => b.naturalWidth))
			.toBeGreaterThan(0);
	}

	// Die Gruppe auflösen: Die Kinder bleiben, beim Zurückholen sind sie wieder drin.
	const inGruppe = () => db.prepare('SELECT count(*) AS n FROM kind_gruppen').first('n');
	await teil(/^Gruppen$/);
	await a.getByRole('button', { name: 'Weitere Aktionen: Gruppe Seesterne' }).click();
	await a.getByRole('button', { name: 'Auflösen…' }).click();
	await dialog.getByRole('radio', { name: 'Ohne Gruppe lassen' }).click();
	await ohneVerstoss(a, 'Gruppe auflösen');
	await dialog.getByRole('button', { name: 'Auflösen' }).click();
	await expect(a.getByText('Noch keine Gruppe')).toBeVisible();
	expect(await inGruppe()).toBe(0);
	await teil(/^Papierkorb$/);
	await expect(zeile('Seesterne')).toContainText('Gruppe mit 2 Kindern');
	// Sonst misst die Prüfung mitten im Wechsel der Reiter.
	await a.emulateMedia({ reducedMotion: 'reduce' });
	await ohneVerstoss(a, 'Papierkorb mit Gruppe');
	await expect(a.getByRole('list', { name: 'Gruppen' }).locator('img')).toHaveAttribute(
		'src',
		/#rund$/
	);
	await a.getByRole('button', { name: 'Zurückholen: Seesterne' }).click();
	await dialog.getByRole('button', { name: 'Zurückholen' }).click();
	await expect(a.getByText('Der Papierkorb ist leer')).toBeVisible();
	expect(await inGruppe()).toBe(2);

	await a.getByRole('button', { name: 'Fristen ändern' }).click();
	await dialog.getByLabel('Wenn die Leitung löscht (Tage)').fill('91');
	await expect(dialog).toContainText('Bitte eine ganze Zahl von 0 bis 90.');
	await dialog.getByLabel('Wenn die Leitung löscht (Tage)').fill('14');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(a.getByText('14 Tage im Papierkorb')).toBeVisible();

	// Die Familie verlangt es, zuerst abgelehnt, dann sofort endgültig.
	const beantragen = async () => {
		await c.goto('/konto/kinder');
		await c.getByRole('button', { name: 'Weitere Aktionen: Ida' }).click();
		await c.getByRole('button', { name: 'Löschung beantragen…' }).click();
		await c.getByRole('dialog').getByRole('button', { name: 'Löschung beantragen' }).click();
		await expect(c.getByText('Löschung beantragt', { exact: true })).toBeVisible();
	};
	await beantragen();
	await hellUndDunkel(c, async (modus) => {
		await expect(c.getByText('Löschung beantragt', { exact: true })).toBeVisible();
		await ohneVerstoss(c, `Löschantrag ${modus}`);
	});
	await a.goto('/leitung/verwaltung');
	await hellUndDunkel(a, async (modus) => {
		await teil(/^Anfragen \(1\)$/);
		await expect(zeile('Ida Echt')).toBeVisible();
		await ohneVerstoss(a, `Löschanträge ${modus}`);
	});
	await a.getByRole('button', { name: 'Weitere Aktionen: Löschantrag Ida Echt' }).click();
	await a.getByRole('button', { name: 'Ablehnen…' }).click();
	await dialog.getByLabel(/^Begründung/).fill('Das Lager ist noch nicht abgerechnet.');
	await dialog.getByRole('button', { name: 'Ablehnen' }).click();
	await expect(a.getByText('Keine offenen Anfragen')).toBeVisible();
	await c.reload();
	await expect(c.getByText('Das Lager ist noch nicht abgerechnet.')).toBeVisible();
	await beantragen();
	await a.reload();
	await teil(/^Anfragen \(1\)$/);
	await a.getByRole('button', { name: 'Löschen: Ida Echt' }).click();
	await expect(dialog).toContainText('Alle Daten sind sofort weg');
	await dialog.getByRole('button', { name: 'Endgültig löschen' }).click();
	await expect(a.getByText('Keine offenen Anfragen')).toBeVisible();
	expect(await kinder()).toBe(1);
	await c.reload();
	await expect(c.getByRole('button', { name: 'Weitere Aktionen: Ida' })).toHaveCount(0);
});

test('Echter Betrieb: Der Admin nimmt einer Gruppenleitung Rechte weg und gibt sie zurück', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const [a, g] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'r');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-1', 'betrieb', 'Seesterne', '', 1), ('g-2', 'betrieb', 'Delfine', '', 1)"
		),
		db.prepare(
			"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES ('ida', 'betrieb', 'Ida', 'Echt', 0)"
		),
		db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('ida', 'g-1')")
	]);
	await a.goto('/konto/einladen?rolle=gl');
	await a.getByLabel('Gruppe', { exact: true }).first().click();
	await a.getByRole('option', { name: 'Seesterne' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await g.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await g.getByLabel('Dein Name').fill('Gerda');
	await g.getByLabel('E-Mail').fill('gerda@example.org');
	await g.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await g.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await g.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(g.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	await db.prepare('UPDATE sitzungen SET stark = 1').run();
	await g.goto('/leitung/gruppe#kinder');
	await expect(g.getByRole('button', { name: 'Kind anlegen' })).toBeVisible();

	const dialog = a.getByRole('dialog');
	const gerda = a.getByRole('listitem').filter({ hasText: 'Gerda' });
	const rechte = async () => {
		await a.getByRole('button', { name: 'Weitere Aktionen: Gerda' }).click();
		await a.getByRole('button', { name: 'Rechte einschränken…' }).click();
	};
	const speichern = async () => {
		await dialog.getByLabel('Dein Passwort').fill(PASSWORT);
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect(dialog).toHaveCount(0, { timeout: 30_000 });
	};
	await a.goto('/leitung/verwaltung');
	const leitung = () => a.getByRole('radio', { name: /^Leitung$/ }).click();
	await leitung();
	await rechte();
	for (const name of [/^Kinder aufnehmen/, /^Kinder bearbeiten/, /^Termine und Infos/])
		await dialog.getByRole('switch', { name }).click();
	// Alles auf einen Blick, ohne Scrollen (Handy und PC).
	expect(await dialog.evaluate((d) => d.scrollHeight <= d.clientHeight + 1)).toBe(true);
	await ohneVerstoss(a, 'Rechte');
	await speichern();
	const gesperrt = gerda.getByRole('list', { name: 'Darf gerade nicht' }).getByRole('listitem');
	await expect(gesperrt).toHaveText(['Kinder aufnehmen', 'Kinder bearbeiten', 'Termine und Infos']);
	await hellUndDunkel(a, async (modus) => {
		await leitung();
		await expect(gesperrt).toHaveCount(3);
		await ohneVerstoss(a, `Leitung ${modus}`);
		expect(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	});

	// Gerda hat die Seite noch offen: Der Server sagt nein, danach stimmen auch die Knöpfe.
	await g.getByRole('button', { name: 'Kind anlegen' }).click();
	await g.getByRole('dialog').getByLabel('Vorname').fill('Neu');
	await g.getByRole('dialog').getByLabel('Nachname').fill('Echt');
	await g.getByRole('dialog').getByRole('button', { name: 'Anlegen' }).click();
	await expect(g.getByText(/dein Konto darf es nicht/)).toBeVisible();
	await g.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
	await expect(g.getByRole('button', { name: 'Kind anlegen' })).toHaveCount(0);
	expect(await db.prepare('SELECT count(*) AS n FROM kinder').first('n')).toBe(1);
	await g.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await expect(g.getByRole('dialog').getByRole('checkbox', { name: 'Seesterne' })).toBeVisible();
	await expect(g.getByRole('dialog').getByLabel('Vorname')).toHaveCount(0);
	await ohneVerstoss(g, 'Verwalten ohne Rechte');
	await g.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
	await g.goto('/konto/einladen');
	await expect(g.getByText('Gerade nicht freigeschaltet')).toBeVisible();
	await expect(g.getByRole('button', { name: /erstellen/ })).toHaveCount(0);

	await leitung();
	await rechte();
	for (const name of [/^Kinder aufnehmen/, /^Kinder bearbeiten/, /^Termine und Infos/])
		await dialog.getByRole('switch', { name }).click();
	await speichern();
	await expect(gesperrt).toHaveCount(0);
	await g.reload();
	await expect(g.getByRole('button', { name: 'Link erstellen' })).toBeVisible();
});

test('Echter Betrieb: Admin-Übergabe, vorschlagen, zu zweit bestätigen, der Admin widerspricht', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const [a, v] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'u');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await a.goto('/konto/einladen?rolle=verantwortlich');
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await v.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await v.getByLabel('Dein Name').fill('Vera');
	await v.getByLabel('E-Mail').fill('vera@example.org');
	await v.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await v.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await v.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(v.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	await db.prepare('UPDATE sitzungen SET stark = 1').run();
	for (const name of ['Cleo', 'Ben'])
		await db.batch([
			db
				.prepare(
					"INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt, testkonto, name) VALUES (?1, ?1 || '@example.org', 'betrieb', '', '{}', '', 1, 0, 0, ?1)"
				)
				.bind(name),
			db
				.prepare("INSERT INTO rollen (zugang, art, erstellt) VALUES (?1, 'verantwortlich', 0)")
				.bind(name),
			db
				.prepare(
					"INSERT INTO passkeys (id, zugang, schluessel, zaehler, wege, name, erstellt) VALUES ('pk-' || ?1, ?1, '', 0, '[]', '', 0)"
				)
				.bind(name)
		]);

	const dialog = v.getByRole('dialog');
	const bestaetigen = async (knopf: string) => {
		await dialog.getByLabel('Dein Passwort').fill(PASSWORT);
		await dialog.getByRole('button', { name: knopf, exact: true }).click();
		await expect(dialog).toHaveCount(0, { timeout: 30_000 });
	};
	await v.goto('/leitung/verwaltung#leitung');
	await v.getByRole('button', { name: 'Weitere Aktionen: Cleo' }).click();
	await v.getByRole('button', { name: 'Als Admin vorschlagen…' }).click();
	await ohneVerstoss(v, 'Vorschlagen');
	await bestaetigen('Beantragen');
	await v.goto('/leitung/verwaltung#anfragen');
	await expect(v.getByText('Cleo soll zusätzlich Admin werden')).toBeVisible();
	await v.getByRole('button', { name: 'Zurückziehen…' }).click();
	await dialog.getByRole('button', { name: 'Zurückziehen', exact: true }).click();
	await expect(v.getByText('Cleo soll zusätzlich Admin werden')).toHaveCount(0);

	await db
		.prepare(
			"INSERT INTO uebergaben (id, raum, ziel, von, gestellt) VALUES ('u-1', 'betrieb', 'Cleo', 'Ben', ?1)"
		)
		.bind(new Date().toISOString().slice(0, 10))
		.run();
	await v.reload();
	await v.getByRole('button', { name: 'Bestätigen…' }).click();
	await bestaetigen('Bestätigen');
	await expect(v.getByText('Beantragt von Ben und Vera')).toBeVisible();

	await a.goto('/leitung');
	await expect(a.getByText('Admin-Übergabe ansehen').first()).toBeVisible();
	await a.goto('/leitung/verwaltung#anfragen');
	await hellUndDunkel(a, async (modus) => {
		await expect(a.getByText('Beantragt von Ben und Vera')).toBeVisible();
		await ohneVerstoss(a, `Übergabe ${modus}`);
		expect(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	});
	if (process.env.BILD)
		await a.screenshot({ path: `${process.env.BILD}/uebergabe-${test.info().project.name}.png` });

	// Sicherung (0054) und Nachrichten aufs Handy (0055) sieht der Admin im selben Konto.
	const paar = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
		...(['sign', 'verify'] as const)
	]);
	const roh = await crypto.subtle.exportKey('raw', paar.publicKey);
	const { d } = await crypto.subtle.exportKey('jwk', paar.privateKey);
	Object.assign(welt.env, {
		...{ PUSH_SCHLUESSEL: Buffer.from(roh).toString('base64url'), PUSH_GEHEIMNIS: d }
	});
	await db
		.prepare(
			"INSERT INTO sicherungen (id, tag, begonnen, fertig) VALUES ('s-1', '2027-01-01', ?1, ?1)"
		)
		.bind(Date.now() - 3_600_000)
		.run();
	// Der Testbrowser kennt keinen Push-Dienst: Erlaubnis und Gerät liegen schon bereit.
	await a.addInitScript(() =>
		Object.defineProperty(Notification, 'permission', { get: () => 'granted' })
	);
	await db
		.prepare(
			`INSERT INTO push_geraete (adresse, zugang, sitzung, stark, erstellt)
			SELECT 'https://fcm.googleapis.com/fcm/send/' || abdruck, zugang, abdruck, 1, 0 FROM sitzungen`
		)
		.run();
	for (const [weg, teil, name] of [
		['/leitung/verwaltung#papierkorb', a.getByRole('region', { name: 'Sicherung' }), 'sicherung'],
		[
			'/einstellungen#benachrichtigungen',
			a.getByRole('switch', { name: 'Infos und Elternbriefe' }),
			'push'
		]
	] as const) {
		await a.goto(weg);
		await expect(teil).toBeVisible();
		await teil.scrollIntoViewIfNeeded();
		await ohneVerstoss(a, name);
		expect(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
		if (process.env.BILD)
			await a.screenshot({
				path: `${process.env.BILD}/${name}-${test.info().project.name}.png`
			});
	}
	await a.goto('/einstellungen#benachrichtigungen');
	await a.getByRole('switch', { name: 'Infos und Elternbriefe' }).click();
	await expect
		.poll(() => db.prepare('SELECT thema, an FROM push_wahl').first())
		.toEqual({ thema: 'neuigkeiten', an: 1 });
	await a.goto('/leitung/verwaltung#anfragen');
	await a.getByRole('button', { name: 'Widersprechen…' }).click();
	await a.getByRole('dialog').getByRole('button', { name: 'Widersprechen', exact: true }).click();
	await expect(a.getByText('Ben und Vera', { exact: true })).toBeVisible();
	expect(await db.prepare("SELECT status FROM uebergaben WHERE id = 'u-1'").first('status')).toBe(
		'widersprochen'
	);
});

test('Echter Betrieb: E-Mails, Adresse bestätigen, Einladung schicken, Passwort vergessen', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const post = postfach();
	Object.assign(welt.env, {
		...{ MAIL_KONTO: 'app@example.org', MAIL_PASSWORT: 'x', MAIL_VERBINDEN: post.verbinden }
	});
	const [a, b] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	await erstenAdminAusfuellen(a, welt, 'm');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);

	await a.goto('/konto');
	await expect(a.getByText('Noch nicht bestätigt')).toBeVisible();
	await ohneVerstoss(a, 'Nicht bestätigt');
	await a.getByRole('button', { name: 'E-Mail bestätigen' }).click();
	const dialog = a.getByRole('dialog', { name: 'Code eingeben' });
	await expect(dialog).toBeVisible();
	await ohneVerstoss(a, 'Code');
	if (process.env.BILD)
		await a.screenshot({ path: `${process.env.BILD}/mailcode-${test.info().project.name}.png` });
	// Der Knopf in der E-Mail öffnet denselben Dialog mit eingetragenem Code.
	const code = /\d{6}/.exec(post.briefe[0].betreff)![0];
	await a.goto('/kalender');
	await a.goto(`/konto#code=${code}`);
	await expect(dialog.getByLabel('Code')).toHaveValue(code);
	await dialog.getByRole('button', { name: 'Bestätigen', exact: true }).click();
	await expect(a.getByText('Noch nicht bestätigt')).toHaveCount(0);

	await a.goto('/konto/einladen?rolle=verantwortlich');
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await a.getByLabel('Per E-Mail schicken').fill('vera@example.org');
	await ohneVerstoss(a, 'Einladung schicken');
	expect(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	if (process.env.BILD)
		await a.screenshot({ path: `${process.env.BILD}/einladen-${test.info().project.name}.png` });
	await a.getByRole('button', { name: 'Schicken', exact: true }).click();
	await expect(a.getByText('Einladung an vera@example.org geschickt.')).toBeVisible();
	expect(post.briefe[1].text).toContain('/einladung#');

	await b.goto('/einloggen');
	await b.getByRole('link', { name: 'Passwort vergessen?' }).click();
	// Auch beim Einloggen gibt es ein Feld „E-Mail“.
	await expect(b.getByRole('button', { name: 'Link schicken' })).toBeVisible();
	await b.getByLabel('E-Mail').fill('chef@example.org');
	await ohneVerstoss(b, 'Passwort vergessen');
	if (process.env.BILD)
		await b.screenshot({ path: `${process.env.BILD}/vergessen-${test.info().project.name}.png` });
	await b.getByRole('button', { name: 'Link schicken' }).click();
	await expect(b.getByText('Schau in dein Postfach.')).toBeVisible();
	await expect.poll(() => post.briefe.length).toBe(3);
	await b.goto(`/neues-passwort#${/neues-passwort#([\w-]+)/.exec(post.briefe[2].text)![1]}`);
	await b.getByLabel('Neues Passwort', { exact: true }).fill('ein ganz neues Passwort');
	await b.getByLabel('Neues Passwort wiederholen').fill('ein ganz neues Passwort');
	await b.getByRole('button', { name: 'Passwort speichern' }).click();
	await expect(b.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	await expect.poll(() => post.briefe[3]?.betreff).toBe('Dein Passwort wurde geändert');
});

test('Echter Betrieb: Jahreswechsel, eine Gruppe schlägt vor, die andere nimmt an', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const [a, g] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'j');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch([
		db.prepare(
			`INSERT INTO gruppen (id, raum, name, symbol, alter_von, alter_bis) VALUES
			('g-1', 'betrieb', 'Seesterne', '🦔', 6, 9), ('g-2', 'betrieb', 'Delfine', '🐬', 10, 99)`
		),
		db.prepare(
			`INSERT INTO kinder (id, raum, vorname, nachname, geburtsdatum, erstellt) VALUES
			('ida', 'betrieb', 'Ida', 'Echt', '2010-01-01', 0), ('max', 'betrieb', 'Max', 'Echt', NULL, 0)`
		),
		db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('ida', 'g-1'), ('max', 'g-1')")
	]);
	await a.goto('/konto/einladen?rolle=gl');
	await a.getByLabel('Gruppe', { exact: true }).first().click();
	await a.getByRole('option', { name: 'Delfine' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await g.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await g.getByLabel('Dein Name').fill('Gerda');
	await g.getByLabel('E-Mail').fill('gerda@example.org');
	await g.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await g.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await g.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(g.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	await db.prepare('UPDATE sitzungen SET stark = 1').run();

	const teil = (p: Page, name: string) =>
		p.getByRole('radiogroup', { name: 'Teil der Gruppe' }).getByText(name).click();
	await a.goto('/leitung/gruppe?gruppe=g-1');
	await teil(a, 'Jahreswechsel (1)');
	await hellUndDunkel(a, async (modus) => {
		await teil(a, 'Jahreswechsel (1)');
		await expect(a.getByRole('button', { name: /^Wechsel vorschlagen/ })).toBeVisible();
		await ohneVerstoss(a, `Jahreswechsel ${modus}`);
		expect(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	});
	await a.getByRole('button', { name: /^Wechsel vorschlagen/ }).click();
	await expect(a.getByText('Delfine entscheidet')).toBeVisible();

	// Gerda findet die Anfrage bei ihren Aufgaben und sieht vorher nur Name und Alter.
	await g.goto('/leitung/aufgaben');
	await g.getByRole('link', { name: /^Wechsel-Anfrage beantworten/ }).click({ timeout: 20_000 });
	await expect(g).toHaveURL(/gruppe=g-2#jahreswechsel$/);
	await expect(g.getByRole('heading', { name: 'Kommen zu euch' })).toBeVisible();
	await expect(g.getByText(/Jahre · aus Seesterne · von /)).toBeVisible();
	await ohneVerstoss(g, 'Kommen zu euch');
	await g.getByRole('button', { name: 'Annehmen: Ida Echt' }).click();
	await expect(g.getByRole('heading', { name: 'Kommen zu euch' })).toHaveCount(0);
	await teil(g, 'Kinder (1)');
	await expect(g.getByRole('listitem').filter({ hasText: 'Ida Echt' })).toBeVisible();
	expect(
		(await db.prepare("SELECT gruppe FROM kind_gruppen WHERE kind = 'ida'").all()).results
	).toEqual([{ gruppe: 'g-2' }]);
});

test('Echter Betrieb: Gruppenleitung plant Termine, Rezepte und Lager mit, die Kassa bleibt zu', async ({
	welt
}) => {
	test.setTimeout(300_000);
	const [a, g] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	// Der Server lässt Gruppenleitungen nur an kommende Termine, und er hat die echte Uhr.
	for (const p of [a, g]) await p.clock.setFixedTime(new Date());
	const bald = tagSchluessel(new Date(Date.now() + 6 * 86_400_000));
	await erstenAdminAusfuellen(a, welt, 'n');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	const satz = (sammlung: string, id: string, inhalt: object) =>
		db
			.prepare(
				"INSERT OR REPLACE INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', ?1, ?2, ?3, 0, 1, 0)"
			)
			.bind(sammlung, id, JSON.stringify(inhalt));
	const lager = {
		...{ id: 'a-lager', titel: 'Probelager', kurz: '', beschreibung: '', art: 'lager' },
		...{ motiv: 'lagerfeuer', beginn: '2027-07-11T09:00', ende: '2027-07-13T16:00' },
		...{ ort: 'Badesee', fuer: '', kosten: '', plaetze: 20, angemeldet: 0 },
		...{ anmeldeschluss: '2099-01-05', ausgeschrieben: '2026-12-01', ablauf: [], mitbringen: [] }
	};
	await db.batch([
		satz('aktionen', lager.id, lager),
		satz('termine', 't-fremd', {
			...{ id: 't-fremd', titel: 'Delfin-Stunde', ort: 'Heim', gruppe: 'g-2' },
			...{ start: `${bald}T10:00`, ende: `${bald}T11:00` }
		}),
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-1', 'betrieb', 'Seesterne', '', 1), ('g-2', 'betrieb', 'Delfine', '', 1)"
		)
	]);
	// Der Admin füllt beim ersten Öffnen die Ideenkiste und legt die Lagerplanung an.
	await a.goto('/aktionen/a-lager');
	await a.getByRole('button', { name: 'Lagerplanung anlegen' }).click();
	const json = async (sammlung: string, id: string) =>
		JSON.parse(
			(await db
				.prepare('SELECT json FROM saetze WHERE sammlung = ?1 AND id = ?2 AND geloescht = 0')
				.bind(sammlung, id)
				.first<string>('json')) ?? 'null'
		);
	await expect.poll(() => json('lagerorga', 'a-lager')).not.toBeNull();

	await a.goto('/konto/einladen?rolle=gl');
	await a.getByLabel('Gruppe', { exact: true }).first().click();
	await a.getByRole('option', { name: 'Seesterne' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await g.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await g.getByLabel('Dein Name').fill('Gerda');
	await g.getByLabel('E-Mail').fill('gerda@example.org');
	await g.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await g.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await g.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(g.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	await db.prepare('UPDATE sitzungen SET stark = 1').run();

	// Nur öffnen ändert nichts: Die App schickt dabei keine Inhalte.
	const geschickt: string[] = [];
	const merken = (r: { method(): string; url(): string; postData(): string | null }) => {
		if (r.method() === 'POST' && r.url().endsWith('/api/inhalte'))
			geschickt.push(r.postData()?.slice(0, 200) ?? '');
	};
	g.on('request', merken);
	for (const seite of [
		...['/', '/leitung', '/leitung/aufgaben', '/leitung/werkzeuge', '/leitung/aktionen'],
		...['/leitung/rezepte', '/leitung/rezepte/sammlungen', '/leitung/gruppe', '/organisation'],
		...['/aktivitaeten', '/kalender', '/archiv', '/mehr', '/neuigkeiten', '/spiele'],
		...['/aktionen', '/aktionen/a-lager', '/aktionen/a-lager/programm'],
		'/aktionen/a-lager/organisation'
	]) {
		await g.goto(seite);
		await expect(g.getByRole('heading', { level: 1 }).first(), seite).toBeVisible({
			timeout: 20_000
		});
		// Länger als die App Änderungen sammelt.
		await g.waitForTimeout(800);
		await expect(g.getByText('Diese Seite gibt es noch nicht'), seite).toHaveCount(0);
		await expect(g.getByText(/^Speichert noch nicht/), seite).toHaveCount(0);
		expect(geschickt, seite).toEqual([]);
		expect(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth), seite).toBe(
			true
		);
	}
	// Elternbriefe und Verwaltung stehen nirgends zur Wahl.
	await g.goto('/leitung/werkzeuge');
	await expect(g.getByRole('link', { name: /Elternbriefe|Personen & Gruppen/ })).toHaveCount(0);

	// Fremde Termine nur ansehen, eigene anlegen, absagen und löschen.
	await g.goto('/kalender?termin=t-fremd');
	await expect(g.getByText('Delfin-Stunde').first()).toBeVisible();
	await expect(g.getByText('Delfine').first()).toBeVisible();
	await expect(g.getByRole('button', { name: /absagen/i })).toHaveCount(0);
	await g.goto('/kalender?neu');
	const dialog = g.getByRole('dialog');
	await dialog.getByLabel('Titel').fill('Stunde von Gerda');
	await dialog.getByLabel('Datum').fill(bald);
	await dialog.getByLabel('Beginn').fill('16:00');
	await dialog.getByRole('combobox', { name: 'Ort' }).fill('Pfarrheim');
	await dialog.getByRole('button', { name: 'Termin speichern' }).click();
	await expect.poll(() => zahl(db, 'Stunde von Gerda')).toBeGreaterThan(0);

	// Im Lager mitplanen: ja. Die Kassa nur ansehen.
	await g.goto('/aktionen/a-lager/organisation?bereich=kassa');
	await expect(g.getByText(/Kassa/).first()).toBeVisible({ timeout: 20_000 });
	await expect(g.getByRole('button', { name: 'Buchung', exact: true })).toHaveCount(0);
	await expect(g.getByText('Zahlen aus den Anmeldungen fehlen')).toHaveCount(0);
	await hellUndDunkel(g, async (modus) => {
		await g.goto('/leitung');
		await expect(g.getByRole('heading', { name: 'Leitungsraum' })).toBeVisible();
		await ohneVerstoss(g, `Leitungsraum Gruppenleitung ${modus}`);
	});

	// Der Admin sieht den Termin auch. Gerda sagt ihn ab und löscht ihn wieder.
	const { id } = (await db
		.prepare("SELECT id FROM saetze WHERE sammlung = 'termine' AND json LIKE '%Stunde von Gerda%'")
		.first<{ id: string }>())!;
	await a.goto(`/kalender?termin=${id}`);
	await expect(a.getByText('Stunde von Gerda').first()).toBeVisible({ timeout: 20_000 });
	const weg = (sammlung: string) =>
		db
			.prepare('SELECT geloescht FROM saetze WHERE sammlung = ?1 AND id = ?2')
			.bind(sammlung, id)
			.first<number>('geloescht');
	await g.goto(`/kalender?termin=${id}`);
	await g.getByRole('button', { name: 'Absagen', exact: true }).click();
	await g.getByRole('button', { name: 'Ja, absagen' }).click();
	await expect.poll(() => weg('abgesagt')).toBe(0);
	await g.goto(`/kalender?termin=${id}`);
	await g.getByRole('button', { name: 'Löschen', exact: true }).click();
	await g.getByRole('button', { name: 'Ja, löschen' }).click();
	await expect.poll(() => weg('termine')).toBe(1);
	await expect.poll(() => weg('abgesagt')).toBe(1);
	expect(await weg('termineGeloescht')).toBe(0);
});

test('Echter Betrieb: normale App, Termin und Spiel bleiben und kommen am zweiten Gerät an', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const { page } = await welt.geraet(0);
	await erstenAdminAusfuellen(page, welt, 'g');
	await page.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(page.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	// Nur mit Passwort: normale App, aber noch ohne Leitungsrechte.
	await page.goto('/');
	await expect(page.getByText(/^Deine Leitungsrechte gelten erst/)).toBeVisible();
	await starkMachen(welt);
	await welt.db
		.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-echt', 'betrieb', 'Sonnenkinder', '', 1)"
		)
		.run();

	await page.goto('/leitung');
	await expect(page.getByRole('heading', { name: 'Leitungsraum' })).toBeVisible();
	await page.goto('/kalender?neu');
	const dialog = page.getByRole('dialog');
	await dialog.getByLabel('Titel').fill('Erste echte Stunde');
	await dialog.getByLabel('Datum').fill('2026-12-18');
	await dialog.getByLabel('Beginn').fill('16:00');
	await dialog.getByRole('combobox', { name: 'Ort' }).fill('Pfarrheim');
	await dialog.getByRole('button', { name: 'Termin speichern' }).click();
	await expect(page.getByText('Erste echte Stunde').first()).toBeVisible();
	await expect.poll(() => zahl(welt.db, 'Erste echte Stunde')).toBeGreaterThan(0);
	await spielAnlegen(page, 'Echtes Zwinkerspiel');
	await expect.poll(() => zahl(welt.db, 'Echtes Zwinkerspiel')).toBeGreaterThan(0);
	await page.goto('/einstellungen#geraet');
	await verbunden(page);
	await expect(page.getByRole('button', { name: 'Testdaten zurücksetzen' })).toHaveCount(0);
	await page.goto('/kalender');
	await expect(page.getByText('Erste echte Stunde').first()).toBeVisible();

	// Ein Update bringt neue Spiele mit: Sie kommen dazu, Gelöschtes bleibt weg.
	await welt.db.batch([
		welt.db.prepare("DELETE FROM saetze WHERE sammlung = 'spiele' AND id = 'waldmarkt'"),
		welt.db.prepare(
			"UPDATE saetze SET geloescht = 1, json = 'null' WHERE sammlung = 'spiele' AND id = 'wegelagerer'"
		)
	]);
	await page.goto('/spiele');
	const spielStand = (id: string) =>
		welt.db
			.prepare("SELECT geloescht FROM saetze WHERE sammlung = 'spiele' AND id = ?1")
			.bind(id)
			.first('geloescht');
	await expect.poll(() => spielStand('waldmarkt')).toBe(0);
	await page.goto('/spiele/waldmarkt');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Waldmarkt');
	expect(await spielStand('wegelagerer')).toBe(1);

	const { page: zweites } = await welt.geraet(1);
	await zweites.goto('/einloggen');
	await zweites.getByLabel('E-Mail').fill('chef@example.org');
	await zweites.getByLabel('Passwort').fill(PASSWORT);
	await zweites.getByRole('button', { name: 'Einloggen', exact: true }).click();
	await expect(zweites.getByText(/^Deine Leitungsrechte gelten erst/)).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await zweites.goto('/kalender');
	await expect(zweites.getByText('Erste echte Stunde').first()).toBeVisible();
	await zweites.goto('/spiele');
	await expect(spiel(zweites, 'Echtes Zwinkerspiel')).toBeVisible();
	expect(
		await welt.db
			.prepare('SELECT DISTINCT raum FROM saetze')
			.all()
			.then((x) => x.results)
	).toEqual([{ raum: 'betrieb' }]);
});

test('Echter Betrieb: Kalender abonnieren, neuer Link, beenden', async ({ welt }) => {
	test.setTimeout(150_000);
	const { page: a } = await welt.geraet(0);
	await erstenAdminAusfuellen(a, welt, 'z');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await welt.db
		.prepare(
			"INSERT OR REPLACE INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'termine', 't-abo', ?1, 0, 1, 0)"
		)
		.bind(
			JSON.stringify({
				...{ id: 't-abo', start: '2099-03-01T10:00', titel: 'Pfarrfest' },
				...{ ort: 'Pfarrplatz', gruppe: 'pfarre' }
			})
		)
		.run();
	await a.goto('/kalender');
	await a.getByRole('button', { name: 'Abonnieren' }).click();
	const d = a.getByRole('dialog', { name: 'Kalender abonnieren' });
	await d.getByRole('button', { name: 'Link erstellen' }).click();
	const link = d.getByLabel('Oder den Link kopieren');
	await expect(link).toBeVisible();
	const erster = await link.inputValue();
	const datei = (adresse: string) =>
		a.evaluate(
			(x) => fetch(x, { credentials: 'omit' }).then(async (r) => [r.status, await r.text()]),
			adresse
		);
	expect((await datei(erster))[1]).toContain('SUMMARY:Pfarrfest');
	await expect(d.getByRole('link', { name: 'iPhone, Mac, Outlook' })).toHaveAttribute(
		'href',
		erster.replace(/^https?:/, 'webcal:')
	);
	await ohneVerstoss(a, 'Kalender-Abo');
	if (process.env.BILD)
		await a.screenshot({ path: `${process.env.BILD}/abo-${test.info().project.name}.png` });

	await d.getByRole('button', { name: 'Neuer Link' }).click();
	const neu = a.getByRole('dialog', { name: 'Neuer Link?' });
	await neu.getByRole('button', { name: 'Neuer Link' }).click();
	await expect(link).not.toHaveValue(erster);
	expect((await datei(erster))[0]).toBe(404);
	await d.getByRole('button', { name: 'Beenden' }).click();
	const ende = a.getByRole('dialog', { name: 'Abo beenden?' });
	await ende.getByRole('button', { name: 'Beenden' }).click();
	await expect(d.getByRole('button', { name: 'Link erstellen' })).toBeVisible();
	expect(await welt.db.prepare('SELECT count(*) AS n FROM kalender_abos').first('n')).toBe(0);
});

test('Echter Betrieb: Rezept über den Link einer Webseite holen', async ({ welt }) => {
	test.setTimeout(150_000);
	const { page: a } = await welt.geraet(0);
	await erstenAdminAusfuellen(a, welt, 'z');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	const rezept = {
		...{ '@type': 'Recipe', name: 'Linsensuppe vom Testherd', recipeYield: '4 Portionen' },
		recipeIngredient: ['200 g Linsen', '1 Zwiebel', '1 l Gemüsebrühe'],
		recipeInstructions: [{ '@type': 'HowToStep', text: 'Alles weich kochen.' }]
	};
	const echt = globalThis.fetch;
	globalThis.fetch = async (wohin, init) => {
		if (!String(wohin).startsWith('https://kochen.example/')) return echt(wohin, init);
		const daten = String(wohin).endsWith('/suppe') ? JSON.stringify(rezept) : '{}';
		return new Response(`<script type="application/ld+json">${daten}</script>`, {
			headers: { 'content-type': 'text/html; charset=utf-8' }
		});
	};
	try {
		await a.goto('/leitung/rezepte');
		await a.getByRole('button', { name: 'Neues Rezept' }).first().click();
		await a.getByRole('button', { name: 'Von einer Webseite' }).click();
		const d = a.getByRole('dialog', { name: 'Rezepte importieren' });
		const link = d.getByLabel('Link zum Rezept');
		await link.fill('https://kochen.example/impressum');
		await d.getByRole('button', { name: 'Erkennen' }).click();
		await expect(d.getByText(/steht kein lesbares Rezept/)).toBeVisible();
		// Erst messen, wenn der Dialog fertig eingeblendet ist.
		await d.evaluate((e) =>
			Promise.all(e.getAnimations({ subtree: true }).map((x) => x.finished.catch(() => 0)))
		);
		await ohneVerstoss(a, 'Rezept per Link');
		await link.fill('kochen.example/suppe');
		await d.getByRole('button', { name: 'Erkennen' }).click();
		const vorschau = a.getByRole('dialog', { name: 'Erkanntes Rezept' });
		await expect(vorschau).toContainText('3 Zutaten · 1 Schritt');
		await vorschau.getByRole('button', { name: 'Übernehmen' }).click();
		await expect(a.getByRole('heading', { level: 1 })).toHaveText('Linsensuppe vom Testherd');
		await expect.poll(() => zahl(welt.db, 'https://kochen.example/suppe')).toBeGreaterThan(0);
	} finally {
		globalThis.fetch = echt;
	}
});

test('Echter Betrieb: Fundbüro, Familie meldet sich, nur die Leitung sieht den Namen', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const [a, c] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-see', 'betrieb', 'Seesterne', '', 1)"
		),
		db.prepare(
			"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES ('Ida', 'betrieb', 'Ida', 'Echt', 0)"
		),
		db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('Ida', 'g-see')")
	]);

	await a.goto('/fundbuero');
	await expect(a.getByText('Das Fundbüro ist leer')).toBeVisible();
	await a.getByRole('button', { name: 'Fundstück eintragen' }).click();
	const dialog = a.getByRole('dialog');
	await dialog.getByLabel('Was wurde gefunden?').fill('Haube');
	await dialog.getByRole('button', { name: 'Eintragen' }).click();
	await expect(a.getByRole('button', { name: /^Haube/ })).toBeVisible();

	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await c.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await c.getByLabel('Dein Name').fill('Eva');
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await c.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await c.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });

	// Schon jemand anderer hat sich gemeldet: Eva sieht das, aber keinen Namen.
	await db.batch([
		db.prepare(
			"INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt, name) VALUES ('karl', 'karl@example.org', 'betrieb', '', '{}', '', 1, 0, 'Karl')"
		),
		db.prepare(
			"INSERT INTO fund_meldungen (fund, zugang, am) SELECT id, 'karl', 1 FROM fundstuecke"
		)
	]);
	await c.goto('/fundbuero');
	await expect(c.getByRole('button', { name: 'Fundstück eintragen' })).toHaveCount(0);
	await c.getByRole('button', { name: /^Haube/ }).click();
	const cd = c.getByRole('dialog');
	await expect(cd.getByText(/^Eine Familie hat sich gemeldet/)).toBeVisible();
	await expect(cd.getByText('Karl')).toHaveCount(0);
	await cd.getByRole('button', { name: 'Das gehört uns!' }).click();
	await expect(cd).toHaveCount(0);
	await expect(c.getByRole('status')).toContainText('Die Leitung meldet sich');
	await c.reload();
	await c.getByRole('button', { name: /^Haube/ }).click();
	await expect(cd.getByRole('button', { name: 'Meldung zurücknehmen' })).toBeVisible();

	await a.goto('/fundbuero');
	await a.getByRole('button', { name: /^Haube/ }).click();
	await expect(dialog.getByText('Mehrere haben sich gemeldet')).toBeVisible();
	await expect(dialog.getByRole('listitem')).toHaveText([/^Karl/, /^Eva/]);
	await dialog.getByRole('button', { name: 'Abgeholt, austragen' }).click();
	await expect(a.getByText('Das Fundbüro ist leer')).toBeVisible();
	await a.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await a.getByRole('button', { name: /^Haube/ }).click();
	await expect(dialog.getByRole('listitem')).toHaveCount(2);

	// Archiv (Entscheidung 0025): Namen nur für die Leitung, Altes ist „noch da“.
	await dialog.getByRole('button', { name: 'Abgeholt, austragen' }).click();
	await expect(dialog).toHaveCount(0);
	await db
		.prepare(
			"INSERT INTO fundstuecke (id, raum, was, beschreibung, wo, gefunden, erstellt) VALUES ('alt', 'betrieb', 'Schlafsack', '', '', '2025-06-01', 0)"
		)
		.run();
	await c.goto('/archiv?bereich=fundbuero');
	await expect(c.getByText('Haube')).toBeVisible();
	await expect(c.getByText('abgeholt', { exact: true })).toBeVisible();
	await expect(c.getByText(/Karl|Chef|Schlafsack/)).toHaveCount(0);
	await c.goto('/fundbuero');
	await expect(c.getByText(/^Schon länger etwas verloren/)).toBeVisible();

	await a.goto('/fundbuero');
	await expect(a.getByRole('button', { name: /^Schlafsack/ })).toHaveCount(0);
	await a.getByRole('link', { name: /noch da, im Archiv/ }).click();
	await expect(a.getByText('abgeholt, ausgetragen von Chef, gemeldet: Karl, Eva')).toBeVisible();
	await a.getByRole('link', { name: 'Schlafsack' }).click();
	await dialog.getByRole('button', { name: 'Weitergegeben' }).click();
	await expect(a.getByText('Schlafsack ist als weitergegeben ausgetragen.')).toBeVisible();
	await a.goto('/archiv?bereich=fundbuero');
	await expect(a.getByText('weitergegeben, ausgetragen von Chef')).toBeVisible();
	await expect(a.getByText('noch da', { exact: true })).toHaveCount(0);
});

/** Ein buntes Foto, im Browser gezeichnet (keine Bilddatei im Repo). */
const foto = async (page: Page) =>
	Buffer.from(
		await page.evaluate(() => {
			const c = document.createElement('canvas');
			c.width = 2400;
			c.height = 1600;
			const x = c.getContext('2d')!;
			x.fillStyle = '#2f7d5b';
			x.fillRect(0, 0, 2400, 1600);
			x.fillStyle = '#f2b632';
			x.beginPath();
			x.arc(1200, 800, 500, 0, 7);
			x.fill();
			return c.toDataURL('image/png').split(',')[1];
		}),
		'base64'
	);
const geladen = (bild: Locator) =>
	expect.poll(() => bild.evaluate((b: HTMLImageElement) => b.complete && b.naturalWidth));

test('Echter Betrieb: eigenes Bild für Fundstück und Aktion, auch nach dem Neuladen', async ({
	welt
}) => {
	test.setTimeout(180_000);
	const { page: a, netz } = await welt.geraet(0);
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	const datei = { name: 'IMG_1.png', mimeType: 'image/png', buffer: await foto(a) };

	await a.goto('/fundbuero');
	await a.getByRole('button', { name: 'Fundstück eintragen' }).click();
	const form = a.getByRole('dialog', { name: 'Fundstück eintragen' });
	await form.getByLabel('Was wurde gefunden?').fill('Rucksack');
	await form.getByRole('button', { name: 'Bild auswählen: Bild' }).click();
	const wahl = a.getByRole('dialog', { name: 'Bild auswählen' });

	// Ohne Netz geht nichts verloren, der zweite Versuch klappt.
	netz(false);
	await wahl.getByLabel('Bild hochladen').setInputFiles(datei);
	await expect(wahl.getByRole('alert')).toBeVisible();
	netz(true);
	await wahl.getByRole('button', { name: 'Noch einmal versuchen' }).click();
	await expect(wahl.getByRole('radio', { name: 'Eigenes Bild' })).toBeChecked();
	const verstoesse = await new AxeBuilder({ page: a }).include('dialog[open]').analyze();
	expect(verstoesse.violations).toEqual([]);
	await wahl.getByRole('button', { name: 'Übernehmen' }).click();
	await expect(wahl).toHaveCount(0);
	await form.getByRole('button', { name: 'Eintragen' }).click();
	await a.reload();
	const karte = a.getByRole('button', { name: /^Rucksack/ });
	await expect(karte.locator('img')).toHaveAttribute('src', /\/api\/bilder\/.+\/klein$/);
	await geladen(karte.locator('img')).toBe(480);

	// Fehlt das Bild, steht eine Vorlage da statt einer Lücke.
	await a.route('**/api/bilder/**', (r) => r.fulfill({ status: 404, body: '' }));
	await a.reload();
	await expect(karte.locator('img')).toHaveAttribute('src', /\.svg$/);
	await a.unroute('**/api/bilder/**');

	// Dasselbe bei einer Aktion.
	await a.goto('/aktionen');
	await a.getByRole('button', { name: 'Aktion anlegen' }).first().click();
	const ak = a.getByRole('dialog', { name: 'Neue Aktion' });
	const weiter = ak.getByRole('button', { name: 'Weiter', exact: true });
	await leerBeginnen(ak);
	await ak.getByLabel('Name').fill('Bildprobe');
	await ak.getByLabel('Beschreibung').fill('Nur ein Versuch.');
	await weiter.click();
	await ak.getByLabel('Beginn').fill('2027-08-19');
	await ak.getByRole('combobox', { name: 'Ort' }).fill('Badesee');
	await weiter.click();
	await ak.getByRole('button', { name: '2 Wochen vorher' }).click();
	await weiter.click();
	await ak.getByRole('button', { name: 'Bild auswählen: Titelbild' }).click();
	const titelbild = a.getByRole('dialog', { name: 'Titelbild auswählen' });
	await titelbild.getByLabel('Bild hochladen').setInputFiles(datei);
	await expect(titelbild.getByRole('radio', { name: 'Eigenes Bild' })).toBeChecked();
	await titelbild.getByRole('button', { name: 'Übernehmen' }).click();
	await expect(ak.locator('img:visible').first()).toHaveAttribute('src', /\/api\/bilder\//);
	expect(
		await welt.db.prepare('SELECT count(*) AS n FROM bilder WHERE fertig = 1').first('n')
	).toBe(2);
});

test('Echter Betrieb: Feedback, Familie schreibt, nur die Verwaltung liest es', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const [a, c] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-see', 'betrieb', 'Seesterne', '', 1)"
		),
		db.prepare(
			"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES ('Ida', 'betrieb', 'Ida', 'Echt', 0)"
		),
		db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('Ida', 'g-see')")
	]);
	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await c.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await c.getByLabel('Dein Name').fill('Eva');
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await c.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await c.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });

	// Von einer Seite mit Kennung: Mitgeschickt wird nur ihr Muster.
	await c.goto('/spiele/pinguinspiel');
	await profilMenueOeffnen(c);
	await profilPunkt(c, 'Feedback & Kontakt').click();
	await expect(c.getByText(/Deine Nachricht geht an das Team/)).toBeVisible();
	await c.getByRole('button', { name: /^Fehler melden/ }).click();
	const formular = c.getByRole('dialog', { name: 'Fehler melden' });
	await expect(formular.getByRole('checkbox', { name: 'Seite: /spiele/…' })).toBeChecked();
	await formular.getByLabel('Betreff').fill('Spiel ohne Bild');
	await formular.getByLabel('Nachricht').fill('Beim Spiel fehlt das Bild.');
	await formular.getByRole('button', { name: 'Senden' }).click();
	await expect(c.getByText('Danke, deine Nachricht ist da.')).toBeVisible();
	await c.goto('/leitung/verwaltung#rueckmeldungen');
	await expect(c.getByText('Spiel ohne Bild')).toHaveCount(0);

	await a.goto('/leitung/aufgaben');
	await expect(a.getByText('Spiel ohne Bild · von Eva')).toBeVisible();
	await a.goto('/leitung/verwaltung#rueckmeldungen');
	const nachricht = a.getByRole('listitem').filter({ hasText: 'Spiel ohne Bild' });
	await expect(nachricht).toContainText('Beim Spiel fehlt das Bild.');
	await expect(nachricht).toContainText('Seite /spiele/…');
	await expect(nachricht).toContainText('Von Eva, eva@example.org');
	await a.getByRole('button', { name: 'Erledigt: Spiel ohne Bild' }).click();
	await expect(a.getByText('Keine offenen Rückmeldungen')).toBeVisible();
	await a.goto('/leitung/aufgaben');
	await expect(a.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(a.getByText('Spiel ohne Bild')).toHaveCount(0);
});

test('Echter Betrieb: Protokoll, der Blick in die Notfallkarte steht darin, Familien sehen es nicht', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const [a, c] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-see', 'betrieb', 'Seesterne', '', 1)"
		),
		db.prepare(
			"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES ('Ida', 'betrieb', 'Ida', 'Echt', 0), ('Max', 'betrieb', 'Max', 'Echt', 0)"
		),
		db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('Ida', 'g-see'), ('Max', 'g-see')")
	]);
	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await c.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await c.getByLabel('Dein Name').fill('Eva');
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await c.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await c.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	await c.goto('/konto/kinder');
	await c.getByRole('button', { name: /^Notfallkarte von Ida/ }).click();
	const karte = c.getByRole('dialog', { name: 'Notfallkarte von Ida' });
	const kontakt = karte.getByRole('group', { name: 'Kontakt 1' });
	await kontakt.getByLabel('Name').fill('Oma Test');
	await kontakt.getByLabel('Telefon').fill('+43 660 000');
	await karte.getByLabel(/Ich willige ein/).check();
	await karte.getByRole('button', { name: 'Speichern' }).click();
	await expect(c.getByText('Ausgefüllt')).toBeVisible();

	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Notfallkarte: Ida Echt' }).click();
	await a.getByRole('dialog').getByRole('button', { name: 'Fertig' }).click();

	const satz = (p: Page, text: string) => p.getByText(text, { exact: false });
	await a.goto('/leitung/verwaltung');
	await a.getByRole('button', { name: 'Weitere Aktionen: Verwaltung' }).click();
	await a.getByRole('button', { name: 'Protokoll ansehen' }).click();
	await expect(a).toHaveURL(/\/leitung\/verwaltung\/protokoll$/);
	await expect(satz(a, 'Chef hat die Notfallkarte von Ida Echt geöffnet.')).toBeVisible();
	await expect(satz(a, 'Eva hat die Notfallkarte von Ida Echt ausgefüllt.')).toBeVisible();
	await expect(a.getByRole('main')).not.toContainText('Oma Test');
	await expect(a.getByRole('main')).not.toContainText('@');
	await ohneVerstoss(a, 'Protokoll');

	// Mit einem Kind im Link: nur dessen Einträge. Neu laden ist kein neuer Besuch.
	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Verwalten: Max Echt' }).click();
	await a.getByRole('dialog').getByRole('link', { name: 'Protokoll ansehen' }).click();
	await expect(a.getByRole('heading', { name: 'Protokoll von Max Echt' })).toBeVisible();
	await expect(satz(a, 'Notfallkarte von Ida')).toHaveCount(0);
	const besuche = () =>
		db
			.prepare("SELECT count(*) AS n FROM zugriffe WHERE aktion = 'protokoll-angesehen'")
			.first('n');
	expect(await besuche()).toBe(2);
	await a.reload();
	await expect(a.getByRole('heading', { name: 'Protokoll von Max Echt' })).toBeVisible();
	expect(await besuche()).toBe(2);

	await c.goto('/leitung/verwaltung/protokoll');
	await expect(c.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(satz(c, 'Notfallkarte von Ida')).toHaveCount(0);
	expect(
		await c.evaluate(() =>
			fetch('/api/protokoll/liste', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ zeitraum: 'jahr' })
			}).then((r) => r.status)
		)
	).toBe(404);
	expect(await besuche()).toBe(2);
});

test('Echter Betrieb: Galerie, „Nur wer dabei war“ sieht nur die Familie mit festem Platz', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const [a, c] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	const aktion = {
		id: 'a-see',
		titel: 'Probe-Seelager',
		art: 'lager',
		beginn: '2026-07-10T09:00',
		ende: '2026-07-12T16:00',
		ort: 'See',
		plaetze: 1,
		anmeldeschluss: '2026-07-01',
		ausgeschrieben: '2026-06-01T08:00:00.000Z',
		motiv: 'zeltlager'
	};
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-see', 'betrieb', 'Seesterne', '', 1)"
		),
		db.prepare(
			"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES ('Ida', 'betrieb', 'Ida', 'Echt', 0)"
		),
		db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('Ida', 'g-see')"),
		db
			.prepare(
				"INSERT INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'aktionen', 'a-see', ?1, 0, 1, 0)"
			)
			.bind(JSON.stringify(aktion))
	]);

	await a.goto('/galerie');
	await expect(a.getByText('Noch keine Alben')).toBeVisible();
	await a.getByRole('button', { name: 'Album anlegen' }).click();
	const dialog = a.getByRole('dialog', { name: 'Neues Album' });
	await expect(dialog.getByText('Öffentlich')).toHaveCount(0);
	await dialog.getByRole('radio', { name: 'Nur wer dabei war' }).check();
	await dialog.getByRole('button', { name: 'Anlegen' }).click();
	await expect(dialog.getByText('Wähle die Aktion.')).toBeVisible();
	await dialog.getByLabel('Zu welcher Aktion?').click();
	await dialog.getByRole('option', { name: /^Probe-Seelager/ }).click();
	await expect(dialog.getByLabel('Name')).toHaveValue('Probe-Seelager');
	await expect(dialog.getByLabel('Datum')).toHaveValue('2026-07-10');
	await dialog.getByRole('button', { name: 'Anlegen' }).click();
	await a.getByRole('link', { name: 'Probe-Seelager' }).click();
	await expect(a.getByText('Noch keine Fotos', { exact: true })).toBeVisible();
	await a.reload();
	await expect(a.getByRole('heading', { level: 1, name: 'Probe-Seelager' })).toBeVisible();
	const adresse = a.url();

	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await c.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await c.getByLabel('Dein Name').fill('Eva');
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await c.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await c.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });

	// Ida war nicht dabei: weder in der Liste noch über die Adresse.
	await c.goto('/galerie');
	await expect(c.getByText('Noch keine Alben für euch')).toBeVisible();
	await expect(c.getByRole('button', { name: 'Album anlegen' })).toHaveCount(0);
	await c.goto(adresse);
	await expect(c.getByText('Dieses Album ist nicht für dich freigegeben')).toBeVisible();

	await db
		.prepare(
			"INSERT INTO aktion_anmeldungen (raum, aktion, kind, zugang, am) VALUES ('betrieb', 'a-see', 'Ida', 'x', 1)"
		)
		.run();
	await c.goto('/galerie');
	await c.getByRole('link', { name: 'Probe-Seelager' }).click();
	await expect(c.getByRole('heading', { level: 1, name: 'Probe-Seelager' })).toBeVisible();
	await expect(c.getByRole('button', { name: /^Weitere Aktionen/ })).toHaveCount(0);

	await a.goto('/galerie');
	await a.getByRole('button', { name: 'Weitere Aktionen: Probe-Seelager' }).click();
	await a.getByRole('menuitem', { name: 'Album löschen' }).click();
	await a.getByRole('button', { name: 'Ja, löschen' }).click();
	await expect(a.getByText('Noch keine Alben')).toBeVisible();
	await a.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(a.getByRole('link', { name: 'Probe-Seelager' })).toBeVisible();
});

test('Echter Betrieb: Fotos in Alben, Schalter, Freigabe und Zustimmung der Familie', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const [a, c] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-see', 'betrieb', 'Seesterne', '', 1)"
		),
		db.prepare(
			"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES ('Ida', 'betrieb', 'Ida', 'Echt', 0)"
		),
		db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('Ida', 'g-see')")
	]);
	await a.goto('/galerie');
	await a.getByRole('button', { name: 'Album anlegen' }).click();
	const neu = a.getByRole('dialog', { name: 'Neues Album' });
	await neu.getByLabel('Name').fill('Badetag');
	await neu.getByRole('button', { name: 'Anlegen' }).click();
	await a.getByRole('link', { name: 'Badetag' }).click();

	// Solange der Admin nicht einschaltet, lädt niemand Fotos hoch.
	await expect(a.getByText(/^Fotos in Alben sind ausgeschaltet/)).toBeVisible();
	await expect(a.getByRole('button', { name: 'Fotos hinzufügen' })).toHaveCount(0);
	const adresse = a.url();
	const schalten = async (wie: string) => {
		await a.goto('/leitung/verwaltung');
		await a.getByRole('button', { name: 'Weitere Aktionen: Verwaltung' }).click();
		await a.getByRole('button', { name: `Fotos in Alben ${wie}` }).click();
		await a
			.getByRole('dialog')
			.getByRole('button', { name: new RegExp(`^${wie}$`, 'i') })
			.click();
		await expect(
			a.getByText(`Fotos in Alben sind ${wie.replace('schalten', 'geschaltet')}.`)
		).toBeVisible();
	};
	await schalten('einschalten');

	await a.goto(adresse);
	await a.getByRole('button', { name: 'Fotos hinzufügen' }).click();
	const laden = a.getByRole('dialog', { name: 'Fotos hinzufügen' });
	const buffer = await foto(a);
	await laden.getByLabel('Fotos wählen').setInputFiles([
		{ name: 'IMG_1.png', mimeType: 'image/png', buffer },
		{ name: 'IMG_2.png', mimeType: 'image/png', buffer },
		{ name: 'IMG_3.png', mimeType: 'image/png', buffer }
	]);
	await laden.getByLabel('Bildunterschrift: IMG_1.png').fill('Am Steg');
	await laden.getByRole('button', { name: 'Herausnehmen: IMG_3.png' }).click();
	const axe = await new AxeBuilder({ page: a }).include('dialog[open]').analyze();
	expect(axe.violations).toEqual([]);
	await laden.getByRole('button', { name: '2 Fotos hochladen' }).click();
	await expect(laden).toHaveCount(0, { timeout: 30_000 });
	await expect(a.getByText('2 Fotos warten auf die Freigabe')).toBeVisible();
	await geladen(a.locator('.kachel img').first()).toBe(480);

	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await c.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await c.getByLabel('Dein Name').fill('Eva');
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await c.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await c.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	await c.goto(adresse);
	await expect(c.getByText('Noch keine Fotos', { exact: true })).toBeVisible();

	// Der Admin gibt auch eigene Fotos frei. Auf dem ersten ist Ida, noch ohne Zustimmung.
	await a.goto(adresse);
	await a.getByRole('button', { name: 'Durchsehen' }).click();
	const pruefen = a.getByRole('dialog', { name: 'Foto 1 von 2' });
	await expect(pruefen.getByLabel(/^Bildunterschrift/)).toHaveValue('Am Steg');
	await pruefen.getByLabel('Wer ist einzeln zu erkennen?').fill('ida');
	await pruefen.getByRole('button', { name: /^Ida Echt/ }).click();
	await expect(pruefen.getByText(/^Familien sehen dieses Foto nicht/)).toBeVisible();
	const axe2 = await new AxeBuilder({ page: a }).include('dialog[open]').analyze();
	expect(axe2.violations).toEqual([]);
	await pruefen.getByRole('button', { name: 'Freigeben & weiter' }).click();
	await a
		.getByRole('dialog', { name: 'Foto 2 von 2' })
		.getByRole('button', { name: 'Freigeben', exact: true })
		.click();
	await expect(a.getByText('Alles durchgesehen.')).toBeVisible();
	await expect(a.getByText('verborgen')).toHaveCount(1);
	await c.reload();
	await expect(c.getByRole('button', { name: 'Foto 1 von 1 öffnen' })).toBeVisible();

	// Mit der Zustimmung ist auch das andere da, ohne dass jemand etwas tun muss.
	await c.goto('/konto/kinder');
	await c.getByRole('button', { name: /^Fotos von Ida/ }).click();
	const zustimmung = c.getByRole('dialog', { name: 'Fotos von Ida' });
	await zustimmung.getByRole('switch').check();
	await zustimmung.getByLabel(/^Anmerkung/).fill('Bitte keine Nahaufnahmen');
	await zustimmung.getByRole('button', { name: 'Speichern' }).click();
	await expect(c.getByText('Erlaubt', { exact: true })).toBeVisible();
	await c.goto(adresse);
	await c.getByRole('button', { name: 'Foto 1 von 2 öffnen: Am Steg' }).click();
	const gross = c.getByRole('img', { name: 'Am Steg' });
	await geladen(gross).toBe(1600);
	await expect(c.getByRole('button', { name: 'Foto löschen' })).toHaveCount(0);
	const bild = (await gross.getAttribute('src'))!;
	const status = () => c.evaluate(async (u) => (await fetch(u)).status, bild);
	expect(await status()).toBe(200);

	// Löschen und zurückholen.
	await a.reload();
	await a.getByRole('button', { name: /^Foto 1 von 2/ }).click();
	await a.getByRole('button', { name: 'Foto löschen' }).click();
	await expect(a.getByText('1 von 1', { exact: true })).toBeVisible();
	await a.getByRole('button', { name: 'Bildbetrachter schließen' }).click();
	await a.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(a.getByRole('button', { name: /^Foto 1 von 2/ })).toBeVisible();

	// Öffentlich gestellt sehen es auch Besucher ohne Konto, vorher nicht.
	const { page: d } = await welt.geraet(2);
	await d.goto('/alben');
	await expect(d.getByText('Noch keine öffentlichen Alben')).toBeVisible({ timeout: 15_000 });
	await a.getByRole('button', { name: 'Weitere Aktionen: Badetag' }).click();
	await a.getByRole('menuitemradio', { name: 'Öffentlich' }).click();
	await a.getByRole('dialog').getByRole('button', { name: 'Ja, öffentlich' }).click();
	await expect(a.getByRole('link', { name: 'So sehen es Besucher' })).toBeVisible();
	await d.goto('/einloggen');
	await d.getByRole('link', { name: 'Fotos ansehen, ohne Einloggen' }).click();
	await geladen(d.locator('.alben img')).toBe(480);
	const axe3 = await new AxeBuilder({ page: d }).analyze();
	expect(axe3.violations).toEqual([]);
	await d.getByRole('link', { name: 'Badetag' }).click();
	await d.getByRole('button', { name: /^Foto 1 von 2 öffnen/ }).click();
	await expect(d.getByRole('button', { name: 'Bildbetrachter schließen' })).toBeVisible();
	await expect(d.getByRole('button', { name: 'Foto löschen' })).toHaveCount(0);

	// Ausgeschaltet ist sofort alles weg, auch über die Adresse des Bildes.
	await schalten('ausschalten');
	expect(await status()).toBe(404);
	await c.reload();
	await expect(c.getByText('Noch keine Fotos', { exact: true })).toBeVisible();
});

/** Ein kurzes Video mit Ton, im Browser aufgenommen. So liegt keine Datei im Repository. */
const video = async (page: Page) =>
	Buffer.from(
		await page.evaluate(async () => {
			const canvas = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 });
			const ctx = canvas.getContext('2d')!;
			const ton = new AudioContext();
			const ziel = ton.createMediaStreamDestination();
			const summer = ton.createOscillator();
			summer.connect(ziel);
			summer.start();
			const strom = canvas.captureStream(25);
			strom.addTrack(ziel.stream.getAudioTracks()[0]);
			const teile: Blob[] = [];
			const rekorder = new MediaRecorder(strom, { mimeType: 'video/webm;codecs=vp8,opus' });
			rekorder.ondataavailable = (e) => teile.push(e.data);
			const fertig = new Promise((ja) => (rekorder.onstop = ja));
			rekorder.start(200);
			for (let i = 0; i < 50; i++) {
				ctx.fillStyle = `hsl(${i * 7} 60% 45%)`;
				ctx.fillRect(0, 0, 1600, 900);
				ctx.fillStyle = 'white';
				ctx.fillRect(i * 28, 400, 160, 160);
				await new Promise((ja) => setTimeout(ja, 40));
			}
			rekorder.stop();
			await fertig;
			const bytes = new Uint8Array(await new Blob(teile).arrayBuffer());
			let text = '';
			for (const b of bytes) text += String.fromCharCode(b);
			return btoa(text);
		}),
		'base64'
	);

test('Echter Betrieb: Video im Album, verkleinert, geprüft, abspielbar', async ({ welt }) => {
	test.setTimeout(240_000);
	const { page: a } = await welt.geraet(0);
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'v');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch([
		db.prepare("INSERT INTO schalter (raum, name, an) VALUES ('betrieb', 'fotos', 1)"),
		db
			.prepare(
				"INSERT INTO alben (id, raum, titel, tag, sichtbarkeit, bild, erstellt) VALUES ('al-v', 'betrieb', 'Badetag', ?1, 'jungschar', 'lagerfeuer', ?2)"
			)
			.bind(tagSchluessel(new Date()), Date.now())
	]);
	await a.goto('/galerie');
	await a.getByRole('link', { name: 'Badetag' }).click({ timeout: 20_000 });
	const buffer = await video(a);
	await a.getByRole('button', { name: 'Fotos hinzufügen' }).click();
	const laden = a.getByRole('dialog', { name: 'Fotos hinzufügen' });
	await laden
		.getByLabel('Fotos wählen')
		.setInputFiles({ name: 'sprung.webm', mimeType: 'video/webm', buffer });
	await laden.getByLabel('Bildunterschrift: sprung.webm').fill('Sprung ins Wasser');
	await laden.getByRole('button', { name: 'Hochladen' }).click();
	await expect(laden).toHaveCount(0, { timeout: 90_000 });
	const zeile = await db
		.prepare('SELECT breite, hoehe, sekunden, film, fertig FROM fotos')
		.first<Record<string, number>>();
	expect(zeile).toMatchObject({ breite: 1600, hoehe: 900, sekunden: 2, fertig: 1 });

	await a.getByRole('button', { name: 'Durchsehen' }).click();
	const pruefen = a.getByRole('dialog', { name: 'Foto freigeben' });
	await expect(pruefen.locator('video')).toBeVisible();
	await pruefen.getByRole('button', { name: 'Freigeben', exact: true }).click();
	await a.getByRole('button', { name: 'Video 1 von 1 öffnen: Sprung ins Wasser' }).click();
	const film = a.locator('dialog[open] video');
	const stand = await film.evaluate(async (v: HTMLVideoElement) => {
		v.muted = true;
		await v.play();
		await new Promise((ja) => setTimeout(ja, 600));
		v.currentTime = 1.5;
		await new Promise((ja) => (v.onseeked = ja));
		return [v.videoWidth, v.videoHeight, Math.round(v.duration), v.currentTime >= 1.4];
	});
	expect(stand).toEqual([1280, 720, 2, true]);
	await ohneVerstoss(a, 'Video im Album');
});

test('Echter Betrieb: Anhänge beim Spiel, eigene Datei und Vorlage, umbenennen und löschen', async ({
	welt
}) => {
	test.setTimeout(180_000);
	const { page: a } = await welt.geraet(0);
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await a.goto('/spiele');
	await a.locator('a[href^="/spiele/"]').first().click();
	await a.getByRole('button', { name: 'Datei anhängen' }).click();
	const d = a.getByRole('dialog', { name: 'Dateien anhängen' });
	await d.getByLabel('Datei wählen').setInputFiles({
		name: 'regeln.pdf',
		mimeType: 'application/pdf',
		buffer: Buffer.from('%PDF-1.4\n%%EOF')
	});
	await d.getByRole('button', { name: /^Punkteliste/ }).click();
	await expect(d.getByText('2 Dateien', { exact: true })).toBeVisible();
	const axe = await new AxeBuilder({ page: a }).include('dialog[open]').analyze();
	expect(axe.violations).toEqual([]);
	await d.getByRole('button', { name: '2 Dateien hochladen' }).click();
	await expect(d).toHaveCount(0);
	const datei = (name: string) => a.getByRole('link', { name: new RegExp(`^${name}`) });
	await a.reload();
	await expect(datei('Punkteliste')).toBeVisible();
	const kopf = await a.evaluate(
		async (u) => (await fetch(u)).headers.get('content-disposition'),
		(await datei('regeln').getAttribute('href'))!
	);
	expect(kopf).toContain('regeln.pdf');

	await a.getByRole('button', { name: 'Weitere Aktionen: regeln' }).click();
	await a.getByRole('button', { name: 'Umbenennen' }).click();
	const um = a.getByRole('dialog', { name: 'Anhang umbenennen' });
	await um.getByLabel('Name').fill('Spielregeln');
	await um.getByRole('button', { name: 'Speichern' }).click();
	await expect(datei('Spielregeln')).toBeVisible();
	await a.getByRole('button', { name: 'Weitere Aktionen: Spielregeln' }).click();
	await a.getByRole('button', { name: 'Löschen', exact: true }).click();
	await expect(datei('Spielregeln')).toHaveCount(0);
	await a.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(datei('Spielregeln')).toBeVisible();
});

test('Echter Betrieb: Familie meldet an und ab, die Leitung sieht die Liste', async ({ welt }) => {
	test.setTimeout(240_000);
	const [a, geraetC] = [(await welt.geraet(0)).page, await welt.geraet(1)];
	const c = geraetC.page;
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	const aktion = {
		id: 'a-see',
		titel: 'Probe-Seelager',
		kurz: '',
		beschreibung: 'Nur ein Versuch.',
		art: 'ausflug',
		motiv: 'wandern',
		beginn: '2099-01-08T09:00',
		ende: '2099-01-08T16:00',
		ort: 'Badesee',
		fuer: '',
		kosten: '',
		plaetze: 1,
		angemeldet: 0,
		anmeldeschluss: '2099-01-05',
		ausgeschrieben: '2026-12-01',
		ablauf: [],
		mitbringen: [],
		beitraege: [{ id: 'd-kuchen', was: 'Kuchen', anzahl: 2 }]
	};
	const satz = (id: string, inhalt: object) =>
		db
			.prepare(
				"INSERT OR REPLACE INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'aktionen', ?1, ?2, 0, 1, 0)"
			)
			.bind(id, JSON.stringify(inhalt));
	await db.batch([
		satz('a-see', aktion),
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-see', 'betrieb', 'Seesterne', '', 1)"
		),
		...['Ida', 'Max'].flatMap((v) => [
			db
				.prepare(
					"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES (?1, 'betrieb', ?1, 'Echt', 0)"
				)
				.bind(v),
			db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES (?1, 'g-see')").bind(v)
		])
	]);

	// Die Familie kommt über die Einladung zu ihrem Konto.
	await a.goto('/konto/einladen');
	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await c.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await c.getByLabel('Dein Name').fill('Eva');
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await c.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await c.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	await db
		.prepare(
			"INSERT INTO kind_konten (kind, zugang, art, erstellt) SELECT 'Max', id, 'eltern', 0 FROM zugaenge WHERE email = 'eva@example.org'"
		)
		.run();

	await c.goto('/');
	await c
		.getByRole('main')
		.getByRole('link', { name: /^Aktionen/ })
		.click();
	await c.getByRole('link', { name: /Probe-Seelager/ }).click();
	const stand = c.getByRole('list', { name: 'Anmeldestand' });
	const dialog = c.getByRole('dialog');
	await c.getByRole('button', { name: 'Ida anmelden' }).click();
	await dialog.getByRole('button', { name: 'Verbindlich anmelden' }).click();
	await expect(stand).toContainText(/Ida\s+angemeldet/);
	await c.getByRole('button', { name: 'Max auf die Warteliste' }).click();
	await dialog.getByRole('button', { name: 'Auf die Warteliste' }).click();
	await expect(stand).toContainText(/Max\s+–\s+auf der Warteliste/);
	await expect(c.getByText('1 von 1 Plätzen vergeben · 1 auf der Warteliste')).toBeVisible();
	// Mitbringliste (Entscheidung 0049): zusagen, und es steht nach dem Neuladen noch da.
	await c.getByRole('button', { name: 'Ich bringe: Kuchen' }).click();
	await expect(c.getByText('Noch 1 gesucht')).toBeVisible();
	await c.reload();
	await expect(stand).toContainText(/Ida\s+angemeldet/, { timeout: 20_000 });
	await expect(c.getByRole('group', { name: 'Kuchen: Du bringst 1' })).toBeVisible();
	await a.goto('/aktionen/a-see');
	await expect(a.getByText(/Noch 1 gesucht · Ida/)).toBeVisible({ timeout: 20_000 });
	if (process.env.BILD)
		for (const [n, s] of [
			['familie', c],
			['leitung', a]
		] as const) {
			const karte = s.getByRole('region', { name: 'Wer bringt was?' });
			await karte.scrollIntoViewIfNeeded();
			await s.screenshot({
				path: `${process.env.BILD}/bringt-${n}-${s.viewportSize()!.width}.png`
			});
		}
	await expect(c.getByText(/^Speichert noch nicht/)).toHaveCount(0);
	for (const modus of ['dunkel', 'hell']) {
		await c.evaluate((m) => localStorage.setItem('jh.modus', m), modus);
		await c.reload();
		await expect(stand).toBeVisible({ timeout: 20_000 });
		const { violations } = await new AxeBuilder({ page: c })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(
			violations.flatMap((v) => v.nodes.map((n) => `${modus} ${v.id}: ${n.target.join(' ')}`))
		).toEqual([]);
	}

	// Fahrgemeinschaft (Entscheidung 0050).
	await c.getByRole('button', { name: 'Platz anbieten' }).click();
	await dialog.getByLabel(/^Telefon/).fill('0660 1234567');
	await dialog.getByLabel(/^Abfahrt/).fill('Kirchenplatz, 8:30');
	if (process.env.BILD)
		await c.screenshot({ path: `${process.env.BILD}/fahrt-dialog-${c.viewportSize()!.width}.png` });
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await c.reload();
	await expect(c.getByText('Eva nimmt 1 mit')).toBeVisible({ timeout: 20_000 });
	if (process.env.BILD) {
		await c.getByRole('region', { name: 'Fahrgemeinschaft' }).scrollIntoViewIfNeeded();
		await c.screenshot({ path: `${process.env.BILD}/fahrt-${c.viewportSize()!.width}.png` });
	}
	await a.goto('/aktionen/a-see');
	await expect(a.getByText('Kuchen', { exact: true })).toBeVisible({ timeout: 20_000 });
	await expect(a.getByText('Eva nimmt 1 mit')).toHaveCount(0);

	// Ohne Netz ist die mitgenommene Aktion noch da (Entscheidung 0051).
	await c.getByRole('button', { name: 'Offline mitnehmen' }).click();
	geraetC.netz(false);
	await c.reload();
	await expect(c.getByRole('heading', { name: 'Offline dabei' })).toBeVisible({ timeout: 40_000 });
	await expect(c.getByText('Badesee, 9:00 bis 16:00 Uhr')).toBeVisible();
	if (process.env.BILD)
		await c.screenshot({ path: `${process.env.BILD}/offline-${c.viewportSize()!.width}.png` });
	geraetC.netz(true);

	// Kalender (Entscheidung 0036): nur die eigene Gruppe, Absagen stehen dabei.
	const termin = (id: string, gruppe: string, titel: string, tag: string) =>
		db
			.prepare(
				"INSERT INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'termine', ?1, ?2, 0, 1, 0)"
			)
			.bind(
				id,
				JSON.stringify({
					id,
					start: `${tag}T16:00`,
					ende: `${tag}T17:30`,
					titel,
					ort: 'Heim',
					gruppe
				})
			);
	await db.batch([
		termin('t-1', 'g-see', 'Sternenstunde', '2026-12-18'),
		termin('t-2', 'g-see', 'Keksebacken', '2026-12-19'),
		termin('t-3', 'g-andere', 'Fremde Stunde', '2026-12-18'),
		db.prepare(
			"INSERT INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'abgesagt', 't-2', '\"t-2\"', 0, 1, 0)"
		)
	]);
	await c.goto('/');
	await c
		.getByRole('main')
		.getByRole('link', { name: /^Kalender/ })
		.click();
	const eintrag = (titel: string) => c.getByRole('listitem').filter({ hasText: titel });
	await expect(eintrag('Sternenstunde')).toContainText('Ida, Max · Gruppe Seesterne');
	await expect(eintrag('Keksebacken')).toContainText('Abgesagt');
	await expect(c.getByText('Fremde Stunde')).toHaveCount(0);
	await expect(c.getByRole('button', { name: 'Neuer Termin' })).toHaveCount(0);
	await c.getByRole('button', { name: 'Keksebacken' }).click();
	await expect(dialog).toContainText('Abgesagt');
	await expect(dialog.getByRole('button', { name: 'Bearbeiten' })).toHaveCount(0);

	// Die Leitung sieht beide, meldet Ida ab, und Max rückt nach.
	await a.goto('/leitung/aktionen');
	const zeile = (wer: string) => a.getByRole('listitem').filter({ hasText: `${wer} Echt` });
	await expect(zeile('Ida')).toContainText('Fixer Platz', { timeout: 20_000 });
	await expect(zeile('Max')).toContainText('Warteliste');
	// Küche (Entscheidung 0017): Eine fehlende Karte ist „ohne Angaben“, nie „keine Allergien“.
	await a.getByRole('radio', { name: 'Küche', exact: true }).check();
	await expect(a.getByText('1 Kind ohne Angaben')).toBeVisible({ timeout: 20_000 });
	await expect(a.getByText('Die Warteliste (1) zählt nicht mit.')).toBeVisible();
	await a.getByRole('button', { name: 'Namen für die Küche zeigen' }).click();
	const namen = a.getByRole('dialog', { name: 'Namen für die Küche' });
	await expect(namen.getByRole('listitem').filter({ hasText: 'Keine Angaben' })).toContainText(
		'Ida Echt'
	);
	await namen.getByRole('button', { name: 'Fertig' }).click();
	await a.getByRole('radio', { name: /^Anmeldeliste/ }).check();
	await a.getByRole('button', { name: 'Ida Echt abmelden' }).click();
	await a.getByRole('dialog').getByRole('button', { name: 'Abmelden' }).click();
	await expect(zeile('Ida')).toHaveCount(0);
	await expect(zeile('Max')).toContainText('Fixer Platz');
	await a.goto('/aktionen/a-see');
	await a.getByRole('button', { name: /Probe-Seelager/ }).click();
	await a.getByRole('button', { name: 'Aktion löschen', exact: true }).click();
	await expect(a.getByRole('dialog')).toContainText('schon 1 Kind angemeldet');
	expect(await zahl(db, 'Ida')).toBe(0);
	await c.goto('/aktionen/a-see');
	await expect(stand).toContainText(/Max\s+angemeldet/, { timeout: 20_000 });

	// Am Tag der Aktion (Entscheidung 0038): abhaken, wer da ist, und allen ein Abzeichen geben.
	const heute = await a.evaluate(() => new Date().toLocaleDateString('sv-SE'));
	const art = {
		id: 'see',
		titel: 'Seelager',
		farbe: 'petrol',
		wofuer: 'Warst dabei',
		motiv: 'fisch'
	};
	await db.batch([
		satz('a-see', { ...aktion, beginn: `${heute}T09:00`, ende: `${heute}T16:00` }),
		db
			.prepare(
				"INSERT INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'abzeichenKatalog', 'see', ?1, 0, 99, 0)"
			)
			.bind(JSON.stringify(art))
	]);
	await a.goto('/leitung/aktionen');
	await zeile('Max').getByRole('checkbox').check({ timeout: 20_000 });
	await expect(a.getByText('1 von 1 da')).toBeVisible();
	await expect
		.poll(() => db.prepare('SELECT count(da_von) AS n FROM aktion_anmeldungen').first('n'))
		.toBe(1);
	await ohneVerstoss(a, 'Anmeldeliste am Tag der Aktion');
	await a.getByRole('button', { name: 'Abzeichen vergeben' }).click();
	await a.getByRole('combobox', { name: 'Für alle, die da waren' }).click();
	await a.getByRole('option', { name: 'Seelager', exact: true }).click();
	await ohneVerstoss(a, 'Abzeichen für alle, die da waren');
	await a.getByRole('button', { name: 'An 1 Kind vergeben' }).click();
	await expect(a.getByText('Abzeichen an 1 Kind vergeben.')).toBeVisible();
	await c.goto('/mehr/pass');
	await c.getByRole('button', { name: 'Max', exact: true }).click({ timeout: 20_000 });
	await expect(c.getByText('Seelager').first()).toBeVisible();
});

test('Echter Betrieb: Umfrage, die Familie stimmt ab, alle sehen nur Zahlen', async ({ welt }) => {
	test.setTimeout(240_000);
	const [a, c] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	// Das Ende einer Umfrage prüft auch der Server, darum gilt hier überall der echte Tag.
	for (const g of [a, c]) await g.clock.setFixedTime(new Date());
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'u');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	const jahr = new Date().getFullYear();
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-see', 'betrieb', 'Seesterne', '', 1)"
		),
		db.prepare(
			"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES ('Ida', 'betrieb', 'Ida', 'Echt', 0)"
		),
		db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('Ida', 'g-see')"),
		...[jahr, jahr - 1].flatMap((j) => [
			db
				.prepare(
					"INSERT INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'termine', ?1, ?2, 0, 1, 0)"
				)
				.bind(
					`s-${j}`,
					JSON.stringify({
						id: `s-${j}`,
						start: `${j}-01-01T17:00`,
						titel: 'Stunde',
						gruppe: 'g-see'
					})
				),
			db
				.prepare(
					"INSERT INTO anwesenheit (raum, termin, kind, zugang, am) VALUES ('betrieb', ?1, 'Ida', 'x', 0)"
				)
				.bind(`s-${j}`)
		])
	]);

	await a.goto('/konto/einladen');
	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await c.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await c.getByLabel('Dein Name').fill('Eva');
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await c.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await c.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	const bild = async (g: Page, name: string) => {
		if (!process.env.BILD) return;
		await g.waitForTimeout(600);
		await g.screenshot({ path: `${process.env.BILD}/${name}-${g.viewportSize()!.width}.png` });
	};

	await a.goto('/neuigkeiten');
	await a.getByRole('button', { name: 'Neue Umfrage' }).click();
	const dialog = a.getByRole('dialog', { name: 'Neue Umfrage' });
	await dialog.getByLabel(/^Frage/).fill('Wohin im Sommer?');
	await dialog.getByLabel('Antwort 1').fill('See');
	await dialog.getByLabel('Antwort 2').fill('Berge');
	await bild(a, 'umfrage-dialog');
	await dialog.getByRole('button', { name: 'Starten' }).click();
	await expect(a.getByRole('heading', { name: 'Wohin im Sommer?' })).toBeVisible();

	// Neue Konten sehen „Erste Schritte“, die Umfrage steht auf der Startseite.
	await c.goto('/');
	await expect(c.getByRole('heading', { name: 'Erste Schritte' })).toBeVisible();
	await bild(c, 'schritte');
	await c.getByRole('button', { name: 'Überspringen' }).click();
	await expect(c.getByRole('heading', { name: 'Erste Schritte' })).toBeHidden();
	await c.getByRole('button', { name: 'See' }).click();
	await expect(c.getByText(/1 Stimme/)).toBeVisible();
	await c.getByRole('heading', { name: 'Wohin im Sommer?' }).scrollIntoViewIfNeeded();
	await bild(c, 'umfrage-familie');
	await c.reload();
	await expect(c.getByRole('link', { name: /^Neuigkeiten/ }).first()).toBeVisible();
	await expect(c.getByRole('heading', { name: 'Erste Schritte' })).toBeHidden();
	await expect(c.getByRole('heading', { name: 'Wohin im Sommer?' })).toBeHidden();

	await a.reload();
	await expect(a.getByText(/1 Stimme/)).toBeVisible();
	await expect(a.getByText('Eva')).toBeHidden();
	await a.getByRole('button', { name: /Wohin im Sommer/ }).click();
	await a.getByRole('button', { name: 'Löschen', exact: true }).click();
	await a.getByRole('button', { name: 'Ja, löschen' }).click();
	await expect(a.getByRole('heading', { name: 'Wohin im Sommer?' })).toBeHidden();

	// Der Jahresrückblick zählt am Server.
	await c.goto('/mehr/pass');
	await c.getByRole('button', { name: /^Idas Jahr/ }).click();
	await expect(c.getByRole('heading', { name: 'Idas Jahr', exact: true })).toBeVisible();
	await bild(c, 'rueckblick');
	await expect(c.getByText('Gruppenstunde', { exact: true })).toBeVisible();
});

test('Echter Betrieb: Anwesenheit und Abzeichen eintragen, die Familie sieht den Pass', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const [a, c] = [(await welt.geraet(0)).page, (await welt.geraet(1)).page];
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	const termin = (id: string, start: string) =>
		db
			.prepare(
				"INSERT OR REPLACE INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'termine', ?1, ?2, 0, 1, 0)"
			)
			.bind(id, JSON.stringify({ id, titel: 'Bärenstunde', gruppe: 'g-b', start, ort: 'Heim' }));
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES ('g-b', 'betrieb', 'Bären', '', 1)"
		),
		termin('t-alt', '2026-12-04T17:00'),
		termin('t-neu', '2026-12-18T17:00'),
		...['Ida', 'Max'].flatMap((v) => [
			db
				.prepare(
					"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES (?1, 'betrieb', ?1, 'Echt', 0)"
				)
				.bind(v),
			db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES (?1, 'g-b')").bind(v)
		])
	]);
	const anzahl = (tabelle: string) => db.prepare(`SELECT count(*) AS n FROM ${tabelle}`).first('n');
	const teil = (name: string) =>
		a.getByRole('radiogroup', { name: 'Teil der Gruppe' }).getByText(name).click();

	await a.goto('/leitung/gruppe');
	await expect(a.getByRole('heading', { level: 1, name: 'Gruppe Bären' })).toBeVisible({
		timeout: 20_000
	});
	await expect(a.getByText(/^Speichert noch nicht/)).toHaveCount(0);
	await teil('Anwesenheit');
	await a.getByRole('button', { name: /Ida/ }).first().click();
	await expect.poll(() => anzahl('anwesenheit')).toBe(1);
	await a.reload();
	await teil('Anwesenheit');
	await expect(a.getByRole('button', { name: /Ida/ }).first()).toHaveAttribute(
		'aria-pressed',
		'true',
		{ timeout: 20_000 }
	);

	// Abzeichen für alle, die es noch nicht haben. Danach stehen sie beim Kind.
	await teil('Abzeichen');
	await a.getByRole('button', { name: 'Lager', exact: true }).click();
	await a.getByRole('button', { name: 'Alle, die es noch nicht haben' }).click();
	await a.getByRole('button', { name: 'An 2 Kinder vergeben' }).click();
	await a.getByRole('button', { name: 'Ja, vergeben' }).click();
	await expect.poll(() => anzahl('abzeichen_vergaben')).toBe(2);
	await a.reload();
	await teil('Kinder (2)');
	await a.getByRole('button', { name: '1 Abzeichen: Max' }).click();
	await a
		.getByRole('dialog')
		.getByRole('button', { name: /^Abnehmen/ })
		.click();
	await expect.poll(() => anzahl('abzeichen_vergaben')).toBe(1);
	await a.getByRole('dialog').getByRole('button', { name: 'Fertig' }).click();
	const haupt = a.getByRole('main');
	const teile = {
		Überblick: haupt.getByRole('heading', { level: 2 }),
		Anwesenheit: haupt.getByRole('button', { name: /Ida/ }),
		'Kinder (2)': haupt.getByText('Ida Echt'),
		Abzeichen: haupt.getByRole('button', { name: 'Lager', exact: true })
	};
	for (const [t, da] of Object.entries(teile))
		await hellUndDunkel(a, async (modus) => {
			await teil(t);
			await expect(da.first()).toBeVisible({ timeout: 20_000 });
			await ohneVerstoss(a, `${t} ${modus}`);
		});
	// Namen und Haken der Kinder stehen nie bei den Inhalten.
	expect(await zahl(db, 'Ida')).toBe(0);

	// Die Familie sieht den Pass ihres Kindes und sonst keinen.
	await a.getByText('Kinder (2)').click();
	await a.getByRole('button', { name: 'Verwalten: Ida Echt' }).click();
	await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
	await a.getByRole('button', { name: 'Link erstellen' }).click();
	await c.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
	await c.getByLabel('Dein Name').fill('Eva');
	await c.getByLabel('E-Mail').fill('eva@example.org');
	await c.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
	await c.getByLabel('Passwort wiederholen').fill(PASSWORT);
	await c.getByRole('button', { name: 'Konto anlegen' }).click();
	await expect(c.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	await c.goto('/');
	await c
		.getByRole('main')
		.getByRole('link', { name: /Abenteuer-Pass/ })
		.click();
	await expect(c.getByRole('heading', { name: 'Idas Abenteuer-Pass' })).toBeVisible({
		timeout: 20_000
	});
	await expect(c.getByText('Max')).toHaveCount(0);
	await c.goto('/leitung/gruppe');
	await expect(c.getByText('Hier siehst du die Gruppen, die du leitest.')).toBeVisible();

	// Eine einfache Gruppenleitung trägt genauso ein, verwaltet aber nichts.
	await db
		.prepare(
			"UPDATE rollen SET art = 'gl', gruppe = 'g-b', ursprung = 0 WHERE zugang = (SELECT id FROM zugaenge WHERE email = 'chef@example.org')"
		)
		.run();
	await a.goto('/leitung/gruppe');
	await expect(a.getByRole('heading', { level: 1, name: 'Gruppe Bären' })).toBeVisible({
		timeout: 20_000
	});
	await expect(haupt.getByText('Bärenstunde').first()).toBeVisible();
	for (const name of ['Termin öffnen', 'Termin anlegen'])
		await expect(haupt.getByRole('link', { name })).toHaveCount(0);
	await expect(haupt.getByRole('button', { name: 'Neue Gruppe' })).toHaveCount(0);
	await teil('Anwesenheit');
	await a.getByRole('button', { name: /Max/ }).first().click();
	await expect.poll(() => anzahl('anwesenheit')).toBe(2);
	await teil('Abzeichen');
	await expect(a.getByRole('button', { name: 'Neues Abzeichen' })).toHaveCount(0);
	await a.getByRole('button', { name: 'Lager', exact: true }).click();
	await a.getByRole('button', { name: 'Alle, die es noch nicht haben' }).click();
	await a.getByRole('button', { name: 'An 1 Kind vergeben' }).click();
	await a.getByRole('button', { name: 'Ja, vergeben' }).click();
	await expect.poll(() => anzahl('abzeichen_vergaben')).toBe(2);
});

test('Echter Betrieb: Elternabend, Einladung und Info gehen nur an die Familien der Gruppe', async ({
	welt
}) => {
	test.setTimeout(300_000);
	const [a, c, f] = [
		(await welt.geraet(0)).page,
		(await welt.geraet(1)).page,
		(await welt.geraet(2)).page
	];
	const { db } = welt;
	// Der Server stempelt mit echter Zeit, sonst läge der Brief für die App in der Zukunft.
	for (const p of [a, c, f]) await p.clock.setFixedTime(new Date());
	const inTagen = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch(
		[
			['g-b', 'Bären', 'Ida'],
			['g-w', 'Wölfe', 'Max']
		].flatMap(([gruppe, name, kind]) => [
			db
				.prepare(
					"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES (?1, 'betrieb', ?2, '', 1)"
				)
				.bind(gruppe, name),
			db
				.prepare(
					"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES (?1, 'betrieb', ?1, 'Echt', 0)"
				)
				.bind(kind),
			db.prepare('INSERT INTO kind_gruppen (kind, gruppe) VALUES (?1, ?2)').bind(kind, gruppe)
		])
	);
	const familie = async (p: Page, gruppe: string, kind: string, name: string) => {
		await a.goto('/leitung/gruppe#kinder');
		await a
			.getByRole('radiogroup', { name: 'Gruppe', exact: true })
			.getByText(gruppe)
			.click({ timeout: 20_000 });
		await a.getByRole('button', { name: `Verwalten: ${kind} Echt` }).click();
		await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
		await a.getByRole('button', { name: 'Link erstellen' }).click();
		await p.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
		await p.getByLabel('Dein Name').fill(name);
		await p.getByLabel('E-Mail').fill(`${name.toLowerCase()}@example.org`);
		await p.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
		await p.getByLabel('Passwort wiederholen').fill(PASSWORT);
		await p.getByRole('button', { name: 'Konto anlegen' }).click();
		await expect(p.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	};
	await familie(c, 'Bären', 'Ida', 'Eva');
	await familie(f, 'Wölfe', 'Max', 'Fritz');

	// Elternabend planen und dazu einladen.
	await a.goto('/leitung/elternbriefe?ansicht=elternabende');
	await a.getByRole('button', { name: 'Elternabend planen' }).first().click({ timeout: 20_000 });
	const plan = a.getByRole('dialog', { name: 'Elternabend planen' });
	await plan.getByRole('textbox', { name: 'Titel' }).fill('Probe-Elternabend');
	await plan.getByLabel('Tag').fill(inTagen(20));
	const alle = plan.getByRole('button', { name: 'Alle Gruppen' });
	if ((await alle.getAttribute('aria-pressed')) === 'true') await alle.click();
	for (const [g, soll] of [
		['Bären', 'true'],
		['Wölfe', 'false']
	]) {
		const knopf = plan.getByRole('button', { name: g });
		if ((await knopf.getAttribute('aria-pressed')) !== soll) await knopf.click();
	}
	await plan.getByRole('button', { name: 'Planen' }).click();
	await expect(a.getByRole('heading', { level: 1 })).toHaveText('Probe-Elternabend');
	const abendAdresse = a.url();
	await a.getByRole('button', { name: 'Einladung schreiben' }).click();
	await expect(a.getByText('1 Familie bekommt den Brief in der App.')).toBeVisible();
	await expect(a.getByText(/^Speichert noch nicht/)).toHaveCount(0);
	const entwuerfe = () =>
		db
			.prepare("SELECT count(*) AS n FROM saetze WHERE sammlung = 'elternbriefe' AND geloescht = 0")
			.first('n');
	await expect.poll(entwuerfe).toBe(1);
	await hellUndDunkel(a, async (modus) => {
		await expect(a.getByText('1 Familie bekommt den Brief in der App.')).toBeVisible({
			timeout: 20_000
		});
		await ohneVerstoss(a, `Editor ${modus}`);
	});
	await a.getByRole('button', { name: 'Verschicken' }).click();
	await a.getByRole('dialog').getByRole('button', { name: 'Jetzt verschicken' }).click();
	await expect(a.getByText('1 noch nicht gelesen')).toBeVisible({ timeout: 20_000 });
	// Der Entwurf ist weg, der Brief liegt nur noch bei der Post.
	await expect.poll(entwuerfe).toBe(0);
	// So sehen ihn die Eltern (Entscheidung 0031), und dabei gilt er nicht als gelesen.
	await a.getByRole('button', { name: 'So sehen es Eltern' }).click();
	const wahl = a.getByRole('dialog', { name: 'Als Elternteil ansehen' });
	await expect(wahl.getByText('Wölfe')).toHaveCount(0);
	await wahl.getByRole('button', { name: 'Ansehen' }).click();
	await expect(a.getByRole('heading', { level: 1 })).toHaveText('Einladung zum Elternabend', {
		timeout: 20_000
	});
	await expect(a.getByRole('button', { name: 'Wir kommen', exact: true })).toBeVisible();
	await a.getByRole('button', { name: 'Gelesen', exact: true }).click();
	await expect(a.getByText(/In der Elternansicht kannst du nur schauen/).first()).toBeVisible();
	await a.getByRole('button', { name: 'Beenden', exact: true }).click();
	await expect(a.getByText('1 noch nicht gelesen')).toBeVisible({ timeout: 20_000 });
	expect(await db.prepare('SELECT count(*) AS n FROM post_gelesen').first('n')).toBe(0);

	// Die Familie liest, sagt zu und bestätigt.
	await c.goto('/');
	await c
		.getByRole('main')
		.getByRole('link', { name: /^Neuigkeiten/ })
		.click();
	await c
		.getByRole('main')
		.getByRole('link', { name: /Einladung zum Elternabend/ })
		.click();
	await expect(c.getByRole('heading', { level: 1 })).toHaveText('Einladung zum Elternabend');
	const ja = c.getByRole('button', { name: 'Wir kommen', exact: true });
	await hellUndDunkel(c, async (modus) => {
		await expect(ja).toBeVisible({ timeout: 20_000 });
		await ohneVerstoss(c, `Brief ${modus}`);
	});
	await ja.click();
	await expect(c.getByText('Chef', { exact: true }).first()).toBeVisible();
	await expect(ja).toHaveAttribute('aria-pressed', 'true');
	await c.getByRole('button', { name: 'Gelesen', exact: true }).click();
	await expect.poll(() => db.prepare('SELECT count(*) AS n FROM post_gelesen').first('n')).toBe(1);
	await c.reload();
	await expect(ja).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });
	const briefAdresse = c.url();

	// Eine Familie aus einer anderen Gruppe sieht nichts, auch nicht über die Adresse.
	await f.goto('/neuigkeiten');
	await expect(f.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
	await expect(f.getByText('Einladung zum Elternabend')).toHaveCount(0);
	await f.goto(briefAdresse);
	await expect(f.getByText('Diesen Brief gibt es nicht')).toBeVisible({ timeout: 20_000 });
	await expect(f.getByText('Probe-Elternabend')).toHaveCount(0);

	// Die Leitung sieht die Zusage mit Namen und trägt vom Papier um.
	await a.goto('/leitung/elternbriefe?ansicht=elternabende');
	await expect(a.getByText('1 kommt · 0 offen')).toBeVisible({ timeout: 20_000 });
	await a.goto(abendAdresse);
	await a.getByRole('button', { name: '1 Familie eingeladen' }).click({ timeout: 20_000 });
	const zeile = a.getByRole('listitem').filter({ hasText: 'Eva' });
	await expect(zeile).toContainText('Kommt');
	await hellUndDunkel(a, async (modus) => {
		await expect(a.getByRole('button', { name: '1 Familie eingeladen' })).toBeVisible({
			timeout: 20_000
		});
		await ohneVerstoss(a, `Elternabend ${modus}`);
	});
	await a.getByRole('button', { name: '1 Familie eingeladen' }).click();
	await zeile.getByRole('button').click();
	await a.getByRole('button', { name: 'Kommt nicht (vom Papier)' }).click();
	await expect(zeile).toContainText('Papier');

	// Eine Info von der Gruppenseite, danach zurückgezogen.
	await a.goto('/leitung/gruppe#infos');
	await a.getByLabel('Betreff').fill('Probe-Info');
	await a.getByRole('textbox', { name: 'Nachricht' }).fill('Bitte Turnschuhe mitgeben.');
	await a.getByRole('button', { name: 'Info schicken' }).click();
	await a.getByRole('dialog').getByRole('button', { name: 'Jetzt schicken' }).click();
	await expect(a.getByText('0 von 1 gelesen')).toBeVisible({ timeout: 20_000 });
	await hellUndDunkel(a, async (modus) => {
		await expect(a.getByText('0 von 1 gelesen')).toBeVisible({ timeout: 20_000 });
		await ohneVerstoss(a, `Infos ${modus}`);
	});
	await c.goto('/neuigkeiten');
	await expect(c.getByText('Probe-Info')).toBeVisible({ timeout: 20_000 });
	await a.getByRole('button', { name: 'Weitere Aktionen: Probe-Info' }).click();
	await a.getByRole('button', { name: 'Info zurückziehen' }).click();
	await a.getByRole('button', { name: 'Ja, zurückziehen' }).click();
	await expect(a.getByText('0 von 1 gelesen')).toHaveCount(0);
	await c.reload();
	await expect(c.getByText('Einladung zum Elternabend').first()).toBeVisible({ timeout: 20_000 });
	await expect(c.getByText('Probe-Info')).toHaveCount(0);
	// Namen der Familien stehen nie bei den Inhalten.
	expect(await zahl(db, 'Eva')).toBe(0);
});

test('Echter Betrieb: Minis-Plan veröffentlichen, Familie meldet sich ab, Extra-Dienst', async ({
	welt
}) => {
	test.setTimeout(300_000);
	const [a, c, m] = [
		(await welt.geraet(0)).page,
		(await welt.geraet(1)).page,
		(await welt.geraet(2)).page
	];
	const { db } = welt;
	// Der Server prüft mit echter Zeit, was schon vorbei ist.
	for (const p of [a, c, m]) await p.clock.setFixedTime(new Date());
	const sonntag = (n: number) => {
		const d = new Date();
		d.setDate(d.getDate() + 7 * n - d.getDay());
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	};
	await erstenAdminAusfuellen(a, welt, 'k');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch([
		db.prepare(
			"INSERT INTO gruppen (id, raum, name, symbol, alter_von, alter_bis, stand) VALUES ('g-m', 'betrieb', 'Altardienst', '', 8, 18, 1)"
		),
		...['Ida', 'Max', 'Eva', 'Tom'].flatMap((v) => [
			db
				.prepare(
					"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES (?1, 'betrieb', ?1, 'Echt', 0)"
				)
				.bind(v),
			db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES (?1, 'g-m')").bind(v)
		]),
		...Array.from({ length: 12 }, (_, i) =>
			db
				.prepare(
					"INSERT INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'termine', ?1, ?2, ?3, 1, 0)"
				)
				.bind(
					`gd${i}`,
					JSON.stringify({
						...{ id: `gd${i}`, start: `${sonntag(i + 1)}T09:30`, titel: 'Pfarrgottesdienst' },
						...{ ort: 'Pfarrkirche', gruppe: 'pfarre', gottesdienst: true }
					}),
					i
				)
		)
	]);

	// Erst festlegen, welche Gruppe die Minis sind.
	await a.goto('/leitung/minis');
	await a
		.getByRole('main')
		.getByRole('link', { name: 'Zu den Gruppen' })
		.click({ timeout: 20_000 });
	await a.goto('/leitung/gruppe#kinder');
	await a.getByRole('button', { name: 'Gruppe bearbeiten' }).click({ timeout: 20_000 });
	await a.getByRole('checkbox', { name: /^Das sind die Minis/ }).check();
	await a.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
	await expect.poll(() => db.prepare('SELECT sum(minis) AS n FROM gruppen').first('n')).toBe(1);

	// Zwei Konten: eine Familie und eine Minis-Verantwortliche ohne Verwaltung.
	for (const [p, kind, name] of [
		[c, 'Ida', 'Berta'],
		[m, 'Max', 'Mona']
	] as const) {
		await a.goto('/leitung/gruppe#kinder');
		await a.getByRole('button', { name: `Verwalten: ${kind} Echt` }).click({ timeout: 20_000 });
		await a.getByRole('dialog').getByRole('link', { name: 'Eltern einladen' }).click();
		await a.getByRole('button', { name: 'Link erstellen' }).click();
		await p.goto((await a.locator('code').filter({ hasText: '/einladung#' }).textContent())!);
		await p.getByLabel('Dein Name').fill(name);
		await p.getByLabel('E-Mail').fill(`${name.toLowerCase()}@example.org`);
		await p.getByLabel('Passwort', { exact: true }).fill(PASSWORT);
		await p.getByLabel('Passwort wiederholen').fill(PASSWORT);
		await p.getByRole('button', { name: 'Konto anlegen' }).click();
		await expect(p.getByRole('heading', { name: 'Geschafft!' })).toBeVisible({ timeout: 30_000 });
	}
	const mona = "(SELECT id FROM zugaenge WHERE email = 'mona@example.org')";
	await db.batch([
		db.prepare(`INSERT INTO rollen (zugang, art, erstellt) VALUES (${mona}, 'minis', 0)`),
		db.prepare(`UPDATE sitzungen SET stark = 1 WHERE zugang = ${mona}`)
	]);

	// Plan vorschlagen und veröffentlichen.
	await a.goto('/leitung/minis');
	await a.getByText('Neuer Plan', { exact: true }).click({ timeout: 20_000 });
	await a.getByRole('button', { name: 'Vorschlag erstellen' }).click();
	await a.getByRole('button', { name: 'Plan veröffentlichen …' }).click();
	await a.getByRole('dialog').getByRole('button', { name: 'Veröffentlichen' }).click();
	const zeilen = (sammlung: string) =>
		db
			.prepare('SELECT count(*) AS n FROM minis_kind WHERE sammlung = ?1')
			.bind(sammlung)
			.first('n');
	await expect.poll(() => zeilen('einteilung'), { timeout: 20_000 }).toBeGreaterThan(3);
	await hellUndDunkel(a, async (modus) => {
		await expect(a.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
		await ohneVerstoss(a, `Dienstplan ${modus}`);
	});

	// Die Familie sieht den Plan, meldet Ida ab und das Gewand als zu klein.
	await c.goto('/');
	await c
		.getByRole('main')
		.getByRole('link', { name: /^Minis/ })
		.click({ timeout: 20_000 });
	const absagen = c.getByRole('button', { name: /^Ida kann nicht/ }).first();
	await absagen.click({ timeout: 20_000 });
	await c.getByRole('dialog').getByRole('button', { name: 'Abmelden' }).click();
	const abgemeldet = () => db.prepare('SELECT count(*) AS n FROM minis_vertretungen').first('n');
	await expect.poll(abgemeldet).toBe(1);
	await c.getByRole('button', { name: /^Gewand von Ida/ }).click();
	await c.getByRole('dialog').getByRole('button', { name: 'Gewand wird zu klein' }).click();
	await expect(c.getByRole('dialog').getByText('Gewand zu klein gemeldet')).toBeVisible();
	expect(await zeilen('gewandMeldungen')).toBe(1);
	await c.getByRole('dialog').getByRole('button', { name: 'Fertig' }).click();
	await c.reload();
	await expect(c.getByRole('button', { name: /^Gewand von Ida.*gemeldet/ })).toBeVisible({
		timeout: 20_000
	});
	await hellUndDunkel(c, async (modus) => {
		await expect(c.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
		await ohneVerstoss(c, `Minis ${modus}`);
	});

	const extraTermine = () =>
		db
			.prepare(
				"SELECT count(*) AS n FROM saetze WHERE sammlung = 'termine' AND geloescht = 0 AND (json_extract(json, '$.extra') = 1 OR json_extract(json, '$.probe') IS NOT NULL)"
			)
			.first('n');
	const eintragen = async (p: Page, menue: string, titel: string, tag: string) => {
		await p.getByRole('button', { name: 'Neu', exact: true }).first().click({ timeout: 20_000 });
		await p.getByText(menue).first().click();
		const d = p.getByRole('dialog', { name: titel });
		await d.getByLabel('Datum').fill(tag);
		await d.getByLabel('Uhrzeit').fill('14:00');
		await expect(d.getByText('Parte oder Anhang')).toHaveCount(0);
		await d.getByRole('button', { name: 'Speichern' }).click();
	};
	const demnaechst = (p: Page) => p.getByRole('region', { name: 'Demnächst' });

	// Der Admin setzt eine Probe an und trägt einen Dienst ein: Beides bleibt nach dem Neuladen.
	await a.goto('/leitung/minis');
	await eintragen(a, 'Probe oder Mini-Stunde ansetzen', 'Probe ansetzen', sonntag(1));
	await expect.poll(extraTermine, { timeout: 20_000 }).toBe(1);
	await eintragen(a, 'Extra-Dienst eintragen', 'Extra-Dienst eintragen', sonntag(1));
	await expect.poll(extraTermine, { timeout: 20_000 }).toBe(2);
	await expect
		.poll(() =>
			db.prepare("SELECT count(*) AS n FROM minis_saetze WHERE sammlung = 'extras'").first('n')
		)
		.toBe(1);
	await a.reload();
	await expect(demnaechst(a).getByRole('button', { name: /^Hochzeit/ })).toHaveCount(1, {
		timeout: 20_000
	});
	await expect(demnaechst(a).getByRole('button', { name: /probe/i })).toHaveCount(1);

	// Die Minis-Verantwortliche trägt einen Extra-Dienst ein, er landet im Kalender.
	const fehler: string[] = [];
	m.on('pageerror', (e) => fehler.push(e.message));
	m.on('console', (k) => {
		if (/TypeError|ReferenceError/.test(k.text())) fehler.push(k.text());
	});
	await m.goto('/');
	await m
		.getByRole('main')
		.getByRole('link', { name: /Dienstplan/ })
		.click({ timeout: 20_000 });
	await eintragen(m, 'Extra-Dienst eintragen', 'Extra-Dienst eintragen', sonntag(2));
	await expect.poll(extraTermine, { timeout: 20_000 }).toBe(3);
	// Jeder Bereich geht auch ohne Verwaltung auf, der Verlauf eines Minis ebenso.
	for (const bereich of ['Plan', 'Neuer Plan', 'Minis']) {
		await m
			.getByRole('radiogroup', { name: 'Bereich' })
			.getByText(bereich, { exact: true })
			.click();
		await expect(m.getByRole('radio', { name: bereich, exact: true })).toBeChecked();
	}
	await m.goto('/leitung/minis/verlauf/Eva');
	await expect(m.getByRole('heading', { level: 1 })).toContainText('Eva', { timeout: 20_000 });
	await expect(m.getByText('Da ist etwas schiefgelaufen')).toHaveCount(0);
	await m.goto('/leitung/minis');
	expect(fehler).toEqual([]);

	// Die Pfarre hat ein neues Blatt: Die Verantwortliche übernimmt daraus, was angehakt ist.
	const samstag = new Date(`${sonntag(3)}T12:00`);
	samstag.setDate(samstag.getDate() - 1);
	const vorabend = tagSchluessel(samstag);
	const blatt = wochenordnungPdf([
		[vorabend, ['17.00', 'Rosenkranzgebet'], ['19.00', 'Vorabendgottesdienst']],
		[sonntag(3), ['10.00', 'Familiengottesdienst']]
	]);
	const seite = 'https://pfarre.example/gottesdienst';
	welt.env.WOCHENORDNUNG = seite;
	const echt = globalThis.fetch;
	globalThis.fetch = async (wohin, init) =>
		String(wohin) === seite
			? new Response('<a href="/dl/neu/02_pdf">Download Wochenordnung KW 2</a>')
			: String(wohin) === 'https://pfarre.example/dl/neu/02_pdf'
				? new Response(blatt, { headers: { 'content-type': 'application/pdf' } })
				: echt(wohin, init);
	const gottesdienste = async () =>
		(
			await db
				.prepare(
					"SELECT json ->> '$.start' AS start FROM saetze WHERE sammlung = 'termine' AND geloescht = 0 AND json ->> '$.gottesdienst' = 1 AND json ->> '$.start' >= ?1 AND json ->> '$.start' < ?2 ORDER BY 1"
				)
				.bind(vorabend, `${sonntag(3)}T99`)
				.all<{ start: string }>()
		).results.map((t) => t.start);
	try {
		await m.reload();
		await m.getByRole('button', { name: 'Neue Wochenordnung ansehen' }).click({ timeout: 20_000 });
		const d = m.getByRole('dialog', { name: 'Gottesdienste übernehmen' });
		await expect(d.getByRole('checkbox', { name: /^Vorabendgottesdienst/ })).toBeChecked({
			timeout: 20_000
		});
		await expect(d.getByRole('checkbox', { name: /^Rosenkranz/ })).not.toBeChecked();
		await expect(d.getByText('bisher 9:30')).toBeVisible();
		await hellUndDunkel(m, async (modus) => {
			await m.getByRole('button', { name: 'Neu', exact: true }).first().click({ timeout: 20_000 });
			await m.getByText('Gottesdienste übernehmen').first().click();
			await expect(d.getByText('bisher 9:30')).toBeVisible({ timeout: 20_000 });
			await ohneVerstoss(m, `Wochenordnung ${modus}`);
		});
		await m.reload();
		await m.getByRole('button', { name: 'Neu', exact: true }).first().click({ timeout: 20_000 });
		await m.getByText('Gottesdienste übernehmen').first().click();
		await d.getByRole('button', { name: '2 eintragen' }).click({ timeout: 20_000 });
		await expect.poll(gottesdienste).toEqual([`${vorabend}T19:00`, `${sonntag(3)}T10:00`]);
		await expect(m.getByText('2 Gottesdienste eingetragen.')).toBeVisible();

		// Der Admin sieht beides als eingetragen und nimmt das Rosenkranzgebet dazu.
		await a.reload();
		await a.getByRole('button', { name: 'Neue Wochenordnung ansehen' }).click({ timeout: 20_000 });
		const e = a.getByRole('dialog', { name: 'Gottesdienste übernehmen' });
		await expect(e.getByText('eingetragen', { exact: true })).toHaveCount(2, { timeout: 20_000 });
		await e.getByRole('checkbox', { name: /^Rosenkranz/ }).check();
		await e.getByRole('button', { name: '1 eintragen' }).click();
		await expect.poll(gottesdienste, { timeout: 20_000 }).toHaveLength(3);
		// Kein Name aus dem Blatt kommt am Server an.
		expect((await zahl(db, 'Anna Muster')) + (await zahl(db, 'Erna Beispiel'))).toBe(0);
	} finally {
		globalThis.fetch = echt;
	}

	// Beim Admin sind danach alle drei da, der Kalender ist heil.
	await a.reload();
	await expect(demnaechst(a).getByRole('button', { name: /^Hochzeit/ })).toHaveCount(2, {
		timeout: 20_000
	});
	await expect(demnaechst(a).getByRole('button', { name: /^Pfarrgottesdienst/ })).not.toHaveCount(
		0
	);
	expect(await extraTermine()).toBe(3);

	// Die Familie meldet Ida dafür, die Verantwortliche sieht es.
	await c.goto('/minis');
	await c
		.getByText(/Gesucht \([1-9]\)/)
		.first()
		.click({ timeout: 20_000 });
	await c
		.getByRole('button', { name: /^Ich kann/ })
		.first()
		.click();
	await expect(c.getByText('wartet auf Bestätigung').first()).toBeVisible();
	expect(await zeilen('extraMeldungen')).toBe(1);
	await m.reload();
	await expect(m.getByText(/Ida/).first()).toBeVisible({ timeout: 20_000 });

	// Ohne Verbindung steht nie „nicht eingeteilt“ da.
	await c.route('**/api/minis', (r) => r.abort());
	await c.reload();
	await expect(c.getByText('Minis-Dienstplan gerade nicht erreichbar').first()).toBeVisible({
		timeout: 20_000
	});
	await c.unroute('**/api/minis');
	await c.getByRole('button', { name: 'Noch einmal versuchen' }).first().click();
	await expect(c.getByText('Minis-Dienstplan gerade nicht erreichbar')).toHaveCount(0);
	// Kein Kind steht bei den Inhalten.
	expect(await zahl(db, 'Ida')).toBe(0);
});

/** Wie das Blatt der Pfarre aufgebaut, mit erfundenen Namen. `tage`: Datum, dann je Termin Uhrzeit und Art. */
function wochenordnungPdf(tage: [string, ...[string, string][]][]): ArrayBuffer {
	const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
	const d = (tag: string) => new Date(`${tag}T12:00`);
	const monat = (tag: string) => d(tag).toLocaleDateString('de-AT', { month: 'long' });
	const [erster, letzter] = [tage[0][0], tage.at(-1)![0]];
	const text = (x: number, y: number, groesse: number, t: string) =>
		void pdf.setFontSize(groesse).text(t, x, y);
	const kopf = (tag: string) => `${tag.slice(8)}. ${monat(tag)} ${tag.slice(0, 4)}`;
	text(28, 60, 14, `2.Woche: ${kopf(erster)} - ${kopf(letzter)}`);
	let y = 100;
	for (const [tag, ...termine] of tage) {
		text(39, y, 11, d(tag).toLocaleDateString('de-AT', { weekday: 'long' }));
		text(34, y + 15, 11, `${tag.slice(8)}. ${monat(tag).slice(0, 3)}. ${tag.slice(0, 4)}`);
		for (const [uhr, art] of termine) {
			text(115, y + 8, 17, uhr);
			text(165, y + 8, 17, art);
			text(400, y + 8, 10, '(Wtgdl. Erna Beispiel)');
			text(132, y + 24, 11, 'Fam. Muster f. + Oma Anna Muster');
			y += 40;
		}
		y += 40;
	}
	return pdf.output('arraybuffer');
}

test('Echter Betrieb: Als Elternteil ansehen zeigt die App wie Eltern und ändert nichts', async ({
	welt
}) => {
	test.setTimeout(240_000);
	const a = (await welt.geraet(0)).page;
	const { db } = welt;
	await a.clock.setFixedTime(new Date());
	await erstenAdminAusfuellen(a, welt, 'e');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	const tag = new Date(Date.now() + 9 * 86_400_000).toISOString().slice(0, 10);
	await db.batch([
		...['Bären', 'Wölfe'].map((name, i) =>
			db
				.prepare(
					"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES (?1, 'betrieb', ?2, '', 1)"
				)
				.bind(`g-${i}`, name)
		),
		db
			.prepare(
				"INSERT OR REPLACE INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES ('betrieb', 'aktionen', 'a-see', ?1, 0, 1, 0)"
			)
			.bind(
				JSON.stringify({
					id: 'a-see',
					titel: 'Ausflug zum See',
					kurz: '',
					beschreibung: 'Nur ein Versuch.',
					art: 'ausflug',
					motiv: 'wandern',
					beginn: `${tag}T09:00`,
					ende: `${tag}T16:00`,
					ort: 'Badesee',
					fuer: '',
					kosten: '',
					plaetze: 20,
					angemeldet: 0,
					anmeldeschluss: '2099-01-05',
					ausgeschrieben: '2026-12-01',
					ablauf: [],
					mitbringen: []
				})
			)
	]);
	const stand = async () =>
		JSON.stringify(
			await Promise.all(
				['saetze', 'kinder', 'kind_konten', 'rollen', 'post', 'aktion_anmeldungen'].map(
					async (t) => (await db.prepare(`SELECT * FROM ${t}`).all()).results
				)
			)
		);

	await a.goto('/leitung/aktionen');
	await expect(a.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
	const vorher = await stand();
	await a.getByRole('button', { name: /^Profil/ }).click();
	const punkt = { name: 'Als Elternteil ansehen' };
	await a.getByRole('button', punkt).or(a.getByRole('menuitem', punkt)).click();
	const wahl = a.getByRole('dialog', { name: 'Als Elternteil ansehen' });
	await wahl.getByText('Bären').click();
	await ohneVerstoss(a, 'Gruppenwahl');
	await wahl.getByRole('button', { name: 'Ansehen' }).click();

	// Der Streifen bleibt auf jeder Seite stehen, vom eigenen Konto ist nichts da.
	const streifen = a.getByRole('region', { name: 'Elternansicht' });
	await expect(streifen).toContainText('Bären', { timeout: 20_000 });
	await expect(a.getByRole('main').getByText('Konto & Sicherheit')).toHaveCount(0);
	await hellUndDunkel(a, async (modus) => {
		await expect(streifen).toBeVisible({ timeout: 20_000 });
		await ohneVerstoss(a, `Elternansicht ${modus}`);
	});
	expect(
		await a.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		)
	).toBeLessThanOrEqual(0);
	await a.goto('/konto');
	await expect(streifen).toBeVisible({ timeout: 20_000 });
	await expect(a.getByText('chef@example.org')).toHaveCount(0);
	await a.goto('/leitung/verwaltung');
	await expect(streifen).toBeVisible({ timeout: 20_000 });
	await expect(a.getByRole('main').getByText('Wölfe')).toHaveCount(0);

	// Anmelden kann man hier niemanden, und der Grund steht da.
	await a.goto('/aktionen/a-see');
	await expect(a.getByRole('heading', { level: 1 })).toHaveText('Ausflug zum See', {
		timeout: 20_000
	});
	await a.getByRole('button', { name: 'Beispielkind anmelden', exact: true }).click();
	const frage = a.getByRole('dialog', { name: 'Beispielkind anmelden?' });
	await frage.getByRole('button', { name: /[Aa]nmelden/ }).click();
	await expect(a.getByText(/In der Elternansicht kannst du nur schauen/).first()).toBeVisible();
	if (await frage.isVisible()) await a.keyboard.press('Escape');

	// Andere Gruppe, dann zurück auf die Seite von vorher.
	await streifen.getByRole('button', { name: 'Andere Gruppe' }).click();
	const andere = a.getByRole('dialog', { name: 'Andere Gruppe' });
	await andere.getByText('Wölfe').click();
	await andere.getByRole('button', { name: 'Ansehen' }).click();
	await expect(streifen).toContainText('Wölfe', { timeout: 20_000 });
	await streifen.getByRole('button', { name: 'Beenden' }).click();
	await expect(a).toHaveURL(/\/leitung\/aktionen$/);
	await expect(streifen).toHaveCount(0);
	await expect(
		a.getByRole('main').getByText('Ausflug zum See').filter({ visible: true }).first()
	).toBeVisible({
		timeout: 20_000
	});

	// Von der Aktion aus geht es gleich auf dieselbe Seite.
	await a.goto('/aktionen/a-see');
	await a.getByRole('button', { name: 'So sehen es Eltern' }).click({ timeout: 20_000 });
	await a.getByRole('dialog').getByRole('button', { name: 'Ansehen' }).click();
	await expect(streifen).toBeVisible({ timeout: 20_000 });
	await expect(a).toHaveURL(/\/aktionen\/a-see$/);
	await streifen.getByRole('button', { name: 'Beenden' }).click();
	await expect(streifen).toHaveCount(0);
	expect(await stand()).toBe(vorher);
});

test('Echter Betrieb: Stammblatt mit Erlaubnissen, Abholung und Hinweis', async ({
	welt
}, info) => {
	test.setTimeout(240_000);
	const a = (await welt.geraet(0)).page;
	const { db } = welt;
	await erstenAdminAusfuellen(a, welt, 'b');
	await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
	await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
		timeout: 30_000
	});
	await starkMachen(welt);
	await db.batch([
		db.prepare(
			`INSERT INTO gruppen (id, raum, name, symbol, alter_von, alter_bis) VALUES
			('g-1', 'betrieb', 'Seesterne', '🦔', 6, 12)`
		),
		db.prepare(
			`INSERT INTO kinder (id, raum, vorname, nachname, geburtsdatum, tshirt, erstellt) VALUES
			('ida', 'betrieb', 'Ida', 'Echt', '2018-01-01', '128', 0), ('max', 'betrieb', 'Max', 'Echt', NULL, '', 0)`
		),
		db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('ida', 'g-1'), ('max', 'g-1')"),
		// Der Admin ist zugleich Elternteil von Ida.
		db.prepare(
			"INSERT INTO kind_konten (kind, zugang, art, erstellt) SELECT 'ida', id, 'eltern', 0 FROM zugaenge WHERE email = 'chef@example.org'"
		)
	]);

	// Die Familie trägt Erlaubnisse und Abholung in einem Dialog ein.
	await a.goto('/konto/kinder');
	await a.getByRole('button', { name: /^Erlaubnisse, Abholung/ }).click({ timeout: 20_000 });
	const dialog = a.getByRole('dialog', { name: 'Erlaubnisse und Abholung von Ida' });
	await dialog.getByRole('radiogroup', { name: 'Schwimmen' }).getByText('Ja').click();
	await dialog.getByRole('button', { name: 'Person hinzufügen' }).click();
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(dialog.getByText('Bitte gib einen Namen an.')).toBeVisible();
	await dialog.getByLabel('Name').fill('Oma Test');
	await dialog.getByLabel('Beziehung').fill('Oma');
	await dialog.getByLabel('Telefon').fill('+43 660 000');
	await ohneVerstoss(a, 'Erlaubnisse und Abholung');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(a.getByRole('button', { name: /^Erlaubnisse, Abholung.*Ausgefüllt/ })).toBeVisible();

	// Von der Liste zum Stammblatt. Die Namen kommen erst beim Aufklappen.
	await a.goto('/leitung/gruppe?gruppe=g-1#kinder');
	await a.getByRole('link', { name: 'Ida Echt' }).click({ timeout: 20_000 });
	await expect(a).toHaveURL(/\/leitung\/gruppe\/ida/);
	await expect(a.getByRole('heading', { name: 'Ida Echt' })).toBeVisible();
	await expect(a.getByText('Oma Test (Oma)')).toHaveCount(0);
	await a.getByText('1 Person', { exact: true }).click();
	await expect(a.getByText('Oma Test (Oma)')).toBeVisible();
	if (info.project.name === 'handy') await a.locator('#hinweis > summary').click();
	await a.getByRole('button', { name: 'Hinweis bearbeiten' }).click();
	await a.getByRole('dialog').getByLabel('Hinweis').fill('Hat am Anfang Heimweh.');
	await a.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
	await expect(a.getByText('Hat am Anfang Heimweh.')).toBeVisible();
	await hellUndDunkel(a, async (modus) => {
		await expect(a.getByRole('heading', { name: 'Ida Echt' })).toBeVisible();
		await ohneVerstoss(a, `Stammblatt ${modus}`);
		expect(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	});

	// Ohne verbundene Eltern trägt die Leitung ein, was auf dem Zettel steht.
	await a.goto('/leitung/gruppe/max');
	await expect(a.getByRole('heading', { name: 'Max Echt' })).toBeVisible({ timeout: 20_000 });
	if (info.project.name === 'handy') await a.locator('#erlaubnisse > summary').click();
	await a.getByRole('button', { name: 'Vom Zettel eintragen' }).click();
	await a.getByRole('radiogroup', { name: 'Mit dem Rad' }).getByText('Nein').click();
	await a.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
	await expect(a.getByRole('button', { name: /^Rad ?: nein/ })).toBeVisible();
	await a.getByRole('button', { name: 'Verwalten', exact: true }).click();
	await expect(a.getByRole('dialog', { name: 'Max Echt' })).toBeVisible();
});

test('Google verknüpfen, damit einloggen, abbrechen und wieder lösen', async ({ welt }) => {
	test.setTimeout(180_000);
	Object.assign(welt.env, { GOOGLE_GEHEIMNIS: 'g', GITHUB_GEHEIMNIS: 'g' });
	// Googles Seite und Googles Server sind nachgestellt, unser Ablauf dazwischen ist echt.
	let nonce = '';
	let abbrechen = false;
	const echt = globalThis.fetch;
	globalThis.fetch = async (wohin, init) => {
		if (String(wohin) !== 'https://oauth2.googleapis.com/token') return echt(wohin, init);
		const inhalt = {
			iss: 'https://accounts.google.com',
			aud: welt.env.GOOGLE_ID,
			exp: Math.floor(Date.now() / 1000) + 3600,
			nonce,
			sub: '4711'
		};
		return Response.json({ id_token: `x.${btoa(JSON.stringify(inhalt))}.x` });
	};
	const google = (p: Page) =>
		p.route('https://accounts.google.com/**', async (route) => {
			const q = new URL(route.request().url()).searchParams;
			nonce = q.get('nonce')!;
			const zurueck = new URL(q.get('redirect_uri')!);
			zurueck.search = new URLSearchParams({
				state: q.get('state')!,
				...(abbrechen ? { error: 'access_denied' } : { code: 'einmal' })
			}).toString();
			await route.fulfill({
				contentType: 'text/html; charset=utf-8',
				body: `<h1>Google</h1><a href="${zurueck.href.replace(/&/g, '&amp;')}">Weiter</a>`
			});
		});
	try {
		const a = (await welt.geraet(0)).page;
		await google(a);
		await erstenAdminAusfuellen(a, welt, 'g');
		await a.getByRole('button', { name: 'Admin-Konto anlegen' }).click();
		await expect(a.getByRole('heading', { name: 'Fast geschafft!' })).toBeVisible({
			timeout: 30_000
		});
		await a.goto('/konto');
		const verknuepfen = a.getByRole('button', { name: 'Google verknüpfen' });
		await expect(verknuepfen).toBeVisible({ timeout: 20_000 });
		await hellUndDunkel(a, async (modus) => {
			await expect(verknuepfen).toBeVisible({ timeout: 20_000 });
			await ohneVerstoss(a, `Konto ${modus}`);
		});
		const zuGoogle = async () => {
			await verknuepfen.click();
			await a.getByLabel('Dein Passwort').fill(PASSWORT);
			await a.getByRole('button', { name: 'Weiter zu Google' }).click();
			await a.getByRole('link', { name: 'Weiter' }).click({ timeout: 30_000 });
		};
		abbrechen = true;
		await zuGoogle();
		await expect(a.getByText('Abgebrochen. Du kannst es')).toBeVisible({ timeout: 20_000 });
		abbrechen = false;
		await zuGoogle();
		await expect(a.getByText('Google ist verknüpft.')).toBeVisible({ timeout: 20_000 });
		expect(new URL(a.url()).search).toBe('');
		const loesen = a.getByRole('button', { name: 'Google lösen' });
		await expect(loesen).toBeVisible();

		// Ein anderes Gerät kommt damit ohne Passwort hinein, aber ohne Leitungsrechte.
		const b = (await welt.geraet(1)).page;
		await google(b);
		await b.goto('/einloggen');
		const mitGoogle = b.getByRole('button', { name: 'Mit Google einloggen' });
		await expect(mitGoogle).toBeVisible({ timeout: 20_000 });
		await hellUndDunkel(b, async (modus) => {
			await expect(mitGoogle).toBeVisible({ timeout: 20_000 });
			await ohneVerstoss(b, `Einloggen ${modus}`);
		});
		await mitGoogle.click();
		await b.getByRole('link', { name: 'Weiter' }).click({ timeout: 30_000 });
		await expect(b.getByRole('button', { name: 'Google lösen' })).toHaveCount(0);
		await b.waitForURL((u) => u.pathname === '/', { timeout: 30_000 });
		expect(
			await welt.db.prepare('SELECT count(*) AS n FROM sitzungen WHERE stark = 0').first('n')
		).toBe(2);

		await loesen.click();
		await a.getByLabel('Dein Passwort').fill(PASSWORT);
		await a.getByRole('dialog').getByRole('button', { name: 'Lösen' }).click();
		await expect(verknuepfen).toBeVisible({ timeout: 30_000 });
		expect(await welt.db.prepare('SELECT count(*) AS n FROM anbieter_konten').first('n')).toBe(0);
		expect(await welt.db.prepare('SELECT count(*) AS n FROM sitzungen').first('n')).toBe(1);
	} finally {
		globalThis.fetch = echt;
	}
});
