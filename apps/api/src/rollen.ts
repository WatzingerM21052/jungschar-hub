import type { D1Database } from '@cloudflare/workers-types';

/*
 * Rollen am Server (Entscheidung 0010). Hier steht die einzige Stelle, die
 * entscheidet, was ein Konto darf. Sie liest nur eigene Tabellen des Servers,
 * nie die Datensätze des Testraums: Die kann jedes verbundene Gerät schreiben.
 */
export type RollenArt = 'admin' | 'verantwortlich' | 'gl' | 'minis' | 'eltern' | 'jugend';
/** `gruppe` leer: gilt für alle Gruppen. */
export type Rolle = { art: RollenArt; gruppe: string };

const LEITUNG: readonly RollenArt[] = ['admin', 'verantwortlich', 'gl', 'minis'];
/** Diese Rollen gelten immer für genau eine Gruppe. */
const JE_GRUPPE: readonly RollenArt[] = ['gl', 'eltern', 'jugend'];
/** Admin wird niemand per Link: Dafür kommt die Übergabe mit eigener Bestätigung. */
const EINLADBAR: readonly RollenArt[] = ['verantwortlich', 'gl', 'minis', 'eltern', 'jugend'];

export async function rollenVon(db: D1Database, zugang: string): Promise<Rolle[]> {
	const r = await db
		.prepare('SELECT art, gruppe FROM rollen WHERE zugang = ?1 ORDER BY art, gruppe')
		.bind(zugang)
		.all<Rolle>();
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
/** Familien einladen und Anfragen bestätigen: in allen Gruppen oder nur in der eigenen. */
export const darfGruppe = (rollen: readonly Rolle[], gruppe: string): boolean =>
	istVerwaltung(rollen) || rollen.some((r) => r.art === 'gl' && r.gruppe === gruppe);

/** Darf jemand mit `rollen` zu `art` in `gruppe` einladen? Neue Leitung lädt nur der Admin ein. */
export function darfEinladen(rollen: readonly Rolle[], art: RollenArt, gruppe: string): boolean {
	if (!EINLADBAR.includes(art) || JE_GRUPPE.includes(art) !== (gruppe !== '')) return false;
	return LEITUNG.includes(art) ? istAdmin(rollen) : darfGruppe(rollen, gruppe);
}

/** Raum des echten Betriebs (Entscheidung 0014). Alles andere ist der Testbereich. */
export const BETRIEB = 'betrieb';
