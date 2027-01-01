/*
 * Wer darf an welches Kind (Entscheidung 0011)? Die einzige Stelle dafür.
 *
 * Die Bedingungen stehen im SQL jeder Abfrage, auch beim Schreiben: So kann
 * sich zwischen Prüfen und Ändern nichts verschieben. Feste Plätze:
 * ?1 Raum, ?2 Zugang, ?3 starke Sitzung (0/1), ?4 Geburtstag von heute 18-Jährigen.
 * `k` ist immer das Kind.
 */
import type { Zugang } from './konto';
import type { GlRecht } from './rollen';

/** Admin und Verantwortliche: alle Kinder ihres Raums, aber nur in einer starken Sitzung. */
export const VERWALTUNG = `(?3 = 1 AND EXISTS (
	SELECT 1 FROM rollen r WHERE r.zugang = ?2 AND r.art IN ('admin', 'verantwortlich')))`;

/**
 * Hat der Admin dieses Recht nicht weggenommen (Entscheidung 0035)? Gehört zusätzlich in jede
 * Änderung einer Gruppenleitung, nie ins Ansehen. Die Verwaltung betrifft es nicht.
 */
export const darfNoch = (recht: GlRecht) => `(${VERWALTUNG} OR NOT EXISTS (
	SELECT 1 FROM entzogene_rechte er WHERE er.zugang = ?2 AND er.recht = '${recht}'))`;

/** Irgendeine Leitung, in einer starken Sitzung: für Zahlen ohne Namen. */
export const IST_LEITUNG = `(?3 = 1 AND EXISTS (
	SELECT 1 FROM rollen r WHERE r.zugang = ?2 AND r.art IN ('admin', 'verantwortlich', 'gl')))`;

/** Wie `IST_LEITUNG`, dazu Minis-Verantwortliche: für Sachen ohne Kinderdaten (Fundbüro). */
export const JEDE_LEITUNG = `(?3 = 1 AND EXISTS (
	SELECT 1 FROM rollen r WHERE r.zugang = ?2 AND r.art IN ('admin', 'verantwortlich', 'gl', 'minis')))`;

/**
 * Verwaltung oder Leitung einer Gruppe des Kindes. Gesperrte Kinder sieht nur die Verwaltung.
 * Im Papierkorb (`weg_am`) sieht ein Kind niemand mehr, außer über `papierkorb.ts`.
 */
export const LEITET = `(k.raum = ?1 AND k.weg_am IS NULL AND (${VERWALTUNG} OR (?3 = 1 AND k.status = 'aktiv' AND EXISTS (
	SELECT 1 FROM rollen r JOIN kind_gruppen kg ON kg.gruppe = r.gruppe
	WHERE r.zugang = ?2 AND r.art = 'gl' AND kg.kind = k.id))))`;

/**
 * Familie: nur über die feste Verknüpfung. Ist das Mitglied volljährig und hat
 * ein eigenes Konto, entscheidet es allein (wie `mitgliedEntscheidetSelbst` in der App).
 */
export const FAMILIE = `(k.raum = ?1 AND k.weg_am IS NULL AND EXISTS (
	SELECT 1 FROM kind_konten kk WHERE kk.kind = k.id AND kk.zugang = ?2 AND (
		kk.art = 'selbst' OR k.geburtsdatum IS NULL OR k.geburtsdatum > ?4
		OR NOT EXISTS (SELECT 1 FROM kind_konten s WHERE s.kind = k.id AND s.art = 'selbst'))))`;

/** Leitet diese Gruppe (`gruppe` ist ein SQL-Ausdruck) oder gehört zur Verwaltung. */
export const leitetGruppe = (gruppe: string) => `(?3 = 1 AND EXISTS (
	SELECT 1 FROM rollen r JOIN gruppen g ON g.id = ${gruppe} AND g.raum = ?1
	WHERE r.zugang = ?2 AND (r.art IN ('admin', 'verantwortlich') OR (r.art = 'gl' AND r.gruppe = g.id))))`;

/** Der Tag in Österreich, vor `jahre` Jahren. */
export function tagVor(jahre: number, jetzt = Date.now()): string {
	const tag = new Intl.DateTimeFormat('sv-SE', {
		timeZone: 'Europe/Vienna'
	}).format(jetzt);
	return `${Number(tag.slice(0, 4)) - jahre}${tag.slice(4)}`;
}

/** Werte für ?1 bis ?4. */
export const wer = (z: Zugang) => [z.raum, z.id, z.stark ? 1 : 0, tagVor(18)] as const;

/** Führt den Minis-Dienstplan (Entscheidung 0020): Verwaltung oder Minis-Verantwortliche. */
export const FUEHRT_MINIS = `(?3 = 1 AND EXISTS (
	SELECT 1 FROM rollen r WHERE r.zugang = ?2 AND r.art IN ('admin', 'verantwortlich', 'minis')))`;

/** Aktives Kind in der Gruppe, die als Minis-Gruppe festgelegt ist. */
export const IST_MINI = `(k.raum = ?1 AND k.weg_am IS NULL AND k.status = 'aktiv' AND EXISTS (
	SELECT 1 FROM kind_gruppen mg JOIN gruppen g ON g.id = mg.gruppe AND g.raum = ?1 AND g.minis = 1
	WHERE mg.kind = k.id))`;
