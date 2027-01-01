import { untrack } from 'svelte';
import { demo, type Umkehr } from '../demo/zustand.svelte';
import type { MiniQuelle, PlanGottesdienst } from '../demo/minis';
import { alleMeldungenSchliessen, melden } from '../meldung.svelte';
import { wochenEnde } from '../minis/dienstwochen';
import { geraet } from '../testraum/art';
import type { Nein } from '../testraum/konto';
import {
	minisBefehl,
	minisHolen,
	minisSpeichern,
	minisTermineSpeichern,
	type MinisBefehl,
	type ServerMinis,
	type TerminEingabe
} from '../testraum/minis';
import { kontoStand } from '../testraum/kontoStand.svelte';
import { imLeitungsraum } from './identitaet';
import { unterschied, zeilenAus, zustandAus, type Aenderung, type Zeilen } from './minisZeilen';

/*
 * Minis-Dienstplan im echten Konto (Entscheidung 0020). Der Plan liegt wie in
 * der Testversion in `demo`, alle Aktionen der Leitung ändern ihn dort. Dieses
 * Modul schickt die Unterschiede. Familien schicken einzelne Befehle und
 * sehen danach den neuen Stand vom Server. Namen und Gottesdienste bleiben
 * hier und kommen nie in den allgemeinen Abgleich.
 */
type Status = 'gespeichert' | 'speichert' | 'wartet' | 'abgelaufen' | 'nicht-angenommen';
const stand = $state<{ da: Omit<ServerMinis, keyof Zeilen> | null; status: Status }>({
	da: null,
	status: 'gespeichert'
});

/** Ist der Plan da? Vorher darf nirgends „nicht eingeteilt“ stehen. */
export const minisBekannt = (): boolean => !geraet.echt || stand.da !== null;
export const minisStatus = (): Status => stand.status;
export const fuehrtMinis = (): boolean => !!stand.da?.fuehrt;
export const minisGruppe = (): string | null => stand.da?.gruppe ?? null;
export const eigeneMinis = (): string[] => stand.da?.eigene ?? [];
export const minisTermine = (): readonly PlanGottesdienst[] => stand.da?.termine ?? [];

/** Die Namen kommen fertig vom Server, darum steht der ganze Name im Vornamen. */
const minis = $derived<MiniQuelle[]>(
	(stand.da?.kinder ?? []).map((k) => ({
		...{ id: k.id, vorname: k.name, nachname: '', status: 'aktiv', gruppen: ['minis'] },
		eltern: k.familie ? [k.familie] : []
	}))
);
export const minisKinder = (): readonly MiniQuelle[] => (geraet.echt ? minis : demo.kinder);

/** So steht es am Server. Alles, was davon abweicht, ist noch zu speichern. */
let basis: Zeilen | null = null;
/** Der Tag eines Termins. Er bestimmt, wann der Server die Zeile wieder löscht. */
const tagVon = (termin: string): string =>
	[...demo.termine, ...minisTermine()].find((t) => t.id === termin)?.start.slice(0, 10) ?? '';
const jetzigeZeilen = () => zeilenAus(demo, tagVon);
const kopie = () => structuredClone($state.snapshot(untrack(jetzigeZeilen)) as Zeilen);

/*
 * Extra-Dienste und Proben stehen im Kalender. Im Leitungsraum ist er ganz da und
 * wird über den allgemeinen Abgleich gespeichert. Alle anderen Konten bekommen
 * hier nur diese Termine, Minis-Verantwortliche speichern sie auch hier.
 */
// Ist das Konto gerade nicht bekannt, bleibt der Kalender unberührt: Er könnte der Leitung gehören.
const ohneKalender = () => !!kontoStand.wert && !imLeitungsraum(kontoStand.wert);
const vonMinis = (t: { extra?: true; probe?: unknown }) => !!(t.extra || t.probe);
const jetzigeTermine = (): TerminEingabe[] =>
	demo.termine.filter(vonMinis).map(({ id, start, ende, titel, ort, probe }) => ({
		...{ id, start, ende: ende ?? null, titel, ort, probe: probe ?? null },
		abgesagt: demo.abgesagt.includes(id)
	}));
let termineBasis: TerminEingabe[] = [];
function termineOffen() {
	if (!ohneKalender()) return null;
	const jetzt = jetzigeTermine();
	const vorher = new Map(termineBasis.map((t) => [t.id, JSON.stringify(t)]));
	const termine = jetzt.filter((t) => vorher.get(t.id) !== JSON.stringify(t));
	const weg = [...vorher.keys()].filter((id) => !jetzt.some((t) => t.id === id));
	return termine.length || weg.length ? { termine, weg } : null;
}
function termineEinsetzen(neu: ServerMinis['minisTermine']): void {
	if (!ohneKalender()) return;
	const alte = new Set([...demo.termine.filter(vonMinis), ...neu].map((t) => t.id));
	demo.termine = [
		...demo.termine.filter((t) => !alte.has(t.id)),
		...neu.map((t) => {
			const termin = { ...t, gruppe: 'minis' as const };
			delete termin.abgesagt;
			return termin;
		})
	];
	demo.abgesagt = [
		...demo.abgesagt.filter((id) => !alte.has(id)),
		...neu.filter((t) => t.abgesagt).map((t) => t.id)
	];
	termineBasis = jetzigeTermine();
}

function offen() {
	if (!basis || !stand.da?.fuehrt) return null;
	const [termine, plan] = [termineOffen(), unterschied(basis, jetzigeZeilen())];
	return termine || plan ? { termine, plan } : null;
}

function einsetzen({ saetze, zeilen, vertretungen, ...da }: ServerMinis): void {
	stand.da = da;
	termineEinsetzen(da.minisTermine);
	Object.assign(demo, zustandAus({ saetze, zeilen, vertretungen }));
	basis = kopie();
}

/** Nur die jüngste Anfrage zählt, und nie über eine eigene offene Änderung hinweg. */
let anfrage = 0;
async function holen(verwerfen: boolean): Promise<boolean> {
	const diese = ++anfrage;
	const neu = await minisHolen();
	if (!neu) return false;
	if (diese !== anfrage || (!verwerfen && untrack(offen))) return true;
	const fremd = stand.da !== null && stand.da.stand !== neu.stand;
	// „Rückgängig“ gehört zum alten Stand und würde Fremdes überschreiben.
	if (fremd && neu.fuehrt) alleMeldungenSchliessen();
	untrack(() => einsetzen(neu));
	return true;
}
export const minisLaden = (): Promise<boolean> => holen(false);

/* ---------- Leitung: Unterschiede speichern ---------- */

const SAMMELN_MS = 500;
let uhr: ReturnType<typeof setTimeout> | undefined;
let laeuft: Promise<void> | null = null;
let fehlversuche = 0;
/** Diese Fassung hat der Server abgelehnt: erst nach einer neuen Änderung wieder versuchen. */
let abgelehnt = '';

/** Bis wann eine Vertretung gebraucht wird: der Tag ihres Gottesdienstes. */
function tagFuer(v: { gottesdienstId: string; dienstwocheId: string }): string {
	const woche = demo.dienstwochen.find((w) => w.id === v.dienstwocheId);
	return (
		tagVon(v.gottesdienstId) || wochenEnde(woche?.beginn ?? new Date().toISOString().slice(0, 10))
	);
}

/** Beide geben bei Erfolg zurück, was danach als gespeichert gilt. */
async function termineSchicken(daten: NonNullable<ReturnType<typeof termineOffen>>) {
	const geschickt = untrack(jetzigeTermine);
	const e = await minisTermineSpeichern(daten);
	return e.art === 'ok' ? { ...e, daten: () => void (termineBasis = geschickt) } : e;
}
async function planSchicken(a: Aenderung) {
	const geschickt = kopie();
	const vertretungen = a.vertretungen.map((v) => ({ ...v, tag: tagFuer(v) }));
	const e = await minisSpeichern({ ...a, vertretungen, stand: stand.da!.stand });
	if (e.art !== 'ok') return e;
	const merken = () => {
		basis = geschickt;
		stand.da!.stand = e.daten.stand;
	};
	return { ...e, daten: merken };
}

async function speichern(): Promise<void> {
	for (;;) {
		const a = untrack(offen);
		const text = JSON.stringify(a);
		if (!a || text === abgelehnt) {
			stand.status = a ? 'nicht-angenommen' : 'gespeichert';
			return;
		}
		stand.status = 'speichert';
		anfrage++;
		// Zuerst die Termine: Der Plan verweist auf sie.
		const e = await (a.termine ? termineSchicken(a.termine) : planSchicken(a.plan!));
		// Inzwischen ausgeloggt: Es gibt nichts mehr, wozu die Antwort gehört.
		if (!stand.da) return;
		if (e.art === 'ok') {
			fehlversuche = 0;
			e.daten();
		} else if (e.art === 'inzwischen-geaendert' || e.art === 'nicht-gefunden') {
			if (!(await holen(true))) return spaeter();
			melden(
				'Den Minis-Plan hat gerade jemand anderes geändert. Du siehst jetzt die neueste Fassung, deine letzte Änderung wurde nicht gespeichert.'
			);
		} else if (e.art === 'ausgeloggt') {
			stand.status = 'abgelaufen';
			return;
		} else if (e.art === 'falsch') abgelehnt = text;
		else return spaeter();
	}
}
function spaeter(): void {
	stand.status = 'wartet';
	planen(Math.min(60_000, 3_000 * 2 ** fehlversuche++));
}
export function minisJetztSpeichern(): Promise<void> {
	clearTimeout(uhr);
	laeuft ??= speichern().finally(() => (laeuft = null));
	return laeuft;
}
function planen(ms: number): void {
	clearTimeout(uhr);
	uhr = setTimeout(() => void minisJetztSpeichern(), ms);
}

/** Einmal nach dem ersten Laden: speichert ab jetzt laufend. Gibt das Beenden zurück. */
export function minisBeobachten(): () => void {
	const sichtbar = () => {
		if (document.hidden) void (untrack(offen) && minisJetztSpeichern());
		else if (stand.status === 'wartet') void minisJetztSpeichern();
		else void minisLaden();
	};
	const verlassen = (e: BeforeUnloadEvent) => {
		if (stand.status !== 'abgelaufen' && (laeuft || untrack(offen))) e.preventDefault();
	};
	const ende = $effect.root(() => {
		$effect(() => {
			if (offen() && untrack(() => stand.status) !== 'wartet') planen(SAMMELN_MS);
		});
	});
	document.addEventListener('visibilitychange', sichtbar);
	addEventListener('online', sichtbar);
	addEventListener('beforeunload', verlassen);
	return () => {
		ende();
		clearTimeout(uhr);
		document.removeEventListener('visibilitychange', sichtbar);
		removeEventListener('online', sichtbar);
		removeEventListener('beforeunload', verlassen);
	};
}

/* ---------- Familien: einzelne Befehle ---------- */

const ABSAGE: Partial<Record<Nein['art'], string>> = {
	'nicht-gefunden': 'Das geht nicht mehr, der Plan hat sich inzwischen geändert.',
	'inzwischen-geaendert': 'Der Plan ändert sich gerade. Bitte versuch es noch einmal.',
	ausgeloggt: 'Du bist nicht mehr eingeloggt. Es wurde nichts gespeichert.'
};
/**
 * Erst der Server, dann die Anzeige: Eine Abmeldung gilt nur, wenn sie wirklich
 * angekommen ist. Ergebnis: Fehlertext, oder nichts, wenn es geklappt hat.
 */
export async function minisBefehlen(b: MinisBefehl): Promise<string | undefined> {
	// Offene Änderungen der Leitung zuerst, sonst wären sie danach veraltet.
	if (untrack(offen)) await minisJetztSpeichern();
	const e = await minisBefehl(b);
	await minisLaden();
	if (e.art === 'ok') return undefined;
	return (
		ABSAGE[e.art] ??
		'Nicht gespeichert: Der Server ist gerade nicht erreichbar. Bitte versuch es noch einmal.'
	);
}

/** Im echten Betrieb gibt es noch keine Benachrichtigungen, nur den neuen Stand in der App. */
export const familieErfaehrt = (): string =>
	geraet.echt ? 'Die Familie sieht es in der App.' : 'Die Familie bekommt Bescheid.';

export const leitungErfaehrt = (): string =>
	geraet.echt
		? 'die Minis-Verantwortlichen sehen es in der App'
		: 'die Minis-Verantwortlichen bekommen Bescheid';

/** Mehrere Kinder nacheinander. Beim ersten Nein ist Schluss, die Anzeige zeigt, was schon gilt. */
export async function alleBefehlen(befehle: readonly MinisBefehl[]): Promise<string | undefined> {
	for (const b of befehle) {
		const fehler = await minisBefehlen(b);
		if (fehler) return fehler;
	}
}

/** Für `Bestaetigung` und `ErfolgKnopf`: Mit `absenden` warten beide auf den Server. */
export type Handlung = { absenden?: () => Promise<string | undefined>; onaktion: () => void };
/**
 * Was ein Knopf der Familie tut. Testversion: sofort, mit „Rückgängig“. Echtes
 * Konto: über den Server, zurück geht es dort mit „Zurückziehen“.
 */
export const handlung = (
	b: MinisBefehl | (() => readonly MinisBefehl[]),
	lokal: () => Umkehr | null,
	text: string
): Handlung =>
	geraet.echt
		? {
				absenden: () => alleBefehlen(typeof b === 'function' ? b() : [b]),
				onaktion: () => void melden(text)
			}
		: {
				onaktion: () => {
					const umkehr = lokal();
					if (umkehr) melden(text, { rueckgaengig: umkehr });
					else melden('Das war nicht möglich.');
				}
			};

/** Nur für Tests. */
export function serverMinisSetzen(neu: ServerMinis | null): void {
	anfrage++;
	clearTimeout(uhr);
	abgelehnt = '';
	fehlversuche = 0;
	stand.status = 'gespeichert';
	if (neu) return einsetzen(neu);
	stand.da = null;
	basis = null;
	termineBasis = [];
}
