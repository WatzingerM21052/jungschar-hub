import type { D1Database } from '@cloudflare/workers-types';
import { GL_RECHTE, type GlRecht } from '../../web/src/lib/verwaltung/modell';

/*
 * Rollen am Server (Entscheidung 0010). Hier steht die einzige Stelle, die
 * entscheidet, was ein Konto darf. Sie liest nur eigene Tabellen des Servers,
 * nie die Datensätze des Testraums: Die kann jedes verbundene Gerät schreiben.
 */
export type RollenArt = 'admin' | 'verantwortlich' | 'gl' | 'minis' | 'eltern' | 'jugend';
/** `gruppe` leer: gilt für alle Gruppen. */
export type Rolle = { art: RollenArt; gruppe: string };
/** Was der Admin einer Gruppenleitung einzeln wegnehmen kann (Entscheidung 0035). */
export type { GlRecht };
/** Rollen eines Kontos. `ursprung` steht nur bei der Admin-Rolle (Entscheidung 0021). */
export type EigeneRolle = Rolle & { ursprung?: number };

const LEITUNG: readonly RollenArt[] = ['admin', 'verantwortlich', 'gl', 'minis'];
/** Diese Rollen gelten immer für genau eine Gruppe. */
const JE_GRUPPE: readonly RollenArt[] = ['gl', 'eltern', 'jugend'];
/** Admin wird niemand per Link: Dafür kommt die Übergabe mit eigener Bestätigung. */
const EINLADBAR: readonly RollenArt[] = ['verantwortlich', 'gl', 'minis', 'eltern', 'jugend'];

/** Was der Admin an einem bestehenden Konto ändert. Admin-Rechte haben ihren eigenen Weg. */
const AENDERBAR: readonly RollenArt[] = ['verantwortlich', 'gl', 'minis'];
/** Mehr Gruppen leitet niemand. */
const ROLLEN_HOECHSTENS = 50;

/** Prüft die gewünschten Leitungsrollen. `null`: ungültig. */
export function leitungsrollenAus(x: unknown): Rolle[] | null {
	if (!Array.isArray(x) || x.length > ROLLEN_HOECHSTENS) return null;
	const je = new Map<string, Rolle>();
	for (const r of x as Partial<Rolle>[]) {
		if (!r || !AENDERBAR.includes(r.art!) || typeof r.gruppe !== 'string') return null;
		if (JE_GRUPPE.includes(r.art!) !== (r.gruppe !== '')) return null;
		je.set(`${r.art}|${r.gruppe}`, { art: r.art!, gruppe: r.gruppe });
	}
	return [...je.values()];
}

export async function rollenVon(db: D1Database, zugang: string): Promise<EigeneRolle[]> {
	const r = await db
		.prepare('SELECT art, gruppe, ursprung FROM rollen WHERE zugang = ?1 ORDER BY art, gruppe')
		.bind(zugang)
		.all<EigeneRolle>();
	return r.results;
}
export const istLeitung = (rollen: readonly Rolle[]): boolean =>
	rollen.some((r) => LEITUNG.includes(r.art));
const hat = (rollen: readonly Rolle[], ...arten: RollenArt[]): boolean =>
	rollen.some((r) => arten.includes(r.art));

/** Darf alles sehen und ändern, was die Jungschar betrifft. */
export const istVerwaltung = (rollen: readonly Rolle[]): boolean =>
	hat(rollen, 'admin', 'verantwortlich');
export const istAdmin = (rollen: readonly Rolle[]): boolean => hat(rollen, 'admin');
/** Gibt und nimmt Admin-Rechte und kann selbst nie entmachtet werden (Entscheidung 0021). */
export const istUrsprung = (rollen: readonly EigeneRolle[]): boolean =>
	rollen.some((r) => r.art === 'admin' && !!r.ursprung);
/** Familien einladen und Anfragen bestätigen: in allen Gruppen oder nur in der eigenen. */
export const darfGruppe = (rollen: readonly Rolle[], gruppe: string): boolean =>
	istVerwaltung(rollen) || rollen.some((r) => r.art === 'gl' && r.gruppe === gruppe);

/** Darf jemand mit `rollen` zu `art` in `gruppe` einladen? Neue Leitung lädt nur der Admin ein. */
export function darfEinladen(rollen: readonly Rolle[], art: RollenArt, gruppe: string): boolean {
	if (!EINLADBAR.includes(art) || JE_GRUPPE.includes(art) !== (gruppe !== '')) return false;
	return LEITUNG.includes(art) ? istAdmin(rollen) : darfGruppe(rollen, gruppe);
}

/** Prüft die Liste der Rechte, die jemand nicht mehr haben soll. `null`: ungültig. */
export const entzogenAus = (x: unknown): GlRecht[] | null =>
	Array.isArray(x) && x.every((r) => GL_RECHTE.some((g) => g.recht === r))
		? [...new Set(x as GlRecht[])]
		: null;
/** Wirksam entzogene Rechte eines Kontos als JSON-Liste. `konto` ist ein SQL-Ausdruck. */
export const ENTZOGEN = (
	konto: string
) => `(SELECT json_group_array(er.recht) FROM entzogene_rechte er
	WHERE er.zugang = ${konto} AND EXISTS (SELECT 1 FROM rollen r WHERE r.zugang = er.zugang AND r.art = 'gl')
		AND NOT EXISTS (SELECT 1 FROM rollen r WHERE r.zugang = er.zugang AND r.art IN ('admin', 'verantwortlich')))`;
export async function entzogenVon(db: D1Database, zugang: string): Promise<GlRecht[]> {
	const r = await db
		.prepare(`SELECT ${ENTZOGEN('?1')} AS e`)
		.bind(zugang)
		.first<string>('e');
	return JSON.parse(r ?? '[]') as GlRecht[];
}

/** Raum des echten Betriebs (Entscheidung 0014). Alles andere ist der Testbereich. */
export const BETRIEB = 'betrieb';

/** Passkey oder eingeschaltete Code-App: ohne das gäbe es kein Admin-Konto (`z` ist das Konto). */
export const GESCHUETZT = `(EXISTS (SELECT 1 FROM passkeys WHERE zugang = z.id)
	OR EXISTS (SELECT 1 FROM zweite_faktoren WHERE zugang = z.id AND aktiv_seit IS NOT NULL))`;

export const hatRolle = (konto: string, ...arten: RollenArt[]) =>
	`EXISTS (SELECT 1 FROM rollen WHERE zugang = ${konto} AND art IN (${arten.map((a) => `'${a}'`).join(', ')}))`;
