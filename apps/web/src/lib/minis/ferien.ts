/**
 * Schulferien im Minis-Plan (Rework P9f2b, Spez.
 * docs/superpowers/specs/2026-11-20-rework-p9f2b-minis-design.md §2):
 * Ferientabelle Oberösterreich, Ferienwochen und die Regeln der
 * Ferien-Abfrage an die Familien. Reine Funktionen, `heute` kommt von außen.
 *
 * Ferienwoche: eine Dienstwoche (So–Sa), von deren 7 Tagen mindestens 4 in
 * Ferien liegen; überlappende Zeiträume zählen jeden Tag einmal.
 */
import { tagPlus, wochenBeginn, wochenEnde, type Dienstwoche } from './dienstwochen';

export type Ferien = { id: string; name: string; von: string; bis: string };

/*
 * Quelle: Bundesministerium für Bildung, Abteilung II/4,
 * - „Schulferien in Österreich im Schuljahr 2025/2026“:
 *   https://www.bmb.gv.at/dam/jcr:3ce2f599-08d1-49e8-9b53-794c760821d4/ferientermine_25_26.pdf
 * - „Schulferien in Österreich im Schuljahr 2026/2027“:
 *   https://www.bmb.gv.at/Themen/schule/schulpraxis/termine/ferientermine_26_27.html
 *   (PDF: https://www.bmb.gv.at/dam/jcr:192398af-4121-4a81-92e9-c969f80cc5dc/ferientermine_26_27.pdf)
 * Abgerufen am 21.11.2026. `von` ist der erste, `bis` der letzte schulfreie Tag
 * laut Quelle, beide einschließlich. Schulautonome Tage stehen nicht drin.
 * Das Schuljahr 2027/28 ist dort (und bei der Bildungsdirektion OÖ,
 * bildung-ooe.gv.at) noch nicht veröffentlicht und fehlt deshalb; nichts ist
 * geraten. Die Leitung kann die Zeiträume in der App ändern, ergänzen
 * (z. B. schulautonome Tage oder 2027/28) oder entfernen (P9f2b §2.1).
 */
export const OOE_FERIEN: readonly Ferien[] = [
	{ id: 'ooe-2025-26-herbst', name: 'Herbstferien', von: '2025-10-27', bis: '2025-10-31' },
	{ id: 'ooe-2025-26-weihnachten', name: 'Weihnachtsferien', von: '2025-12-24', bis: '2026-01-06' },
	{ id: 'ooe-2025-26-semester', name: 'Semesterferien', von: '2026-02-16', bis: '2026-02-21' },
	{ id: 'ooe-2025-26-ostern', name: 'Osterferien', von: '2026-03-28', bis: '2026-04-06' },
	{ id: 'ooe-2025-26-pfingsten', name: 'Pfingstferien', von: '2026-05-23', bis: '2026-05-25' },
	{ id: 'ooe-2025-26-sommer', name: 'Sommerferien', von: '2026-07-11', bis: '2026-09-13' },
	{ id: 'ooe-2026-27-herbst', name: 'Herbstferien', von: '2026-10-27', bis: '2026-10-31' },
	{ id: 'ooe-2026-27-weihnachten', name: 'Weihnachtsferien', von: '2026-12-24', bis: '2027-01-06' },
	{ id: 'ooe-2026-27-semester', name: 'Semesterferien', von: '2027-02-15', bis: '2027-02-20' },
	{ id: 'ooe-2026-27-ostern', name: 'Osterferien', von: '2027-03-20', bis: '2027-03-29' },
	{ id: 'ooe-2026-27-pfingsten', name: 'Pfingstferien', von: '2027-05-15', bis: '2027-05-17' },
	{ id: 'ooe-2026-27-sommer', name: 'Sommerferien', von: '2027-07-10', bis: '2027-09-12' }
];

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
