/** Das Protokoll vom Server ansehen (Entscheidung 0027). */
import type { ProtokollEintrag } from '../verwaltung/modell';
import type { ProtokollFilter } from '../verwaltung/protokoll';
import { SERVER_AKTIONEN } from '../verwaltung/protokollServer';
import { ruf } from './konto';

export type ServerEintrag = {
	id: string;
	am: number;
	wer: string;
	aktion: string;
	kind: string;
	gruppe: string;
	ziel: string;
	aktionId: string;
	/** `null`: gibt es nicht mehr. */
	werName: string | null;
	kindName: string | null;
	gruppeName: string | null;
	zielName: string | null;
};
export type Marke = { am: number; id: string };
export type ProtokollWahl = {
	zeitraum: ProtokollFilter['zeitraum'];
	heikel: boolean;
	kind: string;
	person: string;
	gruppe: string;
	nach?: Marke;
};
export type ProtokollSeite = {
	eintraege: ServerEintrag[];
	personen: { id: string; name: string }[];
	weiter: Marke | null;
};
/** Nur auf der Seite selbst aufrufen: Jeder Besuch steht im Protokoll. */
export const protokollHolen = (wahl: ProtokollWahl) =>
	ruf<ProtokollSeite>('/liste', wahl, 'protokoll');

type Titel = {
	aktion: (id: string) => string | undefined;
	abzeichen: (id: string) => string | undefined;
};
/** Für die Zeitleiste. Namen sind die von heute, der Server speichert nur Kennungen. */
export function alsEintrag(s: ServerEintrag, titel: Titel): ProtokollEintrag {
	const aktion = Object.hasOwn(SERVER_AKTIONEN, s.aktion) ? SERVER_AKTIONEN[s.aktion] : 'unbekannt';
	return {
		id: s.id,
		zeit: s.am,
		wer: s.wer,
		werName: s.werName ?? 'Gelöschtes Konto',
		aktion,
		...(s.kind ? { kindId: s.kind, kindName: s.kindName ?? undefined } : {}),
		...(s.gruppe ? { gruppeId: s.gruppe, gruppeName: s.gruppeName ?? '(gelöscht)' } : {}),
		...(s.ziel ? { zielPersonId: s.ziel, zielPersonName: s.zielName ?? undefined } : {}),
		// Dieselbe Spalte nennt je nach Eintrag eine Aktion, ein Abzeichen oder eine Nachricht.
		...(aktion.startsWith('abzeichen-')
			? { abzeichenName: titel.abzeichen(s.aktionId) }
			: { aktionName: titel.aktion(s.aktionId) })
	};
}
