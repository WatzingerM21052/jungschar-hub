/** Vorlagen für Fundstücke. Eigene Datei, weil auch der Server die Liste prüft. */
export const fundBilder = ['flasche', 'kappe', 'schuh', 'jacke', 'federpennal'] as const;
export type FundBild = (typeof fundBilder)[number];
