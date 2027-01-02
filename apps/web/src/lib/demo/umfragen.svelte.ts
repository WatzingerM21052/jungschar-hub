/*
 * Umfragen (Entscheidung 0052): die eine Stelle, die zwischen Testversion und
 * echtem Konto unterscheidet.
 */
import { tagSchluessel } from '../kalender';
import { neueKennung } from '../kennung';
import { tagPlus } from '../minis/dienstwochen';
import { geraet } from '../testraum/art';
import { fehlerText, type Antwort } from '../testraum/konto';
import {
	amServerStimmen,
	amServerUmfrage,
	amServerUmfrageLoeschen,
	umfragenHolen
} from '../testraum/umfragen';
import {
	UMFRAGE_NACHHER_TAGE,
	umfrageGeprueft,
	type Umfrage,
	type UmfrageEingabe
} from '../umfragen';
import { briefDarfSchreiben, briefGruppenErlaubt } from './elternbriefeAktionen.svelte';
import { meineKinder } from './familie.svelte';
import { gruppenName } from './gruppenNamen.svelte';
import { meinKonto } from './meinKonto.svelte';
import { demo, demoJetzt } from './zustand.svelte';

/** In der Testversion gespeichert, die Stimmen liegen getrennt davon. */
export type DemoUmfrage = Pick<
	Umfrage,
	'id' | 'frage' | 'antworten' | 'mehrfach' | 'bis' | 'von'
> & {
	gruppen: string[];
};

const stand = $state<{ liste: Umfrage[] }>({ liste: [] });
let anfrage = 0;
/** Ohne Netz bleibt der letzte Stand. */
export async function umfragenLaden(): Promise<void> {
	if (!geraet.echt) return;
	const diese = ++anfrage;
	const e = await umfragenHolen();
	if (e?.umfragen && diese === anfrage) stand.liste = e.umfragen;
}

const heute = () => tagSchluessel(demoJetzt());
export const umfrageVorbei = (u: Pick<Umfrage, 'bis'>): boolean => u.bis < heute();
/** Darf diese Leitung Umfragen starten? */
export const darfFragen = (): boolean =>
	briefGruppenErlaubt().length > 0 && briefDarfSchreiben({ gruppen: briefGruppenErlaubt() });

function inDerDemo(): Umfrage[] {
	const leitet = briefGruppenErlaubt();
	const kinder = demo.rolle === 'leitung' ? [] : meineKinder();
	const grenze = tagPlus(heute(), -UMFRAGE_NACHHER_TAGE);
	return demo.umfragen.flatMap((u) => {
		if (u.bis < grenze) return [];
		const bekommt = kinder.some((k) => k.gruppen.some((g) => u.gruppen.includes(g)));
		const sieht = u.gruppen.some((g) => leitet.includes(g));
		if (!bekommt && !sieht) return [];
		const stimmen = demo.umfrageStimmen.filter((s) => s.umfrageId === u.id);
		const meine = stimmen.find((s) => s.kontoId === demo.kontoId)?.antworten ?? [];
		const offenlegen = sieht || meine.length > 0 || umfrageVorbei(u);
		return [
			{
				...u,
				gruppen: u.gruppen.map(gruppenName),
				bekommt,
				leitung: sieht && u.gruppen.every((g) => leitet.includes(g)),
				meine,
				zahlen: offenlegen
					? Object.fromEntries(
							u.antworten.map((a) => [
								a.id,
								stimmen.filter((s) => s.antworten.includes(a.id)).length
							])
						)
					: null,
				stimmen: offenlegen ? stimmen.length : null
			}
		];
	});
}
/** Offene zuerst. Liest den Zustand, darum in `$derived`. */
export const meineUmfragen = (): Umfrage[] =>
	(geraet.echt ? stand.liste : inDerDemo()).toSorted(
		(a, b) => Number(umfrageVorbei(a)) - Number(umfrageVorbei(b))
	);
/** Worauf diese Familie noch nicht geantwortet hat. */
export const offeneUmfragen = (): Umfrage[] =>
	meineUmfragen().filter((u) => u.bekommt && !u.meine.length && !umfrageVorbei(u));

const NICHT = 'Das geht gerade nicht. Lade die Seite neu und versuche es noch einmal.';
async function amServer(e: Promise<Antwort<unknown>>): Promise<string | undefined> {
	const r = await e;
	await umfragenLaden();
	return r.art === 'ok' ? undefined : fehlerText(r);
}

/** Ergebnis: Fehlertext, oder nichts, wenn es geklappt hat. */
export async function abstimmen(u: Umfrage, antworten: string[]): Promise<string | undefined> {
	if (geraet.echt) return amServer(amServerStimmen(u.id, antworten));
	const { kontoId } = demo;
	if (!kontoId || !u.bekommt || umfrageVorbei(u)) return NICHT;
	demo.umfrageStimmen = [
		...demo.umfrageStimmen.filter((s) => s.umfrageId !== u.id || s.kontoId !== kontoId),
		...(antworten.length ? [{ umfrageId: u.id, kontoId, antworten }] : [])
	];
}
export async function umfrageStarten(
	eingabe: UmfrageEingabe,
	id = neueKennung('umfrage')
): Promise<string | undefined> {
	const e = umfrageGeprueft(eingabe, heute());
	if (!e) return NICHT;
	if (geraet.echt) return amServer(amServerUmfrage(id, e));
	if (!briefDarfSchreiben({ gruppen: e.gruppen })) return NICHT;
	demo.umfragen = [
		{
			...e,
			id,
			antworten: e.antworten.map((text, i) => ({ id: `a${i + 1}`, text })),
			von: meinKonto().name
		},
		...demo.umfragen
	];
}
export async function umfrageLoeschen(u: Umfrage): Promise<string | undefined> {
	if (geraet.echt) return amServer(amServerUmfrageLoeschen(u.id));
	if (!u.leitung || !darfFragen()) return NICHT;
	demo.umfragen = demo.umfragen.filter((x) => x.id !== u.id);
	demo.umfrageStimmen = demo.umfrageStimmen.filter((s) => s.umfrageId !== u.id);
}
/** Nur für Tests. */
export function serverUmfragenSetzen(liste: Umfrage[]): void {
	anfrage++;
	stand.liste = liste;
}
