/**
 * Neuigkeiten des angemeldeten Kontos aus dem Demo-Zustand (Rework P6), als
 * gemeinsame Quelle für die Startseite und `/neuigkeiten`. Liest den Zustand,
 * darum in einem `$derived` aufrufen.
 */
import { neuigkeitenFuer, type Neuigkeit } from '../neuigkeiten';
import { aktionen } from './aktionen';
import { sichtbareGruppen } from './auswahl.svelte';
import { eigeneKinder } from './familie.svelte';
import { demo } from './zustand.svelte';

/**
 * Bewusst ohne den Kinder-Filter der Eltern: Neuigkeiten sind Inhalte der
 * Jungschar, keine Aufgaben zu einem Kind. Infos richten sich nach der
 * wirkenden Rolle (`demo.rolle`), wie die Seite „Infos“ selbst.
 */
export function meineNeuigkeiten(heute: string): Neuigkeit[] {
	return neuigkeitenFuer({
		rolle: demo.rolle,
		gruppen: eigeneKinder().flatMap((k) => k.gruppen),
		leitungGruppen: demo.rolle === 'leitung' ? sichtbareGruppen().map((g) => g.id) : undefined,
		infos: demo.infos,
		aktionen,
		alben: demo.alben,
		heute
	});
}
