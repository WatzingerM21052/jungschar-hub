/** Minis-Dienstplan am Server (Entscheidung 0020). */
import type { PlanGottesdienst } from '../demo/minis';
import type { Aenderung, Zeilen } from '../echt/minisZeilen';
import type { Vertretung } from '../minis/dienstwochen';
import { holen, ruf } from './konto';

export type ServerMinis = Zeilen & {
	/** Führt den Plan (Minis-Verantwortliche oder Verwaltung). */
	fuehrt: boolean;
	/** Welche Gruppe die Minis sind. `null`: noch nicht festgelegt oder nichts mit den Minis zu tun. */
	gruppe: string | null;
	stand: number;
	/** Die Minis der eigenen Familie. */
	eigene: string[];
	/** Fertige Anzeigenamen. `familie` steht nur für die Leitung dabei. */
	kinder: { id: string; name: string; familie?: string | null }[];
	termine: PlanGottesdienst[];
};
/** Was Familien für ihr eigenes Kind tun können. */
export type MinisBefehl =
	| ['kann-nicht', { woche: string; termin: string; kind: string }]
	| ['zurueckziehen', { id: string }]
	| ['uebernehmen', { id: string; kind: string }]
	| ['uebernahme-zurueck', { id: string }]
	| ['zeitraum', { kind: string; von: string; bis: string }]
	| ['zeitraum-weg', { id: string }];

type MitTag = Omit<Aenderung, 'vertretungen'> & { vertretungen: (Vertretung & { tag: string })[] };
export const minisHolen = () => holen<ServerMinis>('/minis');
export const minisSpeichern = (daten: MitTag & { stand: number }) =>
	ruf<{ stand: number }>('/speichern', daten, 'minis');
export const minisGruppeSetzen = (gruppe: string | null) =>
	ruf<unknown>('/gruppe', { gruppe }, 'minis');
export const minisBefehl = ([name, daten]: MinisBefehl) =>
	ruf<{ stand: number }>(`/${name}`, daten, 'minis');
