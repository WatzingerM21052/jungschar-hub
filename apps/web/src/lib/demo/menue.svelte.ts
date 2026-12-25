import { kontoKinder } from '../echt/offen.svelte';
import {
	menueNavigation,
	pcKategorien,
	type MenueKategorie,
	type PcBlock,
	type PcKategorie
} from '../navigation';
import { leitungsWerkzeuge, type LeitungsWerkzeug } from '../verwaltung/rechte';
import { ich } from './auswahl.svelte';
import { kontoSicht, navRolle } from './bereich.svelte';

/*
 * Das Menü der eingeloggten Person: eine Stelle für Seitenleiste, Menüseite und
 * Kategorieübersichten. Nach Hauptrolle und Konto, nie nach der wirkenden Rolle
 * (#79), damit es beim Wechsel zwischen Leitungsraum und „Meine Kinder“ gleich
 * bleibt. Liest den Zustand, darum in einem `$derived` aufrufen.
 */

/** Leitungsrechte nur mit echter Leitungsperson: Bei Familien steht `demo.ichId` auf dem Standard. */
export const meineWerkzeuge = (): LeitungsWerkzeug[] =>
	navRolle() === 'leitung' && kontoSicht().leitung ? leitungsWerkzeuge(ich()) : [];

const mitFamilie = (): boolean =>
	navRolle() === 'leitung' && (!!kontoSicht().elternKonto || kontoKinder() > 0);

/** Kategorien der Menüseite am Handy. */
export const meinMenue = (): MenueKategorie[] =>
	menueNavigation(navRolle(), mitFamilie(), meineWerkzeuge());

/** Punkte und Kategorien der Seitenleiste am PC. */
export const meineLeiste = (): PcBlock[] =>
	pcKategorien(navRolle(), mitFamilie(), meineWerkzeuge());

/** Eine Kategorie für ihre Übersichtsseite. `undefined`: Die Person hat dort nichts. */
export const meineKategorie = (id: PcKategorie['id']): PcKategorie | undefined =>
	meineLeiste().find((b): b is PcKategorie => b.art === 'kategorie' && b.id === id);
