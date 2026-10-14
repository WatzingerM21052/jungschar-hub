/**
 * Die 14 Hauptallergene laut LMIV (Verordnung (EU) Nr. 1169/2011, Anhang II).
 * Die Buchstaben-Codes sind in Österreich auf Speisekarten üblich.
 */
export const allergene = [
	{ id: 'A', name: 'Gluten' },
	{ id: 'B', name: 'Krebstiere' },
	{ id: 'C', name: 'Eier' },
	{ id: 'D', name: 'Fisch' },
	{ id: 'E', name: 'Erdnüsse' },
	{ id: 'F', name: 'Soja' },
	{ id: 'G', name: 'Milch (inkl. Laktose)' },
	{ id: 'H', name: 'Schalenfrüchte (Nüsse)' },
	{ id: 'L', name: 'Sellerie' },
	{ id: 'M', name: 'Senf' },
	{ id: 'N', name: 'Sesam' },
	{ id: 'O', name: 'Schwefeldioxid und Sulfite' },
	{ id: 'P', name: 'Lupinen' },
	{ id: 'R', name: 'Weichtiere' }
] as const;

export type AllergenId = (typeof allergene)[number]['id'];

export const allergenName = (id: AllergenId): string =>
	allergene.find((a) => a.id === id)?.name ?? id;
