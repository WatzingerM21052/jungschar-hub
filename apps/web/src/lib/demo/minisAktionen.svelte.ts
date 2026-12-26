/**
 * Aktionen rund um die Dienstwochen der Minis (Rework P9a, Spez. §3). Jede
 * Aktion prüft selbst, wer sie ausführt (Rework-Audit §3.1, P0/P0b):
 * - „Ich kann nicht“, Übernehmen und das Zurückziehen nur für die eigenen
 *   Minis (`meineMiniIds()`: Eltern ihre Mini-Kinder, Jugendliche und
 *   Mitglieder sich selbst), nie im Namen einer fremden Person.
 * - Bestätigen und Ablehnen nur, wer den Plan führen darf: Minis-Verantwortliche
 *   und die Verwaltung in der Leitungsansicht (`darfMinisFuehren`).
 * - Zeiträume „kann nicht“ für die eigenen Minis oder als Plan-Führende für
 *   jeden Mini.
 *
 * Bei Erfolg kommt eine `Umkehr` zurück (für „Rückgängig“), sonst `null`.
 * Gemeldet wird bis zum Beginn des Gottesdienstes (`kannMelden`), „jetzt“ ist
 * `demoJetzt()` als lokale Zeit.
 */
import { neueKennung } from '../kennung';
import {
	darfUebernehmen,
	dientBei,
	ersatzMeldungen,
	verhindertAm,
	gottesdiensteDerWoche,
	kannMelden,
	uebernahmeMoeglich,
	type Dienstwoche,
	type Vertretung,
	type Zeitraum
} from '../minis/dienstwochen';
import { abschiedsZeitraeume, istAusgeschieden } from '../minis/abschied';
import { darfMinisFuehren } from '../verwaltung/rechte';
import { fuehrtMinis, minisKinder, minisTermine } from '../echt/minis.svelte';
import { geraet } from '../testraum/art';
import { meineMiniIds } from './familie.svelte';
import {
	gottesdiensteAus,
	lokalIso,
	minisAus,
	type MiniZeitraum,
	type PlanGottesdienst
} from './minis';
import { demo, demoJetzt, type Umkehr } from './zustand.svelte';

const heute = () => jetztLokal().slice(0, 10);

/**
 * Aktive Minis aus dem Demo-Zustand (Kinder der Gruppe Minis mit Merkmalen).
 * P9f2b §3.3: ohne Ausgeschiedene ab ihrem Tag. Für Auswahl und Zählung
 * (Teams, Vorschläge, Proben-Stand, Ferien-Familien).
 */
export const alleMinis = () =>
	minisAus(minisKinder(), demo.minisMerkmale, demo.minisFamilien, heute());

/** P9f2b: alle Minis mit Ehemaligen, für Namen, Verlauf, Ehemalige und Dankesblatt. */
export const alleMinisMitEhemaligen = () =>
	minisAus(minisKinder(), demo.minisMerkmale, demo.minisFamilien);

/**
 * Die Gottesdienste aus dem Kalender, ohne abgesagte. Im echten Konto lädt nur
 * die Verwaltung den Kalender, alle anderen bekommen sie mit dem Plan.
 */
export const alleGottesdienste = (): PlanGottesdienst[] =>
	geraet.echt && demo.rolle !== 'leitung'
		? [...minisTermine()]
		: gottesdiensteAus(demo.termine, demo.abgesagt);

/** „Jetzt“ als lokale Zeit, vergleichbar mit den Startzeiten im Kalender. */
export const jetztLokal = () => lokalIso(demoJetzt());

/** Leitungsansicht und Recht am Minis-Plan (P0b). Unbekannte Person: nie. */
export function darfPlanFuehren(): boolean {
	if (geraet.echt) return fuehrtMinis();
	if (demo.rolle !== 'leitung') return false;
	const ich = demo.personen.find((p) => p.id === demo.ichId);
	return !!ich && darfMinisFuehren(ich);
}

/**
 * Eigenes Mini-Kind des angemeldeten Kontos, auch ehemalig (P9f2b): nur zum
 * Ansehen (Status, Verlauf, Dankesblatt). Nie in der Leitungsansicht.
 */
export const istMeinKind = (kindId: string | undefined): boolean =>
	!!kindId && (geraet.echt || demo.rolle !== 'leitung') && meineMiniIds().includes(kindId);

/**
 * Eigener aktiver Mini: für alle Aktionen (melden, antworten, Zeiträume).
 * P9f2b §3.3: Ausgeschiedene ab ihrem Tag nicht mehr.
 */
export const istMeinMini = (kindId: string | undefined): boolean =>
	istMeinKind(kindId) && !istAusgeschieden(demo.minisMerkmale[kindId!], heute());

/**
 * Zeiträume „kann nicht“ plus Abschiede ab ihrem Tag (P9f2b §3.3): für alles,
 * was nach Verfügbarkeit fragt (Vorschlag, Vertretung, Extra-Dienste).
 */
export const planZeitraeume = (): Zeitraum[] => [
	...demo.zeitraeume,
	...abschiedsZeitraeume(demo.minisMerkmale)
];

const vertretung = (id: string) => demo.vertretungen.find((v) => v.id === id);
const woche = (id: string): Dienstwoche | undefined =>
	demo.dienstwochen.find((w) => w.id === id && w.veroeffentlicht);

/** Der Gottesdienst, wenn er in der Woche liegt (sonst undefined). */
function gottesdienstInWoche(w: Dienstwoche, gottesdienstId: string): PlanGottesdienst | undefined {
	return gottesdiensteDerWoche(alleGottesdienste(), w.beginn).find((g) => g.id === gottesdienstId);
}

function entfernen(id: string): Vertretung | undefined {
	const index = demo.vertretungen.findIndex((v) => v.id === id);
	if (index < 0) return undefined;
	const [weg] = demo.vertretungen.splice(index, 1);
	return $state.snapshot(weg) as Vertretung;
}

/**
 * „Ich kann nicht“ für einen Gottesdienst der eigenen Dienstwoche: nur, wenn
 * das Kind in der Woche eingeteilt ist, der Gottesdienst in der Woche liegt,
 * noch nicht begonnen hat und es noch keine Meldung gibt.
 */
export function kannNichtMelden(
	wocheId: string,
	gottesdienstId: string,
	kindId: string
): Umkehr | null {
	if (!istMeinMini(kindId)) return null;
	const w = woche(wocheId);
	if (!w || w.alle || !w.minis.includes(kindId)) return null;
	const g = gottesdienstInWoche(w, gottesdienstId);
	if (!g || !kannMelden(g, jetztLokal())) return null;
	if (
		demo.vertretungen.some(
			(v) => v.dienstwocheId === wocheId && v.gottesdienstId === gottesdienstId && v.von === kindId
		)
	)
		return null;
	const id = neueKennung('v');
	demo.vertretungen.push({
		id,
		dienstwocheId: wocheId,
		gottesdienstId,
		von: kindId,
		bestaetigt: false
	});
	// Die Umkehr nimmt die Meldung nur weg, solange niemand übernommen hat.
	return () => {
		const jetzt = vertretung(id);
		if (jetzt && !jetzt.uebernimmt && !jetzt.bestaetigt) entfernen(id);
	};
}

/** Die eigene Meldung zurückziehen, solange sie nicht bestätigt ist. */
export function meldungZurueckziehen(vertretungId: string): Umkehr | null {
	const v = vertretung(vertretungId);
	if (!v || v.bestaetigt || !istMeinMini(v.von)) return null;
	const index = demo.vertretungen.findIndex((x) => x.id === vertretungId);
	const weg = entfernen(vertretungId)!;
	// Die Umkehr stellt sie nur wieder hin, wenn inzwischen keine gleiche Meldung entstand.
	return () => {
		const schonDa = demo.vertretungen.some(
			(x) =>
				x.id === weg.id ||
				(x.dienstwocheId === weg.dienstwocheId &&
					x.gottesdienstId === weg.gottesdienstId &&
					x.von === weg.von)
		);
		if (!schonDa) demo.vertretungen.splice(Math.min(index, demo.vertretungen.length), 0, weg);
	};
}

/**
 * „Ich kann übernehmen“: nur für einen eigenen Mini, nie die Meldung eines
 * eigenen Minis, nur vor Beginn und nur, wenn `darfUebernehmen` gilt (nicht
 * schon vergeben, nicht selbst dabei, nicht verhindert).
 */
export function vertretungUebernehmen(vertretungId: string, kindId: string): Umkehr | null {
	const v = vertretung(vertretungId);
	if (!v || !istMeinMini(kindId) || istMeinMini(v.von)) return null;
	const w = woche(v.dienstwocheId);
	const g = w && gottesdienstInWoche(w, v.gottesdienstId);
	if (!w || !g || !kannMelden(g, jetztLokal())) return null;
	if (
		!darfUebernehmen({
			vertretung: v,
			miniId: kindId,
			woche: w,
			gottesdienst: g,
			vertretungen: demo.vertretungen,
			zeitraeume: planZeitraeume()
		})
	)
		return null;
	v.uebernimmt = kindId;
	return () => {
		const jetzt = vertretung(vertretungId);
		if (jetzt && !jetzt.bestaetigt && jetzt.uebernimmt === kindId) jetzt.uebernimmt = undefined;
	};
}

/** Die eigene Übernahme zurückziehen, solange sie nicht bestätigt ist. */
export function uebernahmeZurueckziehen(vertretungId: string): Umkehr | null {
	const v = vertretung(vertretungId);
	if (!v || v.bestaetigt || !istMeinMini(v.uebernimmt)) return null;
	const wer = v.uebernimmt;
	v.uebernimmt = undefined;
	return () => {
		const jetzt = vertretung(vertretungId);
		if (jetzt && !jetzt.bestaetigt && !jetzt.uebernimmt) jetzt.uebernimmt = wer;
	};
}

/**
 * Die Minis-Verantwortlichen bestätigen eine Übernahme: Ab dann dient laut
 * `dientBei` die Vertretung, der Plan selbst bleibt unverändert.
 */
export function vertretungBestaetigen(vertretungId: string): Umkehr | null {
	if (!darfPlanFuehren()) return null;
	const v = vertretung(vertretungId);
	if (!v || v.bestaetigt || !v.uebernimmt) return null;
	// P9a-Fix W1: beim Bestätigen noch einmal prüfen, ob die Übernahme geht.
	const w = woche(v.dienstwocheId);
	const g = w && gottesdienstInWoche(w, v.gottesdienstId);
	if (!w || !g || !kannMelden(g, jetztLokal())) return null;
	if (
		!uebernahmeMoeglich({
			vertretung: v,
			miniId: v.uebernimmt,
			woche: w,
			gottesdienst: g,
			vertretungen: demo.vertretungen,
			zeitraeume: planZeitraeume()
		})
	)
		return null;
	v.bestaetigt = true;
	return () => {
		const jetzt = vertretung(vertretungId);
		if (jetzt) jetzt.bestaetigt = false;
	};
}

/** Die Minis-Verantwortlichen lehnen eine Übernahme ab: Die Meldung ist wieder offen. */
export function uebernahmeAblehnen(vertretungId: string): Umkehr | null {
	if (!darfPlanFuehren()) return null;
	const v = vertretung(vertretungId);
	if (!v || v.bestaetigt || !v.uebernimmt) return null;
	const wer = v.uebernimmt;
	v.uebernimmt = undefined;
	return () => {
		const jetzt = vertretung(vertretungId);
		if (jetzt && !jetzt.bestaetigt && !jetzt.uebernimmt) jetzt.uebernimmt = wer;
	};
}

/**
 * Darf dieser Mini bei dieser Vertretung einspringen (für die Auswahl im
 * Dialog „Jemanden eintragen“, P9b Spez. §4)? Gleiche Regeln wie beim
 * Eintragen, ohne Rollenprüfung.
 */
export function eintragenMoeglich(vertretungId: string, kindId: string): boolean {
	const v = vertretung(vertretungId);
	if (!v || v.bestaetigt || v.uebernimmt) return false;
	if (!alleMinis().some((m) => m.id === kindId)) return false;
	const w = woche(v.dienstwocheId);
	const g = w && gottesdienstInWoche(w, v.gottesdienstId);
	if (!w || !g || !kannMelden(g, jetztLokal())) return false;
	return uebernahmeMoeglich({
		vertretung: v,
		miniId: kindId,
		woche: w,
		gottesdienst: g,
		vertretungen: demo.vertretungen,
		zeitraeume: planZeitraeume()
	});
}

/**
 * Warum ein Mini bei dieser Vertretung nicht einspringen kann, als kurzer
 * Text für die ausgegrauten Einträge im Dialog. `null`: Er kann.
 */
export function eintragenHinderung(vertretungId: string, kindId: string): string | null {
	if (eintragenMoeglich(vertretungId, kindId)) return null;
	const v = vertretung(vertretungId);
	const w = v && woche(v.dienstwocheId);
	const g = v && w && gottesdienstInWoche(w, v.gottesdienstId);
	if (!v || !w || !g) return 'Gottesdienst nicht mehr im Plan';
	if (!kannMelden(g, jetztLokal())) return 'Gottesdienst hat schon begonnen';
	if (v.uebernimmt || v.bestaetigt) return 'Vertretung ist schon vergeben';
	if (!alleMinis().some((m) => m.id === kindId)) return 'kein Mini';
	if (v.von === kindId) return 'hat sich abgemeldet';
	if (dientBei(w, g.id, demo.vertretungen).includes(kindId)) return 'ist schon eingeteilt';
	if (verhindertAm(planZeitraeume(), kindId, g.start.slice(0, 10))) return 'kann an dem Tag nicht';
	return 'ist beim Gottesdienst schon verplant';
}

/**
 * Vertretung von Hand (E-P9-7, P9b Spez. §4): Die Minis-Verantwortlichen
 * tragen jemanden ein, der mündlich oder am Telefon zugesagt hat. Die
 * Vertretung ist damit sofort bestätigt. Nur für offene Meldungen vor Beginn
 * und nur, wenn `uebernahmeMoeglich` gilt.
 */
export function vertretungEintragen(vertretungId: string, kindId: string): Umkehr | null {
	if (!darfPlanFuehren() || !eintragenMoeglich(vertretungId, kindId)) return null;
	const v = vertretung(vertretungId)!;
	v.uebernimmt = kindId;
	v.bestaetigt = true;
	return () => {
		const jetzt = vertretung(vertretungId);
		if (jetzt && jetzt.bestaetigt && jetzt.uebernimmt === kindId) {
			jetzt.bestaetigt = false;
			jetzt.uebernimmt = undefined;
		}
	};
}

/** Darf das angemeldete Konto Zeiträume dieses Minis pflegen? */
function darfZeitraum(kindId: string): boolean {
	if (!alleMinis().some((m) => m.id === kindId)) return false;
	if (geraet.echt) return fuehrtMinis() || istMeinMini(kindId);
	return demo.rolle === 'leitung' ? darfPlanFuehren() : istMeinMini(kindId);
}

const istTag = (tag: string) => /^\d{4}-\d{2}-\d{2}$/.test(tag) && !isNaN(Date.parse(tag));

/**
 * Für welche Gottesdienste entstünde Ersatz, wenn dieser Zeitraum eingetragen
 * wird (E-P9-5)? Für den Hinweis im Dialog, vor dem Speichern.
 */
export function ersatzVorschau(kindId: string, von: string, bis: string): Vertretung[] {
	if (!istTag(von) || !istTag(bis) || von > bis) return [];
	return ersatzMeldungen({
		zeitraum: { miniId: kindId, von, bis },
		wochen: demo.dienstwochen,
		gottesdienste: alleGottesdienste(),
		vertretungen: demo.vertretungen,
		jetzt: jetztLokal()
	});
}

/**
 * Zeitraum „kann nicht“ eintragen (von ≤ bis, ganze Tage). Trifft er einen
 * veröffentlichten Dienst, entstehen automatisch Meldungen „braucht Ersatz“
 * (E-P9-5). Die Umkehr entfernt den Zeitraum und die noch nicht übernommenen
 * automatischen Meldungen.
 */
export function zeitraumEintragen(
	kindId: string,
	von: string,
	bis: string,
	/** P9f2b: Markierung, wenn der Zeitraum aus einer Ferien-Abfrage kommt. */
	ausAbfrage?: string
): Umkehr | null {
	if (!darfZeitraum(kindId) || !istTag(von) || !istTag(bis) || von > bis) return null;
	const neu = ersatzVorschau(kindId, von, bis);
	const id = neueKennung('z');
	demo.zeitraeume.push({ id, miniId: kindId, von, bis, ...(ausAbfrage ? { ausAbfrage } : {}) });
	demo.vertretungen.push(...neu);
	const neueIds = neu.map((v) => v.id);
	return () => {
		demo.zeitraeume = demo.zeitraeume.filter((z) => z.id !== id);
		demo.vertretungen = demo.vertretungen.filter(
			(v) => !(neueIds.includes(v.id) && !v.uebernimmt && !v.bestaetigt)
		);
	};
}

/**
 * Zeitraum löschen. Schon entstandene Meldungen bleiben stehen, die Leitung
 * sieht sie (Spez. §3).
 */
export function zeitraumLoeschen(zeitraumId: string): Umkehr | null {
	const index = demo.zeitraeume.findIndex((z) => z.id === zeitraumId);
	if (index < 0 || !darfZeitraum(demo.zeitraeume[index].miniId)) return null;
	const weg = $state.snapshot(demo.zeitraeume[index]) as MiniZeitraum;
	demo.zeitraeume.splice(index, 1);
	return () => {
		demo.zeitraeume.splice(index, 0, weg);
	};
}
