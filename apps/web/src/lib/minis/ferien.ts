/**
 * Schulferien im Minis-Plan (Rework P9f2b, Spez.
 * docs/archiv/specs/2026-11-20-rework-p9f2b-minis-design.md §2):
 * Ferientabelle Oberösterreich, Ferienwochen und die Regeln der
 * Ferien-Abfrage an die Familien. Reine Funktionen, `heute` kommt von außen.
 *
 * Ferienwoche: eine Dienstwoche (So–Sa), von deren 7 Tagen mindestens 4 in
 * Ferien liegen; überlappende Zeiträume zählen jeden Tag einmal.
 */
import { tagPlus, wochenBeginn, wochenEnde, type Dienstwoche } from './dienstwochen';

export type Ferien = { id: string; name: string; von: string; bis: string };

/*
 * OÖ-Ferien werden nach den festen Regeln des Schulzeitgesetzes 1985 (§ 2)
 * berechnet, für jedes Schuljahr von selbst (User-Wunsch 28.11.: „jedes Jahr
 * automatisch“):
 * - Herbst 27.–31.10., Weihnachten 24.12.–6.1.,
 * - Semester: Mo–Sa ab dem 3. Montag im Februar (Gruppe OÖ),
 * - Ostern: Samstag vor Palmsonntag bis Ostermontag,
 * - Pfingsten: Samstag bis Pfingstmontag,
 * - Sommer: ab dem Samstag zwischen 8. und 14. Juli (Gruppe OÖ) bis zum
 *   Sonntag vor dem 2. Montag im September.
 * `von`/`bis` sind erster und letzter schulfreier Tag, schulautonome Tage
 * stehen nicht drin. Die Rechnung trifft die vom BMB veröffentlichten
 * Schuljahre 2025/26 und 2026/27 genau (Test mit den Werten aus
 * bmb.gv.at/…/ferientermine_25_26 und _26_27, abgerufen 21.11.2026);
 * `tools/ferien/bmb-abgleich.mjs` vergleicht sie mit jeder veröffentlichten
 * BMB-Seite (Adresse je Schuljahr: ferientermine_JJ_JJ.html). Die Leitung
 * kann die Zeiträume in der App ändern, ergänzen oder entfernen (P9f2b §2.1).
 */
export type FerienTeil = 'herbst' | 'weihnachten' | 'semester' | 'ostern' | 'pfingsten' | 'sommer';

const FERIEN_NAMEN: Record<FerienTeil, string> = {
	herbst: 'Herbstferien',
	weihnachten: 'Weihnachtsferien',
	semester: 'Semesterferien',
	ostern: 'Osterferien',
	pfingsten: 'Pfingstferien',
	sommer: 'Sommerferien'
};

const zwei = (n: number) => String(n).padStart(2, '0');
const isoTag = (d: Date) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
const plusTage = (d: Date, tage: number) =>
	new Date(d.getFullYear(), d.getMonth(), d.getDate() + tage);

/** Ostersonntag (gregorianisch, Gauß/Anonymus). */
export function ostersonntag(jahr: number): Date {
	const a = jahr % 19;
	const b = Math.floor(jahr / 100);
	const c = jahr % 100;
	const d = Math.floor(b / 4);
	const e = b % 4;
	const f = Math.floor((b + 8) / 25);
	const g = Math.floor((b - f + 1) / 3);
	const h = (19 * a + b - d - g + 15) % 30;
	const i = Math.floor(c / 4);
	const k = c % 4;
	const l = (32 + 2 * e + 2 * i - h - k) % 7;
	const m = Math.floor((a + 11 * h + 22 * l) / 451);
	const n = h + l - 7 * m + 114;
	return new Date(jahr, Math.floor(n / 31) - 1, (n % 31) + 1);
}

const ersterMontag = (jahr: number, monat: number) => {
	const d = new Date(jahr, monat, 1);
	return plusTage(d, (8 - d.getDay()) % 7);
};

/** Die OÖ-Ferien des Schuljahres `jahr`/`jahr + 1` nach dem Schulzeitgesetz. */
export function ooeFerienImSchuljahr(jahr: number): Ferien[] {
	const n = jahr + 1;
	const semester = plusTage(ersterMontag(n, 1), 14);
	const ostern = ostersonntag(n);
	const pfingsten = plusTage(ostern, 49);
	const juli8 = new Date(n, 6, 8);
	const sommer = plusTage(juli8, (6 - juli8.getDay() + 7) % 7);
	const teile: Record<FerienTeil, [string, string]> = {
		herbst: [`${jahr}-10-27`, `${jahr}-10-31`],
		weihnachten: [`${jahr}-12-24`, `${n}-01-06`],
		semester: [isoTag(semester), isoTag(plusTage(semester, 5))],
		ostern: [isoTag(plusTage(ostern, -8)), isoTag(plusTage(ostern, 1))],
		pfingsten: [isoTag(plusTage(pfingsten, -1)), isoTag(plusTage(pfingsten, 1))],
		sommer: [isoTag(sommer), isoTag(plusTage(ersterMontag(n, 8), 6))]
	};
	return (Object.keys(teile) as FerienTeil[]).map((teil) => ({
		id: `ooe-${jahr}-${String(n).slice(2)}-${teil}`,
		name: FERIEN_NAMEN[teil],
		von: teile[teil][0],
		bis: teile[teil][1]
	}));
}

/** Schuljahr eines Tages (ab 1. September das neue). */
export const schuljahrVon = (tag: string): number =>
	Number(tag.slice(0, 4)) - (tag.slice(5) >= '09-01' ? 0 : 1);

/**
 * Die hinterlegten OÖ-Ferien: voriges, laufendes und nächstes Schuljahr,
 * jedes Jahr von selbst weiter.
 */
export function ooeFerien(heute: string): Ferien[] {
	const j = schuljahrVon(heute);
	return [j - 1, j, j + 1].flatMap(ooeFerienImSchuljahr);
}

export const FERIEN_TAGE_MIN = 4;
export const FERIEN_NAME_MAX = 40;

const istTag = (tag: string) => /^\d{4}-\d{2}-\d{2}$/.test(tag);

const inFerien = (ferien: readonly Ferien[], tag: string) =>
	ferien.some((f) => f.von <= tag && tag <= f.bis);

/** Wie viele der 7 Tage (So–Sa) ab `beginn` in Ferien liegen; jeder Tag zählt einmal. */
export function ferienTage(ferien: readonly Ferien[], beginn: string): number {
	let n = 0;
	for (let i = 0; i < 7; i++) if (inFerien(ferien, tagPlus(beginn, i))) n++;
	return n;
}

export const istFerienwoche = (ferien: readonly Ferien[], beginn: string): boolean =>
	ferienTage(ferien, beginn) >= FERIEN_TAGE_MIN;

/**
 * Eine Woche der Ferien-Abfrage. Ferienwochen haben eine Nummer ab
 * Ferienbeginn; Teilwochen (Fix-Runde Block 2: ein Sonntag oder Gottesdienst
 * in den Ferien, z. B. Ostersonntag/-montag) haben `nummer` 0 und `von`/`bis`,
 * die Ferientage dieser Woche.
 */
export type FerienWoche = {
	beginn: string;
	ferienId: string;
	name: string;
	nummer: number;
	von?: string;
	bis?: string;
};

/** Die Ferien mit den meisten Tagen in der Woche (bei Gleichstand die früheren). */
function zuordnung(ferien: readonly Ferien[], beginn: string): Ferien | undefined {
	if (!istFerienwoche(ferien, beginn)) return undefined;
	const tage = (f: Ferien) => ferienTage([f], beginn);
	return [...ferien]
		.filter((f) => tage(f) > 0)
		.sort((a, b) => tage(b) - tage(a) || a.von.localeCompare(b.von))[0];
}

/** Ferienwochen mit Beginn in [Woche von `von`, `bis`]; die Nummer zählt ab Ferienbeginn. */
export function ferienWochen(ferien: readonly Ferien[], von: string, bis: string): FerienWoche[] {
	const liste: FerienWoche[] = [];
	for (let b = wochenBeginn(von); b <= bis; b = tagPlus(b, 7)) {
		const f = zuordnung(ferien, b);
		if (!f) continue;
		let nummer = 0;
		for (let x = wochenBeginn(f.von); x <= b; x = tagPlus(x, 7))
			if (zuordnung(ferien, x)?.id === f.id) nummer++;
		liste.push({ beginn: b, ferienId: f.id, name: f.name, nummer });
	}
	return liste;
}

/** '2026-11-27' → '27.11.' */
export const tagPunkt = (tag: string): string =>
	`${Number(tag.slice(8, 10))}.${Number(tag.slice(5, 7))}.`;

/** Die Tage, die eine Antwort „weg“ als „kann nicht“ einträgt: ganze Woche bzw. die Ferientage. */
export const abfrageTage = (w: FerienWoche): { von: string; bis: string } => ({
	von: w.von ?? w.beginn,
	bis: w.bis ?? wochenEnde(w.beginn)
});

/**
 * 'Weihnachtsferien · 2. Woche (3.1.–9.1.)'; Teilwoche 'Osterferien · 28.3.–29.3.'
 * (ein Tag: 'Osterferien · 29.3.'); ohne Nummer sonst nur Name und Zeit.
 */
export const ferienWocheText = (w: FerienWoche): string => {
	if (w.von && w.bis && w.nummer === 0)
		return `${w.name} · ${w.von === w.bis ? tagPunkt(w.von) : `${tagPunkt(w.von)}–${tagPunkt(w.bis)}`}`;
	const zeit = `(${tagPunkt(w.von ?? w.beginn)}–${tagPunkt(w.bis ?? wochenEnde(w.beginn))})`;
	return w.nummer > 0 ? `${w.name} · ${w.nummer}. Woche ${zeit}` : `${w.name} ${zeit}`;
};

/**
 * Wochen der Ferien-Abfrage (Fix-Runde Block 2): alle Ferienwochen, dazu jede
 * Woche, deren Sonntag oder einer ihrer Gottesdienste (`gottesdienstTage`) in
 * Ferien liegt, z. B. Ostersonntag/-montag oder die Christmette. Sonntage vor
 * bzw. nach Ferien von Mo bis Sa bleiben draußen (Spez. §2.1).
 */
export function abfrageWochenIm(
	ferien: readonly Ferien[],
	gottesdienstTage: readonly string[],
	von: string,
	bis: string
): FerienWoche[] {
	const freiIn = (b: string) =>
		Array.from({ length: 7 }, (_, i) => tagPlus(b, i)).filter((t) => inFerien(ferien, t));
	// P9f2c: auch volle Ferienwochen nur mit ihren Ferientagen (Mo–Sa-Ferien ohne den Sonntag).
	const voll = ferienWochen(ferien, von, bis).map((w): FerienWoche => {
		const frei = freiIn(w.beginn);
		return frei.length < 7 ? { ...w, von: frei[0], bis: frei.at(-1) } : w;
	});
	const liste = [...voll];
	for (let b = wochenBeginn(von); b <= bis; b = tagPlus(b, 7)) {
		if (voll.some((w) => w.beginn === b)) continue;
		const ende = wochenEnde(b);
		const tage = [b, ...gottesdienstTage.filter((t) => t >= b && t <= ende)];
		const erster = tage.find((t) => inFerien(ferien, t));
		if (!erster) continue;
		const f = ferien.find((x) => x.von <= erster && erster <= x.bis)!;
		const frei = freiIn(b);
		liste.push({
			beginn: b,
			ferienId: f.id,
			name: f.name,
			nummer: 0,
			von: frei[0],
			bis: frei.at(-1)
		});
	}
	return liste.sort((a, b) => a.beginn.localeCompare(b.beginn));
}

/** Sonntag davor/danach je Ferien für die Häkchen der Abfrage (P9f2c, Issue #145 Punkt 5). */
export type FerienSonntage = { ferienId: string; name: string; davor?: string; danach?: string };

/**
 * Je Ferien mit mindestens einer gefragten Woche: der letzte Sonntag vor
 * Ferienbeginn und der erste nach Ferienende, aber nur, wenn dieser Sonntag
 * selbst nicht in Ferien liegt (dann gehört er schon zu einer Ferienwoche)
 * und an dem Tag ein Gottesdienst ansteht (`gottesdienstTage`). Ferien ohne
 * solchen Sonntag fehlen.
 */
export function ferienSonntage(
	ferien: readonly Ferien[],
	wochen: readonly FerienWoche[],
	gottesdienstTage: readonly string[]
): FerienSonntage[] {
	const passt = (tag: string) => !inFerien(ferien, tag) && gottesdienstTage.includes(tag);
	const ids = [...new Set(wochen.map((w) => w.ferienId))];
	return ids.flatMap((id) => {
		const f = ferien.find((x) => x.id === id);
		if (!f) return [];
		const davor = wochenBeginn(tagPlus(f.von, -1));
		const danach = tagPlus(wochenBeginn(f.bis), 7);
		const e: FerienSonntage = {
			ferienId: f.id,
			name: f.name,
			...(passt(davor) ? { davor } : {}),
			...(passt(danach) ? { danach } : {})
		};
		return e.davor || e.danach ? [e] : [];
	});
}

/**
 * Review W3: der erste Tag im Planzeitraum, für den keine Ferien mehr
 * hinterlegt sind (der Tag nach den letzten hinterlegten Ferien); ohne
 * hinterlegte Ferien `von`. `undefined`, wenn der Plan davor endet.
 */
export function ferienLuecke(
	ferien: readonly Ferien[],
	von: string,
	bis: string
): string | undefined {
	if (!ferien.length) return von;
	const bekannt = ferien
		.map((f) => f.bis)
		.sort()
		.at(-1)!;
	if (bis <= bekannt) return undefined;
	const ab = tagPlus(bekannt, 1);
	return ab > von ? ab : von;
}

export const ferienLueckeText = (ab: string): string =>
	`Ab ${tagPunkt(ab)}${ab.slice(0, 4)} sind noch keine Ferien hinterlegt.`;

/** Eingabe der Leitung beim Ergänzen oder Ändern; `null` = in Ordnung. */
export function ferienFehler(e: { name: string; von: string; bis: string }): string | null {
	const name = e.name.trim();
	if (!name) return 'Bitte einen Namen eingeben.';
	if (name.length > FERIEN_NAME_MAX) return `Höchstens ${FERIEN_NAME_MAX} Zeichen.`;
	if (!istTag(e.von) || !istTag(e.bis)) return 'Bitte Beginn und Ende wählen.';
	if (e.bis < e.von) return 'Das Ende liegt vor dem Beginn.';
	return null;
}

export type FerienAntwort = {
	familie: string;
	miniId: string;
	wochen: string[];
	/** P9f2c: angehakte Sonntage davor/danach (je ein Tag Abwesenheit). */
	sonntage?: string[];
	am: string;
};

export type FerienAbfrage = {
	id: string;
	/** Wochenbeginne (Sonntage) der gefragten Ferienwochen. */
	wochen: string[];
	/** Letzter Tag zum Antworten (einschließlich). */
	frist: string;
	gestartet: string;
	/** Je Kind; „nirgends weg“ ist eine Antwort ohne Wochen (Review W2). */
	antworten: FerienAntwort[];
	beendet?: string;
	/** Tag der letzten Erinnerung. */
	erinnert?: string;
};

/** Was die Regeln zur Abfrage brauchen: die Ferien und die Tage mit Gottesdienst. */
export type FerienKalender = { ferien: readonly Ferien[]; gottesdienstTage: readonly string[] };

/** Die gefragten Wochen mit Namen; Ferien, die inzwischen fehlen, heißen „Ferien“. */
export const wochenDerAbfrage = (k: FerienKalender, a: Pick<FerienAbfrage, 'wochen'>) =>
	a.wochen.map(
		(b): FerienWoche =>
			abfrageWochenIm(k.ferien, k.gottesdienstTage, b, b)[0] ?? {
				...{ beginn: b, ferienId: '', name: 'Ferien', nummer: 0 }
			}
	);

/**
 * Erster Ferientag der Abfrage: Beginn der ersten gefragten Woche, oder der
 * spätere Ferienbeginn darin.
 */
function ferienBeginn(k: FerienKalender, wochen: readonly string[]): string | undefined {
	const erste = [...wochen].sort()[0];
	if (!erste) return undefined;
	const w = abfrageWochenIm(k.ferien, k.gottesdienstTage, erste, erste)[0];
	const von = k.ferien.find((f) => f.id === w?.ferienId)?.von;
	return von && von > erste ? von : erste;
}
/**
 * Gesamt-Review K5: Wer laut bestätigtem Abschied (`aufgehoertAm`) vor oder am
 * ersten Ferientag aufhört, wird nicht nach den Ferien gefragt.
 */
export function wirdGefragt(
	k: FerienKalender,
	wochen: readonly string[],
	aufgehoertAm: string | undefined
): boolean {
	const beginn = ferienBeginn(k, wochen);
	return !aufgehoertAm || !beginn || aufgehoertAm > beginn;
}

/**
 * P9f2c: Sonntage davor/danach mit Gottesdienst, die zu den Ferien der
 * Abfrage passen, ab `heute`. Reicht der Kalender noch nicht bis zu einem
 * Sonntag, zählt er mit: Sonntags ist Gottesdienst, nur ein schon
 * eingetragener Kalender kann das Gegenteil zeigen.
 */
export function sonntageDerAbfrage(
	k: FerienKalender,
	wochen: readonly FerienWoche[],
	heute: string
): FerienSonntage[] {
	const bekannt = [...k.gottesdienstTage].sort().at(-1) ?? '';
	const sonntage = wochen.flatMap((w) => [-7, 0, 7, 14].map((n) => tagPlus(w.beginn, n)));
	const tage = [...k.gottesdienstTage, ...sonntage.filter((t) => t > bekannt)];
	return ferienSonntage(k.ferien, wochen, tage).map((f) => ({
		ferienId: f.ferienId,
		name: f.name,
		...(f.davor && f.davor >= heute ? { davor: f.davor } : {}),
		...(f.danach && f.danach >= heute ? { danach: f.danach } : {})
	}));
}
export const sonntageListe = (s: readonly FerienSonntage[]): string[] =>
	s.flatMap((f) => [f.davor, f.danach].filter((t): t is string => !!t));

/**
 * Eine Antwort auf die Abfrage: wann das Kind weg ist. `null`: Die Auswahl
 * passt nicht zur Abfrage. Jeder Sonntag allein ist ein eigener Zeitraum.
 */
export function antwortPruefen(
	k: FerienKalender,
	a: Pick<FerienAbfrage, 'wochen'>,
	auswahl: { wochen: readonly string[]; sonntage: readonly string[] },
	heute: string
): { wochen: string[]; sonntage: string[]; zeiten: { von: string; bis: string }[] } | null {
	const gefragt = wochenDerAbfrage(k, a);
	const erlaubt = sonntageListe(sonntageDerAbfrage(k, gefragt, heute));
	const wochen = [...new Set(auswahl.wochen)].sort();
	const sonntage = [...new Set(auswahl.sonntage)].sort();
	if (wochen.some((b) => !a.wochen.includes(b)) || sonntage.some((t) => !erlaubt.includes(t)))
		return null;
	const zeiten = [
		...wochen.map((b) => abfrageTage(gefragt.find((w) => w.beginn === b)!)),
		...sonntage.map((t) => ({ von: t, bis: t }))
	];
	return { wochen, sonntage, zeiten };
}

export const abfrageOffen = (a: FerienAbfrage, heute: string): boolean =>
	!a.beendet && heute <= a.frist;

/** Vorschlag heute + 7 Tage, höchstens der Tag vor dem ersten Plan-Sonntag, mindestens morgen. */
export function fristVorschlag(heute: string, ersterSonntag: string): string | undefined {
	const spaetestens = tagPlus(ersterSonntag, -1);
	const morgen = tagPlus(heute, 1);
	if (spaetestens < morgen) return undefined;
	const v = tagPlus(heute, 7);
	return v > spaetestens ? spaetestens : v;
}

export function fristFehler(frist: string, heute: string, ersterSonntag: string): string | null {
	if (!istTag(frist)) return 'Bitte ein Datum wählen.';
	if (frist < tagPlus(heute, 1)) return 'Die Frist muss frühestens morgen sein.';
	if (frist >= ersterSonntag) return 'Die Frist muss vor dem ersten Plan-Sonntag liegen.';
	return null;
}

/** Review W2: Eine Familie hat geantwortet, wenn jedes ihrer Minis eine Antwort hat. */
export const familieGeantwortet = (a: FerienAbfrage, minis: readonly string[]): boolean =>
	minis.length > 0 && minis.every((m) => a.antworten.some((x) => x.miniId === m));

/** Stand je Familie (Familie → ihre Minis); dieselbe Regel wie bei der Familie. */
export function abfrageStand(
	a: FerienAbfrage,
	familien: ReadonlyMap<string, readonly string[]>
): { geantwortet: string[]; offen: string[] } {
	const geantwortet: string[] = [];
	const offen: string[] = [];
	for (const [f, minis] of familien) (familieGeantwortet(a, minis) ? geantwortet : offen).push(f);
	return { geantwortet, offen };
}

export const abfrageStandText = (geantwortet: number, gesamt: number): string =>
	`${geantwortet} von ${gesamt} ${gesamt === 1 ? 'Familie' : 'Familien'} ${
		geantwortet === 1 ? 'hat' : 'haben'
	} geantwortet`;

/** Erinnern geht, solange die Abfrage offen ist, und höchstens einmal am Tag. */
export const darfErinnern = (a: FerienAbfrage, heute: string): boolean =>
	abfrageOffen(a, heute) && a.erinnert !== heute;

/**
 * Ferienwochen je Mini in veröffentlichten Wochen mit `von <= beginn < bis`;
 * Wochen für alle zählen nicht (§2.3).
 */
export function ferienBisher(
	wochen: readonly Dienstwoche[],
	ferien: readonly Ferien[],
	von: string,
	bis: string
): Map<string, number> {
	const zahl = new Map<string, number>();
	for (const w of wochen) {
		if (!w.veroeffentlicht || w.alle || w.beginn < von || w.beginn >= bis) continue;
		if (!istFerienwoche(ferien, w.beginn)) continue;
		for (const id of w.minis) zahl.set(id, (zahl.get(id) ?? 0) + 1);
	}
	return zahl;
}
