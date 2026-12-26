import { FAMILIE, leitetGruppe } from './kindrechte';

/*
 * Wer bekommt Post (Entscheidung 0019)? Die einzige Stelle dafür, wie bei den
 * Kindern im SQL jeder Abfrage. `p` ist die Post, ?1 bis ?4 wie in `kindrechte.ts`.
 */
/** Familien lesen, was an eine Gruppe ihrer aktiven Kinder ging. Briefe nur Eltern. */
export const BEKOMMT = `(p.raum = ?1 AND p.zurueck_am IS NULL AND EXISTS (
	SELECT 1 FROM post_gruppen pg JOIN kind_gruppen kg ON kg.gruppe = pg.gruppe
	JOIN kinder k ON k.id = kg.kind AND k.status = 'aktiv'
	JOIN kind_konten e ON e.kind = k.id AND e.zugang = ?2
	WHERE pg.post = p.id AND (p.art = 'info' OR e.art = 'eltern') AND ${FAMILIE}))`;
/** Leitet mindestens eine Empfängergruppe: darf mitlesen. */
export const LIEST_MIT = `(p.raum = ?1 AND EXISTS (
	SELECT 1 FROM post_gruppen pg WHERE pg.post = p.id AND ${leitetGruppe('pg.gruppe')}))`;
/** Leitet jede Empfängergruppe: darf zurückziehen. */
export const LEITET_ALLE = `(${LIEST_MIT} AND NOT EXISTS (
	SELECT 1 FROM post_gruppen pg WHERE pg.post = p.id AND NOT ${leitetGruppe('pg.gruppe')}))`;

/** Aktive Kinder in Gruppen, die man leitet. `gruppen` ist eine Quelle mit der Spalte `gruppe`. */
const kinderIn = (gruppen: string) => `${gruppen}
	JOIN kind_gruppen kg ON kg.gruppe = pg.gruppe
	JOIN kinder k ON k.id = kg.kind AND k.raum = ?1 AND k.status = 'aktiv' AND ${leitetGruppe('pg.gruppe')}`;
/** Volljährig mit eigenem Konto: Dann bekommen die Eltern nichts mehr, wie in `FAMILIE`. */
const ENTSCHEIDET_SELBST = `(k.geburtsdatum <= ?4 AND EXISTS (
	SELECT 1 FROM kind_konten s WHERE s.kind = k.id AND s.art = 'selbst'))`;

/** Eltern (`z`), die über Gruppen, die man leitet, Post bekommen, mit ihrem Kind (`k`). */
export const familienIn = (gruppen: string) => `${kinderIn(gruppen)}
	JOIN kind_konten e ON e.kind = k.id AND e.art = 'eltern' AND coalesce(NOT ${ENTSCHEIDET_SELBST}, 1)
	JOIN zugaenge z ON z.id = e.zugang`;
/** Kinder, deren Familie nichts bekommt, weil kein Elternkonto verbunden ist: Papier mitgeben. */
export const ohneKontoIn = (gruppen: string) => `${kinderIn(gruppen)}
	AND NOT EXISTS (SELECT 1 FROM kind_konten x WHERE x.kind = k.id AND x.art = 'eltern')
	AND coalesce(NOT ${ENTSCHEIDET_SELBST}, 1)`;

/** Die Empfängergruppen einer Post (`p`) bzw. eine Liste von Gruppen als JSON in ?5. */
export const GRUPPEN_DER_POST = `post_gruppen pg`;
export const GRUPPEN_AUS_LISTE = `(SELECT DISTINCT value AS gruppe FROM json_each(?5)) pg`;
