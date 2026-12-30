import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import { ANGEFANGEN, angefangenesAufraeumen } from '#lib/angefangen.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { weiter, zumTeil } from '#lib/teile-test.ts';
import GruppenstundeFormular from '../gruppenstunden/GruppenstundeFormular.svelte';
import RezeptBearbeiten from '../rezepte/RezeptBearbeiten.svelte';
import SpielFormular from '../spiele/SpielFormular.svelte';
import SpielgeschichteFormular from '../spielgeschichten/SpielgeschichteFormular.svelte';

/* Lange Formulare in Teilen (30.12.): was in allen gleich sein muss. */
const knopf = (name: string | RegExp) => page.getByRole('button', { name, exact: true });
const zahl = () => Object.keys(localStorage).filter((k) => k.startsWith(ANGEFANGEN)).length;
const zu = () => expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
const name = () => page.getByRole('textbox', { name: 'Name', exact: true });

beforeEach(async () => {
	await page.viewport(1280, 900);
	angefangenesAufraeumen(true);
	demoZuruecksetzen();
	anmelden('leitung');
});

describe('Bearbeiten', () => {
	const faelle: [string, () => Promise<unknown>][] = [
		['Spiel', () => render(SpielFormular, { offen: true, spiel: demo.spiele[0] })],
		[
			'Gruppenstunde',
			() => render(GruppenstundeFormular, { offen: true, gruppenstunde: demo.gruppenstunden[0] })
		],
		[
			'Reise',
			() =>
				render(SpielgeschichteFormular, {
					offen: true,
					spielgeschichte: demo.spielgeschichten.find((g) => g.art === 'reise')
				})
		],
		[
			'Geländespiel',
			() =>
				render(SpielgeschichteFormular, {
					offen: true,
					spielgeschichte: demo.spielgeschichten.find((g) => g.art === 'posten')
				})
		],
		['Rezept', () => render(RezeptBearbeiten, { offen: true, rezept: demo.rezepte[0] })]
	];
	it.each(faelle)('%s: ansehen und zumachen fragt nicht nach', async (_, zeigen) => {
		await zeigen();
		await zumTeil('Vorschau');
		await expect.element(page.getByText('So steht es in der Sammlung.')).toBeVisible();
		await knopf('Abbrechen').click();
		await zu();
		expect(zahl()).toBe(0);
	});

	it('fragt nach, bevor Änderungen verloren gehen', async () => {
		await render(SpielFormular, { offen: true, spiel: demo.spiele[0] });
		await name().fill('Anders');
		await knopf('Abbrechen').click();
		await knopf('Verwerfen').click();
		await zu();
		expect(demo.spiele[0].titel).not.toBe('Anders');
	});
});

describe('Weitermachen', () => {
	it('Gruppenstunde: Phasen sind wieder da, eine neue kommt dazu', async () => {
		const erst = await render(GruppenstundeFormular, { offen: true });
		await name().fill('Kastanien');
		await weiter(2);
		await page.getByRole('textbox', { name: 'Phase 2: Titel' }).fill('Basteln');
		await knopf('Schließen').click();
		await zu();
		await erst.unmount();

		await render(GruppenstundeFormular, { offen: true });
		await page.getByRole('button', { name: /^Weitermachen „Kastanien“/ }).click();
		await expect
			.element(page.getByRole('textbox', { name: 'Phase 2: Titel' }))
			.toHaveValue('Basteln');
		await knopf('Phase hinzufügen').click();
		await expect.element(page.getByRole('textbox', { name: 'Phase 4: Titel' })).toHaveFocus();
		await weiter(2);
		await knopf('Anlegen').click();
		await expect.poll(() => demo.gruppenstunden[0].titel).toBe('Kastanien');
		expect(zahl()).toBe(0);
	});

	it('Rezept: Dauer und Menge bleiben', async () => {
		const erst = await render(RezeptBearbeiten, { offen: true, rezept: null });
		await name().fill('Apfelkuchen');
		await page.getByRole('spinbutton', { name: /^Dauer in Minuten/ }).fill('45');
		await weiter();
		await page.getByRole('combobox', { name: 'Einheit der Vorlage' }).fill('Blech');
		await page.getByLabelText(/^Reicht für Personen/).fill('12');
		await knopf('Schließen').click();
		await zu();
		await erst.unmount();

		await render(RezeptBearbeiten, { offen: true, rezept: null });
		await page.getByRole('button', { name: /^Weitermachen/ }).click();
		await expect.element(page.getByLabelText(/^Reicht für Personen/)).toHaveValue(12);
		await knopf('Zurück').click();
		await expect
			.element(page.getByRole('spinbutton', { name: /^Dauer in Minuten/ }))
			.toHaveValue(45);
	});
});

describe('Rezept', () => {
	it('Vorschau: nichts angehakt heißt „keine Angaben“, nie „keine“', async () => {
		await render(RezeptBearbeiten, { offen: true, rezept: null });
		await name().fill('Apfelkuchen');
		await weiter(5);
		await expect.element(page.getByText('keine Angaben', { exact: true })).toBeVisible();
		await expect.element(page.getByText('Allergene: keine Angaben')).toBeVisible();
	});

	it('Import prüfen: alle Teile offen, „Fertig“, nichts bleibt am Gerät', async () => {
		let name2 = '';
		await render(RezeptBearbeiten, {
			offen: true,
			rezept: null,
			vorlage: { ...demo.rezepte[0], name: 'Erkannt' },
			hinweise: ['Menge geschätzt'],
			onentwurf: (e) => (name2 = e.name)
		});
		await expect.element(page.getByText('Menge geschätzt')).toBeVisible();
		await name().fill('Geprüft');
		await zumTeil('Zubereitung');
		await expect.element(page.getByText('Menge geschätzt')).toBeVisible();
		await knopf('Fertig').click();
		await expect.poll(() => name2).toBe('Geprüft');
		expect(zahl()).toBe(0);
	});
});

describe('Spielgeschichte', () => {
	it('fehlt der Ablauf, bleibt „Weiter“ dort stehen; nachts kommt ein Teil dazu', async () => {
		await render(SpielgeschichteFormular, { offen: true });
		await name().fill('Ballonfahrt');
		await weiter();
		const teile = page
			.getByRole('navigation', { name: 'Teile des Formulars' })
			.getByRole('listitem');
		await expect.poll(() => teile.elements().length).toBe(6);
		await page.getByRole('switch', { name: /^Spielt in der Nacht/ }).click();
		await expect.poll(() => teile.elements().length).toBe(7);
		await weiter(2);
		await page.getByRole('button', { name: 'Kapitel 2 entfernen' }).click();
		await page.getByRole('textbox', { name: 'Kapitel 1: Titel' }).fill('');
		await weiter();
		await expect.element(page.getByText('Beschreib mindestens ein Kapitel.')).toBeVisible();
	});
});
