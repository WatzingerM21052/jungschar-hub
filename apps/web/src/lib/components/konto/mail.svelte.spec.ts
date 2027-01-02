import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import MailHinweis from '#lib/components/verwaltung/MailHinweis.svelte';
import EinladungMail from './EinladungMail.svelte';
import EmailBestaetigen from './EmailBestaetigen.svelte';
import PasswortLinkAnfordern from './PasswortLinkAnfordern.svelte';

/* E-Mails (Entscheidung 0057). */
let gesendet: [string, unknown][] = [];
let antwort: (pfad: string) => Response;
beforeEach(() => {
	gesendet = [];
	antwort = () => Response.json({ ok: true });
	vi.stubGlobal('fetch', async (url: string | URL | Request, init?: RequestInit) => {
		const pfad = new URL(String(url), location.href).pathname;
		if (init?.body) gesendet.push([pfad, JSON.parse(String(init.body))]);
		return antwort(pfad);
	});
});
afterEach(() => vi.unstubAllGlobals());

it('Passwort vergessen verrät nicht, ob es das Konto gibt', async () => {
	await render(PasswortLinkAnfordern);
	const knopf = page.getByRole('button', { name: 'Link schicken' });
	await knopf.click();
	await expect.element(page.getByText(/vollständige E-Mail-Adresse/)).toBeVisible();
	expect(gesendet).toEqual([]);
	await page.getByLabelText('E-Mail').fill('Anna@Example.org');
	await knopf.click();
	await expect.element(page.getByText('Schau in dein Postfach.')).toBeVisible();
	expect(gesendet).toEqual([['/api/mail/passwort', { email: 'anna@example.org' }]]);
});

it('bestätigt die Adresse mit dem Code und bleibt bei einem falschen offen', async () => {
	antwort = (p) =>
		p.endsWith('/bestaetigen')
			? Response.json({ fehler: 'code-falsch' }, { status: 401 })
			: Response.json({ ok: true });
	await render(EmailBestaetigen, { email: 'anna@example.org' });
	await page.getByRole('button', { name: 'E-Mail bestätigen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Code eingeben' });
	await dialog.getByLabelText('Code').fill('123456');
	await dialog.getByRole('button', { name: 'Bestätigen' }).click();
	await expect.element(dialog.getByText('Dieser Code stimmt nicht.')).toBeVisible();
});

it('übernimmt den Code aus dem Knopf in der E-Mail, bestätigt aber nicht von selbst', async () => {
	history.replaceState(null, '', '#code=012345');
	await render(EmailBestaetigen, { email: 'anna@example.org' });
	const dialog = page.getByRole('dialog', { name: 'Code eingeben' });
	await expect.element(dialog.getByLabelText('Code')).toHaveValue('012345');
	expect([location.hash, gesendet]).toEqual(['', []]);
	await dialog.getByRole('button', { name: 'Bestätigen' }).click();
	await vi.waitFor(() => expect(gesendet).toEqual([['/api/mail/bestaetigen', { code: '012345' }]]));
});

it('schickt die Einladung mit dem Schlüssel aus dem Link', async () => {
	await render(EinladungMail, { link: 'https://app.example/einladung#geheim' });
	await page.getByLabelText('Per E-Mail schicken').fill('neu@example.org');
	await page.getByRole('button', { name: 'Schicken' }).click();
	await vi.waitFor(() =>
		expect(gesendet).toEqual([
			['/api/mail/einladung', { code: 'geheim', email: 'neu@example.org' }]
		])
	);
});

it('der Hinweis für den Admin erscheint nur bei einer Störung', async () => {
	antwort = () => Response.json({ an: true, fehlerSeit: null });
	const still = await render(MailHinweis);
	await new Promise((r) => setTimeout(r, 100));
	expect(page.getByText(/gehen gerade nicht hinaus/).query()).toBeNull();
	await still.unmount();
	antwort = () => Response.json({ an: true, fehlerSeit: Date.UTC(2027, 0, 2, 12) });
	await render(MailHinweis);
	await expect.element(page.getByText(/Seit 2. Jänner/)).toBeVisible();
});
