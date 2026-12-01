/**
 * „Bitte erledigen“ des Minis-Plans als gemeinsame Quelle (F1, #146): die
 * Seite /leitung/minis zeigt diese Liste, Leitungsraum und Glocke zählen
 * aus ihr. So stimmen die Zahlen überall überein. Liest den Demo-Zustand,
 * darum in einem `$derived` aufrufen.
 */
import { offeneVertretungen, wartendeVertretungen } from '../leitung';
import type { Vertretung } from '../minis/dienstwochen';
import { bitteErledigen, type AbschiedZuErledigen, type Erledigen } from '../minis/leitung';
import { offeneAbschiede } from './minisAbschied.svelte';
import { alleGottesdienste, jetztLokal } from './minisAktionen.svelte';
import { offeneErfassungen } from './minisAnwesenheit.svelte';
import { offeneExtraAbsprunge, offeneExtraMeldungen } from './minisExtras.svelte';
import { gewandVon, offeneGewandMeldungen } from './minisGewand.svelte';
import { demo } from './zustand.svelte';

const alsSache = (m: ReturnType<typeof offeneExtraMeldungen>[number]) => ({
	terminId: m.termin.id,
	miniId: m.miniId,
	extraArt: m.extra.art,
	gottesdienst: {
		id: m.termin.id,
		start: m.termin.start,
		titel: m.termin.titel,
		ort: m.termin.ort
	}
});

/**
 * D4 (Spez. §1): offene Punkte = „Bitte erledigen“. P9f1: dazu „Wer war
 * da?“ für Gottesdienste der letzten 7 Tage ohne Erfassung. P9f2a:
 * unbestätigte Meldungen zu Extra-Diensten und (Nachtrag F2/F7) bestätigte
 * Minis, die doch nicht können. P9f2b: Meldungen „Gewand wird zu klein“
 * (mit der jetzt eingetragenen Größe, Review K2) und gemeldete Abschiede
 * (nach dem Nachfragen zählt dessen Zeitpunkt). Vertretungen nur zu
 * kommenden Gottesdiensten, die es im Kalender gibt.
 */
export function minisErledigen(jetzt: string = jetztLokal()): Erledigen[] {
	const gottesdienste = alleGottesdienste();
	const gd = (id: string) => gottesdienste.find((g) => g.id === id);
	const nachBeginn = (a: Vertretung, b: Vertretung) =>
		(gd(a.gottesdienstId)?.start ?? '').localeCompare(gd(b.gottesdienstId)?.start ?? '');
	return bitteErledigen(
		wartendeVertretungen(demo.vertretungen, gottesdienste, jetzt).sort(nachBeginn),
		offeneVertretungen(demo.vertretungen, gottesdienste, jetzt).sort(nachBeginn),
		gottesdienste,
		offeneErfassungen(),
		offeneExtraMeldungen().map(alsSache),
		offeneExtraAbsprunge().map(alsSache),
		offeneGewandMeldungen().map((m) => {
			const g = gewandVon(m.miniId);
			return {
				meldungId: m.id,
				miniId: m.miniId,
				am: m.am,
				...(g !== undefined ? { groesse: g } : {})
			};
		}),
		offeneAbschiede().map((a): AbschiedZuErledigen => ({
			abschiedId: a.id,
			miniId: a.miniId,
			am: a.nachgefragtAm ?? a.gemeldetAm,
			ab: a.ab,
			...(a.grund ? { grund: a.grund } : {}),
			nachfragen: a.stand === 'nachfragen'
		}))
	);
}
