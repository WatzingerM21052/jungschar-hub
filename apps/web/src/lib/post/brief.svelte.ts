/**
 * Ein verschickter Brief zum Lesen, egal woher (Entscheidung 0019). Im echten
 * Konto trägt er seine Daten eingefroren mit, wie sie beim Verschicken waren.
 */
import {
	abendPerId,
	meineZusage,
	zusageMoeglich,
	zusageSetzen,
	zusageZuruecksetzen
} from '../demo/elternabendAktionen.svelte';
import { briefDarfLesen, briefKontext, briefPerId } from '../demo/elternbriefeAktionen.svelte';
import { demo, demoJetzt } from '../demo/zustand.svelte';
import { briefInhalt, serverBriefe } from '../echt/post.svelte';
import { serverZusagen, zusageAmServer } from '../echt/zusagen.svelte';
import { abendVorbei, type ZusageAntwort } from '../elternbriefe/elternabend';
import { tagSchluessel } from '../kalender';
import { melden } from '../meldung.svelte';
import { fehlerText } from '../testraum/konto';
import type { BriefInhalt } from '../elternbriefe/einfrieren';
import type { Elternbrief } from '../elternbriefe/modell';
import type { BriefKontext } from '../elternbriefe/platzhalter';
import { geraet } from '../testraum/art';
import { zeitVon, type ServerBrief } from '../testraum/post';

export type LeseBrief = { brief: Elternbrief; kontext: BriefKontext; bekommt: boolean };

export function ausPost(p: ServerBrief, { brief, kontext }: BriefInhalt): LeseBrief {
	const zeit = zeitVon(p.am);
	return {
		brief: {
			...brief,
			id: p.id,
			gruppen: p.gruppen,
			erstellt: zeit,
			von: p.von,
			vonId: '',
			verschickt: { zeit, von: p.von, vonId: '' }
		},
		kontext,
		bekommt: p.bekommt
	};
}

/** Für eine Seite: lädt den Text beim Öffnen und meldet, was dabei schiefging. */
export function leseBrief(id: () => string) {
	let inhalt = $state.raw<{ id: string; wert: BriefInhalt } | null>(null);
	let fehlt = $state<'nein' | 'netz' | 'weg'>('nein');
	const post = $derived(serverBriefe().find((p) => p.id === id()));
	const ausDemo = $derived.by((): LeseBrief | undefined => {
		const b = geraet.echt ? undefined : briefPerId(id());
		if (!b?.verschickt || !briefDarfLesen(b)) return undefined;
		return { brief: b, kontext: briefKontext(b), bekommt: demo.rolle === 'eltern' };
	});
	return {
		get wert(): LeseBrief | undefined {
			if (!geraet.echt) return ausDemo;
			return post && inhalt?.id === id() ? ausPost(post, inhalt.wert) : undefined;
		},
		get fehlt() {
			return fehlt;
		},
		async laden(): Promise<void> {
			if (!geraet.echt) return;
			const diese = id();
			fehlt = 'nein';
			const e = await briefInhalt(diese);
			if (diese !== id()) return;
			if (e.art === 'ok') inhalt = { id: diese, wert: e.daten };
			else fehlt = e.art === 'nicht-gefunden' ? 'weg' : 'netz';
		}
	};
}

/** Der Elternabend, zu dem ein Brief gehört, so weit Familien ihn sehen. */
export const abendZu = ({ brief, kontext }: LeseBrief) =>
	brief.bezug.art !== 'elternabend'
		? undefined
		: geraet.echt
			? kontext.elternabend && { ...kontext.elternabend, id: brief.bezug.id }
			: abendPerId(brief.bezug.id);

/* ---------- Zusage zum Elternabend ---------- */

export function meineAntwort(l: LeseBrief): ZusageAntwort | undefined {
	const id = abendZu(l)?.id;
	if (!id || !l.bekommt) return undefined;
	return (geraet.echt ? serverZusagen()?.[id] : meineZusage(id))?.antwort;
}
/** Bis zum Tag des Abends, und nur auf die Einladung. Der Server prüft dasselbe. */
export function kannAntworten(l: LeseBrief): boolean {
	const abend = abendZu(l);
	if (!abend || !l.bekommt) return false;
	if (!geraet.echt) return zusageMoeglich(abend.id);
	return (
		l.brief.vorlage === 'elternabend' &&
		serverZusagen() !== null &&
		!abendVorbei(abend, tagSchluessel(demoJetzt()))
	);
}
export async function antworten(l: LeseBrief, antwort: ZusageAntwort): Promise<void> {
	const id = abendZu(l)?.id;
	const vorher = meineAntwort(l);
	if (!id || vorher === antwort) return;
	let zurueck: () => void;
	if (geraet.echt) {
		const e = await zusageAmServer(id, antwort);
		if (e.art !== 'ok') return void melden(fehlerText(e));
		zurueck = () =>
			void zusageAmServer(id, vorher ?? null).then((z) => {
				if (z.art !== 'ok') melden(fehlerText(z));
			});
	} else {
		const r = zusageSetzen(id, antwort);
		if (!r) return;
		zurueck = () => void zusageZuruecksetzen(id, r.vorher);
	}
	melden(antwort === 'ja' ? 'Zusage gespeichert.' : 'Absage gespeichert.', {
		rueckgaengig: zurueck
	});
}
