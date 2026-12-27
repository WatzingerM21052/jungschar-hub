import type { Fundstueck } from './demo/fundbuero';
import {
	demo,
	fundAustragen,
	fundLoeschen,
	fundMelden,
	fundMelder,
	fundMeldungZurueckziehen,
	fundSpeichern,
	type FundDaten,
	type Umkehr
} from './demo/zustand.svelte';
import { fundLaden, serverFunde } from './echt/fund.svelte';
import { melden } from './meldung.svelte';
import { geraet } from './testraum/art';
import { fundMeldungSenden, fundSenden, fundWegSenden } from './testraum/fund';
import { fehlerText, type Antwort } from './testraum/konto';

/*
 * Das Fundbüro für die Oberfläche: dieselben Aufrufe für Testversion und
 * echtes Konto (Entscheidung 0023). Alle sehen, dass sich jemand gemeldet hat,
 * wer es war, steht nur bei der Leitung.
 */
export type Fund = Fundstueck & {
	gemeldet: boolean;
	vonMir: boolean;
	meldungen: { name: string; am: number | null }[];
};
/** `fehler`: Text für den Dialog. Sonst hat es geklappt, meist mit „Rückgängig“. */
export type Erledigt = { fehler: string } | { fehler?: undefined; umkehr?: () => unknown };

const NICHT_DA = 'Das Fundstück gibt es nicht mehr. Vielleicht hat es schon jemand ausgetragen.';

export const fundLeitung = (): boolean =>
	geraet.echt ? !!serverFunde()?.leitung : demo.rolle === 'leitung';

/** `null`: noch nicht geladen. */
export function funde(): Fund[] | null {
	if (geraet.echt)
		return serverFunde()?.fundstuecke.map((f) => ({ ...f, meldungen: f.meldungen ?? [] })) ?? null;
	const leitung = fundLeitung();
	return demo.fundstuecke.map((f) => {
		const wer = fundMelder(f.id);
		return {
			...f,
			gemeldet: demo.fundGemeldet.includes(f.id),
			vonMir: !leitung && wer.includes(demo.kontoId ?? 'gast'),
			meldungen: leitung
				? wer.map((id) => ({
						name: demo.konten.find((k) => k.id === id)?.name ?? 'Familie',
						am: null
					}))
				: []
		};
	});
}

/** Danach gilt immer die Liste vom Server, auch nach einem Fehler. */
async function amServer(e: Promise<Antwort<unknown>>): Promise<string | undefined> {
	const antwort = await e;
	await fundLaden();
	if (antwort.art === 'ok') return undefined;
	return antwort.art === 'nicht-gefunden' ? NICHT_DA : fehlerText(antwort);
}
const zurueck = (e: () => Promise<Antwort<unknown>>) => async () => {
	const fehler = await amServer(e());
	if (fehler) melden(fehler);
};
async function erledigen(
	hin: () => Promise<Antwort<unknown>>,
	her: () => Promise<Antwort<unknown>>
): Promise<Erledigt> {
	const fehler = await amServer(hin());
	return fehler ? { fehler } : { umkehr: zurueck(her) };
}
const vonDemo = (umkehr: Umkehr | null): Erledigt => (umkehr ? { umkehr } : { fehler: NICHT_DA });

/** „Das gehört uns!“ */
export const gehoertUns = async (id: string): Promise<Erledigt> =>
	geraet.echt
		? erledigen(
				() => fundMeldungSenden(id, true),
				() => fundMeldungSenden(id, false)
			)
		: vonDemo(fundMelden(id));

export async function meldungZuruecknehmen(id: string): Promise<Erledigt> {
	if (!geraet.echt) {
		fundMeldungZurueckziehen(id);
		return {};
	}
	const fehler = await amServer(fundMeldungSenden(id, false));
	return fehler ? { fehler } : {};
}

export const austragen = async (
	id: string,
	art: 'abgeholt' | 'weitergegeben' = 'abgeholt'
): Promise<Erledigt> =>
	geraet.echt
		? erledigen(
				() => fundWegSenden(id, art),
				() => fundWegSenden(id, null)
			)
		: vonDemo(fundAustragen(id, art));

export const loeschen = async (id: string): Promise<Erledigt> =>
	geraet.echt
		? erledigen(
				() => fundWegSenden(id, 'geloescht'),
				() => fundWegSenden(id, null)
			)
		: vonDemo(fundLoeschen(id));

/** `neueId`: bleibt bei einem zweiten Versuch gleich, damit nichts doppelt hängt. */
export async function speichern(
	daten: FundDaten,
	{ id, neueId }: { id?: string; neueId: string }
): Promise<Erledigt> {
	if (!geraet.echt) return fundSpeichern(daten, id) ? {} : { fehler: NICHT_DA };
	const fehler = await amServer(fundSenden(id ?? neueId, !id, daten));
	return fehler ? { fehler } : {};
}
