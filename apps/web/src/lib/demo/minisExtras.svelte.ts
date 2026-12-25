/**
 * Dienst-Börse (Extra-Dienste) und Proben der Minis in der Testversion
 * (Rework P9f2a, Spez. §1). Die Regeln stehen in `lib/minis/extras.ts`, hier
 * kommen die Rechte des angemeldeten Kontos dazu:
 * - Leitung (wer den Plan führen darf, `darfPlanFuehren`): Extra-Dienste und
 *   Proben eintragen, ändern, absagen; Meldungen bestätigen oder ablehnen;
 *   den Stand der Proben sehen.
 * - Familien, Jugendliche, Mitglieder: nur für die eigenen Minis
 *   (`meineMiniIds`) melden, zurückziehen (nur unbestätigt) und Proben
 *   beantworten. Nie in der Leitungsansicht.
 * - Notiz und Anhang eines Extra-Dienstes sind ab Beginn + 3 Tage nicht mehr
 *   lesbar (`extraBereinigt` beim Lesen); den Anhang gibt es nur im Tab.
 *
 * Bei Erfolg kommt eine `Umkehr` (beim Eintragen/Ansetzen mit der ID) zurück,
 * sonst `null`.
 */
import { neueKennung } from '../kennung';
import { grenzen } from '../eingaben';
import { formatTag, formatUhrzeit } from '../format';
import { kannMelden } from '../minis/dienstwochen';
import type { VortagTermin } from '../minis/erinnerung';
import {
	EXTRA_GESUCHT_MAX,
	EXTRA_NOTIZ_MAX,
	besetzt,
	darfExtraMelden,
	extraBereinigt,
	extraTitel,
	meldungOffen,
	PROBE_WORT,
	probenStand,
	type ExtraArt,
	type ExtraDienst,
	type ExtraMeldung,
	type ProbeArt
} from '../minis/extras';
import { durchschnitt, vergleich, type Vorschlag } from '../minis/gerechtigkeit';
import { meineMiniIds } from './familie.svelte';
import { dienstZaehlungJetzt } from './minisAnwesenheit.svelte';
import {
	alleMinis,
	darfPlanFuehren,
	istMeinMini,
	jetztLokal,
	planZeitraeume,
	zeitraumEintragen
} from './minisAktionen.svelte';
import type { KalenderTermin } from './termine';
import {
	auchZuruecksetzen,
	demo,
	kennungenFuerKind,
	melden as glockeMelden,
	meldungenEntfernen,
	type Umkehr
} from './zustand.svelte';

export type ExtraSicht = { termin: KalenderTermin; extra: ExtraDienst; abgesagt: boolean }; // extra schon bereinigt
export type ProbeSicht = { termin: KalenderTermin; art: ProbeArt; abgesagt: boolean };

/*
 * Anhänge gibt es nur im Tab: Termin-ID → Datei und Objekt-URL. Die URL wird
 * widerrufen, sobald der Anhang ersetzt, entfernt oder der Dienst abgesagt
 * wird. Die Datei bleibt in der Umkehr-Closure; Rückgängig erzeugt eine neue
 * URL (nie eine widerrufene wieder verwenden).
 */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur im Tab, die Anzeige hängt am Zustand
const anhaenge = new Map<string, { datei: File; url: string }>();
function anhangSetzen(terminId: string, datei: File) {
	anhangEntfernen(terminId);
	anhaenge.set(terminId, { datei, url: URL.createObjectURL(datei) });
}
/** Widerruft die URL und gibt die Datei zurück (für die Umkehr). */
function anhangEntfernen(terminId: string): File | undefined {
	const a = anhaenge.get(terminId);
	if (a) URL.revokeObjectURL(a.url);
	anhaenge.delete(terminId);
	return a?.datei;
}
// Beim Zurücksetzen der Testversion: alle URLs widerrufen, Liste leeren.
auchZuruecksetzen(() => {
	for (const id of [...anhaenge.keys()]) anhangEntfernen(id);
});
/** Löschregel beim Lesen: nur solange `extraBereinigt` den Anhang noch liefert. */
export function anhangUrl(terminId: string): string | undefined {
	return extraVon(terminId)?.extra.anhang ? anhaenge.get(terminId)?.url : undefined;
}

const terminVon = (id: string) => demo.termine.find((t) => t.id === id);
const roh = (id: string) => demo.minisExtras.find((x) => x.terminId === id);
const abgesagt = (id: string) => demo.abgesagt.includes(id);

function sicht(t: KalenderTermin): ExtraSicht | undefined {
	const x = roh(t.id);
	return x && { termin: t, extra: extraBereinigt(x, t, jetztLokal()), abgesagt: abgesagt(t.id) };
}

/** Extra-Dienste, deren Beginn noch nicht vorbei ist, nach Beginn sortiert. */
export function extrasKommend(): ExtraSicht[] {
	const jetzt = jetztLokal();
	return demo.termine
		.filter((t) => t.extra && kannMelden(t, jetzt))
		.sort((a, b) => a.start.localeCompare(b.start))
		.flatMap((t) => sicht(t) ?? []);
}

export function extraVon(terminId: string): ExtraSicht | undefined {
	const t = terminVon(terminId);
	return t?.extra ? sicht(t) : undefined;
}

export function probenKommend(): ProbeSicht[] {
	const jetzt = jetztLokal();
	return demo.termine
		.filter((t) => t.probe && kannMelden(t, jetzt))
		.sort((a, b) => a.start.localeCompare(b.start))
		.map((t) => ({ termin: t, art: t.probe!, abgesagt: abgesagt(t.id) }));
}

/**
 * Mit einem eigenen Kind gemeldet (auch wenn abgesagt: dann sieht die Familie
 * „abgesagt“, Gesamt-Review I1), sonst jeder nicht abgesagte – seit dem
 * Nachtrag F5 auch besetzte („Alle Plätze sind vergeben …“). Wo sich ein
 * eigenes Kind melden darf, sagt `darfIchMelden`.
 */
export function gesuchtFuerMich(): ExtraSicht[] {
	const meine = meineMiniIds();
	return extrasKommend().filter(
		(s) => s.extra.meldungen.some((m) => meine.includes(m.miniId)) || !s.abgesagt
	);
}

export function darfIchMelden(terminId: string, miniId: string): boolean {
	const x = roh(terminId);
	const t = terminVon(terminId);
	return (
		!!x &&
		!!t &&
		!abgesagt(terminId) &&
		istMeinMini(miniId) &&
		darfExtraMelden({
			extra: x,
			termin: t,
			miniId,
			zeitraeume: planZeitraeume(),
			jetzt: jetztLokal()
		})
	);
}

export function extraMelden(terminId: string, miniId: string): Umkehr | null {
	const x = roh(terminId);
	if (!x || !darfIchMelden(terminId, miniId)) return null;
	x.meldungen.push({ miniId, bestaetigt: false });
	// Review W1: Wer nach „Geht nicht“ doch wieder kann, ist nicht mehr abgesprungen.
	const warAbgesprungen = !!x.abgesprungen?.includes(miniId);
	if (warAbgesprungen) absprungStreichen(x, miniId);
	// Nur eine noch offene Meldung wieder wegnehmen (Gesamt-Review M6); eine
	// abgelehnte bleibt, sonst könnte sich das Kind gleich neu melden (F5).
	return () => {
		x.meldungen = x.meldungen.filter((m) => m.miniId !== miniId || !meldungOffen(m));
		// Den Absprung nur zurück, wenn das Kind jetzt wirklich keine Meldung hat
		// (die Leitung kann inzwischen bestätigt haben).
		if (warAbgesprungen && !x.meldungen.some((m) => m.miniId === miniId)) abspringen(x, miniId);
	};
}

/** Eigenes Kind, Meldung noch offen (unbestätigt, nicht abgelehnt), vor Beginn. */
const offeneMeldung = (terminId: string, miniId: string) =>
	roh(terminId)?.meldungen.find((y) => y.miniId === miniId && meldungOffen(y));

/** Eigenes Kind, Meldung noch offen, vor Beginn (Prüfung vor dem Haken, Review W2). */
export function darfZurueckziehen(terminId: string, miniId: string): boolean {
	const t = terminVon(terminId);
	return (
		!!t && !!offeneMeldung(terminId, miniId) && istMeinMini(miniId) && kannMelden(t, jetztLokal())
	);
}

export function extraZurueckziehen(terminId: string, miniId: string): Umkehr | null {
	const x = roh(terminId);
	const m = offeneMeldung(terminId, miniId);
	if (!x || !m || !darfZurueckziehen(terminId, miniId)) return null;
	const vorher = { miniId: m.miniId, bestaetigt: m.bestaetigt };
	x.meldungen = x.meldungen.filter((y) => y.miniId !== miniId);
	return () => {
		x.meldungen.push(vorher);
	};
}

/** Nur Leitung: offene Meldung, Platz frei, nicht abgesagt. */
export function darfBestaetigen(terminId: string, miniId: string): boolean {
	const x = roh(terminId);
	return (
		darfPlanFuehren() &&
		!!x &&
		!!offeneMeldung(terminId, miniId) &&
		!besetzt(x) &&
		!abgesagt(terminId)
	);
}

export function extraBestaetigen(terminId: string, miniId: string): Umkehr | null {
	const m = offeneMeldung(terminId, miniId);
	if (!m || !darfBestaetigen(terminId, miniId)) return null;
	m.bestaetigt = true;
	return () => {
		m.bestaetigt = false;
	};
}

/**
 * Nachtrag F5: Die Meldung bleibt als `abgelehnt` stehen (die Familie sieht
 * „Diesmal nicht nötig, danke!“ und meldet sich nicht noch einmal).
 */
/** Nur Leitung: offene Meldung. */
export function darfAblehnen(terminId: string, miniId: string): boolean {
	return darfPlanFuehren() && !!offeneMeldung(terminId, miniId);
}

export function extraAblehnen(terminId: string, miniId: string): Umkehr | null {
	const x = roh(terminId);
	const m = offeneMeldung(terminId, miniId);
	if (!x || !m || !darfAblehnen(terminId, miniId)) return null;
	m.abgelehnt = true;
	/*
	 * Zurück nur, solange die Meldung noch Sinn ergibt (Gesamt-Review M6):
	 * nicht besetzt, nicht vorbei, nicht abgesagt; sonst bleibt sie abgelehnt.
	 */
	return () => {
		const t = terminVon(terminId);
		if (!t || besetzt(x) || abgesagt(terminId) || !kannMelden(t, jetztLokal())) return;
		const jetzt = x.meldungen.find((y) => y.miniId === miniId && y.abgelehnt);
		if (jetzt) delete jetzt.abgelehnt;
	};
}

/**
 * Nur Leitung: Vorschläge für „Gleich bestätigen“ beim Eintragen (Spez.
 * §3.3): die fixen Minis (nicht in Vorbereitung) mit den wenigsten
 * Diensten zuerst, bei Gleichstand nach Namen, die ersten fünf.
 */
export function extraVorschlaege(): Vorschlag[] {
	if (!darfPlanFuehren()) return [];
	const zaehlung = dienstZaehlungJetzt();
	const minis = alleMinis();
	const schnitt = durchschnitt(zaehlung, minis);
	return minis
		.filter((m) => !m.inVorbereitung)
		.sort(
			(a, b) =>
				(zaehlung.get(a.id) ?? 0) - (zaehlung.get(b.id) ?? 0) || a.name.localeCompare(b.name, 'de')
		)
		.slice(0, 5)
		.map((m) => {
			const dienste = zaehlung.get(m.id) ?? 0;
			return { miniId: m.id, dienste, vergleich: vergleich(dienste, schnitt) };
		});
}

export type ExtraEingabe = {
	art: ExtraArt;
	titel?: string;
	start: string;
	ort: string;
	gesucht: number;
	notiz?: string;
	anhang?: { datei: File } | { behalten: true };
	gleichBestaetigt?: string[];
};

/** Gemeinsame Prüfung für Eintragen und Ändern (Längen wie bei Terminen, `grenzen`). */
const eingabeGueltig = (e: ExtraEingabe): boolean =>
	(e.art !== 'sonstiges' || (e.titel ?? '').trim().length <= grenzen.titel) &&
	e.ort.trim().length <= grenzen.ort &&
	Number.isInteger(e.gesucht) &&
	e.gesucht >= 1 &&
	e.gesucht <= EXTRA_GESUCHT_MAX &&
	e.start > jetztLokal() &&
	e.ort.trim() !== '' &&
	(e.notiz ?? '').length <= EXTRA_NOTIZ_MAX;

const anhangDaten = (datei: File) => ({ name: datei.name, typ: datei.type, groesse: datei.size });

/**
 * Nur Leitung. Gibt die Termin-ID des neuen Extra-Dienstes zurück und die
 * Umkehr: Sie entfernt Termin, Extra und Anhang (URL wird widerrufen).
 */
export function extraEintragen(e: ExtraEingabe): { id: string; umkehr: Umkehr } | null {
	if (!darfPlanFuehren() || !eingabeGueltig(e)) return null;
	const id = neueKennung('x');
	const bekannt = alleMinis().map((m) => m.id);
	const gleich = (e.gleichBestaetigt ?? [])
		.filter((m, i, alle) => bekannt.includes(m) && alle.indexOf(m) === i)
		.slice(0, e.gesucht);
	const extra: ExtraDienst = {
		terminId: id,
		art: e.art,
		gesucht: e.gesucht,
		// Nachtrag F7: eingeteilt, bis die Familie „Passt“ oder „Geht nicht“ sagt.
		meldungen: gleich.map((miniId) => ({ miniId, bestaetigt: true, eingeteilt: true }))
	};
	const notiz = e.notiz?.trim();
	if (notiz) extra.notiz = notiz;
	if (e.anhang && 'datei' in e.anhang) {
		anhangSetzen(id, e.anhang.datei);
		extra.anhang = anhangDaten(e.anhang.datei);
	}
	const titel = extraTitel(e.art, e.titel);
	demo.termine.push({ id, start: e.start, titel, ort: e.ort.trim(), gruppe: 'minis', extra: true });
	demo.minisExtras.push(extra);
	/*
	 * Glocke an die Familie jedes eingeteilten Kindes (Eltern + eigenes Konto).
	 * Der Text nennt keinen Namen: Er steht auch auf dem Sperrbildschirm
	 * (E-P9e-6). Der Pfad öffnet den Reiter „Gesucht“ bei dieser Karte.
	 */
	for (const miniId of gleich) einteilungMelden(id, miniId, glockeText(e.art, titel, e.start));
	return {
		id,
		umkehr: () => {
			anhangEntfernen(id);
			meldungenEntfernen(glockeId(id));
			demo.termine = demo.termine.filter((t) => t.id !== id);
			demo.minisExtras = demo.minisExtras.filter((x) => x.terminId !== id);
		}
	};
}

/** Glocken-ID der Einteilung: `minis-extra:<Termin>` (alle) bzw. `…:<Mini>` (eine). */
const glockeId = (terminId: string, miniId?: string) =>
	miniId ? `minis-extra:${terminId}:${miniId}` : `minis-extra:${terminId}`;

/**
 * Glocken-Text der Einteilung. Bei „Sonstiges“ steht neutral „Extra-Dienst“
 * statt des frei getippten Titels: Darin könnte ein Name stehen, und der
 * Text erscheint auch auf dem Sperrbildschirm (Review K2, E-P9e-6).
 */
const glockeText = (art: ExtraDienst['art'], titel: string, start: string) =>
	`Eingeteilt: ${art === 'sonstiges' ? 'Extra-Dienst' : titel} am ${formatTag(start)}, ${formatUhrzeit(start)} – passt das?`;

/**
 * Glocke an Eltern + eigenes Konto des Kindes; dieselbe ID ersetzt die ältere.
 * P9f2b S8: Ziel ist die Zeile in „Bitte antworten“ auf „Meine Wochen“.
 */
function einteilungMelden(terminId: string, miniId: string, text: string) {
	// Erst entfernen: Eine geänderte Einteilung ist wieder ungelesen.
	meldungenEntfernen(glockeId(terminId, miniId));
	glockeMelden({
		id: glockeId(terminId, miniId),
		art: 'minis',
		text,
		pfad: `/minis?bereich=meine#antwort-einteilung-${terminId}-${miniId}`,
		an: kennungenFuerKind(miniId)
	});
}

/** Name des Dienstes in der Glocke: bei „Sonstiges“ neutral (Review K2). */
const glockeWas = (art: ExtraDienst['art'], titel: string) =>
	art === 'sonstiges' ? 'Extra-Dienst' : titel;

/** F4 (#146): Glocken-Text, wenn die Leitung einen Extra-Dienst verschiebt. */
const verschobenText = (art: ExtraDienst['art'], titel: string, start: string) =>
	`Verschoben: ${glockeWas(art, titel)} jetzt am ${formatTag(start)}, ${formatUhrzeit(start)}`;

/** F4: Glocken-ID für gemeldete, noch nicht bestätigte Kinder (Absagen räumt sie mit weg). */
const verschobenId = (terminId: string, miniId?: string) =>
	`minis-extra:${terminId}:verschoben${miniId ? `:${miniId}` : ''}`;

/** Noch eingeteilte Kinder (ihre Glocke ist offen) eines Extra-Dienstes. */
const nochEingeteilt = (x: ExtraDienst) =>
	x.meldungen.filter((m) => m.bestaetigt && m.eingeteilt).map((m) => m.miniId);

/** Nur Leitung. Meldungen bleiben, `gesucht` darf nicht unter die bestätigten fallen. */
export function extraAendern(terminId: string, e: ExtraEingabe): Umkehr | null {
	const t = terminVon(terminId);
	const x = roh(terminId);
	if (!darfPlanFuehren() || !t || !x || !t.extra || !eingabeGueltig(e)) return null;
	if (e.gesucht < x.meldungen.filter((m) => m.bestaetigt).length) return null;
	const terminVorher: KalenderTermin = { ...t }; // flach genug: nur Skalare werden geändert
	const extraVorher = { ...x, anhang: x.anhang && { ...x.anhang } }; // Meldungen ändert Ändern nicht
	const dateiVorher = anhaenge.get(terminId)?.datei;
	const textVorher = glockeText(x.art, t.titel, t.start);
	/*
	 * F4 (#146, Entscheidung 20.11.): Verschiebt die Leitung Tag oder Uhrzeit,
	 * bleiben Meldungen und Bestätigungen. Alle bestätigten Kinder sind wieder
	 * „eingeteilt“ und bekommen „Verschoben: … – passt das?“ mit „Passt“ /
	 * „Geht nicht“; gemeldete, noch offene bekommen einen Hinweis.
	 */
	const verschoben = e.start !== t.start && !abgesagt(terminId);
	const eingeteiltVorher = nochEingeteilt(x);
	Object.assign(t, { start: e.start, titel: extraTitel(e.art, e.titel), ort: e.ort.trim() });
	x.art = e.art;
	// Review W3: Die Glocke der noch eingeteilten Kinder nennt die neue Zeit.
	const textNeu = glockeText(x.art, t.titel, t.start);
	if (verschoben) {
		for (const m of x.meldungen) if (m.bestaetigt) m.eingeteilt = true;
		const text = `${verschobenText(x.art, t.titel, t.start)} – passt das?`;
		for (const miniId of nochEingeteilt(x)) einteilungMelden(terminId, miniId, text);
		for (const m of x.meldungen)
			if (!m.bestaetigt && !m.abgelehnt)
				glockeMelden({
					id: verschobenId(terminId, m.miniId),
					art: 'minis',
					text: verschobenText(x.art, t.titel, t.start),
					pfad: `/minis?bereich=vertretung#extra-${terminId}`,
					an: kennungenFuerKind(m.miniId)
				});
	} else if (textNeu !== textVorher)
		for (const miniId of nochEingeteilt(x)) einteilungMelden(terminId, miniId, textNeu);
	x.gesucht = e.gesucht;
	const notiz = e.notiz?.trim();
	if (notiz) x.notiz = notiz;
	else delete x.notiz;
	if (e.anhang && 'datei' in e.anhang) {
		anhangSetzen(terminId, e.anhang.datei);
		x.anhang = anhangDaten(e.anhang.datei);
	} else if (!e.anhang) {
		anhangEntfernen(terminId);
		delete x.anhang;
	}
	return () => {
		Object.assign(t, terminVorher);
		x.art = extraVorher.art;
		x.gesucht = extraVorher.gesucht;
		x.notiz = extraVorher.notiz;
		if (x.notiz === undefined) delete x.notiz;
		x.anhang = extraVorher.anhang;
		if (x.anhang === undefined) delete x.anhang;
		if (dateiVorher) anhangSetzen(terminId, dateiVorher);
		else anhangEntfernen(terminId);
		if (verschoben) {
			// F4: Wer erst durchs Verschieben eingeteilt wurde, ist es wieder nicht.
			for (const m of x.meldungen)
				if (m.eingeteilt && !eingeteiltVorher.includes(m.miniId)) {
					delete m.eingeteilt;
					meldungenEntfernen(glockeId(terminId, m.miniId));
				}
			meldungenEntfernen(verschobenId(terminId));
		}
		// Nur wer jetzt noch eingeteilt ist: Nach „Passt“ kommt keine Glocke zurück.
		if (verschoben || textNeu !== textVorher)
			for (const miniId of nochEingeteilt(x)) einteilungMelden(terminId, miniId, textVorher);
	};
}

/**
 * Nur Leitung: Der Termin bleibt sichtbar als abgesagt. Der Anhang ist dann
 * wirklich weg: URL widerrufen, Metadaten aus dem Zustand entfernt. Die
 * Umkehr stellt beides aus der gehaltenen Datei wieder her (neue URL).
 * Glocken-Meldungen zur Einteilung („passt das?“) fallen weg; die Umkehr
 * bringt sie nicht zurück (Nachtrag F7).
 */
export function extraAbsagen(terminId: string): Umkehr | null {
	const t = terminVon(terminId);
	const x = roh(terminId);
	if (!darfPlanFuehren() || !t?.extra || abgesagt(terminId)) return null;
	demo.abgesagt.push(terminId);
	meldungenEntfernen(glockeId(terminId));
	const anhangVorher = x?.anhang ? { ...x.anhang } : undefined;
	const datei = anhangEntfernen(terminId);
	if (x) delete x.anhang;
	return () => {
		demo.abgesagt = demo.abgesagt.filter((id) => id !== terminId);
		if (x && anhangVorher) x.anhang = anhangVorher;
		if (datei) anhangSetzen(terminId, datei);
	};
}

/**
 * Nur Leitung: die Absage zurücknehmen (Gesamt-Review M5, wie in
 * Kalender-Detail). Der Anhang bleibt weg, er wurde beim Absagen gelöscht.
 */
export function extraAbsageZuruecknehmen(terminId: string): Umkehr | null {
	const t = terminVon(terminId);
	if (!darfPlanFuehren() || !t?.extra || !abgesagt(terminId)) return null;
	return absageZuruecknehmen(terminId);
}

function absageZuruecknehmen(terminId: string): Umkehr {
	demo.abgesagt = demo.abgesagt.filter((id) => id !== terminId);
	return () => {
		if (!abgesagt(terminId)) demo.abgesagt.push(terminId);
	};
}

export type ProbeEingabe = {
	art: ProbeArt;
	titel: string;
	start: string;
	ende?: string;
	ort: string;
};

const probeGueltig = (e: ProbeEingabe): boolean =>
	e.titel.trim() !== '' &&
	e.titel.trim().length <= grenzen.titel &&
	e.ort.trim() !== '' &&
	e.ort.trim().length <= grenzen.ort &&
	e.start > jetztLokal() &&
	(!e.ende || e.ende > e.start);

/** Nur Leitung. Gibt die Termin-ID zurück und die Umkehr (Termin samt Antworten weg). */
export function probeAnsetzen(e: ProbeEingabe): { id: string; umkehr: Umkehr } | null {
	if (!darfPlanFuehren() || !probeGueltig(e)) return null;
	const id = neueKennung('p');
	demo.termine.push({
		id,
		start: e.start,
		...(e.ende ? { ende: e.ende } : {}),
		titel: e.titel.trim(),
		ort: e.ort.trim(),
		gruppe: 'minis',
		probe: e.art
	});
	return {
		id,
		umkehr: () => {
			demo.termine = demo.termine.filter((t) => t.id !== id);
			demo.minisProbenAntworten = demo.minisProbenAntworten.filter((a) => a.terminId !== id);
		}
	};
}

/** F4: Glocken-ID „Probe verschoben“, eine je Termin. */
const probeGlockeId = (terminId: string) => `minis-probe:${terminId}:verschoben`;

/**
 * F4 (#146): Verschiebt die Leitung Tag oder Uhrzeit, bleiben die Antworten;
 * die Familien aller Kinder, die schon geantwortet haben, bekommen eine
 * Glocke (eine je Termin, ohne Namen und ohne den frei getippten Titel) und
 * können die Antwort unter „Meine Wochen“ ändern.
 */
export function probeAendern(terminId: string, e: ProbeEingabe): Umkehr | null {
	const t = terminVon(terminId);
	if (!darfPlanFuehren() || !t?.probe || !probeGueltig(e)) return null;
	const vorher: KalenderTermin = { ...t }; // flach genug: nur Skalare werden geändert
	const verschoben = e.start !== t.start && !abgesagt(terminId);
	const glockeVorher = demo.meldungen.find((m) => m.id === probeGlockeId(terminId));
	Object.assign(t, { start: e.start, titel: e.titel.trim(), ort: e.ort.trim(), probe: e.art });
	if (e.ende) t.ende = e.ende;
	else delete t.ende;
	if (verschoben)
		glockeMelden({
			id: probeGlockeId(terminId),
			art: 'minis',
			text: `Verschoben: ${PROBE_WORT[e.art]} jetzt am ${formatTag(t.start)}, ${formatUhrzeit(t.start)} – passt das noch?`,
			pfad: '/minis?bereich=meine',
			an: demo.minisProbenAntworten
				.filter((a) => a.terminId === terminId)
				.flatMap((a) => kennungenFuerKind(a.miniId))
		});
	return () => {
		Object.assign(t, vorher);
		if (vorher.ende === undefined) delete t.ende;
		if (!verschoben) return;
		meldungenEntfernen(probeGlockeId(terminId));
		if (glockeVorher) demo.meldungen = [...demo.meldungen, glockeVorher];
	};
}

export function probeAbsagen(terminId: string): Umkehr | null {
	const t = terminVon(terminId);
	if (!darfPlanFuehren() || !t?.probe || abgesagt(terminId)) return null;
	demo.abgesagt.push(terminId);
	// F4: Ein „verschoben“ passt zu einer abgesagten Probe nicht mehr.
	meldungenEntfernen(probeGlockeId(terminId));
	return () => {
		demo.abgesagt = demo.abgesagt.filter((id) => id !== terminId);
	};
}

/** Nur Leitung: die Absage einer Probe oder Mini-Stunde zurücknehmen (Gesamt-Review M5). */
export function probeAbsageZuruecknehmen(terminId: string): Umkehr | null {
	const t = terminVon(terminId);
	if (!darfPlanFuehren() || !t?.probe || !abgesagt(terminId)) return null;
	return absageZuruecknehmen(terminId);
}

/** Die Antwort eines eigenen Kindes (die Leitung sieht alle); sonst `undefined`. */
export function probeAntwort(terminId: string, miniId: string): boolean | undefined {
	if (!istMeinMini(miniId) && !darfPlanFuehren()) return undefined;
	return demo.minisProbenAntworten.find((a) => a.terminId === terminId && a.miniId === miniId)
		?.kommt;
}

export function probeBeantworten(terminId: string, miniId: string, kommt: boolean): Umkehr | null {
	const t = terminVon(terminId);
	if (!t?.probe || abgesagt(terminId) || !istMeinMini(miniId) || !kannMelden(t, jetztLokal()))
		return null;
	const vorige = demo.minisProbenAntworten.find(
		(a) => a.terminId === terminId && a.miniId === miniId
	);
	const vorher = vorige?.kommt;
	if (vorige) vorige.kommt = kommt;
	else demo.minisProbenAntworten.push({ terminId, miniId, kommt });
	return () => {
		if (vorher === undefined)
			demo.minisProbenAntworten = demo.minisProbenAntworten.filter(
				(a) => !(a.terminId === terminId && a.miniId === miniId)
			);
		else {
			const a = demo.minisProbenAntworten.find(
				(y) => y.terminId === terminId && y.miniId === miniId
			);
			if (a) a.kommt = vorher;
		}
	};
}

/** Nur Leitung. */
export function probenStandFuer(
	terminId: string
): { kommen: string[]; nicht: string[]; offen: string[] } | undefined {
	if (!darfPlanFuehren() || !terminVon(terminId)?.probe) return undefined;
	return probenStand(
		terminId,
		alleMinis().map((m) => m.id),
		demo.minisProbenAntworten
	);
}

/**
 * F3 (#146): Termine außerhalb des Plans, zu denen ein eigenes Kind kommt:
 * Extra-Dienste mit bestätigter Meldung, Proben und Mini-Stunden mit
 * „Kommt“; abgesagte nicht. Ohne Namen: bei „Sonstiges“ und bei Proben
 * nicht der frei getippte Titel (Review K2, E-P9e-6).
 */
export function meineVortagTermine(miniIds: readonly string[] = meineMiniIds()): VortagTermin[] {
	return demo.termine.flatMap((t): VortagTermin[] => {
		if (abgesagt(t.id)) return [];
		const ort = t.ort;
		if (t.extra) {
			const x = roh(t.id);
			if (!x?.meldungen.some((m) => m.bestaetigt && miniIds.includes(m.miniId))) return [];
			const was = x.art === 'sonstiges' ? 'Extra-Dienst' : `Extra-Dienst · ${t.titel}`;
			return [{ id: t.id, start: t.start, was, ort }];
		}
		if (t.probe) {
			const kommt = demo.minisProbenAntworten.some(
				(a) => a.terminId === t.id && a.kommt && miniIds.includes(a.miniId)
			);
			return kommt ? [{ id: t.id, start: t.start, was: PROBE_WORT[t.probe], ort }] : [];
		}
		return [];
	});
}

/** Nur Leitung: offene (unbestätigt, nicht abgelehnt) Meldungen bei kommenden, nicht abgesagten Extra-Diensten. */
export function offeneExtraMeldungen(): {
	termin: KalenderTermin;
	extra: ExtraDienst;
	miniId: string;
}[] {
	if (!darfPlanFuehren()) return [];
	return extrasKommend()
		.filter((s) => !s.abgesagt)
		.flatMap((s) =>
			s.extra.meldungen
				.filter(meldungOffen)
				.map((m) => ({ termin: s.termin, extra: s.extra, miniId: m.miniId }))
		);
}

/*
 * Nachtrag 20.11. (Spez. §8): Einteilung (F7) und Absprung (F2). Wer nach
 * einer Bestätigung doch nicht kann, steht in `abgesprungen`; die Leitung
 * sieht es in „Bitte erledigen“ („Elias kann doch nicht“), bis sie
 * „Verstanden“ sagt.
 */

/** Ein Kind in `abgesprungen` eintragen (ohne Doppelte). */
function abspringen(x: ExtraDienst, miniId: string) {
	if (!x.abgesprungen?.includes(miniId)) x.abgesprungen = [...(x.abgesprungen ?? []), miniId];
}

/** Ein Kind aus `abgesprungen` nehmen; eine leere Liste fällt weg. */
function absprungStreichen(x: ExtraDienst, miniId: string) {
	x.abgesprungen = (x.abgesprungen ?? []).filter((id) => id !== miniId);
	if (x.abgesprungen.length === 0) delete x.abgesprungen;
}

/**
 * Umkehr eines Absprungs: Meldung und Liste nur zurück, wenn der Platz nicht
 * inzwischen besetzt ist und das Kind dort keine Meldung hat; sonst bleibt
 * alles, wie es ist (die Leitung sieht den Absprung weiter).
 */
function absprungZurueck(x: ExtraDienst, vorher: ExtraMeldung) {
	if (besetzt(x) || x.meldungen.some((m) => m.miniId === vorher.miniId)) return;
	x.meldungen.push(vorher);
	absprungStreichen(x, vorher.miniId);
}

/** Bestätigte Meldung des Kindes: entfernen, Absprung eintragen, Glocke weg. */
function bestaetigungAufheben(x: ExtraDienst, miniId: string): ExtraMeldung | undefined {
	const m = x.meldungen.find((y) => y.miniId === miniId && y.bestaetigt);
	if (!m) return undefined;
	const vorher: ExtraMeldung = { ...m };
	x.meldungen = x.meldungen.filter((y) => y !== m);
	abspringen(x, miniId);
	meldungenEntfernen(glockeId(x.terminId, miniId));
	return vorher;
}

/**
 * Kommende, nicht abgesagte Extra-Dienste, bei denen das Kind bestätigt ist
 * und deren Tag in [von, bis] liegt. Nur für ein eigenes Kind oder die Leitung.
 */
export function bestaetigteExtrasIm(kindId: string, von: string, bis: string): ExtraSicht[] {
	if (!istMeinMini(kindId) && !darfPlanFuehren()) return [];
	return extrasKommend().filter((s) => {
		const tag = s.termin.start.slice(0, 10);
		return (
			!s.abgesagt &&
			tag >= von &&
			tag <= bis &&
			s.extra.meldungen.some((m) => m.miniId === kindId && m.bestaetigt)
		);
	});
}

/**
 * Zeitraum „kann nicht“ eintragen (`zeitraumEintragen`) und dabei die
 * Bestätigungen des Kindes in Extra-Diensten an diesen Tagen aufheben (F2):
 * Der Platz wird wieder frei, die Leitung bekommt „kann doch nicht“. Eine
 * gemeinsame Umkehr nimmt den Zeitraum zurück und stellt die Bestätigungen
 * wieder her, wo der Platz noch frei ist.
 */
export function zeitraumMitExtras(
	kindId: string,
	von: string,
	bis: string,
	ausAbfrage?: string
): Umkehr | null {
	const betroffen = bestaetigteExtrasIm(kindId, von, bis).map((s) => s.termin.id);
	const zeitraum = zeitraumEintragen(kindId, von, bis, ausAbfrage);
	if (!zeitraum) return null;
	const zurueck = betroffen.flatMap((id) => {
		const x = roh(id);
		const vorher = x && bestaetigungAufheben(x, kindId);
		return x && vorher ? [{ x, vorher }] : [];
	});
	return () => {
		zeitraum();
		for (const { x, vorher } of zurueck) absprungZurueck(x, vorher);
	};
}

/**
 * P9f2b §3.3: Extra-Folgen eines bestätigten Abschieds. Offene Meldungen ab
 * `ab` fallen weg, bestätigte werden zu „doch nicht“ (`abgesprungen`), damit
 * die Leitung in „Bitte erledigen“ Ersatz sucht. Nur aus minisAbschied
 * gerufen (die Rechte prüft der Aufrufer). Die Umkehr stellt beides wieder
 * her, solange das Kind dort inzwischen keine neue Meldung hat.
 */
export function extrasNachAbschied(miniId: string, ab: string): Umkehr {
	const umkehren: (() => void)[] = [];
	for (const x of demo.minisExtras) {
		const t = terminVon(x.terminId);
		if (!t || t.start.slice(0, 10) < ab) continue;
		const terminId = x.terminId;
		const dienst = () => demo.minisExtras.find((y) => y.terminId === terminId);
		const offen = x.meldungen.find((m) => m.miniId === miniId && meldungOffen(m));
		if (offen) {
			const weg = { ...offen };
			x.meldungen = x.meldungen.filter((m) => m !== offen);
			umkehren.push(() => {
				const y = dienst();
				if (y && !y.meldungen.some((m) => m.miniId === miniId)) y.meldungen.push(weg);
			});
		}
		const abgesprungenVorher = x.abgesprungen ? [...x.abgesprungen] : undefined;
		const vorher = bestaetigungAufheben(x, miniId);
		if (vorher)
			umkehren.push(() => {
				const y = dienst();
				if (!y || y.meldungen.some((m) => m.miniId === miniId)) return;
				y.meldungen.push(vorher);
				if (abgesprungenVorher) y.abgesprungen = abgesprungenVorher;
				else delete y.abgesprungen;
			});
	}
	return () => umkehren.reverse().forEach((f) => f());
}

/** Eingeteilte Meldung eines eigenen Kindes vor Beginn, nicht abgesagt. */
function eingeteilteMeldung(terminId: string, miniId: string) {
	const x = roh(terminId);
	const t = terminVon(terminId);
	const m = x?.meldungen.find((y) => y.miniId === miniId && y.bestaetigt && y.eingeteilt);
	if (!x || !t || !m || !istMeinMini(miniId) || abgesagt(terminId) || !kannMelden(t, jetztLokal()))
		return undefined;
	return { x, m };
}

/** F7: Darf das eigene Kind „Passt“/„Geht nicht“ sagen? (noch eingeteilt, vor Beginn) */
export function darfPassen(terminId: string, miniId: string): boolean {
	return !!eingeteilteMeldung(terminId, miniId);
}

/** F7 „Passt“: Das eingeteilte Kind ist ganz normal dabei; die Glocke ist erledigt. */
export function extraPasst(terminId: string, miniId: string): Umkehr | null {
	const g = eingeteilteMeldung(terminId, miniId);
	if (!g) return null;
	delete g.m.eingeteilt;
	meldungenEntfernen(glockeId(terminId, miniId));
	return () => {
		const m = g.x.meldungen.find((y) => y.miniId === miniId && y.bestaetigt);
		if (m) m.eingeteilt = true;
	};
}

/**
 * F7 „Geht nicht“: nur für ein noch eingeteiltes Kind (sonst ist der Weg
 * der Zeitraum „kann nicht“, F2). Der Platz wird wieder frei, die Leitung
 * sieht „kann doch nicht“.
 */
export function extraGehtNicht(terminId: string, miniId: string): Umkehr | null {
	const g = eingeteilteMeldung(terminId, miniId);
	if (!g) return null;
	const vorher = bestaetigungAufheben(g.x, miniId)!;
	return () => absprungZurueck(g.x, vorher);
}

/** Nur Leitung: Absprünge bei kommenden, nicht abgesagten Extra-Diensten. */
export function offeneExtraAbsprunge(): {
	termin: KalenderTermin;
	extra: ExtraDienst;
	miniId: string;
}[] {
	if (!darfPlanFuehren()) return [];
	return extrasKommend()
		.filter((s) => !s.abgesagt)
		.flatMap((s) =>
			(s.extra.abgesprungen ?? []).map((miniId) => ({ termin: s.termin, extra: s.extra, miniId }))
		);
}

/** Nur Leitung, „Verstanden“: Der Absprung verschwindet aus „Bitte erledigen“. */
export function darfAbsprungQuittieren(terminId: string, miniId: string): boolean {
	return darfPlanFuehren() && !!roh(terminId)?.abgesprungen?.includes(miniId);
}

export function extraAbsprungQuittieren(terminId: string, miniId: string): Umkehr | null {
	const x = roh(terminId);
	if (!x || !darfAbsprungQuittieren(terminId, miniId)) return null;
	absprungStreichen(x, miniId);
	/*
	 * Review K1: Ist das Kind inzwischen wieder dabei (Meldung offen oder
	 * bestätigt, z. B. weil die Familie ihren Zeitraum zurückgenommen hat),
	 * gibt es keinen Absprung, den die Umkehr zurückbringen müsste.
	 */
	return () => {
		if (!x.meldungen.some((m) => m.miniId === miniId && !m.abgelehnt)) abspringen(x, miniId);
	};
}
