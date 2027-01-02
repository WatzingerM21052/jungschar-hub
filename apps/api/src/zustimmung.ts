/*
 * Foto-Zustimmung im SQL (Entscheidung 0029), dieselbe Altersregel wie
 * `fotoRegel` in der App: unter 14 oder ohne eigenes Konto zählen die Eltern,
 * ab 18 mit eigenem Konto nur man selbst, dazwischen beide. ?1 bis ?4 wie in
 * `kindrechte.ts`, `k` ist das Kind, `f` das Foto.
 */
/** ?4 ist der Geburtstag von heute 18-Jährigen, vier Jahre später der von 14-Jährigen. */
const VIERZEHN = `((substr(?4, 1, 4) + 4) || substr(?4, 5))`;
const SELBST_KONTO = `EXISTS (SELECT 1 FROM kind_konten e WHERE e.kind = k.id AND e.art = 'selbst')`;
export const ELTERN_ZAEHLEN = `(NOT ${SELBST_KONTO} OR k.geburtsdatum IS NULL OR k.geburtsdatum > ?4)`;
export const SELBST_ZAEHLT = `(${SELBST_KONTO} AND (k.geburtsdatum IS NULL OR k.geburtsdatum <= ${VIERZEHN}))`;
/** Ohne verbundene Eltern trägt die Leitung ein, was auf dem unterschriebenen Zettel steht. */
export const AUF_PAPIER = `(${ELTERN_ZAEHLEN} AND NOT EXISTS (
	SELECT 1 FROM kind_konten e WHERE e.kind = k.id AND e.art = 'eltern'))`;
const JA = (seite: string, dazu = '') => `EXISTS (SELECT 1 FROM foto_zustimmungen z
	WHERE z.kind = k.id AND z.seite = '${seite}' AND z.zugestimmt = 1 ${dazu})`;
/** Jede Seite, die zählt, hat zugestimmt. */
export const zustimmungGilt = (ja: (seite: 'eltern' | 'selbst') => string) =>
	`((NOT ${ELTERN_ZAEHLEN} OR ${ja('eltern')}) AND (NOT ${SELBST_ZAEHLT} OR ${ja('selbst')}))`;
/** Darf das Kind auf Fotos zu sehen sein? */
export const WIRKSAM = zustimmungGilt((seite) => JA(seite));
/**
 * Dasselbe für die Aufnahme `f`. Der Text bis Dezember 2026 sprach nur von Fotos,
 * für Videos zählt er deshalb nicht (Entscheidung 0044).
 */
export const WIRKSAM_HIER = zustimmungGilt((seite) =>
	JA(seite, "AND (f.sekunden = 0 OR z.fassung <> 'fotos-2026-12')")
);

export const IST_ADMIN = `(?3 = 1 AND EXISTS (
	SELECT 1 FROM rollen r WHERE r.zugang = ?2 AND r.art = 'admin'))`;
/** Der Schalter des Admins. */
export const FOTOS_AN = `EXISTS (SELECT 1 FROM schalter WHERE raum = ?1 AND name = 'fotos' AND an = 1)`;
/** Was Familien von einem Foto trennt: Schalter, Freigabe und jede einzelne Zustimmung. */
export const FOTO_SICHTBAR = `(${FOTOS_AN} AND f.fertig = 1 AND f.weg_am IS NULL AND f.frei_am IS NOT NULL
	AND NOT EXISTS (SELECT 1 FROM foto_kinder x LEFT JOIN kinder k ON k.id = x.kind
		WHERE x.foto = f.id AND (k.id IS NULL OR k.weg_am IS NOT NULL OR NOT ${WIRKSAM_HIER})))`;
