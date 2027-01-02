/**
 * Minis nach Dienstwochen in der Testversion (Rework P9a, Spez.
 * docs/archiv/specs/2026-11-14-rework-p9a-minis-design.md §2). Die
 * Logik steht in `lib/minis/dienstwochen.ts`, hier kommen die Startdaten und
 * die Brücken zum Demo-Zustand dazu:
 * - Minis sind Kinder mit der Gruppe `minis` (E-P9a-3): Mini-ID = Kind-ID,
 *   Geschwister über das gemeinsame Eltern-Konto, Obermini und „in
 *   Vorbereitung“ als Merkmal je Kind-ID.
 * - Gottesdienste sind Kalendertermine mit `gottesdienst: true` (E-P9a-4).
 * - Der Start-Plan ist ein veröffentlichter Vorschlag ab dem 11.10.2026.
 * - P9c: Davor liegen zwei vergangene Ausgaben (April–Juni und Juli–Oktober
 *   2026), damit das Archiv nicht leer ist.
 *
 * Alle Namen sind erfunden.
 */
import {
	gottesdiensteDerWoche,
	vorschlag,
	wochenEnde,
	tagPlus,
	dientBei,
	kannMelden,
	verhindertInWoche,
	WOCHEN_VORAUS,
	type Ausgabe,
	type Dienstwoche,
	type Gottesdienst,
	type Mini,
	type Vertretung,
	type Zeitraum
} from '../minis/dienstwochen';
import { istAusgeschieden, type Ausgeschieden } from '../minis/abschied';
import type { ExtraDienst, ProbenAntwort } from '../minis/extras';
import { imAbhakFenster, type MinisAnwesenheit } from '../minis/gerechtigkeit';
import { anzeigeNamen } from '../namen';
import type { Kind } from '../verwaltung/modell';
import { termine as starttermine, type KalenderTermin } from './termine';
import { startKinder } from './verwaltung';

/** Merkmale eines Minis, die die Minis-Verantwortlichen pflegen (P9b). */
export type MiniMerkmale = {
	obermini?: true;
	inVorbereitung?: true;
	/** Mini-Führerschein (Entscheidung 0046): was schon geht, nur während der Vorbereitung. */
	kann?: string[];
	/** P9f2b/P9f2c: Gewandgröße als Freitext (z. B. „140“, „M“, „2“; 1–10 Zeichen). */
	gewand?: string;
	/** P9f2b §3.3: ab `am` kein aktiver Mini mehr (Daten bleiben). */
	ausgeschieden?: Ausgeschieden;
};

/**
 * Von Hand verbundene Geschwister (P9b, E-P9-3): Kind-ID → ID der
 * Hand-Familie. Für Minis ohne gemeinsames Eltern-Konto (z. B. Elias).
 */
export type MinisHandFamilien = Record<string, string>;

/**
 * Ein noch nicht veröffentlichter Plan (P9b, Spez. §2). Die Wochen entstehen
 * aus den Teams; `teamJeWoche` merkt sich, welches Team in welcher Woche dran
 * ist, damit ein Verschieben nur die Namen ändert, nie die Reihenfolge.
 * Von Hand angepasste Wochen (`angepasst`) bleiben beim Neuberechnen stehen.
 */
export type MinisEntwurf = {
	id: string;
	/** Der erste Sonntag des Entwurfs. */
	ab: string;
	anzahl: number;
	teams: string[][];
	wochen: Dienstwoche[];
	teamJeWoche: Record<string, number>;
	angepasst: string[];
	/**
	 * Obermini/in Vorbereitung je Mini zur Zeit des Vorschlags (Fix-Runde,
	 * offener Punkt b): So fällt auf, wenn sich seither etwas geändert hat.
	 */
	merkmale?: Record<string, MiniMerkmale>;
};

/** Ein Zeitraum „kann nicht“ im Demo-Zustand, mit eigener ID zum Löschen. */
export type MiniZeitraum = Zeitraum & {
	id: string;
	/** P9f2b: aus dieser Ferien-Abfrage entstanden. */
	ausAbfrage?: string;
};

/** Ein Gottesdienst mit Ort und Hinweis aus dem Kalender, für die Ansicht. */
export type PlanGottesdienst = Gottesdienst & { ort: string; hinweis?: string };

/**
 * Startmerkmale je Kind-ID: drei Oberminis (Elias, Hannah, Katharina), damit
 * jedes der drei Teams einen hat, und zwei Minis in Vorbereitung. P9f2b:
 * Gewandgrößen für Elias, Hannah, Katharina und Jonas; die übrigen bleiben
 * ohne, damit „nicht bekannt“ in der Demo vorkommt.
 */
export const startMinisMerkmale: Record<string, MiniMerkmale> = {
	'k-elias': { obermini: true, gewand: '140' },
	'k-hannah': { obermini: true, gewand: '135' },
	'k-katharina': { obermini: true, gewand: '150' },
	'k-jonas': { gewand: '130' },
	'k-amelie': {
		inVorbereitung: true,
		kann: ['sakristei', 'gewand', 'kreuzzeichen', 'einzug']
	},
	'k-rafael': { inVorbereitung: true }
};

/** Was der Plan von einem Kind braucht. Im echten Konto kommt nur das vom Server. */
export type MiniQuelle = Pick<
	Kind,
	'id' | 'vorname' | 'nachname' | 'gruppen' | 'status' | 'eltern'
>;

/**
 * Die Minis aus den Kindern: alle aktiven Kinder mit der Gruppe `minis`.
 * `name` ist der Anzeigename (gleiche Vornamen mit Nachnamen-Initial).
 * Familie ist das erste Eltern-Konto; ein Kind ohne Eltern-Konto (Elias)
 * steht allein. `infoEltern` zählt bewusst nicht als Familie.
 *
 * P9b: Von Hand verbundene Geschwister (`hand`) gehören zur selben Familie,
 * auch über Ecken: Ist Elias mit Valentin verbunden, gehört er auch zu
 * Magdalena (gemeinsames Konto mit Valentin). Hat jemand aus der Familie ein
 * Eltern-Konto, ist das die Familie, sonst `hand-<ID>`.
 *
 * P9f2b §3.3: Mit `heute` fehlen Ausgeschiedene ab ihrem Tag (aktive Minis).
 */
export function minisAus(
	kinder: readonly MiniQuelle[],
	merkmale: Record<string, MiniMerkmale>,
	hand: MinisHandFamilien = {},
	heute?: string
): Mini[] {
	const minis = kinder.filter((k) => k.status === 'aktiv' && k.gruppen.includes('minis'));
	// Namen und Familien über alle Minis, damit sie gleich bleiben, wenn jemand aufhört.
	const namen = anzeigeNamen(minis);
	const familien = familienAus(minis, hand);
	const aktiv = heute ? minis.filter((k) => !istAusgeschieden(merkmale[k.id], heute)) : minis;
	return aktiv.map((k) => ({
		id: k.id,
		name: namen.get(k.id) ?? k.vorname,
		obermini: !!merkmale[k.id]?.obermini,
		...(familien.get(k.id) ? { familie: familien.get(k.id) } : {}),
		...(merkmale[k.id]?.inVorbereitung ? { inVorbereitung: true } : {})
	}));
}

/** Familie je Mini: Eltern-Konto und Hand-Verbindungen zusammengeführt (Union-Find). */
function familienAus(minis: readonly MiniQuelle[], hand: MinisHandFamilien): Map<string, string> {
	const eltern = new Map<string, string>();
	const wurzel = (x: string): string => {
		while (eltern.has(x) && eltern.get(x) !== x) x = eltern.get(x)!;
		return x;
	};
	const verbinden = (a: string, b: string) => {
		const [ra, rb] = [wurzel(a), wurzel(b)];
		if (ra !== rb) eltern.set(rb, ra);
	};
	for (const k of minis) {
		eltern.set(`kind:${k.id}`, `kind:${k.id}`);
		if (k.eltern[0]) {
			if (!eltern.has(`konto:${k.eltern[0]}`))
				eltern.set(`konto:${k.eltern[0]}`, `konto:${k.eltern[0]}`);
			verbinden(`konto:${k.eltern[0]}`, `kind:${k.id}`);
		}
		const h = hand[k.id];
		if (h) {
			if (!eltern.has(`hand:${h}`)) eltern.set(`hand:${h}`, `hand:${h}`);
			verbinden(`hand:${h}`, `kind:${k.id}`);
		}
	}
	// Je Gruppe: das erste Eltern-Konto (in Reihenfolge der Kinder), sonst die Hand-ID.
	const name = new Map<string, string>();
	for (const k of minis) {
		const r = wurzel(`kind:${k.id}`);
		if (k.eltern[0] && !name.has(r)) name.set(r, k.eltern[0]);
	}
	for (const k of minis) {
		const r = wurzel(`kind:${k.id}`);
		if (!name.has(r) && hand[k.id]) name.set(r, `hand-${hand[k.id]}`);
	}
	return new Map(
		minis.flatMap((k): [string, string][] => {
			const n = name.get(wurzel(`kind:${k.id}`));
			return n ? [[k.id, n]] : [];
		})
	);
}

/**
 * Die Wochen eines Entwurfs aus seinen Teams neu berechnen (P9b, Spez. §2):
 * Jede Woche bekommt das Team aus `teamJeWoche`, ohne die, die in der Woche
 * verhindert sind. Wochen für alle und von Hand angepasste Wochen bleiben,
 * wie sie sind.
 */
export function entwurfsWochen(
	entwurf: Pick<MinisEntwurf, 'teams' | 'wochen' | 'teamJeWoche' | 'angepasst'>,
	zeitraeume: readonly Zeitraum[]
): Dienstwoche[] {
	return entwurf.wochen.map((w) => {
		const team = entwurf.teamJeWoche[w.id];
		if (w.alle || entwurf.angepasst.includes(w.id) || team === undefined) return w;
		return {
			...w,
			minis: (entwurf.teams[team] ?? []).filter(
				(id) => !verhindertInWoche(zeitraeume, id, w.beginn)
			)
		};
	});
}

/** Die Gottesdienste aus den Kalenderterminen, zeitlich geordnet. Abgesagte fehlen. */
export function gottesdiensteAus(
	termine: readonly KalenderTermin[],
	abgesagt: readonly string[] = []
): PlanGottesdienst[] {
	return termine
		.filter((t) => t.gottesdienst && !abgesagt.includes(t.id))
		.map((t) => ({
			id: t.id,
			start: t.start,
			titel: t.titel,
			ort: t.ort,
			...(t.hinweis ? { hinweis: t.hinweis } : {}),
			...(t.feiertag ? { feiertag: true } : {})
		}))
		.sort((a, b) => a.start.localeCompare(b.start));
}

/** Lokale Zeit als „JJJJ-MM-TTTHH:MM“, vergleichbar mit den Kalenderzeiten (ohne „Z“). */
export function lokalIso(d: Date): string {
	const zwei = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}T${zwei(d.getHours())}:${zwei(d.getMinutes())}`;
}

/** „15.11. – 21.11.“: Zeitraum einer Dienstwoche wie am bisherigen Papierplan. */
export function wochenZeitraum(beginn: string): string {
	const kurz = (tag: string) => `${Number(tag.slice(8, 10))}.${Number(tag.slice(5, 7))}.`;
	return `${kurz(beginn)} – ${kurz(wochenEnde(beginn))}`;
}

const monatLang = new Intl.DateTimeFormat('de-AT', { month: 'long' });

/** „10. Jänner“: ein Tag mit ausgeschriebenem Monat. */
export function tagLang(tag: string): string {
	return `${Number(tag.slice(8, 10))}. ${monatLang.format(new Date(`${tag}T12:00`))}`;
}

/** „22.–28. November“ bzw. „29. November – 5. Dezember“: Zeitraum als Überschrift. */
export function wochenZeitraumLang(beginn: string): string {
	const ende = wochenEnde(beginn);
	const tag = (t: string) => Number(t.slice(8, 10));
	const monat = (t: string) => monatLang.format(new Date(`${t}T12:00`));
	return beginn.slice(0, 7) === ende.slice(0, 7)
		? `${tag(beginn)}.–${tag(ende)}. ${monat(ende)}`
		: `${tag(beginn)}. ${monat(beginn)} – ${tag(ende)}. ${monat(ende)}`;
}

/**
 * Die eine Regel für „kommend“ (P9a-Fix b): Ein Gottesdienst ist kommend,
 * solange er noch nicht begonnen hat (`kannMelden`, lokale Jetzt-Zeit). Eine
 * Dienstwoche ist offen, solange sie nicht vorbei ist und einen kommenden
 * Gottesdienst hat (oder gar keinen im Kalender). Abgesagte Gottesdienste
 * fehlen schon in `gottesdienste` (`gottesdiensteAus`).
 */
export const gottesdienstKommend = (g: Pick<Gottesdienst, 'start'>, jetzt: string): boolean =>
	kannMelden(g, jetzt);

export function wocheOffen(
	w: Pick<Dienstwoche, 'beginn'>,
	gottesdienste: readonly PlanGottesdienst[],
	jetzt: string
): boolean {
	if (wochenEnde(w.beginn) < jetzt.slice(0, 10)) return false;
	const derWoche = gottesdiensteDerWoche(gottesdienste, w.beginn);
	return derWoche.length === 0 || derWoche.some((g) => gottesdienstKommend(g, jetzt));
}

/** Ist der Gottesdienst einer Vertretung (noch) im Kalender und kommend? */
export function vertretungKommend(
	v: Pick<Vertretung, 'gottesdienstId'>,
	gottesdienste: readonly PlanGottesdienst[],
	jetzt: string
): boolean {
	const g = gottesdienste.find((x) => x.id === v.gottesdienstId);
	return !!g && gottesdienstKommend(g, jetzt);
}

/**
 * Die veröffentlichten Wochen, in denen einer der Minis eingeteilt ist, dazu
 * die Wochen für alle, zeitlich geordnet.
 */
export function wochenDerMinis(
	wochen: readonly Dienstwoche[],
	miniIds: readonly string[]
): Dienstwoche[] {
	return wochen
		.filter((w) => w.veroeffentlicht && (w.alle || w.minis.some((id) => miniIds.includes(id))))
		.sort((a, b) => a.beginn.localeCompare(b.beginn));
}

/** Die nächste offene eigene Dienstwoche (ohne Wochen für alle), siehe `wocheOffen`. */
export function naechsteDienstwoche(
	wochen: readonly Dienstwoche[],
	miniIds: readonly string[],
	gottesdienste: readonly PlanGottesdienst[],
	jetzt: string
): Dienstwoche | undefined {
	return wochenDerMinis(wochen, miniIds).find(
		(w) => !w.alle && wocheOffen(w, gottesdienste, jetzt)
	);
}

/** Ein Gottesdienst, bei dem einer der eigenen Minis dient. */
export type EigenerDienst = { woche: Dienstwoche; gottesdienst: PlanGottesdienst; mini: string };

/**
 * Der nächste kommende Gottesdienst, bei dem einer der eigenen Minis dient
 * (eigene Dienstwoche bzw. bestätigte Vertretung, `dientBei`).
 */
export function naechsterDienst(eingabe: {
	wochen: readonly Dienstwoche[];
	gottesdienste: readonly PlanGottesdienst[];
	vertretungen: readonly Vertretung[];
	miniIds: readonly string[];
	jetzt: string;
}): EigenerDienst | undefined {
	const { wochen, gottesdienste, vertretungen, miniIds, jetzt } = eingabe;
	const geordnet = wochen
		.filter((w) => w.veroeffentlicht && !w.alle && wocheOffen(w, gottesdienste, jetzt))
		.sort((a, b) => a.beginn.localeCompare(b.beginn));
	for (const woche of geordnet)
		for (const g of gottesdiensteDerWoche(gottesdienste, woche.beginn)) {
			if (!gottesdienstKommend(g, jetzt)) continue;
			const mini = dientBei(woche, g.id, vertretungen).find((id) => miniIds.includes(id));
			if (mini) return { woche, gottesdienst: g, mini };
		}
	return undefined;
}

/** Der erste Sonntag des Start-Plans (wie am bisherigen Papierplan). */
export const PLAN_AB = '2026-10-11';
/** In dieser Woche sind alle Minis gebeten zu kommen (Weihnachten). */
export const WEIHNACHTEN = '2026-12-24';
/** Letzter Tag des Prüffensters: Die Demo-Stichtage liegen zwischen 13.10. und 12.12. */
const FENSTER_ENDE = '2026-12-12';

const startMinis = minisAus(startKinder, startMinisMerkmale);
const startGottesdienste = gottesdiensteAus(starttermine);

const veroeffentlicht = (wochen: Dienstwoche[]) =>
	wochen.map((w) => ({ ...w, veroeffentlicht: true }));

/**
 * Der aktuelle Start-Plan („C“): 13 Wochen ab dem 11.10.2026, aus
 * `vorschlag()`. Er wird bewusst ohne die vergangenen Ausgaben berechnet,
 * damit seine Teams (und die Start-Vertretungen darin) wie in P9a/P9b bleiben.
 */
const startPlanC: Dienstwoche[] = veroeffentlicht(
	vorschlag({
		minis: startMinis,
		ab: PLAN_AB,
		wochen: WOCHEN_VORAUS,
		alleWochen: [WEIHNACHTEN]
	}).wochen
);

/** Vergangene Ausgabe „A“ (P9c): 13 Wochen ab Ostersonntag, 5.4.2026. */
const startPlanA: Dienstwoche[] = veroeffentlicht(
	vorschlag({ minis: startMinis, ab: '2026-04-05', wochen: 13 }).wochen
);
/** Vergangene Ausgabe „B“ (P9c): 14 Wochen ab 5.7.2026, gerecht nach „A“. */
const startPlanB: Dienstwoche[] = veroeffentlicht(
	vorschlag({ minis: startMinis, bisher: startPlanA, ab: '2026-07-05', wochen: 14 }).wochen
);

/** Alle veröffentlichten Start-Wochen, nach Beginn geordnet: A, B und der aktuelle Plan. */
export const startDienstwochen: Dienstwoche[] = [...startPlanA, ...startPlanB, ...startPlanC];

const ausgabeAus = (id: string, wochen: Dienstwoche[], gruss?: string): Ausgabe => ({
	id,
	beginn: wochen[0].beginn,
	ende: wochenEnde(wochen[wochen.length - 1].beginn),
	...(gruss ? { gruss } : {})
});

/**
 * Die Ausgaben des Start-Plans (P9c, Spez. §4): zwei vergangene und die
 * aktuelle; keine künftige, damit „Neu“ weiter ab dem 10. Jänner vorschlägt.
 */
export const startAusgaben: Ausgabe[] = [
	ausgabeAus('ausgabe-2026-04', startPlanA),
	ausgabeAus('ausgabe-2026-07', startPlanB),
	ausgabeAus('ausgabe-2026-10', startPlanC, 'Probe für die Christmette: Sa., 19. Dez., 10 Uhr')
];

/*
 * Start-Vertretungen und -Zeiträume (Spez. §2): Sie liegen alle in Wochen
 * nach dem Prüffenster, damit an jedem Stichtag dasselbe gilt. Ausgesucht
 * werden sie aus dem berechneten Plan, nicht von Hand, damit sie zu den
 * Teams passen:
 * - „Noch ohne Vertretung“ in einer Woche ohne Jonas und Sophie, damit
 *   Jonas (Familie Berger) übernehmen darf.
 * - „Warten auf Bestätigung“: übernimmt jemand, der in der Woche nicht
 *   eingeteilt ist, weder Jonas noch Sophie.
 * - Ein Zeitraum für Jonas in einer Woche, in der er nicht eingeteilt ist und
 *   die nicht die der offenen Vertretung ist.
 */
const HANNAH = 'k-hannah';
const JONAS = 'k-jonas';
const SOPHIE = 'k-sophie';
const nachFenster = startPlanC.filter((w) => !w.alle && w.beginn > FENSTER_ENDE);
const ersterGottesdienst = (w: Dienstwoche) =>
	gottesdiensteDerWoche(startGottesdienste, w.beginn)[0];

const offenWoche = nachFenster.find((w) => !w.minis.includes(JONAS) && !w.minis.includes(SOPHIE))!;
const wartWoche = nachFenster.find((w) => w !== offenWoche) ?? offenWoche;
const fremd = (id: string) => id !== JONAS && id !== SOPHIE;
const fixeMinis = startMinis.filter((m) => !m.inVorbereitung).map((m) => m.id);
const offenVon = offenWoche.minis.find(fremd)!;
const wartVon = wartWoche.minis.find((id) => fremd(id) && id !== offenVon)!;
const wartUebernimmt = fixeMinis.find((id) => fremd(id) && !wartWoche.minis.includes(id))!;
const zeitWoche = nachFenster.find((w) => !w.minis.includes(JONAS) && w !== offenWoche)!;

export const startVertretungen: Vertretung[] = [
	{
		id: 'v-start-offen',
		dienstwocheId: offenWoche.id,
		gottesdienstId: ersterGottesdienst(offenWoche).id,
		von: offenVon,
		bestaetigt: false
	},
	{
		id: 'v-start-wartet',
		dienstwocheId: wartWoche.id,
		gottesdienstId: ersterGottesdienst(wartWoche).id,
		von: wartVon,
		uebernimmt: wartUebernimmt,
		bestaetigt: false
	}
];

/*
 * P9f1 (Spez. §1 und §6): Startdaten zu „Wer war da?“, relativ zum echten
 * Datum (`jetzt` ist die lokale Demo-Zeit beim Start), damit es an jedem
 * Stichtag 13.10.–12.12. vergangene Gottesdienste gibt, teils erfasst:
 * - Elias (Obermini, eigenes Konto „Mitglied ab 18“) ist beim jüngsten
 *   begonnenen Gottesdienst eingesprungen, wenn er dort nicht ohnehin dient.
 *   So kann sein Konto an jedem Stichtag einen Gottesdienst abhaken.
 * - Gottesdienste außerhalb des Fensters von 7 Tagen sind fast alle erfasst,
 *   mit kleinen Abweichungen (einer fehlte, jemand kam dazu); jeder fünfte
 *   bleibt offen. Was im Fenster liegt, ist noch offen („Bitte erledigen“).
 */
const ELIAS = 'k-elias';
const startOberminis = startMinis.filter((m) => m.obermini).map((m) => m.id);

/** Begonnene Gottesdienste in veröffentlichten Wochen (ohne Wochen für alle), nach Beginn. */
function begonnen(jetzt: string): { woche: Dienstwoche; gottesdienst: PlanGottesdienst }[] {
	return startDienstwochen
		.filter((w) => w.veroeffentlicht && !w.alle)
		.flatMap((woche) =>
			gottesdiensteDerWoche(startGottesdienste, woche.beginn).map((gottesdienst) => ({
				woche,
				gottesdienst
			}))
		)
		.filter(({ gottesdienst }) => !kannMelden(gottesdienst, jetzt))
		.sort((a, b) => a.gottesdienst.start.localeCompare(b.gottesdienst.start));
}

/** Elias springt beim jüngsten begonnenen Gottesdienst ein (bestätigt), falls nötig. */
export function startEingesprungen(jetzt: string): Vertretung[] {
	const letzter = begonnen(jetzt).at(-1);
	if (!letzter) return [];
	const { woche, gottesdienst } = letzter;
	if (dientBei(woche, gottesdienst.id, startVertretungen).includes(ELIAS)) return [];
	const von = woche.minis.find((id) => fixeMinis.includes(id) && !startOberminis.includes(id));
	if (!von) return [];
	return [
		{
			id: 'v-start-eingesprungen',
			dienstwocheId: woche.id,
			gottesdienstId: gottesdienst.id,
			von,
			uebernimmt: ELIAS,
			bestaetigt: true
		}
	];
}

/** Erfassungen „Wer war da?“ für die Gottesdienste vor dem Fenster von 7 Tagen. */
export function startAnwesenheiten(
	jetzt: string,
	vertretungen: readonly Vertretung[]
): MinisAnwesenheit[] {
	return begonnen(jetzt)
		.filter(({ gottesdienst }) => !imAbhakFenster(gottesdienst, jetzt))
		.flatMap(({ woche, gottesdienst: g }, n): MinisAnwesenheit[] => {
			if (n % 5 === 3) return [];
			const eingeteilt = dientBei(woche, g.id, vertretungen);
			let da = [...eingeteilt];
			// Jeder dritte: einer fehlte (nie der Obermini).
			if (n % 3 === 1) {
				const fehlt = [...da].reverse().find((id) => !startOberminis.includes(id));
				da = da.filter((id) => id !== fehlt);
			}
			// Jeder vierte: jemand aus einem anderen Team kam dazu.
			if (n % 4 === 2) {
				const dazu = fixeMinis.filter((id) => !eingeteilt.includes(id))[n % 7];
				if (dazu) da.push(dazu);
			}
			return [
				{
					gottesdienstId: g.id,
					dienstwocheId: woche.id,
					da,
					erfasstVon: n % 2 ? 'obermini' : 'leitung',
					erfasstAm: `${tagPlus(g.start.slice(0, 10), 1)}T19:00`
				}
			];
		});
}

/** Jonas kann von Montag bis Mittwoch nicht (Woche ohne eigenen Dienst). */
export const startZeitraeume: MiniZeitraum[] = [
	{
		id: 'z-start-jonas',
		miniId: JONAS,
		von: tagPlus(zeitWoche.beginn, 1),
		bis: tagPlus(zeitWoche.beginn, 3)
	}
];

/**
 * P9f2a (Spez. §1.3): Extra-Dienste relativ zu heute, ohne offene Meldung.
 * Nachtrag 20.11. (Spez. §8): Hannah ist bei der Hochzeit von der Leitung
 * eingeteilt (Familie hat noch nicht geantwortet), Moritz' Meldung wurde
 * abgelehnt. Beides ändert keine Zahl („noch 1 von 2 gesucht“).
 */
export function startExtras(jetzt: string): { termine: KalenderTermin[]; extras: ExtraDienst[] } {
	const am = (tage: number, uhr: string) => `${tagPlus(jetzt.slice(0, 10), tage)}T${uhr}`;
	const termin = (id: string, start: string, titel: string): KalenderTermin => ({
		id,
		start,
		titel,
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		extra: true
	});
	return {
		termine: [
			termin('x-start-hochzeit', am(10, '14:00'), 'Hochzeit'),
			termin('x-start-begraebnis', am(3, '14:00'), 'Begräbnis'),
			termin('x-start-taufe', am(-21, '10:30'), 'Taufe')
		],
		extras: [
			{
				terminId: 'x-start-hochzeit',
				art: 'hochzeit',
				gesucht: 2,
				meldungen: [
					{ miniId: HANNAH, bestaetigt: true, eingeteilt: true },
					{ miniId: 'k-moritz', bestaetigt: false, abgelehnt: true }
				]
			},
			{
				terminId: 'x-start-begraebnis',
				art: 'begraebnis',
				gesucht: 2,
				notiz: 'Bitte 13:45 in der Sakristei.',
				meldungen: []
			},
			{
				terminId: 'x-start-taufe',
				art: 'taufe',
				gesucht: 2,
				notiz: 'Taufkerze bereitstellen.',
				meldungen: [
					{ miniId: JONAS, bestaetigt: true },
					{ miniId: SOPHIE, bestaetigt: true }
				]
			}
		]
	};
}

/** P9f2a: eine Probe und eine Mini-Stunde mit ein paar Antworten. */
export function startProben(jetzt: string): {
	termine: KalenderTermin[];
	antworten: ProbenAntwort[];
} {
	const am = (tage: number, uhr: string) => `${tagPlus(jetzt.slice(0, 10), tage)}T${uhr}`;
	return {
		termine: [
			{
				id: 'p-start-probe',
				start: am(9, '10:00'),
				ende: am(9, '11:00'),
				titel: 'Minis-Probe',
				ort: 'Pfarrkirche',
				gruppe: 'minis',
				probe: 'probe'
			},
			{
				id: 'p-start-stunde',
				start: am(16, '16:00'),
				ende: am(16, '17:30'),
				titel: 'Mini-Stunde',
				ort: 'Pfarrheim',
				gruppe: 'minis',
				probe: 'ministunde'
			}
		],
		antworten: [
			{ terminId: 'p-start-probe', miniId: HANNAH, kommt: true },
			{ terminId: 'p-start-probe', miniId: JONAS, kommt: true },
			{ terminId: 'p-start-probe', miniId: SOPHIE, kommt: false }
		]
	};
}
