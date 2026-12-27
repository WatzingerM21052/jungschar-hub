import type { Rezept } from '#lib/demo/rezepte.ts';

/* Rezeptsuche: Was im Namen steht, kommt vor dem, was nur als Zutat vorkommt.
   „Butter“ findet so zuerst die Butterkekse und nicht jeden Kuchen mit Butter. */

const klein = (t: string) =>
	t.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();

type Gesucht = Pick<Rezept, 'name' | 'zutaten'>;

/** Ab diesem Rang kommt mindestens ein Suchwort nur in den Zutaten vor. */
const NUR_ZUTAT = 3;

/** 0 = Name beginnt damit, 1 = ein Wort im Namen beginnt damit, 2 = steht irgendwo im Namen. */
function rang(r: Gesucht, worte: string[], ganz: string): number {
	const name = klein(r.name);
	if (name.startsWith(ganz)) return 0;
	let schlechtester = 0;
	for (const w of worte) {
		const stelle = ` ${name.replace(/[^\p{L}\p{N}]+/gu, ' ')}`.includes(` ${w}`)
			? 1
			: name.includes(w)
				? 2
				: r.zutaten.some((z) => klein(z.name).includes(w))
					? NUR_ZUTAT
					: Infinity;
		schlechtester = Math.max(schlechtester, stelle);
	}
	return schlechtester;
}

/**
 * Sucht nach Name und Zutat. Jedes Wort muss vorkommen. Innerhalb eines Rangs bleibt die
 * Reihenfolge der Liste erhalten, `imNamen` sagt, wie viele Treffer vorne ihren Namen treffen.
 */
export function rezepteSuchen<T extends Gesucht>(
	liste: T[],
	suche: string
): { treffer: T[]; imNamen: number } {
	const ganz = klein(suche);
	if (!ganz) return { treffer: liste, imNamen: liste.length };
	const worte = ganz.split(' ');
	const mitRang = liste
		.map((r) => ({ r, rang: rang(r, worte, ganz) }))
		.filter((x) => x.rang < Infinity)
		.toSorted((a, b) => a.rang - b.rang);
	return {
		treffer: mitRang.map((x) => x.r),
		imNamen: mitRang.filter((x) => x.rang < NUR_ZUTAT).length
	};
}
