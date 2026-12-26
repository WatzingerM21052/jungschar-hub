/** Minis-Dienstplan am Server (Entscheidung 0020). */
import type { PlanGottesdienst } from '../demo/minis';
import type { KalenderTermin } from '../demo/termine';
import type { Aenderung, Zeilen } from '../echt/minisZeilen';
import type { Vertretung } from '../minis/dienstwochen';
import type { ProbeArt } from '../minis/extras';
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
	/** Extra-Dienste und Proben aus dem Kalender. Abgesagte bleiben sichtbar. */
	minisTermine: MinisTermin[];
};
export type MinisTermin = Pick<
	KalenderTermin,
	'id' | 'start' | 'ende' | 'titel' | 'ort' | 'extra' | 'probe'
> & { abgesagt?: true };
/** So geht ein Extra-Dienst oder eine Probe an den Server. */
export type TerminEingabe = Pick<MinisTermin, 'id' | 'start' | 'titel' | 'ort'> & {
	ende: string | null;
	probe: ProbeArt | null;
	abgesagt: boolean;
};
type ZumTermin = { termin: string; kind: string };
/** Was Familien für ihr eigenes Kind tun können. */
export type MinisBefehl =
	| ['kann-nicht', { woche: string; termin: string; kind: string }]
	| ['zurueckziehen', { id: string }]
	| ['uebernehmen', { id: string; kind: string }]
	| ['uebernahme-zurueck', { id: string }]
	| ['zeitraum', { kind: string; von: string; bis: string }]
	| ['zeitraum-weg', { id: string }]
	| ['ferien', { abfrage: string; kind: string; wochen: string[]; sonntage: string[] }]
	| ['extra-melden' | 'extra-zurueck' | 'extra-passt' | 'extra-geht-nicht', ZumTermin]
	| ['probe', ZumTermin & { kommt: boolean }]
	/** `kind` ist der Obermini, der abhakt. */
	| ['abhaken', ZumTermin & { da: string[] }]
	| ['gewand' | 'gewand-zurueck' | 'abschied-zurueck', { kind: string }]
	| ['abschied', { kind: string; ab: string; grund?: string }];

type MitTag = Omit<Aenderung, 'vertretungen'> & { vertretungen: (Vertretung & { tag: string })[] };
export const minisHolen = () => holen<ServerMinis>('/minis');
export const minisSpeichern = (daten: MitTag & { stand: number }) =>
	ruf<{ stand: number }>('/speichern', daten, 'minis');
/** Nur für Minis-Verantwortliche ohne Verwaltung, die Verwaltung speichert den ganzen Kalender. */
export const minisTermineSpeichern = (daten: { termine: TerminEingabe[]; weg: string[] }) =>
	ruf<unknown>('/termine', daten, 'minis');
export const minisGruppeSetzen = (gruppe: string | null) =>
	ruf<unknown>('/gruppe', { gruppe }, 'minis');
export const minisBefehl = ([name, daten]: MinisBefehl) =>
	ruf<{ stand: number }>(`/${name}`, daten, 'minis');
