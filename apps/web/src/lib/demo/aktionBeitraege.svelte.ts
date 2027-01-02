/*
 * Mitbringliste einer Aktion (Entscheidung 0049): Die Leitung schreibt auf, was
 * gebraucht wird, Familien mit angemeldetem Kind sagen zu. Im echten Konto
 * stehen die Zusagen nur am Server.
 */
import { dingAusEingabe, BEITRAG_GRENZEN, zugesagt, type Beitrag } from '../aktionBeitraege';
import { meineAnmeldungen } from '../anmeldung.svelte';
import { aktionenLaden, serverAktionen } from '../echt/aktionen.svelte';
import { tagSchluessel } from '../kalender';
import { neueKennung } from '../kennung';
import { amServerBeitrag, anmeldeAbsage } from '../testraum/aktionen';
import { geraet } from '../testraum/art';
import { fehlerText } from '../testraum/konto';
import type { AktionDetail } from './aktionen';
import { aktionVon } from './aktionenJetzt.svelte';
import { darfLagerPlanen } from './lagerplanAktionen.svelte';
import { demo, demoJetzt, type Umkehr } from './zustand.svelte';

/** Alle Zusagen zu dieser Aktion. Liest den Zustand, darum in `$derived`. */
export function beitraegeVon(aktionId: string): Beitrag[] {
	if (geraet.echt) return (serverAktionen()?.beitraege ?? []).filter((b) => b.aktion === aktionId);
	return demo.aktionBeitraege
		.filter((b) => b.aktionId === aktionId)
		.map(({ ding, kindId, menge }) => ({ ding, kind: kindId, menge }));
}

/** Für welches eigene Kind gilt die Zusage? Zuerst das, das schon etwas bringt. */
export function bringtKind(aktionId: string, ding: string): string | undefined {
	const dabei = meineAnmeldungen(aktionId).filter((k) => k.stand !== 'nicht');
	const schon = beitraegeVon(aktionId).filter((b) => b.ding === ding);
	return (
		dabei.find((k) => schon.some((b) => b.kind === k.id)) ??
		dabei.find((k) => k.stand === 'dabei') ??
		dabei[0]
	)?.id;
}

const VERGEBEN = fehlerText({ art: 'vergeben' });

/** Eine mehr (`1`) oder weniger (`-1`). Ergebnis: Fehlertext, oder nichts, wenn es geklappt hat. */
export async function beitragAendern(
	aktionId: string,
	ding: string,
	um: 1 | -1
): Promise<string | undefined> {
	const aktion = aktionVon(aktionId);
	const kind = bringtKind(aktionId, ding);
	const d = aktion?.beitraege?.find((x) => x.id === ding);
	if (!aktion || !kind || !d) return 'Dafür muss zuerst jemand von euch angemeldet sein.';
	const alle = beitraegeVon(aktionId);
	const menge = (alle.find((b) => b.ding === ding && b.kind === kind)?.menge ?? 0) + um;
	if (menge < 0) return;
	if (geraet.echt) {
		const e = await amServerBeitrag(aktionId, kind, ding, menge);
		// Andere sagen auch zu: danach immer den ganzen Stand holen.
		await aktionenLaden();
		return anmeldeAbsage(e);
	}
	if (aktion.ende.slice(0, 10) < tagSchluessel(demoJetzt())) return 'Die Aktion ist schon vorbei.';
	if (um > 0 && zugesagt(alle, ding) >= d.anzahl) return VERGEBEN;
	demo.aktionBeitraege = [
		...demo.aktionBeitraege.filter(
			(b) => b.aktionId !== aktionId || b.ding !== ding || b.kindId !== kind
		),
		...(menge ? [{ aktionId, ding, kindId: kind, menge }] : [])
	];
}

const setzen = (aktionId: string, beitraege: AktionDetail['beitraege']) => {
	demo.aktionen = demo.aktionen.map((a) => (a.id === aktionId ? { ...a, beitraege } : a));
};

/** Legt an oder ändert (mit `id`). `false` ohne Recht, bei falscher Eingabe oder wenn es genug sind. */
export function dingSpeichern(
	aktionId: string,
	e: { was: string; anzahl: number | null },
	id?: string
): boolean {
	const aktion = aktionVon(aktionId);
	const neu = dingAusEingabe(id ?? neueKennung('ding'), e);
	if (!darfLagerPlanen() || !aktion || !neu) return false;
	const dinge = aktion.beitraege ?? [];
	if (id ? !dinge.some((d) => d.id === id) : dinge.length >= BEITRAG_GRENZEN.dinge) return false;
	setzen(aktionId, id ? dinge.map((d) => (d.id === id ? neu : d)) : [...dinge, neu]);
	return true;
}

/** Die Zusagen bleiben stehen, damit Rückgängig sie wieder zeigt. */
export function dingLoeschen(aktionId: string, id: string): Umkehr | null {
	const dinge = aktionVon(aktionId)?.beitraege ?? [];
	const stelle = dinge.findIndex((d) => d.id === id);
	if (!darfLagerPlanen() || stelle < 0) return null;
	const weg = $state.snapshot(dinge[stelle]);
	setzen(
		aktionId,
		dinge.filter((d) => d.id !== id)
	);
	return () => {
		const jetzt = aktionVon(aktionId)?.beitraege ?? [];
		if (!jetzt.some((d) => d.id === id)) setzen(aktionId, jetzt.toSpliced(stelle, 0, weg));
	};
}
