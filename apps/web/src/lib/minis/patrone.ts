/**
 * Patrone für die Minis-Teams (Entscheidung 0047). Gespeichert wird die
 * Kennung, darum eine bestehende nie umbenennen.
 */
export const PATRONE = [
	{ id: 'tarzisius', name: 'Tarzisius', text: 'Patron der Minis', tag: '15. August' },
	{
		id: 'florian',
		name: 'Florian',
		text: 'Patron der Feuerwehr und Oberösterreichs',
		tag: '4. Mai'
	},
	{ id: 'martin', name: 'Martin', text: 'Teilte seinen Mantel', tag: '11. November' },
	{ id: 'nikolaus', name: 'Nikolaus', text: 'Freund der Kinder', tag: '6. Dezember' },
	{
		id: 'franziskus',
		name: 'Franziskus',
		text: 'Freund der Tiere und der Armen',
		tag: '4. Oktober'
	},
	{ id: 'klara', name: 'Klara', text: 'Lebte einfach und froh', tag: '11. August' },
	{ id: 'elisabeth', name: 'Elisabeth', text: 'Half Kranken und Armen', tag: '19. November' },
	{ id: 'barbara', name: 'Barbara', text: 'Patronin der Bergleute', tag: '4. Dezember' },
	{ id: 'georg', name: 'Georg', text: 'Der mit dem Drachen', tag: '23. April' },
	{ id: 'christophorus', name: 'Christophorus', text: 'Patron der Reisenden', tag: '24. Juli' },
	{ id: 'don-bosco', name: 'Don Bosco', text: 'Freund der Jugend', tag: '31. Jänner' },
	{ id: 'caecilia', name: 'Cäcilia', text: 'Patronin der Musik', tag: '22. November' }
] as const;

export const patron = (id: string | undefined) => PATRONE.find((p) => p.id === id);

/** „Team 2 · Florian“, ohne Patron nur „Team 2“. `patrone[0]` gehört zu Team 1. */
export const teamWort = (nr: number, patrone: readonly string[]): string => {
	const p = patron(patrone[nr - 1]);
	return p ? `Team ${nr} · ${p.name}` : `Team ${nr}`;
};
