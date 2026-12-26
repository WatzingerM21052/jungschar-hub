/**
 * Neuigkeiten des angemeldeten Kontos aus dem Demo-Zustand (Rework P6), als
 * gemeinsame Quelle für die Startseite und `/neuigkeiten`. Liest den Zustand,
 * darum in einem `$derived` aufrufen.
 */
import { neuigkeitenFuer, type Neuigkeit } from '../neuigkeiten';
import { alleAktionen } from './aktionenJetzt.svelte';
import { sichtbareGruppen } from './auswahl.svelte';
import { eigeneKinder } from './familie.svelte';
import { demo } from './zustand.svelte';
import { briefeFuerGruppen } from '../elternbriefe/pruefung';
import { briefTitel, empfaengerGruppen, familienBriefe } from './elternbriefeAktionen.svelte';
import { gruppenName } from './gruppenNamen.svelte';
import { namenListe } from '../elternbriefe/platzhalter';
import type { Elternbrief } from '../elternbriefe/modell';

/** „an alle Gruppen“ oder „an die Füchse und Wichtel“. */
export function briefEmpfaengerText(b: Pick<Elternbrief, 'gruppen'>): string {
	return b.gruppen === 'alle'
		? 'an alle Gruppen'
		: `an die ${namenListe(empfaengerGruppen(b).map((g) => gruppenName(g)))}`;
}

/** Verschickte Briefe für die Neuigkeiten: Familien ihre, die Leitung die ihrer Gruppen. */
function briefeFuerNeuigkeiten() {
	const liste =
		demo.rolle === 'eltern'
			? familienBriefe()
			: demo.rolle === 'leitung'
				? briefeFuerGruppen(
						demo.elternbriefe,
						sichtbareGruppen().map((g) => g.id)
					)
				: [];
	return liste.map((b) => ({
		id: b.id,
		titel: briefTitel(b),
		unter:
			demo.rolle === 'leitung'
				? `Elternbrief ${briefEmpfaengerText(b)} · von ${b.verschickt!.von}`
				: `Elternbrief ${briefEmpfaengerText(b)}`,
		zeit: b.verschickt!.zeit,
		bild: `bilder/briefe/${b.vorlage}.svg`
	}));
}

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
		briefe: briefeFuerNeuigkeiten(),
		aktionen: alleAktionen(),
		alben: demo.alben,
		heute
	});
}
