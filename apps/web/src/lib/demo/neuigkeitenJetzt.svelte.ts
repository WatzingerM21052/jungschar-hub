/**
 * Neuigkeiten des angemeldeten Kontos aus dem Demo-Zustand (Rework P6), als
 * gemeinsame Quelle für die Startseite und `/neuigkeiten`. Liest den Zustand,
 * darum in einem `$derived` aufrufen.
 */
import { alben } from '../galerie.svelte';
import { neuigkeitenFuer, type Neuigkeit } from '../neuigkeiten';
import { alleAktionen } from './aktionenJetzt.svelte';
import { demo } from './zustand.svelte';
import { sichtbareBriefe, sichtbareInfos } from '../post/meine.svelte';
import { empfaengerGruppen } from './elternbriefeAktionen.svelte';
import { gruppenName } from './gruppenNamen.svelte';
import { namenListe } from '../elternbriefe/platzhalter';
import type { Elternbrief } from '../elternbriefe/modell';

/** „an alle Gruppen“ oder „an die Füchse und Wichtel“. */
export function briefEmpfaengerText(b: Pick<Elternbrief, 'gruppen'>): string {
	return b.gruppen === 'alle'
		? 'an alle Gruppen'
		: `an die ${namenListe(empfaengerGruppen(b).map((g) => gruppenName(g)))}`;
}

const briefeFuerNeuigkeiten = () =>
	sichtbareBriefe().map((b) => ({
		id: b.id,
		titel: b.titel,
		unter: `Elternbrief ${briefEmpfaengerText(b)}${demo.rolle === 'leitung' ? ` · von ${b.von}` : ''}`,
		zeit: b.zeit,
		bild: `bilder/briefe/${b.vorlage}.svg`
	}));

/**
 * Bewusst ohne den Kinder-Filter der Eltern: Neuigkeiten sind Inhalte der
 * Jungschar, keine Aufgaben zu einem Kind. Infos richten sich nach der
 * wirkenden Rolle (`demo.rolle`), wie die Seite „Infos“ selbst.
 */
export function meineNeuigkeiten(heute: string): Neuigkeit[] {
	const infos = sichtbareInfos();
	const gruppen = infos.map((i) => i.gruppe);
	return neuigkeitenFuer({
		rolle: demo.rolle,
		gruppen,
		leitungGruppen: gruppen,
		infos,
		briefe: briefeFuerNeuigkeiten(),
		aktionen: alleAktionen(),
		alben: alben() ?? [],
		heute
	});
}
