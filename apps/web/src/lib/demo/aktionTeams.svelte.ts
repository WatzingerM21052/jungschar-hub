/*
 * Gruppen einer Aktion anlegen und Kinder zuteilen (Entscheidung 0045). Im
 * echten Konto steht die Zuteilung nur am Server, bei der Anmeldung des Kindes.
 */
import { teamAusEingabe, TEAM_GRENZEN, type AktionTeam, type TeamEingabe } from '../aktionTeams';
import { neueKennung } from '../kennung';
import { serverAktionen } from '../echt/aktionen.svelte';
import { amServerTeam, anmeldeAbsage, listeHolen } from '../testraum/aktionen';
import { geraet } from '../testraum/art';
import { name } from '../testraum/kinder';
import { anzeigeNamen } from '../namen';
import { anmeldelisteMitApp } from './aktionAnmeldungen.svelte';
import { aktionVon } from './aktionenJetzt.svelte';
import { anmeldungen } from './anmeldungen';
import { darfLagerPlanen } from './lagerplanAktionen.svelte';
import { demo } from './zustand.svelte';

/** Ein angemeldetes Kind mit fixem Platz. `team` leer: noch ohne Gruppe. */
export type TeamKind = { id: string; name: string; gruppe: string; team: string };
export type TeamStand = { kinder: TeamKind[]; andere: number };

function demoListe(aktionId: string) {
	const aktion = aktionVon(aktionId);
	return aktion ? anmeldelisteMitApp(aktion, anmeldungen[aktionId] ?? []) : [];
}
const demoTeam = (aktionId: string, id: string): string =>
	demo.aktionTeams.find((t) => t.aktionId === aktionId && t.kindId === id)?.team ?? '';

/** Testbereich: liest den Zustand, darum in `$derived`. */
export function demoTeamStand(aktionId: string): TeamStand {
	const liste = demoListe(aktionId).filter((k) => k.status === 'angemeldet');
	const namen = anzeigeNamen(liste);
	return {
		kinder: liste.map((k) => ({
			id: k.id,
			name: namen.get(k.id) ?? k.vorname,
			gruppe: k.gruppe,
			team: demoTeam(aktionId, k.id)
		})),
		andere: 0
	};
}

/** Echtes Konto. Ein Text heißt: nicht erreichbar. */
export async function serverTeamStand(aktionId: string): Promise<TeamStand | string> {
	const e = await listeHolen(aktionId);
	if (e.art !== 'ok') return anmeldeAbsage(e) ?? '';
	return {
		kinder: e.daten.kinder
			.filter((k) => !k.wartet)
			.map((k) => ({
				id: k.kind,
				name: name(k),
				gruppe: k.gruppen.join(', '),
				team: k.team
			})),
		andere: e.daten.zahl - e.daten.kinder.length
	};
}

/** Ergebnis: Fehlertext, oder nichts, wenn es geklappt hat. `team` leer: herausnehmen. */
export async function insTeam(
	aktionId: string,
	kinder: string[],
	team: string
): Promise<string | undefined> {
	if (!darfLagerPlanen()) return 'Das darfst du gerade nicht.';
	if (!kinder.length) return;
	if (geraet.echt) return anmeldeAbsage(await amServerTeam(aktionId, kinder, team));
	demo.aktionTeams = [
		...demo.aktionTeams.filter((t) => t.aktionId !== aktionId || !kinder.includes(t.kindId)),
		...(team ? kinder.map((kindId) => ({ aktionId, kindId, team })) : [])
	];
}

/** In welcher Gruppe ist das eigene Kind? Nur, wenn es die Gruppe noch gibt. */
export function teamVomKind(aktionId: string, kindId: string): AktionTeam | undefined {
	const id = geraet.echt
		? serverAktionen()?.meine.find((m) => m.aktion === aktionId && m.kind === kindId)?.team
		: demoTeam(aktionId, demoListe(aktionId).find((k) => k.kindId === kindId)?.id ?? '');
	// Familien bekommen vom Server nur die Gruppen ihrer eigenen Kinder.
	const aktion = geraet.echt
		? serverAktionen()?.aktionen.find((a) => a.id === aktionId)
		: aktionVon(aktionId);
	return id ? aktion?.teams?.find((t) => t.id === id) : undefined;
}

function teamsSetzen(aktionId: string, teams: AktionTeam[]): void {
	demo.aktionen = demo.aktionen.map((a) => (a.id === aktionId ? { ...a, teams } : a));
}

/** Legt an oder ändert (mit `id`). `false` ohne Recht, ohne Namen oder wenn es genug sind. */
export function teamSpeichern(aktionId: string, e: TeamEingabe, id?: string): boolean {
	const aktion = aktionVon(aktionId);
	if (!darfLagerPlanen() || aktion?.art !== 'gruppen' || !e.name.trim()) return false;
	const teams = aktion.teams ?? [];
	if (id ? !teams.some((t) => t.id === id) : teams.length >= TEAM_GRENZEN.teams) return false;
	const neu = teamAusEingabe(id ?? neueKennung('team'), e);
	teamsSetzen(aktionId, id ? teams.map((t) => (t.id === id ? neu : t)) : [...teams, neu]);
	return true;
}

/** Löscht die Gruppe, ihre Kinder sind danach ohne. Das Ergebnis macht es rückgängig. */
export function teamLoeschen(aktionId: string, id: string): (() => void) | null {
	const teams = aktionVon(aktionId)?.teams ?? [];
	const stelle = teams.findIndex((t) => t.id === id);
	if (!darfLagerPlanen() || stelle < 0) return null;
	const weg = $state.snapshot(teams[stelle]) as AktionTeam;
	teamsSetzen(
		aktionId,
		teams.filter((t) => t.id !== id)
	);
	return () => {
		const jetzt = aktionVon(aktionId)?.teams ?? [];
		if (!jetzt.some((t) => t.id === id)) teamsSetzen(aktionId, jetzt.toSpliced(stelle, 0, weg));
	};
}
