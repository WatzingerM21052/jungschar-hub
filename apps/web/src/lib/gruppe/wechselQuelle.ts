import type { Kind, Verwaltungsgruppe, Wechselanfrage } from '../verwaltung/modell';

export type WechselKind = Pick<Kind, 'id' | 'vorname' | 'nachname' | 'geburtsdatum' | 'gruppen'> & {
	status: string;
};
export type WechselGruppe = Omit<Verwaltungsgruppe, 'leitung'>;

/**
 * Woher der Jahreswechsel seine Kinder und Vorschläge hat: aus dem Testbereich
 * oder vom Server (Entscheidung 0039). Die Ansicht ist für beide dieselbe.
 */
export type WechselQuelle = {
	readonly kinder: readonly WechselKind[];
	readonly gruppen: readonly WechselGruppe[];
	readonly wechsel: readonly Wechselanfrage[];
	/** Das Recht „Gruppenwechsel“ fehlt: nur ansehen. */
	readonly gesperrt: boolean;
	/** Fragt zuerst den Server. Ein Text heißt: Es ging nicht. */
	senden?: (kindId: string, nachGruppe: string) => Promise<string | undefined>;
	/** Nach der Rückmeldung am Knopf. Ein Text heißt: Es ging nicht. */
	gesendet: (kindId: string, nachGruppe: string) => string | undefined;
	zurueckziehen: (id: string) => Promise<string | undefined>;
	/** Muss die Familie ihre Daten noch bestätigen? Fehlt es, gibt es diese Tafel nicht. */
	datenFaellig?: (kindId: string) => boolean;
	/** „Macht nicht weiter?“ öffnet das Kind hier statt im Stammblatt. */
	onkind?: (kindId: string) => void;
};
