/**
 * Küchenübersicht: Allergene und Ernährungsformen einer Aktion zusammengefasst.
 * Die Küche sieht zuerst nur Zahlen; Namen gibt es erst auf Nachfrage.
 */
import { allergene, type AllergenId } from './allergene';
import type { Anmeldung, Ernaehrung } from './demo/anmeldungen';

export type KuechenZeile = { id: AllergenId; name: string; anzahl: number; kinder: string[] };

/** Nur Allergene, die vorkommen, in der Reihenfolge der LMIV-Liste. */
export function allergenUebersicht(liste: Anmeldung[]): KuechenZeile[] {
	return allergene
		.map((a) => {
			const kinder = liste.filter((k) => k.allergene.includes(a.id)).map((k) => k.vorname);
			return { id: a.id, name: a.name, anzahl: kinder.length, kinder };
		})
		.filter((z) => z.anzahl > 0);
}

export function ernaehrungUebersicht(liste: Anmeldung[]): Record<Ernaehrung, number> {
	const zaehler: Record<Ernaehrung, number> = { alles: 0, vegetarisch: 0, vegan: 0 };
	for (const k of liste) zaehler[k.ernaehrung]++;
	return zaehler;
}

export const ohneAllergene = (liste: Anmeldung[]): number =>
	liste.filter((k) => k.allergene.length === 0).length;
