import { expect, it } from 'vitest';
import { fotoZeilen } from './fotoZeilen';

it.each([
	['11 Gemüsebrühe', '1 l Gemüsebrühe'],
	['1 1 Milch', '1 l Milch'],
	['1,5 | lauwarmes Wasser', '1,5 l lauwarmes Wasser'],
	['1/21 Milch', '1/2 l Milch'],
	['½ I Obers', '½ l Obers'],
	['21 Apfelsaft', '2 l Apfelsaft'],
	['3EL Öl', '3 EL Öl'],
	['2 Tl Salz', '2 TL Salz'],
	['3ELÖl', '3 EL Öl'],
	['3ELÖI', '3 EL Öl'],
	['½ TLSalz', '½ TL Salz'],
	['450gReis', '450 g Reis'],
	['1lMilch', '1 l Milch'],
	// Alles andere bleibt, wie es gelesen wurde.
	['11 Eier', '11 Eier'],
	['21 Erdäpfel', '21 Erdäpfel'],
	['250 ml Milch', '250 ml Milch'],
	['1 l Milch', '1 l Milch'],
	['1. Milch erwärmen', '1. Milch erwärmen'],
	['11 Milchbrötchen', '11 Milchbrötchen'],
	['Titel\n\n\n  Zeile ', 'Titel\nZeile']
])('%s', (ein, aus) => expect(fotoZeilen(ein)).toBe(aus));
