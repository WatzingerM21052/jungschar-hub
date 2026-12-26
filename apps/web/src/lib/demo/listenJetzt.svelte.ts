/**
 * Anwesenheitslisten in Zahlen, für Testversion und echte Konten (Entscheidung
 * 0018): Leitungsraum, Aufgaben und Archiv fragen nur hier. Liest den Zustand,
 * darum in einem `$derived` aufrufen.
 */
import { kinderInGruppe } from '../echt/anmelden.svelte';
import { serverListen } from '../echt/listen.svelte';
import { arbeitsjahrBeginn } from '../gruppe/anwesenheitJahr';
import { geraet } from '../testraum/art';
import { kinderDerGruppe } from './auswahl.svelte';
import type { KalenderTermin } from './termine';
import { istGruppenstunde } from './wochenplan.svelte';
import { demo } from './zustand.svelte';

/** Aktive Kinder einer Gruppe. */
export const kinderZahl = (gruppe: string): number =>
	geraet.echt ? kinderInGruppe(gruppe) : kinderDerGruppe(gruppe).length;

/** Wie viele waren da? `null`: Es gibt keine Liste, oder sie ist gerade nicht bekannt. */
export function anwesendZahl(termin: string): number | null {
	if (geraet.echt) return serverListen()?.[termin] ?? null;
	return demo.anwesenheit[termin]?.length ?? null;
}

/** Wie viele der heutigen Kinder der Gruppe waren da? Leere Listen zählen nicht. */
export function vonDerGruppeDa(t: KalenderTermin): number | null {
	if (!anwesendZahl(t.id)) return null;
	if (geraet.echt) return anwesendZahl(t.id);
	return kinderDerGruppe(t.gruppe).filter((k) => demo.anwesenheit[t.id].includes(k.id)).length;
}

/** Vergangene Gruppenstunden dieser Gruppen ohne Liste, die jüngste zuerst. */
export function offeneStunden(gruppen: readonly string[], heute: string): KalenderTermin[] {
	const listen = geraet.echt ? serverListen() : demo.anwesenheit;
	// Nicht erreichbar: lieber nichts behaupten als alles „offen“.
	if (!listen) return [];
	// Am Server trägt man nur das laufende Arbeitsjahr ein.
	const ab = geraet.echt ? arbeitsjahrBeginn(heute) : '';
	return demo.termine
		.filter((t) => {
			const tag = t.start.slice(0, 10);
			return (
				gruppen.includes(t.gruppe) &&
				tag >= ab &&
				tag < heute &&
				!(t.id in listen) &&
				istGruppenstunde(t)
			);
		})
		.sort((a, b) => b.start.localeCompare(a.start));
}
