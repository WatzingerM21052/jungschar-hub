/**
 * Infos an die Eltern einer Gruppe schicken und zurückziehen (Entscheidung
 * 0019), in der Testversion im Demo-Speicher, im echten Konto am Server.
 */
import { infoImArchiv } from '../demo/archiv.svelte';
import { ich } from '../demo/auswahl.svelte';
import { briefFamilien } from '../demo/elternbriefeAktionen.svelte';
import { demo, infoSenden, infoZurueckziehen } from '../demo/zustand.svelte';
import { schicken, serverInfos, zurueckziehen } from '../echt/post.svelte';
import type { InfoEingabe } from '../eingaben';
import { melden } from '../meldung.svelte';
import { geraet } from '../testraum/art';
import { fehlerText } from '../testraum/konto';
import { empfaengerHolen } from '../testraum/post';
import { ausServerInfo, type MeineInfo } from './meine.svelte';

/** Infos an diese Gruppe, die noch nicht im Archiv stehen, neueste zuerst. */
export function infosDerGruppe(gruppe: string): MeineInfo[] {
	const alle = geraet.echt
		? serverInfos()
				.filter((p) => p.leitung && p.gruppen.includes(gruppe))
				.map(ausServerInfo)
		: demo.infos.filter((i) => i.gruppe === gruppe).map((i) => ({ ...i, bekommt: false }));
	return alle.filter((i) => !infoImArchiv(i.zeit)).sort((a, b) => b.zeit.localeCompare(a.zeit));
}

export type Empfaenger = {
	familien: number;
	/** Kinder ohne verbundenes Elternkonto: Ihre Familien bekommen nichts. */
	ohneKonto: number;
};
/** `null`: gerade nicht zu erfahren. */
export async function empfaengerVon(gruppen: string[]): Promise<Empfaenger | null> {
	if (!geraet.echt) return { familien: briefFamilien({ gruppen }).length, ohneKonto: 0 };
	if (!gruppen.length) return { familien: 0, ohneKonto: 0 };
	const e = await empfaengerHolen(gruppen);
	return e.art === 'ok' ? e.daten : null;
}

/**
 * `kennung` bleibt bis zum Erfolg gleich: Ein zweiter Versuch nach einem
 * Netzfehler schickt nichts doppelt. „schon-da“ heißt, der frühere Text ist
 * bei den Familien, danach braucht es eine neue Kennung.
 */
export async function infoSchicken(
	kennung: string,
	e: InfoEingabe,
	gruppe: string
): Promise<'ok' | 'fehler' | 'schon-da'> {
	if (!geraet.echt) return infoSenden(e, gruppe, ich().name) ? 'ok' : 'fehler';
	const r = await schicken({
		id: kennung,
		art: 'info',
		titel: e.betreff.trim(),
		gruppen: [gruppe],
		inhalt: { text: e.nachricht.trim() }
	});
	if (r.art === 'ok') return 'ok';
	melden(fehlerText(r));
	return r.art === 'schon-geschickt' ? 'schon-da' : 'fehler';
}

export async function infoZurueck(id: string): Promise<boolean> {
	if (!geraet.echt) {
		infoZurueckziehen(id);
		return true;
	}
	const r = await zurueckziehen(id);
	if (r.art === 'ok') return true;
	melden(fehlerText(r));
	return false;
}
