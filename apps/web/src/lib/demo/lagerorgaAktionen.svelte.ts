/*
 * Lager-Organisation ändern (Block E2, 19.12.2026). Sehen darf die
 * Jungschar-Leitung, ändern nur mit dem Recht „planen“ (wie das
 * Lagerprogramm; für die Kassa gibt es kein eigenes Recht). Jede Änderung
 * gibt eine Umkehr zurück (Rückgängig: der Stand davor). Keine Kinderdaten,
 * darum kein Protokoll; die Kassa bleibt nachvollziehbar, weil Buchungen
 * nie gelöscht, sondern storniert werden.
 */
import { allergenUebersicht, ernaehrungUebersicht } from '../kueche';
import { aktionen } from './aktionen';
import { anmeldungen } from './anmeldungen';
import {
	ABTEILUNGEN,
	EINHEITEN,
	KASSA_KATEGORIEN,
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
	type Gericht,
	type KassaKategorie,
	type KuecheZahlen,
	type Kleingruppe,
	type Lagerorga,
	type Todo
} from './lagerorga';
import { lagerMaterial, tagKurz, type Lagerplan } from './lagerplan';
import { darfLagerPlanen, darfLagerSehen, lagerSammlung } from './lagerplanAktionen.svelte';
import { aktuelleKiste } from './materialkiste.svelte';
import { materialStatus } from './materialkiste';
import { anmeldelisteMitApp, demo, type Umkehr } from './zustand.svelte';

export { darfLagerPlanen as darfOrgaAendern, darfLagerSehen as darfOrgaSehen };

const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const kurz = (t: string, max: number) => t.replace(/\s+/g, ' ').trim().slice(0, max);
const istDatum = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));

export const MAX = {
	gerichte: 200,
	zutaten: 30,
	posten: 200,
	todos: 300,
	gruppen: 12,
	dienste: 10,
	buchungen: 5000,
	text: 80
} as const;

function neueId(praefix: string, liste: { id: string }[]): string {
	let n = liste.length + 1;
	while (liste.some((x) => x.id === `${praefix}${n}`)) n++;
	return `${praefix}${n}`;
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
	return () => {
		demo.lagerorga[aktionId] = vorher;
	};
}

// ---------- Lesen ----------

/** Allergene und Ernährung der Angemeldeten, nur als Zahlen (Küchenübersicht). */
export function kuecheZahlen(aktionId: string): KuecheZahlen {
	const aktion = aktionen.find((a) => a.id === aktionId);
	if (!aktion) return { allergene: {}, vegetarisch: 0, vegan: 0 };
	const liste = anmeldelisteMitApp(aktion, anmeldungen[aktionId] ?? []).filter(
		(a) => a.status !== 'warteliste'
	);
	const e = ernaehrungUebersicht(liste);
	return {
		allergene: Object.fromEntries(allergenUebersicht(liste).map((z) => [z.id, z.anzahl])),
		vegetarisch: e.vegetarisch,
		vegan: e.vegan
	};
}

/** Kinder (ohne Warteliste) für die Mengen. */
export function kinderZahl(aktionId: string): number {
	const aktion = aktionen.find((a) => a.id === aktionId);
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
 * Posten und was laut Materialkiste fürs Programm noch fehlt.
 */
export function einkaufPosten(
	aktionId: string,
	orga: Lagerorga,
	plan: Lagerplan | null,
	von = 0,
	bis = Number.MAX_SAFE_INTEGER
): EinkaufsPosten[] {
	const letzter = Math.min(bis, Math.max(0, (plan?.tage.length ?? 1) - 1));
	const personen = kinderZahl(aktionId) + orga.leitung;
	const essen: EinkaufsPosten[] = plan
		? einkaufsliste(orga, plan, kuecheZahlen(aktionId), personen, von, letzter).map((z) => ({
				schluessel: z.schluessel,
				name: z.name,
				menge: mengeText(z.menge, z.einheit),
				fuer: z.gerichte.join(', '),
				abteilung: z.abteilung
			}))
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
		const da = (id?: string) => !!id && o.gerichte.some((g) => g.id === id);
		const gericht = da(essen.gericht) ? essen.gericht : undefined;
		const alternative =
			gericht && da(essen.alternative) && essen.alternative !== gericht
				? essen.alternative
				: undefined;
		if (!gericht) delete o.essen[schluessel];
		else o.essen[schluessel] = { gericht, ...(alternative ? { alternative } : {}) };
	});
}

/** Gericht anlegen oder ändern; gibt die ID mit zurück. */
export function gerichtSpeichern(
	aktionId: string,
	g: Omit<Gericht, 'id'> & { id?: string }
): { id: string; umkehr: Umkehr } | null {
	const name = kurz(g.name, MAX.text);
	if (!name) return null;
	let id = g.id ?? '';
	const umkehr = aendern(aktionId, (o) => {
		const alt = o.gerichte.find((x) => x.id === g.id);
		if (!alt && o.gerichte.length >= MAX.gerichte) return false;
		id = alt?.id ?? neueId('g', o.gerichte);
		const sauber: Gericht = {
			id,
			name,
			vegan: !!g.vegan,
			vegetarisch: !!g.vegetarisch || !!g.vegan,
			allergene: g.allergene.filter((a, i, l) => l.indexOf(a) === i),
			zutaten: g.zutaten
				.map((z) => ({
					name: kurz(z.name, MAX.text),
					menge: Math.max(0, Math.min(10_000, Number(z.menge) || 0)),
					einheit: EINHEITEN.includes(z.einheit) ? z.einheit : 'g',
					abteilung: (ABTEILUNGEN as readonly string[]).includes(z.abteilung)
						? z.abteilung
						: ('Sonstiges' as Abteilung)
				}))
				.filter((z) => z.name && z.menge > 0)
				.slice(0, MAX.zutaten)
		};
		if (alt) Object.assign(alt, sauber);
		else o.gerichte.push(sauber);
	});
	return umkehr ? { id, umkehr } : null;
}

/** Gericht löschen; wo es geplant war, wird die Mahlzeit wieder offen. */
export function gerichtLoeschen(aktionId: string, id: string): Umkehr | null {
	return aendern(aktionId, (o) => {
		if (!o.gerichte.some((g) => g.id === id)) return false;
		o.gerichte = o.gerichte.filter((g) => g.id !== id);
		for (const [k, e] of Object.entries(o.essen)) {
			if (e.gericht === id) delete o.essen[k];
			else if (e.alternative === id) delete e.alternative;
		}
	});
}

/** Wo ein Gericht geplant ist (für den Löschen-Dialog). */
export function gerichtVerwendet(aktionId: string, id: string): number {
	const o = demo.lagerorga[aktionId];
	return o
		? Object.values(o.essen).filter((e) => e.gericht === id || e.alternative === id).length
		: 0;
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
		o.einkaufExtra.push({ id: neueId('x', o.einkaufExtra), text: t, abteilung });
	});
}

export function einkaufExtraWeg(aktionId: string, id: string): Umkehr | null {
	return aendern(aktionId, (o) => {
		if (!o.einkaufExtra.some((x) => x.id === id)) return false;
		o.einkaufExtra = o.einkaufExtra.filter((x) => x.id !== id);
		o.eingekauft = o.eingekauft.filter((k) => k !== `extra:${id}`);
	});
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
		l.push({ id: neueId(liste === 'kinder' ? 'k' : 't', l), text: t, kategorie });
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
		const wer = t.wer && demo.personen.some((p) => p.id === t.wer) ? t.wer : undefined;
		if (alt) {
			alt.text = text;
			alt.faellig = t.faellig;
			if (wer) alt.wer = wer;
			else delete alt.wer;
		} else {
			if (o.todos.length >= MAX.todos) return false;
			o.todos.push({
				id: neueId('todo', o.todos),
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
				id: neueId('todo', o.todos),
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
			x.id && !fertig.some((f) => f.id === x.id) ? x.id : neueId(praefix, [...liste, ...fertig]);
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
			(id, i) => personen.indexOf(id) === i && demo.personen.some((p) => p.id === id)
		);
		if (leute.length) o.leitungEinteilung[schluessel] = leute;
		else delete o.leitungEinteilung[schluessel];
	});
}

// ---------- Kassa ----------

export function budgetSetzen(
	aktionId: string,
	kategorie: KassaKategorie,
	cent: number | null
): Umkehr | null {
	return aendern(aktionId, (o) => {
		if (cent === null || cent <= 0) delete o.budget[kategorie];
		else o.budget[kategorie] = Math.round(cent);
	});
}

/** Neue Buchung; Betrag positiv in Cent, `einnahme` gibt das Vorzeichen. Gibt die Belegnummer mit. */
export function buchen(
	aktionId: string,
	b: { datum: string; text: string; cent: number; einnahme: boolean; kategorie: KassaKategorie }
): { nr: number; umkehr: Umkehr } | null {
	const text = kurz(b.text, MAX.text);
	if (!text || !istDatum(b.datum) || !(b.cent > 0) || !KASSA_KATEGORIEN.includes(b.kategorie))
		return null;
	let nr = 0;
	const umkehr = aendern(aktionId, (o) => {
		if (o.buchungen.length >= MAX.buchungen) return false;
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
	if (!istDatum(datum)) return null;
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
