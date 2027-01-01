/**
 * Gruppen und Kinder am Server (Entscheidung 0011). Bewusst getrennt vom
 * Demo-Speicher: Echte und erfundene Kinder dürfen sich nie mischen. Nichts
 * davon wird am Gerät gespeichert, jede Seite holt sich, was sie zeigt.
 */
import type { AllergenId } from '../allergene';
import type { KindErnaehrung, Kontaktperson } from '../verwaltung/modell';
import { FOTO_FASSUNG } from '../verwaltung/fotoZustimmung';
import { fehlerText, ruf, type Antwort } from './konto';
import { apiHolen } from './verbindung';

export type Gruppe = {
	id: string;
	name: string;
	symbol: string;
	alterVon: number | null;
	alterBis: number | null;
	stand: number;
	leitung: boolean;
	/** Die Minis der Pfarre, für sie gibt es den Dienstplan. */
	minis?: boolean;
};
type FotoSeite = 'eltern' | 'selbst';
/** Foto-Zustimmung (Entscheidung 0029). */
export type FotoStand = {
	/** Haben alle zugestimmt, auf die es ankommt? */
	gilt: boolean;
	zaehlt: FotoSeite[];
	/** Für wen dieses Konto entscheidet, nur in der Familie. */
	seite?: FotoSeite;
	/** Kein Elternteil verbunden: Die Leitung trägt ein, was auf dem Zettel steht. */
	aufPapier?: boolean;
	seiten: Partial<Record<FotoSeite, { zugestimmt: boolean; anmerkung: string; am: number }>>;
};
export type EchtesKind = {
	id: string;
	vorname: string;
	nachname: string;
	rufname: string;
	geburtsdatum: string | null;
	tshirt: string;
	status: 'aktiv' | 'gesperrt';
	stand: number;
	gruppen: string[];
	/** Warum dieses Konto das Kind sieht. Beides zugleich ist möglich. */
	leitung: boolean;
	familie: boolean;
	/** Gibt es eine Notfallkarte? Ihr Inhalt kommt nur beim Öffnen. */
	karte: boolean;
	/** Hat die Familie Erlaubnisse und Abholung eingetragen? */
	blatt?: boolean;
	/** Zeitpunkt des Fotos zum Erkennen, wenn dieses Konto es sehen darf. */
	erkennungsfoto?: number | null;
	/** Wer dem Foto zum Erkennen zugestimmt hat, nur für die Familie. */
	erkennungSeiten?: FotoSeite[];
	/** Die Leitung hat das Protokoll für dieses Konto freigegeben. */
	protokoll?: boolean;
	/** Das Geburtsdatum ändern nur die Eltern. */
	datumFest: boolean;
	fotos: FotoStand;
	/** Hat die Familie die Löschung verlangt? Mit `abgelehntAm` samt Begründung ist der Antrag erledigt. */
	loeschantrag?: { am: number; abgelehntAm: number | null; begruendung: string | null } | null;
};
export const fotoStandVon = (f: FotoStand): 'ja' | 'nein' | 'offen' =>
	f.gilt ? 'ja' : f.zaehlt.some((s) => f.seiten[s]?.zugestimmt === false) ? 'nein' : 'offen';
export const fotoAnmerkung = (f: FotoStand): string =>
	f.gilt
		? f.zaehlt
				.map((s) => f.seiten[s]?.anmerkung)
				.filter(Boolean)
				.join(' · ')
		: '';
export type Karte = {
	kontakte: Kontaktperson[];
	allergene: AllergenId[];
	medikamente: string;
	ernaehrung: KindErnaehrung | '';
	hinweis: string;
};
export type Bestand = {
	gruppen: Gruppe[];
	kinder: EchtesKind[];
	/** Hat der Admin Fotos zum Erkennen eingeschaltet? */
	erkennung?: boolean;
};

/** Alles, was dieses Konto sehen darf, Seite für Seite. */
export async function kinderHolen(): Promise<Antwort<Bestand>> {
	const kinder: EchtesKind[] = [];
	let nach = '';
	try {
		for (;;) {
			const r = await apiHolen(`/kinder?nach=${encodeURIComponent(nach)}`, {
				signal: AbortSignal.timeout(15_000)
			});
			if (!r.ok) return { art: r.status === 401 ? 'ausgeloggt' : 'netz' };
			const d = (await r.json()) as Bestand & { weiter: string | null };
			kinder.push(...d.kinder);
			if (d.weiter === null) {
				kinder.sort((a, b) => name(a).localeCompare(name(b), 'de'));
				return { art: 'ok', daten: { gruppen: d.gruppen, kinder, erkennung: d.erkennung } };
			}
			nach = d.weiter;
		}
	} catch {
		return { art: 'netz' };
	}
}
export const name = (k: { vorname: string; nachname: string }): string =>
	`${k.vorname} ${k.nachname}`;

type Stand = { stand: number };
const kinder = <T>(pfad: string, daten: unknown) => ruf<T>(pfad, daten, 'kinder');
export const gruppeSpeichern = (
	d: Pick<Gruppe, 'name' | 'symbol' | 'alterVon' | 'alterBis'> & { id?: string; stand?: number }
) => kinder<Stand & { id: string }>('/gruppe/speichern', d);
export const kindAnlegen = (d: { vorname: string; nachname: string; gruppe: string }) =>
	kinder<Stand & { id: string }>('/anlegen', d);
export const nameAendern = (d: { id: string; stand: number; vorname: string; nachname: string }) =>
	kinder<Stand>('/name', d);
export const stammdatenSpeichern = (
	d: Pick<EchtesKind, 'id' | 'stand' | 'rufname' | 'geburtsdatum' | 'tshirt'>
) => kinder<Stand>('/stammdaten', d);
export const gruppeSetzen = (id: string, gruppe: string, dabei: boolean) =>
	kinder<{ ok: true }>('/gruppe', { id, gruppe, dabei });
export const sperren = (d: { id: string; stand: number; gesperrt: boolean }) =>
	kinder<Stand>('/sperren', d);
/** Nur auf ausdrücklichen Tipp aufrufen: Jeder Blick der Leitung steht im Protokoll. */
export const karteOeffnen = (id: string) =>
	kinder<Stand & { karte: Karte | null }>('/karte', { id });
export const karteSpeichern = (d: { id: string; stand: number; karte: Karte }) =>
	kinder<Stand>('/karte/speichern', { ...d, einwilligung: 'notfall-und-essen' });
export const fotosVomZettel = (id: string, zugestimmt: boolean, anmerkung: string) =>
	kinder<{ ok: true }>('/fotos/papier', { id, zugestimmt, anmerkung, fassung: FOTO_FASSUNG });
export const fotosEntscheiden = (id: string, zugestimmt: boolean, anmerkung: string) =>
	kinder<{ ok: true }>('/fotos', { id, zugestimmt, anmerkung, fassung: FOTO_FASSUNG });
export const karteWiderrufen = (id: string) => kinder<{ ok: true }>('/karte/widerrufen', { id });

/** Fehlertext oder nichts, wenn es geklappt hat (für `absenden` am Dialog). */
export function absageText(e: Antwort<unknown>): string | undefined {
	if (e.art === 'ok') return undefined;
	return e.art === 'falsch' ? 'Bitte prüfe deine Angaben.' : fehlerText(e);
}
