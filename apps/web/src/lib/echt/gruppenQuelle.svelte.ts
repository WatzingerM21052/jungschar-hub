import { resolve } from '$app/paths';
import type { AbzeichenArt } from '../demo/gruppen';
import type { KalenderTermin } from '../demo/termine';
import { jetztLokal } from '../demo/minisAktionen.svelte';
import { demo } from '../demo/zustand.svelte';
import { arbeitsjahrBeginn } from '../gruppe/anwesenheitJahr';
import type { GruppenKind, GruppenQuelle } from '../gruppe/quelle';
import { melden } from '../meldung.svelte';
import { jetztSpeichern } from '../testraum/abgleich.svelte';
import {
	amServerAbnehmen,
	amServerLeeren,
	amServerSetzen,
	amServerVergeben,
	stundenHolen,
	vergabenHolen
} from '../testraum/gruppe';
import { erkennungsAdresse } from '../testraum/erkennung';
import { absageText, type EchtesKind, type Gruppe } from '../testraum/kinder';
import type { Antwort } from '../testraum/konto';
import type { VergebenesAbzeichen } from '../verwaltung/modell';
import { kontoLaden } from '../testraum/kontoStand.svelte';
import { listeMerken } from './listen.svelte';
import { rechtFehlt } from './offen.svelte';

const alsKind = (k: EchtesKind): GruppenKind => ({
	id: k.id,
	vorname: k.vorname,
	nachname: k.nachname,
	geburtsdatum: k.geburtsdatum ?? undefined
});

/**
 * Anwesenheit und Abzeichen einer Gruppe am Server (Entscheidung 0018).
 *
 * Haken sieht man sofort. Geschickt wird immer nur eine Anfrage: Was
 * inzwischen angetippt wird, geht gesammelt mit der nächsten mit. Klappt
 * etwas nicht, lädt die Ansicht den Stand vom Server und sagt es.
 */
export async function serverQuelle(
	gruppe: Gruppe,
	alleKinder: readonly EchtesKind[],
	verwaltet: boolean
): Promise<GruppenQuelle | { fehler: string }> {
	let termine = $state.raw<KalenderTermin[]>([]);
	let abgesagt = $state.raw<string[]>([]);
	let katalog = $state.raw<AbzeichenArt[]>([]);
	let anwesenheit = $state.raw<Record<string, readonly string[]>>({});
	let abzeichen = $state.raw<Record<string, readonly VergebenesAbzeichen[]>>({});
	let unterwegs = $state(0);
	const kinder = alleKinder
		.filter((k) => k.status === 'aktiv' && k.gruppen.includes(gruppe.id))
		.map(alsKind);
	// Der Server liefert nur das laufende Arbeitsjahr: Ältere Stunden sähen sonst wie „offen“ aus.
	const beginn = arbeitsjahrBeginn(jetztLokal().slice(0, 10));

	async function laden(): Promise<string | undefined> {
		// Neue Termine und Abzeichen müssen am Server sein, bevor man sich auf sie bezieht.
		if (verwaltet) await jetztSpeichern();
		const [s, v] = await Promise.all([stundenHolen(gruppe.id), vergabenHolen(gruppe.id)]);
		if (s.art !== 'ok') return absageText(s);
		if (v.art !== 'ok') return absageText(v);
		const { stunden } = s.daten;
		termine = stunden.map((x) => x.termin);
		abgesagt = stunden.filter((x) => x.abgesagt).map((x) => x.termin.id);
		anwesenheit = Object.fromEntries(
			stunden.filter((x) => x.eingetragen).map((x) => [x.termin.id, x.da])
		);
		katalog = v.daten.katalog;
		const je: Record<string, VergebenesAbzeichen[]> = {};
		for (const { kind, id, datum } of v.daten.vergaben) (je[kind] ??= []).push({ id, datum });
		abzeichen = je;
	}
	const fehler = await laden();
	if (fehler) return { fehler };

	/* Alles der Reihe nach: Sonst könnte eine ältere Antwort einen neueren Haken überholen. */
	let kette: Promise<unknown> = Promise.resolve();
	function reihe<T>(tun: () => Promise<T>): Promise<T> {
		unterwegs++;
		const p = kette
			.then(async () => {
				if (verwaltet) await jetztSpeichern();
				return tun();
			})
			.finally(() => unterwegs--);
		kette = p.catch(() => undefined);
		return p;
	}

	function lokal(termin: string, ids: readonly string[], da: boolean) {
		const rest = (anwesenheit[termin] ?? []).filter((id) => !ids.includes(id));
		anwesenheit = { ...anwesenheit, [termin]: da ? [...rest, ...ids] : rest };
	}
	const gemerkt = (termin: string) =>
		listeMerken(termin, termin in anwesenheit ? anwesenheit[termin].length : null);

	/** Noch nicht geschickte Haken: Termin → Kind → da? */
	let wuensche: Record<string, Record<string, boolean>> = {};
	async function gescheitert(e: Antwort<unknown>) {
		wuensche = {};
		const text = absageText(e);
		// Vielleicht hat der Admin gerade ein Recht weggenommen.
		if (e.art === 'nicht-gefunden') void kontoLaden();
		await laden();
		melden(`Das wurde nicht gespeichert. ${text ?? ''}`.trim());
	}
	async function wuenscheSchicken() {
		const jetzt = wuensche;
		wuensche = {};
		for (const [termin, haken] of Object.entries(jetzt)) {
			for (const da of [true, false]) {
				const ids = Object.keys(haken).filter((id) => haken[id] === da);
				if (!ids.length) continue;
				const e = await amServerSetzen(termin, ids, da);
				if (e.art !== 'ok') return gescheitert(e);
			}
			gemerkt(termin);
		}
	}

	async function setzen(termin: string, ids: string[], da: boolean) {
		const e = await amServerSetzen(termin, ids, da);
		if (e.art !== 'ok') {
			await gescheitert(e);
			return null;
		}
		lokal(termin, ids, da);
		gemerkt(termin);
		return e.daten;
	}
	async function zuruecknehmen(termin: string, ids: string[], da: boolean, neu: boolean) {
		if (ids.length && !(await setzen(termin, ids, !da))) return;
		if (!neu || anwesenheit[termin]?.length) return;
		const e = await amServerLeeren(termin, true);
		if (e.art !== 'ok') return gescheitert(e);
		anwesenheit = Object.fromEntries(Object.entries(anwesenheit).filter(([id]) => id !== termin));
		gemerkt(termin);
	}

	const vergabe =
		(senden: typeof amServerVergeben, dazu: boolean) =>
		(id: string, ids: string[], datum: string): Promise<string[] | null> =>
			reihe(async () => {
				const e = await senden(id, ids, datum);
				if (e.art !== 'ok') {
					await gescheitert(e);
					return null;
				}
				const neu = { ...abzeichen };
				for (const kind of e.daten.geaendert) {
					const rest = (neu[kind] ?? []).filter((v) => v.id !== id || v.datum !== datum);
					neu[kind] = dazu ? [...rest, { id, datum }] : rest;
				}
				abzeichen = neu;
				return e.daten.geaendert;
			});

	return {
		id: gruppe.id,
		name: gruppe.name,
		kinder,
		get termine() {
			return verwaltet ? demo.termine.filter((t) => t.start.slice(0, 10) >= beginn) : termine;
		},
		get abgesagt() {
			return verwaltet ? demo.abgesagt : abgesagt;
		},
		get anwesenheit() {
			return anwesenheit;
		},
		get abzeichen() {
			return abzeichen;
		},
		get katalog() {
			return verwaltet ? demo.abzeichenKatalog : katalog;
		},
		darf: {
			get abhaken() {
				return !rechtFehlt('anwesenheit');
			},
			get vergeben() {
				return !rechtFehlt('abzeichen');
			},
			katalog: verwaltet,
			termine: verwaltet
		},
		get speichert() {
			return unterwegs > 0;
		},
		foto: (id) => {
			const k = alleKinder.find((x) => x.id === id);
			return k && erkennungsAdresse(k);
		},
		stammblatt: (id) => `${resolve('/leitung/gruppe/[kind]', { kind: id })}?gruppe=${gruppe.id}`,
		umschalten(termin, kind) {
			const da = !anwesenheit[termin]?.includes(kind);
			lokal(termin, [kind], da);
			const wartet = Object.keys(wuensche).length > 0;
			(wuensche[termin] ??= {})[kind] = da;
			if (!wartet) void reihe(wuenscheSchicken);
		},
		setzen: (termin, ids, da) =>
			reihe(async () => {
				const e = await setzen(termin, ids, da);
				if (!e || (!e.geaendert.length && !e.neu)) return null;
				return () => void reihe(() => zuruecknehmen(termin, e.geaendert, da, !!e.neu));
			}),
		vergeben: vergabe(amServerVergeben, true),
		abnehmen: vergabe(amServerAbnehmen, false),
		traeger: () => undefined
	};
}
