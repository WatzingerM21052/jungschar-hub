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
	{ id: 'caecilia', name: 'Cäcilia', text: 'Patronin der Musik', tag: '22. November' },
	{ id: 'petrus', name: 'Petrus', text: 'Fischer und erster Papst', tag: '29. Juni' },
	{ id: 'paulus', name: 'Paulus', text: 'Reiste und schrieb Briefe', tag: '29. Juni' },
	{ id: 'josef', name: 'Josef', text: 'Patron der Handwerker', tag: '19. März' },
	{ id: 'johannes', name: 'Johannes', text: 'Taufte Jesus im Jordan', tag: '24. Juni' },
	{
		id: 'maria-magdalena',
		name: 'Maria Magdalena',
		text: 'Erste Zeugin von Ostern',
		tag: '22. Juli'
	},
	{ id: 'jakobus', name: 'Jakobus', text: 'Patron der Pilger', tag: '25. Juli' },
	{ id: 'stephanus', name: 'Stephanus', text: 'Erster Märtyrer', tag: '26. Dezember' },
	{ id: 'laurentius', name: 'Laurentius', text: 'Diakon, half den Armen', tag: '10. August' },
	{ id: 'sebastian', name: 'Sebastian', text: 'Patron der Schützen', tag: '20. Jänner' },
	{ id: 'agnes', name: 'Agnes', text: 'Jung und standhaft', tag: '21. Jänner' },
	{ id: 'lucia', name: 'Lucia', text: 'Die Lichtbringerin', tag: '13. Dezember' },
	{ id: 'katharina', name: 'Katharina', text: 'Patronin der Gelehrten', tag: '25. November' },
	{ id: 'michael', name: 'Michael', text: 'Erzengel', tag: '29. September' },
	{ id: 'severin', name: 'Severin', text: 'Half den Menschen an der Donau', tag: '8. Jänner' },
	{ id: 'leopold', name: 'Leopold', text: 'Landespatron', tag: '15. November' },
	{ id: 'notburga', name: 'Notburga', text: 'Patronin der Bauern und Mägde', tag: '13. September' },
	{ id: 'hildegard', name: 'Hildegard', text: 'Kannte Kräuter und Musik', tag: '17. September' },
	{ id: 'antonius', name: 'Antonius', text: 'Hilft beim Suchen', tag: '13. Juni' },
	{ id: 'aloisius', name: 'Aloisius', text: 'Patron der Jugend', tag: '21. Juni' },
	{ id: 'bernadette', name: 'Bernadette', text: 'Das Mädchen von Lourdes', tag: '16. April' },
	{
		id: 'jaegerstaetter',
		name: 'Franz Jägerstätter',
		text: 'Seliger aus Oberösterreich, folgte seinem Gewissen',
		tag: '21. Mai'
	},
	{
		id: 'mutter-teresa',
		name: 'Mutter Teresa',
		text: 'Sorgte für die Ärmsten',
		tag: '5. September'
	},
	{
		id: 'carlo-acutis',
		name: 'Carlo Acutis',
		text: 'Jugendlicher, begeistert vom Programmieren',
		tag: '12. Oktober'
	}
] as const;

/** Ein selbst geschriebener Name steht mit dieser Marke in der Liste. */
const EIGEN = 'eigen:';
export const PATRON_MAX = 30;

export type Patron = { id: string; name: string; text?: string; tag?: string };
export const patron = (id: string | undefined): Patron | undefined =>
	id?.startsWith(EIGEN) ? { id, name: id.slice(EIGEN.length) } : PATRONE.find((p) => p.id === id);

/** Kennung zu einem selbst geschriebenen Namen, `null`: leer oder zu lang. */
export function eigenerPatron(eingabe: string): string | null {
	const name = eingabe.trim().replace(/\s+/g, ' ');
	if (!name || name.length > PATRON_MAX) return null;
	const klein = name.toLocaleLowerCase('de');
	return PATRONE.find((p) => p.name.toLocaleLowerCase('de') === klein)?.id ?? `${EIGEN}${name}`;
}
export const istEigen = (id: string | undefined): boolean => !!id?.startsWith(EIGEN);

/** Irgendeiner, den noch kein Team hat. `null`: Alle sind vergeben. */
export function patronVorschlag(
	vergeben: readonly string[],
	zufall: () => number = Math.random
): string | null {
	const frei = PATRONE.filter((p) => !vergeben.includes(p.id));
	return frei[Math.floor(zufall() * frei.length)]?.id ?? null;
}

/** „Team 2 · Florian“, ohne Patron nur „Team 2“. `patrone[0]` gehört zu Team 1. */
export const teamWort = (nr: number, patrone: readonly string[]): string => {
	const p = patron(patrone[nr - 1]);
	return p ? `Team ${nr} · ${p.name}` : `Team ${nr}`;
};
