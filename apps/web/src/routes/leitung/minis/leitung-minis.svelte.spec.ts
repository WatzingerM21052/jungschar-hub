import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import { alleGottesdienste } from '#lib/demo/minisAktionen.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Minis-Plan im Leitungsraum (Rework P9a, Spez. §5): Vertretungen bestätigen
 * und ablehnen mit Rückfrage, der Plan nur lesend mit Hinweisen je Woche.
 * Startdaten: eine Vertretung wartet, eine ist noch offen (nach dem 12.12.).
 */
const v = (id: string) => demo.vertretungen.find((x) => x.id === id);
const dialog = (name: string | RegExp) => page.getByRole('dialog', { name });

beforeEach(() => demoZuruecksetzen());

describe('Leitung: Minis-Plan', () => {
	it('Markus bestätigt eine wartende Vertretung nach Rückfrage', async () => {
		anmelden('minis');
		await render(Seite);
		await expect
			.element(page.getByRole('radio', { name: /^Heute/ }))
			.toHaveAccessibleName('Heute (2)');
		const wartet = v('v-start-wartet')!;
		const karte = page.getByRole('listitem').filter({ hasText: /übernimmt für/ });
		await expect.element(karte).toBeVisible();
		await karte.getByRole('button', { name: /^Bestätigen:/ }).click();
		const frage = dialog('Vertretung bestätigen?');
		await expect.element(frage).toBeVisible();
		await frage.getByRole('button', { name: 'Bestätigen' }).click();
		expect(v(wartet.id)?.bestaetigt).toBe(true);
		// D4: Die Sache verschwindet aus „Bitte erledigen“, die offene bleibt.
		await expect.element(karte).not.toBeInTheDocument();
		await expect.element(page.getByRole('heading', { name: 'Bitte erledigen · 1' })).toBeVisible();
	});

	it('Ablehnen macht die Abmeldung wieder offen, sie steht dann unter „Noch ohne Vertretung“', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('button', { name: /^Ablehnen:/ }).click();
		await dialog('Übernahme ablehnen?').getByRole('button', { name: 'Ablehnen' }).click();
		expect(v('v-start-wartet')?.uebernimmt).toBeUndefined();
		expect(
			page
				.getByRole('listitem')
				.filter({ hasText: /kann nicht/ })
				.elements().length
		).toBe(2);
	});

	it('„noch ohne Vertretung“ als Status, automatische mit Vermerk', async () => {
		anmelden('minis');
		demo.vertretungen.find((x) => x.id === 'v-start-offen')!.automatisch = true;
		await render(Seite);
		await expect.element(page.getByText('noch ohne Vertretung', { exact: true })).toBeVisible();
		await expect.element(page.getByText(/Aus einem Zeitraum „kann nicht“/)).toBeVisible();
	});

	it('Plan lesend als Katalog, mit Hinweis-Pillen je Woche', async () => {
		anmelden('minis');
		// Eine Woche ohne Obermini und mit nur zwei Minis.
		demo.dienstwochen.find((w) => w.beginn === '2026-10-18')!.minis = ['k-theo', 'k-marie'];
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Advent & Weihnachten' }))
			.toBeVisible();
		expect(document.querySelectorAll('.heft .woche')).toHaveLength(13);
		await expect.element(page.getByText('Weniger als 5 Minis')).toBeVisible();
		await expect.element(page.getByText('Kein Obermini dabei')).toBeVisible();
		// Nur lesend: in den Wochen keine Knöpfe.
		expect(document.querySelectorAll('.heft .wochen button')).toHaveLength(0);
	});

	it('Titel und Gruß ändern (P9c; die Umkehr prüft minisPlanAktionen.spec)', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await page.getByRole('button', { name: /^Weitere Aktionen/ }).click();
		// P9c2: im ⋯ der Bedienzeile, als Menüpunkt.
		const eintrag = page.getByRole('menuitem', { name: 'Titel und Gruß ändern …' });
		await expect.element(eintrag).toBeInTheDocument();
		// Direkt klicken: Ohne tokens.css liegt das Menü im Test teils außerhalb des Bilds.
		(eintrag.element() as HTMLButtonElement).click();
		const d = dialog('Titel und Gruß ändern');
		await expect.element(d.getByText(/Keine Gesundheits- oder Familiendaten/)).toBeVisible();
		await expect
			.element(d.getByLabelText('Titel'))
			.toHaveAttribute('placeholder', 'Advent & Weihnachten');
		await d.getByLabelText('Titel').fill('Minis im Advent');
		await d.getByLabelText('Gruß an die Familien').fill('Danke fürs Dienen!');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Minis im Advent' }))
			.toBeVisible();
		expect(document.querySelector('.titelblatt')!.textContent).toContain('Danke fürs Dienen!');
		const c = demo.ausgaben.find((a) => a.beginn === '2026-10-11')!;
		expect(c).toMatchObject({ titel: 'Minis im Advent', gruss: 'Danke fürs Dienen!' });
	});

	it('Titel und Gruß: Speichern ohne Änderung meldet „Nichts geändert.“ (P9c)', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await page.getByRole('button', { name: /^Weitere Aktionen/ }).click();
		// P9c2: im ⋯ der Bedienzeile, als Menüpunkt.
		const eintrag = page.getByRole('menuitem', { name: 'Titel und Gruß ändern …' });
		await expect.element(eintrag).toBeInTheDocument();
		(eintrag.element() as HTMLButtonElement).click();
		const vorher = JSON.stringify(demo.ausgaben);
		await dialog('Titel und Gruß ändern').getByRole('button', { name: 'Speichern' }).click();
		await expect.poll(() => meldungen.liste.map((m) => m.text)).toContain('Nichts geändert.');
		expect(JSON.stringify(demo.ausgaben)).toBe(vorher);
	});

	it('Entwurf erscheint schraffiert im Regal (nur Leitung)', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('radio', { name: 'Neuer Plan', exact: true }).click();
		await page.getByRole('button', { name: 'Vorschlag erstellen' }).click();
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await page.getByRole('tab', { name: /Entwurf/ }).click();
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Fastenzeit & Ostern' }))
			.toBeVisible();
		expect(document.querySelector('.titelblatt.entwurf')).not.toBeNull();
	});

	it('Katrin (GL ohne Minis-Recht): kein Zugriff', async () => {
		anmelden('leitung');
		await render(Seite);
		await expect.element(page.getByText('Kein Zugriff')).toBeVisible();
		expect(page.getByRole('button', { name: /^Bestätigen/ }).elements()).toHaveLength(0);
	});
});

describe('Leitung: Minis-Plan, P9b', () => {
	it('vier Reiter: Heute, Plan, Neuer Plan, Minis (D4)', async () => {
		anmelden('minis');
		await render(Seite);
		const namen = page
			.getByRole('radiogroup', { name: 'Bereich' })
			.getByRole('radio')
			.elements()
			.map((r) => r.parentElement?.textContent?.trim());
		expect(namen).toEqual(['Heute (2)', 'Plan', 'Neuer Plan', 'Minis']);
		await page.getByRole('radio', { name: 'Minis', exact: true }).click();
		await expect.element(page.getByText(/davon 3 Oberminis/)).toBeVisible();
	});

	it('Jemanden eintragen: nur wer kann, sofort bestätigt', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('button', { name: /^Jemanden eintragen für/ }).click();
		const d = dialog(/^Wer übernimmt für/);
		await expect.element(d).toBeVisible();
		// Ohne Auswahl geht es nicht.
		await d.getByRole('button', { name: 'Eintragen und bestätigen' }).click();
		await expect.element(d.getByRole('alert')).toBeVisible();
		const offen = v('v-start-offen')!;
		const w = demo.dienstwochen.find((x) => x.id === offen.dienstwocheId)!;
		const dabei = w.minis.find((id) => id !== offen.von)!;
		const dabeiName = demo.kinder.find((k) => k.id === dabei)!.vorname;
		await expect
			.element(d.getByRole('radio', { name: new RegExp(`^${dabeiName}`) }))
			.toBeDisabled();
		await d.getByRole('radio', { name: 'Jonas', exact: true }).click();
		await d.getByRole('button', { name: 'Eintragen und bestätigen' }).click();
		expect(v('v-start-offen')).toMatchObject({ uebernimmt: 'k-jonas', bestaetigt: true });
		expect(page.getByText('noch ohne Vertretung', { exact: true }).elements()).toHaveLength(0);
	});
});

describe('Leitung: Minis-Plan, Fix-Runde', () => {
	it('vergangene Gottesdienste: keine Bestätigen-Knöpfe', async () => {
		anmelden('minis');
		const w = demo.dienstwochen[0];
		demo.vertretungen.push({
			id: 'v-alt',
			dienstwocheId: w.id,
			gottesdienstId: 'm-1011',
			von: w.minis[0],
			uebernimmt: 'k-theo',
			bestaetigt: false
		});
		await render(Seite);
		await expect
			.element(page.getByRole('radio', { name: /^Heute/ }))
			.toHaveAccessibleName('Heute (2)');
		expect(page.getByRole('button', { name: /^Bestätigen/ }).elements()).toHaveLength(1);
	});

	it('Oberminis im Plan gekennzeichnet, mit Legende; nirgends „wird protokolliert“', async () => {
		anmelden('minis');
		await render(Seite);
		expect(document.body.textContent).not.toMatch(/protokolliert/i);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await expect.element(page.getByRole('tablist')).toBeVisible();
		expect(document.querySelector('.heft')!.textContent).toContain('(Obermini)');
		expect(document.querySelector('.legende')!.textContent).toContain('Obermini');
		expect(document.body.textContent).not.toMatch(/protokolliert/i);
	});
});

describe('Leitung: Minis-Plan, D4 „Heute“', () => {
	it('Satz im Kopf: offene Punkte und Plan-Ende, nach dem Erledigen eine Sache weniger', async () => {
		anmelden('minis');
		await render(Seite);
		await expect
			.element(page.getByText('Zwei Dinge warten auf euch. Der Plan reicht bis 9. Jänner.'))
			.toBeVisible();
		await page.getByRole('button', { name: /^Bestätigen:/ }).click();
		await dialog('Vertretung bestätigen?').getByRole('button', { name: 'Bestätigen' }).click();
		await expect
			.element(page.getByText('Eine Sache wartet auf euch. Der Plan reicht bis 9. Jänner.'))
			.toBeVisible();
		await expect
			.element(page.getByRole('radio', { name: /^Heute/ }))
			.toHaveAccessibleName('Heute (1)');
	});

	it('Satz im Kopf: ohne offene Punkte „Alles erledigt.“', async () => {
		anmelden('minis');
		demo.vertretungen = [];
		await render(Seite);
		await expect
			.element(page.getByText('Alles erledigt. Der Plan reicht bis 9. Jänner.'))
			.toBeVisible();
	});
});

describe('Leitung: Minis-Plan, D4 „Bitte erledigen“', () => {
	it('eine Karte, jede Sache eine Zeile nach Datum, mit Status und Knöpfen', async () => {
		anmelden('minis');
		await render(Seite);
		const abschnitt = page.getByRole('region', { name: 'Bitte erledigen · 2' });
		await expect.element(abschnitt).toBeVisible();
		const zeilen = abschnitt.getByRole('listitem');
		await expect.element(zeilen.nth(1)).toBeVisible();
		expect(zeilen.elements()).toHaveLength(2);
		// Nach Datum des Gottesdienstes geordnet.
		const start = (id: string) =>
			alleGottesdienste().find((g) => g.id === v(id)!.gottesdienstId)?.start ?? '';
		const erwartet = ['v-start-wartet', 'v-start-offen'].sort((a, b) =>
			start(a).localeCompare(start(b))
		);
		const titel = zeilen.elements().map((z) => z.querySelector('h3')!.textContent!.trim());
		expect(
			titel.map((t) => (/übernimmt für/.test(t) ? 'v-start-wartet' : 'v-start-offen'))
		).toEqual(erwartet);
		// Status mit Wort, Text mit Tag · Uhrzeit · Titel, nur „Bestätigen“ gefüllt.
		const wartet = zeilen.filter({ hasText: /übernimmt für/ });
		await expect.element(wartet.getByText('wartet auf Bestätigung')).toBeVisible();
		expect(wartet.element().textContent).toMatch(/\d{1,2}\. [A-ZÄ][a-zä]+\.? · \d{1,2}:\d{2} · /);
		const offen = zeilen.filter({ hasText: /kann nicht/ });
		await expect.element(offen.getByText('noch ohne Vertretung')).toBeVisible();
		await expect
			.element(offen.getByRole('button', { name: /^Jemanden eintragen für/ }))
			.toBeVisible();
		expect(abschnitt.element().querySelectorAll('.knopf.haupt').length).toBe(1);
	});

	it('leer: „Alles erledigt“ mit Kalender-Haken', async () => {
		anmelden('minis');
		demo.vertretungen = [];
		await render(Seite);
		await expect.element(page.getByText('Gerade wartet nichts auf euch.')).toBeVisible();
		await expect.element(page.getByRole('heading', { name: 'Bitte erledigen · 0' })).toBeVisible();
		expect(document.querySelector('img[src*="kalender-erledigt"]')).not.toBeNull();
	});
});
