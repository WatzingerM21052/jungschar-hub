/*
 * Rezeptsammlung ändern (Block E2b, 19.12.2026). Sehen darf die
 * Jungschar-Leitung, ändern nur mit dem Recht „planen“ (wie Lagerprogramm
 * und -organisation). Rückgängig nimmt genau die eine Änderung zurück, nicht
 * einen Stand der ganzen Sammlung, damit nichts anderes mit verloren geht.
 * Nicht mehr gebrauchte Rezepte werden archiviert; endgültig löschen geht
 * nur, solange ein Rezept in keinem Lager geplant ist.
 */
import type { AllergenId } from '../allergene';
import { allergene as ALLERGENE } from '../allergene';
import { demoStichtag } from './termine';
import { tagSchluessel } from '../kalender';
import { darfLagerPlanen, darfLagerSehen } from './lagerplanAktionen.svelte';
import { aktionVon } from './aktionenJetzt.svelte';
import { mahlzeiten } from './lagerorga';
import {
	ABTEILUNGEN,
	BILD_ARTEN,
	EINHEITEN,
	MAHLZEIT_ARTEN,
	PERSONEN,
	SCHWIERIGKEITEN,
	type Abteilung,
	type Rezept,
	type RezeptSammlung,
	type Zutat
} from './rezepte';
import { demo, type Umkehr } from './zustand.svelte';

export { darfLagerPlanen as darfRezepteAendern, darfLagerSehen as darfRezepteSehen };

export const REZEPT_MAX = {
	rezepte: 500,
	zutaten: 40,
	schritte: 30,
	text: 80,
	schritt: 400,
	quelle: 300,
	beschreibung: 200,
	tipp: 400,
	ergibt: 40,
	sammlungen: 100,
	sammlungName: 60
} as const;

/** Feste Unterseiten neben `/leitung/rezepte/[id]`: nie als Rezept-ID vergeben. */
const RESERVIERT = ['sammlungen'];
/** Felder, die beim Bearbeiten wieder leer werden können. */
const FREIWILLIG = [
	'ergibt',
	'dauer',
	'quelle',
	'beschreibung',
	'tipp',
	'schwierigkeit',
	'bild'
] as const;

const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const kurz = (t: unknown, max: number) =>
	(typeof t === 'string' ? t : '').replace(/\s+/g, ' ').trim().slice(0, max);
const heute = () => demoStichtag(tagSchluessel(new Date()));

/** Neue ID aus dem Namen („Linsen-Dal“ → „linsen-dal“), eindeutig in der Sammlung. */
function neueKennung(name: string): string {
	const basis = slug(name, 'rezept');
	return eindeutig(basis, (id) => RESERVIERT.includes(id) || demo.rezepte.some((r) => r.id === id));
}

function slug(name: string, ersatz: string): string {
	// Deutsch lesbar: „Gemüsereis“ wird gemuesereis, nicht gemusereis.
	const umlaut: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };
	return (
		name
			.toLowerCase()
			.replace(/[äöüß]/g, (z) => umlaut[z])
			.normalize('NFKD')
			.replace(/\p{M}/gu, '')
			.replace(/[^a-z0-9]+/g, '-')
			.slice(0, 30)
			.replace(/^-+|-+$/g, '') || ersatz
	);
}
function eindeutig(basis: string, vergeben: (id: string) => boolean): string {
	let id = basis;
	for (let n = 2; vergeben(id); n++) id = `${basis}-${n}`;
	return id;
}

export type RezeptEntwurf = Omit<Rezept, 'id' | 'geaendert' | 'archiviert'> & { id?: string };

/**
 * Säubert einen Entwurf (aus dem Formular oder einem Import). Gibt null, wenn
 * kein Name da ist. Menge 0 heißt „nach Bedarf“ (z. B. Salz): bleibt im
 * Rezept, kommt nicht auf die Einkaufsliste.
 */
export function rezeptSaeubern(e: Partial<RezeptEntwurf>): Omit<Rezept, 'id' | 'geaendert'> | null {
	const name = kurz(e.name, REZEPT_MAX.text);
	if (!name) return null;
	const ids = ALLERGENE.map((a) => a.id) as string[];
	const vegan = !!e.vegan;
	const zutaten: Zutat[] = (Array.isArray(e.zutaten) ? e.zutaten : [])
		.map((z) => ({
			name: kurz(z?.name, REZEPT_MAX.text),
			menge: Math.round(Math.max(0, Math.min(10_000, Number(z?.menge) || 0)) * 1000) / 1000,
			einheit: EINHEITEN.includes(z?.einheit) ? z.einheit : 'g',
			abteilung: (ABTEILUNGEN as readonly string[]).includes(z?.abteilung)
				? z.abteilung
				: ('Sonstiges' as Abteilung)
		}))
		.filter((z) => z.name)
		.slice(0, REZEPT_MAX.zutaten);
	const quelle = kurz(e.quelle, REZEPT_MAX.quelle);
	const beschreibung = kurz(e.beschreibung, REZEPT_MAX.beschreibung);
	const tipp = kurz(e.tipp, REZEPT_MAX.tipp);
	const dauer = Math.round(Number(e.dauer) || 0);
	const ergibtMenge = Math.round((Number(e.ergibt?.menge) || 0) * 10) / 10;
	const ergibtEinheit = kurz(e.ergibt?.einheit, REZEPT_MAX.ergibt);
	const ergibt =
		ergibtMenge > 0 && ergibtMenge <= 999 && ergibtEinheit && ergibtEinheit !== PERSONEN
			? { menge: ergibtMenge, einheit: ergibtEinheit }
			: undefined;
	return {
		name,
		vegan,
		vegetarisch: vegan || !!e.vegetarisch,
		allergene: (Array.isArray(e.allergene) ? e.allergene : []).filter(
			(a, i, l): a is AllergenId => ids.includes(a) && l.indexOf(a) === i
		),
		zutaten,
		mahlzeiten: (Array.isArray(e.mahlzeiten) ? e.mahlzeiten : []).filter(
			(m, i, l) => MAHLZEIT_ARTEN.includes(m) && l.indexOf(m) === i
		),
		portionen: Math.max(1, Math.min(500, Math.round(Number(e.portionen) || 1))),
		...(ergibt ? { ergibt } : {}),
		zubereitung: (Array.isArray(e.zubereitung) ? e.zubereitung : [])
			.map((t) => kurz(t, REZEPT_MAX.schritt))
			.filter(Boolean)
			.slice(0, REZEPT_MAX.schritte),
		...(dauer > 0 && dauer <= 24 * 60 ? { dauer } : {}),
		...(quelle ? { quelle } : {}),
		...(beschreibung ? { beschreibung } : {}),
		...(tipp ? { tipp } : {}),
		...(e.schwierigkeit && SCHWIERIGKEITEN.includes(e.schwierigkeit)
			? { schwierigkeit: e.schwierigkeit }
			: {}),
		...(e.bild && BILD_ARTEN.includes(e.bild) ? { bild: e.bild } : {})
	};
}

/** In wie vielen Mahlzeiten aller Lager ein Rezept geplant ist. */
export function rezeptVerwendet(id: string): number {
	let n = 0;
	for (const o of Object.values(demo.lagerorga))
		for (const e of Object.values(o.essen)) if (e.gericht === id || e.alternative === id) n++;
	return n;
}

/** Anlegen oder ändern; gibt die ID mit. */
export function rezeptSpeichern(e: RezeptEntwurf): { id: string; umkehr: Umkehr } | null {
	if (!darfLagerPlanen()) return null;
	const sauber = rezeptSaeubern(e);
	if (!sauber) return null;
	const alt = e.id ? demo.rezepte.find((r) => r.id === e.id) : undefined;
	if (alt) {
		const vorher = kopie(alt);
		Object.assign(alt, sauber, { geaendert: heute() });
		for (const k of FREIWILLIG) if (!(k in sauber)) delete alt[k];
		return {
			id: alt.id,
			umkehr: () => {
				const i = demo.rezepte.findIndex((r) => r.id === vorher.id);
				if (i >= 0) demo.rezepte[i] = vorher;
			}
		};
	}
	if (demo.rezepte.length >= REZEPT_MAX.rezepte) return null;
	const id = neueKennung(sauber.name);
	demo.rezepte.push({ ...sauber, id, geaendert: heute() });
	return {
		id,
		umkehr: () => {
			demo.rezepte = demo.rezepte.filter((r) => r.id !== id);
		}
	};
}

/** Ins Archiv (oder zurück): verschwindet aus Liste und Auswahl, geplant bleibt geplant. */
export function rezeptArchivieren(id: string, an: boolean): Umkehr | null {
	if (!darfLagerPlanen()) return null;
	const r = demo.rezepte.find((x) => x.id === id);
	if (!r || !!r.archiviert === an) return null;
	const setzen = (wert: boolean) => {
		const x = demo.rezepte.find((y) => y.id === id);
		if (!x) return;
		if (wert) x.archiviert = true;
		else delete x.archiviert;
	};
	setzen(an);
	return () => setzen(!an);
}

/** Endgültig löschen, nur wenn das Rezept in keinem Lager geplant ist. */
export function rezeptLoeschen(id: string): Umkehr | null {
	if (!darfLagerPlanen() || rezeptVerwendet(id) > 0) return null;
	const i = demo.rezepte.findIndex((r) => r.id === id);
	if (i < 0) return null;
	const weg = kopie(demo.rezepte[i]);
	const inSammlungen = demo.rezeptSammlungen
		.map((sm) => ({ id: sm.id, stelle: sm.rezepte.indexOf(id) }))
		.filter((x) => x.stelle >= 0);
	demo.rezepte.splice(i, 1);
	for (const sm of demo.rezeptSammlungen) sm.rezepte = sm.rezepte.filter((r) => r !== id);
	return () => {
		if (!demo.rezepte.some((r) => r.id === weg.id)) demo.rezepte.splice(i, 0, weg);
		for (const x of inSammlungen) {
			const sm = demo.rezeptSammlungen.find((y) => y.id === x.id);
			if (sm && !sm.rezepte.includes(id)) sm.rezepte.splice(x.stelle, 0, id);
		}
	};
}

/** Mehrere Rezepte übernehmen (Import); Rückgängig entfernt genau diese. */
export function rezepteImportieren(
	liste: Partial<RezeptEntwurf>[]
): { ids: string[]; umkehr: Umkehr } | null {
	if (!darfLagerPlanen()) return null;
	const ids: string[] = [];
	for (const e of liste) {
		if (demo.rezepte.length >= REZEPT_MAX.rezepte) break;
		const sauber = rezeptSaeubern(e);
		if (!sauber) continue;
		const id = neueKennung(sauber.name);
		demo.rezepte.push({ ...sauber, id, geaendert: heute() });
		ids.push(id);
	}
	if (ids.length === 0) return null;
	return {
		ids,
		umkehr: () => {
			demo.rezepte = demo.rezepte.filter((r) => !ids.includes(r.id));
		}
	};
}

/** Gibt es schon ein Rezept mit diesem Namen (ohne Groß/Klein)? */
export function rezeptMitNamen(name: string): Rezept | undefined {
	const n = name.trim().toLowerCase();
	return demo.rezepte.find((r) => r.name.toLowerCase() === n);
}

/** Eine Kopie anlegen („Name (Kopie)“), z. B. als Vorlage für eine Variante. */
export function rezeptKopieren(id: string): { id: string; umkehr: Umkehr } | null {
	const r = demo.rezepte.find((x) => x.id === id);
	if (!r) return null;
	const { id: _alt, geaendert: _g, archiviert: _a, ...rest } = kopie(r);
	void _alt;
	void _g;
	void _a;
	return rezeptSpeichern({ ...rest, name: `${r.name} (Kopie)`.slice(0, REZEPT_MAX.text) });
}

/** Wo ein Rezept geplant ist: Lager, Tag und Mahlzeit, für Links zur Organisation. */
export type GeplantIn = {
	aktionId: string;
	aktion: string;
	datum: string;
	mahlzeit: string;
	alternative: boolean;
};
export function rezeptGeplantIn(id: string): GeplantIn[] {
	const aus: GeplantIn[] = [];
	for (const [aktionId, o] of Object.entries(demo.lagerorga)) {
		const plan = demo.lagerplaene[aktionId];
		const name = aktionVon(aktionId)?.titel ?? aktionId;
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur für die Rechnung, kein Zustand
		const texte = new Map(plan ? mahlzeiten(plan).map((m) => [m.schluessel, m.text]) : []);
		for (const [k, e] of Object.entries(o.essen)) {
			if (e.gericht !== id && e.alternative !== id) continue;
			const [datum] = k.split('|');
			aus.push({
				aktionId,
				aktion: name,
				datum,
				mahlzeit: texte.get(k) ?? 'Mahlzeit',
				alternative: e.gericht !== id
			});
		}
	}
	return aus.sort((a, b) => a.datum.localeCompare(b.datum));
}

// ---------- Sammlungen (E2c) ----------

const sammlung = (id: string) => demo.rezeptSammlungen.find((s) => s.id === id);

/** Sammlung anlegen oder umbenennen; gibt die ID mit. */
export function sammlungSpeichern(e: {
	id?: string;
	name: string;
	beschreibung?: string;
}): { id: string; umkehr: Umkehr } | null {
	if (!darfLagerPlanen()) return null;
	const name = kurz(e.name, REZEPT_MAX.sammlungName);
	if (!name) return null;
	const beschreibung = kurz(e.beschreibung, REZEPT_MAX.beschreibung);
	const alt = e.id ? sammlung(e.id) : undefined;
	if (alt) {
		const vorher = kopie(alt);
		alt.name = name;
		if (beschreibung) alt.beschreibung = beschreibung;
		else delete alt.beschreibung;
		return {
			id: alt.id,
			umkehr: () => {
				const i = demo.rezeptSammlungen.findIndex((s) => s.id === vorher.id);
				if (i >= 0) demo.rezeptSammlungen[i] = vorher;
			}
		};
	}
	if (demo.rezeptSammlungen.length >= REZEPT_MAX.sammlungen) return null;
	const id = eindeutig(slug(name, 'sammlung'), (x) => !!sammlung(x));
	demo.rezeptSammlungen.push({ id, name, ...(beschreibung ? { beschreibung } : {}), rezepte: [] });
	return {
		id,
		umkehr: () => {
			demo.rezeptSammlungen = demo.rezeptSammlungen.filter((s) => s.id !== id);
		}
	};
}

/** Sammlung löschen; die Rezepte bleiben. */
export function sammlungLoeschen(id: string): Umkehr | null {
	if (!darfLagerPlanen()) return null;
	const i = demo.rezeptSammlungen.findIndex((s) => s.id === id);
	if (i < 0) return null;
	const weg = kopie(demo.rezeptSammlungen[i]);
	demo.rezeptSammlungen.splice(i, 1);
	return () => {
		if (!sammlung(weg.id)) demo.rezeptSammlungen.splice(i, 0, weg);
	};
}

/** Ein Rezept in eine Sammlung legen oder herausnehmen. */
export function sammlungUmschalten(id: string, rezeptId: string, an: boolean): Umkehr | null {
	if (!darfLagerPlanen()) return null;
	const s = sammlung(id);
	if (!s || !demo.rezepte.some((r) => r.id === rezeptId)) return null;
	if (s.rezepte.includes(rezeptId) === an) return null;
	const vorher = [...s.rezepte];
	s.rezepte = an ? [...s.rezepte, rezeptId] : s.rezepte.filter((r) => r !== rezeptId);
	return () => {
		const x = sammlung(id);
		if (x) x.rezepte = vorher;
	};
}

/** Inhalt einer Sammlung auf einmal setzen (Dialog „Rezepte hinzufügen“). */
export function sammlungRezepteSetzen(id: string, rezeptIds: string[]): Umkehr | null {
	if (!darfLagerPlanen()) return null;
	const s = sammlung(id);
	if (!s) return null;
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur für die Rechnung, kein Zustand
	const da = new Set(demo.rezepte.map((r) => r.id));
	const neu = rezeptIds.filter((r, i, l) => da.has(r) && l.indexOf(r) === i);
	// Bisherige Reihenfolge behalten, Neue hinten anhängen.
	const sortiert = [
		...s.rezepte.filter((r) => neu.includes(r)),
		...neu.filter((r) => !s.rezepte.includes(r))
	];
	if (sortiert.join() === s.rezepte.join()) return null;
	const vorher = [...s.rezepte];
	s.rezepte = sortiert;
	return () => {
		const x = sammlung(id);
		if (x) x.rezepte = vorher;
	};
}

/** In welchen Sammlungen ein Rezept liegt. */
export function sammlungenVon(rezeptId: string): RezeptSammlung[] {
	return demo.rezeptSammlungen.filter((s) => s.rezepte.includes(rezeptId));
}
