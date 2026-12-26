import type { AbzeichenArt } from '../demo/gruppen';
import { eingetragenSeit, familie, gruppenText, seitFuer } from '../demo/familie.svelte';
import { demo } from '../demo/zustand.svelte';
import { dabeiSeitVon, seitAngaben, type SeitAngaben } from '../meinkind/ausweis';
import { geraet } from '../testraum/art';
import { passHolen, type PassStand } from '../testraum/gruppe';
import type { VergebenesAbzeichen } from '../verwaltung/modell';
import type { PassAbzeichen } from './blaetter';

/*
 * Der Abenteuer-Pass der eigenen Kinder: in der Testversion aus dem
 * Demo-Speicher, bei echten Konten vom Server (Entscheidung 0018).
 */
export type PassKind = {
	id: string;
	vorname: string;
	farbe: string;
	/** „Füchse + Minis“ */
	gruppen: string;
	seit: string;
	angaben: SeitAngaben;
	abzeichen: PassAbzeichen[];
};

const FARBEN = ['var(--farbe-kind-1)', 'var(--farbe-kind-2)', 'var(--farbe-kind-3)'];
let amServer = $state.raw<PassStand | null>();

/** `undefined`: lädt noch, `null`: nicht erreichbar. */
export const passGeladen = (): true | null | undefined =>
	!geraet.echt || amServer ? true : (amServer as null | undefined);
export async function passLaden(): Promise<void> {
	amServer = undefined;
	amServer = await passHolen();
}

function blaetter(
	vergaben: readonly VergebenesAbzeichen[],
	katalog: Readonly<Record<string, AbzeichenArt>>
): PassAbzeichen[] {
	// Dasselbe Abzeichen kann jedes Jahr wiederkommen: eigene ID je Vergabe.
	const schon: Record<string, number> = {};
	return vergaben.flatMap((v) => {
		// Auch aus dem Katalog gelöschte Abzeichen bleiben im Pass (User 30.11.).
		const art = katalog[v.id];
		if (!art) return [];
		const n = schon[art.id] ?? 0;
		schon[art.id] = n + 1;
		return [
			{
				id: n ? `${art.id}~${n}` : art.id,
				titel: art.titel,
				datum: v.datum,
				wofuer: art.wofuer,
				beschreibung: art.beschreibung,
				motiv: art.motiv ?? art.id
			}
		];
	});
}

/** Die Kinder mit ihrem Pass. Leer: Für dieses Konto gibt es keinen. */
export function passKinder(stichtag: string): PassKind[] {
	// Katalog einmal nachschlagbar machen: bei Tausenden Abzeichen spürbar schneller.
	const nachId = (arten: readonly AbzeichenArt[]): Record<string, AbzeichenArt> =>
		Object.fromEntries(arten.map((a) => [a.id, a]));
	if (!geraet.echt) {
		if (demo.rolle !== 'eltern') return [];
		const katalog = nachId(demo.abzeichenKatalog);
		return familie.kinder.map((k) => {
			const abzeichen = blaetter(demo.abzeichen[k.id] ?? [], katalog);
			const tage = abzeichen.map((a) => a.datum);
			return {
				id: k.id,
				vorname: k.vorname,
				farbe: k.farbe,
				gruppen: gruppenText(k),
				// Beitritt: eingetragen, sonst erstes Abzeichen, sonst Start des Jungscharjahrs.
				seit: dabeiSeitVon(eingetragenSeit(k.id), tage, stichtag),
				angaben: seitFuer(k.id, tage, stichtag),
				abzeichen
			};
		});
	}
	if (!amServer) return [];
	const { kinder, vergaben } = amServer;
	const katalog = nachId(amServer.katalog);
	return kinder.map((k, i) => {
		const abzeichen = blaetter(
			vergaben.filter((v) => v.kind === k.id),
			katalog
		);
		const tage = abzeichen.map((a) => a.datum);
		return {
			id: k.id,
			vorname: k.vorname,
			farbe: FARBEN[i % FARBEN.length],
			gruppen: k.gruppen.join(' + '),
			seit: dabeiSeitVon(undefined, tage, stichtag),
			angaben: seitAngaben([], undefined, undefined, tage, stichtag),
			abzeichen
		};
	});
}
