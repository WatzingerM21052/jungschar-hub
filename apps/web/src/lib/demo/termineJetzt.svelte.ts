/** Die Termine, die das Konto sieht. Lesen den Zustand, darum in `$derived` aufrufen. */
import { serverAktionen } from '../echt/aktionen.svelte';
import { kontoVerwaltet } from '../echt/offen.svelte';
import { serverTermine } from '../echt/termine.svelte';
import { geraet } from '../testraum/art';
import type { KalenderTermin } from './termine';
import { demo } from './zustand.svelte';

/** Familien und Gruppenleitung lesen nur. Die Verwaltung arbeitet mit dem Zustand, den sie pflegt. */
const vomServer = (): boolean => geraet.echt && !kontoVerwaltet();

/** Die eigenen angemeldeten Kinder einer Aktion. */
const angemeldet = (aktionId: string): string[] =>
	(serverAktionen()?.meine ?? []).filter((m) => m.aktion === aktionId).map((m) => m.kind);

/** In `demo` stehen dann nur Extra-Dienste und Proben der Minis, die der Server hier weglässt. */
export const termineJetzt = (): KalenderTermin[] =>
	vomServer()
		? [
				...(serverTermine()?.termine ?? []).map((t) =>
					t.aktionId ? { ...t, fuer: angemeldet(t.aktionId) } : t
				),
				...demo.termine
			]
		: demo.termine;

export const istAbgesagt = (id: string): boolean =>
	demo.abgesagt.includes(id) ||
	(vomServer() && !!serverTermine()?.termine.some((t) => t.id === id && t.abgesagt));

/** Ist der Kalender da? Vorher darf nirgends „Keine Termine“ stehen. */
export const termineBekannt = (): boolean => !vomServer() || serverTermine() !== null;

/** Im echten Konto gibt es noch keine Benachrichtigungen, nur den neuen Stand im Kalender. */
export const familienErfahren = (): string =>
	geraet.echt ? 'Die Familien sehen es im Kalender.' : 'Die Familien werden benachrichtigt.';
