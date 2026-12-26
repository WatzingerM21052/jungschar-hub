import { gruppenNamenMerken } from '../demo/gruppenNamen.svelte';
import type { BriefInhalt } from '../elternbriefe/einfrieren';
import { geraet } from '../testraum/art';
import type { Antwort } from '../testraum/konto';
import {
	briefHolen,
	postGelesen,
	postHolen,
	postSchicken,
	postZurueckziehen,
	type Sendung,
	type ServerBrief,
	type ServerInfo,
	type ServerPost
} from '../testraum/post';

/*
 * Verschickte Elternbriefe und Infos des echten Kontos (Entscheidung 0019).
 * Eigene Liste, getrennt vom Demo-Speicher: Dort liegen nur die Entwürfe, und
 * ein Brief soll nie zwei Besitzer haben.
 */
const stand = $state<{ post: ServerPost[] | null; erreichbar: boolean }>({
	post: null,
	erreichbar: true
});
/** Verschicktes ändert sich nie, also reicht einmal holen. */
let inhalte: Record<string, BriefInhalt> = {};

/** Nur die jüngste Anfrage zählt: Eine verspätete Antwort überschreibt nie einen neueren Stand. */
let anfrage = 0;
export async function postLaden(): Promise<boolean> {
	const diese = ++anfrage;
	const neu = await postHolen();
	if (diese !== anfrage) return neu !== null;
	stand.erreichbar = neu !== null;
	if (neu) {
		for (const p of neu.post) gruppenNamenMerken(p.gruppen, p.gruppenNamen);
		stand.post = neu.post;
	}
	return neu !== null;
}

/** `null`: noch nie geladen. Das ist nicht dasselbe wie „nichts da“. */
export const serverPost = (): readonly ServerPost[] | null => stand.post;
/** Weiß die App, was schon verschickt ist? Vorher darf sie daraus nichts schließen. */
export const postBekannt = (): boolean => !geraet.echt || stand.post !== null;
/** Klappte das letzte Laden? Sonst kann die Liste veraltet sein. */
export const postErreichbar = (): boolean => stand.erreichbar;

const gueltig = (p: ServerPost) => p.zurueck === null;
const istBrief = (p: ServerPost): p is ServerBrief => p.art === 'brief';
const istInfo = (p: ServerPost): p is ServerInfo => p.art === 'info';
export const serverBriefe = (): ServerBrief[] =>
	(stand.post ?? []).filter(istBrief).filter(gueltig);
export const serverInfos = (): ServerInfo[] => (stand.post ?? []).filter(istInfo).filter(gueltig);
export const serverZurueckgezogen = (): ServerPost[] =>
	(stand.post ?? []).filter((p) => !gueltig(p));
/** An die eigene Familie und noch nicht bestätigt. */
export const serverUngelesen = (): ServerPost[] =>
	(stand.post ?? []).filter((p) => gueltig(p) && p.bekommt && !p.gelesen);

export async function briefInhalt(id: string): Promise<Antwort<BriefInhalt>> {
	const da = inhalte[id];
	if (da) return { art: 'ok', daten: da };
	const e = await briefHolen(id);
	if (e.art !== 'ok') return e;
	inhalte[id] = e.daten.inhalt;
	return { art: 'ok', daten: e.daten.inhalt };
}

/** Danach gilt immer die Fassung vom Server, auch nach einem Fehler: Vielleicht kam es doch an. */
async function dannLaden<T>(e: Promise<Antwort<T>>): Promise<Antwort<T>> {
	const antwort = await e;
	await postLaden();
	return antwort;
}
export const schicken = (s: Sendung) => dannLaden(postSchicken(s));
export const zurueckziehen = (id: string) => dannLaden(postZurueckziehen(id));

/** Zeigt es sofort. Lehnt der Server ab, steht wieder der alte Stand da. */
export async function gelesenSetzen(id: string, ja: boolean): Promise<Antwort<unknown>> {
	const zeigen = (wert: boolean) => {
		const p = stand.post?.find((x) => x.id === id);
		if (p) p.gelesen = wert;
	};
	// Eine Liste, die gerade unterwegs ist, kennt die Änderung noch nicht.
	anfrage++;
	zeigen(ja);
	const e = await postGelesen(id, ja);
	if (e.art !== 'ok') zeigen(!ja);
	return e;
}
/** Nur für Tests. */
export function serverPostSetzen(post: ServerPost[] | null): void {
	anfrage++;
	inhalte = {};
	stand.post = post;
	stand.erreichbar = true;
}
