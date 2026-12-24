import type { D1Database } from '@cloudflare/workers-types';

/*
 * Bremse gegen Durchprobieren (Entscheidung 0007). Es gibt nur Wartezeiten, die
 * von selbst ablaufen, nie eine dauerhafte Sperre.
 *
 * Gezählt wird, BEVOR das Passwort geprüft wird, in einem einzigen Schritt der
 * Datenbank: Viele Anfragen gleichzeitig kommen so nicht an der Bremse vorbei.
 */
export type Regel = {
	/** So viele Versuche ohne Wartezeit. */
	frei: number;
	/** Erste Wartezeit; sie verdoppelt sich mit jedem weiteren Versuch. */
	ersteMs: number;
	hoechstensMs: number;
	/** So lange ohne Versuch, dann beginnt die Zählung neu (sonst `VERGESSEN_MS`). */
	vergessenMs?: number;
};

/** Ein Konto von einem Anschluss aus: Hier wird wirklich gebremst. */
export const KONTO_UND_ANSCHLUSS: Regel = {
	frei: 5,
	ersteMs: 30_000,
	hoechstensMs: 15 * 60_000
};
/** Ein Anschluss für viele Konten. Großzügig: Im Pfarrheim teilen sich viele einen. */
export const ANSCHLUSS: Regel = {
	frei: 40,
	ersteMs: 30_000,
	hoechstensMs: 15 * 60_000,
	// Sonst summieren sich die Tippfehler eines ganzen Abends im Pfarrheim.
	vergessenMs: 60 * 60_000
};
/** Falsche Einladungscodes je Anschluss. Wer einen richtigen hat, zählt nicht mit. */
export const EINLADUNG: Regel = {
	frei: 20,
	ersteMs: 30_000,
	hoechstensMs: 15 * 60_000,
	vergessenMs: 60 * 60_000
};
/**
 * Ein Konto von überall. Nur kurz: Sonst könnte jeder, der die E-Mail kennt,
 * die richtige Person aussperren.
 */
export const KONTO: Regel = { frei: 60, ersteMs: 1_000, hoechstensMs: 8_000 };

/** Nach einem Tag ohne Versuch beginnt die Zählung neu, dann wird auch gelöscht. */
export const VERGESSEN_MS = 24 * 60 * 60_000;

/**
 * Muss einer dieser Schlüssel gerade warten? Nur lesen: Wer schon gebremst ist,
 * schreibt nichts mehr, sonst ließe sich das Tageslimit der Datenbank aufbrauchen.
 */
export async function wartezeit(
	db: D1Database,
	schluessel: string[],
	jetzt: number
): Promise<number> {
	const da = await db
		.prepare(
			`SELECT max(frei_ab) AS bis FROM fehlversuche WHERE schluessel IN (${schluessel.map(() => '?').join(',')})`
		)
		.bind(...schluessel)
		.first<{ bis: number | null }>();
	return Math.max(0, (da?.bis ?? 0) - jetzt);
}

/** Zählt einen Versuch. Ergebnis: Wartezeit in Millisekunden, 0 heißt erlaubt. */
export async function versuchen(
	db: D1Database,
	schluessel: string,
	regel: Regel,
	jetzt: number
): Promise<number> {
	const nonce = crypto.randomUUID();
	const zeile = await db
		.prepare(
			`INSERT INTO fehlversuche (schluessel, anzahl, zuletzt, frei_ab, versuch)
			VALUES (?1, 1, ?2, 0, ?3)
			ON CONFLICT (schluessel) DO UPDATE SET
				anzahl = CASE WHEN zuletzt < ?2 - ?7 THEN 1 ELSE anzahl + 1 END,
				zuletzt = ?2,
				frei_ab = CASE
					WHEN zuletzt < ?2 - ?7 OR anzahl + 1 < ?4 THEN 0
					ELSE ?2 + min(?6, ?5 * (1 << min(anzahl + 1 - ?4, 20)))
				END,
				versuch = ?3
			WHERE frei_ab <= ?2
			RETURNING versuch`
		)
		.bind(
			schluessel,
			jetzt,
			nonce,
			regel.frei,
			regel.ersteMs,
			regel.hoechstensMs,
			regel.vergessenMs ?? VERGESSEN_MS
		)
		.first<{ versuch: string }>();
	if (zeile) return 0;
	const da = await db
		.prepare('SELECT frei_ab FROM fehlversuche WHERE schluessel = ?1')
		.bind(schluessel)
		.first<{ frei_ab: number }>();
	return Math.max(1_000, (da?.frei_ab ?? 0) - jetzt);
}

/** Anschluss einer Person. Bei IPv6 zählt das ganze Netz (/64), sonst wäre jede Anfrage „neu“. */
export function anschluss(ip: string | undefined): string {
	if (!ip) return 'unbekannt';
	if (!ip.includes(':')) return ip;
	const [vorn, hinten] = ip.toLowerCase().split('::');
	const a = vorn ? vorn.split(':') : [];
	const b = hinten ? hinten.split(':') : [];
	const alle =
		hinten === undefined
			? a
			: [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
	return alle
		.slice(0, 4)
		.map((x) => x.replace(/^0+(?=.)/, ''))
		.join(':');
}

/** Nimmt einen gezählten Versuch zurück, weil er richtig war. */
export const zuruecknehmen = (db: D1Database, schluessel: string) =>
	db
		.prepare(
			'UPDATE fehlversuche SET anzahl = max(0, anzahl - 1), frei_ab = 0 WHERE schluessel = ?1'
		)
		.bind(schluessel)
		.run();
