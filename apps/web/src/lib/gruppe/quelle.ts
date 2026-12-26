/**
 * Woher Anwesenheit und Abzeichen einer Gruppe kommen und wohin sie gehen
 * (Entscheidung 0018). Die Ansichten kennen nur diese Schnittstelle: In der
 * Testversion steht der Demo-Speicher dahinter, im echten Konto der Server.
 */
import type { AbzeichenArt } from '../demo/gruppen';
import type { KalenderTermin } from '../demo/termine';
import type { Umkehr } from '../demo/zustand.svelte';
import type { VergebenesAbzeichen } from '../verwaltung/modell';

/** Mehr braucht keine dieser Ansichten über ein Kind zu wissen. */
export type GruppenKind = {
	id: string;
	vorname: string;
	nachname: string;
	geburtsdatum?: string;
};

export type GruppenQuelle = {
	/** Wechselt sie, beginnt die Auswahl in den Ansichten neu. */
	readonly id: string;
	readonly name: string;
	readonly kinder: readonly GruppenKind[];
	readonly termine: readonly KalenderTermin[];
	readonly abgesagt: readonly string[];
	/** Kinder je Termin. Kein Eintrag: noch offen, leere Liste: niemand da. */
	readonly anwesenheit: Readonly<Record<string, readonly string[]>>;
	readonly abzeichen: Readonly<Record<string, readonly VergebenesAbzeichen[]>>;
	readonly katalog: readonly AbzeichenArt[];
	readonly darf: {
		readonly abhaken: boolean;
		readonly vergeben: boolean;
		readonly katalog: boolean;
		/** Termine öffnen und bearbeiten. */
		readonly termine: boolean;
	};
	/** Ist noch etwas unterwegs? Solange steht nirgends „Gespeichert“. */
	readonly speichert: boolean;
	foto(kindId: string): string | undefined;
	/** Adresse des Stammblatts, sofern es eines gibt. */
	stammblatt(kindId: string): string | undefined;
	umschalten(terminId: string, kindId: string): void;
	/** `null`: nichts geändert, ein Fehler ist schon gemeldet. */
	setzen(terminId: string, kinder: string[], da: boolean): Promise<Umkehr | null>;
	/** Kinder, bei denen sich wirklich etwas geändert hat. `null`: Fehler, schon gemeldet. */
	vergeben(abzeichenId: string, kinder: string[], datum: string): Promise<string[] | null>;
	abnehmen(abzeichenId: string, kinder: string[], datum: string): Promise<string[] | null>;
	/** Wie viele Kinder haben es? `undefined`: nicht bekannt. */
	traeger(abzeichenId: string): number | undefined;
};

/** Hat das Kind dieses Abzeichen schon für diesen Tag? */
export const hatAm = (q: GruppenQuelle, kindId: string, abzeichenId: string, datum: string) =>
	q.abzeichen[kindId]?.some((a) => a.id === abzeichenId && a.datum.slice(0, 10) === datum) ?? false;
