/*
 * Lager-Organisation ändern (Block E2, 19.12.2026). Sehen darf die
 * Jungschar-Leitung, ändern nur mit dem Recht „planen“ (wie das
 * Lagerprogramm; für die Kassa gibt es kein eigenes Recht). Jede Änderung
 * gibt eine Umkehr zurück (Rückgängig: der Stand davor). Keine Kinderdaten,
 * darum kein Protokoll; die Kassa bleibt nachvollziehbar, weil Buchungen
 * nie gelöscht, sondern storniert werden.
 */
import { kuechenZahlen } from '../kueche';
import { aktionVon } from './aktionenJetzt.svelte';
import { anmeldungen } from './anmeldungen';
import {
	ABTEILUNGEN,
	PROGRAMM_ABTEILUNG,
	TODO_VORLAGE,
	datumPlus,
	einkaufsliste,
	mengeText,
	naechsteBelegNr,
	type Abteilung,
	type Buchung,
	type Dienst,
	type Essen,
	type KassaKategorie,
	kassaKategorienFehler,
	kassaWaehlbar,
	packKategorienFehler,
	type KuecheZahlen,
	type Kleingruppe,
	type Lagerorga,
	type Todo
} from './lagerorga';
import { lagerMaterial, tagKurz, type Lagerplan } from './lagerplan';
import {
	darfLagerPlanen,
	darfLagerSehen,
	lagerLeitung,
	lagerSammlung
} from './lagerplanAktionen.svelte';
import { aktuelleKiste } from './materialkiste.svelte';
import { materialStatus } from './materialkiste';
import { geraet } from '../testraum/art';
import { zuruecknehmen } from '../testraum/verschmelzen';
import { lagerKueche } from '../echt/lager.svelte';
import { kontoVerwaltet } from '../echt/offen.svelte';
import { melden } from '../meldung.svelte';
import { anmeldelisteMitApp } from './aktionAnmeldungen.svelte';
import { demo, type Umkehr } from './zustand.svelte';

export { darfLagerPlanen as darfOrgaAendern, darfLagerSehen as darfOrgaSehen };
/** Im echten Konto führt die Kassa nur die Verwaltung (Entscheidung 0036), der Server prüft es. */
export const darfKassaFuehren = (): boolean =>
	darfLagerPlanen() && (!geraet.echt || kontoVerwaltet());

const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const kurz = (t: string, max: number) => t.replace(/\s+/g, ' ').trim().slice(0, max);
const istDatum = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));

export const MAX = {
	posten: 200,
	todos: 300,
	gruppen: 12,
	dienste: 10,
	buchungen: 5000,
	text: 80
} as const;

/** Der Server nimmt je Lager höchstens 64 000 Zeichen an. */
const ZEICHEN_HOECHSTENS = 60_000;

function neueKennung(praefix: string, liste: { id: string }[]): string {
	// Zufällig: Legen zwei Leute gleichzeitig etwas an, darf nicht beides gleich heißen.
	for (;;) {
		const id = `${praefix}-${crypto.randomUUID().slice(0, 8)}`;
		if (!liste.some((x) => x.id === id)) return id;
	}
}

/**
 * Ändern mit Rechteprüfung: `fn` ändert die Organisation, `false` heißt
 * „nichts geändert“. Rückgängig setzt den Stand davor zurück.
 */
function aendern(aktionId: string, fn: (o: Lagerorga) => boolean | void): Umkehr | null {
	const o = demo.lagerorga[aktionId];
	if (!o || !darfLagerPlanen()) return null;
	const vorher = kopie(o);
	if (fn(o) === false) return null;
	if (JSON.stringify(o).length > ZEICHEN_HOECHSTENS) {
		demo.lagerorga[aktionId] = vorher;
		melden('Die Lager-Organisation ist voll. Lösch zuerst etwas, das ihr nicht mehr braucht.');
		return null;
	}
	// Nur die eigene Änderung zurücknehmen, nicht was andere inzwischen eingetragen haben.
	const nachher = kopie(o);
	return () => {
		const jetzt = demo.lagerorga[aktionId];
		if (jetzt) demo.lagerorga[aktionId] = zuruecknehmen(vorher, nachher, kopie(jetzt));
	};
}

// ---------- Lesen ----------

/** Allergene und Ernährung der Angemeldeten, nur als Zahlen (Küchenübersicht). `null`: unbekannt. */
export function kuecheZahlen(aktionId: string): KuecheZahlen | null {
	if (geraet.echt) {
		const s = lagerKueche(aktionId);
		if (s.stand !== 'ok') return null;
		const { allergene, ernaehrung, ohneAngabe, hinweise } = s.daten;
		const { vegetarisch, vegan, offen } = ernaehrung;
		return { allergene, vegetarisch, vegan, offen, ohneAngabe, hinweise };
	}
	const aktion = aktionVon(aktionId);
	if (!aktion) return { allergene: {}, vegetarisch: 0, vegan: 0 };
	const z = kuechenZahlen(anmeldelisteMitApp(aktion, anmeldungen[aktionId] ?? []));
	return {
		allergene: z.allergene,
		vegetarisch: z.ernaehrung.vegetarisch,
		vegan: z.ernaehrung.vegan,
		ohneAngabe: z.ohneAngabe
	};
}

/** Kinder (ohne Warteliste) für die Mengen. `null`: unbekannt, nie als 0 rechnen. */
export function kinderZahl(aktionId: string): number | null {
	if (geraet.echt) {
		const s = lagerKueche(aktionId);
		return s.stand === 'ok' ? s.daten.gesamt : null;
	}
	const aktion = aktionVon(aktionId);
	if (!aktion) return 0;
	return anmeldelisteMitApp(aktion, anmeldungen[aktionId] ?? []).filter(
		(a) => a.status !== 'warteliste'
	).length;
}

/** Eine Zeile der Einkaufsliste, wie Reiter und Druck sie zeigen. */
export type EinkaufsPosten = {
	schluessel: string;
	name: string;
	menge?: string;
	fuer?: string;
	abteilung: string;
	/** ID eines eigenen Postens (zum Entfernen). */
	extra?: string;
};

/**
 * Einkauf für die Lagertage `von`…`bis`: Zutaten aus dem Essensplan, eigene
 * Posten und was laut Materialkiste fürs Programm noch fehlt. Ohne Kinderzahl
 * fehlen die Zutaten ganz: Wer das anzeigt, sagt es dazu (`mengenBekannt`).
 */
export function einkaufPosten(
	aktionId: string,
	orga: Lagerorga,
	plan: Lagerplan | null,
	von = 0,
	bis = Number.MAX_SAFE_INTEGER
): EinkaufsPosten[] {
	const letzter = Math.min(bis, Math.max(0, (plan?.tage.length ?? 1) - 1));
	const kinder = kinderZahl(aktionId);
	const kueche = kuecheZahlen(aktionId);
	const essen: EinkaufsPosten[] =
		plan && kueche && kinder !== null
			? einkaufsliste(orga, demo.rezepte, plan, kueche, kinder + orga.leitung, von, letzter).map(
					(z) => ({
						schluessel: z.schluessel,
						name: z.name,
						menge: mengeText(z.menge, z.einheit),
						fuer: z.gerichte.join(', '),
						abteilung: z.abteilung
					})
				)
			: [];
	const extra = orga.einkaufExtra.map((x) => ({
		schluessel: `extra:${x.id}`,
		name: x.text,
		abteilung: x.abteilung as string,
		extra: x.id
	}));
	const kiste = aktuelleKiste();
	const programm =
		plan && kiste
			? lagerMaterial(plan, lagerSammlung())
					.filter((m) => materialStatus(m.text, kiste).art === 'fehlt')
					.filter((m) => m.quellen.some((q) => q.tag >= von && q.tag <= letzter))
					.map((m) => ({
						schluessel: `programm:${m.text}`,
						name: m.text,
						fuer: m.quellen
							.map((q) => tagKurz(plan.tage[q.tag].datum))
							.filter((t, i, a) => a.indexOf(t) === i)
							.join(', '),
						abteilung: PROGRAMM_ABTEILUNG
					}))
			: [];
	return [...essen, ...extra, ...programm];
}

export const mengenBekannt = (aktionId: string): boolean => kinderZahl(aktionId) !== null;

/** Nach Abteilung im Geschäft, Programm-Material zuletzt; leere fallen weg. */
export function einkaufGruppen(posten: EinkaufsPosten[]) {
	return [...ABTEILUNGEN, PROGRAMM_ABTEILUNG]
		.map((a) => ({ a, zeilen: posten.filter((z) => z.abteilung === a) }))
		.filter((g) => g.zeilen.length > 0);
}

// ---------- Essen ----------

export function leitungSetzen(aktionId: string, n: number): Umkehr | null {
	const zahl = Math.max(0, Math.min(99, Math.round(Number(n) || 0)));
	return aendern(aktionId, (o) => {
		if (o.leitung === zahl) return false;
		o.leitung = zahl;
	});
}

export function essenSetzen(aktionId: string, schluessel: string, essen: Essen): Umkehr | null {
	return aendern(aktionId, (o) => {
		// Wählbar: Rezepte der Sammlung, archivierte nur, wenn sie dort schon stehen.
		const vorher = o.essen[schluessel];
		const da = (id?: string) =>
			!!id &&
			demo.rezepte.some(
				(r) =>
					r.id === id && (!r.archiviert || id === vorher?.gericht || id === vorher?.alternative)
			);
		const gericht = da(essen.gericht) ? essen.gericht : undefined;
		const alternative =
			gericht && da(essen.alternative) && essen.alternative !== gericht
				? essen.alternative
				: undefined;
		if (!gericht) delete o.essen[schluessel];
		else o.essen[schluessel] = { gericht, ...(alternative ? { alternative } : {}) };
	});
}

// ---------- Einkauf ----------

export function einkaufHaken(aktionId: string, schluessel: string, an: boolean): Umkehr | null {
	return aendern(aktionId, (o) => {
		const hat = o.eingekauft.includes(schluessel);
		if (hat === an) return false;
		o.eingekauft = an
			? [...o.eingekauft, schluessel]
			: o.eingekauft.filter((k) => k !== schluessel);
	});
}

export function einkaufExtraDazu(
	aktionId: string,
	text: string,
	abteilung: Abteilung
): Umkehr | null {
	const t = kurz(text, MAX.text);
	if (!t) return null;
	return aendern(aktionId, (o) => {
		if (o.einkaufExtra.length >= MAX.posten) return false;
		o.einkaufExtra.push({ id: neueKennung('x', o.einkaufExtra), text: t, abteilung });
	});
}

export function einkaufExtraWeg(aktionId: string, id: string): Umkehr | null {
	return aendern(aktionId, (o) => {
		if (!o.einkaufExtra.some((x) => x.id === id)) return false;
		o.einkaufExtra = o.einkaufExtra.filter((x) => x.id !== id);
		o.eingekauft = o.eingekauft.filter((k) => k !== `extra:${id}`);
	});
}

/** Wie viele im Lager mitessen: Kinder ohne Warteliste und Leitung. 0: nicht bekannt. */
export function lagerPortionen(aktionId: string): number {
	const o = demo.lagerorga[aktionId];
	const kinder = kinderZahl(aktionId);
	return o && kinder !== null ? kinder + o.leitung : 0;
}

/**
 * Zutaten eines Rezepts für N Personen als eigene Posten auf die Einkaufsliste
 * (Block E2c, „Auf Lager-Einkauf“), etwa für ein Fest im Lager. Eine
 * Änderung, ein Rückgängig. Menge 0 (nach Bedarf) bleibt weg. `anzahl` sagt,
 * wie viele Posten dazukamen (die Liste hat höchstens `MAX.posten`).
 */
export function einkaufRezeptDazu(
	aktionId: string,
	rezeptId: string,
	personen: number
): { umkehr: Umkehr; anzahl: number } | null {
	const r = demo.rezepte.find((x) => x.id === rezeptId);
	const n = Math.max(1, Math.min(500, Math.round(Number(personen) || 0)));
	if (!r) return null;
	let anzahl = 0;
	const umkehr = aendern(aktionId, (o) => {
		for (const z of r.zutaten) {
			if (!(z.menge > 0) || o.einkaufExtra.length >= MAX.posten) continue;
			const text = kurz(`${mengeText(z.menge * n, z.einheit)} ${z.name} (${r.name})`, MAX.text);
			o.einkaufExtra.push({ id: neueKennung('x', o.einkaufExtra), text, abteilung: z.abteilung });
			anzahl++;
		}
		if (anzahl === 0) return false;
	});
	return umkehr ? { umkehr, anzahl } : null;
}

/** Alle Haken im Einkauf entfernen (neue Einkaufsfahrt). */
export function einkaufNeu(aktionId: string): Umkehr | null {
	return aendern(aktionId, (o) => {
		if (o.eingekauft.length === 0) return false;
		o.eingekauft = [];
	});
}

// ---------- Packliste ----------

export type PackListe = 'kinder' | 'team';
const packFeld = (l: PackListe) => (l === 'kinder' ? 'packKinder' : 'packTeam');

export function packDazu(
	aktionId: string,
	liste: PackListe,
	text: string,
	kategorie: string
): Umkehr | null {
	const t = kurz(text, MAX.text);
	if (!t) return null;
	return aendern(aktionId, (o) => {
		const l = o[packFeld(liste)];
		if (l.length >= MAX.posten) return false;
		l.push({ id: neueKennung(liste === 'kinder' ? 'k' : 't', l), text: t, kategorie });
	});
}

/**
 * Reihenfolge innerhalb einer Kategorie (Ziehgriff): Die Posten mit den
 * genannten IDs nehmen ihre bisherigen Plätze in der Liste in neuer
 * Reihenfolge ein; alle anderen Posten bleiben, wo sie sind.
 */
export function packOrdnen(aktionId: string, liste: PackListe, ids: string[]): Umkehr | null {
	return aendern(aktionId, (o) => {
		const f = packFeld(liste);
		const l = o[f];
		const plaetze = l.flatMap((p, i) => (ids.includes(p.id) ? [i] : []));
		if (plaetze.length !== ids.length || ids.some((id, j) => ids.indexOf(id) !== j)) return false;
		const neu = ids.map((id) => l.find((p) => p.id === id)!);
		if (plaetze.every((pl, j) => l[pl].id === ids[j])) return false;
		const kopie = [...l];
		plaetze.forEach((pl, j) => (kopie[pl] = neu[j]));
		o[f] = kopie;
	});
}

export function packWeg(aktionId: string, liste: PackListe, id: string): Umkehr | null {
	return aendern(aktionId, (o) => {
		const f = packFeld(liste);
		if (!o[f].some((p) => p.id === id)) return false;
		o[f] = o[f].filter((p) => p.id !== id);
		o.gepackt = o.gepackt.filter((k) => k !== id);
	});
}

export function packHaken(aktionId: string, schluessel: string, an: boolean): Umkehr | null {
	return aendern(aktionId, (o) => {
		const hat = o.gepackt.includes(schluessel);
		if (hat === an) return false;
		o.gepackt = an ? [...o.gepackt, schluessel] : o.gepackt.filter((k) => k !== schluessel);
	});
}

// ---------- To-dos ----------

export function todoSpeichern(
	aktionId: string,
	t: Omit<Todo, 'id' | 'erledigt'> & { id?: string }
): Umkehr | null {
	const text = kurz(t.text, 120);
	if (!text || !istDatum(t.faellig)) return null;
	return aendern(aktionId, (o) => {
		const alt = o.todos.find((x) => x.id === t.id);
		const wer = t.wer && lagerLeitung().some((p) => p.id === t.wer) ? t.wer : undefined;
		if (alt) {
			alt.text = text;
			alt.faellig = t.faellig;
			if (wer) alt.wer = wer;
			else delete alt.wer;
		} else {
			if (o.todos.length >= MAX.todos) return false;
			o.todos.push({
				id: neueKennung('todo', o.todos),
				text,
				faellig: t.faellig,
				erledigt: false,
				...(wer ? { wer } : {})
			});
		}
	});
}

export function todoHaken(aktionId: string, id: string, erledigt: boolean): Umkehr | null {
	return aendern(aktionId, (o) => {
		const t = o.todos.find((x) => x.id === id);
		if (!t || t.erledigt === erledigt) return false;
		t.erledigt = erledigt;
	});
}

export function todoWeg(aktionId: string, id: string): Umkehr | null {
	return aendern(aktionId, (o) => {
		if (!o.todos.some((x) => x.id === id)) return false;
		o.todos = o.todos.filter((x) => x.id !== id);
	});
}

/** Vorlage übernehmen: fehlende Aufgaben mit Fälligkeit relativ zum Lagerbeginn. */
export function todosAusVorlage(aktionId: string, beginn: string): Umkehr | null {
	if (!istDatum(beginn)) return null;
	return aendern(aktionId, (o) => {
		const neu = TODO_VORLAGE.filter((v) => !o.todos.some((t) => t.text === v.text));
		if (neu.length === 0) return false;
		for (const v of neu) {
			if (o.todos.length >= MAX.todos) break;
			o.todos.push({
				id: neueKennung('todo', o.todos),
				text: v.text,
				faellig: datumPlus(beginn, -7 * v.wochen),
				erledigt: false
			});
		}
	});
}

// ---------- Dienste ----------

function sauberListe<T extends { id: string; name: string }>(
	liste: T[],
	max: number,
	praefix: string
): T[] {
	const fertig: T[] = [];
	for (const x of liste.slice(0, max)) {
		const name = kurz(x.name, 30);
		if (!name || fertig.some((f) => f.name.toLowerCase() === name.toLowerCase())) continue;
		const id =
			x.id && !fertig.some((f) => f.id === x.id)
				? x.id
				: neueKennung(praefix, [...liste, ...fertig]);
		fertig.push({ ...x, id, name });
	}
	return fertig;
}

export function kleingruppenSetzen(aktionId: string, gruppen: Kleingruppe[]): Umkehr | null {
	return aendern(aktionId, (o) => {
		o.kleingruppen = sauberListe(gruppen, MAX.gruppen, 'kg');
		const ids = o.kleingruppen.map((g) => g.id);
		for (const [k, g] of Object.entries(o.kinderTausch))
			if (!ids.includes(g)) delete o.kinderTausch[k];
	});
}

export function kinderdiensteSetzen(aktionId: string, dienste: Dienst[]): Umkehr | null {
	return aendern(aktionId, (o) => {
		o.kinderdienste = sauberListe(dienste, MAX.dienste, 'd');
		const ids = o.kinderdienste.map((d) => d.id);
		for (const k of Object.keys(o.kinderTausch))
			if (!ids.includes(k.split('|')[1])) delete o.kinderTausch[k];
	});
}

/** Dienst von Hand einer Kleingruppe geben; `null` nimmt den Tausch zurück (wieder reihum). */
export function kinderdienstTauschen(
	aktionId: string,
	schluessel: string,
	gruppe: string | null
): Umkehr | null {
	return aendern(aktionId, (o) => {
		if (gruppe === null) {
			if (!(schluessel in o.kinderTausch)) return false;
			delete o.kinderTausch[schluessel];
		} else {
			if (!o.kleingruppen.some((g) => g.id === gruppe)) return false;
			o.kinderTausch[schluessel] = gruppe;
		}
	});
}

export function leitungsdienstSetzen(
	aktionId: string,
	schluessel: string,
	personen: string[]
): Umkehr | null {
	return aendern(aktionId, (o) => {
		const leute = personen.filter(
			(id, i) => personen.indexOf(id) === i && lagerLeitung().some((p) => p.id === id)
		);
		if (leute.length) o.leitungEinteilung[schluessel] = leute;
		else delete o.leitungEinteilung[schluessel];
	});
}

// ---------- Kassa ----------

export function budgetSetzen(
	aktionId: string,
	kategorie: string,
	cent: number | null
): Umkehr | null {
	if (!darfKassaFuehren()) return null;
	return aendern(aktionId, (o) => {
		const k = o.kassaKategorien.find((x) => x.id === kategorie);
		if (cent !== null && cent > 0 && (!k || k.aus || k.art !== 'ausgabe')) return false;
		if (cent === null || cent <= 0) {
			if (!(kategorie in o.budget)) return false;
			delete o.budget[kategorie];
		} else o.budget[kategorie] = Math.round(cent);
	});
}

/** Neue Buchung; Betrag positiv in Cent, `einnahme` gibt das Vorzeichen. Gibt die Belegnummer mit. */
export function buchen(
	aktionId: string,
	b: { datum: string; text: string; cent: number; einnahme: boolean; kategorie: string }
): { nr: number; umkehr: Umkehr } | null {
	const text = kurz(b.text, MAX.text);
	if (!darfKassaFuehren() || !text || !istDatum(b.datum) || !(b.cent > 0)) return null;
	let nr = 0;
	const umkehr = aendern(aktionId, (o) => {
		if (o.buchungen.length >= MAX.buchungen) return false;
		const art = b.einnahme ? 'einnahme' : 'ausgabe';
		if (!kassaWaehlbar(o.kassaKategorien, art).some((k) => k.id === b.kategorie)) return false;
		nr = naechsteBelegNr(o.buchungen);
		o.buchungen.push({
			nr,
			datum: b.datum,
			text,
			cent: (b.einnahme ? 1 : -1) * Math.round(b.cent),
			kategorie: b.kategorie
		});
	});
	return umkehr ? { nr, umkehr } : null;
}

/** Storno: Gegenbuchung mit eigener Belegnummer, das Original bleibt sichtbar. */
export function stornieren(aktionId: string, nr: number, datum: string): Umkehr | null {
	if (!darfKassaFuehren() || !istDatum(datum)) return null;
	return aendern(aktionId, (o) => {
		const b = o.buchungen.find((x) => x.nr === nr);
		if (!b || b.stornoVon || b.storniertDurch) return false;
		const neu: Buchung = {
			nr: naechsteBelegNr(o.buchungen),
			datum,
			text: `Storno von Beleg ${b.nr}: ${b.text}`.slice(0, MAX.text + 20),
			cent: -b.cent,
			kategorie: b.kategorie,
			stornoVon: b.nr
		};
		b.storniertDurch = neu.nr;
		o.buchungen.push(neu);
	});
}

// ---------- Kategorien je Lager (20.12.) ----------

/**
 * Speichert die ganze Kategorienliste der Kassa aus dem Dialog: Namen,
 * Reihenfolge, neue, ausgeblendete. Kategorien mit Buchungen dürfen nur
 * ausgeblendet werden. Budget für ausgeblendete, gelöschte oder Einnahme-
 * Kategorien fällt weg.
 */
export function kassaKategorienSetzen(aktionId: string, liste: KassaKategorie[]): Umkehr | null {
	const sauber = liste.map((k) => ({
		id: k.id,
		name: k.name.replace(/\s+/g, ' ').trim(),
		art: k.art,
		...(k.aus ? { aus: true as const } : {})
	}));
	if (!darfKassaFuehren()) return null;
	return aendern(aktionId, (o) => {
		if (kassaKategorienFehler(sauber, o.buchungen)) return false;
		if (JSON.stringify(sauber) === JSON.stringify(o.kassaKategorien)) return false;
		o.kassaKategorien = sauber;
		for (const id of Object.keys(o.budget)) {
			const k = sauber.find((x) => x.id === id);
			if (!k || k.aus || k.art !== 'ausgabe') delete o.budget[id];
		}
	});
}

/**
 * Speichert die Kategorien einer Packliste. `alt` ist der bisherige Name
 * (fehlt bei neuen): Umbenennen nimmt die Posten mit, Posten einer
 * entfernten Kategorie wandern in die erste verbleibende.
 */
export function packKategorienSetzen(
	aktionId: string,
	liste: PackListe,
	kategorien: { alt?: string; name: string }[]
): Umkehr | null {
	const sauber = kategorien.map((k) => ({ alt: k.alt, name: k.name.replace(/\s+/g, ' ').trim() }));
	const namen = sauber.map((k) => k.name);
	if (packKategorienFehler(namen)) return null;
	return aendern(aktionId, (o) => {
		const vorher = o.packKategorien[liste];
		if (JSON.stringify(vorher) === JSON.stringify(namen)) return false;
		const neuName = Object.fromEntries(sauber.filter((k) => k.alt).map((k) => [k.alt!, k.name]));
		for (const p of o[packFeld(liste)]) {
			const n = Object.hasOwn(neuName, p.kategorie) ? neuName[p.kategorie] : undefined;
			if (n) p.kategorie = n;
			else if (vorher.includes(p.kategorie)) p.kategorie = namen[0];
		}
		o.packKategorien[liste] = namen;
	});
}
