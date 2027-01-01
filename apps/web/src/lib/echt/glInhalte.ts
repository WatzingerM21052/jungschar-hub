/**
 * Was Gruppenleitungen von den Inhalten des echten Betriebs haben (Entscheidung
 * 0036). Server und App lesen dieselben Listen. Neue Sammlungen sehen und
 * ändern sie erst, wenn sie hier stehen.
 */
/** Diese ändern sie. Bei Terminen und Lager prüft der Server dazu jeden Datensatz. */
export const GL_SCHREIBT: readonly string[] = [
	...['abgesagt', 'eigeneTermine', 'termine', 'termineGeloescht'],
	...['gruppenstunden', 'spiele', 'spielgeschichten', 'materialkiste'],
	...['lagerorga', 'lagerplaene', 'rezepte', 'rezeptSammlungen']
];
/** Diese sehen sie. Elternbriefe und Elternabende bereitet nur die Verwaltung vor. */
export const GL_LIEST: readonly string[] = [
	...GL_SCHREIBT,
	...['_info', 'abzeichenKatalog', 'aktionen']
];
