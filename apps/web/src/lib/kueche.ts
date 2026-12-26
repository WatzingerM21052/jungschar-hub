/**
 * Küchenübersicht: Allergien und Ernährung einer Aktion zusammengefasst, für die
 * Testversion wie für echte Konten (Entscheidung 0017). Zuerst nur Zahlen, Namen
 * erst auf Nachfrage. Fehlende Angaben zählen immer eigens: Eine Lücke darf nie
 * wie „keine Allergien“ aussehen.
 */
import { allergene, type AllergenId } from './allergene';
import type { Ernaehrung, PlatzStatus } from './demo/anmeldungen';
import { mehrzahl } from './format';

export type KuechenZahlen = {
	/** Feste Plätze. Die Warteliste isst (noch) nicht mit. */
	gesamt: number;
	wartend: number;
	/** Ohne Notfallkarte oder ohne gültige Einwilligung: nachfragen. */
	ohneAngabe: number;
	/** Kinder mit mindestens einer eingetragenen Allergie. */
	mitAllergie: number;
	/** `offen`: Karte da, aber keine Ernährung gewählt. */
	ernaehrung: Record<Ernaehrung | 'offen', number>;
	allergene: Partial<Record<AllergenId, number>>;
	/** Karten mit Hinweis oder Medikament: Dort kann mehr stehen als die 14 Allergene. */
	hinweise: number;
};
/** Was die Küche von einem Kind braucht, sonst nichts. */
export type KuechenAngabe = {
	ohneAngabe: boolean;
	allergene: AllergenId[];
	ernaehrung: Ernaehrung | 'offen';
	hinweis: boolean;
};
export type KuechenKind = KuechenAngabe & { id: string; name: string };

export const leereZahlen = (): KuechenZahlen => ({
	gesamt: 0,
	wartend: 0,
	ohneAngabe: 0,
	mitAllergie: 0,
	ernaehrung: { alles: 0, vegetarisch: 0, vegan: 0, offen: 0 },
	allergene: {},
	hinweise: 0
});

export function kuechenZahlen(liste: readonly (KuechenAngabe & { status: PlatzStatus })[]) {
	const z = leereZahlen();
	for (const k of liste) {
		if (k.status === 'warteliste') {
			z.wartend++;
			continue;
		}
		z.gesamt++;
		if (k.ohneAngabe) {
			z.ohneAngabe++;
			continue;
		}
		z.ernaehrung[k.ernaehrung]++;
		if (k.allergene.length) z.mitAllergie++;
		if (k.hinweis) z.hinweise++;
		for (const a of k.allergene) z.allergene[a] = (z.allergene[a] ?? 0) + 1;
	}
	return z;
}

/** Nur Allergene, die vorkommen, in der Reihenfolge der gesetzlichen Liste. */
export const allergenZeilen = (z: Pick<KuechenZahlen, 'allergene'>) =>
	allergene
		.map((a) => ({ id: a.id, name: a.name, anzahl: z.allergene[a.id] ?? 0 }))
		.filter((a) => a.anzahl > 0);

export type NamenGruppe = { id: string; code?: AllergenId; titel: string; namen: string[] };
/** Namen nach Bedarf. Wer keine Angaben hat, steht zuoberst. */
export function namenGruppen(kinder: readonly KuechenKind[]): NamenGruppe[] {
	const wer = (f: (k: KuechenKind) => boolean) => kinder.filter(f).map((k) => k.name);
	const da = (f: (k: KuechenKind) => boolean) => wer((k) => !k.ohneAngabe && f(k));
	return [
		{ id: 'ohne', titel: 'Keine Angaben, bitte nachfragen', namen: wer((k) => k.ohneAngabe) },
		...allergene.map((a) => ({
			id: a.id,
			code: a.id,
			titel: a.name,
			namen: da((k) => k.allergene.includes(a.id))
		})),
		{ id: 'vegetarisch', titel: 'Vegetarisch', namen: da((k) => k.ernaehrung === 'vegetarisch') },
		{ id: 'vegan', titel: 'Vegan', namen: da((k) => k.ernaehrung === 'vegan') },
		{
			id: 'offen',
			titel: 'Ernährung nicht angegeben',
			namen: da((k) => k.ernaehrung === 'offen')
		},
		{
			id: 'hinweis',
			titel: 'Hinweis oder Medikament auf der Notfallkarte',
			namen: da((k) => k.hinweis)
		}
	].filter((g) => g.namen.length > 0);
}

export const kinderText = (n: number) => mehrzahl(n, 'Kind', 'Kinder');
