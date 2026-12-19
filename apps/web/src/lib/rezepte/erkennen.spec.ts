import { describe, expect, it } from 'vitest';
import {
	DATEI_FORMAT,
	abteilungFuer,
	ernaehrungAus,
	isoDauer,
	rezeptAusText,
	rezepteAlsDatei,
	rezepteAusDatei,
	rezepteAusHtml,
	zahlLesen,
	zutatAusZeile
} from './erkennen';

/* Rezepte erkennen (Block E2b, 19.12.): Testtexte selbst geschrieben. */
const z = (zeile: string, portionen = 1) => zutatAusZeile(zeile, portionen)?.zutat;

describe('Zahlen und Zutatenzeilen', () => {
	it('liest Komma, Brüche, gemischte Brüche und Zeichen', () => {
		expect(zahlLesen('1,5')).toBe(1.5);
		expect(zahlLesen('1/2')).toBe(0.5);
		expect(zahlLesen('1 1/2')).toBe(1.5);
		expect(zahlLesen('½')).toBe(0.5);
		expect(zahlLesen('2½')).toBe(2.5);
		expect(zahlLesen('3/0')).toBe(0);
	});

	it('rechnet Einheiten in g, ml und Stück je Portion um', () => {
		expect(z('500 g Mehl', 4)).toEqual({
			name: 'Mehl',
			menge: 125,
			einheit: 'g',
			abteilung: 'Trockenware'
		});
		expect(z('1,5 kg Erdäpfel', 10)).toMatchObject({
			menge: 150,
			einheit: 'g',
			abteilung: 'Obst & Gemüse'
		});
		expect(z('1/2 l Milch', 2)).toMatchObject({
			menge: 250,
			einheit: 'ml',
			abteilung: 'Kühlregal'
		});
		expect(z('25 dag Topfen')).toMatchObject({ menge: 250, einheit: 'g' });
		expect(z('2 dl Obers')).toMatchObject({ menge: 200, einheit: 'ml' });
		expect(z('4 Eier', 4)).toMatchObject({ name: 'Eier', menge: 1, einheit: 'Stk' });
		expect(z('2–3 Zwiebeln')).toMatchObject({ menge: 3, einheit: 'Stk' });
		expect(z('500g Faschiertes')).toMatchObject({
			menge: 500,
			einheit: 'g',
			abteilung: 'Fleisch & Wurst'
		});
	});

	it('Löffel: Flüssiges in ml, sonst g', () => {
		expect(z('2 EL Olivenöl')).toMatchObject({
			menge: 30,
			einheit: 'ml',
			abteilung: 'Gewürze & Öl'
		});
		expect(z('1 TL Zucker')).toMatchObject({ menge: 5, einheit: 'g' });
		expect(z('3 Essl. Essig')).toMatchObject({ menge: 45, einheit: 'ml' });
	});

	it('Packung, Dose, Zehe werden Stück mit dem Wort im Namen', () => {
		expect(z('1 Dose passierte Tomaten')).toMatchObject({
			name: 'Dose passierte Tomaten',
			einheit: 'Stk',
			abteilung: 'Konserven & Gläser'
		});
		expect(z('2 Zehen Knoblauch')).toMatchObject({ name: 'Zehe Knoblauch', menge: 2 });
		expect(z('1 Pkg. Vanillezucker')).toMatchObject({ name: 'Packung Vanillezucker' });
	});

	it('Prise, etwas und Zeilen ohne Menge: nach Bedarf (0)', () => {
		expect(z('1 Prise Salz')).toMatchObject({ name: 'Salz', menge: 0 });
		expect(z('Salz und Pfeffer')).toMatchObject({ name: 'Salz und Pfeffer', menge: 0 });
		expect(z('Öl zum Braten')).toMatchObject({ name: 'Öl', menge: 0 });
		expect(z('etwas Petersilie')).toMatchObject({ name: 'Petersilie', menge: 0 });
		expect(zutatAusZeile('Salz', 1)!.mitMenge).toBe(false);
		expect(zutatAusZeile('  - ', 1)).toBeNull();
	});

	it('Spiegelstriche und Nummern fallen weg', () => {
		expect(z('- 200 g Reis')).toMatchObject({ name: 'Reis', menge: 200 });
		expect(z('• 1 Bund Petersilie')).toMatchObject({ name: 'Bund Petersilie' });
	});
});

describe('Wörterbuch', () => {
	it('Abteilungen ohne Fallen', () => {
		expect(abteilungFuer('Kichererbsen')).toBe('Konserven & Gläser');
		expect(abteilungFuer('Erbsen')).toBe('Tiefkühl');
		expect(abteilungFuer('Petersilie, gehackt')).toBe('Obst & Gemüse');
		expect(abteilungFuer('Sonnenblumenöl')).toBe('Gewürze & Öl');
		expect(abteilungFuer('Klopapier')).toBe('Sonstiges');
	});

	it('Allergene und Ernährung als Vorschlag', () => {
		expect(ernaehrungAus(['Spaghetti', 'Faschiertes', 'Parmesan'])).toEqual({
			allergene: ['A', 'G'],
			vegetarisch: false,
			vegan: false
		});
		expect(ernaehrungAus(['Reis', 'Kokosmilch', 'Erdnüsse', 'Muskatnuss'])).toEqual({
			allergene: ['E'],
			vegetarisch: true,
			vegan: true
		});
		expect(ernaehrungAus(['Mehl', 'Eier', 'Milch'])).toMatchObject({
			allergene: ['A', 'C', 'G'],
			vegetarisch: true,
			vegan: false
		});
		// „gehackt“ ist kein Fleisch.
		expect(ernaehrungAus(['Zwiebel, gehackt']).vegetarisch).toBe(true);
	});
});

describe('Text', () => {
	it('mit Überschriften, Personenzahl, Dauer und gebrochenen Zeilen', () => {
		const r = rezeptAusText(`Kaiserschmarrn für die Lagerküche
Zubereitungszeit: 40 Min.
Zutaten für 8 Personen
400 g Mehl
1 l Milch
8 Eier
1 Prise Salz
Butter zum Ausbacken
Zubereitung
1. Mehl, Milch und Eier zu einem glatten
Teig verrühren und kurz rasten lassen.
2. In einer Pfanne in Butter backen.
3. Mit zwei Gabeln zerreißen.`)!;
		expect(r.name).toBe('Kaiserschmarrn für die Lagerküche');
		expect(r.portionen).toBe(8);
		expect(r.dauer).toBe(40);
		expect(r.zutaten.map((x) => [x.name, x.menge, x.einheit])).toEqual([
			['Mehl', 50, 'g'],
			['Milch', 125, 'ml'],
			['Eier', 1, 'Stk'],
			['Salz', 0, 'Stk'],
			['Butter', 0, 'Stk']
		]);
		expect(r.zubereitung).toEqual([
			'Mehl, Milch und Eier zu einem glatten Teig verrühren und kurz rasten lassen.',
			'In einer Pfanne in Butter backen.',
			'Mit zwei Gabeln zerreißen.'
		]);
		expect(r).toMatchObject({ vegetarisch: true, vegan: false, allergene: ['A', 'C', 'G'] });
		expect(r.hinweise.join(' ')).toMatch(/nach Bedarf/);
	});

	it('ohne Überschriften: Mengenzeilen sind Zutaten, Sätze danach Schritte', () => {
		const r = rezeptAusText(`Linsen-Dal

Ein schnelles Essen für kalte Tage.
300 g rote Linsen
1 Dose Kokosmilch
2 TL Currypulver
Linsen waschen und mit Kokosmilch aufkochen.
Curry dazu und 15 Minuten köcheln.`)!;
		expect(r.name).toBe('Linsen-Dal');
		expect(r.portionen).toBe(4);
		expect(r.hinweise[0]).toMatch(/Keine Personenzahl/);
		expect(r.zutaten.map((x) => x.name)).toEqual(['Rote Linsen', 'Dose Kokosmilch', 'Currypulver']);
		expect(r.zutaten[0].menge).toBe(75);
		expect(r.zubereitung).toHaveLength(2);
		expect(r).toMatchObject({ vegetarisch: true, vegan: true });
	});

	it('Zwischenüberschriften in den Zutaten werden übersprungen', () => {
		const r = rezeptAusText(`Palatschinken
für 4 Portionen
Zutaten
Für den Teig:
200 g Mehl
Für die Fülle:
1 Glas Marmelade`)!;
		expect(r.zutaten.map((x) => x.name)).toEqual(['Mehl', 'Glas Marmelade']);
	});

	it('leerer Text gibt nichts, Text ohne Titel einen Hinweis', () => {
		expect(rezeptAusText('  \n \n')).toBeNull();
		const r = rezeptAusText('200 g Reis\n1 l Wasser')!;
		expect(r.name).toBe('Neues Rezept');
		expect(r.hinweise).toContain('Kein Titel gefunden.');
	});
});

describe('schema.org und Dateien', () => {
	const seite = `<html><head><script type="application/ld+json">
{"@context":"https://schema.org","@graph":[{"@type":"WebPage"},{"@type":["Recipe"],"name":"Gemüse&shy;suppe &amp; Brot",
"recipeYield":["6 Portionen"],"totalTime":"PT1H15M","url":"https://example.org/suppe",
"recipeIngredient":["600 g Karotten","1 l Gemüsebrühe","<b>2</b> Semmeln"],
"recipeInstructions":[{"@type":"HowToSection","itemListElement":[{"@type":"HowToStep","text":"Gemüse <i>schneiden</i>."},{"@type":"HowToStep","text":"Kochen."}]}]}]}
</script><script type="application/ld+json">{kaputt</script></head></html>`;

	it('liest ein Recipe aus JSON-LD, auch in @graph und Abschnitten, ohne HTML', () => {
		const [r] = rezepteAusHtml(seite);
		expect(r.name).toBe('Gemüsesuppe & Brot');
		expect(r.portionen).toBe(6);
		expect(r.dauer).toBe(75);
		expect(r.quelle).toBe('https://example.org/suppe');
		expect(r.zutaten.map((x) => [x.name, x.menge, x.einheit])).toEqual([
			['Karotten', 100, 'g'],
			['Gemüsebrühe', 166.667, 'ml'],
			['Semmeln', 0.333, 'Stk']
		]);
		expect(r.zubereitung).toEqual(['Gemüse schneiden.', 'Kochen.']);
		expect(rezepteAusHtml('<p>kein Rezept</p>')).toEqual([]);
	});

	it('ISO-Dauer', () => {
		expect(isoDauer('PT45M')).toBe(45);
		expect(isoDauer('PT2H')).toBe(120);
		expect(isoDauer('P1DT')).toBe(1440);
		expect(isoDauer('kaputt')).toBeUndefined();
	});

	it('Export und Import der Sammlung', () => {
		const datei = rezepteAlsDatei([
			{
				name: 'Probe',
				vegetarisch: true,
				vegan: false,
				allergene: ['G'],
				mahlzeiten: ['Abend'],
				portionen: 1,
				zutaten: [{ name: 'Käse', menge: 30, einheit: 'g', abteilung: 'Kühlregal' }],
				zubereitung: ['Reiben.']
			}
		]);
		expect(JSON.parse(datei).format).toBe(DATEI_FORMAT);
		const { rezepte, fehler } = rezepteAusDatei(datei);
		expect(fehler).toBeUndefined();
		expect(rezepte[0]).toMatchObject({ name: 'Probe', allergene: ['G'], zubereitung: ['Reiben.'] });
	});

	it('Datei: Fehler verständlich, Grenzen eingehalten', () => {
		expect(rezepteAusDatei('{nicht json').fehler).toMatch(/kein gültiges JSON/);
		expect(rezepteAusDatei('{"a":1}').fehler).toMatch(/keine Rezepte/);
		expect(
			rezepteAusDatei(JSON.stringify({ format: DATEI_FORMAT, version: 2, rezepte: [] })).fehler
		).toMatch(/neueren Version/);
		const viele = JSON.stringify(Array.from({ length: 501 }, (_, i) => ({ name: `R${i}` })));
		const r = rezepteAusDatei(viele);
		expect(r.rezepte).toHaveLength(500);
		expect(r.fehler).toMatch(/ersten 500/);
		expect(rezepteAusDatei('x'.repeat(2 * 1024 * 1024 + 1)).fehler).toMatch(/2 MB/);
		// Eine gespeicherte Webseite geht auch.
		expect(rezepteAusDatei(seite).rezepte).toHaveLength(1);
	});
});
