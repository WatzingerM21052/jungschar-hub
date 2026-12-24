import { createRawSnippet, tick, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import Bestaetigung from './Bestaetigung.svelte';

/*
 * Haken app-weit (28.11.): Der Hauptknopf zeigt die zur Handlung passende
 * Rückmeldung, erst danach geht der Dialog zu und `onbestaetigen` läuft.
 * In Tests ist die Dauer sonst 0, hier steht sie ausdrücklich da.
 */
const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));
const haupt = () => page.getByRole('button', { name: 'Löschen' });
const live = () => document.querySelector('dialog [aria-live="polite"]')!;

afterEach(() => vi.restoreAllMocks());

async function oeffnen(props: Partial<ComponentProps<typeof Bestaetigung>> = {}) {
	const ok = vi.fn();
	const zu = vi.fn();
	const r = await render(Bestaetigung, {
		offen: true,
		titel: 'Anmerkung löschen?',
		bestaetigenText: 'Löschen',
		onbestaetigen: ok,
		onschliessen: zu,
		children: text('Sie ist danach weg.'),
		...props
	});
	await expect.element(page.getByRole('dialog')).toBeVisible();
	const dialog = page.getByRole('dialog').element() as HTMLDialogElement;
	return { ...r, ok, zu, dialog };
}

describe('Bestaetigung: Rückmeldung am Hauptknopf', () => {
	it('ohne Rückmeldung (Standard): sofort zu und bestätigt, nichts Zusätzliches im Knopf', async () => {
		const { ok, dialog } = await oeffnen();
		expect(dialog.querySelector('.bestaetigen .rm')).toBeNull();
		await haupt().click();
		expect(ok).toHaveBeenCalledOnce();
		expect(dialog.open).toBe(false);
	});

	it('im Test ohne Dauer: auch mit Rückmeldung sofort (bestehende Tests warten nicht)', async () => {
		const { ok, dialog } = await oeffnen({ rueckmeldung: 'speichern' });
		await haupt().click();
		expect(ok).toHaveBeenCalledOnce();
		expect(dialog.open).toBe(false);
	});

	it.each([
		['speichern', '.haken', 'Gespeichert'],
		['senden', '.flieger', 'Gesendet'],
		['verteilen', '.flieger.viele', 'Verschickt'],
		['erinnern', '.glocke', 'Erinnert'],
		['aufnehmen', '.neu', 'Aufgenommen'],
		['tauschen', '.faehrt-oben', 'Übernommen'],
		['verschieben', '.block', 'Verschoben'],
		['kalender', '.termin', 'Eingetragen'],
		['herunterladen', '.pfeil', 'Heruntergeladen'],
		['wiederherstellen', '.deckel', 'Wiederhergestellt'],
		['einwilligen', '.schrift', 'Eingewilligt'],
		['erzeugen', '.feld', 'Erzeugt'],
		['feiern', '.stern', 'Geschafft'],
		['loeschen', '.deckel', 'Gelöscht'],
		['absagen', '.links', 'Abgesagt'],
		['ablehnen', '.stempel', 'Abgelehnt'],
		['zurueckziehen', '.flieger', 'Zurückgezogen'],
		['verlassen', '.geht', 'Erledigt'],
		['zusagen', '.arm', 'Zugesagt'],
		['passt', '.daumen', 'Bestätigt'],
		['abhaken', '.strich', 'Erledigt'],
		['gelesen', '.marke', 'Zur Kenntnis genommen'],
		['anwesenheit', '.person .haken', 'Anwesenheit gespeichert'],
		['hochladen', '.pfeil', 'Hochgeladen'],
		['foto', '.blitz', 'Übernommen'],
		['oeffentlich', '.strahlen', 'Öffentlich'],
		['gruenden', '.tuch', 'Angelegt'],
		['schluessel', '.schluessel', 'Übergeben'],
		['entsperren', '.buegel', 'Entsperrt'],
		['sperren', '.klick', 'Gespeichert'],
		['plan', '.feld', 'Plan erstellt'],
		['abschliessen', '.deckel', 'Beendet'],
		['bewahren', '.schild', 'Behalten'],
		['abholen', '.kind', 'Hinzugefügt'],
		['karte', '.zeilen', 'Gespeichert'],
		['verbinden', '.glied', 'Verbunden'],
		['gewand', '.band', 'Gespeichert'],
		['fundstueck', '.muetze', 'Gemeldet'],
		['kopieren', '.kopie .haken', 'Kopiert'],
		['daheim', '.tuer', 'Abgemeldet']
	] as const)(
		'%s: erst die Rückmeldung, dann zu und onbestaetigen; Größe bleibt',
		async (art, merkmal, ansage) => {
			const { ok, zu, dialog } = await oeffnen({ rueckmeldung: art, dauer: 800 });
			const k = haupt().element() as HTMLElement;
			const vorher = k.getBoundingClientRect();
			// Direkt am Element: Ein Klick des Testbrowsers dauert unter Last länger als die Rückmeldung.
			k.click();
			await tick();
			expect(k.classList.contains('laeuft')).toBe(true);
			expect(k.getAttribute('aria-disabled')).toBe('true');
			expect(k.querySelector(merkmal)).not.toBeNull();
			expect(live().textContent).toBe(ansage);
			const nachher = k.getBoundingClientRect();
			expect([nachher.width, nachher.height]).toEqual([vorher.width, vorher.height]);
			expect(getComputedStyle(k).transform).toBe('none');
			// Noch offen, noch nicht bestätigt; ein zweiter Tipp zählt nicht.
			expect(dialog.open).toBe(true);
			expect(ok).not.toHaveBeenCalled();
			k.click();
			await expect.poll(() => ok.mock.calls.length, { timeout: 2000 }).toBe(1);
			expect(dialog.open).toBe(false);
			// Über den Hauptknopf zu: kein „Schließen“.
			await new Promise((r) => setTimeout(r, 50));
			expect(zu).not.toHaveBeenCalled();
		}
	);

	it('absagen: graue Fläche statt Rot, Text weicht dem reißenden Blatt', async () => {
		await oeffnen({ rueckmeldung: 'absagen', gefaehrlich: true, dauer: 1500 });
		const k = haupt().element() as HTMLElement;
		await haupt().click();
		const probe = document.createElement('span');
		probe.style.color = 'var(--text-leise)';
		document.body.append(probe);
		const grau = getComputedStyle(probe).color;
		probe.remove();
		expect(getComputedStyle(k.querySelector('.flaeche')!).backgroundColor).toBe(grau);
		await expect
			.poll(() => getComputedStyle(k.querySelector('.bestaetigen-text')!).opacity)
			.toBe('0');
		expect(k.querySelectorAll('.links, .rechts')).toHaveLength(2);
	});

	it('zweimal Escape mitten in der Rückmeldung: genau einmal bestätigt, kein „Schließen“', async () => {
		const { ok, zu, dialog } = await oeffnen({ rueckmeldung: 'speichern', dauer: 800 });
		await haupt().click();
		await userEvent.keyboard('{Escape}');
		await userEvent.keyboard('{Escape}');
		await expect.poll(() => ok.mock.calls.length, { timeout: 2000 }).toBe(1);
		expect(dialog.open).toBe(false);
		await new Promise((r) => setTimeout(r, 900));
		expect(ok).toHaveBeenCalledOnce();
		expect(zu).not.toHaveBeenCalled();
	});

	it('eigene Ansage der Seite', async () => {
		await oeffnen({ rueckmeldung: 'ablehnen', ansage: 'Gelöscht', dauer: 300 });
		await haupt().click();
		expect(live().textContent).toBe('Gelöscht');
	});

	it('pruefen greift vorher und genau einmal; bei false keine Rückmeldung, Dialog bleibt', async () => {
		let erlaubt = false;
		const pruefen = vi.fn(() => erlaubt);
		const { ok, dialog } = await oeffnen({ rueckmeldung: 'speichern', dauer: 300, pruefen });
		const k = haupt().element() as HTMLElement;
		await haupt().click();
		expect(pruefen).toHaveBeenCalledOnce();
		expect(k.classList.contains('laeuft')).toBe(false);
		expect(dialog.open).toBe(true);
		erlaubt = true;
		await haupt().click();
		expect(pruefen).toHaveBeenCalledTimes(2);
		expect(k.classList.contains('laeuft')).toBe(true);
		await expect.poll(() => ok.mock.calls.length, { timeout: 2000 }).toBe(1);
		expect(pruefen).toHaveBeenCalledTimes(2);
	});

	it('nach pruefen=false steht der Fokus auf dem ersten falschen Feld', async () => {
		const { dialog } = await oeffnen({ pruefen: () => false });
		const text = dialog.querySelector('.inhalt')!;
		const huelle = document.createElement('div');
		huelle.className = 'text';
		huelle.innerHTML = '<input id="gut"><input id="falsch" aria-invalid="true">';
		text.append(huelle);
		await haupt().click();
		await expect.poll(() => document.activeElement?.id).toBe('falsch');
		huelle.remove();
	});

	it('während der Rückmeldung zählen Abbrechen, Kreuz und Escape nicht', async () => {
		const { ok, zu, dialog } = await oeffnen({ rueckmeldung: 'senden', dauer: 600 });
		await haupt().click();
		(dialog.querySelector('.abbrechen') as HTMLElement).click();
		(dialog.querySelector('.zu') as HTMLElement).click();
		await userEvent.keyboard('{Escape}');
		expect(dialog.open).toBe(true);
		await expect.poll(() => ok.mock.calls.length, { timeout: 2000 }).toBe(1);
		expect(dialog.open).toBe(false);
		await new Promise((r) => setTimeout(r, 50));
		expect(zu).not.toHaveBeenCalled();
	});

	it('von außen zugemacht mitten in der Rückmeldung: onbestaetigen läuft sofort, genau einmal', async () => {
		const { ok, rerender } = await oeffnen({ rueckmeldung: 'speichern', dauer: 2000 });
		await haupt().click();
		expect(ok).not.toHaveBeenCalled();
		await rerender({ offen: false });
		expect(ok).toHaveBeenCalledOnce();
		await new Promise((r) => setTimeout(r, 100));
		expect(ok).toHaveBeenCalledOnce();
	});

	it('abgebaut mitten in der Rückmeldung: onbestaetigen läuft sofort, genau einmal', async () => {
		const { ok, unmount } = await oeffnen({ rueckmeldung: 'feiern', dauer: 2000 });
		await haupt().click();
		unmount();
		expect(ok).toHaveBeenCalledOnce();
		await new Promise((r) => setTimeout(r, 100));
		expect(ok).toHaveBeenCalledOnce();
	});

	it('weniger Bewegung: fertiger Zustand nur kurz (höchstens 0,5 s)', async () => {
		const echt = window.matchMedia.bind(window);
		vi.spyOn(window, 'matchMedia').mockImplementation((q: string) =>
			q.includes('reduced-motion') ? ({ matches: true } as MediaQueryList) : echt(q)
		);
		const { ok } = await oeffnen({ rueckmeldung: 'feiern', dauer: 5000 });
		await haupt().click();
		expect((haupt().element() as HTMLElement).classList.contains('laeuft')).toBe(true);
		await expect.poll(() => ok.mock.calls.length, { timeout: 1500 }).toBe(1);
	});
});
