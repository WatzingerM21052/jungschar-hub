/*
 * Lagerprogramm ändern (Block E1, 19.12.2026). Jede Aktion prüft ihr Recht
 * selbst: nur die Jungschar-Leitung mit dem Recht „planen“ (nicht die reine
 * Minis-Leitung). Alles gibt eine Umkehr zurück (Rückgängig). Programmpunkte
 * enthalten keine Kinderdaten (nur, wer aus der Leitung übernimmt) und kommen
 * darum nicht ins Protokoll, wie bei den Gruppenstunden.
 */
import { aktionen } from './aktionen';
import {
	GERUEST,
	istFrei,
	istZeit,
	zeitenAm,
	zeitenInReihe,
	type BlockId,
	type GeruestId,
	type LagerBlock,
	type LagerPunkt,
	type LagerRahmen,
	type Lagerplan,
	type Sammlung
} from './lagerplan';
import { startRituale } from './rituale';
import { istJungscharLeitung } from '../verwaltung/rechte';
import { demo, glRechtFehlt, type Umkehr } from './zustand.svelte';

/** Darf die angemeldete Person Lagerprogramme sehen? (Jungschar-Leitung, auch ohne „planen“.) */
export function darfLagerSehen(): boolean {
	if (demo.rolle !== 'leitung') return false;
	const ich = demo.personen.find((p) => p.id === demo.ichId);
	return !!ich && istJungscharLeitung(ich);
}

/** Darf die angemeldete Person das Lagerprogramm ändern? */
export function darfLagerPlanen(): boolean {
	return darfLagerSehen() && !glRechtFehlt('planen');
}

/** Lager-Aktionen mit Plan, in der Reihenfolge der Aktionen. */
export function lagerAktionen() {
	return aktionen.filter((a) => a.art === 'lager' && a.id in demo.lagerplaene);
}

export function lagerRahmen(aktionId: string): LagerRahmen {
	const a = aktionen.find((x) => x.id === aktionId);
	return { alterVon: a?.alterVon ?? 6, alterBis: a?.alterBis ?? 14 };
}

/** Die Sammlung aus der Ideenkiste, wie sie gerade ist. */
export function lagerSammlung(): Sammlung {
	return {
		spiele: demo.spiele,
		gruppenstunden: demo.gruppenstunden,
		spielgeschichten: demo.spielgeschichten,
		rituale: startRituale
	};
}

/** Jungschar-Leitende zur Wahl bei „Wer übernimmt?“. */
export function lagerLeitung(): { id: string; name: string }[] {
	return demo.personen
		.filter((p) => istJungscharLeitung(p))
		.map((p) => ({ id: p.id, name: p.name }))
		.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** Name zu einer Personen-ID; veraltete IDs (Person entfernt) bekommen einen Platzhalter. */
export function werName(id: string): string {
	return demo.personen.find((p) => p.id === id)?.name ?? 'nicht mehr im Team';
}

/** Tiefe Kopie, die mit und ohne Svelte-Proxy (Server-Tests) gleich wirkt. */
const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

function planVon(aktionId: string): Lagerplan | null {
	return demo.lagerplaene[aktionId] ?? null;
}

function sauberPunkt(p: LagerPunkt | undefined): LagerPunkt | undefined {
	if (!p) return undefined;
	if (!istFrei(p)) return { idee: { art: p.idee.art, id: p.idee.id } };
	const f = p.frei;
	const titel = f.titel.trim();
	if (!titel) return undefined;
	return {
		frei: {
			titel,
			text: f.text.trim(),
			minuten: Math.max(5, Math.min(600, Math.round(Number(f.minuten) || 0) || 60)),
			ort: f.ort,
			tempo: f.tempo,
			material: [...new Set(f.material.map((m) => m.trim()).filter(Boolean))]
		}
	};
}

/**
 * Block setzen (Programm, Plan B, wer). Ohne Programm bleibt kein Plan B
 * stehen. Gibt die Umkehr zurück, `null` ohne Recht oder bei falschem Tag.
 */
export function lagerBlockSetzen(
	aktionId: string,
	tag: number,
	block: BlockId,
	neu: LagerBlock
): Umkehr | null {
	const plan = planVon(aktionId);
	const t = plan?.tage[tag];
	if (!darfLagerPlanen() || !t) return null;
	const vorher = kopie(t.bloecke[block]);
	const punkt = sauberPunkt(neu.punkt);
	const planB = punkt ? sauberPunkt(neu.planB) : undefined;
	t.bloecke[block] = {
		...(punkt ? { punkt } : {}),
		...(planB ? { planB } : {}),
		wer: neu.wer.filter((id, i) => neu.wer.indexOf(id) === i)
	};
	return () => {
		const jetzt = demo.lagerplaene[aktionId]?.tage[tag];
		if (jetzt) jetzt.bloecke[block] = vorher;
	};
}

/** Block leeren (Programm, Plan B und wer). */
export function lagerBlockLeeren(aktionId: string, tag: number, block: BlockId): Umkehr | null {
	return lagerBlockSetzen(aktionId, tag, block, { wer: [] });
}

/**
 * Tageszeiten ändern: für alle Tage (Gerüst) oder nur einen Tag (Abweichung).
 * Weicht ein Tag nicht mehr ab, fällt die Abweichung weg. Zeiten außer der
 * Reihe (Mittag vor dem Frühstück) werden abgelehnt.
 */
export function lagerZeitenSetzen(
	aktionId: string,
	zeiten: Record<GeruestId, string>,
	tag: number | null
): Umkehr | null {
	const plan = planVon(aktionId);
	if (!darfLagerPlanen() || !plan) return null;
	if (!GERUEST.every((g) => istZeit(zeiten[g.id])) || !zeitenInReihe(zeiten)) return null;
	const vorher = kopie(plan);
	if (tag === null) {
		plan.geruest = { ...zeiten };
		// Abweichungen, die jetzt dem Gerüst gleichen, entfallen.
		for (const t of plan.tage) if (t.zeiten) t.zeiten = abweichung(plan.geruest, zeitenAm(plan, t));
	} else {
		const t = plan.tage[tag];
		if (!t) return null;
		t.zeiten = abweichung(plan.geruest, zeiten);
	}
	for (const t of plan.tage) if (t.zeiten && Object.keys(t.zeiten).length === 0) delete t.zeiten;
	return () => {
		demo.lagerplaene[aktionId] = vorher;
	};
}

function abweichung(
	geruest: Record<GeruestId, string>,
	zeiten: Record<GeruestId, string>
): Partial<Record<GeruestId, string>> {
	return Object.fromEntries(
		GERUEST.filter((g) => zeiten[g.id] !== geruest[g.id]).map((g) => [g.id, zeiten[g.id]])
	);
}

/** Tagestitel setzen („Badetag“); leer entfernt ihn. */
export function lagerTagTitelSetzen(aktionId: string, tag: number, titel: string): Umkehr | null {
	const t = planVon(aktionId)?.tage[tag];
	if (!darfLagerPlanen() || !t) return null;
	const vorher = t.titel;
	const neu = titel.trim().slice(0, 40);
	if (neu) t.titel = neu;
	else delete t.titel;
	return () => {
		const jetzt = demo.lagerplaene[aktionId]?.tage[tag];
		if (!jetzt) return;
		if (vorher) jetzt.titel = vorher;
		else delete jetzt.titel;
	};
}
