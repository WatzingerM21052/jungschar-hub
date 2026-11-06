/**
 * Aktionen rund um den Minis-Dienstplan (Testversion). Jede Aktion prüft
 * selbst, wer sie ausführt (Rework-Audit §3.1, P0):
 * - Einteilen, Tausch bestätigen und Übernahme ablehnen nur, wer den Plan
 *   führen darf: Minis-Verantwortliche und die Verwaltung (`darfMinisFuehren`, P0b).
 * - Zusagen, Tausch anfragen und übernehmen nur für die eigenen Minis
 *   (`meineMinis()`), nie im Namen einer fremden Person. Das gilt auch für
 *   das Rückgängigmachen.
 */
import { darfMinisFuehren } from '../verwaltung/rechte';
import { meineMinis } from './familie.svelte';
import type { Dienstrolle } from './minis';
import { demo, type Umkehr } from './zustand.svelte';

export const dienstSchluessel = (gottesdienstId: string, rolle: string, mini: string) =>
	`${gottesdienstId}:${rolle}:${mini}`;

/** Leitet das angemeldete Konto dieses Mini (Eltern) bzw. ist es selbst? */
/** Leitungsansicht und Recht am Minis-Plan (P0b). Unbekannte Person: nie. */
function darfPlanFuehren(): boolean {
	if (demo.rolle !== 'leitung') return false;
	const ich = demo.personen.find((p) => p.id === demo.ichId);
	return !!ich && darfMinisFuehren(ich);
}

const istMeinMini = (mini: string | undefined) => !!mini && meineMinis().includes(mini);

/** Hat `mini` in diesem Gottesdienst wirklich den Dienst `rolle`? */
const hatDienst = (gottesdienstId: string, rolle: string, mini: string) =>
	!!demo.dienstplan
		.find((g) => g.id === gottesdienstId)
		?.dienste.some((d) => d.rolle === rolle && d.mini === mini);

export function tauschZurueckziehen(gottesdienstId: string, rolle: Dienstrolle, von: string): void {
	if (!istMeinMini(von)) return;
	demo.tausch = demo.tausch.filter(
		(t) => !(t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === von)
	);
}

/**
 * Mini-Verantwortliche bestätigen einen Tausch: Der Dienst geht an die Person,
 * die übernommen hat, die Anfrage wird erledigt.
 */
export function tauschBestaetigen(id: string): void {
	if (!darfPlanFuehren()) return;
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
	if (!darfPlanFuehren()) return;
	const t = demo.tausch.find((x) => x.id === id);
	if (t) t.uebernimmt = undefined;
}

export function tauschAnfragen(
	gottesdienstId: string,
	rolle: Dienstrolle,
	von: string
): Umkehr | null {
	if (!istMeinMini(von) || !hatDienst(gottesdienstId, rolle, von)) return null;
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
	const [gottesdienstId, rolle, mini] = schluessel.split(':');
	if (!istMeinMini(mini) || !hatDienst(gottesdienstId, rolle, mini)) return null;
	if (demo.zugesagt.includes(schluessel)) return null;
	demo.zugesagt.push(schluessel);
	return () => zusageZuruecknehmen(schluessel);
}

export function zusageZuruecknehmen(schluessel: string): void {
	const [, , mini] = schluessel.split(':');
	if (!istMeinMini(mini)) return;
	demo.zugesagt = demo.zugesagt.filter((x) => x !== schluessel);
}

/** „Ich kann übernehmen“ in der Tauschbörse. */
export function uebernehmen(tauschId: string, wer: string): Umkehr | null {
	const t = demo.tausch.find((x) => x.id === tauschId);
	// Nie die Anfrage der eigenen Minis übernehmen (wie die Tauschbörse, Review D1).
	if (!t || t.uebernimmt || !istMeinMini(wer) || istMeinMini(t.von)) return null;
	t.uebernimmt = wer;
	return () => uebernahmeZurueckziehen(tauschId);
}

export function uebernahmeZurueckziehen(tauschId: string): void {
	const t = demo.tausch.find((x) => x.id === tauschId);
	if (t && istMeinMini(t.uebernimmt)) t.uebernimmt = undefined;
}

export function dienstEinteilen(
	gottesdienstId: string,
	index: number,
	mini: string | null
): Umkehr | null {
	if (!darfPlanFuehren()) return null;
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
