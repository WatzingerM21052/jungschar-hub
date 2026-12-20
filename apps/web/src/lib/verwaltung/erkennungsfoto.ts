/**
 * Reine Regeln zum „Foto zum Erkennen“ (D5, Prüfliste F5): eine eigene
 * Einwilligung, nur damit die Gruppenleitung ein Kind beim Abhaken erkennt.
 * Keine Veröffentlichung, unabhängig von der Foto-Zustimmung.
 *
 * Wer entscheidet, ist dieselbe Altersregel wie bei der Foto-Zustimmung
 * (`fotoRegel`): unter 14 die Eltern, 14 bis 17 beide Seiten (es gilt nur,
 * was beide eingeschaltet haben), ab 18 mit eigenem Konto das Mitglied
 * allein. Der Stichtag kommt immer von außen.
 */
import { fotoRegel } from './fotos';
import type { FotoSeite, Kind, Person, Verwaltungsgruppe } from './modell';
import { leitetGruppeVon } from './rechte';

/** Höchste Kantenlänge des gespeicherten Fotos in Pixeln (quadratisch). */
export const ERKENNUNG_KANTE = 256;

/**
 * Obergrenze für die gespeicherte Daten-URL (Zeichen). Ein JPEG mit 256 ×
 * 256 liegt weit darunter; die Grenze fängt alles ab, was nicht aus dem
 * Verkleinern kommt.
 */
export const ERKENNUNG_MAX_ZEICHEN = 200_000;

/**
 * Wer ein Foto sehen will. `familie`: ein Konto ohne Leitungsrolle (Eltern
 * oder das Kind selbst). `leitung`: eine Leitungsperson mit den Gruppen, um
 * zu prüfen, ob sie eine Gruppe des Kindes leitet. Alle anderen Orte und
 * Rollen (Galerie, Minis, Druck, Verwaltung) übergeben `sonst` oder rufen
 * die Funktion gar nicht auf.
 */
export type FotoBetrachter =
	| { art: 'familie'; kontoId: string }
	| { art: 'leitung'; person: Person; gruppen: Verwaltungsgruppe[] }
	| { art: 'sonst' };

/** Welche Seiten zustimmen müssen (dieselbe Regel wie die Foto-Zustimmung). */
export function erkennungSeiten(kind: Kind, stichtag: string): FotoSeite[] {
	const regel = fotoRegel(kind, stichtag);
	if (regel === 'eltern') return ['eltern'];
	if (regel === 'selbst') return ['selbst'];
	return ['eltern', 'selbst'];
}

/** Gilt die Einwilligung am Stichtag? Bei 14–17 nur, wenn beide Seiten eingeschaltet haben. */
export function erkennungWirksam(kind: Kind, stichtag: string): boolean {
	const e = kind.einwilligung.erkennung;
	return erkennungSeiten(kind, stichtag).every((s) => e?.[s] !== undefined);
}

/**
 * Das Foto zum Erkennen für diesen Betrachter, sonst `undefined` (dann zeigt
 * die Oberfläche den Anfangsbuchstaben). Zentrale Regel (Spez. D5 §1):
 *
 * - nur bei wirksamer Einwilligung und vorhandenem Foto;
 * - Familie: das Kind selbst und die Eltern, solange sie mitentscheiden
 *   (nicht mehr ab 18 mit eigenem Konto, nie über eine Info-Kopplung);
 * - Leitung: nur wer eine Gruppe des Kindes leitet und nur bei aktiven
 *   Kindern; Verantwortliche, Admin, Minis-Verantwortliche und eine
 *   Einteilung für eine Aktion reichen nicht.
 */
export function erkennungsFoto(
	kind: Kind,
	betrachter: FotoBetrachter,
	stichtag: string
): string | undefined {
	const foto = kind.erkennungsFoto;
	if (!foto || !istErkennungsBild(foto.bild) || !erkennungWirksam(kind, stichtag)) return undefined;
	if (betrachter.art === 'familie') {
		const selbst = kind.selbst !== undefined && kind.selbst === betrachter.kontoId;
		const eltern =
			kind.eltern.includes(betrachter.kontoId) && fotoRegel(kind, stichtag) !== 'selbst';
		return selbst || eltern ? foto.bild : undefined;
	}
	if (betrachter.art === 'leitung') {
		if (kind.status !== 'aktiv') return undefined;
		return leitetGruppeVon(betrachter.person, kind, betrachter.gruppen) ? foto.bild : undefined;
	}
	return undefined;
}

/**
 * Nur, was aus dem Verkleinern kommt: eine JPEG-Daten-URL in Base64 und nicht
 * länger als `ERKENNUNG_MAX_ZEICHEN`. Alles andere (andere Formate, Links auf
 * fremde Adressen, riesige Daten) wird weder gespeichert noch gezeigt.
 */
export function istErkennungsBild(bild: string): boolean {
	return (
		bild.length <= ERKENNUNG_MAX_ZEICHEN && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(bild)
	);
}

/**
 * Mittiger, quadratischer Ausschnitt eines Bildes (`sx`, `sy`, `seite`) und
 * die Zielgröße `ziel` (höchstens `kante`, nie größer als das Original).
 * Ohne gültige Maße `null`.
 */
export function zuschnitt(
	breite: number,
	hoehe: number,
	kante: number = ERKENNUNG_KANTE
): { sx: number; sy: number; seite: number; ziel: number } | null {
	if (!(breite > 0) || !(hoehe > 0) || !Number.isFinite(breite) || !Number.isFinite(hoehe))
		return null;
	const seite = Math.floor(Math.min(breite, hoehe));
	if (seite < 1) return null;
	return {
		sx: Math.floor((breite - seite) / 2),
		sy: Math.floor((hoehe - seite) / 2),
		seite,
		ziel: Math.min(seite, kante)
	};
}
