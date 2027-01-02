/** Dieselbe Prüfung in der App und am Server. */
export const telefonGueltig = (t: string): boolean =>
	/^[\d +()/-]+$/.test(t.trim()) && /\d/.test(t);
