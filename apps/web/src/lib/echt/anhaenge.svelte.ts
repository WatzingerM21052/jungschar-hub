import { SvelteMap } from 'svelte/reactivity';
import { anhaengeHolen, type Anhang, type AnhangOrt } from '../testraum/anhaenge';

/*
 * Anhänge des echten Kontos (Entscheidung 0029), nur im Speicher der Seite.
 * Dienste der Minis kommen auf einmal, sonst fragte jede Karte einzeln.
 */
const da = new SvelteMap<string, Anhang[]>();
const schluessel = (sammlung: AnhangOrt, ziel: string) => `${sammlung}/${ziel}`;

/** `undefined`: noch nicht geladen oder gerade nicht erreichbar. */
export const anhaenge = (sammlung: AnhangOrt, ziel: string): Anhang[] | undefined =>
	da.get(schluessel(sammlung, ziel)) ??
	(sammlung === 'extras' && da.has('extras') ? [] : undefined);

export async function anhaengeLaden(sammlung: AnhangOrt, ziel: string): Promise<boolean> {
	const e = await anhaengeHolen(sammlung, sammlung === 'extras' ? undefined : ziel);
	if (!e) return false;
	if (sammlung !== 'extras') {
		da.set(schluessel(sammlung, ziel), e.anhaenge);
		return true;
	}
	for (const k of [...da.keys()]) if (k.startsWith('extras/')) da.delete(k);
	da.set('extras', []);
	for (const a of e.anhaenge) {
		const k = schluessel(sammlung, a.ziel);
		da.set(k, [...(da.get(k) ?? []), a]);
	}
	return true;
}
/** Beim Ausloggen und für Tests. */
export const anhaengeVergessen = (): void => da.clear();
