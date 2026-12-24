/** Eingaben der Notfallkarte prüfen und aufräumen, gleich für Testversion und Server. */
import type { Kontaktperson } from './modell';

export type KontaktFehler = { name?: string; telefon?: string };
const ausgefuellt = (k: Kontaktperson) => !!(k.name.trim() || k.telefon.trim());

/** Fehler je Kontakt: Name und Telefon gehören zusammen, einer von beiden ist Pflicht. */
export const kontaktFehler = (kontakte: readonly Kontaktperson[]): KontaktFehler[] =>
	kontakte.map((k, i) => {
		if (i === 0 && !kontakte.some(ausgefuellt))
			return { name: 'Bitte trag mindestens einen Notfallkontakt ein.' };
		if (!ausgefuellt(k)) return {};
		return {
			name: k.name.trim() ? undefined : 'Bitte gib einen Namen an.',
			telefon: !k.telefon.trim()
				? 'Bitte gib eine Telefonnummer an.'
				: /^[\d +()/-]+$/.test(k.telefon.trim())
					? undefined
					: 'Bitte nur Ziffern, Leerzeichen und + ( ) / - verwenden.'
		};
	});

export const kontakteFertig = (kontakte: readonly Kontaktperson[]): Kontaktperson[] =>
	kontakte.filter(ausgefuellt).map((k) => ({
		name: k.name.trim(),
		beziehung: k.beziehung.trim(),
		telefon: k.telefon.trim()
	}));

/** Setzt den Fokus auf das erste Feld mit Fehler. `false`: Es gibt keinen. */
export function fehlerFokus(fehler: readonly KontaktFehler[], id: string): boolean {
	const i = fehler.findIndex((f) => f.name || f.telefon);
	if (i < 0) return false;
	document.getElementById(`notfall-${fehler[i].name ? 'name' : 'telefon'}-${i}-${id}`)?.focus();
	return true;
}
