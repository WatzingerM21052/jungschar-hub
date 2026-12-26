/**
 * Elternbriefe der Leitung verschicken, zurückziehen und kopieren
 * (Entscheidung 0019), in der Testversion im Demo-Speicher, im echten Konto
 * am Server. Entwürfe liegen immer im Demo-Speicher, den der Abgleich sichert.
 */
import { elternabendKalenderAbgleichen } from '../demo/abendKalender.svelte';
import {
	alleBriefe,
	briefKontext,
	briefKopieren,
	briefLesestand,
	briefPerId,
	briefTitel,
	briefVerschicken,
	briefZurueckziehen,
	empfaengerGruppen
} from '../demo/elternbriefeAktionen.svelte';
import { demo } from '../demo/zustand.svelte';
import {
	briefInhalt,
	schicken,
	serverBriefe,
	serverPost,
	zurueckziehen
} from '../echt/post.svelte';
import { einfrieren } from '../elternbriefe/einfrieren';
import type { Elternbrief } from '../elternbriefe/modell';
import type { BriefKontext } from '../elternbriefe/platzhalter';
import { hatBriefFehler } from '../elternbriefe/pruefung';
import { neueKennung } from '../kennung';
import { melden } from '../meldung.svelte';
import { geraet } from '../testraum/art';
import { fehlerText, type Nein } from '../testraum/konto';
import { lesestandHolen } from '../testraum/post';
import { ausPost } from './brief.svelte';
import type { InfoStand } from './meine.svelte';

const absage = (e: Nein): false => {
	melden(fehlerText(e));
	return false;
};

/** Entwürfe weg, die schon verschickt sind, falls beim letzten Mal etwas dazwischenkam. */
export function verschickteAufraeumen(): void {
	const post = serverPost();
	if (!geraet.echt || !post) return;
	const ids = post.map((p) => p.id);
	if (demo.elternbriefe.some((b) => ids.includes(b.id)))
		demo.elternbriefe = demo.elternbriefe.filter((b) => !ids.includes(b.id));
	elternabendKalenderAbgleichen(alleBriefe());
}

export async function briefSchicken(id: string): Promise<boolean> {
	if (!geraet.echt) return briefVerschicken(id);
	const b = briefPerId(id);
	if (!b || b.verschickt || hatBriefFehler(b)) return false;
	const e = await schicken({
		id,
		art: 'brief',
		titel: briefTitel(b),
		gruppen: empfaengerGruppen(b),
		inhalt: einfrieren($state.snapshot(b) as Elternbrief, briefKontext(b))
	});
	if (e.art === 'schon-geschickt') {
		// Bei den Familien ist die frühere Fassung. Was danach kam, bleibt als eigener Entwurf.
		const entwurf = demo.elternbriefe.find((x) => x.id === id);
		if (entwurf) entwurf.id = neueKennung('b');
	}
	if (e.art !== 'ok') return absage(e);
	verschickteAufraeumen();
	return true;
}

export async function briefZurueck(id: string): Promise<boolean> {
	if (!geraet.echt) return briefZurueckziehen(id);
	const e = await zurueckziehen(id);
	if (e.art !== 'ok') return absage(e);
	elternabendKalenderAbgleichen(alleBriefe());
	return true;
}

/** Der ganze Brief samt Daten, auch ein zurückgezogener. `null`: Fehler, schon gemeldet. */
export async function ganzerBrief(
	b: Elternbrief
): Promise<{ brief: Elternbrief; kontext: BriefKontext } | null> {
	const p = geraet.echt ? serverPost()?.find((x) => x.id === b.id) : undefined;
	if (p?.art !== 'brief') return { brief: b, kontext: briefKontext(b) };
	const e = await briefInhalt(b.id);
	return e.art === 'ok' ? ausPost(p, e.daten) : absage(e) || null;
}

/** Als neuen Entwurf kopieren, gibt dessen Kennung zurück. */
export async function briefAlsEntwurf(b: Elternbrief): Promise<string | null> {
	const ganz = await ganzerBrief(b);
	return ganz && briefKopieren(b.id, ganz.brief);
}

/** Zahlen für Listen und Karten. */
export function briefStand(b: Elternbrief): InfoStand {
	if (geraet.echt) {
		const p = serverBriefe().find((x) => x.id === b.id);
		return { gelesen: p?.gelesenVon ?? 0, gesamt: p?.familien ?? 0, ohneKonto: p?.ohneKonto ?? 0 };
	}
	const { gelesen, offen } = briefLesestand(b);
	return { gelesen: gelesen.length, gesamt: gelesen.length + offen.length, ohneKonto: 0 };
}

export type Fehlende = { id: string; name: string }[];
/** Wer hat noch nicht gelesen, wer braucht Papier? Namen erst auf Wunsch. */
export async function briefFehlende(
	b: Elternbrief
): Promise<{ offen: Fehlende; ohneKonto: Fehlende } | null> {
	if (!geraet.echt)
		return { offen: briefLesestand(b).offen.map(({ id, name }) => ({ id, name })), ohneKonto: [] };
	const e = await lesestandHolen(b.id);
	if (e.art !== 'ok') return absage(e) || null;
	return {
		offen: e.daten.familien.filter((f) => f.gelesen === null).map(({ id, name }) => ({ id, name })),
		ohneKonto: e.daten.ohneKonto.map((k) => ({ id: k.id, name: `${k.vorname} ${k.nachname}` }))
	};
}
