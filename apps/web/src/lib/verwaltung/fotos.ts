/**
 * Reine Regeln zur Foto-Zustimmung. Seit 20.12.2026 (Wunsch der
 * Projektleitung) ist es **eine** Zustimmung für alles, was
 * `FOTO_ZUSTIMMUNG.umfang` aufzählt, mit freiwilliger Anmerkung, statt der
 * früheren sieben Punkte F1–F7. Geblieben sind die Seiten (Eltern, selbst),
 * die Altersregel und die Übernahme der alten Einwilligung „Fotos ja“. Der
 * Stichtag kommt immer von außen, damit alles ohne Uhrzeit testbar ist.
 */
import type { FotoSeite, FotoSeitenStand, Kind } from './modell';
import { alterAm } from './stammblatt';

export type { FotoSeite, FotoSeitenStand } from './modell';

/** Galerie-Stufen eines Albums, von eng nach weit (Entscheidung 31.10.). */
export type AlbumStufe = 'teilnehmende' | 'jungschar' | 'oeffentlich';

/** Höchstlänge der Anmerkung, wie ein paar Zeilen auf dem Papier. */
export const FOTO_ANMERKUNG_MAX = 300;

/** Die Wahl einer Seite, wie sie Dialog und Papier-Formular liefern. */
export type FotoWahl = { zugestimmt: boolean; anmerkung?: string };

/** Anmerkung bereinigt: getrimmt, gekürzt, leer = keine. */
export function anmerkungBereinigt(text: string | undefined): string | undefined {
	const t = (text ?? '').trim().slice(0, FOTO_ANMERKUNG_MAX).trim();
	return t ? t : undefined;
}

/** Hat diese Seite zugestimmt (und nicht widerrufen)? */
export const fotoSeiteZugestimmt = (stand: FotoSeitenStand | undefined): boolean =>
	!!stand?.zugestimmt;

/**
 * Wessen Seite zählt (dieselbe Altersregel wie seit D2): unter 14 oder ohne
 * eigenes Konto die Eltern-Seite, ab 18 mit eigenem Konto nur die eigene,
 * dazwischen (auch mit eigenem Konto ohne Geburtsdatum) beide.
 */
export function fotoRegel(kind: Kind, stichtag: string): 'eltern' | 'beide' | 'selbst' {
	const alter = kind.geburtsdatum ? alterAm(kind.geburtsdatum, stichtag) : undefined;
	if (!kind.selbst || (alter !== undefined && alter < 14)) return 'eltern';
	if (alter !== undefined && alter >= 18) return 'selbst';
	return 'beide';
}

/** Die Seiten, die nach `fotoRegel` zählen. */
export function fotoSeitenFuer(kind: Kind, stichtag: string): FotoSeite[] {
	const regel = fotoRegel(kind, stichtag);
	return regel === 'beide' ? ['eltern', 'selbst'] : [regel];
}

/**
 * Darf das Kind fotografiert und auf den Fotos gezeigt werden? Bei 14–17
 * nur, wenn beide Seiten zugestimmt haben.
 */
export function fotosWirksam(kind: Kind, stichtag: string): boolean {
	const seiten = kind.einwilligung.fotoSeiten;
	return fotoSeitenFuer(kind, stichtag).every((s) => fotoSeiteZugestimmt(seiten?.[s]));
}

/**
 * Stand für Familie und Brief: `ja` (gilt), `nein` (eine zählende Seite hat
 * „keine Fotos“ gewählt) oder `offen` (eine zählende Seite hat noch nicht
 * gewählt, keine sagt nein).
 */
export function fotoStand(kind: Kind, stichtag: string): 'ja' | 'nein' | 'offen' {
	const seiten = kind.einwilligung.fotoSeiten;
	const zaehlt = fotoSeitenFuer(kind, stichtag).map((s) => seiten?.[s]);
	if (zaehlt.some((s) => s && !s.zugestimmt)) return 'nein';
	if (zaehlt.some((s) => !s)) return 'offen';
	return 'ja';
}

/**
 * Die Anmerkungen der zählenden Seiten, wenn die Zustimmung gilt. Ohne
 * Zustimmung spielen sie keine Rolle (es gibt ohnehin keine Fotos).
 */
export function fotoAnmerkungen(
	kind: Kind,
	stichtag: string
): { seite: FotoSeite; text: string }[] {
	if (!fotosWirksam(kind, stichtag)) return [];
	const seiten = kind.einwilligung.fotoSeiten;
	return fotoSeitenFuer(kind, stichtag).flatMap((seite) => {
		const text = seiten?.[seite]?.anmerkung;
		return text ? [{ seite, text }] : [];
	});
}

/** Zusammenfassung für Familie und Stammblatt: „Fotos erlaubt“ usw. */
export function fotosZusammenfassung(wirksam: boolean, mitAnmerkung = false): string {
	if (!wirksam) return 'Keine Fotos';
	return mitAnmerkung ? 'Fotos erlaubt, mit Anmerkung' : 'Fotos erlaubt';
}

/**
 * Kurz für die Leitung (Stand aus `fotoStand`): „Fotos: ja“, „Fotos: ja ·
 * Anmerkung“, „Fotos: nein“ oder „Fotos: offen“ (noch nicht gewählt; bis
 * dahin wie „nein“ behandeln).
 */
export function fotosMarke(stand: 'ja' | 'nein' | 'offen', mitAnmerkung = false): string {
	if (stand === 'offen') return 'Fotos: offen';
	if (stand === 'nein') return 'Fotos: nein';
	return mitAnmerkung ? 'Fotos: ja · Anmerkung' : 'Fotos: ja';
}

/**
 * Darf das Kind in einem Album zu sehen sein? Seit 20.12. für jede Stufe
 * dieselbe Zustimmung (sie umfasst Galerie und Veröffentlichung).
 * Gruppenfotos sind davon unberührt; das regelt die Leitung beim Auswählen.
 */
export function darfInAlbum(kind: Kind, _stufe: AlbumStufe, stichtag: string): boolean {
	return fotosWirksam(kind, stichtag);
}

/**
 * Neuer Stand einer Seite nach einer Wahl (rein). `widerrufen` ist `true`,
 * wenn eine bestehende Zustimmung wegfällt. `geaendert` ist `false`, wenn
 * Zustimmung und Anmerkung gleich bleiben (dann bleibt auch das Datum); eine
 * erste Wahl zählt immer als Änderung, auch „keine Fotos“. Ohne Zustimmung
 * wird keine Anmerkung gespeichert.
 */
export function fotoSeiteSetzen(
	vorher: FotoSeitenStand | undefined,
	wahl: FotoWahl,
	stichtag: string,
	herkunft: 'app' | 'papier'
): { stand: FotoSeitenStand; geaendert: boolean; widerrufen: boolean } {
	const anmerkung = wahl.zugestimmt ? anmerkungBereinigt(wahl.anmerkung) : undefined;
	const gleich =
		vorher !== undefined &&
		vorher.zugestimmt === wahl.zugestimmt &&
		(vorher.anmerkung ?? undefined) === anmerkung;
	if (gleich) return { stand: structuredClone(vorher), geaendert: false, widerrufen: false };
	const stand: FotoSeitenStand = {
		am: stichtag,
		herkunft,
		zugestimmt: wahl.zugestimmt,
		...(anmerkung ? { anmerkung } : {})
	};
	return { stand, geaendert: true, widerrufen: !!vorher?.zugestimmt && !wahl.zugestimmt };
}

/**
 * Übernahme der bisherigen Einwilligung „Fotos“ bzw. „Fotos (selbst)“: Sie
 * wird zur Zustimmung mit demselben Datum, ein Widerruf bleibt ein Widerruf.
 * Hatten die Eltern zusätzlich die frühere Erlaubnis „Fotos in der Gruppe:
 * nein“ (`erlaubnisNein`), gilt „keine Fotos“.
 */
export function fotoSeiteUebernehmen(
	alt: { am: string; widerrufenAm?: string } | undefined,
	optionen: { erlaubnisNein?: boolean; herkunft?: 'app' | 'papier'; anmerkung?: string } = {}
): FotoSeitenStand | undefined {
	if (!alt) return undefined;
	const herkunft = optionen.herkunft ?? 'app';
	if (optionen.erlaubnisNein) return { am: alt.am, herkunft, zugestimmt: false };
	if (alt.widerrufenAm) return { am: alt.widerrufenAm, herkunft, zugestimmt: false };
	const anmerkung = anmerkungBereinigt(optionen.anmerkung);
	return { am: alt.am, herkunft, zugestimmt: true, ...(anmerkung ? { anmerkung } : {}) };
}

/**
 * Schlüssel in `einwilligung.letzterWiderruf` für eine Seite: wie bisher
 * `fotos` für die Eltern und `fotosSelbst` für die eigene Zustimmung.
 */
export function fotoWiderrufSchluessel(seite: FotoSeite): 'fotos' | 'fotosSelbst' {
	return seite === 'eltern' ? 'fotos' : 'fotosSelbst';
}
