/**
 * Verlauf je Mini (Rework P9f2b, Spez. §4): reine Funktionen ohne Zustand.
 *
 * - Der Verlauf leitet alles aus vorhandenen Daten ab und speichert nichts
 *   doppelt. Neu gespeichert werden nur die Daten von Merkmal-Änderungen
 *   (`MerkmalAenderung`, ab P9f2b) und Gewandgrößen (Block 1).
 * - Keine 12-Monats-Grenze: Er reicht so weit zurück, wie es Daten gibt
 *   (für Auszeichnungen und Nachweise, Prüfliste L15).
 * - Ohne Abschiedsgrund, ohne Notiz und Anhang der Extra-Dienste und ohne
 *   Namen oder IDs anderer Kinder.
 * - Abgesagtes bleibt mit „abgesagt“ stehen, zählt aber nicht.
 *
 * `jetzt` ist lokale Zeit „JJJJ-MM-TTTHH:MM“, Tage sind ISO-Tage.
 */
import { monatJahr, tagMonat, type Abschied } from './abschied';
import {
	kannMelden,
	wochenEnde,
	type Dienstwoche,
	type Gottesdienst,
	type Vertretung,
	type ZurueckgenommeneVertretung
} from './dienstwochen';
import {
	artWortNoetig,
	extraZaehlliste,
	PROBE_WORT,
	type ExtraDienst,
	type ExtraTermin,
	type ProbeArt,
	type ProbenAntwort
} from './extras';
import { tagPunkt, type FerienAbfrage } from './ferien';
import { einsaetze, eingeteiltBei, type MinisAnwesenheit } from './gerechtigkeit';
import type { GewandAenderung, GewandMeldung } from './gewand';
import type { StatusTon } from './status';

export type VerlaufArt =
	'dienstwoche' | 'vertretung' | 'extra' | 'probe' | 'ferien' | 'meilenstein';

/** Die Arten in der Reihenfolge der Filter-Chips. */
export const VERLAUF_ARTEN = [
	{ id: 'dienstwoche', wort: 'Dienste' },
	{ id: 'vertretung', wort: 'Vertretungen' },
	{ id: 'extra', wort: 'Extra-Dienste' },
	{ id: 'probe', wort: 'Proben' },
	{ id: 'ferien', wort: 'Ferien' },
	{ id: 'meilenstein', wort: 'Meilensteine' }
] as const satisfies readonly { id: VerlaufArt; wort: string }[];

/** Obermini bzw. „in Vorbereitung“ an oder aus, mit Datum (lokale Zeit). */
export type MerkmalAenderung = {
	/** Eigene ID je Änderung (Review K1: `am` ist nur minutengenau). Ältere Einträge: Index. */
	id?: string;
	miniId: string;
	am: string;
	art: 'obermini' | 'inVorbereitung';
	wert: boolean;
};

export type VerlaufTeil = { titel: string; status: string; ton: StatusTon };
export type VerlaufEintrag = {
	id: string;
	art: VerlaufArt;
	/** Lokale Zeit oder ISO-Tag (Wochen). */
	am: string;
	titel: string;
	ort?: string;
	status: string;
	ton: StatusTon;
	schuljahr: string;
	/** Review N1: liegt nach heute (eigene Gruppe „Demnächst“ oben). */
	demnaechst: boolean;
	teile?: VerlaufTeil[];
};

type Termin = { id: string; start: string; titel: string; ort: string };

export type VerlaufDaten = {
	jetzt: string;
	wochen: readonly Dienstwoche[];
	/** Alle Gottesdienste, auch abgesagte (die stehen in `abgesagt`). */
	gottesdienste: readonly (Gottesdienst & { ort: string })[];
	vertretungen: readonly Vertretung[];
	/** Archiv der Vertretungen, die nicht mehr gelten (Review Block 3 W1/W2). */
	vertretungenZurueck: readonly ZurueckgenommeneVertretung[];
	anwesenheiten: readonly MinisAnwesenheit[];
	extras: readonly ExtraDienst[];
	extraTermine: readonly ExtraTermin[];
	/** IDs abgesagter Termine (Gottesdienste, Extra-Dienste, Proben). */
	abgesagt: readonly string[];
	proben: readonly (Termin & { art: ProbeArt })[];
	probenAntworten: readonly ProbenAntwort[];
	ferienAbfragen: readonly FerienAbfrage[];
	gewandVerlauf: readonly GewandAenderung[];
	gewandMeldungen: readonly GewandMeldung[];
	merkmalVerlauf: readonly MerkmalAenderung[];
	abschiede: readonly Abschied[];
};

const tagVon = (iso: string) => iso.slice(0, 10);

/** Ein Eintrag, bevor Schuljahr und „demnächst“ dazukommen. */
type Roh = Omit<VerlaufEintrag, 'schuljahr' | 'demnaechst'>;

/** '2026-09-01' → '2026/27'; das Schuljahr beginnt im September. */
export function schuljahrVon(tag: string): string {
	const jahr = Number(tag.slice(0, 4));
	const start = Number(tag.slice(5, 7)) >= 9 ? jahr : jahr - 1;
	return `${start}/${String((start + 1) % 100).padStart(2, '0')}`;
}

/**
 * Seit wann jemand Mini ist: der früheste Tag aus der Aufnahme (Ende von „in
 * Vorbereitung“) und dem Beginn der ersten eigenen veröffentlichten Woche.
 * Gleich für den Verlauf und „Meine Minis“.
 */
export function miniSeit(
	miniId: string,
	wochen: readonly Dienstwoche[],
	merkmalVerlauf: readonly MerkmalAenderung[]
): string | undefined {
	const tage = [
		...wochen
			.filter((w) => w.veroeffentlicht && !w.alle && w.minis.includes(miniId))
			.map((w) => w.beginn),
		...merkmalVerlauf
			.filter((m) => m.miniId === miniId && m.art === 'inVorbereitung' && !m.wert)
			.map((m) => tagVon(m.am))
	].sort();
	return tage[0];
}

/** Ab welchem Tag ein bestätigter, nicht zurückgenommener Abschied gilt. */
function abschiedAb(miniId: string, abschiede: readonly Abschied[]): string | undefined {
	return abschiede.findLast((a) => a.miniId === miniId && a.stand === 'bestaetigt' && !a.zurueckAm)
		?.ab;
}

function wochenEintraege(miniId: string, d: VerlaufDaten): Roh[] {
	const seit = miniSeit(miniId, d.wochen, d.merkmalVerlauf);
	const ab = abschiedAb(miniId, d.abschiede);
	const liste: Roh[] = [];
	for (const w of d.wochen) {
		if (!w.veroeffentlicht || !(w.alle || w.minis.includes(miniId))) continue;
		const ende = wochenEnde(w.beginn);
		const gottesdienste = d.gottesdienste
			.filter((x) => tagVon(x.start) >= w.beginn && tagVon(x.start) <= ende)
			.sort((a, b) => a.start.localeCompare(b.start));
		const erfassung = (id: string) => d.anwesenheiten.find((a) => a.gottesdienstId === id);
		// Wochen für alle: nur, wenn das Kind da war oder in der Zeit Mini war.
		if (w.alle) {
			const da = gottesdienste.some((x) => erfassung(x.id)?.da.includes(miniId));
			const inDerZeit = !!seit && w.beginn >= seit && (!ab || w.beginn < ab);
			if (!da && !inDerZeit) continue;
		}
		const teile = gottesdienste.map((x): VerlaufTeil => {
			const titel = `${x.titel}, ${tagPunkt(tagVon(x.start))}`;
			const erfasst = erfassung(x.id);
			if (d.abgesagt.includes(x.id)) return { titel, status: 'abgesagt', ton: 'abgesagt' };
			if (erfasst?.da.includes(miniId)) return { titel, status: 'da', ton: 'gut' };
			// Wie `einsaetze`: bestätigte Vertretungen zählen (`eingeteiltBei`), Wochen für alle nicht.
			if (!w.alle && !eingeteiltBei(w, x.id, d.vertretungen).includes(miniId))
				return { titel, status: 'abgemeldet', ton: 'abgesagt' };
			if (kannMelden(x, d.jetzt)) return { titel, status: 'offen', ton: 'wartet' };
			// Vorbei und nie abgehakt: zählt als Dienst, ist aber nicht bestätigt.
			if (!erfasst) return { titel, status: 'nicht erfasst', ton: 'alle' };
			return w.alle
				? { titel, status: 'nicht dabei', ton: 'alle' }
				: { titel, status: 'nicht da', ton: 'fehlt' };
		});
		liste.push({
			id: `woche-${w.id}`,
			art: 'dienstwoche',
			am: w.beginn,
			titel: `${w.alle ? 'Woche für alle' : 'Dienstwoche'} ${tagPunkt(w.beginn)}–${tagPunkt(ende)}`,
			status: w.alle ? 'für alle' : 'eingeteilt',
			ton: 'alle',
			teile
		});
	}
	return liste;
}

function vertretungsEintraege(miniId: string, d: VerlaufDaten): Roh[] {
	const liste: Roh[] = [];
	const gd = (id: string) => d.gottesdienste.find((x) => x.id === id);
	const eintrag = (
		id: string,
		g: Gottesdienst & { ort: string },
		wie: 'Abgemeldet' | 'Übernommen',
		status: string,
		ton: StatusTon
	) =>
		liste.push({
			id,
			art: 'vertretung',
			am: g.start,
			titel: `${wie}: ${g.titel}`,
			ort: g.ort,
			...(d.abgesagt.includes(g.id) ? { status: 'abgesagt', ton: 'abgesagt' } : { status, ton })
		});
	for (const v of d.vertretungen) {
		const g = gd(v.gottesdienstId);
		if (!g) continue;
		if (v.von === miniId) {
			const [status, ton]: [string, StatusTon] =
				v.bestaetigt && v.uebernimmt
					? ['Ersatz bestätigt', 'gut']
					: v.uebernimmt
						? ['Ersatz gefunden', 'wartet']
						: kannMelden(g, d.jetzt)
							? ['braucht Ersatz', 'gesucht']
							: ['ohne Ersatz', 'gesucht'];
			eintrag(`vertretung-${v.id}`, g, 'Abgemeldet', status, ton);
		} else if (v.uebernimmt === miniId) {
			eintrag(
				`vertretung-${v.id}`,
				g,
				'Übernommen',
				v.bestaetigt ? 'bestätigt' : 'wartet auf Bestätigung',
				v.bestaetigt ? 'gut' : 'wartet'
			);
		}
	}
	// Archiv: beim Kind, dessen Teil zurückgenommen wurde; ein fremdes Angebot ist „nicht mehr gebraucht“.
	// Review K1: dieselbe Vertretung kann mehrmals in derselben Minute zurückgenommen werden.
	for (const [i, z] of d.vertretungenZurueck.entries()) {
		const g = gd(z.gottesdienstId);
		if (!g) continue;
		const id = `vertretung-${z.id}-zurueck-${z.zurueckgenommen}-${i}`;
		if (z[z.betrifft] === miniId)
			eintrag(
				id,
				g,
				z.betrifft === 'von' ? 'Abgemeldet' : 'Übernommen',
				'zurückgenommen',
				'abgesagt'
			);
		else if (z.betrifft === 'von' && z.uebernimmt === miniId)
			eintrag(id, g, 'Übernommen', 'nicht mehr gebraucht', 'abgesagt');
	}
	return liste;
}

function extraEintraege(miniId: string, d: VerlaufDaten): Roh[] {
	return d.extras.flatMap((x) => {
		const t = d.extraTermine.find((y) => y.id === x.terminId);
		const m = x.meldungen.find((y) => y.miniId === miniId);
		const abgesprungen = x.abgesprungen?.includes(miniId);
		if (!t || (!m && !abgesprungen)) return [];
		const [status, ton]: [string, StatusTon] = d.abgesagt.includes(t.id)
			? ['abgesagt', 'abgesagt']
			: abgesprungen
				? ['doch nicht', 'fehlt']
				: m!.bestaetigt && m!.eingeteilt
					? // Review N2: Termin vorbei, die Familie hat nie geantwortet.
						kannMelden(t, d.jetzt)
						? ['eingeteilt', 'wartet']
						: ['eingeteilt (ohne Antwort)', 'alle']
					: m!.bestaetigt
						? ['dabei', 'gut']
						: m!.abgelehnt
							? ['nicht nötig', 'abgesagt']
							: ['gemeldet', 'wartet'];
		// Nie Notiz oder Anhang.
		return [
			{ id: `extra-${t.id}`, art: 'extra', am: t.start, titel: t.titel, ort: t.ort, status, ton }
		];
	});
}

function probenEintraege(miniId: string, d: VerlaufDaten): Roh[] {
	return d.proben.flatMap((p) => {
		const a = d.probenAntworten.find((x) => x.terminId === p.id && x.miniId === miniId);
		if (!a) return [];
		const [status, ton]: [string, StatusTon] = d.abgesagt.includes(p.id)
			? ['abgesagt', 'abgesagt']
			: a.kommt
				? ['kommt', 'gut']
				: ['kommt nicht', 'fehlt'];
		const titel = artWortNoetig(p.titel, p.art) ? `${PROBE_WORT[p.art]}: ${p.titel}` : p.titel;
		return [{ id: `probe-${p.id}`, art: 'probe', am: p.start, titel, ort: p.ort, status, ton }];
	});
}

function ferienEintraege(miniId: string, d: VerlaufDaten): Roh[] {
	return d.ferienAbfragen.flatMap((a) => {
		const antwort = a.antworten.find((x) => x.miniId === miniId);
		if (!antwort) return [];
		const n = antwort.wochen.length;
		return [
			{
				id: `ferien-${a.id}`,
				art: 'ferien',
				am: antwort.am,
				titel: n
					? `Ferien-Abfrage: weg in ${n === 1 ? '1 Woche' : `${n} Wochen`}`
					: 'Ferien-Abfrage: nirgends weg',
				status: 'beantwortet',
				ton: 'gut',
				...(n
					? {
							teile: antwort.wochen.map((b): VerlaufTeil => ({
								titel: `Woche ${tagPunkt(b)}–${tagPunkt(wochenEnde(b))}`,
								status: 'weg',
								ton: 'abgesagt'
							}))
						}
					: {})
			}
		];
	});
}

const MERKMAL_TEXT: Record<
	MerkmalAenderung['art'],
	Record<'an' | 'aus', [string, string, StatusTon]>
> = {
	inVorbereitung: {
		an: ['In Vorbereitung', 'ab jetzt', 'wartet'],
		aus: ['Aufnahme als Mini', 'aufgenommen', 'gut']
	},
	obermini: {
		an: ['Obermini', 'ab jetzt', 'gut'],
		aus: ['Kein Obermini mehr', 'geändert', 'alle']
	}
};

function meilensteine(miniId: string, d: VerlaufDaten): Roh[] {
	const liste: Roh[] = [];
	const stein = (id: string, am: string, titel: string, status: string, ton: StatusTon) =>
		liste.push({ id, art: 'meilenstein', am, titel, status, ton });
	// Review K1: eigene ID je Änderung, sonst der Index (`am` ist nur minutengenau).
	for (const [i, g] of d.gewandVerlauf.entries())
		if (g.miniId === miniId)
			stein(`gewand-${g.id ?? i}`, g.am, `Gewandgröße ${g.groesse}`, 'geändert', 'alle');
	for (const m of d.gewandMeldungen) {
		if (m.miniId !== miniId) continue;
		const e = m.erledigt;
		const [status, ton]: [string, StatusTon] = !e
			? ['gemeldet', 'wartet']
			: e.ergebnis === 'neu'
				? [`neue Größe ${e.groesse}`, 'gut']
				: ['passt noch', 'alle'];
		stein(`gewand-meldung-${m.id}`, m.am, 'Gewand wird zu klein', status, ton);
	}
	for (const [i, m] of d.merkmalVerlauf.entries()) {
		if (m.miniId !== miniId) continue;
		const [titel, status, ton] = MERKMAL_TEXT[m.art][m.wert ? 'an' : 'aus'];
		stein(`merkmal-${m.id ?? i}`, m.am, titel, status, ton);
	}
	// Nie der Grund.
	for (const a of d.abschiede) {
		if (a.miniId !== miniId) continue;
		const id = `abschied-${a.id}`;
		if (a.von === 'familie')
			stein(`${id}-gemeldet`, a.gemeldetAm, 'Abschied gemeldet', 'von der Familie', 'wartet');
		if (a.nachgefragtAm)
			stein(
				`${id}-nachgefragt`,
				a.nachgefragtAm,
				'Rückfrage zum Abschied',
				'nachgefragt',
				'wartet'
			);
		if (a.entschiedenAm && a.stand === 'bestaetigt')
			stein(
				`${id}-bestaetigt`,
				a.entschiedenAm,
				`Abschied bestätigt (ab ${tagMonat(a.ab)})`,
				'bestätigt',
				'gut'
			);
		if (a.entschiedenAm && a.stand === 'doch-nicht')
			stein(
				`${id}-dochnicht`,
				a.entschiedenAm,
				'Abschied gilt nicht',
				'zurückgenommen',
				'abgesagt'
			);
		if (a.zurueckAm) stein(`${id}-zurueck`, a.zurueckAm, 'Kommt zurück', 'wieder dabei', 'gut');
	}
	return liste;
}

/** Der ganze Verlauf eines Minis, neueste zuerst. */
export function verlauf(miniId: string, d: VerlaufDaten): VerlaufEintrag[] {
	return [
		...wochenEintraege(miniId, d),
		...vertretungsEintraege(miniId, d),
		...extraEintraege(miniId, d),
		...probenEintraege(miniId, d),
		...ferienEintraege(miniId, d),
		...meilensteine(miniId, d)
	]
		.map((e) => ({
			...e,
			schuljahr: schuljahrVon(e.am),
			demnaechst: tagVon(e.am) > tagVon(d.jetzt)
		}))
		.sort((a, b) => b.am.localeCompare(a.am) || a.id.localeCompare(b.id));
}

/**
 * Zusammenfassung oben. `dienste` zählt wie „Meine Minis“ und das
 * Dankesblatt (`einsaetze` ohne Grenze, mit bestätigten Extra-Diensten);
 * `extras` sagt, wie viele davon Extra-Dienste waren.
 */
export type VerlaufSumme = { seit?: string; dienste: number; extras: number };

export function verlaufSumme(miniId: string, d: VerlaufDaten): VerlaufSumme {
	const extraDienste = extraZaehlliste(d.extras, d.extraTermine, d.abgesagt);
	const dienste =
		einsaetze({
			wochen: d.wochen,
			gottesdienste: d.gottesdienste.filter((g) => !d.abgesagt.includes(g.id)),
			vertretungen: d.vertretungen,
			anwesenheiten: d.anwesenheiten,
			jetzt: d.jetzt,
			extraDienste,
			seit: '0000-01-01'
		}).get(miniId)?.da ?? 0;
	const extras = extraDienste.filter(
		(x) => !kannMelden(x, d.jetzt) && x.minis.includes(miniId)
	).length;
	const seit = miniSeit(miniId, d.wochen, d.merkmalVerlauf);
	return { ...(seit ? { seit } : {}), dienste, extras };
}

/** „Mini seit Oktober 2023 · 24 Dienste, davon 3 Extra-Dienste“. */
export function verlaufSummeText(s: VerlaufSumme): string {
	const dienste = `${s.dienste} ${s.dienste === 1 ? 'Dienst' : 'Dienste'}`;
	const extras = s.extras
		? `, davon ${s.extras} ${s.extras === 1 ? 'Extra-Dienst' : 'Extra-Dienste'}`
		: '';
	return [s.seit ? `Mini seit ${monatJahr(s.seit)}` : '', `${dienste}${extras}`]
		.filter(Boolean)
		.join(' · ');
}

export type VerlaufFilter = {
	/** Leer: alle Arten. */
	arten: readonly VerlaufArt[];
	/** null: alle Schuljahre. */
	schuljahr: string | null;
	suche: string;
};

/** Filtern nach Art, Schuljahr und Text (Titel, Ort oder ein Teil). */
export function verlaufFiltern(
	eintraege: readonly VerlaufEintrag[],
	f: VerlaufFilter
): VerlaufEintrag[] {
	const suche = f.suche.trim().toLocaleLowerCase('de');
	const trifft = (text: string | undefined) =>
		!!text && text.toLocaleLowerCase('de').includes(suche);
	return eintraege.filter(
		(e) =>
			(!f.arten.length || f.arten.includes(e.art)) &&
			(!f.schuljahr || e.schuljahr === f.schuljahr) &&
			(!suche || trifft(e.titel) || trifft(e.ort) || (e.teile ?? []).some((t) => trifft(t.titel)))
	);
}

/** Die Schuljahre der Einträge, einmalig, neueste zuerst. */
export function schuljahre(eintraege: readonly VerlaufEintrag[]): string[] {
	return [...new Set(eintraege.map((e) => e.schuljahr))].sort().reverse();
}
