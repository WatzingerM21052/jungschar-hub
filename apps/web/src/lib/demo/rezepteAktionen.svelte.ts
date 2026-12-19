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
import {
	ABTEILUNGEN,
	EINHEITEN,
	MAHLZEIT_ARTEN,
	type Abteilung,
	type Rezept,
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
	quelle: 300
} as const;

const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const kurz = (t: unknown, max: number) =>
	(typeof t === 'string' ? t : '').replace(/\s+/g, ' ').trim().slice(0, max);
const heute = () => demoStichtag(tagSchluessel(new Date()));

/** Neue ID aus dem Namen („Linsen-Dal“ → „linsen-dal“), eindeutig in der Sammlung. */
function neueId(name: string): string {
	const basis =
		name
			.toLowerCase()
			.normalize('NFKD')
			.replace(/[̀-ͯ]/g, '')
			.replace(/ß/g, 'ss')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '')
			.slice(0, 30) || 'rezept';
	let id = basis;
	for (let n = 2; demo.rezepte.some((r) => r.id === id); n++) id = `${basis}-${n}`;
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
	const dauer = Math.round(Number(e.dauer) || 0);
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
		zubereitung: (Array.isArray(e.zubereitung) ? e.zubereitung : [])
			.map((t) => kurz(t, REZEPT_MAX.schritt))
			.filter(Boolean)
			.slice(0, REZEPT_MAX.schritte),
		...(dauer > 0 && dauer <= 24 * 60 ? { dauer } : {}),
		...(quelle ? { quelle } : {})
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
		for (const k of ['dauer', 'quelle'] as const) if (!(k in sauber)) delete alt[k];
		return {
			id: alt.id,
			umkehr: () => {
				const i = demo.rezepte.findIndex((r) => r.id === vorher.id);
				if (i >= 0) demo.rezepte[i] = vorher;
			}
		};
	}
	if (demo.rezepte.length >= REZEPT_MAX.rezepte) return null;
	const id = neueId(sauber.name);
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
	demo.rezepte.splice(i, 1);
	return () => {
		if (!demo.rezepte.some((r) => r.id === weg.id)) demo.rezepte.splice(i, 0, weg);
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
		const id = neueId(sauber.name);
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
