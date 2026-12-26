/**
 * Infos und Elternbriefe, die dieses Konto sieht (Entscheidung 0019). Die
 * Ansichten fragen nur hier: In der Testversion antwortet der Demo-Speicher,
 * im echten Konto der Server. Wer was bekommt, entscheidet dort der Server.
 */
import { sichtbareGruppen } from '../demo/auswahl.svelte';
import {
	briefGelesen,
	briefGelesenZuruecknehmen,
	briefIstGelesen,
	briefTitel,
	empfaengerGruppen
} from '../demo/elternbriefeAktionen.svelte';
import { eigeneKinder } from '../demo/familie.svelte';
import type { GruppenInfo } from '../demo/infos';
import { lokalIso } from '../demo/minis';
import {
	demo,
	infoGelesen,
	infoGelesenZuruecknehmen,
	infoIstGelesen,
	infoLesestand
} from '../demo/zustand.svelte';
import { gelesenSetzen, serverBriefe, serverInfos } from '../echt/post.svelte';
import type { BriefVorlageId, Elternbrief } from '../elternbriefe/modell';
import { briefeFuerGruppen } from '../elternbriefe/pruefung';
import { melden } from '../meldung.svelte';
import { geraet } from '../testraum/art';
import { fehlerText } from '../testraum/konto';
import { lesestandHolen, type ServerBrief, type ServerInfo } from '../testraum/post';

/** `bekommt`: an die eigene Familie, also mit „Gelesen“. Sonst liest man als Leitung mit. */
export type MeineInfo = GruppenInfo & { bekommt: boolean };
export type MeinBrief = {
	id: string;
	titel: string;
	vorlage: BriefVorlageId;
	gruppen: string[] | 'alle';
	von: string;
	vonId?: string;
	/** ISO, lokale Zeit. */
	zeit: string;
	bekommt: boolean;
};

const zeitVon = (ms: number) => lokalIso(new Date(ms));
const ausServerInfo = (p: ServerInfo): MeineInfo => ({
	id: p.id,
	gruppe: p.gruppen[0] ?? '',
	betreff: p.titel,
	text: p.inhalt.text,
	von: p.von,
	vonId: p.eigene ? demo.ichId : undefined,
	zeit: zeitVon(p.am),
	bekommt: p.bekommt
});
const ausServerBrief = (p: ServerBrief): MeinBrief => ({
	id: p.id,
	titel: p.titel,
	vorlage: p.vorlage,
	gruppen: p.gruppen,
	von: p.von,
	vonId: p.eigene ? demo.ichId : undefined,
	zeit: zeitVon(p.am),
	bekommt: p.bekommt
});
const ausDemoBrief = (b: Elternbrief, bekommt: boolean): MeinBrief => ({
	id: b.id,
	titel: briefTitel(b),
	vorlage: b.vorlage,
	gruppen: b.gruppen,
	von: b.verschickt!.von,
	vonId: b.verschickt!.vonId,
	zeit: b.verschickt!.zeit,
	bekommt
});
/** Jugendliche bekommen in der Testversion keine Infos. */
const familienGruppen = () =>
	demo.rolle === 'jugend' ? [] : eigeneKinder().flatMap((k) => k.gruppen);

/** An die eigene Familie. `gruppen` schränkt in der Testversion auf einzelne Kinder ein. */
export function familienInfos(gruppen: readonly string[] = familienGruppen()): MeineInfo[] {
	if (geraet.echt)
		return serverInfos()
			.filter((p) => p.bekommt)
			.map(ausServerInfo);
	return demo.infos.filter((i) => gruppen.includes(i.gruppe)).map((i) => ({ ...i, bekommt: true }));
}
export function familienPostBriefe(gruppen: readonly string[] = familienGruppen()): MeinBrief[] {
	if (geraet.echt)
		return serverBriefe()
			.filter((p) => p.bekommt)
			.map(ausServerBrief);
	return briefeFuerGruppen(demo.elternbriefe, gruppen).map((b) => ausDemoBrief(b, true));
}

/** Was in den Neuigkeiten steht: für die Leitung alles an ihre Gruppen, sonst die eigene Post. */
export function sichtbareInfos(): MeineInfo[] {
	if (demo.rolle !== 'leitung') return familienInfos();
	if (geraet.echt) return serverInfos().map(ausServerInfo);
	const gruppen = sichtbareGruppen().map((g) => g.id);
	return demo.infos
		.filter((i) => gruppen.includes(i.gruppe))
		.map((i) => ({ ...i, bekommt: false }));
}
export function sichtbareBriefe(): MeinBrief[] {
	if (demo.rolle !== 'leitung') return familienPostBriefe();
	if (geraet.echt) return serverBriefe().map(ausServerBrief);
	return briefeFuerGruppen(
		demo.elternbriefe,
		sichtbareGruppen().map((g) => g.id)
	).map((b) => ausDemoBrief(b, false));
}
export const briefGruppen = (b: Pick<MeinBrief, 'gruppen'>): string[] => empfaengerGruppen(b);

type Art = 'info' | 'brief';
export function istGelesen(art: Art, id: string): boolean {
	if (geraet.echt)
		return (art === 'info' ? serverInfos() : serverBriefe()).some((p) => p.id === id && p.gelesen);
	return art === 'info' ? infoIstGelesen(id) : briefIstGelesen(id);
}
export const gelesenVon = (art: Art, liste: readonly { id: string }[]): string[] =>
	liste.filter((x) => istGelesen(art, x.id)).map((x) => x.id);

async function gelesenAendern(art: Art, id: string, ja: boolean): Promise<boolean> {
	if (geraet.echt) {
		const e = await gelesenSetzen(id, ja);
		if (e.art === 'ok') return true;
		melden(fehlerText(e));
		return false;
	}
	if (art === 'info') (ja ? infoGelesen : infoGelesenZuruecknehmen)(id);
	else (ja ? briefGelesen : briefGelesenZuruecknehmen)(id);
	return true;
}
/** „Gelesen“ getippt, mit Rückgängig. */
export async function alsGelesen(art: Art, id: string): Promise<void> {
	if (await gelesenAendern(art, id, true))
		melden('Als gelesen markiert.', { rueckgaengig: () => void nichtGelesen(art, id) });
}
export const nichtGelesen = (art: Art, id: string) => gelesenAendern(art, id, false);

export type InfoStand = {
	gelesen: number;
	gesamt: number;
	/** Kinder ohne verbundenes Elternkonto: Ihre Familien bekommen nichts. */
	ohneKonto: number;
};
/** Wie viele Familien haben die Info gelesen? Nur für die Leitung der Gruppe. */
export function infoStand(info: GruppenInfo): InfoStand | null {
	if (geraet.echt) {
		const p = serverInfos().find((x) => x.id === info.id);
		return p?.leitung
			? { gelesen: p.gelesenVon ?? 0, gesamt: p.familien ?? 0, ohneKonto: p.ohneKonto ?? 0 }
			: null;
	}
	const { gelesen, offen } = infoLesestand(info);
	return { gelesen: gelesen.length, gesamt: gelesen.length + offen.length, ohneKonto: 0 };
}
/** Namen erst auf Wunsch laden, sie bleiben nirgends gespeichert. `null`: Fehler, schon gemeldet. */
export async function infoFehlende(
	info: GruppenInfo
): Promise<{ offen: string[]; ohneKonto: string[] } | null> {
	if (!geraet.echt) return { offen: infoLesestand(info).offen.map((k) => k.name), ohneKonto: [] };
	const e = await lesestandHolen(info.id);
	if (e.art !== 'ok') {
		melden(fehlerText(e));
		return null;
	}
	return {
		offen: e.daten.familien.filter((f) => f.gelesen === null).map((f) => f.name),
		ohneKonto: e.daten.ohneKonto.map((k) => `${k.vorname} ${k.nachname}`)
	};
}
