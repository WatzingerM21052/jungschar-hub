/*
 * Lagerprogramm ändern (Block E1, 19.12.2026). Jede Aktion prüft ihr Recht
 * selbst: nur die Jungschar-Leitung mit dem Recht „planen“ (nicht die reine
 * Minis-Leitung). Alles gibt eine Umkehr zurück (Rückgängig). Programmpunkte
 * enthalten keine Kinderdaten (nur, wer aus der Leitung übernimmt) und kommen
 * darum nicht ins Protokoll, wie bei den Gruppenstunden.
 */
import { aktionVon, alleAktionen } from './aktionenJetzt.svelte';
import {
	ABLAUF_MAX,
	NAME_MAX,
	ablaufAm,
	ablaufFehler,
	bloeckeIm,
	istFix,
	istFrei,
	FIX_ICONS,
	type Ablauf,
	type BlockId,
	type LagerBlock,
	type LagerPunkt,
	type LagerRahmen,
	type Lagerplan,
	type Sammlung
} from './lagerplan';
import { startRituale } from './rituale';
import { lagerTeam } from '../echt/lager.svelte';
import { geraet } from '../testraum/art';
import { zuruecknehmen } from '../testraum/verschmelzen';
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
	return alleAktionen().filter((a) => a.art === 'lager' && a.id in demo.lagerplaene);
}

export function lagerRahmen(aktionId: string): LagerRahmen {
	const a = aktionVon(aktionId);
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
	const alle = geraet.echt
		? (lagerTeam() ?? [])
		: demo.personen.filter((p) => istJungscharLeitung(p));
	return alle
		.map((p) => ({ id: p.id, name: p.name }))
		.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** Name zu einer Personen-ID; veraltete IDs (Person entfernt) bekommen einen Platzhalter. */
export function werName(id: string): string {
	const alle = geraet.echt ? lagerTeam() : demo.personen;
	if (!alle) return 'Name lädt nicht';
	return alle.find((p) => p.id === id)?.name ?? 'nicht mehr im Team';
}

/** Tiefe Kopie, die mit und ohne Svelte-Proxy (Server-Tests) gleich wirkt. */
const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const leer = (): LagerBlock => ({ wer: [] });

function planVon(aktionId: string): Lagerplan | null {
	return demo.lagerplaene[aktionId] ?? null;
}

function planZurueck(aktionId: string, vorher: Lagerplan, nachher: Lagerplan): Umkehr {
	return () => {
		const jetzt = planVon(aktionId);
		if (jetzt) demo.lagerplaene[aktionId] = zuruecknehmen(vorher, nachher, kopie(jetzt));
	};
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
	if (!darfLagerPlanen() || !plan || !t) return null;
	if (!bloeckeIm(ablaufAm(plan, t)).some((b) => b.id === block)) return null;
	const hatte = block in t.bloecke;
	const vorher = hatte ? kopie(t.bloecke[block]) : leer();
	const punkt = sauberPunkt(neu.punkt);
	const planB = punkt ? sauberPunkt(neu.planB) : undefined;
	t.bloecke[block] = {
		...(punkt ? { punkt } : {}),
		...(planB ? { planB } : {}),
		wer: neu.wer.filter((id, i) => neu.wer.indexOf(id) === i)
	};
	return () => {
		const jetzt = demo.lagerplaene[aktionId]?.tage[tag];
		if (!jetzt) return;
		if (hatte) jetzt.bloecke[block] = vorher;
		else delete jetzt.bloecke[block];
	};
}

/** Block leeren (Programm, Plan B und wer). */
export function lagerBlockLeeren(aktionId: string, tag: number, block: BlockId): Umkehr | null {
	return lagerBlockSetzen(aktionId, tag, block, { wer: [] });
}

/** Ablauf säubern: Namen gekürzt, Minuten in Grenzen, nur bekannte Symbole. */
function sauberAblauf(ablauf: Ablauf): Ablauf {
	return ablauf.slice(0, ABLAUF_MAX).map((e) =>
		istFix(e)
			? {
					art: 'fix',
					id: e.id,
					text: e.text.trim().slice(0, NAME_MAX),
					zeit: e.zeit,
					minuten: Math.max(0, Math.min(240, Math.round(Number(e.minuten) || 0))),
					icon: FIX_ICONS.includes(e.icon) ? e.icon : 'clock'
				}
			: { art: 'block', id: e.id, text: e.text.trim().slice(0, NAME_MAX) }
	);
}

/** Belegte Blöcke, die wegfallen, wenn Tag(e) künftig `neu` folgen: „Di · Spätnachmittag“. */
export function wegfallendeBloecke(
	aktionId: string,
	neu: Ablauf,
	tag: number | null
): { tag: number; block: BlockId; text: string }[] {
	const plan = planVon(aktionId);
	if (!plan) return [];
	const ids = bloeckeIm(neu).map((b) => b.id);
	return plan.tage.flatMap((t, i) => {
		const betroffen = tag === null ? !t.ablauf : i === tag;
		if (!betroffen) return [];
		return bloeckeIm(ablaufAm(plan, t))
			.filter((b) => !ids.includes(b.id) && !!t.bloecke[b.id]?.punkt)
			.map((b) => ({ tag: i, block: b.id, text: b.text }));
	});
}

/** Belegung von Blöcken entfernen, die es im geltenden Ablauf nicht mehr gibt. */
function aufraeumen(plan: Lagerplan) {
	for (const t of plan.tage) {
		const ids = bloeckeIm(ablaufAm(plan, t)).map((b) => b.id);
		for (const id of Object.keys(t.bloecke)) if (!ids.includes(id)) delete t.bloecke[id];
	}
}

/**
 * Tagesablauf setzen: als Vorlage für alle Tage ohne eigenen Ablauf
 * (`tag === null`) oder als eigener Ablauf eines Tages. Ein ungültiger
 * Ablauf (siehe `ablaufFehler`) wird abgelehnt. Blöcke, die wegfallen,
 * verlieren ihre Belegung; Rückgängig stellt den ganzen Plan wieder her.
 */
export function lagerAblaufSetzen(
	aktionId: string,
	ablauf: Ablauf,
	tag: number | null
): Umkehr | null {
	const plan = planVon(aktionId);
	if (!darfLagerPlanen() || !plan) return null;
	if (tag !== null && !plan.tage[tag]) return null;
	const neu = sauberAblauf(ablauf);
	if (ablaufFehler(neu).length) return null;
	const vorher = kopie(plan);
	if (tag === null) plan.ablauf = neu;
	else plan.tage[tag].ablauf = neu;
	aufraeumen(plan);
	return planZurueck(aktionId, vorher, kopie(plan));
}

/** Eigenen Ablauf eines Tages verwerfen: Der Tag folgt wieder der Vorlage. */
export function lagerAblaufZuruecksetzen(aktionId: string, tag: number): Umkehr | null {
	const plan = planVon(aktionId);
	const t = plan?.tage[tag];
	if (!darfLagerPlanen() || !plan || !t?.ablauf) return null;
	const vorher = kopie(plan);
	delete t.ablauf;
	aufraeumen(plan);
	return planZurueck(aktionId, vorher, kopie(plan));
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
