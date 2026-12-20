/**
 * Elternbriefe im Demo-Zustand (Block F1, 19.12.2026).
 *
 * Rechte wie bei den Infos: Schreiben nur in der Leitungsansicht, mit dem
 * Recht „planen“ (Termine und Infos) und nur an sichtbare Gruppen; an „alle
 * Gruppen“ nur die Verwaltung (Verantwortliche, Admin). Verschickt heißt
 * unveränderlich: danach nur noch kopieren oder zurückziehen (Archiv).
 *
 * Lesestand wie bei den Infos (User 6.12.): Nur der Knopf „Gelesen“ zählt,
 * gespeichert je Elternkonto in `demo.briefBestaetigt`.
 */
import { elternabendKalenderAbgleichen } from './abendKalender.svelte';
import { aktionen, type AktionDetail } from './aktionen';
import { eigeneKinder } from './familie.svelte';
import { lokalIso } from './minis';
import {
	demo,
	demoJetzt,
	familienKonto,
	gelesenMerken,
	glRechtFehlt,
	neueId,
	protokollieren
} from './zustand.svelte';
import type { Konto } from '../verwaltung/modell';
import { tagSchluessel } from '../kalender';
import { istVerwaltung } from '../verwaltung/rechte';
import type { Bezug, BriefVorlageId, Elternbrief } from '../elternbriefe/modell';
import { briefWerte, fuellenText, type BriefKontext } from '../elternbriefe/platzhalter';
import { briefGehtAn, briefeFuerGruppen, hatBriefFehler } from '../elternbriefe/pruefung';
import { briefAusVorlage } from '../elternbriefe/vorlagen';
import { briefTermine } from '../elternbriefe/termine';

const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const ichPerson = () => demo.personen.find((p) => p.id === demo.ichId);
const heute = () => tagSchluessel(demoJetzt());
const jetzt = () => lokalIso(demoJetzt());

export const briefPerId = (id: string) => demo.elternbriefe.find((b) => b.id === id);

/** Gruppen-IDs der Empfänger (bei „alle“ jede Gruppe der Jungschar). */
export function empfaengerGruppen(b: Pick<Elternbrief, 'gruppen'>): string[] {
	return b.gruppen === 'alle' ? demo.gruppen.map((g) => g.id) : b.gruppen;
}

/** Gruppen, an die die angemeldete Leitung Briefe schicken darf. */
export function briefGruppenErlaubt(): string[] {
	const p = ichPerson();
	if (demo.rolle !== 'leitung' || !p) return [];
	return istVerwaltung(p)
		? demo.gruppen.map((g) => g.id)
		: demo.gruppen.filter((g) => g.leitung.includes(p.id)).map((g) => g.id);
}

/** Darf die angemeldete Leitung einen Brief an diese Empfänger schreiben? */
export function briefDarfSchreiben(b: Pick<Elternbrief, 'gruppen'>): boolean {
	const p = ichPerson();
	if (demo.rolle !== 'leitung' || !p || glRechtFehlt('planen')) return false;
	if (b.gruppen === 'alle') return istVerwaltung(p);
	if (!b.gruppen.length) return true;
	const erlaubt = briefGruppenErlaubt();
	return b.gruppen.every((g) => erlaubt.includes(g));
}

/** Darf die Leitung überhaupt neue Briefe anlegen (für Knöpfe)? */
export const briefeDarfAnlegen = () => briefGruppenErlaubt().length > 0 && !glRechtFehlt('planen');

/** Die Aktion eines Briefs, falls er eine hat. */
export const briefAktion = (b: Pick<Elternbrief, 'bezug'>): AktionDetail | undefined =>
	b.bezug.art === 'aktion'
		? aktionen.find((a) => a.id === (b.bezug as { id: string }).id)
		: undefined;

/** Alles, was die Platzhalter und Bausteine eines Briefs brauchen. */
export function briefKontext(b: Pick<Elternbrief, 'gruppen' | 'bezug'>): BriefKontext {
	const gruppen = empfaengerGruppen(b)
		.map((id) => demo.gruppen.find((g) => g.id === id))
		.filter((g) => g !== undefined);
	const leitung = gruppen
		.flatMap((g) => g.leitung.map((id) => demo.personen.find((p) => p.id === id)?.name))
		.filter((n, i, alle): n is string => !!n && alle.indexOf(n) === i);
	const aktion = briefAktion(b);
	const abend =
		b.bezug.art === 'elternabend'
			? demo.elternabende.find((a) => a.id === (b.bezug as { id: string }).id)
			: undefined;
	const kontext: BriefKontext = {
		heute: heute(),
		aktion,
		elternabend: abend,
		gruppenNamen: gruppen.map((g) => g.name),
		leitung,
		termine: briefTermine(demo.termine, empfaengerGruppen(b))
	};
	if (!aktion) return kontext;
	const plan = demo.lagerplaene[aktion.id];
	const orga = demo.lagerorga[aktion.id];
	const tage = plan?.tage ?? [];
	const packliste: { kategorie: string; posten: string[] }[] = [];
	for (const p of orga?.packKinder ?? []) {
		const gruppe = packliste.find((x) => x.kategorie === p.kategorie);
		if (gruppe) gruppe.posten.push(p.text);
		else packliste.push({ kategorie: p.kategorie, posten: [p.text] });
	}
	kontext.lager = {
		abfahrt: tage[0]?.datum,
		rueckkehr: tage.at(-1)?.datum,
		tage: tage.map((t) => ({ datum: t.datum, titel: t.titel })),
		packliste: packliste.length
			? packliste
			: [{ kategorie: 'Bitte mitnehmen', posten: [...aktion.mitbringen] }]
	};
	return kontext;
}

/** Betreff mit gefüllten Platzhaltern (für Listen, Glocke, Neuigkeiten). */
export function briefTitel(b: Elternbrief): string {
	return fuellenText(b.titel, briefWerte(b, briefKontext(b)));
}

let schluessel = 0;
/** Neuer, im Zustand eindeutiger Baustein-Schlüssel. */
export const neuerSchluessel = () => `n${Date.now().toString(36)}${(++schluessel).toString(36)}`;

/** Neuer Entwurf aus einer Vorlage. Ohne Recht oder mit fremder Gruppe: `null`. */
export function briefAnlegen(
	vorlage: BriefVorlageId,
	bezug: Bezug,
	gruppen: string[] | 'alle'
): string | null {
	const p = ichPerson();
	if (!p || !briefDarfSchreiben({ gruppen }) || (gruppen !== 'alle' && !gruppen.length))
		return null;
	const aktion = bezug.art === 'aktion' ? aktionen.find((a) => a.id === bezug.id) : undefined;
	if (bezug.art === 'aktion' && !aktion) return null;
	if (bezug.art === 'elternabend' && !demo.elternabende.some((a) => a.id === bezug.id)) return null;
	const id = neueId('b');
	demo.elternbriefe.unshift(
		briefAusVorlage(vorlage, bezug, {
			id,
			heute: heute(),
			zeit: jetzt(),
			von: p.name,
			vonId: p.id,
			gruppen,
			aktion,
			schluessel: neuerSchluessel
		})
	);
	return id;
}

/**
 * Einen Entwurf ändern. `aendern` bekommt den reaktiven Brief. Verschickte
 * Briefe, fehlende Rechte oder Empfänger, an die man nicht schreiben darf:
 * `false`, nichts geändert.
 */
export function briefAendern(id: string, aendern: (b: Elternbrief) => void): boolean {
	const b = briefPerId(id);
	if (!b || b.verschickt || !briefDarfSchreiben(b)) return false;
	const vorher = kopie(b);
	aendern(b);
	if (!briefDarfSchreiben(b) || b.verschickt) {
		Object.assign(b, vorher);
		return false;
	}
	return true;
}

/** Stand vor einer Änderung zurückholen (Rückgängig im Editor). */
export function briefWiederherstellen(stand: Elternbrief): boolean {
	const b = briefPerId(stand.id);
	if (b?.verschickt) return false;
	if (b) {
		if (!briefDarfSchreiben(b)) return false;
		Object.assign(b, kopie(stand));
	} else {
		if (!briefDarfSchreiben(stand)) return false;
		demo.elternbriefe.unshift(kopie(stand));
	}
	return true;
}

/** Wie viele Familien einen Brief bekommen (Elternkonten mit Kind in einer Empfängergruppe). */
export function briefFamilien(b: Pick<Elternbrief, 'gruppen'>): Konto[] {
	const gruppen = empfaengerGruppen(b);
	return demo.konten
		.filter(
			(k) =>
				k.art === 'eltern' &&
				demo.kinder.some(
					(c) => c.eltern.includes(k.id) && c.gruppen.some((g) => gruppen.includes(g))
				)
		)
		.sort((a, c) => a.name.localeCompare(c.name, 'de'));
}

/** Verschicken: nur ein fehlerfreier Entwurf; danach unveränderlich. */
export function briefVerschicken(id: string): boolean {
	const b = briefPerId(id);
	const p = ichPerson();
	if (!b || !p || b.verschickt || !briefDarfSchreiben(b) || hatBriefFehler(b)) return false;
	b.verschickt = { zeit: jetzt(), von: p.name, vonId: p.id };
	// Die eigene Glocke meldet den eigenen Brief nicht als neu.
	gelesenMerken([`brief:${id}`]);
	// Block F2: Mit der Einladung steht der Elternabend im Kalender der Familien.
	elternabendKalenderAbgleichen();
	return true;
}

/** Zurückziehen: bei den Familien weg, im Archiv der Leitung nachvollziehbar. */
export function briefZurueckziehen(id: string): boolean {
	const b = briefPerId(id);
	if (!b?.verschickt || !briefDarfSchreiben(b)) return false;
	demo.briefeZurueckgezogen.push({ brief: kopie(b), am: jetzt(), vonId: demo.ichId });
	protokollieren('elternbrief-zurueckgezogen', {});
	demo.elternbriefe = demo.elternbriefe.filter((x) => x.id !== id);
	elternabendKalenderAbgleichen();
	return true;
}

/**
 * Als neuen Entwurf kopieren (auch von verschickten und zurückgezogenen), mit
 * neuen Schlüsseln.
 */
export function briefKopieren(id: string): string | null {
	const b = briefPerId(id) ?? demo.briefeZurueckgezogen.find((z) => z.brief.id === id)?.brief;
	const p = ichPerson();
	if (!b || !p) return null;
	const gruppen = briefDarfSchreiben(b) ? b.gruppen : briefGruppenErlaubt().slice(0, 1);
	if (!briefDarfSchreiben({ gruppen }) || (gruppen !== 'alle' && !gruppen.length)) return null;
	const neu: Elternbrief = {
		...kopie(b),
		id: neueId('b'),
		titel: b.titel.length > 70 ? b.titel : `${b.titel} (Kopie)`,
		gruppen: gruppen === 'alle' ? 'alle' : [...gruppen],
		bausteine: kopie(b.bausteine).map((x) => ({ ...x, k: neuerSchluessel() })),
		erstellt: jetzt(),
		von: p.name,
		vonId: p.id,
		verschickt: undefined
	};
	delete neu.verschickt;
	demo.elternbriefe.unshift(neu);
	return neu.id;
}

/** Entwurf löschen; gibt den Stand fürs Rückgängig (`briefWiederherstellen`). */
export function briefLoeschen(id: string): Elternbrief | null {
	const b = briefPerId(id);
	if (!b || b.verschickt || !briefDarfSchreiben(b)) return null;
	const stand = kopie(b);
	demo.elternbriefe = demo.elternbriefe.filter((x) => x.id !== id);
	return stand;
}

/* ---------- Familien ---------- */

/** Gruppen der Familie (für die Leitung, die zugleich Elternteil ist: ihre Kinder). */
const familienGruppen = () =>
	demo.rolle === 'jugend' ? [] : eigeneKinder().flatMap((k) => k.gruppen);

/** Verschickte Briefe an die angemeldete Familie, neueste zuerst. */
export function familienBriefe(): Elternbrief[] {
	return briefeFuerGruppen(demo.elternbriefe, familienGruppen());
}

/** Darf die angemeldete Person diesen Brief lesen (Familie der Gruppen oder Leitung)? */
export function briefDarfLesen(b: Elternbrief): boolean {
	if (!b.verschickt) return demo.rolle === 'leitung';
	if (demo.rolle === 'leitung') return true;
	return familienGruppen().some((g) => briefGehtAn(b, g));
}

export function briefGelesen(id: string): void {
	const konto = familienKonto();
	const b = briefPerId(id);
	if (!konto || !b?.verschickt) return;
	if (!demo.briefBestaetigt[id]) demo.briefBestaetigt[id] = {};
	demo.briefBestaetigt[id][konto] = jetzt();
	gelesenMerken([`brief:${id}`]);
}

export function briefGelesenZuruecknehmen(id: string): void {
	const konto = familienKonto();
	const wer = demo.briefBestaetigt[id];
	if (konto && wer && konto in wer) delete wer[konto];
}

export function briefIstGelesen(id: string): boolean {
	const konto = familienKonto();
	return !!konto && !!demo.briefBestaetigt[id]?.[konto];
}

/** Lesestand für die Leitung: Familien der Empfängergruppen, gelesen und offen. */
export function briefLesestand(b: Elternbrief): { gelesen: Konto[]; offen: Konto[] } {
	const wer = demo.briefBestaetigt[b.id] ?? {};
	const familien = briefFamilien(b);
	return {
		gelesen: familien.filter((k) => k.id in wer),
		offen: familien.filter((k) => !(k.id in wer))
	};
}

/* ---------- Archiv (beim Ding, wie die Infos) ---------- */

export type BriefArchivZeile = { brief: Elternbrief; am: string; von: string };

/** Zurückgezogene Briefe an Gruppen, die die Leitung sieht, neueste zuerst. */
export function briefArchiv(): BriefArchivZeile[] {
	if (demo.rolle !== 'leitung') return [];
	const p = ichPerson();
	if (!p) return [];
	const sichtbar = istVerwaltung(p)
		? demo.gruppen.map((g) => g.id)
		: demo.gruppen.filter((g) => g.leitung.includes(p.id)).map((g) => g.id);
	return demo.briefeZurueckgezogen
		.filter((z) => sichtbar.some((g) => briefGehtAn(z.brief, g)))
		.map((z) => ({
			brief: z.brief,
			am: z.am,
			von: demo.personen.find((x) => x.id === z.vonId)?.name ?? 'Jemand'
		}))
		.sort((a, b) => b.am.localeCompare(a.am));
}
