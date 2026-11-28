/**
 * Schnappschuss der Minis-Daten eines gelöschten Kindes (Review Block 4 W1):
 * reiner Typ, damit das Verwaltungsmodell ihn ohne den Demo-Zustand kennt
 * (Gesamt-Review K3). Angelegt und zurückgespielt in `demo/minisLoeschen`.
 */
import type { MiniMerkmale, MiniZeitraum } from '../demo/minis';
import type { GespeicherteMeldung } from '../meldungen';
import type { Abschied } from './abschied';
import type { Vertretung, ZurueckgenommeneVertretung } from './dienstwochen';
import type { ExtraMeldung, ProbenAntwort } from './extras';
import type { FerienAntwort } from './ferien';
import type { GewandAenderung, GewandMeldung } from './gewand';
import type { MerkmalAenderung } from './verlauf';

/** Ein geänderter oder entfernter Datensatz: vorher, und wie er nachher aussah (zum Wiederfinden). */
export type Aenderung<T> = { vorher: T; nachher?: string };
/** Das Kind stand in einer Liste eines anderen Datensatzes an Stelle `index`. */
export type Platz = { in: string; index: number };

export type MinisSchnappschuss = {
	merkmale?: MiniMerkmale;
	familie?: string;
	vertretungen: Aenderung<Vertretung>[];
	zurueck: Aenderung<ZurueckgenommeneVertretung>[];
	proben: ProbenAntwort[];
	zeitraeume: MiniZeitraum[];
	merkmalVerlauf: MerkmalAenderung[];
	gewandVerlauf: GewandAenderung[];
	gewandMeldungen: GewandMeldung[];
	/** Entscheidung 28.11.: Sakristei-Gewänder, die das Kind trug (werden frei). Ältere Schnappschüsse: fehlt. */
	gewaender?: string[];
	abschiede: Abschied[];
	dienstwochen: Platz[];
	anwesenheit: Platz[];
	extraMeldungen: (Platz & { meldung: ExtraMeldung })[];
	abgesprungen: Platz[];
	ferien: (Platz & { antwort: FerienAntwort })[];
	/** Gesamt-Review W1: Glocken an andere Familien, deren Vertretung wieder gesucht ist. */
	glockenNeu: string[];
	/** Gesamt-Review K8: eigene Glocken zu Abschied und Gewand (kommen beim Wiederherstellen zurück). */
	glockenWeg: GespeicherteMeldung[];
	entwurf?: {
		id: string;
		wochen: Platz[];
		teams: Platz[];
		merkmale?: MiniMerkmale;
	};
};
