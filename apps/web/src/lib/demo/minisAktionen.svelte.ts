/**
 * Aktionen rund um den Minis-Dienstplan (Testversion).
 */
import type { Dienstrolle } from './minis';
import { demo, type Umkehr } from './zustand.svelte';

export const dienstSchluessel = (gottesdienstId: string, rolle: string, mini: string) =>
	`${gottesdienstId}:${rolle}:${mini}`;

export function tauschZurueckziehen(gottesdienstId: string, rolle: Dienstrolle, von: string): void {
	demo.tausch = demo.tausch.filter(
		(t) => !(t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === von)
	);
}

/**
 * Mini-Verantwortliche bestätigen einen Tausch: Der Dienst geht an die Person,
 * die übernommen hat, die Anfrage wird erledigt.
 */
export function tauschBestaetigen(id: string): void {
	const t = demo.tausch.find((x) => x.id === id);
	if (!t?.uebernimmt) return;
	const gd = demo.dienstplan.find((g) => g.id === t.gottesdienstId);
	const dienst = gd?.dienste.find((d) => d.rolle === t.rolle && d.mini === t.von);
	if (dienst) dienst.mini = t.uebernimmt;
	demo.tausch = demo.tausch.filter((x) => x.id !== id);
}

/**
 * Mini-Verantwortliche lehnen eine Übernahme ab: Die Anfrage bleibt offen,
 * andere können sich wieder melden.
 */
export function uebernahmeAblehnen(id: string): void {
	const t = demo.tausch.find((x) => x.id === id);
	if (t) t.uebernimmt = undefined;
}

export function tauschAnfragen(
	gottesdienstId: string,
	rolle: Dienstrolle,
	von: string
): Umkehr | null {
	if (
		demo.tausch.some(
			(t) => t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === von
		)
	)
		return null;
	demo.tausch.push({ id: `tb-${Date.now()}`, gottesdienstId, rolle, von });
	return () => tauschZurueckziehen(gottesdienstId, rolle, von);
}

/** Familie/Jugendliche: „Zusagen“ für einen Dienst. */
export function dienstZusagen(schluessel: string): Umkehr | null {
	if (demo.zugesagt.includes(schluessel)) return null;
	demo.zugesagt.push(schluessel);
	return () => zusageZuruecknehmen(schluessel);
}

export function zusageZuruecknehmen(schluessel: string): void {
	demo.zugesagt = demo.zugesagt.filter((x) => x !== schluessel);
}

/** „Ich kann übernehmen“ in der Tauschbörse. */
export function uebernehmen(tauschId: string, wer: string): Umkehr | null {
	const t = demo.tausch.find((x) => x.id === tauschId);
	if (!t || t.uebernimmt) return null;
	t.uebernimmt = wer;
	return () => uebernahmeZurueckziehen(tauschId);
}

export function uebernahmeZurueckziehen(tauschId: string): void {
	const t = demo.tausch.find((x) => x.id === tauschId);
	if (t) t.uebernimmt = undefined;
}

export function dienstEinteilen(
	gottesdienstId: string,
	index: number,
	mini: string | null
): Umkehr | null {
	const gd = demo.dienstplan.find((g) => g.id === gottesdienstId);
	const dienst = gd?.dienste[index];
	if (!gd || !dienst || dienst.mini === mini) return null;
	if (mini && gd.dienste.some((d, i) => i !== index && d.mini === mini)) return null;
	const vorher = dienst.mini;
	dienst.mini = mini;
	return () => {
		dienst.mini = vorher;
	};
}
