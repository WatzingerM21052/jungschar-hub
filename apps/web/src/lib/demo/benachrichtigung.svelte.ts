/**
 * Benachrichtigungen des angemeldeten Benutzerkontos und die Termine, an die
 * es erinnert wird. Liest den Demo-Zustand, darum im `$derived` verwenden.
 */
import {
	STANDARD,
	type Benachrichtigung,
	type ErinnerungsTermin
} from '../benachrichtigung/modell';
import { eigeneGruppen, ich } from './auswahl.svelte';
import { navRolle } from './bereich.svelte';
import { eigeneKinder, kinderDesKontos, kinderFuer } from './familie.svelte';
import { demo, meineKennung } from './zustand.svelte';

export function benachrichtigung(): Benachrichtigung {
	return { ...STANDARD, ...demo.benachrichtigung[meineKennung()] };
}

export function benachrichtigungSetzen(teil: Partial<Benachrichtigung>): void {
	demo.benachrichtigung[meineKennung()] = { ...benachrichtigung(), ...teil };
}

/**
 * Termine der eigenen Kinder und der Gruppen, die man selbst leitet, ohne
 * Abgesagtes. Gottesdienste und Proben der Minis haben eigene Erinnerungen.
 */
export function meineErinnerungsTermine(): ErinnerungsTermin[] {
	const leitung = navRolle() === 'leitung';
	const kinder = leitung ? kinderDesKontos() : eigeneKinder();
	// Ohne Leitungsrolle (gerade entzogen) gibt es keine Person mehr.
	const geleitet = leitung && ich() ? eigeneGruppen().map((g) => g.id) : [];
	return demo.termine
		.filter(
			(t) =>
				!t.gottesdienst &&
				t.gruppe !== 'minis' &&
				!demo.abgesagt.includes(t.id) &&
				(geleitet.includes(t.gruppe) || kinderFuer(t, kinder).length > 0)
		)
		.map((t) => ({
			id: t.id,
			start: t.start,
			titel: t.titel,
			ort: t.ort,
			bereich: t.aktionId ? 'aktionen' : 'termine',
			pfad: t.aktionId ? `/aktionen/${t.aktionId}` : '/kalender'
		}));
}
