import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { startAusgaben, startDienstwochen } from '#lib/demo/minis.ts';
import { alleGottesdienste, alleMinis } from '#lib/demo/minisAktionen.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import type { Ausgabe, Dienstwoche } from '#lib/minis/dienstwochen.ts';
import MinisKatalog from './MinisKatalog.svelte';

/*
 * Minis-Katalog (Rework P9c, Spez. §5): Regal mit der aktuellen Ausgabe,
 * Archiv der letzten 12 Monate, Heft mit Titelblatt und Wochen, Kompakt,
 * „Gehe zu“ und „Heute“. Stichtag fest: 15.11.2026 (in Ausgabe C).
 */
const SCHLUESSEL = 'jungschar-hub:minis-katalog-ansicht';
const HEUTE = '2026-11-15';

// Eine künftige Ausgabe D (4 Wochen ab 10.1.2027), um zwischen Ausgaben zu blättern.
const D: Ausgabe = { id: 'ausgabe-d', beginn: '2027-01-10', ende: '2027-02-06' };
const wochenD: Dienstwoche[] = ['2027-01-10', '2027-01-17', '2027-01-24', '2027-01-31'].map(
	(beginn) => ({ id: `dw-${beginn}`, beginn, minis: ['k-theo', 'k-marie'], veroeffentlicht: true })
);

function zeigen(extra: Record<string, unknown> = {}) {
	return render(MinisKatalog, {
		ausgaben: startAusgaben,
		wochen: startDienstwochen,
		gottesdienste: alleGottesdienste(),
		minis: alleMinis(),
		heute: HEUTE,
		...extra
	});
}
const titel = (name: string) => page.getByRole('heading', { level: 2, name, exact: true });
const tab = (name: RegExp) => page.getByRole('tab', { name });
const status = () => page.getByRole('status');

beforeEach(() => {
	demoZuruecksetzen();
	try {
		localStorage.removeItem(SCHLUESSEL);
	} catch {
		/* ohne Speicher */
	}
});
afterEach(() => {
	vi.restoreAllMocks();
});

describe('Regal und Heft', () => {
	it('die aktuelle Ausgabe ist offen, mit Titel, Zeitraum und Gruß', async () => {
		zeigen();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		await expect.element(tab(/Advent & Weihnachten/)).toHaveAttribute('aria-selected', 'true');
		await expect.element(page.getByText('11. Oktober – 9. Jänner · 13 Wochen')).toBeVisible();
		await expect
			.element(page.getByText('Probe für die Christmette: Sa., 19. Dez., 10 Uhr'))
			.toBeVisible();
		await expect.element(page.getByRole('tablist')).toBeVisible();
	});

	it('Wechsel per Klick und Pfeiltaste', async () => {
		zeigen({ ausgaben: [...startAusgaben, D], wochen: [...startDienstwochen, ...wochenD] });
		await tab(/Zeit im Jahreskreis/).click();
		await expect.element(titel('Zeit im Jahreskreis')).toBeVisible();
		await expect.element(tab(/Zeit im Jahreskreis/)).toHaveAttribute('aria-selected', 'true');
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		expect(document.activeElement?.textContent).toContain('Advent & Weihnachten');
		await userEvent.keyboard('{End}');
		await expect.element(titel('Zeit im Jahreskreis')).toBeVisible();
	});

	it('Archiv öffnen, ältere Ausgabe wählen, zurück zu aktuell', async () => {
		zeigen();
		await page.getByRole('button', { name: /^Archiv/ }).click();
		await expect.element(titel('Zeit im Jahreskreis')).toBeVisible();
		await tab(/Osterzeit/).click();
		await expect.element(titel('Osterzeit')).toBeVisible();
		// Der Rückweg steht über dem Regal, nicht am (bei 390 px abgeschnittenen) Ende.
		const zurueck = page.getByRole('button', { name: 'Zurück zu aktuell' }).element();
		const regal = page.getByRole('tablist').element();
		expect(regal.contains(zurueck)).toBe(false);
		expect(zurueck.compareDocumentPosition(regal) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
		await page.getByRole('button', { name: 'Zurück zu aktuell' }).click();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
	});

	it('Liturgisch Weiß als Gold mit Rand, nie Weiß auf Weiß (Ausgabe A)', async () => {
		zeigen();
		await page.getByRole('button', { name: /^Archiv/ }).click();
		await tab(/Osterzeit/).click();
		const blatt = document.querySelector<HTMLElement>('.titelblatt')!;
		// Creme-Gold-Verlauf, dunkle Schrift, Goldrand (Werte und Kontrast in tokens.css).
		const stil = blatt.getAttribute('style')!;
		expect(stil).toContain('--l-flaeche: var(--liturgie-weiss-hell)');
		expect(stil).toContain('--l-text: var(--liturgie-weiss-text)');
		expect(stil).toContain('--l-rand: var(--liturgie-weiss-rand)');
	});
});

describe('Gehe zu und Heute', () => {
	it('Treffer im Archiv, noch kein Plan, zu alt', async () => {
		zeigen();
		const feld = page.getByLabelText('Gehe zu');
		await feld.fill('2026-05-10');
		await expect.element(titel('Osterzeit')).toBeVisible();
		await feld.fill('2027-03-03');
		await expect.element(status()).toHaveTextContent('Für den 3. März gibt es noch keinen Plan.');
		await feld.fill('2025-01-01');
		await expect
			.element(status())
			.toHaveTextContent('Pläne älter als 12 Monate sind nicht mehr gespeichert.');
		// Die offene Ausgabe bleibt bei einem Fehlgriff, wie sie war.
		await expect.element(titel('Osterzeit')).toBeVisible();
	});

	it('„Heute“ kehrt zur aktuellen Ausgabe zurück, die laufende Woche ist markiert', async () => {
		zeigen();
		await page.getByRole('button', { name: /^Archiv/ }).click();
		await page.getByRole('button', { name: 'Heute' }).click();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		await expect.element(page.getByText(/· jetzt/)).toBeVisible();
	});
});

describe('Ansicht merken', () => {
	it('Kompakt wird gemerkt und beim nächsten Öffnen wieder gezeigt', async () => {
		const erste = await zeigen();
		await expect.element(page.getByRole('radio', { name: 'Ausführlich' })).toBeChecked();
		await page.getByRole('radio', { name: 'Kompakt' }).click();
		expect(localStorage.getItem(SCHLUESSEL)).toBe('kompakt');
		// Kompakt: Farbbänder statt Regal, die gewählte Ausgabe aufgeklappt.
		await expect
			.element(page.getByRole('button', { name: /Advent & Weihnachten/ }))
			.toHaveAttribute('aria-expanded', 'true');
		await erste.unmount();
		zeigen();
		await expect.element(page.getByRole('radio', { name: 'Kompakt' })).toBeChecked();
	});

	it('Kompakt: Zeit des Kirchenjahrs als Text, nicht nur als Farbe', async () => {
		zeigen();
		await page.getByRole('radio', { name: 'Kompakt' }).click();
		const kopf = page.getByRole('button', { name: /Advent & Weihnachten/ });
		await expect.element(kopf).toHaveAttribute('aria-expanded', 'true');
		// Im Band-Kopf sichtbar die leitende Zeit.
		await expect.element(kopf.getByText('Advent', { exact: true })).toBeVisible();
		// Jede einzeilige Woche nennt ihre Zeit zumindest für Vorleser.
		const wochen = [...document.querySelectorAll('.baender .woche')];
		expect(wochen.length).toBe(13);
		for (const w of wochen)
			expect(w.textContent).toMatch(/Zeit im Jahreskreis|Advent|Weihnachtszeit/);
		expect(wochen.at(-1)!.textContent).toContain('Weihnachtszeit');
	});

	it('ohne Speicher (wirft): Ausführlich, Umschalten geht trotzdem', async () => {
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new Error('gesperrt');
		});
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('gesperrt');
		});
		zeigen();
		await expect.element(page.getByRole('radio', { name: 'Ausführlich' })).toBeChecked();
		await page.getByRole('radio', { name: 'Kompakt' }).click();
		await expect.element(page.getByRole('radio', { name: 'Kompakt' })).toBeChecked();
	});
});

describe('Wochenzeilen', () => {
	it('eigene Woche markiert, mit zugänglichem Text', async () => {
		zeigen({ eigeneMinis: ['k-jonas'], eigeneText: 'eure Woche' });
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		const eigene = document.querySelectorAll('.woche.eigene');
		expect(eigene.length).toBeGreaterThan(0);
		expect(eigene[0].textContent).toContain('eure Woche');
	});

	it('Zeitname je Woche, Woche für alle, Feiertag mit ✦', async () => {
		zeigen();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		const zeilen = [...document.querySelectorAll('.woche')];
		expect(zeilen).toHaveLength(13);
		expect(zeilen[0].textContent).toContain('Zeit im Jahreskreis');
		expect(zeilen[7].textContent).toContain('Advent');
		expect(zeilen[11].textContent).toContain('Weihnachtszeit');
		const alle = zeilen.find((z) => z.textContent?.includes('Wir bitten ALLE Minis'));
		expect(alle).toBeDefined();
		const feiertag = zeilen.find((z) => z.textContent?.includes('✦'));
		expect(feiertag?.textContent).toMatch(/✦\s*Feiertag:\s*Allerheiligen/);
	});

	it('Hinweise je Woche als Pillen (Leitung)', async () => {
		const erste = startDienstwochen.find((w) => w.beginn === '2026-10-11')!;
		zeigen({ hinweise: { [erste.id]: ['zu-wenige'] } });
		await expect.element(page.getByText('Weniger als 5 Minis')).toBeVisible();
	});
});

describe('Lücke und leer', () => {
	it('ohne aktuelle Ausgabe: die jüngste Archiv-Ausgabe offen, mit Hinweis', async () => {
		zeigen({ heute: '2027-01-20' });
		await expect
			.element(page.getByText('Der nächste Plan ist noch nicht veröffentlicht.'))
			.toBeVisible();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
	});

	it('ganz ohne Ausgaben: leerer Zustand', async () => {
		zeigen({ ausgaben: [], wochen: [] });
		await expect.element(page.getByText('Noch kein Minis-Plan veröffentlicht.')).toBeVisible();
		expect(page.getByRole('tablist').elements()).toHaveLength(0);
	});
});

describe('Leitung', () => {
	it('⋯ → „Titel und Gruß ändern …“ ruft beschriften mit der Ausgabe auf', async () => {
		const beschriften = vi.fn();
		zeigen({ beschriften });
		await page.getByRole('button', { name: /^Weitere Aktionen/ }).click();
		// Direkt klicken: Ohne tokens.css (Abstände) liegt das Menü im Test teils außerhalb des Bilds.
		const eintrag = page.getByRole('button', { name: 'Titel und Gruß ändern …' });
		await expect.element(eintrag).toBeInTheDocument();
		(eintrag.element() as HTMLButtonElement).click();
		expect(beschriften).toHaveBeenCalledWith(startAusgaben[2]);
	});

	it('ohne beschriften kein ⋯', async () => {
		zeigen();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		expect(page.getByRole('button', { name: /^Weitere Aktionen/ }).elements()).toHaveLength(0);
	});

	it('Entwurf schraffiert im Regal, mit „Entwurf“', async () => {
		zeigen({
			entwurf: { beginn: D.beginn, ende: D.ende, titel: 'Mein Entwurf', wochen: wochenD }
		});
		await tab(/Entwurf/).click();
		await expect.element(titel('Mein Entwurf')).toBeVisible();
		expect(document.querySelector('.titelblatt.entwurf')).not.toBeNull();
	});
});
