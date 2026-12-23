/*
 * Wochenplan (Block C, 14.12.2026): Eine Gruppenstunde oder Spielgeschichte
 * aus der Ideenkiste auf einen Termin legen. Verknüpft wird über die
 * Termin-ID (`programm` am Termin), nie über den Titel „Gruppenstunde …“.
 *
 * Planbar sind kommende Termine einer Jungschar-Gruppe, die man pflegen
 * darf (Recht „planen“), ohne Gottesdienste, Feiertage, Minis-Termine,
 * Aktionen und abgesagte. Sichtbar ist das Programm nur der Leitung: Es
 * soll den Familien z. B. keine Nachtaktion verraten.
 */
import { lokalIso } from './minis';
import type { KalenderTermin, TerminProgramm } from './termine';
import { darfTerminPflegen, demo, demoJetzt, type Umkehr } from './zustand.svelte';

/** So weit voraus zeigt die Auswahl Termine. */
export const PLAN_WOCHEN = 8;

const heute = () => lokalIso(demoJetzt()).slice(0, 10);
function plusTage(tag: string, tage: number): string {
	/* Mittags gerechnet, damit Sommerzeit-Wechsel den Tag nicht verschieben. */
	return lokalIso(new Date(new Date(`${tag}T12:00:00`).getTime() + tage * 86_400_000)).slice(0, 10);
}

/** Eine Gruppenstunde im Sinn des Wochenplans, unabhängig davon, wer sie planen darf. */
export function istGruppenstunde(t: KalenderTermin): boolean {
	return (
		!t.gottesdienst &&
		!t.feiertag &&
		!t.extra &&
		!t.probe &&
		!t.aktionId &&
		demo.gruppen.some((g) => g.id === t.gruppe) &&
		!demo.abgesagt.includes(t.id)
	);
}

/** Darf die angemeldete Person diesem Termin ein Programm geben? */
export function planbar(t: KalenderTermin): boolean {
	return istGruppenstunde(t) && darfTerminPflegen(t);
}

/** Kommende planbare Termine (ab heute, `PLAN_WOCHEN` voraus), früheste zuerst. */
export function naechsteTermine(wochen = PLAN_WOCHEN): KalenderTermin[] {
	const von = heute();
	const bis = plusTage(von, wochen * 7);
	return demo.termine
		.filter((t) => {
			const tag = t.start.slice(0, 10);
			return tag >= von && tag < bis && planbar(t);
		})
		.sort((a, b) => a.start.localeCompare(b.start));
}

export type ProgrammInfo = {
	art: TerminProgramm['art'];
	id: string;
	/** Titel der Idee; fehlt, wenn sie nicht mehr in der Sammlung ist. */
	titel?: string;
	dauer?: number;
};

/** Das Programm eines Termins zum Anzeigen, nur für die Leitung. */
export function programmVon(t: KalenderTermin): ProgrammInfo | null {
	if (demo.rolle !== 'leitung' || !t.programm) return null;
	const { art, id } = t.programm;
	const idee =
		art === 'gruppenstunde'
			? demo.gruppenstunden.find((g) => g.id === id)
			: demo.spielgeschichten.find((g) => g.id === id);
	return { art, id, titel: idee?.titel, dauer: idee?.dauer };
}

/**
 * Programm auf einen Termin legen oder mit `null` wieder abnehmen. Gibt die
 * Umkehr zurück (Rückgängig), `null`, wenn der Termin nicht planbar ist.
 */
export function programmSetzen(terminId: string, programm: TerminProgramm | null): Umkehr | null {
	const t = demo.termine.find((x) => x.id === terminId);
	if (!t || !planbar(t)) return null;
	if (programm) {
		const da =
			programm.art === 'gruppenstunde'
				? demo.gruppenstunden.some((g) => g.id === programm.id)
				: demo.spielgeschichten.some((g) => g.id === programm.id);
		if (!da) return null;
	}
	const vorher = t.programm ? { ...t.programm } : undefined;
	if (programm) t.programm = { art: programm.art, id: programm.id };
	else delete t.programm;
	return () => {
		const jetzt = demo.termine.find((x) => x.id === terminId);
		if (!jetzt) return;
		if (vorher) jetzt.programm = vorher;
		else delete jetzt.programm;
	};
}

/** An welchen kommenden Terminen eine Idee schon geplant ist. */
export function geplantAn(art: TerminProgramm['art'], id: string): KalenderTermin[] {
	return naechsteTermine().filter((t) => t.programm?.art === art && t.programm.id === id);
}
