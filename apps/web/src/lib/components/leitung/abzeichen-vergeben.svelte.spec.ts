import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import type { Kind } from '#lib/verwaltung/modell.ts';
import AbzeichenVergeben from './AbzeichenVergeben.svelte';

/*
 * Paket 7c (Entwurf R4, User 4.12. „jede Größe passt“): Katalog mit Filter
 * und Abschnitt „In diesem Arbeitsjahr“, gewähltes Abzeichen am Handy als
 * Blatt, Schnellauswahl, Datum, Rückgängig. Ab 9 Abzeichen Suche, ab 40 A–Z,
 * nie mehr als 60 Kacheln bzw. Kinder auf einmal. Die Tests laufen schmal,
 * also in der Handy-Ansicht. Katrin leitet die Füchse, Stichtag 4.12.2026.
 */
const HEUTE = '2026-12-04';
const fuechse = () => demo.gruppen.find((g) => g.id === 'fuechse')!;
const kacheln = () => document.querySelectorAll('button.kachel');
const kachel = (name: string | RegExp) =>
	page.getByRole('button', { name, exact: typeof name === 'string' });
const dialogText = () => page.getByRole('dialog', { name: 'Abzeichen vergeben?' });
// Zeilenumbrüche im Markup zu einem Leerzeichen (toHaveTextContent hängt hier grundlos).
const text = (l: ReturnType<typeof dialogText>) =>
	(l.element().textContent ?? '').replace(/\s+/g, ' ');
const zeigen = () => render(AbzeichenVergeben, { gruppe: fuechse() });

function abzeichenDazu(anzahl: number) {
	for (let i = 0; i < anzahl; i++)
		demo.abzeichenKatalog.push({
			id: `test-${i}`,
			titel: `${String.fromCharCode(65 + (i % 26))}-Test ${i}`,
			farbe: 'petrol',
			wofuer: `Testabzeichen ${i}`,
			motiv: 'rallye'
		});
}
function kinderDazu(anzahl: number) {
	const vorlage = JSON.stringify(demo.kinder.find((k) => k.id === 'k-lena')!);
	for (let i = 0; i < anzahl; i++) {
		const kind = JSON.parse(vorlage) as Kind;
		demo.kinder.push({ ...kind, id: `k-viele-${i}`, vorname: `Kind${i}`, nachname: `Test${i}` });
	}
}

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(new Date(`${HEUTE}T10:00`));
	demoZuruecksetzen();
	anmelden('leitung');
});
afterEach(() => vi.useRealTimers());

describe('Abzeichen: Katalog', () => {
	it('dieses Arbeitsjahr oben, Filter mit Anzahl, Blatt erst nach dem Antippen', async () => {
		zeigen();
		const n = demo.abzeichenKatalog.filter((a) => !a.geloescht).length;
		await expect.element(page.getByRole('radio', { name: `Alle · ${n}` })).toBeChecked();
		await expect.element(page.getByText('In diesem Arbeitsjahr')).toBeVisible();
		expect(kacheln()).toHaveLength(n);
		// Rallye (26.9.2026) ist das einzige Abzeichen dieses Arbeitsjahres und steht zuerst.
		expect(kacheln()[0].textContent).toContain('Rallye');
		expect(page.getByRole('heading', { level: 2, name: 'Rallye' }).elements()).toHaveLength(0);

		await kachel('Rallye').click();
		await expect.element(page.getByRole('heading', { level: 2, name: 'Rallye' })).toBeVisible();
		await expect
			.element(page.getByText(/^3 von 9 Kindern haben es · zuletzt am 26\.09\.2026$/))
			.toBeVisible();
		await expect.element(page.getByRole('checkbox', { name: /^Lena/ })).toBeDisabled();
	});

	it('Filter „Noch nie vergeben“ zeigt nur, was in der Gruppe noch niemand hat', async () => {
		zeigen();
		await page.getByRole('radio', { name: /^Noch nie vergeben/ }).click();
		const haben = new Set(
			demo.kinder
				.filter((k) => k.gruppen.includes('fuechse'))
				.flatMap((k) => (demo.abzeichen[k.id] ?? []).map((a) => a.id))
		);
		const nie = demo.abzeichenKatalog.filter((a) => !a.geloescht && !haben.has(a.id));
		expect(kacheln()).toHaveLength(nie.length);
	});

	it('ohne Abzeichen im Katalog ein Leerzustand', async () => {
		for (const a of demo.abzeichenKatalog) a.geloescht = true;
		zeigen();
		await expect.element(page.getByText('Noch keine Abzeichen im Katalog')).toBeVisible();
	});
});

describe('Abzeichen: vergeben', () => {
	it('Kind wählen, bestätigen, mit dem gewählten Datum; Rückgängig nimmt es wieder ab', async () => {
		zeigen();
		await kachel(/^Martins/).click();
		await page.getByRole('checkbox', { name: /^Anna K/ }).click();
		await page.getByLabelText('Vergeben am').fill('2026-11-11');
		await page.getByRole('button', { name: 'An 1 Kind vergeben' }).click();
		await expect.element(dialogText()).toBeVisible();
		expect(text(dialogText())).toMatch(/am 11\.11\.2026 für 1 Kind/);
		await page.getByRole('button', { name: 'Ja, vergeben' }).click();
		const annaK = demo.kinder.find((k) => k.vorname === 'Anna' && k.nachname.startsWith('K'))!;
		expect(demo.abzeichen[annaK.id]).toContainEqual(
			expect.objectContaining({ id: 'martinsfest', datum: '2026-11-11' })
		);

		const meldung = meldungen.liste.at(-1)!;
		expect(meldung.text).toMatch(/an 1 Kind vergeben/);
		meldung.rueckgaengig!();
		expect(demo.abzeichen[annaK.id].some((a) => a.id === 'martinsfest')).toBe(false);
	});

	it('Datum in der Zukunft geht nicht', async () => {
		zeigen();
		await kachel(/^Martins/).click();
		await page.getByRole('checkbox', { name: /^Anna K/ }).click();
		await page.getByLabelText('Vergeben am').fill('2026-12-24');
		await expect.element(page.getByRole('button', { name: 'An 1 Kind vergeben' })).toBeDisabled();
	});

	it('Schnellauswahl: wer zuletzt da war, ohne die, die es schon haben', async () => {
		zeigen();
		await kachel('Rallye').click();
		const knopf = page.getByRole('button', { name: /^Wer am .* da war$/ });
		await knopf.click();
		const stunde = demo.termine
			.filter((t) => t.gruppe === 'fuechse' && t.id in demo.anwesenheit && t.start <= HEUTE)
			.sort((a, b) => b.start.localeCompare(a.start))[0];
		const erwartet = demo.anwesenheit[stunde.id].filter(
			(id) => !demo.abzeichen[id]?.some((a) => a.id === 'rallye')
		).length;
		await expect
			.element(page.getByRole('button', { name: new RegExp(`^An ${erwartet} Kind`) }))
			.toBeVisible();
	});
});

describe('Abzeichen: jede Größe passt', () => {
	it('130 Abzeichen: Suche, A–Z, höchstens 60 Kacheln und Blättern', async () => {
		abzeichenDazu(130);
		zeigen();
		await expect.element(page.getByRole('searchbox', { name: 'Abzeichen suchen' })).toBeVisible();
		const az = page.getByRole('navigation', { name: 'Abzeichen nach Anfangsbuchstabe' });
		await expect.element(az).toBeVisible();
		expect(kacheln().length).toBeLessThanOrEqual(60);
		await page.getByRole('radio', { name: /^Noch nie vergeben/ }).click();
		await az.getByRole('button', { name: 'C', exact: true }).click();
		expect(kacheln().length).toBeGreaterThan(0);
		for (const k of kacheln()) expect(k.textContent?.trim().startsWith('C')).toBe(true);
		await page.getByRole('searchbox', { name: 'Abzeichen suchen' }).fill('Test 129');
		expect(kacheln()).toHaveLength(1);
	});

	it('5 000 Kinder: Kindersuche, höchstens 60 auf einmal, „Alle“ gilt für alle Seiten', async () => {
		kinderDazu(5000);
		zeigen();
		await kachel(/^Martins/).click();
		await expect.element(page.getByRole('searchbox', { name: 'Kind suchen' })).toBeVisible();
		expect(page.getByRole('checkbox').elements().length).toBeLessThanOrEqual(60);
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('kind4711');
		expect(page.getByRole('checkbox').elements()).toHaveLength(1);
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('');
		await page.getByRole('button', { name: 'Alle, die es noch nicht haben' }).click();
		const ohne = demo.kinder.filter(
			(k) =>
				k.gruppen.includes('fuechse') && !demo.abzeichen[k.id]?.some((a) => a.id === 'martinsfest')
		).length;
		await expect
			.element(page.getByRole('button', { name: `An ${ohne} Kinder vergeben` }))
			.toBeVisible();
		await page.getByRole('button', { name: `An ${ohne} Kinder vergeben` }).click();
		// Im Dialog keine Namenswand: höchstens acht Namen, dann „und N weitere“.
		await expect.element(dialogText()).toBeVisible();
		expect(text(dialogText())).toMatch(new RegExp(`und ${ohne - 8} weitere`));
	});
});

/* Sammeltafel (User 6.12. wählbar): Kinder × Abzeichen, Tippen vergibt sofort. */
describe('Abzeichen: Sammeltafel', () => {
	afterEach(() => designsZuruecksetzen());
	const feld = (name: string) => page.getByRole('button', { name, exact: true });
	const hat = (kind: string, id: string) => (demo.abzeichen[kind] ?? []).some((a) => a.id === id);

	it('Feld vergibt mit heutigem Datum, nochmal nimmt zurück, beides mit Rückgängig', async () => {
		designSetzen('abzeichen', 'tafel');
		meldungen.liste = [];
		zeigen();
		const clara = demo.kinder.find((k) => k.vorname === 'Clara')!;
		const rallye = demo.abzeichenKatalog.find((a) => a.id === 'rallye')!;
		expect(hat(clara.id, rallye.id)).toBe(false);
		await feld('Clara: Rallye').click();
		await expect.element(feld('Clara: Rallye')).toHaveAttribute('aria-pressed', 'true');
		expect(demo.abzeichen[clara.id].find((a) => a.id === 'rallye')?.datum).toBe(HEUTE);
		expect(meldungen.liste.at(-1)?.text).toContain('an Clara vergeben');
		meldungen.liste.at(-1)?.rueckgaengig?.();
		expect(hat(clara.id, rallye.id)).toBe(false);
		await feld('Clara: Rallye').click();
		await feld('Clara: Rallye').click();
		expect(hat(clara.id, rallye.id)).toBe(false);
		expect(meldungen.liste.at(-1)?.text).toContain('zurückgenommen');
	});

	it('jede Größe passt: höchstens 8 Abzeichen und 60 Kinder auf einmal', async () => {
		designSetzen('abzeichen', 'tafel');
		abzeichenDazu(40);
		kinderDazu(80);
		zeigen();
		await expect.element(page.getByRole('table')).toBeVisible();
		expect(document.querySelectorAll('thead .abz-kopf').length).toBeLessThanOrEqual(8);
		expect(document.querySelectorAll('tbody tr').length).toBeLessThanOrEqual(60);
	});
});
