import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import { wochenZeitraumLang } from '#lib/demo/minis.ts';
import { alleGottesdienste, alleMinis, jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
import { offeneVertretungen } from '#lib/leitung.ts';
import { gottesdiensteDerWoche, tagPlus, teamNummern } from '#lib/minis/dienstwochen.ts';
import { wochenDerAusgabe } from '#lib/minis/katalog.ts';
import { erfassungVon, zuErfassen } from '#lib/minis/gerechtigkeit.ts';
import { formatDatumLang, formatTag } from '#lib/format.ts';
import {
	abhakenFuer,
	dienstZaehlungJetzt,
	dranJetzt,
	vorschlaegeFuer
} from '#lib/demo/minisAnwesenheit.svelte.ts';
import {
	dieseWoche,
	minisDerWoche,
	naechsteWochen,
	wannDran,
	wochenGeplant,
	wochenKurz,
	wochenStatus
} from '#lib/minis/leitung.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { extraEintragen, extraMelden } from '#lib/demo/minisExtras.svelte.ts';
import { gewandMelden, gewandSetzen } from '#lib/demo/minisGewand.svelte.ts';
import { abschiedMelden } from '#lib/demo/minisAbschied.svelte.ts';
import { aenderbareWochen, letzteAusgabe } from '#lib/demo/minisPlanAendern.svelte.ts';
import Seite from './+page.svelte';

/*
 * Minis-Plan im Leitungsraum (Rework P9a, Spez. §5): Vertretungen bestätigen
 * und ablehnen mit Rückfrage, der Plan nur lesend mit Hinweisen je Woche.
 * Startdaten: eine Vertretung wartet, eine ist noch offen (nach dem 12.12.).
 */
const v = (id: string) => demo.vertretungen.find((x) => x.id === id);
const dialog = (name: string | RegExp) => page.getByRole('dialog', { name });

/*
 * P9f1: Die Startdaten haben offene „Wer war da?“ (letzte 7 Tage). Die
 * bisherigen Tests zählen nur Vertretungen; darum ist hier alles erfasst.
 * Die P9f1-Tests unten setzen die Startdaten neu.
 */
function allesErfasst() {
	const offen = zuErfassen({
		wochen: demo.dienstwochen,
		gottesdienste: alleGottesdienste(),
		anwesenheiten: demo.minisAnwesenheit,
		jetzt: jetztLokal()
	});
	demo.minisAnwesenheit = [
		...demo.minisAnwesenheit,
		...offen.map((e) => ({
			gottesdienstId: e.gottesdienst.id,
			dienstwocheId: e.woche.id,
			da: [...e.woche.minis],
			erfasstVon: 'leitung' as const,
			erfasstAm: jetztLokal()
		}))
	];
}

beforeEach(() => {
	demoZuruecksetzen();
	allesErfasst();
});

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
		await expect.element(page.getByText(/Aus einer Abwesenheit/)).toBeVisible();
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
		// In den Wochen nur „Wer war da?“ (P9f1, vergangene Gottesdienste) und das ⋯ künftiger
		// Wochen (P9f2c, Plan nachträglich ändern).
		expect(
			document.querySelectorAll('.heft .wochen button:not(.anwesend):not(.aktionen button)')
		).toHaveLength(0);
		for (const b of document.querySelectorAll('.heft .wochen button.anwesend'))
			expect(b.getAttribute('aria-label')).toMatch(
				/^Wer war da am |: \d+ von \d+ da, korrigieren$/
			);
	});

	it('Titel und Gruß ändern (P9c; die Umkehr prüft minisPlanAktionen.spec)', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await page.getByRole('button', { name: /^Weitere Aktionen: (?!Woche ab)/ }).click();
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
		expect(document.querySelector('.kopfband')!.textContent).toContain('Danke fürs Dienen!');
		const c = demo.ausgaben.find((a) => a.beginn === '2026-10-11')!;
		expect(c).toMatchObject({ titel: 'Minis im Advent', gruss: 'Danke fürs Dienen!' });
	});

	it('Titel und Gruß: Speichern ohne Änderung meldet „Nichts geändert.“ (P9c)', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await page.getByRole('button', { name: /^Weitere Aktionen: (?!Woche ab)/ }).click();
		// P9c2: im ⋯ der Bedienzeile, als Menüpunkt.
		const eintrag = page.getByRole('menuitem', { name: 'Titel und Gruß ändern …' });
		await expect.element(eintrag).toBeInTheDocument();
		(eintrag.element() as HTMLButtonElement).click();
		const vorher = JSON.stringify(demo.ausgaben);
		await dialog('Titel und Gruß ändern').getByRole('button', { name: 'Speichern' }).click();
		await expect.poll(() => meldungen.liste.map((m) => m.text)).toContain('Nichts geändert.');
		expect(JSON.stringify(demo.ausgaben)).toBe(vorher);
	});

	it('Entwurf erscheint schraffiert in der Planwahl (nur Leitung)', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('radio', { name: 'Neuer Plan', exact: true }).click();
		await page.getByRole('button', { name: 'Vorschlag erstellen' }).click();
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		// Kopf A (5.12.): Planwahl als eigene Liste statt Regal.
		await page.getByRole('button', { name: /Aktuelle und kommende Pläne/ }).click();
		await page.getByRole('option', { name: /Entwurf/ }).click();
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Fastenzeit & Ostern' }))
			.toBeVisible();
		expect(document.querySelector('.kopfband.entwurf')).not.toBeNull();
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
		// P9f1: Jonas kann auch unter „Vorschläge“ stehen („Jonas · seltener dran · …“).
		await d.getByRole('radio', { name: /^Jonas( · |$)/ }).click();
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
		await expect.element(page.getByRole('heading', { level: 2, name: /Advent/ })).toBeVisible();
		expect(document.querySelector('.heft')!.textContent).toContain('(Obermini)');
		await page.getByRole('button', { name: 'Was heißt „Zeichen im Plan“?' }).click();
		await expect.element(page.getByRole('list', { name: 'Legende' })).toBeVisible();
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

	// P9f2b §0b.2: nach drei Sachen „+ n weitere“ zum Aufklappen.
	it('mehr als drei Sachen: drei Zeilen und „+ n weitere“, Klick zeigt alle', async () => {
		anmelden('mitglied');
		expect(extraMelden('x-start-begraebnis', 'k-elias')).not.toBeNull();
		anmelden('minis');
		// Dazu eine zweite offene Abmeldung in derselben Woche.
		const o = v('v-start-offen')!;
		const woche = demo.dienstwochen.find((x) => x.id === o.dienstwocheId)!;
		const anderer = woche.minis.find((id) => id !== o.von)!;
		demo.vertretungen.push({ ...o, id: 'v-test-zwei', von: anderer });
		await render(Seite);
		const abschnitt = page.getByRole('region', { name: 'Bitte erledigen · 4' });
		await expect.element(abschnitt).toBeVisible();
		const liste = abschnitt.getByRole('list', { name: 'Sachen zum Erledigen' });
		expect(liste.getByRole('listitem').elements()).toHaveLength(3);
		const weitere = abschnitt.getByRole('button', { name: '+ 1 weitere' });
		await expect.element(weitere).toHaveAttribute('aria-expanded', 'false');
		await weitere.click();
		await expect.poll(() => liste.getByRole('listitem').elements().length).toBe(4);
		const knopf = abschnitt.getByRole('button', { name: 'Weniger zeigen' });
		await expect.element(knopf).toHaveAttribute('aria-expanded', 'true');
		await expect.element(knopf).toHaveFocus();
	});

	// Review W4: links „Bitte erledigen“ und darunter „Diese Woche“, rechts nur „Demnächst“.
	it('ab 1024 px Inhaltsbreite links „Bitte erledigen“ über „Diese Woche“, rechts „Demnächst“', async () => {
		anmelden('minis');
		await page.viewport(1440, 900);
		try {
			await render(Seite);
			const erledigen = page.getByRole('region', { name: /^Bitte erledigen/ }).element();
			const w = dieseWoche(
				demo.dienstwochen.filter((x) => x.veroeffentlicht),
				jetztLokal().slice(0, 10)
			)!;
			const diese = page.getByRole('region', { name: wochenZeitraumLang(w.beginn) }).element();
			const demnaechst = page.getByRole('region', { name: 'Demnächst' }).element();
			const r = (el: Element) => el.getBoundingClientRect();
			expect(r(diese).top).toBeGreaterThan(r(erledigen).bottom - 1);
			expect(Math.abs(r(diese).left - r(erledigen).left)).toBeLessThan(2);
			expect(r(demnaechst).left).toBeGreaterThan(r(erledigen).right - 1);
			expect(Math.abs(r(demnaechst).top - r(erledigen).top)).toBeLessThan(30);
			// Handy: eine Spalte in derselben Reihenfolge.
			await page.viewport(390, 844);
			await expect
				.poll(
					() => r(diese).top > r(erledigen).bottom - 1 && r(demnaechst).top > r(diese).bottom - 1
				)
				.toBe(true);
		} finally {
			await page.viewport(1280, 800);
		}
	});

	it('leer: „Alles erledigt“ mit Kalender-Haken', async () => {
		anmelden('minis');
		demo.vertretungen = [];
		await render(Seite);
		await expect.element(page.getByText('Gerade wartet nichts auf euch.')).toBeVisible();
		await expect.element(page.getByRole('heading', { name: 'Bitte erledigen · 0' })).toBeVisible();
		expect(document.querySelector('img[src*="kalender-erledigt"]')).not.toBeNull();
		// Review W4: kompakt, eine Zeile mit kleinem Bild.
		expect(document.querySelector('img[src*="kalender-erledigt"]')!.getAttribute('width')).toBe(
			'48'
		);
	});
});

describe('Leitung: Minis-Plan, D4 Bühne, Wochen und Überblick', () => {
	const heute = () => jetztLokal().slice(0, 10);
	const veroeffentlicht = () => demo.dienstwochen.filter((w) => w.veroeffentlicht);
	afterEach(() => vi.restoreAllMocks());

	it('Bühne „Diese Woche“: Zeitraum, Anzahl und Namensmarken wie der Plan', async () => {
		anmelden('minis');
		await render(Seite);
		const w = dieseWoche(veroeffentlicht(), heute())!;
		const buehne = page.getByRole('region', { name: wochenZeitraumLang(w.beginn) });
		await expect.element(buehne).toBeVisible();
		// P9f2b §0b.2: Überzeile mit Team, kein Bild mehr.
		const a = demo.ausgaben.find((x) => x.beginn <= w.beginn && w.beginn <= x.ende);
		const team = a ? teamNummern(wochenDerAusgabe(a, veroeffentlicht())).get(w.id) : undefined;
		await expect
			.element(buehne.getByText(team ? `Diese Woche · Team ${team}` : 'Diese Woche'))
			.toBeVisible();
		expect(buehne.element().querySelector('img')).toBeNull();
		if (w.alle) {
			await expect.element(buehne.getByText('Woche für alle')).toBeVisible();
		} else {
			const ids = minisDerWoche(w, alleGottesdienste(), demo.vertretungen);
			const n = gottesdiensteDerWoche(alleGottesdienste(), w.beginn).length;
			await expect
				.element(buehne.getByText(new RegExp(`^${n} Gottesdienste? · ${ids.length} Minis?$`)))
				.toBeVisible();
			expect(
				buehne.getByRole('list', { name: 'Minis dieser Woche' }).getByRole('listitem').elements()
			).toHaveLength(ids.length);
			// Oberminis mit Stern, für Screenreader „Obermini“.
			const ober = new Set(
				alleMinis()
					.filter((m) => m.obermini)
					.map((m) => m.id)
			);
			const marken = buehne
				.getByRole('list', { name: 'Minis dieser Woche' })
				.getByRole('listitem')
				.elements();
			expect(marken.filter((m) => m.querySelector('.stern')).length).toBe(
				ids.filter((id) => ober.has(id)).length
			);
			for (const m of marken)
				if (m.querySelector('.stern')) expect(m.textContent).toContain(', Obermini');
		}
	});

	it('Bühne ohne Plan: leerer Kalender und der Weg zu „Neuer Plan“', async () => {
		anmelden('minis');
		for (const w of demo.dienstwochen) w.veroeffentlicht = false;
		await render(Seite);
		await expect.element(page.getByText('Für diese Woche gibt es noch keinen Plan.')).toBeVisible();
		expect(document.querySelector('img[src*="kalender-leer"]')).not.toBeNull();
		await page.getByRole('button', { name: 'Zum neuen Plan' }).first().click();
		await expect
			.element(page.getByRole('radio', { name: 'Neuer Plan', exact: true }))
			.toBeChecked();
	});

	// P9f2b T0d: „Demnächst“ ersetzt „Die nächsten Wochen“; die Woche steht im Dialog.
	it('Demnächst: je Dienstwoche eine Gruppe, ein Gottesdienst öffnet die Woche im Dialog', async () => {
		anmelden('minis');
		// Die nächsten zwei Wochen liegen ganz in den drei Wochen von „Demnächst“.
		const naechste = naechsteWochen(veroeffentlicht(), heute()).slice(0, 2);
		const w = naechste.find(
			(x) =>
				!x.alle &&
				wochenStatus(x, offeneVertretungen(demo.vertretungen, alleGottesdienste(), jetztLokal()))
					.art === 'vollstaendig'
		)!;
		const g = gottesdiensteDerWoche(alleGottesdienste(), w.beginn)[0];
		demo.vertretungen.push({
			id: 'v-test',
			dienstwocheId: w.id,
			gottesdienstId: g.id,
			von: w.minis[0],
			bestaetigt: false
		});
		await render(Seite);
		const teil = page.getByRole('region', { name: 'Demnächst' });
		await expect.element(teil).toBeVisible();
		const gruppen = [...teil.element().querySelectorAll('h3')].map((h) => h.textContent);
		expect(gruppen.length).toBeGreaterThanOrEqual(2);
		expect(gruppen.every((t) => t?.startsWith('Woche '))).toBe(true);
		// Die Zeile von g: Name „Titel · Uhrzeit, Stand“, der Tag als Beschreibung.
		const zeile = [...teil.element().querySelectorAll<HTMLButtonElement>('button.zeile')].find(
			(b) =>
				b.getAttribute('aria-label')?.startsWith(`${g.titel} · `) &&
				document.getElementById(b.getAttribute('aria-describedby')!)?.textContent ===
					formatDatumLang(new Date(g.start))
		)!;
		// Review S1: offene Abmeldungen ohne Ersatz zeigen „1 fehlt“ statt der Zahl.
		expect(zeile.getAttribute('aria-label')).toMatch(/, (\d+ Minis?|\d+ fehlt|\d+ fehlen)$/);
		zeile.click();
		const d = dialog(g.titel);
		await expect.element(d.getByText(wochenZeitraumLang(w.beginn))).toBeVisible();
		await expect.element(d.getByText('1 Mini fehlt')).toBeVisible();
		await d.getByRole('button', { name: 'Fertig' }).click();
		await expect.element(d).not.toBeInTheDocument();
		// „Ganzen Plan ansehen“ wechselt in den Reiter „Plan“.
		await teil.getByRole('button', { name: 'Ganzen Plan ansehen' }).click();
		await expect.element(page.getByRole('radio', { name: 'Plan', exact: true })).toBeChecked();
	});

	// P9f2b T0b: statt der Karte „Auf einen Blick“ Fakten-Chips im Kopf (Liste „Zahlen“).
	it('Zahlen im Kopf: Minis ohne Vorbereitung, Teams, Wochen geplant; Plan drucken', async () => {
		anmelden('minis');
		const druck = vi.spyOn(window, 'print').mockImplementation(() => {});
		await render(Seite);
		await expect
			.element(page.getByRole('region', { name: 'Auf einen Blick' }))
			.not.toBeInTheDocument();
		const zahlen = page.getByRole('list', { name: 'Zahlen' });
		await expect.element(zahlen).toBeVisible();
		const chip = (wort: string) =>
			[...zahlen.element().querySelectorAll('li')].find(
				(k) => k.querySelector('.wort')?.textContent?.trim() === wort
			);
		const zahl = (wort: string) => chip(wort)?.querySelector('b')?.textContent;
		const minis = alleMinis();
		expect(zahl('Minis')).toBe(String(minis.filter((m) => !m.inVorbereitung).length));
		const vorbereitung = minis.filter((m) => m.inVorbereitung).length;
		if (vorbereitung)
			expect(chip('Minis')?.querySelector('.zusatz')?.textContent).toBe(`+${vorbereitung} neu`);
		expect(Number(zahl('Teams'))).toBeGreaterThanOrEqual(2);
		expect(zahl('Wochen geplant')).toBe(String(wochenGeplant(veroeffentlicht(), heute())));
		await page.getByRole('button', { name: 'Plan drucken' }).click();
		expect(druck).toHaveBeenCalledOnce();
		expect(document.querySelector('.minis-druck')).not.toBeNull();
	});
});

describe('Leitung: Minis-Plan, P9f1 „Wer war da?“', () => {
	// Startdaten neu: Gottesdienste der letzten 7 Tage sind offen.
	const offen = () =>
		zuErfassen({
			wochen: demo.dienstwochen,
			gottesdienste: alleGottesdienste(),
			anwesenheiten: demo.minisAnwesenheit,
			jetzt: jetztLokal()
		});
	const minisName = (id: string) => alleMinis().find((m) => m.id === id)!.name;
	beforeEach(() => demoZuruecksetzen());

	it('steht in „Bitte erledigen“ mit Status „noch offen“, die Zahl zählt mit', async () => {
		anmelden('minis');
		const n = offen().length;
		expect(n).toBeGreaterThan(0);
		await render(Seite);
		await expect
			.element(page.getByRole('radio', { name: /^Heute/ }))
			.toHaveAccessibleName(`Heute (${n + 2})`);
		const zeilen = page.getByRole('listitem').filter({ hasText: 'Wer war da?' });
		await expect.element(zeilen.first()).toBeVisible();
		expect(zeilen.elements()).toHaveLength(n);
		await expect.element(zeilen.first().getByText('noch offen')).toBeVisible();
		expect(zeilen.first().element().querySelectorAll('.knopf.haupt')).toHaveLength(1);
	});

	it('Abhaken: Kacheln als Schalter, „Alle da“, Zähler, danach weg mit Rückgängig', async () => {
		anmelden('minis');
		const e = offen()[0];
		const eingeteilt = abhakenFuer(e.gottesdienst.id)!.eingeteilt;
		await render(Seite);
		await page
			.getByRole('button', { name: new RegExp(`^Abhaken: Wer war da am `) })
			.first()
			.click();
		const d = dialog(/^Wer war da\? · /);
		await expect.element(d).toBeVisible();
		const erste = d.getByRole('button', { name: `${minisName(eingeteilt[0])}, nicht da` });
		await expect.element(erste).toHaveAttribute('aria-pressed', 'false');
		await erste.click();
		await expect
			.element(d.getByRole('button', { name: `${minisName(eingeteilt[0])}, da` }))
			.toHaveAttribute('aria-pressed', 'true');
		await expect.element(d.getByText(`1 von ${eingeteilt.length} da`)).toBeVisible();
		await d.getByRole('button', { name: 'Alle da' }).click();
		await expect
			.element(d.getByText(`${eingeteilt.length} von ${eingeteilt.length} da`))
			.toBeVisible();
		await d.getByRole('button', { name: 'Speichern' }).click();
		const erfasst = erfassungVon(demo.minisAnwesenheit, e.gottesdienst.id);
		expect(erfasst).toMatchObject({ erfasstVon: 'leitung' });
		expect([...erfasst!.da].sort()).toEqual([...eingeteilt].sort());
		await expect
			.poll(() => meldungen.liste.map((m) => m.text))
			.toContain(`Eingetragen: ${eingeteilt.length} von ${eingeteilt.length} da.`);
		await expect
			.element(page.getByRole('radio', { name: /^Heute/ }))
			.toHaveAccessibleName(`Heute (${offen().length + 2})`);
		expect(offen().some((x) => x.gottesdienst.id === e.gottesdienst.id)).toBe(false);
		// Kein neuer role="status" im Dialog.
		expect(document.querySelectorAll('dialog [role="status"]')).toHaveLength(0);
	});

	it('leere Auswahl fragt einmal nach, dann „niemand da“', async () => {
		anmelden('minis');
		const e = offen()[0];
		await render(Seite);
		await page
			.getByRole('button', { name: /^Abhaken: / })
			.first()
			.click();
		const d = dialog(/^Wer war da\? · /);
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByText('Wirklich niemand da?')).toBeVisible();
		expect(erfassungVon(demo.minisAnwesenheit, e.gottesdienst.id)).toBeUndefined();
		await d.getByRole('button', { name: 'Ja, niemand da' }).click();
		expect(erfassungVon(demo.minisAnwesenheit, e.gottesdienst.id)?.da).toEqual([]);
	});

	it('„Jemand anderer war auch da“ (nur Leitung) fügt eine Kachel hinzu', async () => {
		anmelden('minis');
		const e = offen().find((x) => !x.woche.alle);
		if (!e) return;
		const fremd = alleMinis().find((m) => m.id === abhakenFuer(e.gottesdienst.id)!.weitere[0])!;
		await render(Seite);
		await page
			.getByRole('button', { name: `Abhaken: Wer war da am ${formatTag(e.gottesdienst.start)}?` })
			.click();
		const d = dialog(/^Wer war da\? · /);
		await d.getByRole('button', { name: 'Jemand anderer war auch da' }).click();
		await d.getByRole('button', { name: `${fremd.name} war auch da` }).click();
		await expect
			.element(d.getByRole('button', { name: `${fremd.name}, da` }))
			.toHaveAttribute('aria-pressed', 'true');
		await d.getByRole('button', { name: 'Speichern' }).click();
		expect(erfassungVon(demo.minisAnwesenheit, e.gottesdienst.id)?.da).toEqual([fremd.id]);
	});

	it('im Plan: erfasste Gottesdienste mit „x von y da“, Korrigieren lädt die Auswahl', async () => {
		anmelden('minis');
		// Die jüngste Erfassung liegt immer in der aktuellen Ausgabe (Start-Plan ab 11.10.).
		allesErfasst();
		const a = [...demo.minisAnwesenheit]
			.filter((x) => x.da.length > 0)
			.sort((x, y) => x.erfasstAm.localeCompare(y.erfasstAm))
			.at(-1)!;
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		const g = alleGottesdienste().find((x) => x.id === a.gottesdienstId)!;
		const text = `${formatTag(g.start)}: ${a.da.length} von `;
		// Zeitleiste (5.12.): Das Datum steht in der Zeile, der Name des Knopfs trägt es weiter.
		const knopf = () =>
			[
				...document.querySelectorAll<HTMLButtonElement>('button[aria-label$="da, korrigieren"]')
			].find((b) => b.getAttribute('aria-label')!.startsWith(text));
		await expect.poll(knopf).toBeTruthy();
		knopf()!.click();
		const d = dialog(/^Wer war da\? · /);
		await expect
			.element(d.getByRole('button', { name: `${minisName(a.da[0])}, da` }))
			.toHaveAttribute('aria-pressed', 'true');
	});
});

/** Öffnet den Detail-Dialog einer Mini-Karte und liest einen Teil daraus (Wunschliste 30.11.). */
async function detailText(karte: HTMLElement, wahl: string): Promise<string> {
	// Unter Last (CI) schließt der vorige Dialog bzw. öffnet der neue langsamer als in 1 s.
	await expect.poll(() => document.querySelector('dialog[open]'), { timeout: 5000 }).toBeNull();
	// Ein Klick während der Schließ-Animation des vorigen Dialogs kann verpuffen
	// (CI 6.12. rot): so lange erneut klicken, bis ein Dialog offen ist.
	const knopf = karte.querySelector<HTMLButtonElement>('button.name')!;
	knopf.click();
	await expect
		.poll(
			() => {
				if (!document.querySelector('dialog[open]')) knopf.click();
				return document.querySelector(`dialog[open] ${wahl}`);
			},
			{ timeout: 8000, interval: 250 }
		)
		.not.toBeNull();
	return document.querySelector(`dialog[open] ${wahl}`)!.textContent ?? '';
}

describe('Leitung: Minis-Plan, P9f1 Gerechtigkeit und Vorschläge', () => {
	it('Reiter „Minis“: jede Karte sagt „Zuletzt dran“ statt eines Wochenbands', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('radio', { name: 'Minis' }).click();
		await expect.element(page.getByText(/^Gezählt werden die Gottesdienste/)).toBeVisible();
		const dran = dranJetzt();
		const zeilen = [...document.querySelectorAll<HTMLElement>('.liste .zeile')];
		expect(zeilen.length).toBeGreaterThan(0);
		expect(document.querySelector('.liste .band, .liste .zelle')).toBeNull();
		let mitDatum = 0;
		for (const z of zeilen) {
			const name = z.querySelector('.name')!.textContent!.trim();
			const m = alleMinis().find((x) => x.name === name)!;
			const d = dran.get(m.id);
			// Das Datum hält mit geschützten Leerzeichen zusammen.
			expect(z.querySelector('.zuletzt')).toBeNull();
			const text = (await detailText(z, '.zuletzt')).replaceAll(' ', ' ');
			if (d?.zuletzt) {
				mitDatum++;
				expect(text).toContain(`Zuletzt dran: ${formatTag(d.zuletzt)}`);
			} else expect(text).toMatch(/^Noch kein Dienst/);
			if (d?.naechster) expect(text).toContain(` · nächster: ${formatTag(d.naechster)}`);
			else expect(text).not.toContain('nächster');
			await userEvent.keyboard('{Escape}');
			await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
		}
		// Die Testdaten haben vergangene Dienste: Die Zeile ist nicht überall leer.
		expect(mitDatum).toBeGreaterThan(0);
	});

	it('Reiter „Minis“: Balken mit Zahl und Wort, in Vorbereitung ohne; „Seltener zuerst“ sortiert', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('radio', { name: 'Minis' }).click();
		await expect.element(page.getByText(/^Gezählt werden die Gottesdienste/)).toBeVisible();
		const zaehlung = dienstZaehlungJetzt();
		const fix = alleMinis().filter((m) => !m.inVorbereitung);
		const zeilen = () => [...document.querySelectorAll<HTMLElement>('.liste .zeile')];
		for (const z of zeilen()) {
			const name = z.querySelector('.name')!.textContent!.trim();
			const m = alleMinis().find((x) => x.name === name)!;
			// Wunschliste 30.11.: Der Balken steht im Detail-Dialog.
			expect(z.querySelector('.gerecht')).toBeNull();
			await detailText(z, '.detail');
			const gerecht = document.querySelector('dialog[open] .gerecht');
			if (m.inVorbereitung) {
				expect(gerecht).toBeNull();
				await userEvent.keyboard('{Escape}');
				await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
				continue;
			}
			expect(gerecht!.textContent).toMatch(/\d+ Dienste? in 12 Monaten/);
			expect(gerecht!.textContent).toMatch(/seltener dran|im Schnitt|öfter dran/);
			// Farbe + Icon + Wort: die Marke trägt ein Icon.
			expect(gerecht!.querySelector('.vergleich svg')).not.toBeNull();
			// Die Marke steht in ihrer Zeile (früher sprang „im Schnitt“ mit der Klasse des Strichs heraus).
			const zeile = gerecht!.parentElement!.getBoundingClientRect();
			const marke = gerecht!.querySelector('.vergleich')!.getBoundingClientRect();
			expect(marke.top).toBeGreaterThanOrEqual(zeile.top);
			expect(marke.bottom).toBeLessThanOrEqual(zeile.bottom);
			expect(marke.height).toBeLessThan(40);
			await userEvent.keyboard('{Escape}');
			await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
		}
		await expect
			.element(page.getByRole('button', { name: 'Nach Name' }))
			.toHaveAttribute('aria-pressed', 'true');
		await page.getByRole('button', { name: 'Seltener zuerst' }).click();
		const reihenfolge = zeilen()
			.map((z) =>
				alleMinis().find((x) => x.name === z.querySelector('.name')!.textContent!.trim())!
			)
			.filter((m) => !m.inVorbereitung)
			.map((m) => zaehlung.get(m.id) ?? 0);
		expect(reihenfolge).toHaveLength(fix.length);
		expect(reihenfolge).toEqual([...reihenfolge].sort((a, b) => a - b));
	});

	it('Jemanden eintragen: bis zu drei Vorschläge mit Begründung, darunter alle anderen', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('button', { name: /^Jemanden eintragen für/ }).click();
		const d = dialog(/^Wer übernimmt für/);
		await expect.element(d).toBeVisible();
		const erwartet = vorschlaegeFuer('v-start-offen');
		expect(erwartet.length).toBeGreaterThan(0);
		expect(erwartet.length).toBeLessThanOrEqual(3);
		const gruppe = d.getByRole('group', { name: 'Vorschläge' });
		const radios = gruppe.getByRole('radio').elements() as HTMLInputElement[];
		expect(radios.map((r) => r.value)).toEqual(erwartet.map((x) => x.miniId));
		expect(gruppe.element().textContent).toMatch(
			/(seltener dran|im Schnitt|öfter dran) · \d+ Dienste?/
		);
		// Vorgeschlagene stehen nicht noch einmal unter „Alle anderen“.
		const andere = d
			.getByRole('group', { name: 'Alle anderen' })
			.getByRole('radio')
			.elements() as HTMLInputElement[];
		expect(andere.some((r) => erwartet.some((x) => x.miniId === r.value))).toBe(false);
		await expect.element(gruppe.getByRole('radio').first()).toBeEnabled();
	});
});

describe('Leitung: Minis-Plan, P9f1 Suche „Wann ist … dran?“', () => {
	it('Name wählen: Satz mit Sprunglinks, Wochen hervorgehoben; „Suche löschen“ setzt zurück', async () => {
		anmelden('minis');
		const heute = jetztLokal().slice(0, 10);
		const mini = alleMinis().find(
			(m) => wannDran(m.id, demo.dienstwochen, demo.vertretungen, heute).length > 1
		)!;
		const treffer = wannDran(mini.id, demo.dienstwochen, demo.vertretungen, heute);
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan' }).click();
		const feld = page.getByRole('combobox', { name: 'Wann ist … dran?' });
		await expect.element(feld).toBeVisible();
		await feld.fill(mini.name);
		const satz = page.getByText(new RegExp(`^${mini.name} ist ${treffer.length}× dran`));
		await expect.element(satz).toBeVisible();
		const links = satz.getByRole('button').elements();
		expect(links.map((b) => b.textContent)).toEqual(
			treffer.map((t) => `${wochenKurz(t.woche.beginn)}${t.alle ? ' (alle)' : ''}`)
		);
		// In der offenen Ausgabe: jede hervorgehobene Woche trägt den Namen.
		const markiert = [...document.querySelectorAll('.wochen .woche.gesucht')];
		expect(markiert.length).toBeGreaterThan(0);
		for (const w of markiert)
			expect(w.querySelector('.gesucht-marke')!.textContent).toContain(mini.name);

		await page.getByRole('button', { name: 'Suche löschen' }).click();
		await expect.element(feld).toHaveValue('');
		expect(document.querySelectorAll('.woche.gesucht')).toHaveLength(0);
	});
});

describe('Leitung: Minis-Plan, P9f2a Extra-Dienste & Proben', () => {
	const heuteReiter = () => page.getByRole('radio', { name: /^Heute/ });

	it('eine Meldung steht unter „Bitte erledigen“; Bestätigen zählt sie ab', async () => {
		// Elias meldet sich als Familie für das Begräbnis, dann wieder die Leitung.
		anmelden('mitglied');
		expect(extraMelden('x-start-begraebnis', 'k-elias')).not.toBeNull();
		anmelden('minis');
		await render(Seite);
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (3)');
		const sache = page.getByRole('listitem').filter({ hasText: 'Elias kann beim Begräbnis' });
		await expect.element(sache).toBeVisible();
		await expect.element(sache.getByText('wartet auf Bestätigung')).toBeVisible();
		await expect.element(sache.getByRole('button', { name: /^Ablehnen:/ })).toBeVisible();
		await sache.getByRole('button', { name: /^Bestätigen:/ }).click();
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (2)');
		expect(demo.minisExtras.find((x) => x.terminId === 'x-start-begraebnis')?.meldungen).toEqual([
			{ miniId: 'k-elias', bestaetigt: true }
		]);
		expect(meldungen.liste.at(-1)?.text).toBe('Bestätigt: Elias ist beim Begräbnis dabei.');
		// Rückgängig (Review M11): wieder unbestätigt, wieder unter „Bitte erledigen“.
		meldungen.liste.at(-1)!.rueckgaengig!();
		expect(demo.minisExtras.find((x) => x.terminId === 'x-start-begraebnis')?.meldungen).toEqual([
			{ miniId: 'k-elias', bestaetigt: false }
		]);
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (3)');
	});

	it('Ablehnen: Meldung bleibt als abgelehnt, nicht mehr in „Bitte erledigen“ (Nachtrag F5)', async () => {
		anmelden('mitglied');
		extraMelden('x-start-begraebnis', 'k-elias');
		anmelden('minis');
		await render(Seite);
		await page.getByRole('button', { name: /^Ablehnen: Elias/ }).click();
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (2)');
		expect(demo.minisExtras.find((x) => x.terminId === 'x-start-begraebnis')?.meldungen).toEqual([
			{ miniId: 'k-elias', bestaetigt: false, abgelehnt: true }
		]);
		expect(meldungen.liste.at(-1)?.text).toBe('Abgelehnt.');
		meldungen.liste.at(-1)!.rueckgaengig!();
		expect(demo.minisExtras.find((x) => x.terminId === 'x-start-begraebnis')?.meldungen).toEqual([
			{ miniId: 'k-elias', bestaetigt: false }
		]);
	});

	it('Absprung (Nachtrag F2/F7): „Elias kann doch nicht“, „Platz wieder frei“, Verstanden mit Rückgängig', async () => {
		demo.minisExtras.find((x) => x.terminId === 'x-start-begraebnis')!.abgesprungen = ['k-elias'];
		const start = demo.termine.find((t) => t.id === 'x-start-begraebnis')!.start;
		anmelden('minis');
		await render(Seite);
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (3)');
		const sache = page.getByRole('listitem').filter({ hasText: 'Elias kann doch nicht' });
		await expect.element(sache).toBeVisible();
		expect(sache.element().querySelector('.datumsmarke')).not.toBeNull();
		await expect
			.element(sache.getByText(new RegExp(`Begräbnis · ${start.slice(11, 16)} · Pfarrkirche$`)))
			.toBeVisible();
		await expect.element(sache.getByText('Platz wieder frei')).toBeVisible();
		await sache.getByRole('button', { name: /^Verstanden: Elias/ }).click();
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (2)');
		expect(
			demo.minisExtras.find((x) => x.terminId === 'x-start-begraebnis')?.abgesprungen
		).toBeUndefined();
		const meldung = meldungen.liste.at(-1)!;
		expect(meldung.text).toBe('Erledigt.');
		meldung.rueckgaengig!();
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (3)');
	});

	it('Review K6: nach „Verstanden“ verschwindet die Zeile, der Fokus steht auf „Bitte erledigen“', async () => {
		demo.minisExtras.find((x) => x.terminId === 'x-start-begraebnis')!.abgesprungen = ['k-elias'];
		anmelden('minis');
		await render(Seite);
		const knopf = page.getByRole('button', { name: /^Verstanden: Elias/ });
		(knopf.element() as HTMLElement).focus();
		await knopf.click();
		await expect
			.poll(() => document.activeElement?.textContent?.trim())
			.toBe('Bitte erledigen · 2');
	});

	it('Review W2: Solange „Bestätigen“ den Haken zeigt, ist „Ablehnen“ derselben Zeile gesperrt', async () => {
		anmelden('mitglied');
		extraMelden('x-start-begraebnis', 'k-elias');
		anmelden('minis');
		vi.stubEnv('MODE', 'development');
		try {
			await render(Seite);
			const sache = page.getByRole('listitem').filter({ hasText: 'Elias kann beim Begräbnis' });
			const ablehnen = sache.getByRole('button', { name: /^Ablehnen:/ });
			await sache.getByRole('button', { name: /^Bestätigen:/ }).click();
			await expect.element(ablehnen).toHaveAttribute('aria-disabled', 'true');
			(ablehnen.element() as HTMLElement).click();
			await expect
				.poll(() => meldungen.liste.at(-1)?.text, { timeout: 2500 })
				.toBe('Bestätigt: Elias ist beim Begräbnis dabei.');
			expect(demo.minisExtras.find((x) => x.terminId === 'x-start-begraebnis')?.meldungen).toEqual([
				{ miniId: 'k-elias', bestaetigt: true }
			]);
		} finally {
			vi.unstubAllEnvs();
		}
	});

	it('Dienst schon voll: grau „Schon besetzt“ mit Hinweis, nur „Ablehnen“ (Review M1, Gesamt-Review M3)', async () => {
		anmelden('mitglied');
		expect(extraMelden('x-start-hochzeit', 'k-elias')).not.toBeNull();
		demo.minisExtras
			.find((x) => x.terminId === 'x-start-hochzeit')!
			.meldungen.push({ miniId: 'k-theo', bestaetigt: true });
		anmelden('minis');
		await render(Seite);
		const sache = page.getByRole('listitem').filter({ hasText: 'Elias kann bei der Hochzeit' });
		await expect.element(sache.getByText('Schon besetzt')).toBeVisible();
		expect(
			sache.getByText('Schon besetzt').element().closest('.status')?.classList.contains('alle')
		).toBe(true);
		await expect
			.element(sache.getByText('Ablehnen oder unter Bearbeiten mehr Minis suchen.'))
			.toBeVisible();
		expect(sache.getByRole('button', { name: /^Bestätigen:/ }).elements()).toHaveLength(0);
		await expect.element(sache.getByRole('button', { name: /^Ablehnen:/ })).toBeVisible();
	});

	it('Sonstiges: „Elias kann bei: Firmung“ (Gesamt-Review M3)', async () => {
		anmelden('minis');
		const { id } = extraEintragen({
			art: 'sonstiges',
			titel: 'Firmung',
			start: `${tagPlus(jetztLokal().slice(0, 10), 7)}T10:00`,
			ort: 'Pfarrkirche',
			gesucht: 2
		})!;
		anmelden('mitglied');
		expect(extraMelden(id, 'k-elias')).not.toBeNull();
		anmelden('minis');
		await render(Seite);
		const sache = page.getByRole('listitem').filter({ hasText: 'Elias kann bei: Firmung' });
		await sache.getByRole('button', { name: /^Bestätigen:/ }).click();
		expect(meldungen.liste.at(-1)?.text).toBe('Bestätigt: Elias ist bei „Firmung“ dabei.');
	});

	// P9f2b T0d: Eintragen über das Menü „Neu“, Details und Aktionen im Dialog aus „Demnächst“.
	const demnaechst = () => page.getByRole('region', { name: 'Demnächst' });
	const zeileVon = (titel: string) =>
		demnaechst().getByRole('button', { name: new RegExp(`^${titel} · `) });
	async function neu(was: string) {
		await demnaechst().getByRole('button', { name: 'Neu', exact: true }).click();
		await demnaechst().getByRole('button', { name: was }).click();
	}
	async function aktion(titel: string, knopf: string) {
		await zeileVon(titel).click();
		await dialog(titel).getByRole('button', { name: knopf, exact: true }).click();
	}

	it('Extra-Dienst eintragen: Andacht in 5 Tagen, danach in „Demnächst“', async () => {
		anmelden('minis');
		await render(Seite);
		await neu('Extra-Dienst eintragen');
		const d = dialog('Extra-Dienst eintragen');
		await d.getByRole('radio', { name: 'Andacht' }).click();
		await d.getByLabelText('Datum').fill(tagPlus(jetztLokal().slice(0, 10), 5));
		await d.getByLabelText('Uhrzeit').fill('18:30');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect
			.poll(() => meldungen.liste.map((m) => m.text))
			.toContain('Extra-Dienst eingetragen.');
		const zeile = zeileVon('Andacht');
		await expect.element(zeile).toHaveAccessibleName(/^Andacht · 18:30, 0 von 2$/);
		// Rückgängig (Review I2): Termin und Extra sind wieder weg.
		const anzahl = demo.termine.length;
		meldungen.liste.at(-1)!.rueckgaengig!();
		expect(demo.termine).toHaveLength(anzahl - 1);
		expect(demo.termine.some((t) => t.titel === 'Andacht')).toBe(false);
		await expect.element(zeile).not.toBeInTheDocument();
	});

	it('Probe ansetzen und Extra-Dienst bearbeiten (mit Rückgängig)', async () => {
		anmelden('minis');
		await render(Seite);
		await neu('Probe oder Mini-Stunde ansetzen');
		const d = dialog('Probe ansetzen');
		await d.getByLabelText('Datum').fill(tagPlus(jetztLokal().slice(0, 10), 6));
		await d.getByLabelText('Uhrzeit').fill('15:00');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.poll(() => meldungen.liste.map((m) => m.text)).toContain('Probe angesetzt.');
		expect(demo.termine.filter((t) => t.probe === 'probe')).toHaveLength(2);
		meldungen.liste.at(-1)!.rueckgaengig!();
		expect(demo.termine.filter((t) => t.probe === 'probe')).toHaveLength(1);
		// Mini-Stunde: eigenes Wort in der Meldung (Gesamt-Review M3).
		await neu('Probe oder Mini-Stunde ansetzen');
		const m = dialog('Probe ansetzen');
		await m.getByRole('radio', { name: 'Mini-Stunde' }).click();
		await m.getByLabelText('Datum').fill(tagPlus(jetztLokal().slice(0, 10), 6));
		await m.getByLabelText('Uhrzeit').fill('16:00');
		await m.getByRole('button', { name: 'Speichern' }).click();
		await expect.poll(() => meldungen.liste.at(-1)?.text).toBe('Mini-Stunde angesetzt.');
		meldungen.liste.at(-1)!.rueckgaengig!();

		await aktion('Hochzeit', 'Bearbeiten');
		const b = dialog('Extra-Dienst bearbeiten');
		await b.getByLabelText('Wie viele Minis?', { exact: true }).fill('3');
		await b.getByRole('button', { name: 'Speichern' }).click();
		await expect.poll(() => meldungen.liste.at(-1)?.text).toBe('Gespeichert.');
		expect(meldungen.liste.at(-1)?.rueckgaengig).toBeTypeOf('function');
		await expect.element(zeileVon('Hochzeit')).toHaveAccessibleName(/, 1 von 3$/);
	});

	it('Details im Dialog: Stand, Namen, „Wer kommt?“; Absagen mit Rückfrage', async () => {
		anmelden('minis');
		await render(Seite);
		await expect.element(zeileVon('Hochzeit')).toHaveAccessibleName(/, 1 von 2$/);
		await zeileVon('Hochzeit').click();
		const h = dialog('Hochzeit');
		await expect.element(h.getByText('1 von 2 bestätigt')).toBeVisible();
		await expect.element(h.getByText(/Hannah/)).toBeVisible();
		await h.getByRole('button', { name: 'Fertig' }).click();
		await zeileVon('Minis-Probe').click();
		const p = dialog('Minis-Probe');
		await expect.element(p.getByText(/^2 kommen · 1 nicht · \d+ offen$/)).toBeVisible();
		await expect.element(p.getByRole('group', { name: 'Kommen', exact: true })).toBeVisible();
		await p.getByRole('button', { name: 'Fertig' }).click();

		await aktion('Begräbnis', 'Absagen');
		const frage = dialog('Extra-Dienst absagen?');
		await expect.element(frage.getByText('Die Familien sehen „abgesagt“.')).toBeVisible();
		await frage.getByRole('button', { name: 'Absagen' }).click();
		expect(demo.abgesagt).toContain('x-start-begraebnis');
		expect(meldungen.liste.at(-1)?.text).toBe('Abgesagt.');
		// Review W1: Der Detail-Dialog bleibt offen; „Fertig“ schließt ihn.
		await dialog('Begräbnis').getByRole('button', { name: 'Fertig' }).click();
		meldungen.liste.at(-1)!.rueckgaengig!();
		expect(demo.abgesagt).not.toContain('x-start-begraebnis');
		await aktion('Begräbnis', 'Absagen');
		await dialog('Extra-Dienst absagen?').getByRole('button', { name: 'Absagen' }).click();
		expect(demo.abgesagt).toContain('x-start-begraebnis');
		await expect.element(zeileVon('Begräbnis')).toHaveAccessibleName(/, abgesagt$/);
		await dialog('Begräbnis').getByRole('button', { name: 'Fertig' }).click();

		await aktion('Minis-Probe', 'Absagen');
		await dialog('Probe absagen?').getByRole('button', { name: 'Absagen' }).click();
		expect(demo.abgesagt).toContain('p-start-probe');
		await dialog('Minis-Probe').getByRole('button', { name: 'Fertig' }).click();
		await aktion('Mini-Stunde', 'Absagen');
		await dialog('Mini-Stunde absagen?').getByRole('button', { name: 'Absagen' }).click();
		expect(demo.abgesagt).toContain('p-start-stunde');
	});

	it('Absage zurücknehmen: ohne Rückfrage, mit Rückgängig (Gesamt-Review M5)', async () => {
		demo.abgesagt.push('x-start-begraebnis');
		anmelden('minis');
		await render(Seite);
		await zeileVon('Begräbnis').click();
		const d = dialog('Begräbnis');
		// Abgesagt: nur „Absage zurücknehmen“, kein „Bearbeiten“.
		expect(d.getByRole('button', { name: 'Bearbeiten' }).elements()).toHaveLength(0);
		await d.getByRole('button', { name: 'Absage zurücknehmen' }).click();
		expect(demo.abgesagt).not.toContain('x-start-begraebnis');
		expect(meldungen.liste.at(-1)?.text).toBe('Absage zurückgenommen.');
		await expect.element(zeileVon('Begräbnis')).toHaveAccessibleName(/, 0 von 2$/);
		meldungen.liste.at(-1)!.rueckgaengig!();
		expect(demo.abgesagt).toContain('x-start-begraebnis');
	});

	it('Absagen klappt nicht mehr: „Das war nicht möglich.“ (Review M8)', async () => {
		anmelden('minis');
		await render(Seite);
		await aktion('Minis-Probe', 'Absagen');
		// Inzwischen anderswo abgesagt.
		demo.abgesagt.push('p-start-probe');
		await dialog('Probe absagen?').getByRole('button', { name: 'Absagen' }).click();
		expect(meldungen.liste.at(-1)?.text).toBe('Das war nicht möglich.');
	});

	// Review K1: Extra-Dienste und Proben nach drei Wochen bleiben erreichbar („Später“).
	it('Extra-Dienst und Probe in 30 Tagen: in „Später“, Bearbeiten, Absagen und „Wer kommt?“', async () => {
		anmelden('minis');
		await render(Seite);
		const tag = tagPlus(jetztLokal().slice(0, 10), 30);
		await neu('Extra-Dienst eintragen');
		const d = dialog('Extra-Dienst eintragen');
		await d.getByRole('radio', { name: 'Hochzeit' }).click();
		await d.getByLabelText('Datum').fill(tag);
		await d.getByLabelText('Uhrzeit').fill('13:00');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await neu('Probe oder Mini-Stunde ansetzen');
		const p = dialog('Probe ansetzen');
		await p.getByLabelText('Datum').fill(tag);
		await p.getByLabelText('Uhrzeit').fill('10:30');
		await p.getByRole('button', { name: 'Speichern' }).click();

		const spaeter = demnaechst().getByRole('list', { name: 'Später' });
		await expect.element(spaeter).toBeVisible();
		const hochzeit = spaeter.getByRole('button', { name: /^Hochzeit · 13:00, 0 von 2$/ });
		await expect.element(hochzeit).toBeVisible();
		await hochzeit.click();
		const h = dialog('Hochzeit');
		await expect.element(h.getByRole('button', { name: 'Bearbeiten' })).toBeVisible();
		await expect.element(h.getByRole('button', { name: 'Absagen' })).toBeVisible();
		await h.getByRole('button', { name: 'Fertig' }).click();
		await spaeter.getByRole('button', { name: /^Minis-Probe · 10:30/ }).click();
		const probe = dialog('Minis-Probe');
		await expect.element(probe.getByRole('heading', { name: 'Wer kommt?' })).toBeVisible();
		await expect.element(probe.getByRole('button', { name: 'Absagen' })).toBeVisible();
	});

	// Review W1: Rückfrage „Absagen“ über dem Detail-Dialog; man bleibt im Dialog, der Fokus nie auf body.
	it('Absagen: Abbrechen und Bestätigen lassen den Detail-Dialog offen, er zeigt „abgesagt“', async () => {
		anmelden('minis');
		await render(Seite);
		await aktion('Begräbnis', 'Absagen');
		await dialog('Extra-Dienst absagen?').getByRole('button', { name: 'Abbrechen' }).click();
		const d = dialog('Begräbnis');
		await expect.element(d).toBeVisible();
		await expect.poll(() => d.element().contains(document.activeElement)).toBe(true);

		await d.getByRole('button', { name: 'Absagen' }).click();
		await dialog('Extra-Dienst absagen?').getByRole('button', { name: 'Absagen' }).click();
		expect(demo.abgesagt).toContain('x-start-begraebnis');
		await expect.element(d).toBeVisible();
		await expect.element(d.getByText('abgesagt', { exact: true })).toBeVisible();
		await expect.element(d.getByRole('button', { name: 'Absage zurücknehmen' })).toBeVisible();
		await expect.poll(() => d.element().contains(document.activeElement)).toBe(true);

		await d.getByRole('button', { name: 'Absage zurücknehmen' }).click();
		expect(demo.abgesagt).not.toContain('x-start-begraebnis');
		await expect.element(d.getByRole('button', { name: 'Bearbeiten' })).toBeVisible();
		await expect.poll(() => d.element().contains(document.activeElement)).toBe(true);
		await d.getByRole('button', { name: 'Fertig' }).click();
		await expect.element(d).not.toBeInTheDocument();
	});
});

describe('Leitung: Minis-Plan, P9f2b Gewand in „Bitte erledigen“', () => {
	const heuteReiter = () => page.getByRole('radio', { name: /^Heute/ });
	const gemeldet = () => {
		anmelden('mitglied');
		expect(gewandMelden('k-elias')).not.toBeNull();
		anmelden('minis');
	};

	it('neue Größe wählen und „Erledigt“: Merkmal, Meldung mit Rückgängig, Zahl sinkt', async () => {
		gemeldet();
		meldungen.liste = [];
		await render(Seite);
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (3)');
		const sache = page
			.getByRole('listitem')
			.filter({ hasText: 'Elias: Gewand wird zu klein (jetzt 140)' });
		await expect.element(sache).toBeVisible();
		await expect.element(sache.getByText('wartet', { exact: true })).toBeVisible();
		const wahl = sache.getByRole('combobox', { name: 'Neue Größe für Elias' });
		await expect.element(wahl).toHaveValue('145');
		await wahl.fill('15');
		await page.getByRole('option', { name: '150' }).click();
		await expect.element(wahl).toHaveValue('150');
		await sache.getByRole('button', { name: /^Erledigt: Gewand von Elias auf 150/ }).click();
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (2)');
		expect(demo.minisMerkmale['k-elias'].gewand).toBe('150');
		const m = meldungen.liste.at(-1)!;
		// Sakristei (28.11.): Nr. 10 ist in 150 frei und wird mitgegeben, Nr. 6 wieder frei.
		expect(m.text).toBe(
			'Gewandgröße auf 150 gesetzt, Nr. 10 aus der Sakristei, Nr. 6 ist wieder frei. Die Familie bekommt Bescheid.'
		);
		expect(demo.minisGewaender.find((g) => g.nummer === 10)?.miniId).toBe('k-elias');
		m.rueckgaengig!();
		expect(demo.minisMerkmale['k-elias'].gewand).toBe('140');
		// Rückgängig nimmt auch den Tausch zurück.
		expect(demo.minisGewaender.find((g) => g.nummer === 6)?.miniId).toBe('k-elias');
		expect(demo.minisGewaender.find((g) => g.nummer === 10)?.miniId).toBeUndefined();
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (3)');
	});

	it('„Passt noch“: Größe bleibt, Meldung „Erledigt. Die Familie bekommt Bescheid.“', async () => {
		gemeldet();
		meldungen.liste = [];
		await render(Seite);
		await page.getByRole('button', { name: /^Passt noch: Gewand von Elias/ }).click();
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (2)');
		expect(demo.minisMerkmale['k-elias'].gewand).toBe('140');
		expect(meldungen.liste.at(-1)?.text).toBe('Erledigt. Die Familie bekommt Bescheid.');
	});

	it('Titel und Vorschlag folgen der jetzt eingetragenen Größe (K2)', async () => {
		gemeldet();
		expect(gewandSetzen('k-elias', '150')).not.toBeNull();
		await render(Seite);
		const sache = page
			.getByRole('listitem')
			.filter({ hasText: 'Elias: Gewand wird zu klein (jetzt 150)' });
		await expect.element(sache).toBeVisible();
		await expect
			.element(sache.getByRole('combobox', { name: 'Neue Größe für Elias' }))
			.toHaveValue('155');
	});

	it('„Erledigt“ mit der eingetragenen Größe meldet „Erledigt“, nicht „gesetzt“ (K3)', async () => {
		gemeldet();
		meldungen.liste = [];
		await render(Seite);
		const sache = page.getByRole('listitem').filter({ hasText: 'Elias: Gewand wird zu klein' });
		// P9f2c: ohne Groß/Klein und Leerzeichen verglichen.
		await sache.getByRole('combobox', { name: 'Neue Größe für Elias' }).fill(' 140 ');
		await sache.getByRole('button', { name: /^Erledigt: Gewand von Elias auf/ }).click();
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (2)');
		expect(meldungen.liste.at(-1)?.text).toBe('Erledigt. Die Familie bekommt Bescheid.');
	});

	it('ohne Meldung bleibt es bei „Heute (2)“ und „Zwei Dinge warten auf euch.“', async () => {
		anmelden('minis');
		await render(Seite);
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (2)');
		await expect
			.element(page.getByText('Zwei Dinge warten auf euch.', { exact: false }))
			.toBeVisible();
		expect(page.getByText(/Gewand wird zu klein/).elements()).toHaveLength(0);
	});
});

describe('Leitung: Minis-Plan, P9f2b Abschied in „Bitte erledigen“', () => {
	const heuteReiter = () => page.getByRole('radio', { name: /^Heute/ });
	const heute = () => jetztLokal().slice(0, 10);
	const gemeldet = (ab = tagPlus(heute(), 14)) => {
		anmelden('mitglied');
		expect(abschiedMelden('k-elias', { ab, grund: 'Zu viel Schule' })).not.toBeNull();
		anmelden('minis');
	};
	const sache = () => page.getByRole('listitem').filter({ hasText: /Elias hört auf \(ab / });

	it('Zeile mit Grund; „Bestätigen“ fragt mit den Folgen nach, Abbrechen lässt sie stehen', async () => {
		gemeldet();
		meldungen.liste = [];
		await render(Seite);
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (3)');
		await expect.element(sache()).toBeVisible();
		await expect.element(sache().getByText('Grund: Zu viel Schule')).toBeVisible();
		await sache().getByRole('button', { name: 'Abschied von Elias bestätigen' }).click();
		const d = dialog('Abschied bestätigen?');
		await expect
			.element(d.getByText(/^Elias ist (noch in \d+ Dienstwoche|in keiner Dienstwoche)/))
			.toBeVisible();
		await d.getByRole('button', { name: 'Abbrechen' }).click();
		await expect.element(sache()).toBeVisible();
		expect(demo.minisAbschiede[0].stand).toBe('offen');
		await sache().getByRole('button', { name: 'Abschied von Elias bestätigen' }).click();
		await dialog('Abschied bestätigen?')
			.getByRole('button', { name: 'Abschied bestätigen' })
			.click();
		expect(demo.minisAbschiede[0].stand).toBe('bestaetigt');
		const m = meldungen.liste.at(-1)!;
		expect(m.text).toBe('Abschied bestätigt.');
		expect(m.rueckgaengig).toBeTypeOf('function');
		// Die Sache ist weg; die Folgen können weitere Sachen von Elias erledigen.
		await expect.element(sache()).not.toBeInTheDocument();
		m.rueckgaengig!();
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (3)');
	});

	it('„Nachfragen“: gedämpft mit „Nachfragen · …“, dann „Doch nicht“ mit Rückfrage', async () => {
		gemeldet();
		meldungen.liste = [];
		await render(Seite);
		await sache().getByRole('button', { name: 'Nachfragen: Abschied von Elias' }).click();
		expect(demo.minisAbschiede[0].stand).toBe('nachfragen');
		expect(meldungen.liste.at(-1)!.text).toBe('Nachfragen vermerkt.');
		const z = page.getByRole('listitem').filter({ hasText: /Nachfragen · Elias hört auf/ });
		await expect.element(z).toBeVisible();
		expect(z.element().classList.contains('gedaempft')).toBe(true);
		await expect
			.element(z.getByRole('button', { name: 'Abschied von Elias bestätigen' }))
			.toBeVisible();
		await z.getByRole('button', { name: 'Doch nicht: Abschied von Elias' }).click();
		const d = dialog('Abschied gilt nicht?');
		await expect
			.element(d.getByText('Elias bleibt Mini. Die Familie bekommt eine Nachricht.'))
			.toBeVisible();
		await d.getByRole('button', { name: 'Doch nicht' }).click();
		expect(demo.minisAbschiede[0].stand).toBe('doch-nicht');
		expect(meldungen.liste.at(-1)!.text).toBe('Abschied gilt nicht.');
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (2)');
	});

	it('ohne Abschiede bleibt es bei „Heute (2)“', async () => {
		anmelden('minis');
		await render(Seite);
		await expect.element(heuteReiter()).toHaveAccessibleName('Heute (2)');
		expect(page.getByText(/hört auf/).elements()).toHaveLength(0);
	});
});

describe('Leitung: Minis-Plan, P9f2b Ferien', () => {
	it('Reiter „Plan“: Ferienwochen tragen die Marke „Ferien“', async () => {
		anmelden('minis');
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: '2026-10-19', bis: '2026-10-23' }];
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Advent & Weihnachten' }))
			.toBeVisible();
		const marken = [...document.querySelectorAll('.heft .woche .ferien-marke')];
		expect(marken).toHaveLength(1);
		expect(marken[0].closest('li')?.id).toContain('2026-10-18');
	});
});

describe('P9f2c: veröffentlichten Plan nachträglich ändern (#145)', () => {
	const kuenftig = () => aenderbareWochen(letzteAusgabe()!.id).filter((w) => !w.alle);
	const wochenMenue = (beginn: string) =>
		page.getByRole('button', {
			name: `Weitere Aktionen: Woche ab ${formatTag(`${beginn}T12:00`)}`
		});
	const klick = (l: ReturnType<typeof page.getByRole>) =>
		(l.element() as HTMLButtonElement).click();

	it('⋯ einer künftigen Woche: „Woche für alle“ übernehmen, danach Marke „geändert“', async () => {
		anmelden('minis');
		const w = kuenftig()[0];
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		// Begonnene Wochen haben kein ⋯.
		const laufend = demo.dienstwochen.find(
			(x) => x.veroeffentlicht && x.beginn <= jetztLokal().slice(0, 10)
		)!;
		expect(wochenMenue(laufend.beginn).elements()).toHaveLength(0);
		await wochenMenue(w.beginn).click();
		klick(page.getByRole('button', { name: 'Woche ändern …' }));
		const d = dialog(/ändern$/);
		await expect.element(d.getByText(/bekommen eine\s+Meldung in der Glocke/)).toBeVisible();
		await d.getByRole('switch', { name: /Woche für alle/ }).click();
		await d.getByRole('button', { name: 'Übernehmen' }).click();
		expect(demo.dienstwochen.find((x) => x.id === w.id)!.alle).toBe(true);
		expect(meldungen.liste.at(-1)?.text).toMatch(/geändert\.$/);
		expect(document.querySelectorAll('.geaendert-marke')).toHaveLength(1);
	});

	it('„Woche entfernen“ fragt nach und entfernt die Woche', async () => {
		anmelden('minis');
		const w = kuenftig()[0];
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await wochenMenue(w.beginn).click();
		klick(page.getByRole('button', { name: 'Woche entfernen …' }));
		const d = dialog(/entfernen\?$/);
		await expect.element(d.getByText(/bleibt danach leer/)).toBeVisible();
		await d.getByRole('button', { name: 'Entfernen' }).click();
		expect(demo.dienstwochen.some((x) => x.id === w.id)).toBe(false);
	});

	it('⋯ der aktuellen Ausgabe: „Ausgabe zurückziehen“ nimmt nur künftige Wochen', async () => {
		anmelden('minis');
		const a = letzteAusgabe()!;
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await page.getByRole('button', { name: /^Weitere Aktionen: (?!Woche ab)/ }).click();
		klick(page.getByRole('menuitem', { name: 'Ausgabe zurückziehen …' }));
		const d = dialog('Ausgabe zurückziehen?');
		await expect.element(d.getByText(/Laufende und vergangene Wochen bleiben/)).toBeVisible();
		await d.getByRole('button', { name: 'Zurückziehen' }).click();
		expect(aenderbareWochen(a.id)).toHaveLength(0);
		expect(demo.ausgaben.some((x) => x.id === a.id)).toBe(true);
	});

	it('ohne Recht am Plan: kein ⋯ an den Wochen', async () => {
		anmelden('leitung');
		const w = kuenftig()[0];
		await render(Seite);
		const plan = page.getByRole('radio', { name: 'Plan', exact: true });
		if (plan.elements().length) await plan.click();
		expect(wochenMenue(w.beginn).elements()).toHaveLength(0);
	});
});

describe('Leitung: Minis-Plan, Kopf A „Kopfband“ (5.12.)', () => {
	it('ein Band mit Titel, Werkzeugleiste und „Noch zu besetzen“ mit Sprung zur Woche', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Advent & Weihnachten' }))
			.toBeVisible();
		expect(document.querySelector('.kopfband-karte .leiste')).not.toBeNull();
		expect(page.getByRole('tablist').elements()).toHaveLength(0);
		const zeile = document.querySelector('.zu-besetzen')!;
		expect(zeile.textContent).toMatch(/Noch zu besetzen · \d+/);
		expect(zeile.querySelector('button.sprung')!.textContent).toMatch(/fehlt|nur \d Mini/);
		// Archiv getrennt von den aktuellen Plänen.
		await page.getByRole('button', { name: /^Archiv: frühere Pläne/ }).click();
		const optionen = page
			.getByRole('option')
			.elements()
			.map((o) => o.textContent ?? '');
		expect(optionen.some((t) => t.includes('Advent & Weihnachten'))).toBe(false);
	});
});
