/**
 * Gemeinsamer Zustand der Testversion. Lebt nur im Browser-Tab und wird beim
 * Neuladen zurückgesetzt. Im Echtbetrieb kommt das aus dem Backend.
 */
import {
	dienstplan as startplan,
	tauschboerse as starttausch,
	type Dienstrolle,
	type Tauschanfrage
} from './minis';
import { fundstuecke as startfunde, type Fundstueck } from './fundbuero';
import { alben as startalben, type Album, type Sichtbarkeit } from './galerie';
import { ichLeitung, startAbzeichen, startAnwesenheit } from './gruppen';
import { startInfos, type GruppenInfo } from './infos';
import { termine as starttermine, type Gruppe, type KalenderTermin } from './termine';
import type { InfoEingabe, TerminEingabe } from '../eingaben';

export type Tausch = Tauschanfrage;

/** Wer die Testversion gerade ansieht. Im Echtbetrieb ergibt sich das aus dem Login. */
export type Rolle = 'familie' | 'leitung';

function startzustand() {
	return {
		rolle: 'familie' as Rolle,
		/** Dienste, die Familien mit „Bin da“ bestätigt haben (Schlüssel: gottesdienstId:rolle:mini). */
		zugesagt: [] as string[],
		dienstplan: structuredClone(startplan),
		tausch: structuredClone(starttausch) as Tausch[],
		termine: structuredClone(starttermine) as KalenderTermin[],
		fundstuecke: structuredClone(startfunde) as Fundstueck[],
		fundGemeldet: [] as string[],
		alben: structuredClone(startalben) as Album[],
		/** Termin → anwesende Kinder */
		anwesenheit: structuredClone(startAnwesenheit) as Record<string, string[]>,
		/** Kind → erhaltene Abzeichen */
		abzeichen: structuredClone(startAbzeichen) as Record<string, string[]>,
		/** Protokoll: wer hat wann welche Notfallkarte geöffnet (Konzept V13). */
		zugriffe: [] as { was: string; wer: string; zeit: number }[],
		infos: structuredClone(startInfos) as GruppenInfo[],
		/** Termine, die abgesagt wurden (bleiben sichtbar, damit Familien es merken). */
		abgesagt: [] as string[]
	};
}

export const demo = $state(startzustand());

/** Setzt alles auf die Fantasiedaten zurück (für Tests). */
export function demoZuruecksetzen(): void {
	Object.assign(demo, startzustand());
}

export const dienstSchluessel = (gottesdienstId: string, rolle: string, mini: string) =>
	`${gottesdienstId}:${rolle}:${mini}`;

/** Eigene Tauschanfrage stellen. */
export function tauschAnfragen(gottesdienstId: string, rolle: Dienstrolle, von: string): void {
	if (
		demo.tausch.some(
			(t) => t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === von
		)
	)
		return;
	demo.tausch.push({ id: `tb-${Date.now()}`, gottesdienstId, rolle, von });
}

export function tauschZurueckziehen(gottesdienstId: string, rolle: Dienstrolle, von: string): void {
	demo.tausch = demo.tausch.filter(
		(t) => !(t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === von)
	);
}

/**
 * Mini-Verantwortliche bestätigen einen Tausch: Der Dienst geht an die Person,
 * die übernommen hat, die Anfrage wird erledigt.
 */
export function tauschBestaetigen(id: string): void {
	const t = demo.tausch.find((x) => x.id === id);
	if (!t?.uebernimmt) return;
	const gd = demo.dienstplan.find((g) => g.id === t.gottesdienstId);
	const dienst = gd?.dienste.find((d) => d.rolle === t.rolle && d.mini === t.von);
	if (dienst) dienst.mini = t.uebernimmt;
	demo.tausch = demo.tausch.filter((x) => x.id !== id);
}

/**
 * Mini-Verantwortliche lehnen eine Übernahme ab: Die Anfrage bleibt offen,
 * andere können sich wieder melden.
 */
export function uebernahmeAblehnen(id: string): void {
	const t = demo.tausch.find((x) => x.id === id);
	if (t) t.uebernimmt = undefined;
}

/**
 * Einen Dienst im Plan neu besetzen (null = frei). Ein Mini kann pro
 * Gottesdienst nur einen Dienst haben.
 */
export function dienstEinteilen(gottesdienstId: string, index: number, mini: string | null): void {
	const gd = demo.dienstplan.find((g) => g.id === gottesdienstId);
	const dienst = gd?.dienste[index];
	if (!gd || !dienst) return;
	if (mini && gd.dienste.some((d, i) => i !== index && d.mini === mini)) return;
	dienst.mini = mini;
}

/** Leitung: Fundstück wurde abgeholt und verschwindet aus dem Fundbüro. */
export function fundAustragen(id: string): void {
	demo.fundstuecke = demo.fundstuecke.filter((f) => f.id !== id);
	demo.fundGemeldet = demo.fundGemeldet.filter((x) => x !== id);
}

/** Leitung: festlegen, wer ein Album sehen darf. */
export function albumSichtbarkeit(id: string, sichtbarkeit: Sichtbarkeit): void {
	const album = demo.alben.find((a) => a.id === id);
	if (album) album.sichtbarkeit = sichtbarkeit;
}

const ohneDoppelte = (liste: string[]) => liste.filter((x, i) => liste.indexOf(x) === i);

/** Anwesenheit einer Gruppenstunde speichern (ersetzt den bisherigen Stand). */
export function anwesenheitSpeichern(terminId: string, kinder: string[]): void {
	demo.anwesenheit[terminId] = ohneDoppelte(kinder);
}

/**
 * Ein Abzeichen an mehrere Kinder vergeben. Wer es schon hat, bekommt es nicht
 * doppelt. Gibt zurück, wie viele Kinder es neu bekommen haben.
 */
export function abzeichenVergeben(abzeichenId: string, kinder: string[]): number {
	let neu = 0;
	for (const kind of ohneDoppelte(kinder)) {
		const liste = (demo.abzeichen[kind] ??= []);
		if (!liste.includes(abzeichenId)) {
			liste.push(abzeichenId);
			neu++;
		}
	}
	return neu;
}

/** Zugriff auf Gesundheitsdaten protokollieren (Konzept V13). */
export function zugriffProtokollieren(was: string): void {
	demo.zugriffe.push({ was, wer: ichLeitung.name, zeit: Date.now() });
}

/** Zugriff auf eine Notfallkarte protokollieren. */
export function notfallkarteOeffnen(kindId: string): void {
	zugriffProtokollieren(`notfallkarte:${kindId}`);
}

let laufendeNummer = 0;
const neueId = (praefix: string) => `${praefix}-${Date.now().toString(36)}-${++laufendeNummer}`;

/**
 * Neuen Termin anlegen (Eingaben vorher mit pruefeTermin prüfen).
 * „fuer“ ist in der Testversion fest die Familie Berger: Lena ist bei den Füchsen.
 */
export function terminAnlegen(e: TerminEingabe, gruppe: Gruppe): string {
	const id = neueId('t');
	demo.termine.push({
		id,
		start: `${e.datum}T${e.beginn}`,
		ende: e.ende ? `${e.datum}T${e.ende}` : undefined,
		titel: e.titel.trim(),
		ort: e.ort.trim(),
		gruppe,
		fuer: gruppe === 'fuechse' ? 'Lena' : undefined,
		hinweis: e.hinweis.trim() || undefined
	});
	return id;
}

/** Termin absagen: Er bleibt im Kalender, aber als abgesagt markiert. */
export function terminAbsagen(id: string): void {
	if (!demo.abgesagt.includes(id)) demo.abgesagt.push(id);
}

/** Zeitstempel als Text. */
const jetztIso = () => new Date().toISOString();

/** Info an alle Eltern einer Gruppe schicken. */
export function infoSenden(e: InfoEingabe, gruppe: GruppenInfo['gruppe'], von: string): string {
	const id = neueId('i');
	demo.infos.unshift({
		id,
		gruppe,
		betreff: e.betreff.trim(),
		text: e.nachricht.trim(),
		von,
		zeit: jetztIso()
	});
	return id;
}
