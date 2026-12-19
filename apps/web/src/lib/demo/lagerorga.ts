/*
 * Lager-Organisation (Block E2, 19.12.2026): Essensplan mit Einkaufsliste,
 * Packlisten, To-dos, Dienste der Kinder (Kleingruppen, ohne Namen) und der
 * Leitung, Lagerkassa. Reine Funktionen und Startdaten; ändern über
 * `lagerorgaAktionen.svelte.ts`. Keine Kinderdaten: Allergien und Ernährung
 * kommen nur als Zahlen aus der Küchenübersicht herein.
 */
import type { AllergenId } from '../allergene';
import type { IconName } from '../icons';
import { ablaufAm, istFix, type Lagerplan } from './lagerplan';

// ---------- Essen ----------

export type Einheit = 'g' | 'ml' | 'Stk';
export const EINHEITEN: readonly Einheit[] = ['g', 'ml', 'Stk'];

export const ABTEILUNGEN = [
	'Obst & Gemüse',
	'Brot & Gebäck',
	'Kühlregal',
	'Fleisch & Wurst',
	'Trockenware',
	'Konserven & Gläser',
	'Gewürze & Öl',
	'Tiefkühl',
	'Getränke',
	'Haushalt',
	'Sonstiges'
] as const;
export type Abteilung = (typeof ABTEILUNGEN)[number];
/** Eigene Abteilung für „Zu besorgen“ aus der Materialliste des Programms. */
export const PROGRAMM_ABTEILUNG = 'Programm-Material';

export type Zutat = { name: string; menge: number; einheit: Einheit; abteilung: Abteilung };
export type Gericht = {
	id: string;
	name: string;
	vegetarisch: boolean;
	vegan: boolean;
	allergene: AllergenId[];
	/** Menge je Person (Kinderportion). */
	zutaten: Zutat[];
};
export type Essen = { gericht?: string; alternative?: string };

/** Was die Küche weiß, nur als Zahlen (aus der Küchenübersicht, mit Einwilligung). */
export type KuecheZahlen = {
	allergene: Partial<Record<AllergenId, number>>;
	vegetarisch: number;
	vegan: number;
};

export const MAHLZEIT_ICONS: readonly IconName[] = ['utensils', 'chef-hat'];

export type Mahlzeit = {
	schluessel: string;
	tag: number;
	datum: string;
	id: string;
	text: string;
	zeit: string;
};

/** Mahlzeiten aus dem Tagesablauf: feste Punkte mit Essens-Symbol, je Tag. */
export function mahlzeiten(plan: Lagerplan): Mahlzeit[] {
	return plan.tage.flatMap((t, tag) =>
		ablaufAm(plan, t)
			.filter(istFix)
			.filter((f) => MAHLZEIT_ICONS.includes(f.icon))
			.map((f) => ({
				schluessel: `${t.datum}|${f.id}`,
				tag,
				datum: t.datum,
				id: f.id,
				text: f.text,
				zeit: f.zeit
			}))
	);
}

/** Geplantes Essen, dessen Mahlzeit nicht mehr im Tagesablauf steht. */
export function verwaistesEssen(orga: Lagerorga, plan: Lagerplan): string[] {
	const da = new Set(mahlzeiten(plan).map((m) => m.schluessel));
	return Object.keys(orga.essen).filter((k) => !da.has(k) && !!orga.essen[k].gericht);
}

export const gerichtVon = (orga: Lagerorga, id: string | undefined) =>
	id ? orga.gerichte.find((g) => g.id === id) : undefined;

/**
 * Wie viele Portionen brauchen die Alternative? Kinder, die vegetarisch oder
 * vegan essen (wenn das Hauptgericht es nicht ist), und Kinder mit einem
 * Allergen des Hauptgerichts. Obergrenze: alle Personen.
 */
export function alternativBedarf(haupt: Gericht, k: KuecheZahlen, personen: number): number {
	const veg = haupt.vegan ? 0 : haupt.vegetarisch ? k.vegan : k.vegetarisch + k.vegan;
	const allergie = haupt.allergene.reduce((s, a) => s + (k.allergene[a] ?? 0), 0);
	return Math.min(personen, veg + allergie);
}

/** Eine geplante Mahlzeit, für die laut Küchenübersicht eine passende Alternative fehlt. */
export type EssensHinweis = {
	schluessel: string;
	gericht: string;
	/** Was die Alternative braucht, z. B. „ohne Gluten (2)“, „vegetarisch (4)“. */
	bedarf: string[];
	text: string;
};

export function essensHinweise(orga: Lagerorga, plan: Lagerplan, k: KuecheZahlen): EssensHinweis[] {
	const liste: EssensHinweis[] = [];
	for (const m of mahlzeiten(plan)) {
		const e = orga.essen[m.schluessel];
		const haupt = gerichtVon(orga, e?.gericht);
		if (!haupt) continue;
		const alt = gerichtVon(orga, e?.alternative);
		const bedarf: string[] = [];
		const veg = haupt.vegan ? 0 : haupt.vegetarisch ? k.vegan : k.vegetarisch + k.vegan;
		const altPasst = alt && (haupt.vegetarisch && !haupt.vegan ? alt.vegan : alt.vegetarisch);
		if (veg > 0 && !altPasst)
			bedarf.push(`${haupt.vegetarisch ? 'vegan' : 'vegetarisch'} (${veg})`);
		for (const a of haupt.allergene) {
			const n = k.allergene[a] ?? 0;
			if (n > 0 && (!alt || alt.allergene.includes(a)))
				bedarf.push(`ohne ${allergenText(a)} (${n})`);
		}
		if (bedarf.length)
			liste.push({
				schluessel: m.schluessel,
				gericht: haupt.id,
				bedarf,
				text: `„${haupt.name}“ braucht eine Alternative: ${bedarf.join(', ')}.`
			});
	}
	return liste;
}

/** Hinweise je Gericht zusammengefasst (gleicher Bedarf), für eine kurze Liste. */
export function essensHinweiseJeGericht(
	orga: Lagerorga,
	hinweise: EssensHinweis[]
): { name: string; mal: number; bedarf: string[] }[] {
	const m = new Map<string, { name: string; mal: number; bedarf: string[] }>();
	for (const h of hinweise) {
		const key = `${h.gericht}|${h.bedarf.join(',')}`;
		const g = m.get(key);
		if (g) g.mal++;
		else m.set(key, { name: gerichtVon(orga, h.gericht)?.name ?? '', mal: 1, bedarf: h.bedarf });
	}
	return [...m.values()];
}

const ALLERGEN_KURZ: Partial<Record<AllergenId, string>> = {
	A: 'Gluten',
	C: 'Eier',
	E: 'Erdnüsse',
	F: 'Soja',
	G: 'Milch',
	H: 'Nüsse',
	L: 'Sellerie',
	M: 'Senf',
	N: 'Sesam'
};
export const allergenText = (a: AllergenId) => ALLERGEN_KURZ[a] ?? `Allergen ${a}`;

// ---------- Einkauf ----------

export type EinkaufsZeile = {
	schluessel: string;
	name: string;
	/** In der Grundeinheit (g, ml, Stück). */
	menge: number;
	einheit: Einheit;
	abteilung: Abteilung | typeof PROGRAMM_ABTEILUNG;
	gerichte: string[];
};

const zutatSchluessel = (z: Pick<Zutat, 'name' | 'einheit'>) =>
	`${z.name.trim().toLowerCase()}|${z.einheit}`;

/**
 * Einkaufsliste für die Tage `von` bis `bis` (je einschließlich): Σ Vorkommen ×
 * Portionen × Menge je Person. Hauptgericht für alle außer dem Alternativ-
 * Bedarf, die Alternative für den Bedarf. Gleiche Zutaten (Name ohne
 * Groß/Klein, gleiche Einheit) zusammengefasst, nach Abteilung geordnet.
 */
export function einkaufsliste(
	orga: Lagerorga,
	plan: Lagerplan,
	k: KuecheZahlen,
	personen: number,
	von = 0,
	bis = plan.tage.length - 1
): EinkaufsZeile[] {
	const summe = new Map<string, EinkaufsZeile>();
	const dazu = (g: Gericht, portionen: number) => {
		if (portionen <= 0) return;
		for (const z of g.zutaten) {
			if (!z.name.trim() || !(z.menge > 0)) continue;
			const s = zutatSchluessel(z);
			const alt = summe.get(s);
			const menge = z.menge * portionen;
			if (alt) {
				alt.menge += menge;
				if (!alt.gerichte.includes(g.name)) alt.gerichte.push(g.name);
			} else
				summe.set(s, {
					schluessel: s,
					name: z.name.trim(),
					menge,
					einheit: z.einheit,
					abteilung: z.abteilung,
					gerichte: [g.name]
				});
		}
	};
	for (const m of mahlzeiten(plan)) {
		if (m.tag < von || m.tag > bis) continue;
		const e = orga.essen[m.schluessel];
		const haupt = gerichtVon(orga, e?.gericht);
		if (!haupt) continue;
		const alt = gerichtVon(orga, e?.alternative);
		const bedarf = alt ? alternativBedarf(haupt, k, personen) : 0;
		dazu(haupt, personen - bedarf);
		if (alt) dazu(alt, bedarf);
	}
	const rang = (a: string) => {
		const i = (ABTEILUNGEN as readonly string[]).indexOf(a);
		return i < 0 ? ABTEILUNGEN.length : i;
	};
	return [...summe.values()].sort(
		(a, b) => rang(a.abteilung) - rang(b.abteilung) || a.name.localeCompare(b.name, 'de')
	);
}

/** „750 g“, „1,5 kg“, „3 Stück“: aufgerundet, ab 1000 in kg bzw. l. */
export function mengeText(menge: number, einheit: Einheit): string {
	const zahl = (n: number) => n.toLocaleString('de-AT', { maximumFractionDigits: 1 });
	if (einheit === 'Stk') return `${Math.ceil(menge - 1e-9)} Stück`;
	const gross = einheit === 'g' ? 'kg' : 'l';
	if (menge >= 1000) return `${zahl(Math.ceil(menge / 100 - 1e-9) / 10)} ${gross}`;
	return `${Math.ceil(menge / 10 - 1e-9) * 10} ${einheit}`;
}

// ---------- Packliste ----------

export type PackPosten = { id: string; text: string; kategorie: string };
export const KINDER_KATEGORIEN = [
	'Kleidung',
	'Schlafen',
	'Waschen',
	'Für draußen',
	'Sonstiges',
	'Bitte zu Hause lassen'
] as const;
export const TEAM_KATEGORIEN = ['Leitung', 'Küche', 'Erste Hilfe', 'Haus'] as const;

// ---------- To-dos ----------

export type Todo = {
	id: string;
	text: string;
	/** Person aus der Leitung. */
	wer?: string;
	/** Fällig am (JJJJ-MM-TT). */
	faellig: string;
	erledigt: boolean;
};
export type TodoGruppe = 'ueberfaellig' | 'bald' | 'spaeter' | 'erledigt';

const tagNr = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
export function datumPlus(d: string, tage: number): string {
	return new Date((tagNr(d) + tage) * 864e5).toISOString().slice(0, 10);
}

/** Überfällig, in den nächsten 14 Tagen, später, erledigt. */
export function todoGruppe(t: Todo, heute: string): TodoGruppe {
	if (t.erledigt) return 'erledigt';
	const rest = tagNr(t.faellig) - tagNr(heute);
	return rest < 0 ? 'ueberfaellig' : rest <= 14 ? 'bald' : 'spaeter';
}

/** Vorlage: Aufgaben mit „Wochen vor Lagerbeginn“. */
export const TODO_VORLAGE: readonly { text: string; wochen: number }[] = [
	{ text: 'Lagerhaus fix buchen und Vertrag unterschreiben', wochen: 30 },
	{ text: 'Ausschreibung an die Familien schicken', wochen: 22 },
	{ text: 'Zuschuss bei Pfarre und Diözese beantragen', wochen: 16 },
	{ text: 'Anmeldungen prüfen, Warteliste klären', wochen: 14 },
	{ text: 'Leitungstreffen: Programm und Dienste', wochen: 8 },
	{ text: 'Elternbrief mit Packliste schicken', wochen: 4 },
	{ text: 'Erste-Hilfe-Koffer prüfen und auffüllen', wochen: 2 },
	{ text: 'Fahrten einteilen (Hin- und Rückfahrt)', wochen: 1 },
	{ text: 'Großeinkauf erledigen', wochen: 0 }
];

// ---------- Dienste ----------

export type Kleingruppe = { id: string; name: string };
export type Dienst = { id: string; name: string; icon: IconName };
export type LeitungsDienst = Dienst & { art?: 'nacht' | 'frueh' };

export const dienstSchluessel = (tag: number, dienst: string) => `${tag}|${dienst}`;

/**
 * Dienste der Kinder: reihum, Kleingruppe = (Tag + Dienst) mod Gruppen. Von
 * Hand Getauschtes steht extra und gewinnt immer; das Rotieren überschreibt
 * es nie. Gibt Schlüssel `tag|dienst` → Kleingruppen-ID.
 */
export function kinderdienstPlan(orga: Lagerorga, tage: number): Record<string, string> {
	const plan: Record<string, string> = {};
	const n = orga.kleingruppen.length;
	if (n === 0) return plan;
	for (let t = 0; t < tage; t++)
		orga.kinderdienste.forEach((d, i) => {
			const s = dienstSchluessel(t, d.id);
			const getauscht = orga.kinderTausch[s];
			plan[s] =
				getauscht && orga.kleingruppen.some((g) => g.id === getauscht)
					? getauscht
					: orga.kleingruppen[(t + i) % n].id;
		});
	return plan;
}

/** Wie oft hat jede Kleingruppe Dienst (für den Aushang und die Gerechtigkeit). */
export function dienstZaehlung(plan: Record<string, string>): Record<string, number> {
	const z: Record<string, number> = {};
	for (const g of Object.values(plan)) z[g] = (z[g] ?? 0) + 1;
	return z;
}

export type Belastung = { id: string; dienste: number; bloecke: number };

/** Dienste der Leitung und „Wer übernimmt?“ im Programm, je Person. */
export function belastung(orga: Lagerorga, plan: Lagerplan | null): Belastung[] {
	const m = new Map<string, Belastung>();
	const hol = (id: string) => {
		let b = m.get(id);
		if (!b) m.set(id, (b = { id, dienste: 0, bloecke: 0 }));
		return b;
	};
	for (const leute of Object.values(orga.leitungEinteilung))
		for (const id of leute) hol(id).dienste++;
	for (const t of plan?.tage ?? [])
		for (const b of Object.values(t.bloecke))
			if (b.punkt) for (const id of b.wer) hol(id).bloecke++;
	return [...m.values()].sort((a, b) => b.dienste + b.bloecke - (a.dienste + a.bloecke));
}

export type LeitungsHinweis = { tag: number; dienst: string; person: string; text: string };

/**
 * Hinweise zu den Diensten der Leitung: Nachtwache und am nächsten Morgen
 * Frühdienst; jemand hat deutlich mehr Dienste als der Schnitt (mehr als
 * Schnitt + 2).
 */
export function leitungHinweise(
	orga: Lagerorga,
	tage: number,
	name: (id: string) => string
): LeitungsHinweis[] {
	const liste: LeitungsHinweis[] = [];
	const nacht = orga.leitungsdienste.filter((d) => d.art === 'nacht');
	const frueh = orga.leitungsdienste.filter((d) => d.art === 'frueh');
	for (let t = 0; t + 1 < tage; t++)
		for (const n of nacht)
			for (const p of orga.leitungEinteilung[dienstSchluessel(t, n.id)] ?? [])
				for (const f of frueh)
					if ((orga.leitungEinteilung[dienstSchluessel(t + 1, f.id)] ?? []).includes(p))
						liste.push({
							tag: t + 1,
							dienst: f.id,
							person: p,
							text: `${name(p)} hat in der Nacht davor ${n.name} und gleich in der Früh ${f.name}.`
						});
	const zaehl: Record<string, number> = {};
	for (const leute of Object.values(orga.leitungEinteilung))
		for (const id of leute) zaehl[id] = (zaehl[id] ?? 0) + 1;
	const werte = Object.values(zaehl);
	if (werte.length > 1) {
		const schnitt = werte.reduce((a, b) => a + b, 0) / werte.length;
		for (const [id, n] of Object.entries(zaehl))
			if (n > schnitt + 2)
				liste.push({
					tag: -1,
					dienst: '',
					person: id,
					text: `${name(id)} hat ${n} Dienste, der Schnitt sind ${Math.round(schnitt)}.`
				});
	}
	return liste;
}

// ---------- Kassa ----------

export const KASSA_KATEGORIEN = [
	'Beiträge',
	'Zuschüsse',
	'Essen',
	'Programm',
	'Fahrt',
	'Haus',
	'Sonstiges'
] as const;
export type KassaKategorie = (typeof KASSA_KATEGORIEN)[number];
/** Budget-Kategorien sind die Ausgaben. */
export const AUSGABE_KATEGORIEN: readonly KassaKategorie[] = [
	'Essen',
	'Programm',
	'Fahrt',
	'Haus',
	'Sonstiges'
];

export type Buchung = {
	nr: number;
	datum: string;
	text: string;
	/** Cent: Einnahme positiv, Ausgabe negativ. */
	cent: number;
	kategorie: KassaKategorie;
	/** Gegenbuchung zu Beleg nr. */
	stornoVon?: number;
	/** Diese Buchung wurde durch Beleg nr storniert. */
	storniertDurch?: number;
};

const euroFormat = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' });
export const euro = (cent: number) => euroFormat.format(cent / 100);

/** „12,50“, „12.50“, „1.234,5“, „€ 3“ → Cent; sonst null. Nur positive Beträge. */
export function centAus(text: string): number | null {
	let t = text.replace(/[€\s]/g, '');
	if (!t) return null;
	if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
	if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
	const cent = Math.round(Number(t) * 100);
	return cent > 0 && cent < 100_000_000 ? cent : null;
}

export function kassaStand(buchungen: Buchung[]): number {
	return buchungen.reduce((s, b) => s + b.cent, 0);
}

/** Ist je Kategorie (Stornos heben sich auf). */
export function kassaJeKategorie(buchungen: Buchung[]): Record<KassaKategorie, number> {
	const z = Object.fromEntries(KASSA_KATEGORIEN.map((k) => [k, 0])) as Record<
		KassaKategorie,
		number
	>;
	for (const b of buchungen) z[b.kategorie] += b.cent;
	return z;
}

export const naechsteBelegNr = (buchungen: Buchung[]) =>
	buchungen.reduce((m, b) => Math.max(m, b.nr), 0) + 1;

// ---------- Gesamt ----------

export type Lagerorga = {
	aktionId: string;
	/** Leitung, die mitisst (die Kinder kommen aus den Anmeldungen). */
	leitung: number;
	gerichte: Gericht[];
	essen: Record<string, Essen>;
	einkaufExtra: { id: string; text: string; abteilung: Abteilung }[];
	/** Abgehakte Einkaufs-Schlüssel. */
	eingekauft: string[];
	packKinder: PackPosten[];
	packTeam: PackPosten[];
	/** Abgehakte Team-Posten (IDs oder `programm:Text`). */
	gepackt: string[];
	todos: Todo[];
	kleingruppen: Kleingruppe[];
	kinderdienste: Dienst[];
	kinderTausch: Record<string, string>;
	leitungsdienste: LeitungsDienst[];
	leitungEinteilung: Record<string, string[]>;
	budget: Partial<Record<KassaKategorie, number>>;
	buchungen: Buchung[];
};

// ---------- Startdaten ----------

const z = (name: string, menge: number, einheit: Einheit, abteilung: Abteilung): Zutat => ({
	name,
	menge,
	einheit,
	abteilung
});

export const START_GERICHTE: Gericht[] = [
	{
		id: 'fruehstueck',
		name: 'Frühstücksbuffet',
		vegetarisch: true,
		vegan: false,
		allergene: ['A', 'G'],
		zutaten: [
			z('Brot', 80, 'g', 'Brot & Gebäck'),
			z('Butter', 15, 'g', 'Kühlregal'),
			z('Marmelade', 25, 'g', 'Konserven & Gläser'),
			z('Milch', 200, 'ml', 'Kühlregal'),
			z('Kakaopulver', 10, 'g', 'Trockenware'),
			z('Äpfel', 0.5, 'Stk', 'Obst & Gemüse')
		]
	},
	{
		id: 'bolognese',
		name: 'Spaghetti Bolognese',
		vegetarisch: false,
		vegan: false,
		allergene: ['A', 'G'],
		zutaten: [
			z('Spaghetti', 100, 'g', 'Trockenware'),
			z('Faschiertes', 80, 'g', 'Fleisch & Wurst'),
			z('Passierte Tomaten', 120, 'ml', 'Konserven & Gläser'),
			z('Zwiebeln', 0.2, 'Stk', 'Obst & Gemüse'),
			z('Parmesan', 10, 'g', 'Kühlregal')
		]
	},
	{
		id: 'tomatensosse',
		name: 'Spaghetti mit Tomatensoße',
		vegetarisch: true,
		vegan: true,
		allergene: ['A'],
		zutaten: [
			z('Spaghetti', 100, 'g', 'Trockenware'),
			z('Passierte Tomaten', 150, 'ml', 'Konserven & Gläser'),
			z('Zwiebeln', 0.2, 'Stk', 'Obst & Gemüse'),
			z('Olivenöl', 10, 'ml', 'Gewürze & Öl')
		]
	},
	{
		id: 'kaiserschmarrn',
		name: 'Kaiserschmarrn mit Apfelmus',
		vegetarisch: true,
		vegan: false,
		allergene: ['A', 'C', 'G'],
		zutaten: [
			z('Mehl', 70, 'g', 'Trockenware'),
			z('Eier', 1.5, 'Stk', 'Kühlregal'),
			z('Milch', 150, 'ml', 'Kühlregal'),
			z('Zucker', 15, 'g', 'Trockenware'),
			z('Apfelmus', 100, 'g', 'Konserven & Gläser')
		]
	},
	{
		id: 'curry',
		name: 'Gemüsecurry mit Reis',
		vegetarisch: true,
		vegan: true,
		allergene: [],
		zutaten: [
			z('Reis', 80, 'g', 'Trockenware'),
			z('Kokosmilch', 80, 'ml', 'Konserven & Gläser'),
			z('Gemüsemischung', 150, 'g', 'Tiefkühl'),
			z('Currypaste', 5, 'g', 'Gewürze & Öl')
		]
	},
	{
		id: 'wuerstel',
		name: 'Würstel mit Semmel',
		vegetarisch: false,
		vegan: false,
		allergene: ['A', 'M'],
		zutaten: [
			z('Frankfurter', 1.5, 'Stk', 'Fleisch & Wurst'),
			z('Semmeln', 1, 'Stk', 'Brot & Gebäck'),
			z('Senf', 10, 'g', 'Gewürze & Öl'),
			z('Ketchup', 15, 'ml', 'Gewürze & Öl')
		]
	},
	{
		id: 'grillabend',
		name: 'Grillabend mit Kartoffelsalat',
		vegetarisch: false,
		vegan: false,
		allergene: ['C', 'M'],
		zutaten: [
			z('Grillwürstel', 2, 'Stk', 'Fleisch & Wurst'),
			z('Kartoffelsalat', 150, 'g', 'Kühlregal'),
			z('Maiskolben', 0.5, 'Stk', 'Obst & Gemüse')
		]
	},
	{
		id: 'laibchen',
		name: 'Gemüselaibchen mit Erdäpfeln',
		vegetarisch: true,
		vegan: false,
		allergene: ['A', 'C', 'G'],
		zutaten: [
			z('Gemüselaibchen', 2, 'Stk', 'Tiefkühl'),
			z('Erdäpfel', 200, 'g', 'Obst & Gemüse'),
			z('Joghurt', 50, 'g', 'Kühlregal')
		]
	},
	{
		id: 'jause',
		name: 'Wanderjause',
		vegetarisch: false,
		vegan: false,
		allergene: ['A', 'G'],
		zutaten: [
			z('Brot', 60, 'g', 'Brot & Gebäck'),
			z('Käse', 30, 'g', 'Kühlregal'),
			z('Extrawurst', 30, 'g', 'Fleisch & Wurst'),
			z('Gurken', 0.25, 'Stk', 'Obst & Gemüse'),
			z('Äpfel', 1, 'Stk', 'Obst & Gemüse')
		]
	},
	{
		id: 'palatschinken',
		name: 'Palatschinken mit Marmelade',
		vegetarisch: true,
		vegan: false,
		allergene: ['A', 'C', 'G'],
		zutaten: [
			z('Mehl', 60, 'g', 'Trockenware'),
			z('Eier', 1, 'Stk', 'Kühlregal'),
			z('Milch', 150, 'ml', 'Kühlregal'),
			z('Marmelade', 40, 'g', 'Konserven & Gläser')
		]
	}
];

const KINDER_PACKLISTE: [string, (typeof KINDER_KATEGORIEN)[number]][] = [
	['T-Shirts für jeden Tag', 'Kleidung'],
	['Pullover oder Fleecejacke', 'Kleidung'],
	['Lange und kurze Hosen', 'Kleidung'],
	['Unterwäsche und Socken', 'Kleidung'],
	['Badesachen', 'Kleidung'],
	['Schlafsack und Polster', 'Schlafen'],
	['Pyjama', 'Schlafen'],
	['Kuscheltier (wer mag)', 'Schlafen'],
	['Zahnbürste und Zahnpasta', 'Waschen'],
	['Handtücher', 'Waschen'],
	['Sonnencreme', 'Waschen'],
	['Feste Schuhe zum Wandern', 'Für draußen'],
	['Regenjacke', 'Für draußen'],
	['Kappe oder Sonnenhut', 'Für draußen'],
	['Taschenlampe', 'Sonstiges'],
	['Trinkflasche', 'Sonstiges'],
	['Kleiner Rucksack für Ausflüge', 'Sonstiges'],
	['E-Card-Kopie und Medikamente: bitte direkt der Leitung geben', 'Sonstiges'],
	['Handy, Spielkonsole, Süßigkeiten-Vorräte', 'Bitte zu Hause lassen']
];

const TEAM_PACKLISTE: [string, (typeof TEAM_KATEGORIEN)[number]][] = [
	['Kassa mit Wechselgeld und Belegmappe', 'Leitung'],
	['Ausgedruckte Notfallkontakte (verschlossen)', 'Leitung'],
	['Programmordner und Dienste-Aushang', 'Leitung'],
	['Großer Kochtopf und Schöpfer', 'Küche'],
	['Geschirrtücher', 'Küche'],
	['Erste-Hilfe-Koffer', 'Erste Hilfe'],
	['Zeckenzange und Kühlpacks', 'Erste Hilfe'],
	['Müllsäcke', 'Haus'],
	['Verlängerungskabel', 'Haus']
];

function startOrga(aktionId: string, lagerbeginn: string): Lagerorga {
	return {
		aktionId,
		leitung: 6,
		gerichte: structuredClone(START_GERICHTE),
		essen: {
			'2027-07-12|mittag': { gericht: 'wuerstel', alternative: 'laibchen' },
			'2027-07-12|abendessen': { gericht: 'bolognese', alternative: 'tomatensosse' },
			'2027-07-13|fruehstueck': { gericht: 'fruehstueck' },
			'2027-07-13|mittag': { gericht: 'kaiserschmarrn' },
			'2027-07-13|abendessen': { gericht: 'curry' },
			'2027-07-14|fruehstueck': { gericht: 'fruehstueck' },
			'2027-07-14|mittag': { gericht: 'jause' },
			'2027-07-14|abendessen': { gericht: 'grillabend' }
		},
		einkaufExtra: [
			{ id: 'x1', text: 'Sirup für den Durst zwischendurch', abteilung: 'Getränke' },
			{ id: 'x2', text: 'Spülmittel und Schwämme', abteilung: 'Haushalt' }
		],
		eingekauft: [],
		packKinder: KINDER_PACKLISTE.map(([text, kategorie], i) => ({
			id: `k${i + 1}`,
			text,
			kategorie
		})),
		packTeam: TEAM_PACKLISTE.map(([text, kategorie], i) => ({ id: `t${i + 1}`, text, kategorie })),
		gepackt: [],
		todos: TODO_VORLAGE.map((v, i) => ({
			id: `todo${i + 1}`,
			text: v.text,
			faellig: datumPlus(lagerbeginn, -7 * v.wochen),
			erledigt: i === 0,
			...(i === 1 ? { wer: 'p-theresa' } : i === 4 ? { wer: 'p-katrin' } : {})
		})),
		kleingruppen: [
			{ id: 'kg1', name: 'Igel' },
			{ id: 'kg2', name: 'Eulen' },
			{ id: 'kg3', name: 'Biber' },
			{ id: 'kg4', name: 'Luchse' }
		],
		kinderdienste: [
			{ id: 'tisch', name: 'Tischdienst', icon: 'utensils' },
			{ id: 'abwasch', name: 'Abwasch', icon: 'droplet' },
			{ id: 'ordnung', name: 'Ordnung im Haus', icon: 'sparkles' },
			{ id: 'feuer', name: 'Holz und Feuer', icon: 'flame' }
		],
		kinderTausch: {},
		leitungsdienste: [
			{ id: 'nacht', name: 'Nachtwache', icon: 'moon', art: 'nacht' },
			{ id: 'wecken', name: 'Wecken', icon: 'sunrise', art: 'frueh' },
			{ id: 'kueche', name: 'Küche', icon: 'chef-hat' },
			{ id: 'erstehilfe', name: 'Erste Hilfe', icon: 'heart-pulse' }
		],
		leitungEinteilung: {
			'0|nacht': ['p-lukas'],
			'1|wecken': ['p-lukas'],
			'0|kueche': ['p-maria', 'p-sarah'],
			'0|erstehilfe': ['p-theresa'],
			'1|nacht': ['p-michael'],
			'1|kueche': ['p-katrin'],
			'1|erstehilfe': ['p-theresa']
		},
		budget: { Essen: 180000, Programm: 40000, Fahrt: 60000, Haus: 210000, Sonstiges: 20000 },
		buchungen: [
			{
				nr: 1,
				datum: '2027-04-02',
				text: 'Lagerbeiträge (Sammelbuchung)',
				cent: 437000,
				kategorie: 'Beiträge'
			},
			{
				nr: 2,
				datum: '2027-04-20',
				text: 'Zuschuss der Pfarre',
				cent: 50000,
				kategorie: 'Zuschüsse'
			},
			{ nr: 3, datum: '2027-05-03', text: 'Anzahlung Lagerhaus', cent: -100000, kategorie: 'Haus' },
			{ nr: 4, datum: '2027-06-15', text: 'Bastelmaterial', cent: -8640, kategorie: 'Programm' }
		]
	};
}

export const startLagerorga: Record<string, Lagerorga> = {
	'lager-2027': startOrga('lager-2027', '2027-07-12')
};

/** Leere Organisation für ein neues Lager. */
export function leereOrga(aktionId: string): Lagerorga {
	return {
		...startOrga(aktionId, '2027-01-01'),
		essen: {},
		einkaufExtra: [],
		todos: [],
		leitungEinteilung: {},
		buchungen: []
	};
}
