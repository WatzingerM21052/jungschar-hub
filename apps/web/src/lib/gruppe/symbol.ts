/**
 * Symbol einer Gruppe: leer, ein Emoji, `motiv:<Aufnäher>` oder ein eigenes Bild
 * `eigen:<Kennung>` (Entscheidung 0028). Server und App lesen das gleich.
 */
const MOTIV = /^motiv:[a-z0-9-]{1,40}$/;
export const istMotiv = (symbol: string): boolean => MOTIV.test(symbol);
export const motivAus = (symbol: string): string | undefined =>
	istMotiv(symbol) ? symbol.slice('motiv:'.length) : undefined;
/** Fürs Davorschreiben in Listen: nur ein Emoji, sonst nichts. */
export const gruppenEmoji = (symbol: string | undefined): string =>
	symbol && !symbol.includes(':') ? symbol.trim() : '';
