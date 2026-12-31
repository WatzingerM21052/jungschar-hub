/** „Ida“, „Ida und Max“ oder „Ida, Max und Lea“. */
export const undListe = (namen: readonly string[]): string =>
	namen.length < 2 ? (namen[0] ?? '') : `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)}`;
