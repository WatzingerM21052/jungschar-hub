/**
 * Küchenübersicht: Allergene und Ernährungsformen einer Aktion zusammengefasst.
 * Die Küche sieht zuerst nur Zahlen; Namen gibt es erst auf Nachfrage.
 */
import { allergene, type AllergenId } from './allergene';
import type { Anmeldung, Ernaehrung } from './demo/anmeldungen';

/** Was die Küche von einer Anmeldung braucht: Vorname, Allergene, Ernährung, sonst nichts. */
export type KuechenAngabe = Pick<Anmeldung, 'vorname' | 'allergene' | 'ernaehrung'>;

export type KuechenZeile = { id: AllergenId; name: string; anzahl: number; kinder: string[] };

/** Nur Allergene, die vorkommen, in der Reihenfolge der LMIV-Liste. */
export function allergenUebersicht(liste: KuechenAngabe[]): KuechenZeile[] {
	return allergene
		.map((a) => {
			const kinder = liste.filter((k) => k.allergene.includes(a.id)).map((k) => k.vorname);
			return { id: a.id, name: a.name, anzahl: kinder.length, kinder };
		})
		.filter((z) => z.anzahl > 0);
}

export function ernaehrungUebersicht(liste: KuechenAngabe[]): Record<Ernaehrung, number> {
	const zaehler: Record<Ernaehrung, number> = { alles: 0, vegetarisch: 0, vegan: 0 };
	for (const k of liste) zaehler[k.ernaehrung]++;
	return zaehler;
}

export const ohneAllergene = (liste: KuechenAngabe[]): number =>
	liste.filter((k) => k.allergene.length === 0).length;
