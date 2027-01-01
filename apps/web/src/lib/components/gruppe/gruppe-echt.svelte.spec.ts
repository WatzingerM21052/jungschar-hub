import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import { server } from '#lib/testraum/abgleich.svelte.ts';
import { wechselSetzen } from '#lib/echt/wechsel.svelte.ts';
import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';
import { GL_RECHTE, type GlRecht } from '#lib/verwaltung/modell.ts';
import GruppeEcht from './GruppeEcht.svelte';
import KinderAmServer from './KinderAmServer.svelte';

vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/leitung/gruppe#abzeichen'), route: { id: null } }
}));

/* „Gruppe“ für echte Konten (Entscheidung 0018): Kinder, Anwesenheit und Abzeichen vom Server. */
const kind = (id: string, mehr = {}) => ({
	id,
	vorname: id,
	nachname: 'Test',
	rufname: '',
	geburtsdatum: null,
	status: 'aktiv',
	stand: 1,
	gruppen: ['g'],
	karte: false,
	fotos: { gilt: false, zaehlt: ['eltern'], seiten: {} },
	familie: false,
	leitung: true,
	eltern: 0,
	...mehr
});
let rufe: string[];
let gesendet: object[];
let gruppen: object[];
let kinder: object[];
let entzogen: GlRecht[];
let wechsel: object[];
beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	rufe = [];
	entzogen = [];
	wechsel = [];
	gruppen = [
		{ id: 'g', name: 'Bären', symbol: '', stand: 1, leitung: true },
		{ id: 'fremd', name: 'Fremde', symbol: '', stand: 1, leitung: false }
	];
	kinder = [kind('Ida'), kind('Max')];
	const antwort: Record<string, () => object> = {
		'/api/kinder': () => ({ gruppen, kinder, weiter: null }),
		'/api/konto': () => ({
			stark: true,
			rollen: [{ art: 'gl' }],
			entzogen,
			kinder: [],
			anfragen: []
		}),
		'/api/wechsel': () => ({
			gruppen: [
				{ id: 'g', name: 'Bären', symbol: '', alterVon: 6, alterBis: 9 },
				{ id: 'fremd', name: 'Fremde', symbol: '', alterVon: 10, alterBis: 99 }
			],
			wechsel
		}),
		'/api/anwesenheit/stunden': () => ({ stunden: [] }),
		'/api/post/empfaenger': () => ({ familien: 2, ohneKonto: 0 }),
		'/api/abzeichen/liste': () => ({
			katalog: [{ id: 'lager', titel: 'Lager', wofuer: 'Auf Lager dabei' }],
			vergaben: [{ kind: 'Max', id: 'lager', datum: '2026-08-01' }]
		})
	};
	gesendet = [];
	vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
		if (init?.body) gesendet.push(JSON.parse(String(init.body)));
		const pfad = new URL(url, location.href).pathname;
		rufe.push(pfad);
		return Response.json(antwort[pfad]?.() ?? {});
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	wechselSetzen(null);
	geraet.echt = false;
	kontoStand.wert = undefined;
	server.status = 'aus';
	demoZuruecksetzen();
});
const stunden = () => rufe.filter((r) => r === '/api/anwesenheit/stunden').length;

it('lädt die Gruppe einmal, auch wenn der Abgleich nebenher speichert', async () => {
	await render(GruppeEcht);
	await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Gruppe Bären');
	await page.getByRole('button', { name: 'Lager', exact: true }).first().click();
	await page.getByRole('button', { name: 'Alle, die es noch nicht haben' }).click();
	await expect.element(page.getByRole('button', { name: 'An 1 Kind vergeben' })).toBeEnabled();
	server.status = 'speichert';
	server.status = 'gespeichert';
	await new Promise((r) => setTimeout(r, 150));
	await expect.element(page.getByRole('button', { name: 'An 1 Kind vergeben' })).toBeEnabled();
	expect(stunden()).toBe(1);
});

it('eine Gruppenleitung sieht nur eigene Gruppen und nichts zum Verwalten', async () => {
	await render(GruppeEcht);
	await expect.element(page.getByRole('button', { name: 'Kind anlegen' })).toBeVisible();
	expect(page.getByText('Fremde').elements()).toHaveLength(0);
	for (const name of ['Neue Gruppe', 'Neues Abzeichen'])
		expect(page.getByRole('button', { name }).elements()).toHaveLength(0);
	// Aus jedem Teil: Der Dialog ist wirklich zu sehen.
	await page.getByRole('button', { name: 'Kind anlegen' }).click();
	await expect.element(page.getByRole('dialog').getByLabelText('Vorname')).toBeVisible();
	await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
	await page.getByRole('button', { name: '1 Abzeichen: Max' }).click();
	await expect.element(page.getByRole('button', { name: /^Abnehmen: Lager/ })).toBeVisible();
	expect(page.getByRole('button', { name: /Abzeichen: Ida/ }).elements()).toHaveLength(0);
});

it('ohne Gruppe steht da, woran es liegt', async () => {
	gruppen = [];
	kinder = [];
	await render(GruppeEcht);
	await expect.element(page.getByText(/Hier siehst du die Gruppen, die du leitest/)).toBeVisible();
	expect(stunden()).toBe(0);
});

it('eine Gruppe ohne Kinder: jeder Teil geht auf und rechnet nichts Falsches', async () => {
	kinder = [];
	await render(GruppeEcht);
	const teile = page.getByRole('radiogroup', { name: 'Teil der Gruppe' });
	for (const name of ['Überblick', 'Anwesenheit', 'Kinder (0)', 'Abzeichen']) {
		await teile.getByText(name).click();
		await expect.element(teile.getByRole('radio', { name })).toBeChecked();
		await new Promise((r) => setTimeout(r, 60));
		const text = document.body.innerText;
		expect(text, name).not.toMatch(/NaN|undefined|Infinity|0 von 0/);
	}
});

it('trägt die Foto-Zustimmung vom Zettel nur ein, solange kein Elternteil verbunden ist', async () => {
	kinder = [
		kind('Ida', {
			fotos: { gilt: false, zaehlt: ['eltern'], seiten: {}, aufPapier: true }
		}),
		kind('Max', { eltern: 1 })
	];
	const laden = vi.fn(async () => {});
	await render(KinderAmServer, {
		daten: { gruppen, kinder, weiter: null } as never,
		verwaltet: false,
		laden
	});
	await page.getByRole('button', { name: 'Verwalten: Max Test' }).click();
	await expect.element(page.getByRole('button', { name: 'Speichern' })).toBeVisible();
	expect(page.getByRole('button', { name: 'Foto-Zustimmung vom Zettel' }).query()).toBeNull();
	await page.getByRole('button', { name: 'Abbrechen' }).click();
	await page.getByRole('button', { name: 'Verwalten: Ida Test' }).click();
	await page.getByRole('button', { name: 'Foto-Zustimmung vom Zettel' }).click();
	await page.getByRole('switch').click();
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect.poll(() => gesendet.length).toBe(1);
	expect(gesendet[0]).toMatchObject({ id: 'Ida', zugestimmt: true, anmerkung: '' });
	await expect.poll(() => laden.mock.calls.length).toBe(1);
});

it('kommt jemand über die Suche, steht nur das gesuchte Kind da', async () => {
	const daten = { gruppen, kinder, weiter: null } as never;
	await render(KinderAmServer, { daten, verwaltet: false, laden: async () => {}, start: 'Max' });
	await expect.element(page.getByText('Max Test')).toBeVisible();
	expect(page.getByText('Ida Test').query()).toBeNull();
	await page.getByRole('searchbox', { name: 'Name suchen' }).fill('');
	await expect.element(page.getByText('Ida Test')).toBeVisible();
});

/* Entzogene Rechte (Entscheidung 0035): Ansehen bleibt, die Knöpfe fehlen. */
it('ohne alle Rechte sieht eine Gruppenleitung alles, kann aber nichts ändern', async () => {
	entzogen = GL_RECHTE.map((r) => r.recht);
	await render(GruppeEcht);
	const teile = page.getByRole('radiogroup', { name: 'Teil der Gruppe' });
	const gesperrt = page.getByText('Gerade nicht freigeschaltet');
	await expect.element(gesperrt).toBeVisible();
	await teile.getByText('Kinder (2)').click();
	await expect.element(page.getByText('Max Test')).toBeVisible();
	for (const name of [/^Kind anlegen/, /^Gruppe bearbeiten/, /^Verwalten/])
		expect(page.getByRole('button', { name }).elements()).toHaveLength(0);
	await page.getByRole('button', { name: '1 Abzeichen: Max' }).click();
	await expect.element(page.getByRole('dialog').getByText('Lager')).toBeVisible();
	expect(page.getByRole('button', { name: /^Abnehmen/ }).elements()).toHaveLength(0);
	await page.getByRole('dialog').getByRole('button', { name: 'Fertig' }).click();
	await teile.getByText('Infos').click();
	await expect.element(gesperrt).toBeVisible();
});

it('beim Verwalten ist nur fest, was fehlt', async () => {
	entzogen = ['stammblatt', 'herausnehmen'];
	gruppen = [
		{ id: 'g', name: 'Bären', symbol: '', stand: 1, leitung: true },
		{ id: 'h', name: 'Adler', symbol: '', stand: 1, leitung: true }
	];
	await render(GruppeEcht);
	await page.getByRole('radiogroup', { name: 'Teil der Gruppe' }).getByText('Kinder (2)').click();
	await page.getByRole('button', { name: 'Verwalten: Max Test' }).click();
	const dialog = page.getByRole('dialog');
	expect(dialog.getByLabelText('Vorname').elements()).toHaveLength(0);
	await expect.element(dialog.getByRole('button', { name: 'Speichern' })).toBeVisible();
	await expect.element(dialog.getByRole('checkbox', { name: 'Bären' })).toBeDisabled();
	await expect.element(dialog.getByRole('checkbox', { name: 'Adler' })).toBeEnabled();
	await expect.element(dialog.getByRole('link', { name: 'Eltern einladen' })).toBeVisible();
	expect(dialog.getByRole('button', { name: 'Nicht mehr dabei' }).elements()).toHaveLength(0);
});

it('lässt sich beim Verwalten nichts ändern, gibt es nur „Fertig“', async () => {
	entzogen = ['stammblatt', 'herausnehmen', 'wechsel'];
	await render(GruppeEcht);
	await page.getByRole('radiogroup', { name: 'Teil der Gruppe' }).getByText('Kinder (2)').click();
	await page.getByRole('button', { name: 'Verwalten: Max Test' }).click();
	const dialog = page.getByRole('dialog');
	expect(dialog.getByRole('button', { name: 'Speichern' }).elements()).toHaveLength(0);
	await dialog.getByRole('button', { name: 'Fertig' }).click();
	await expect.element(dialog).not.toBeInTheDocument();
});

const reiter = (name: string) =>
	page.getByRole('radiogroup', { name: 'Teil der Gruppe' }).getByText(name);

it('Jahreswechsel: zu alte Kinder vorschlagen, auch in eine Gruppe, die man nicht leitet', async () => {
	kinder = [kind('Ida', { geburtsdatum: '2010-01-01' }), kind('Max')];
	await render(GruppeEcht);
	await reiter('Jahreswechsel (1)').click();
	// Eine Bestätigung „Daten noch aktuell?“ speichert der Server nicht, also steht sie auch nicht da.
	expect(page.getByText('Daten noch aktuell?').elements()).toHaveLength(0);
	await expect.element(page.getByText('1 Kind ohne Geburtsdatum')).toBeVisible();
	await page.getByRole('button', { name: /^Wechsel vorschlagen/ }).click();
	await vi.waitFor(() => expect(gesendet).toContainEqual({ kind: 'Ida', von: 'g', nach: 'fremd' }));
	await page.getByRole('button', { name: /^Macht nicht weiter/ }).click();
	await expect.element(page.getByRole('dialog').getByLabelText('Vorname')).toHaveValue('Ida');
});

const kommt = {
	id: 'w1',
	kind: 'Eva',
	von: 'fremd',
	nach: 'g',
	am: 0,
	vonName: 'Gerda',
	vorname: 'Eva',
	nachname: 'Neu',
	alter: 8
};
it('kommt jemand dazu, erscheint der Reiter auch außerhalb vom Herbst', async () => {
	wechsel = [kommt];
	await render(GruppeEcht);
	await reiter('Jahreswechsel (1)').click();
	await expect.element(page.getByText('8 Jahre · aus Fremde · von Gerda')).toBeVisible();
	await page.getByRole('button', { name: 'Annehmen: Eva Neu' }).click();
	await vi.waitFor(() => {
		expect(rufe).toContain('/api/wechsel/annehmen');
		expect(gesendet).toContainEqual({ id: 'w1' });
	});
});

it('ohne das Recht „Gruppenwechsel“ sieht man nur zu', async () => {
	entzogen = ['wechsel'];
	wechsel = [kommt];
	kinder = [kind('Ida', { geburtsdatum: '2010-01-01' })];
	await render(GruppeEcht);
	await reiter('Jahreswechsel (2)').click();
	await expect.element(page.getByText('Eva Neu')).toBeVisible();
	for (const name of [/^Annehmen/, /^Ablehnen/, /^Wechsel vorschlagen/])
		expect(page.getByRole('button', { name }).elements()).toHaveLength(0);
});
