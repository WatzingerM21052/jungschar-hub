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
// Das ⋯ der Bedienzeile (P9c2, E-P9c2-3). Einträge direkt klicken: Ohne tokens.css
// (Abstände) liegt das Menü im Test teils außerhalb des Bilds.
const menueKnopf = () => page.getByRole('button', { name: /^Weitere Aktionen/ });
async function menueOeffnen() {
	await menueKnopf().click();
	await expect.element(page.getByRole('menu')).toBeInTheDocument();
}
const ansichtWahl = (name: 'Ausführlich' | 'Kompakt') =>
	page.getByRole('menuitemradio', { name, exact: true });
async function ansichtWaehlen(name: 'Ausführlich' | 'Kompakt') {
	await menueOeffnen();
	(ansichtWahl(name).element() as HTMLElement).click();
	await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
}
async function ansichtIst(name: 'Ausführlich' | 'Kompakt') {
	await menueOeffnen();
	await expect.element(ansichtWahl(name)).toHaveAttribute('aria-checked', 'true');
	await userEvent.keyboard('{Escape}');
}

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
		// P9c2 (E-P9c2-6): mit Jahr, weil 2027 nicht das laufende Jahr ist.
		await expect
			.element(status())
			.toHaveTextContent('Für den 3. März 2027 gibt es noch keinen Plan.');
		await feld.fill('2025-01-01');
		await expect
			.element(status())
			.toHaveTextContent('Pläne älter als 12 Monate sind nicht mehr gespeichert.');
		// Die offene Ausgabe bleibt bei einem Fehlgriff, wie sie war.
		await expect.element(titel('Osterzeit')).toBeVisible();
	});

	it('im laufenden Jahr ohne Jahreszahl', async () => {
		zeigen();
		await page.getByLabelText('Gehe zu').fill('2026-01-15');
		await expect
			.element(status())
			.toHaveTextContent('Für den 15. Jänner gibt es noch keinen Plan.');
	});

	it('Enter im Feld sucht dasselbe Datum erneut', async () => {
		zeigen();
		const feld = page.getByLabelText('Gehe zu');
		await feld.fill('2027-03-03');
		await expect.poll(() => status().element().textContent).toContain('3. März 2027');
		// Eine Ausgabe wählen leert die Meldung, das Feld behält den Tag.
		await tab(/Advent & Weihnachten/).click();
		await expect.poll(() => status().element().textContent).toBe('');
		await feld.click();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => status().element().textContent).toContain('3. März 2027');
	});

	it('„Heute“ leert das Feld, derselbe Tag lässt sich danach erneut wählen', async () => {
		zeigen();
		const feld = page.getByLabelText('Gehe zu');
		await feld.fill('2027-03-03');
		await expect.poll(() => status().element().textContent).toContain('3. März 2027');
		await page.getByRole('button', { name: 'Heute' }).click();
		await expect.poll(() => status().element().textContent).toBe('');
		expect((feld.element() as HTMLInputElement).value).toBe('');
		await feld.fill('2027-03-03');
		await expect.poll(() => status().element().textContent).toContain('3. März 2027');
	});

	it('„Heute“ kehrt zur aktuellen Ausgabe zurück, die laufende Woche ist markiert', async () => {
		zeigen();
		await page.getByRole('button', { name: /^Archiv/ }).click();
		await page.getByRole('button', { name: 'Heute' }).click();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		// D4: „jetzt“ als kleine Marke neben dem Zeitnamen.
		const jetzt = document.querySelector<HTMLElement>('.heft .woche.jetzt .jetzt-marke');
		expect(jetzt?.textContent?.trim()).toMatch(/jetzt$/);
		await expect.element(jetzt!).toBeVisible();
	});
});

describe('Ansicht merken', () => {
	it('Kompakt wird gemerkt und beim nächsten Öffnen wieder gezeigt', async () => {
		const erste = await zeigen();
		await ansichtIst('Ausführlich');
		await ansichtWaehlen('Kompakt');
		expect(localStorage.getItem(SCHLUESSEL)).toBe('kompakt');
		// Kompakt: Farbbänder statt Regal, die gewählte Ausgabe aufgeklappt.
		await expect
			.element(page.getByRole('button', { name: /^Advent & Weihnachten/ }))
			.toHaveAttribute('aria-expanded', 'true');
		await erste.unmount();
		zeigen();
		await ansichtIst('Kompakt');
	});

	it('Kompakt: das offene Band lässt sich wieder zuklappen und erneut öffnen', async () => {
		await zeigen();
		await ansichtWaehlen('Kompakt');
		const band = page.getByRole('button', { name: /^Advent & Weihnachten/ });
		await expect.element(band).toHaveAttribute('aria-expanded', 'true');
		await band.click();
		await expect.element(band).toHaveAttribute('aria-expanded', 'false');
		await band.click();
		await expect.element(band).toHaveAttribute('aria-expanded', 'true');
	});

	it('Kompakt: Zeit des Kirchenjahrs als Text, nicht nur als Farbe', async () => {
		zeigen();
		await ansichtWaehlen('Kompakt');
		const kopf = page.getByRole('button', { name: /^Advent & Weihnachten/ });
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
		await ansichtIst('Ausführlich');
		await ansichtWaehlen('Kompakt');
		await ansichtIst('Kompakt');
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

	it('Woche mit Zeitwechsel: geteilter Strich und „Advent → Weihnachtszeit“ (E-P9c2-1)', async () => {
		zeigen();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		const zeilen = [...document.querySelectorAll<HTMLElement>('.heft .woche')];
		// 20.–26.12.: So–Mi Advent (violett), Do–Sa Weihnachtszeit (gold).
		const christwoche = zeilen[10];
		// D4: Die Datumsmarke trägt das Datum (vorgelesen ausgeschrieben).
		expect(christwoche.querySelector('.datumsmarke')!.textContent).toContain(
			'20. bis 26. Dezember'
		);
		expect(christwoche.querySelector('.zeit')!.textContent).toContain('Advent → Weihnachtszeit');
		const teile = [...christwoche.querySelectorAll<HTMLElement>('.strich .teil')];
		expect(teile.map((t) => getComputedStyle(t).flexGrow)).toEqual(['4', '3']);
		expect(teile[0].getAttribute('style')).toContain('--liturgie-violett');
		expect(teile[1].getAttribute('style')).toContain('--liturgie-weiss');
		// D4: Eine reine Woche hat keinen Strich, die Marke trägt den Ton.
		expect(zeilen[0].querySelector('.strich')).toBeNull();
		expect(zeilen[0].querySelector('.zeit')!.textContent).not.toContain('→');
	});

	it('Zeitname immer klein neben der Datumsmarke, in jeder Zeile gleich (E-P9c2-2, D4)', async () => {
		zeigen();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		const links = new Set<number>();
		for (const w of document.querySelectorAll<HTMLElement>('.heft .woche')) {
			const marke = w.querySelector<HTMLElement>(':scope > .marke')!;
			const zeit = w.querySelector<HTMLElement>(':scope > .kopf > .zeit')!;
			expect(marke.compareDocumentPosition(zeit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
			expect(zeit.getBoundingClientRect().left).toBeGreaterThanOrEqual(
				marke.getBoundingClientRect().right - 1
			);
			links.add(Math.round(zeit.getBoundingClientRect().left));
		}
		expect(links.size).toBe(1);
	});

	it('WochenZeile mit Datumsmarke im Ton der Zeit, ausführlich und kompakt (D4)', async () => {
		zeigen();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		const toene = (sel: string) =>
			[...document.querySelectorAll<HTMLElement>(`${sel} .woche`)].map(
				(w) => w.querySelector<HTMLElement>('.datumsmarke')?.dataset.ton
			);
		const heft = toene('.heft');
		expect(heft).toHaveLength(13);
		// Erst Jahreskreis (grün), dann Advent (violett), zuletzt Weihnachtszeit (gold).
		expect(heft[0]).toBe('gruen');
		expect(heft[7]).toBe('violett');
		expect(heft[12]).toBe('weiss');
		// Kein Datumstext mehr neben der Marke.
		for (const kopf of document.querySelectorAll('.heft .woche .kopf'))
			expect(kopf.textContent).not.toMatch(/\d/);
		await ansichtWaehlen('Kompakt');
		await expect
			.element(page.getByRole('button', { name: /^Advent & Weihnachten/ }))
			.toHaveAttribute('aria-expanded', 'true');
		expect(toene('.baender')).toEqual(heft);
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
	it('⋯ der Bedienzeile → „Titel und Gruß ändern …“ ruft beschriften mit der Ausgabe auf', async () => {
		const beschriften = vi.fn();
		zeigen({ beschriften });
		await menueOeffnen();
		const eintrag = page.getByRole('menuitem', { name: 'Titel und Gruß ändern …' });
		await expect.element(eintrag).toBeInTheDocument();
		(eintrag.element() as HTMLButtonElement).click();
		expect(beschriften).toHaveBeenCalledWith(startAusgaben[2]);
		// Nur ein ⋯, keines mehr am Titelblatt (E-P9c2-3).
		expect(menueKnopf().elements()).toHaveLength(1);
		expect(document.querySelector('.titelblatt button')).toBeNull();
	});

	it('ohne beschriften: ⋯ mit Ansicht, ohne „Titel und Gruß ändern …“', async () => {
		zeigen();
		await menueOeffnen();
		await expect.element(ansichtWahl('Ausführlich')).toBeInTheDocument();
		expect(page.getByRole('menuitem', { name: 'Titel und Gruß ändern …' }).elements()).toHaveLength(
			0
		);
	});

	it('Entwurf gewählt: Drucken ja, „Titel und Gruß ändern …“ nein', async () => {
		zeigen({
			beschriften: vi.fn(),
			ondrucken: vi.fn(),
			entwurf: { beginn: D.beginn, ende: D.ende, titel: 'Mein Entwurf', wochen: wochenD }
		});
		await tab(/Entwurf/).click();
		await menueOeffnen();
		await expect
			.element(page.getByRole('menuitem', { name: 'Drucken oder als PDF' }))
			.toBeInTheDocument();
		expect(page.getByRole('menuitem', { name: 'Titel und Gruß ändern …' }).elements()).toHaveLength(
			0
		);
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

describe('Bedienzeile mit ⋯ (E-P9c2-3)', () => {
	it('Gehe zu, Heute und ⋯ in einer Zeile, kein eigener Umschalter mehr', async () => {
		zeigen({ ondrucken: vi.fn() });
		const feld = page.getByLabelText('Gehe zu').element();
		const heute = page.getByRole('button', { name: 'Heute' }).element();
		const mehr = menueKnopf().element();
		const mitte = (e: Element) => {
			const r = e.getBoundingClientRect();
			return r.top + r.height / 2;
		};
		expect(Math.abs(mitte(feld) - mitte(heute))).toBeLessThan(4);
		expect(Math.abs(mitte(heute) - mitte(mehr))).toBeLessThan(4);
		expect(page.getByRole('radio').elements()).toHaveLength(0);
		expect(page.getByRole('button', { name: 'Drucken oder als PDF' }).elements()).toHaveLength(0);
	});

	it('Menü: Abschnitt „Ansicht“ mit Auswahl, Trenner, „Drucken oder als PDF“', async () => {
		const ondrucken = vi.fn();
		zeigen({ ondrucken });
		await menueOeffnen();
		const menue = page.getByRole('menu');
		await expect.element(menue.getByRole('group', { name: 'Ansicht' })).toBeInTheDocument();
		await expect.element(ansichtWahl('Ausführlich')).toHaveAttribute('aria-checked', 'true');
		await expect.element(ansichtWahl('Kompakt')).toHaveAttribute('aria-checked', 'false');
		await expect.element(menue.getByRole('separator')).toBeInTheDocument();
		// Der Fokus steht auf der gewählten Ansicht, Pfeil runter geht weiter.
		expect(document.activeElement).toBe(ansichtWahl('Ausführlich').element());
		await userEvent.keyboard('{ArrowDown}');
		expect(document.activeElement).toBe(ansichtWahl('Kompakt').element());
		await userEvent.keyboard('{End}');
		const drucken = page.getByRole('menuitem', { name: 'Drucken oder als PDF' });
		expect(document.activeElement).toBe(drucken.element());
		(drucken.element() as HTMLElement).click();
		expect(ondrucken).toHaveBeenCalledOnce();
	});

	it('P9e: „Meine Dienste in den Kalender“ im Menü, wenn onkalender gesetzt ist', async () => {
		const onkalender = vi.fn();
		zeigen({ ondrucken: vi.fn(), onkalender });
		await menueOeffnen();
		const eintrag = page.getByRole('menuitem', { name: 'Meine Dienste in den Kalender' });
		(eintrag.element() as HTMLElement).click();
		expect(onkalender).toHaveBeenCalledOnce();
	});

	it('Pfeil hoch läuft um, Pos1 springt an den Anfang', async () => {
		zeigen({ ondrucken: vi.fn() });
		await menueOeffnen();
		await userEvent.keyboard('{ArrowUp}');
		expect(document.activeElement).toBe(
			page.getByRole('menuitem', { name: 'Drucken oder als PDF' }).element()
		);
		await userEvent.keyboard('{Home}');
		expect(document.activeElement).toBe(ansichtWahl('Ausführlich').element());
	});

	it('Tab verlässt das Menü und schließt es', async () => {
		zeigen({ ondrucken: vi.fn() });
		await menueOeffnen();
		await userEvent.keyboard('{End}');
		await userEvent.keyboard('{Tab}');
		await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
		expect(document.activeElement).not.toBe(document.body);
	});

	it('Esc schließt das Menü, der Fokus geht zurück auf ⋯', async () => {
		zeigen();
		await menueOeffnen();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
		await vi.waitFor(() => expect(document.activeElement).toBe(menueKnopf().element()));
	});
});

describe('Legende (E-P9c2-4)', () => {
	const legende = () => document.querySelector<HTMLElement>('.legende')!;
	/* User 30.11.: Die Legende steht im Dialog hinter „Zeichen ⓘ“. */
	const oeffnen = async () => {
		await page.getByRole('button', { name: 'Was heißt „Zeichen im Plan“?' }).click();
		await expect.element(page.getByRole('list', { name: 'Legende' })).toBeVisible();
	};
	it('vollständig, mit eigener Dienstwoche', async () => {
		zeigen({ eigeneMinis: ['k-jonas'], eigeneText: 'eure Dienstwoche' });
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		await oeffnen();
		const text = legende().textContent!.replace(/\s+/g, ' ');
		expect(text).toContain('fett, gelb hinterlegt = eure Dienstwoche');
		expect(text).toContain('+ Mini in Vorbereitung, läuft zusätzlich mit');
		expect(text).toContain('Obermini');
		expect(text).toContain('✦ Feier- oder Gedenktag');
		// Der ganze Satz samt Klammern und Leerzeichen.
		expect(text).toContain(
			'Farbe der Datumsmarke: Zeit im Kirchenjahr (violett Advent/Fastenzeit, gold Weihnachten/Ostern, grün Jahreskreis, rot Pfingsten)'
		);
		// D4: Der Strich steht nur noch bei geteilten Wochen.
		expect(text).toContain('geteilter Strich: die Zeit wechselt in der Woche');
		for (const t of [
			'violett Advent/Fastenzeit',
			'gold Weihnachten/Ostern',
			'grün Jahreskreis',
			'rot Pfingsten'
		])
			expect(text).toContain(t);
		// Kleine Farbmuster je Farbe.
		expect(legende().querySelectorAll('.muster')).toHaveLength(4);
	});

	it('ohne eigene Minis keine „Dienstwoche“-Zeile', async () => {
		zeigen();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		await oeffnen();
		expect(legende().textContent).not.toContain('gelb hinterlegt');
	});
});

describe('Darstellung „Zeitleiste“ (Entwurf B, User 5.12.)', () => {
	it('jede Woche mit ihren Gottesdiensten und Plätzen, offene Vertretung als „?“', async () => {
		const w = startDienstwochen.find((x) => x.beginn === '2026-11-15')!;
		const g = alleGottesdienste().find((x) => x.start.startsWith('2026-11-15'))!;
		const { container } = await zeigen({
			darstellung: 'zeitleiste',
			vertretungen: [
				{
					id: 'v-test',
					dienstwocheId: w.id,
					gottesdienstId: g.id,
					von: w.minis[0],
					bestaetigt: false
				}
			]
		});
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		expect(container.querySelector('.wochen.zeitleiste')).not.toBeNull();
		const woche = [...container.querySelectorAll('.woche.zeitleiste')].find((li) =>
			li.querySelector('.dienst')?.textContent?.includes('So 15.')
		)!;
		const dienst = woche.querySelector('.dienst')!;
		expect(dienst.querySelector('.titel')!.textContent).toContain(g.titel);
		// Stand als Icon + Wort, Plätze mit vollem Namen für Vorleser.
		expect(dienst.querySelector('.stand')!.textContent).toBe('1 fehlt');
		expect(dienst.querySelector('.stand svg')).not.toBeNull();
		expect(dienst.querySelectorAll('.platz').length).toBe(w.minis.length);
		expect(dienst.querySelector('.platz.offen')!.textContent).toContain('Vertretung für');
	});

	it('ohne Angabe bleibt die bisherige Wochenzeile, Kompakt bleibt kompakt', async () => {
		const { container } = await zeigen();
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		expect(container.querySelector('.woche.zeitleiste')).toBeNull();
		expect(container.querySelector('.dienst')).toBeNull();
	});
});

describe('Darstellungen „Wochenband“ und „Messbuch“ (Entwurf A und C, User 6.12.)', () => {
	it('Wochenband: Band mit Monat und Tagen, Namen, Gottesdienste mit Stand, keine Platz-Kreise', async () => {
		const { container } = await zeigen({ darstellung: 'wochenband' });
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		const woche = [...container.querySelectorAll('.woche.form-band')].find((li) =>
			li.querySelector('.dienst')?.textContent?.includes('So 15.')
		)!;
		expect(woche.querySelector('.fb-monat')!.textContent).toBe('NOVEMBER');
		expect(woche.querySelector('.fb-tage')!.textContent).toBe('15.–21.');
		expect(woche.querySelector('.team .namen')).not.toBeNull();
		expect(woche.querySelector('.dienst .stand svg')).not.toBeNull();
		expect(getComputedStyle(woche.querySelector('.plaetze') ?? document.body).display).toBe(
			woche.querySelector('.plaetze') ? 'none' : 'block'
		);
	});

	it('Messbuch: Datum ausgeschrieben, Heft mit zwei Spalten', async () => {
		const { container } = await zeigen({ darstellung: 'messbuch' });
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		expect(container.querySelector('.wochen.form-messbuch')).not.toBeNull();
		const daten = [...container.querySelectorAll('.form-messbuch .mb-datum')].map(
			(e) => e.textContent
		);
		expect(daten).toContain('29. November – 5. Dezember');
		expect(daten).toContain('6. – 12. Dezember');
	});

	it('Kompakt bleibt kompakt, egal welche Darstellung', async () => {
		localStorage.setItem(SCHLUESSEL, 'kompakt');
		const { container } = await zeigen({ darstellung: 'messbuch' });
		await expect
			.element(page.getByRole('button', { name: /^Advent & Weihnachten/ }))
			.toHaveAttribute('aria-expanded', 'true');
		expect(container.querySelector('.baender .woche')).not.toBeNull();
		expect(container.querySelector('.form-messbuch')).toBeNull();
		localStorage.removeItem(SCHLUESSEL);
	});
});

describe('Kopf A „Kopfband“: viele offene Plätze (User 5.12.)', () => {
	it('zeigt die nächsten 3, „Alle n zeigen“ klappt die ganze Liste auf und wieder zu', async () => {
		const gd = alleGottesdienste();
		const vertretungen = startDienstwochen
			.filter((w) => w.beginn >= HEUTE && !w.alle && w.minis.length)
			.flatMap((w) =>
				gd
					.filter(
						(g) => g.start.slice(0, 10) >= w.beginn && g.start.slice(0, 10) <= tagPlus7(w.beginn)
					)
					.map((g) => ({
						id: `v-${w.id}-${g.id}`,
						dienstwocheId: w.id,
						gottesdienstId: g.id,
						von: w.minis[0],
						bestaetigt: false
					}))
			);
		const { container } = await zeigen({ kopf: 'band', besetzen: true, vertretungen });
		const zeile = () => container.querySelector('.zu-besetzen')!;
		await expect.poll(() => zeile()).not.toBeNull();
		const n = Number(/Noch zu besetzen · (\d+)/.exec(zeile().textContent ?? '')![1]);
		expect(n).toBeGreaterThan(3);
		expect(zeile().querySelectorAll('button.sprung')).toHaveLength(3);
		await page.getByRole('button', { name: `Alle ${n} zeigen` }).click();
		expect(zeile().querySelectorAll('button.sprung')).toHaveLength(Math.min(n, 60));
		await page.getByRole('button', { name: 'Weniger zeigen' }).click();
		expect(zeile().querySelectorAll('button.sprung')).toHaveLength(3);
	});

	it('ohne `besetzen` (Familien und Jugendliche) gibt es „Noch zu besetzen“ nicht (6.12.)', async () => {
		const { container } = await zeigen({ kopf: 'band' });
		await expect.poll(() => container.querySelector('.kopfband-karte')).not.toBeNull();
		expect(container.querySelector('.zu-besetzen')).toBeNull();
	});
});

describe('Kopf B „Titelblatt“ und Kopf C „Kalenderblatt“ (User 6.12.)', () => {
	it('B: Titelblatt mit Kennzahlen, Werkzeuge in der Leiste darüber', async () => {
		const { container } = await zeigen({ kopf: 'titelblatt', besetzen: true });
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		const zahlen = [...container.querySelectorAll('.kennzahl .etikett')].map((e) => e.textContent);
		expect(zahlen).toEqual(['Diese Woche', 'Noch zu besetzen']);
		expect(container.querySelector('.leiste-oben .leiste-werkzeug')).not.toBeNull();
		await expect.element(page.getByRole('button', { name: 'Zur Woche' }).first()).toBeVisible();
	});

	it('B ohne `besetzen`: nur „Diese Woche“', async () => {
		const { container } = await zeigen({ kopf: 'titelblatt' });
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		const zahlen = [...container.querySelectorAll('.kennzahl .etikett')].map((e) => e.textContent);
		expect(zahlen).toEqual(['Diese Woche']);
	});

	it('C: Registerkarte des offenen Plans gedrückt, Archiv daneben, Lesebändchen', async () => {
		const { container } = await zeigen({ kopf: 'kalenderblatt', besetzen: true });
		await expect.element(titel('Advent & Weihnachten')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Advent & Weihnachten', exact: true }))
			.toHaveAttribute('aria-pressed', 'true');
		await expect.element(page.getByRole('button', { name: /^Archiv/ })).toBeVisible();
		expect(container.querySelector('.kalenderblatt .baendchen')).not.toBeNull();
		expect(container.querySelector('.kaestchen.ton-offen, .kaestchen.ton-gut')).not.toBeNull();
	});
});

function tagPlus7(iso: string): string {
	const d = new Date(`${iso}T12:00:00`);
	d.setDate(d.getDate() + 6);
	return d.toISOString().slice(0, 10);
}
