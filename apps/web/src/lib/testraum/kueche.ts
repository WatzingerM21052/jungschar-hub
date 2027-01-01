/**
 * Küchenübersicht vom Server (Entscheidung 0017). Er schickt sie in Seiten, weil
 * er jede Notfallkarte einzeln entschlüsselt. Hier gilt: alles oder nichts. Eine
 * Teilsumme würde Allergien verschweigen.
 */
import type { AllergenId } from '../allergene';
import type { Ernaehrung } from '../demo/anmeldungen';
import { leereZahlen, type KuechenKind, type KuechenZahlen } from '../kueche';
import { name } from './kinder';
import { ruf, type Antwort } from './konto';

type ZahlenSeite = KuechenZahlen & { seiten: number };
type NamenSeite = {
	seiten: number;
	/** Alle, die man leitet. */
	geleitet: number;
	andere: number;
	/** Kinder auf dieser Seite, auch die ohne besonderen Bedarf. */
	geprueft: number;
	kinder: {
		kind: string;
		vorname: string;
		nachname: string;
		karte: boolean;
		allergene: AllergenId[];
		ernaehrung: string;
		hinweis: boolean;
	}[];
};

async function alleSeiten<T extends { seiten: number }>(
	pfad: string,
	aktion: string,
	/** Gehören die Seiten zusammen, und fehlt niemand? */
	vollstaendig: (seiten: T[]) => boolean
): Promise<Antwort<T[]>> {
	// Meldet sich dazwischen jemand an oder ab, passen die Seiten nicht zusammen: einmal neu.
	for (let versuch = 0; versuch < 2; versuch++) {
		const erste = await ruf<T>(pfad, { aktion, seite: 0 }, 'kueche');
		if (erste.art !== 'ok') return erste;
		const rest = await Promise.all(
			Array.from({ length: erste.daten.seiten - 1 }, (_, i) =>
				ruf<T>(pfad, { aktion, seite: i + 1 }, 'kueche')
			)
		);
		const seiten = [erste.daten];
		let fehler: Exclude<Antwort<T>, { art: 'ok' }> | undefined;
		for (const r of rest) {
			if (r.art === 'ok') seiten.push(r.daten);
			else fehler ??= r;
		}
		if (!fehler && vollstaendig(seiten)) return { art: 'ok', daten: seiten };
		// Gebremst: nicht gleich noch einmal alles holen.
		if (fehler && (versuch || fehler.art === 'warten')) return fehler;
	}
	return { art: 'netz' };
}
const summe = <T>(liste: T[], f: (x: T) => number) => liste.reduce((s, x) => s + f(x), 0);
const personen = (z: KuechenZahlen) => z.ohneAngabe + summe(Object.values(z.ernaehrung), (n) => n);

export async function kuechenZahlenHolen(aktion: string): Promise<Antwort<KuechenZahlen>> {
	const r = await alleSeiten<ZahlenSeite>(
		'',
		aktion,
		(s) => s.every((x) => x.gesamt === s[0].gesamt) && summe(s, personen) === s[0].gesamt
	);
	if (r.art !== 'ok') return r;
	const z = { ...leereZahlen(), gesamt: r.daten[0].gesamt, wartend: r.daten[0].wartend };
	for (const s of r.daten) {
		z.ohneAngabe += s.ohneAngabe;
		z.mitAllergie += s.mitAllergie;
		z.hinweise += s.hinweise;
		for (const e of Object.keys(z.ernaehrung) as (keyof typeof z.ernaehrung)[])
			z.ernaehrung[e] += s.ernaehrung[e];
		for (const [a, n] of Object.entries(s.allergene) as [AllergenId, number][])
			z.allergene[a] = (z.allergene[a] ?? 0) + n;
	}
	return { art: 'ok', daten: z };
}

const ERNAEHRUNG: Record<string, Ernaehrung> = {
	'isst alles': 'alles',
	vegetarisch: 'vegetarisch',
	vegan: 'vegan'
};
/** `geleitet`: so viele der Angemeldeten leitet man selbst. */
export type KuechenNamen = { kinder: KuechenKind[]; andere: number; geleitet: number };
/** Jeder Aufruf steht am Server im Protokoll. */
export async function kuechenNamenHolen(aktion: string): Promise<Antwort<KuechenNamen>> {
	const r = await alleSeiten<NamenSeite>(
		'/namen',
		aktion,
		(s) =>
			s.every((x) => x.geleitet === s[0].geleitet) && summe(s, (x) => x.geprueft) === s[0].geleitet
	);
	if (r.art !== 'ok') return r;
	return {
		art: 'ok',
		daten: {
			andere: r.daten[0].andere,
			geleitet: r.daten[0].geleitet,
			kinder: r.daten
				.flatMap((s) => s.kinder)
				.map((k) => ({
					id: k.kind,
					name: name(k),
					ohneAngabe: !k.karte,
					allergene: k.allergene,
					ernaehrung: ERNAEHRUNG[k.ernaehrung] ?? ('offen' as const),
					hinweis: k.hinweis
				}))
				.sort((a, b) => a.name.localeCompare(b.name, 'de'))
		}
	};
}

/** Kennungen und Namen der Jungschar-Leitung, damit sie sich im Lager einteilen kann. */
export const lagerTeamHolen = () =>
	ruf<{ team: { id: string; name: string }[] }>('/team', {}, 'kueche');
