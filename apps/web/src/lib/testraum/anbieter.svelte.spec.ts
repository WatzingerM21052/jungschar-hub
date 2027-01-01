import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import LoginFormular from '#lib/components/LoginFormular.svelte';
import AnbieterKonten from '#lib/components/konto/AnbieterKonten.svelte';
import { meldungen } from '#lib/meldung.svelte.ts';
import { richtigeAdresse } from './anbieter';

/* Google und GitHub (Entscheidung 0041): Rückkehr, Auswahl und Verknüpfen in der App. */
const GOOGLE = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=x';
let antworten: Record<string, [number, unknown]>;
let rufe: [string, unknown][];
const adresse = location.pathname;

beforeEach(() => {
	localStorage.clear();
	meldungen.liste.length = 0;
	rufe = [];
	antworten = {
		'/api/anbieter': [200, { moeglich: ['google', 'github'], verknuepft: [] }],
		'/api/konto': [
			200,
			{ email: 'eva@example.org', testkonto: false, passkeys: 0, faktor: { aktiv: false } }
		],
		'/api/konto/salz': [
			200,
			{
				salz: btoa('1234567890123456'),
				verfahren: { art: 'argon2id', speicherKiB: 64, runden: 1, parallel: 1 }
			}
		],
		'/api/anbieter/google/einloggen': [200, { adresse: GOOGLE }],
		'/api/anbieter/google/verknuepfen': [200, { adresse: GOOGLE }],
		'/api/anbieter/google/loesen': [200, { verknuepft: [] }]
	};
	vi.stubGlobal('fetch', async (wohin: string, init?: RequestInit) => {
		const pfad = new URL(wohin, location.href).pathname;
		rufe.push([pfad, init?.body ? JSON.parse(String(init.body)) : undefined]);
		const [status, d] = antworten[pfad] ?? [404, {}];
		return new Response(JSON.stringify(d), { status });
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	history.replaceState(history.state, '', adresse);
	localStorage.clear();
});
const zurueck = (ergebnis: string, anbieter = 'google') =>
	history.replaceState(history.state, '', `?anbieter=${anbieter}&ergebnis=${ergebnis}`);

describe('Einloggen', () => {
	const zeigen = async (mitAnbieter = true) => {
		const onfertig = vi.fn(async () => undefined);
		const oeffnen = vi.fn();
		await render(LoginFormular, { onfertig, oeffnen, mitAnbieter });
		return { onfertig, oeffnen };
	};

	it('ein Tipp führt zu Google, vorher erfährt Google nichts', async () => {
		const { oeffnen } = await zeigen();
		await page.getByRole('button', { name: 'Mit Google einloggen' }).click();
		await expect.poll(() => oeffnen.mock.calls).toEqual([[GOOGLE]]);
		expect(rufe.map(([p]) => p)).toEqual(['/api/anbieter', '/api/anbieter/google/einloggen']);
	});

	it('zurück und fertig: eingeloggt, die Adresse ist wieder sauber', async () => {
		zurueck('ok');
		const { onfertig } = await zeigen();
		await expect.poll(() => onfertig.mock.calls).toEqual([['eva@example.org']]);
		expect(location.search).toBe('');
	});

	it('mit zweitem Faktor geht es gleich beim Code weiter', async () => {
		zurueck('code');
		const { onfertig } = await zeigen();
		await expect.element(page.getByLabelText('Code aus deiner Code-App')).toBeVisible();
		expect(onfertig).not.toHaveBeenCalled();
	});

	it.each([
		['unbekannt', /noch nicht verknüpft/],
		['abgelaufen', /zu lange gedauert/],
		['abgebrochen', /Abgebrochen/],
		['fehler', /Google hat gerade nicht geantwortet/]
	])('%s: sagt, was los ist', async (ergebnis, text) => {
		zurueck(ergebnis);
		await zeigen();
		await expect.element(page.getByText(text)).toBeVisible();
		await expect.element(page.getByLabelText('Passwort')).toBeVisible();
	});

	it('Erfundenes in der Adresse bewirkt nichts', async () => {
		zurueck('<b>x</b>');
		const { onfertig } = await zeigen();
		await expect.element(page.getByRole('button', { name: 'Mit GitHub einloggen' })).toBeVisible();
		expect(onfertig).not.toHaveBeenCalled();
		expect(document.body.textContent).not.toContain('<b>');
	});

	it('nicht eingerichtet oder nicht gewünscht: keine Knöpfe', async () => {
		antworten['/api/anbieter'] = [200, { moeglich: [], verknuepft: [] }];
		await zeigen();
		await expect.poll(() => rufe.length).toBe(1);
		await expect.element(page.getByRole('button', { name: /Google/ })).not.toBeInTheDocument();
		await zeigen(false);
		expect(rufe).toHaveLength(1);
	});
});

describe('Im Konto', () => {
	const zeigen = async () => {
		const oeffnen = vi.fn();
		const fertig = vi.fn();
		await render(AnbieterKonten, { email: 'eva@example.org', oeffnen, fertig });
		return { oeffnen, fertig };
	};

	it('verknüpfen: zuerst bestätigen, dann weiter zu Google', async () => {
		const { oeffnen } = await zeigen();
		await page.getByRole('button', { name: 'Google verknüpfen' }).click();
		await page.getByRole('button', { name: 'Weiter zu Google' }).click();
		await expect.element(page.getByText('Bitte gib dein Passwort ein.')).toBeVisible();
		expect(oeffnen).not.toHaveBeenCalled();
		await page.getByLabelText('Dein Passwort').fill('geheim');
		await page.getByRole('button', { name: 'Weiter zu Google' }).click();
		await expect.poll(() => oeffnen.mock.calls).toEqual([[GOOGLE]]);
	});

	it('falsches Passwort bleibt im Dialog', async () => {
		antworten['/api/anbieter/google/verknuepfen'] = [401, { fehler: 'falsch' }];
		const { oeffnen } = await zeigen();
		await page.getByRole('button', { name: 'Google verknüpfen' }).click();
		await page.getByLabelText('Dein Passwort').fill('falsch');
		await page.getByRole('button', { name: 'Weiter zu Google' }).click();
		await expect.element(page.getByText('Dein Passwort stimmt nicht.')).toBeVisible();
		expect(oeffnen).not.toHaveBeenCalled();
	});

	it('lösen geht jederzeit', async () => {
		antworten['/api/anbieter'] = [
			200,
			{ moeglich: ['google'], verknuepft: [{ anbieter: 'google', erstellt: 1, verwendet: null }] }
		];
		const { fertig } = await zeigen();
		await page.getByRole('button', { name: 'Google lösen' }).click();
		await page.getByLabelText('Dein Passwort').fill('geheim');
		await page.getByRole('dialog').getByRole('button', { name: 'Lösen' }).click();
		await expect.element(page.getByRole('button', { name: 'Google verknüpfen' })).toBeVisible();
		expect(fertig).toHaveBeenCalledOnce();
	});

	it('meldet nach der Rückkehr, ob es geklappt hat', async () => {
		zurueck('ok', 'github');
		await zeigen();
		await expect.poll(() => meldungen.liste.at(-1)?.text).toBe('GitHub ist verknüpft.');
		zurueck('vergeben');
		await zeigen();
		await expect.element(page.getByText(/gehört schon zu einem anderen Konto/)).toBeVisible();
	});
});

it('öffnet nur die echten Seiten von Google und GitHub', () => {
	expect(richtigeAdresse('google', GOOGLE)).toBe(true);
	for (const falsch of ['https://accounts.google.com.boese.example/', 'javascript:alert(1)', null])
		expect(richtigeAdresse('google', falsch)).toBe(false);
	expect(richtigeAdresse('github', GOOGLE)).toBe(false);
});
