/* eslint-disable svelte/prefer-svelte-reactivity -- Buchhaltung des Abgleichs, die Oberfläche liest nur `server` */
import { untrack } from 'svelte';
import { melden } from '../meldung.svelte';
import { TESTFAMILIE_ID, testfamilieAbzeichen } from '../demo/testfamilie';
import { demo } from '../demo/zustand.svelte';
import { artVeraltet, geraet, kontoMarke, ohneTestraum } from './art';
import { termineLaden } from '../echt/termine.svelte';
import { aktionenLaden } from '../echt/aktionen.svelte';
import { alsKontoAnmelden, gruppenLaden } from '../echt/anmelden.svelte';
import { GL_SCHREIBT } from '../echt/glInhalte';
import { imLeitungsraum, verwaltet } from '../echt/identitaet';
import { listenLaden } from '../echt/listen.svelte';
import {
	minisBeobachten,
	minisJetztSpeichern,
	minisLaden,
	minisStatus
} from '../echt/minis.svelte';
import { rueckmeldungenLaden } from '../echt/feedback.svelte';
import { uebergabeLaden } from '../echt/uebergabe.svelte';
import { wechselLaden } from '../echt/wechsel.svelte';
import { fundLaden } from '../echt/fund.svelte';
import { galerieLaden } from '../echt/galerie.svelte';
import { postLaden } from '../echt/post.svelte';
import { ausloggenAmServer, kontoMerken, ohneTestraumMerken } from './konto';
import { kontoLaden, kontoStand } from './kontoStand.svelte';
import { BETRIEB_SAMMLUNGEN, INHALTE, REGELN, VERSCHMELZEN } from './sammlungen';
import {
	altenCodeVergessen,
	hatServer,
	holen,
	leeren,
	pakete,
	senden,
	ServerFehler,
	type Aenderung,
	type Zeile
} from './verbindung';
import { verschmelzen } from './verschmelzen';
import { positionen, zerlegen, zusammensetzen, type Eintrag } from './zerlegen';

/*
 * Abgleich mit dem Speicher am Server: beim Testkonto der ganze Testraum
 * (Entscheidung 0005), bei echten Konten nur Inhalte und Termine (0015).
 *
 * `demo` bleibt der Zustand der App, alle Aktionen ändern ihn wie bisher
 * sofort. Dieses Modul merkt sich je Datensatz die Fassung des Servers,
 * vergleicht nach jeder Änderung und schickt nur die Unterschiede. Ohne Konto
 * passiert nichts davon: Dann gilt wie bisher alles nur bis zum Neuladen.
 */
export type Status =
	/** Ohne Konto oder ein Konto ohne Verwaltung: Es gibt nichts abzugleichen. */
	| 'aus'
	| 'gespeichert'
	| 'speichert'
	/** Änderungen warten, die Verbindung fehlt gerade. */
	| 'wartet'
	/** Beim Start nicht erreichbar: Es laufen nur die Testdaten dieses Geräts. */
	| 'nicht-geladen'
	/** Die Sitzung gilt nicht mehr: neu einloggen. */
	| 'abgelaufen'
	/** Der Server nimmt eine Änderung nicht an (z. B. zu groß). Alle anderen speichert er weiter. */
	| 'nicht-angenommen';

export const server = $state<{
	status: Status;
	/** E-Mail, wenn das Gerät mit einem Konto eingeloggt ist. */
	konto: string | null;
}>({ status: 'aus', konto: null });
export { hatServer };
const LAEUFT: readonly Status[] = ['aus', 'gespeichert', 'speichert'];
/** Der Minis-Plan speichert für sich (Entscheidung 0020). Gezeigt wird, was gerade klemmt. */
export const speicherStatus = (): Status =>
	LAEUFT.includes(server.status) && !LAEUFT.includes(minisStatus()) ? minisStatus() : server.status;
/** Änderungen kommen gerade nicht an: Die Kopfleiste zeigt eine Marke. */
export const serverStoerung = (): boolean => !LAEUFT.includes(speicherStatus());

type Fassung = { j: string | null; pos: number; stand: number };
type Bekannt = Map<string, Fassung>;
type Drei = [basis: unknown, mein: unknown, server: unknown];

const INFO = '_info';
const NAMEN = geraet.echt ? BETRIEB_SAMMLUNGEN : Object.keys(REGELN);
/** Was dieses Konto ändern darf. Nur das wird beobachtet und geschickt. */
let schreibbar: readonly string[] = NAMEN;
const zustand = demo as unknown as Record<string, unknown>;

let epoche = 1;
/** Sind die Daten vom Server da? Vorher wird nie etwas geschickt. */
let geladen = false;
let stand = 0;
let bekannt = new Map<string, Bekannt>();
const geaendert = new Set<string>();
let laeuft: Promise<void> | null = null;
let uhr: ReturnType<typeof setTimeout> | undefined;
let fehlversuche = 0;
/**
 * Vom Server abgelehnte Fassungen (Schlüssel → JSON). Sie werden erst wieder
 * geschickt, wenn sich der Datensatz ändert, damit einer nicht alle aufhält.
 */
const abgewiesen = new Map<string, string | null>();
const schluessel = (a: { s: string; id: string }) => `${a.s}\n${a.id}`;

const vonSammlung = (s: string): Bekannt => {
	let b = bekannt.get(s);
	if (!b) bekannt.set(s, (b = new Map()));
	return b;
};

/** Die große Testfamilie (10 000 Einträge) legt jedes Gerät selbst an. */
const nurHier = (s: string, id: string) =>
	(s === 'konten' && id === TESTFAMILIE_ID) ||
	((s === 'kinder' || s === 'abzeichen') && id in testfamilieAbzeichen);

const lokal = (s: string): Eintrag[] => zerlegen(s, zustand[s]).filter((e) => !nurHier(s, e.id));

/** Was sich in einer Sammlung gegenüber dem Server unterscheidet. */
function unterschiede(s: string): Aenderung[] {
	const b = vonSammlung(s);
	const da = lokal(s);
	const lebt = (id: string) => {
		const f = b.get(id);
		return f && f.j !== null ? f : undefined;
	};
	const pos = REGELN[s].form === 'liste' ? positionen(da.map((e) => lebt(e.id)?.pos)) : null;
	const liste: Aenderung[] = [];
	const ids = new Set<string>();
	da.forEach((e, i) => {
		ids.add(e.id);
		const f = b.get(e.id);
		const p = pos?.[i] ?? 0;
		if (f?.j !== e.j || f.pos !== p)
			liste.push({ s, id: e.id, pos: p, j: e.j, basis: f?.stand ?? 0 });
	});
	for (const [id, f] of b)
		if (f.j !== null && !ids.has(id)) liste.push({ s, id, pos: f.pos, j: null, basis: f.stand });
	return liste;
}

/** Unterschiede ohne die Fassungen, die der Server schon abgelehnt hat. */
function zuSenden(s: string): Aenderung[] {
	const alle = unterschiede(s);
	const jetzt = new Map(alle.map((a) => [schluessel(a), a.j]));
	for (const [k, j] of abgewiesen)
		if (k.startsWith(`${s}\n`) && (!jetzt.has(k) || jetzt.get(k) !== j)) abgewiesen.delete(k);
	return alle.filter((a) => !abgewiesen.has(schluessel(a)));
}

/** Setzt eine Sammlung in `demo` auf die bekannte Fassung des Servers. */
function einsetzen(s: string): void {
	const eintraege = [...vonSammlung(s)]
		.filter(([, f]) => f.j !== null)
		// Gleiche Position (zwei Geräte hängen gleichzeitig an): überall dieselbe Reihenfolge.
		.sort(([x, a], [y, b]) => a.pos - b.pos || (x < y ? -1 : 1))
		.map(([id, f]) => ({ id, j: f.j! }));
	untrack(() => {
		const hier = zerlegen(s, zustand[s]).filter((e) => nurHier(s, e.id));
		zustand[s] = zusammensetzen(s, [...eintraege, ...hier], zustand[s]);
	});
}

/**
 * Übernimmt Zeilen vom Server. Eigene, noch nicht gespeicherte Änderungen an
 * anderen Datensätzen derselben Sammlung bleiben erhalten, am selben
 * Datensatz, soweit sie sich zusammenführen lassen. Gibt zurück, ob dabei
 * eine eigene Änderung einer fremden gewichen ist.
 */
function uebernehmen(zeilen: readonly Zeile[]): boolean {
	const je = new Map<string, Zeile[]>();
	for (const z of zeilen) if (REGELN[z[0]]) je.set(z[0], [...(je.get(z[0]) ?? []), z]);
	let verdraengt = false;
	const nummern: [number, number][] = [];
	for (const [s, neue] of je) {
		const b = vonSammlung(s);
		const offen = untrack(() => unterschiede(s));
		const zusammen = new Set<string>();
		let anders = false;
		for (const [, id, pos, st, weg, wert] of neue) {
			const f = b.get(id);
			if (f && f.stand >= st) continue;
			const j = weg ? null : JSON.stringify(wert);
			const eigene = offen.find((a) => a.id === id && a.j !== j);
			if (eigene?.j && f?.j && j && VERSCHMELZEN.has(s)) {
				const e = verschmelzen(...([f.j, eigene.j, j].map((x) => JSON.parse(x)) as Drei));
				eigene.j = JSON.stringify(e.wert);
				zusammen.add(id);
				verdraengt ||= e.verloren;
				nummern.push(...(e.nummern ?? []));
			} else if (eigene) verdraengt = true;
			if (f?.j !== j || f.pos !== pos) anders = true;
			b.set(id, { j, pos, stand: st });
		}
		if (!anders) continue;
		// Eigene offene Änderungen kurz als Fassung einsetzen, danach gilt wieder die des Servers.
		const ersetzt = new Set(neue.map((z) => z[1]).filter((id) => !zusammen.has(id)));
		const vorher = new Map(b);
		for (const a of offen)
			if (!ersetzt.has(a.id)) b.set(a.id, { j: a.j, pos: a.pos, stand: a.basis });
		einsetzen(s);
		bekannt.set(s, vorher);
	}
	if (!nummern.length) return verdraengt;
	// Die alte Nummer steht vielleicht schon auf der Rechnung.
	melden(
		`Jemand hat gleichzeitig gebucht. ${nummern.map(([alt, neu]) => `Dein Beleg ${alt} hat jetzt die Nummer ${neu}.`).join(' ')}${verdraengt ? ' Etwas anderes hat jemand vor dir geändert, dort gilt die andere Fassung.' : ''}`
	);
	return false;
}

function bestaetigen(paket: Aenderung[], neu: number, abgelehnt: readonly Zeile[]): void {
	const nein = new Set(abgelehnt.map(([s, id]) => schluessel({ s, id })));
	for (const a of paket)
		if (!nein.has(schluessel(a))) vonSammlung(a.s).set(a.id, { j: a.j, pos: a.pos, stand: neu });
	if (uebernehmen(abgelehnt))
		melden(
			'Das hat gerade jemand anderes geändert. Du siehst jetzt die neueste Fassung, deine Änderung daran wurde nicht gespeichert.'
		);
}

let laedtNeu = false;
/** Neu laden ohne Rückfrage wegen offener Änderungen. */
function neuLaden(): void {
	laedtNeu = true;
	location.reload();
}

function gescheitert(e: unknown): void {
	const grund = e instanceof ServerFehler ? e.grund : 'server';
	if (grund === 'zurueckgesetzt') return neuLaden();
	if (grund === 'ausgeloggt') {
		server.status = 'abgelaufen';
		return;
	}
	server.status = 'wartet';
	planen(Math.min(60_000, 3_000 * 2 ** fehlversuche++));
}

/** Schickt ein Paket. Lehnt der Server es ab, wird es geteilt, bis der eine Datensatz feststeht. */
async function paketSenden(paket: Aenderung[], eilig: boolean): Promise<void> {
	try {
		const antwort = await senden(epoche, paket, eilig);
		bestaetigen(paket, antwort.stand, antwort.abgelehnt);
	} catch (e) {
		if (!(e instanceof ServerFehler) || e.grund !== 'abgelehnt') throw e;
		if (paket.length === 1) {
			abgewiesen.set(schluessel(paket[0]), paket[0].j);
			return;
		}
		const mitte = paket.length >> 1;
		await paketSenden(paket.slice(0, mitte), eilig);
		await paketSenden(paket.slice(mitte), eilig);
	}
}

async function speichern(eilig: boolean): Promise<void> {
	try {
		while (geaendert.size) {
			const namen = [...geaendert];
			geaendert.clear();
			const alle = untrack(() => namen.flatMap(zuSenden));
			if (!alle.length) break;
			server.status = 'speichert';
			try {
				for (const p of pakete(alle)) await paketSenden(p, eilig);
			} catch (e) {
				for (const n of namen) geaendert.add(n);
				throw e;
			}
		}
		fehlversuche = 0;
		server.status = abgewiesen.size ? 'nicht-angenommen' : 'gespeichert';
	} catch (e) {
		gescheitert(e);
	}
}

/** Schickt offene Änderungen, immer nur eine Übertragung gleichzeitig. */
export function jetztSpeichern(eilig = false): Promise<void> {
	clearTimeout(uhr);
	if (server.status === 'abgelaufen') return Promise.resolve();
	laeuft ??= speichern(eilig).finally(() => (laeuft = null));
	return laeuft;
}

function planen(ms: number): void {
	clearTimeout(uhr);
	uhr = setTimeout(() => void jetztSpeichern(), ms);
}

/** Holt, was andere Geräte inzwischen geändert haben. */
async function nachsehen(): Promise<void> {
	if (server.status === 'wartet') return void jetztSpeichern();
	const ruhig = server.status === 'gespeichert' || server.status === 'nicht-angenommen';
	if (!ruhig || laeuft || document.hidden) return;
	try {
		const neu = await holen(stand);
		if (neu.epoche !== epoche) return neuLaden();
		stand = neu.stand;
		if (uebernehmen(neu.saetze))
			melden('Das hat gerade jemand anderes geändert. Du siehst jetzt die neueste Fassung.');
	} catch (e) {
		// Beim bloßen Nachsehen ist nichts verloren: Nur eine abgelaufene Sitzung zählt.
		if (e instanceof ServerFehler && e.grund === 'ausgeloggt') server.status = 'abgelaufen';
	}
}

const NACHSEHEN_MS = 45_000;
const SAMMELN_MS = 500;

function beobachten(): void {
	$effect.root(() => {
		for (const s of schreibbar) {
			$effect(() => {
				// Liest die ganze Sammlung und läuft darum bei jeder Änderung darin.
				lokal(s);
				geaendert.add(s);
				if (untrack(() => server.status) !== 'wartet') planen(SAMMELN_MS);
			});
		}
	});
	document.addEventListener('visibilitychange', () => {
		if (document.hidden) {
			if (geaendert.size) void jetztSpeichern(true);
		} else void nachsehen();
	});
	addEventListener('online', () => void nachsehen());
	addEventListener('beforeunload', (e) => {
		if (!laedtNeu && (geaendert.size || laeuft)) e.preventDefault();
	});
	setInterval(() => void nachsehen(), NACHSEHEN_MS);
}

/** Lädt alle Datensätze. Fehlt etwas (neuer Raum, abgebrochenes Füllen), ergänzt es die Testdaten. */
async function laden(): Promise<void> {
	const alles = await holen(0);
	epoche = alles.epoche;
	stand = alles.stand;
	bekannt = new Map();
	for (const [s, id, pos, st, weg, wert] of alles.saetze)
		vonSammlung(s).set(id, { j: weg ? null : JSON.stringify(wert), pos, stand: st });

	// Gruppenleitungen füllen nichts auf: Was der Server nicht schickt, ist für sie leer.
	if (schreibbar !== NAMEN) return NAMEN.forEach(einsetzen);
	const gefuellt = vonSammlung(INFO).has('gefuellt');
	// Eine Sammlung ganz ohne Datensätze ist neu in der App: Dann gelten die Startdaten.
	const da = NAMEN.filter((s) => vonSammlung(s).size > 0);
	if (gefuellt) {
		// Neu mitgelieferte Ideen kommen dazu. Gelöschtes kennt der Server noch, es bleibt weg.
		const dazu = da
			.filter((s) => INHALTE.includes(s))
			.flatMap((s) => unterschiede(s).filter((a) => a.j !== null && !vonSammlung(s).has(a.id)));
		for (const p of pakete(dazu)) {
			const a = await senden(epoche, p);
			bestaetigen(p, a.stand, a.abgelehnt);
		}
		for (const s of da) einsetzen(s);
		const neue = NAMEN.filter((s) => !da.includes(s)).flatMap(unterschiede);
		for (const p of pakete(neue)) {
			const a = await senden(epoche, p);
			bestaetigen(p, a.stand, a.abgelehnt);
		}
		return;
	}
	const fehlt = NAMEN.flatMap(unterschiede).filter((a) => a.basis === 0);
	fehlt.push({ s: INFO, id: 'gefuellt', pos: 0, j: 'true', basis: 0 });
	for (const p of pakete(fehlt)) {
		const a = await senden(epoche, p);
		bestaetigen(p, a.stand, a.abgelehnt);
	}
	for (const s of NAMEN) einsetzen(s);
}

let gestartet = false;
let ladend: Promise<void> | null = null;

/**
 * Beim Start der App, vor der ersten Seite. `null`: nichts abzuwarten (kein
 * Konto oder schon geladen), die Seite startet ohne Umweg.
 */
export function serverStarten(): Promise<void> | null {
	if (gestartet) return ladend;
	gestartet = true;
	if (!hatServer) return null;
	server.konto = kontoMarke();
	altenCodeVergessen();
	// Ein anderer Tab hat das Konto gewechselt: Test und echt nie im selben Zustand (0014).
	addEventListener('storage', () => {
		if (artVeraltet() || (geraet.echt && kontoMarke() !== server.konto)) neuLaden();
	});
	if (!server.konto) return null;
	ladend = (geraet.echt ? echtStarten() : testraumStarten()).finally(() => (ladend = null));
	return ladend;
}

/** Holt den gespeicherten Stand und gleicht ab jetzt laufend ab. */
async function abgleichStarten(): Promise<void> {
	await laden();
	geladen = true;
	server.status = 'gespeichert';
	beobachten();
}

/** Nie mit Startdaten weiterschreiben: Erst ein neuer Versuch verbindet wieder. */
function nichtGeladen(e: unknown): void {
	server.status =
		e instanceof ServerFehler && e.grund === 'ausgeloggt' ? 'abgelaufen' : 'nicht-geladen';
}

async function testraumStarten(): Promise<void> {
	try {
		await abgleichStarten();
	} catch (e) {
		if (e instanceof ServerFehler && e.grund === 'kein-zutritt') {
			// Ein echtes Konto, das dieses Gerät noch für das Testkonto hielt.
			ohneTestraumMerken(true);
			neuLaden();
			return new Promise<void>(() => {});
		}
		nichtGeladen(e);
	}
}

/**
 * Echtes Konto: erst wer es ist, dann seine Daten. Klappt eines davon nicht,
 * bleibt `sitzung.angemeldet` falsch, und das Layout bietet einen neuen Versuch an.
 */
async function echtStarten(): Promise<void> {
	await kontoLaden();
	const konto = kontoStand.wert;
	if (!konto) return void (server.status = 'nicht-geladen');
	// Fehlen nur Anmeldungen oder Post, läuft die App trotzdem: Die Seiten bieten einen neuen Versuch an.
	const anmeldungen = Promise.all([
		aktionenLaden(),
		postLaden(),
		minisLaden(),
		fundLaden(),
		galerieLaden(),
		// Gruppenleitungen brauchen daraus die Namen der anderen Gruppen.
		verwaltet(konto) ? Promise.all([rueckmeldungenLaden(), uebergabeLaden()]) : termineLaden()
	]);
	if (imLeitungsraum(konto)) {
		if (!verwaltet(konto)) schreibbar = GL_SCHREIBT;
		try {
			if (!(await gruppenLaden())) throw new ServerFehler('server');
			await Promise.all([abgleichStarten(), listenLaden(), wechselLaden()]);
		} catch (e) {
			return nichtGeladen(e);
		}
	}
	await anmeldungen;
	alsKontoAnmelden(konto);
	minisBeobachten();
}

/** Beim Öffnen war die Sitzung schon abgelaufen: Es sind keine eigenen Daten geladen. */
export const sitzungAbgelaufen = (): boolean =>
	!!server.konto && !geladen && server.status === 'abgelaufen';

/**
 * Nach dem Einloggen. Lief die Sitzung mitten in der Arbeit ab, werden die
 * offenen Änderungen jetzt nachgeschickt, statt sie mit dem Neuladen zu verlieren.
 * `hierBleiben`: Die Seite hat noch weitere Schritte und zeigt keine Testdaten.
 * Beim Verlassen lädt die App dann neu (`+layout.svelte`).
 */
export async function eingeloggt(email: string, hierBleiben = false): Promise<'ok' | 'speicher'> {
	if (!kontoMerken(email)) return 'speicher';
	if (hierBleiben && ohneTestraum() && server.status === 'aus') {
		server.konto = email;
		return 'ok';
	}
	if (geladen && server.konto === email && !artVeraltet()) {
		server.status = 'wartet';
		await jetztSpeichern();
		return 'ok';
	}
	neuLaden();
	return 'ok';
}

/** Dasselbe Konto hat jetzt eine andere E-Mail. */
export function kontoUmbenannt(email: string): void {
	kontoMerken(email);
	server.konto = email;
}

/** Speichert Offenes und beendet die Sitzung. `false`: Server nicht erreichbar, nichts passiert. */
export async function kontoAusloggen(ueberall = false): Promise<boolean> {
	if (geaendert.size) await jetztSpeichern();
	await minisJetztSpeichern();
	if (!(await ausloggenAmServer(ueberall))) return false;
	kontoMerken(null);
	laedtNeu = true; // Danach öffnet sich die Einlogg-Seite frisch, ohne Daten vom Server.
	return true;
}

/** Konto mit abgelaufener Sitzung: am Gerät vergessen, damit man sich neu einloggen kann. Nie mit geladenen Daten. */
export function kontoVergessen(): void {
	if (geladen) return;
	kontoMerken(null);
	server.konto = null;
}

/** Setzt den Testraum für alle Geräte auf die Testdaten zurück. */
export async function testraumZuruecksetzen(): Promise<boolean> {
	try {
		await laeuft;
		await leeren();
	} catch {
		return false;
	}
	neuLaden();
	return true;
}
